"use client";

import { muscleLabels } from "@/lib/i18n";
import type { MuscleKey } from "@/lib/types";
import { BASE_PATH, cn } from "@/lib/utils";
import { createContext, useContext, useEffect, useState, type CSSProperties } from "react";

/**
 * Boneco anatômico vetorizado a partir das ilustrações de referência
 * (masculina e feminina, frente e costas). Os caminhos ficam em public/data/corpo.json.
 */

interface Lado {
  vb: number[];
  base: string;
  silhueta: string[];
  deco: { d: string; escuro: boolean }[];
  musculos: Partial<Record<MuscleKey, string[]>>;
}
type DadosCorpo = Record<"M" | "F", { frente: Lado; costas: Lado }>;

let cache: DadosCorpo | null = null;
let promessa: Promise<DadosCorpo> | null = null;

function useCorpo() {
  const [dados, setDados] = useState<DadosCorpo | null>(cache);
  useEffect(() => {
    if (cache) return;
    promessa ??= fetch(`${BASE_PATH}/data/corpo.json`).then((r) => r.json());
    let vivo = true;
    promessa.then((d) => {
      cache = d;
      if (vivo) setDados(d);
    });
    return () => {
      vivo = false;
    };
  }, []);
  return dados;
}

/** Sexo do boneco (vem do perfil da avaliação) */
export const SexoCorpoContext = createContext<"M" | "F">("M");

interface Props {
  primarios?: MuscleKey[];
  secundarios?: MuscleKey[];
  /** Mapa de calor 0..1 por músculo (tela de progresso) */
  heat?: Partial<Record<MuscleKey, number>>;
  selecionado?: MuscleKey | null;
  onSelect?: (m: MuscleKey) => void;
  className?: string;
  /** Sem legendas, para cards pequenos */
  compacto?: boolean;
  lado?: "ambos" | "frente" | "costas";
  sexo?: "M" | "F";
}

const COR = {
  base: "#101012",
  silhueta: "#2a2a30",
  escuro: "#34343b",
  musculo: "#5b5b66",
  contorno: "#0c0c0e"
};
const LIMAO = "163,230,53";

function estilo(m: MuscleKey, p: Props): CSSProperties {
  const sel = p.selecionado === m;
  const base: CSSProperties = { transition: "fill .3s, filter .3s", stroke: sel ? "#fff" : "#101012", strokeWidth: sel ? 6 : 3 };
  if (p.heat) {
    const v = p.heat[m] ?? 0;
    return { ...base, fill: v > 0 ? `rgba(${LIMAO},${0.2 + 0.8 * v})` : COR.musculo };
  }
  if (p.primarios?.includes(m)) return { ...base, fill: `rgb(${LIMAO})`, filter: `drop-shadow(0 0 14px rgba(${LIMAO},.45))` };
  if (p.secundarios?.includes(m)) return { ...base, fill: `rgba(${LIMAO},.38)` };
  if (sel) return { ...base, fill: `rgba(${LIMAO},.4)` };
  return { ...base, fill: COR.musculo };
}

function Figura({ dados, p }: { dados: Lado; p: Props }) {
  const [x, y, w, h] = dados.vb;
  return (
    <svg viewBox={`${x} ${y} ${w} ${h}`} className="h-full w-full" aria-hidden={!p.onSelect}>
      <path d={dados.base} fill={COR.base} />
      {dados.silhueta.map((d, i) => (
        <path key={`s${i}`} d={d} fill={COR.silhueta} />
      ))}
      {dados.deco.map((x, i) => (
        <path key={`d${i}`} d={x.d} fill={x.escuro ? COR.escuro : COR.musculo} />
      ))}
      {(Object.entries(dados.musculos) as [MuscleKey, string[]][]).map(([m, caminhos]) => (
        <g
          key={m}
          style={estilo(m, p)}
          strokeLinejoin="round"
          className={cn(p.onSelect && "cursor-pointer hover:brightness-125")}
          onClick={p.onSelect ? () => p.onSelect?.(m) : undefined}
        >
          <title>{muscleLabels[m]}</title>
          {caminhos.map((d, i) => (
            <path key={i} d={d} />
          ))}
        </g>
      ))}
    </svg>
  );
}

export function BodyMap(props: Props) {
  const { compacto, lado = "ambos" } = props;
  const sexoCtx = useContext(SexoCorpoContext);
  const sexo = props.sexo ?? sexoCtx;
  const dados = useCorpo();
  const lados = lado === "ambos" ? (["frente", "costas"] as const) : ([lado] as const);
  return (
    <div className={cn("grid gap-2", lados.length === 2 ? "grid-cols-2" : "grid-cols-1", props.className)}>
      {lados.map((l) => (
        <div key={l} className="flex flex-col items-center">
          <div className={cn("aspect-[673/1870] w-full", compacto ? "max-w-[90px]" : "max-w-[170px]")}>
            {dados ? <Figura dados={dados[sexo][l]} p={props} /> : <div className="h-full w-full animate-pulse rounded-full bg-zinc-900/60" />}
          </div>
          {!compacto && <span className="mt-1 text-[11px] font-semibold uppercase tracking-[0.14em] text-zinc-400">{l === "frente" ? "Frente" : "Costas"}</span>}
        </div>
      ))}
    </div>
  );
}
