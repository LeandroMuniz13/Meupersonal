"use client";

/**
 * Calendário da semana: faixa Seg–Dom com treinos, descanso e o que já foi feito,
 * e uma janela para mudar o dia de cada treino. Desenvolvido por Leandro Muniz.
 */
import { avisosSemana, DIAS, NOME_DIA } from "@/lib/agenda";
import type { Rotina, Sessao } from "@/lib/types";
import { cn, inicioSemana } from "@/lib/utils";
import { CalendarDays, Check, MoveRight, RotateCcw } from "lucide-react";
import { useMemo, useState } from "react";
import { Modal } from "./ui";

export interface ItemAgenda {
  dia: string;
  slot: number;
  rotina: Rotina;
}

const HOJE = () => DIAS[(new Date().getDay() + 6) % 7];

/** dias desta semana (Seg–Dom) em que houve treino com série feita */
export function diasTreinadosNaSemana(historico: Sessao[], agora = new Date()): Set<string> {
  const ini = inicioSemana(agora).getTime();
  const fim = ini + 7 * 864e5;
  const out = new Set<string>();
  for (const h of historico) {
    const t = new Date(h.inicio).getTime();
    if (t >= ini && t < fim && h.exercicios.some((e) => e.series.some((x) => x.feita))) out.add(DIAS[(new Date(h.inicio).getDay() + 6) % 7]);
  }
  return out;
}

export function FaixaSemana({ agenda, historico, onOrganizar }: { agenda: ItemAgenda[]; historico: Sessao[]; onOrganizar: () => void }) {
  const feitos = useMemo(() => diasTreinadosNaSemana(historico), [historico]);
  const hoje = HOJE();
  return (
    <div className="rounded-[22px] border border-zinc-800/80 bg-zinc-900/70 p-3">
      <div className="mb-2.5 flex items-center justify-between gap-2 px-1">
        <span className="flex items-center gap-2 text-sm font-semibold text-white"><CalendarDays className="h-4 w-4 text-lime-400" /> Sua semana</span>
        <button onClick={onOrganizar} className="min-h-9 rounded-full border border-zinc-700 px-3 text-xs font-semibold text-zinc-200 hover:border-lime-400/60">
          Organizar
        </button>
      </div>
      <ol className="grid grid-cols-7 gap-1" aria-label="Treinos da semana">
        {DIAS.map((d) => {
          const it = agenda.find((a) => a.dia === d);
          const feito = feitos.has(d);
          return (
            <li
              key={d}
              aria-label={`${NOME_DIA[d]}: ${it ? it.rotina.nome : "descanso"}${feito ? ", treino feito" : ""}${d === hoje ? ", hoje" : ""}`}
              className={cn(
                "flex min-w-0 flex-col items-center gap-1 rounded-2xl px-0.5 py-2",
                d === hoje ? "bg-lime-400/10 ring-1 ring-lime-400/60" : "",
              )}
            >
              <span className={cn("text-[10px] font-semibold uppercase min-[360px]:text-[11px]", d === hoje ? "text-lime-300" : "text-zinc-400")}>{d}</span>
              <span
                className={cn(
                  "grid h-8 w-8 place-items-center rounded-full text-[11px] font-bold",
                  feito ? "bg-lime-400 text-zinc-950" : it ? "border border-lime-400/60 text-lime-300" : "text-zinc-600"
                )}
                aria-hidden
              >
                {feito ? <Check className="h-4 w-4" strokeWidth={3} /> : it ? it.rotina.nome.trim().charAt(0).toUpperCase() : "·"}
              </span>
            </li>
          );
        })}
      </ol>
    </div>
  );
}

export function OrganizarSemana({
  open,
  onClose,
  agenda,
  personalizada,
  onMover,
  onRestaurar
}: {
  open: boolean;
  onClose: () => void;
  agenda: ItemAgenda[];
  personalizada: boolean;
  onMover: (slot: number, dia: string) => void;
  onRestaurar: () => void;
}) {
  const [sel, setSel] = useState<number | null>(null);
  const avisos = useMemo(() => avisosSemana(agenda), [agenda]);
  const escolhido = agenda.find((a) => a.slot === sel);
  const hoje = HOJE();
  return (
    <Modal open={open} onClose={() => { setSel(null); onClose(); }} title="Organizar a semana">
      <div className="space-y-4 p-4 pb-[calc(1rem+env(safe-area-inset-bottom))]">
        <p className="text-sm text-zinc-300" aria-live="polite">
          {escolhido ? (
            <>Agora toque no dia para onde quer levar <strong className="text-white">{escolhido.rotina.nome}</strong>. Se já tiver treino lá, os dois trocam.</>
          ) : (
            "Toque num treino para escolher e depois no dia novo. Os outros dias ficam de descanso."
          )}
        </p>
        <ul className="space-y-2">
          {DIAS.map((d) => {
            const it = agenda.find((a) => a.dia === d);
            const marcado = it && it.slot === sel;
            const destino = sel !== null && !marcado;
            return (
              <li key={d}>
                <button
                  onClick={() => {
                    if (sel === null) {
                      if (it) setSel(it.slot);
                      return;
                    }
                    if (marcado) return setSel(null);
                    onMover(sel, d);
                    setSel(null);
                  }}
                  aria-pressed={!!marcado}
                  className={cn(
                    "flex min-h-[56px] w-full items-center gap-3 rounded-2xl border px-3.5 py-2 text-left transition",
                    marcado ? "border-lime-400 bg-lime-400/15" : destino ? "border-dashed border-zinc-600 bg-zinc-900 hover:border-lime-400/70" : "border-zinc-800 bg-zinc-900",
                    !it && sel === null && "cursor-default"
                  )}
                >
                  <span className={cn("w-16 shrink-0 text-sm font-semibold", d === hoje ? "text-lime-300" : "text-zinc-300")}>
                    {NOME_DIA[d]}
                    {d === hoje && <span className="block text-[11px] font-normal text-lime-300/80">hoje</span>}
                  </span>
                  <span className="min-w-0 flex-1">
                    {it ? <span className="block text-[15px] font-semibold leading-snug text-white">{it.rotina.nome}</span> : <span className="text-sm text-zinc-500">Descanso</span>}
                  </span>
                  {destino && <MoveRight className="h-4 w-4 shrink-0 text-lime-400" aria-hidden />}
                </button>
              </li>
            );
          })}
        </ul>
        {avisos.map((a) => (
          <p key={a} className="rounded-xl bg-amber-400/10 px-3 py-2 text-xs text-amber-300">{a}</p>
        ))}
        <div className="grid gap-2">
          <button onClick={() => { setSel(null); onClose(); }} className="flex min-h-12 items-center justify-center rounded-full bg-lime-400 font-bold text-zinc-950 hover:bg-lime-300">
            Pronto
          </button>
          {personalizada && (
            <button onClick={() => { setSel(null); onRestaurar(); }} className="flex min-h-11 items-center justify-center gap-2 rounded-full text-sm font-semibold text-zinc-300">
              <RotateCcw className="h-4 w-4" /> Voltar aos dias do plano
            </button>
          )}
        </div>
      </div>
    </Modal>
  );
}
