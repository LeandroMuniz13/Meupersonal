"use client";

import { comprimirFoto, LIMITE_FOTOS_MB, tamanhoMb } from "@/lib/fotos";
import type { Projecao } from "@/lib/nutricao";
import type { FotoEvolucao, Perfil, Pesagem } from "@/lib/types";
import { cn, uid } from "@/lib/utils";
import { Camera, Columns2, Scale, Target, Trash2, TrendingDown } from "lucide-react";
import { useMemo, useRef, useState, type Dispatch, type SetStateAction } from "react";
import { Button, Card } from "./ui";

interface Props {
  perfil: Perfil;
  proj: Projecao;
  pesagens: Pesagem[];
  setPesagens: Dispatch<SetStateAction<Pesagem[]>>;
  fotos: FotoEvolucao[];
  setFotos: Dispatch<SetStateAction<FotoEvolucao[]>>;
}

const SEMANA_MS = 7 * 86400000;
// datas só com dia (AAAA-MM-DD, registros antigos) são lidas no meio do dia local para não voltar um dia
const fmt = (iso: string) => new Date(iso.length === 10 ? iso + "T12:00:00" : iso).toLocaleDateString("pt-BR", { day: "2-digit", month: "short", year: "2-digit" });

export function Corpo({ perfil, proj, pesagens, setPesagens, fotos, setFotos }: Props) {
  const [peso, setPeso] = useState("");
  const [cintura, setCintura] = useState("");
  const [erro, setErro] = useState("");
  const [comparar, setComparar] = useState<[string, string] | null>(null);
  const inputFoto = useRef<HTMLInputElement>(null);

  const inicio = new Date(perfil.data).getTime();
  const ordenadas = useMemo(() => [...pesagens].sort((a, b) => a.data.localeCompare(b.data)), [pesagens]);
  const ultimo = ordenadas.at(-1)?.peso ?? perfil.peso;
  const perdido = Math.round((perfil.peso - ultimo) * 10) / 10;
  const progressoPct = proj.perder > 0 ? Math.min(100, Math.max(0, (perdido / proj.perder) * 100)) : 0;

  // situação em relação à projeção
  const semanaAtual = Math.max(0, (Date.now() - inicio) / SEMANA_MS);
  const esperado = Math.max(proj.pesoMeta, perfil.peso - proj.ritmo * semanaAtual);
  const situacao =
    ordenadas.length === 0 || semanaAtual < 1 || !proj.semanas
      ? null
      : ultimo <= esperado - 0.3
        ? { txt: "Adiantado em relação ao plano", cor: "text-lime-300" }
        : ultimo <= esperado + 0.5
          ? { txt: "No ritmo previsto", cor: "text-lime-300" }
          : { txt: "Um pouco atrás do previsto: revise a dieta da semana", cor: "text-amber-300" };

  function registrarPeso() {
    const p = Number(peso.replace(",", "."));
    if (!p || p < 30 || p > 300) return setErro("Digite um peso válido em kg.");
    const c = Number(cintura.replace(",", ".")) || undefined;
    setPesagens((l) => [...l, { data: new Date().toISOString(), peso: p, cintura: c }]);
    setPeso("");
    setCintura("");
    setErro("");
  }

  async function adicionarFoto(arquivo?: File) {
    if (!arquivo) return;
    setErro("");
    try {
      const img = await comprimirFoto(arquivo);
      if (tamanhoMb([...fotos.map((f) => f.img), img]) > LIMITE_FOTOS_MB) {
        setErro("Espaço de fotos cheio neste aparelho. Apague fotos antigas (mantenha a primeira para comparar).");
        return;
      }
      setFotos((l) => [...l, { id: uid(), data: new Date().toISOString(), img, peso: ultimo }]);
    } catch {
      setErro("Não consegui abrir essa imagem. Tente outra foto (JPG ou PNG).");
    }
  }

  const fotosOrd = [...fotos].sort((a, b) => a.data.localeCompare(b.data));
  const parComparacao = comparar ?? (fotosOrd.length >= 2 ? [fotosOrd[0].id, fotosOrd.at(-1)!.id] : null);
  const fotoA = fotosOrd.find((f) => f.id === parComparacao?.[0]);
  const fotoB = fotosOrd.find((f) => f.id === parComparacao?.[1]);
  const diasEntre = fotoA && fotoB ? Math.round((new Date(fotoB.data).getTime() - new Date(fotoA.data).getTime()) / 86400000) : 0;

  // ---------- gráfico ----------
  const W = 340;
  const H = 170;
  const pad = { l: 34, r: 12, t: 12, b: 24 };
  const pontosReais = [{ semana: 0, peso: perfil.peso }, ...ordenadas.map((p) => ({ semana: Math.max(0, (new Date(p.data).getTime() - inicio) / SEMANA_MS), peso: p.peso }))];
  const maxSem = Math.max(4, proj.semanas, ...pontosReais.map((p) => Math.ceil(p.semana)));
  const pesos = [...pontosReais.map((p) => p.peso), proj.pesoMeta, perfil.peso];
  const yMin = Math.floor(Math.min(...pesos) - 1);
  const yMax = Math.ceil(Math.max(...pesos) + 1);
  const x = (s: number) => pad.l + (s / maxSem) * (W - pad.l - pad.r);
  const y = (p: number) => pad.t + ((yMax - p) / (yMax - yMin)) * (H - pad.t - pad.b);
  const ticksY = [yMax, Math.round((yMax + yMin) / 2), yMin];
  const ticksX = [0, Math.round(maxSem / 2), maxSem];

  return (
    <div className="space-y-5">
      <Card className="p-5">
        <div className="mb-3 flex flex-wrap items-start justify-between gap-3">
          <div>
            <p className="text-xs font-bold uppercase tracking-widest text-lime-300">Sua evolução</p>
            {proj.semanas ? (
              <h2 className="text-xl font-black text-white">
                {perfil.peso} kg → {proj.pesoMeta} kg em ~{proj.semanas} semanas
              </h2>
            ) : (
              <h2 className="text-xl font-black text-white">Recomposição corporal</h2>
            )}
            {proj.dataMeta && <p className="text-sm text-zinc-400">Previsão de chegada: {fmt(proj.dataMeta)}</p>}
          </div>
          <div className="text-right">
            <p className="text-2xl font-black tabular-nums text-white">{perdido > 0 ? `−${perdido}` : perdido < 0 ? `+${-perdido}` : "0"} kg</p>
            <p className="text-xs text-zinc-400">desde a avaliação</p>
          </div>
        </div>

        {proj.perder > 0 && (
          <>
            <div className="h-2.5 overflow-hidden rounded-full bg-zinc-800">
              <div className="h-full rounded-full bg-lime-400" style={{ width: `${progressoPct}%` }} />
            </div>
            <p className="mt-1 text-xs text-zinc-400">{Math.round(progressoPct)}% do caminho até a meta</p>
          </>
        )}
        {situacao && <p className={cn("mt-2 text-sm font-semibold", situacao.cor)}>{situacao.txt}</p>}

        <svg viewBox={`0 0 ${W} ${H}`} className="mx-auto mt-4 w-full max-w-2xl" role="img" aria-label="Projeção de peso">
          {ticksY.map((t) => (
            <g key={t}>
              <line x1={pad.l} x2={W - pad.r} y1={y(t)} y2={y(t)} className="stroke-zinc-800" strokeWidth="1" />
              <text x={pad.l - 6} y={y(t) + 3} textAnchor="end" className="fill-zinc-400 text-[10px]">{t}</text>
            </g>
          ))}
          {ticksX.map((t) => (
            <text key={t} x={x(t)} y={H - 6} textAnchor="middle" className="fill-zinc-400 text-[10px]">
              {t === 0 ? "início" : `sem ${t}`}
            </text>
          ))}
          {proj.semanas > 0 && (
            <>
              <polyline
                points={`${x(0)},${y(perfil.peso)} ${x(proj.semanas)},${y(proj.pesoMeta)} ${x(maxSem)},${y(proj.pesoMeta)}`}
                className="fill-none stroke-lime-400/50"
                strokeWidth="2"
                strokeDasharray="5 4"
              />
              <circle cx={x(proj.semanas)} cy={y(proj.pesoMeta)} r="4" className="fill-lime-400" />
              <text x={x(proj.semanas)} y={y(proj.pesoMeta) - 8} textAnchor={x(proj.semanas) > W - 50 ? "end" : "middle"} className="fill-lime-300 text-[10px] font-bold">
                meta {proj.pesoMeta}
              </text>
            </>
          )}
          <polyline points={pontosReais.map((p) => `${x(p.semana)},${y(p.peso)}`).join(" ")} className="fill-none stroke-zinc-100" strokeWidth="2" />
          {pontosReais.map((p, i) => (
            <circle key={i} cx={x(p.semana)} cy={y(p.peso)} r="3" className="fill-zinc-100" />
          ))}
        </svg>
        <div className="mt-1 flex gap-4 text-[11px] text-zinc-400">
          <span className="flex items-center gap-1"><span className="h-0.5 w-4 bg-zinc-100" /> Seu peso real</span>
          <span className="flex items-center gap-1"><span className="h-0.5 w-4 border-t-2 border-dashed border-lime-400/60" /> Projeção</span>
        </div>

        {proj.marcos.length > 0 && (
          <div className="mt-4 overflow-x-auto">
            <div className="flex gap-2">
              {proj.marcos.map((m) => (
                <div key={m.semana} className="min-w-[92px] rounded-2xl border border-zinc-800 bg-zinc-950/60 p-2.5 text-center">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-zinc-400">Semana {m.semana}</p>
                  <p className="text-lg font-black tabular-nums text-white">{m.peso} kg</p>
                  <p className="text-[11px] text-lime-300">~{m.gordura}% gordura</p>
                </div>
              ))}
            </div>
          </div>
        )}
      </Card>

      <Card className="p-5">
        <h3 className="mb-3 flex items-center gap-2 font-bold text-zinc-100"><Scale className="h-4 w-4 text-lime-300" /> Registrar peso</h3>
        <div className="grid grid-cols-2 gap-2 sm:flex">
          <input id="peso-novo" aria-label="Peso em kg" enterKeyHint="done" onKeyDown={(e) => e.key === "Enter" && registrarPeso()} value={peso} onChange={(e) => setPeso(e.target.value)} inputMode="decimal" placeholder={`Peso (kg) · último ${ultimo}`} className="col-span-2 h-11 min-w-0 flex-1 rounded-2xl border border-zinc-800 bg-zinc-950 px-4 text-sm outline-none focus:ring-4 focus:ring-lime-400/30" />
          <input id="cintura-nova" aria-label="Cintura em cm (opcional)" enterKeyHint="done" onKeyDown={(e) => e.key === "Enter" && registrarPeso()} value={cintura} onChange={(e) => setCintura(e.target.value)} inputMode="decimal" placeholder="Cintura (cm)" className="h-11 min-w-0 rounded-2xl sm:w-44 border border-zinc-800 bg-zinc-950 px-4 text-sm outline-none focus:ring-4 focus:ring-lime-400/30" />
          <Button className="h-11" onClick={registrarPeso}>Salvar</Button>
        </div>
        {ordenadas.length > 0 && (
          <ul className="mt-3 space-y-1 text-sm">
            {[...ordenadas].reverse().slice(0, 6).map((p, i) => (
              <li key={`${p.data}-${i}`} className="flex items-center justify-between gap-2 rounded-xl bg-zinc-950/60 px-3 py-1.5 text-zinc-300">
                <span>{fmt(p.data)}</span>
                <span className="tabular-nums">{p.peso.toLocaleString("pt-BR")} kg{p.cintura ? ` · ${p.cintura} cm` : ""}</span>
                <button aria-label={`Apagar pesagem de ${fmt(p.data)}`} onClick={() => { if (!confirm(`Apagar a pesagem de ${fmt(p.data)} (${p.peso} kg)?`)) return; setPesagens((l) => { const i = l.indexOf(p); return i >= 0 ? [...l.slice(0, i), ...l.slice(i + 1)] : l; }); }} className="-my-1.5 grid h-11 w-11 place-items-center rounded-xl text-zinc-400 hover:bg-red-500/10 hover:text-red-400">
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </li>
            ))}
          </ul>
        )}
        <p className="mt-2 text-xs text-zinc-400">Pese-se em jejum, 1–2 vezes por semana. O gráfico e a previsão se ajustam ao que você registra.</p>
      </Card>

      <Card className="p-5">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <h3 className="flex items-center gap-2 font-bold text-zinc-100"><Camera className="h-4 w-4 text-lime-300" /> Fotos de evolução</h3>
          <Button size="sm" onClick={() => inputFoto.current?.click()}>
            <Camera className="h-4 w-4" /> Nova foto
          </Button>
          <input ref={inputFoto} type="file" accept="image/*" className="hidden" onChange={(e) => { adicionarFoto(e.target.files?.[0]); e.target.value = ""; }} />
        </div>
        {erro && <p className="mb-3 text-sm text-red-300">{erro}</p>}

        {fotoA && fotoB ? (
          <div className="mb-4">
            <p className="mb-2 flex items-center gap-2 text-sm font-semibold text-zinc-300">
              <Columns2 className="h-4 w-4" /> Antes × depois · {diasEntre} dias
              {fotoA.peso && fotoB.peso ? ` · ${Math.round((fotoB.peso - fotoA.peso) * 10) / 10} kg` : ""}
            </p>
            <div className="grid grid-cols-2 gap-2">
              {[fotoA, fotoB].map((f, i) => (
                <figure key={f.id} className="overflow-hidden rounded-2xl border border-zinc-800 bg-zinc-950">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={f.img} alt={i === 0 ? "Antes" : "Depois"} className="aspect-[3/4] w-full object-cover" />
                  <figcaption className="px-2 py-1.5 text-center text-xs text-zinc-400">
                    <b className="text-zinc-200">{i === 0 ? "Antes" : "Depois"}</b> · {fmt(f.data)}{f.peso ? ` · ${f.peso} kg` : ""}
                  </figcaption>
                </figure>
              ))}
            </div>
          </div>
        ) : (
          <p className="mb-3 rounded-2xl border border-dashed border-zinc-800 p-4 text-sm text-zinc-400">
            {fotos.length === 0
              ? "Tire sua primeira foto (de frente, corpo inteiro, boa luz). Ela será o seu “antes”."
              : "Daqui a 2–4 semanas, tire outra foto na mesma pose e luz para ver a comparação lado a lado."}
          </p>
        )}

        {fotosOrd.length > 0 && (
          <>
            <p className="mb-2 text-xs text-zinc-400">Toque em duas fotos para comparar.</p>
            <div className="grid grid-cols-4 gap-2 sm:grid-cols-6">
              {fotosOrd.map((f) => {
                const sel = parComparacao?.includes(f.id);
                return (
                  <div key={f.id} className="relative">
                    <button
                      onClick={() =>
                        setComparar((c) => {
                          const atual = c ?? (parComparacao as [string, string] | null);
                          if (!atual) return null;
                          if (atual.includes(f.id)) return atual;
                          const par = [atual[1], f.id].sort(
                            (a, b) => (fotosOrd.find((x) => x.id === a)?.data ?? "").localeCompare(fotosOrd.find((x) => x.id === b)?.data ?? "")
                          );
                          return [par[0], par[1]];
                        })
                      }
                      className={cn("block w-full overflow-hidden rounded-xl border-2", sel ? "border-lime-400" : "border-transparent")}
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={f.img} alt={`Foto de ${fmt(f.data)}`} className="aspect-[3/4] w-full object-cover" />
                    </button>
                    <span className="mt-0.5 block text-center text-[11px] text-zinc-400">{fmt(f.data)}</span>
                    <button
                      aria-label="Apagar foto"
                      onClick={() => { setFotos((l) => l.filter((x) => x.id !== f.id)); setComparar(null); }}
                      className="absolute right-1 top-1 grid h-6 w-6 place-items-center rounded-full bg-black/70 text-zinc-300 hover:text-red-400"
                    >
                      <Trash2 className="h-3 w-3" />
                    </button>
                  </div>
                );
              })}
            </div>
          </>
        )}
        <p className="mt-3 flex gap-2 text-xs text-zinc-400">
          <Target className="h-3.5 w-3.5 shrink-0" />
          As fotos ficam salvas só neste aparelho. A comparação é visual: o app não analisa a imagem automaticamente.
        </p>
      </Card>

      <p className="flex items-center gap-2 text-xs text-zinc-400">
        <TrendingDown className="h-3.5 w-3.5" /> A projeção assume que você preserva a massa magra ({proj.massaMagra.toLocaleString("pt-BR")} kg) e segue o déficit
        calórico da aba Dieta.
      </p>
    </div>
  );
}
