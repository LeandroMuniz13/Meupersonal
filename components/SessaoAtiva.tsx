"use client";

import { timer } from "@/lib/timer";
import type { Exercicio, Sessao, SessaoExercicio } from "@/lib/types";
import { cn, fmtDuracao } from "@/lib/utils";
import { Check, Flag, History, Plus, Trash2, X } from "lucide-react";
import { useEffect, useState, type Dispatch, type SetStateAction } from "react";
import { ExercisePicker } from "./ExercisePicker";
import { Button } from "./ui";

interface Props {
  mapa: Map<string, Exercicio>;
  exercicios: Exercicio[];
  sessao: Sessao;
  setSessao: Dispatch<SetStateAction<Sessao | null>>;
  historico: Sessao[];
  onFinalizar: () => void;
  onCancelar: () => void;
  onOpen: (id: string) => void;
}

export function ultimoDesempenho(historico: Sessao[], exId: string) {
  for (const s of historico) {
    const e = s.exercicios.find((x) => x.exId === exId);
    const feitas = e?.series.filter((x) => x.feita) ?? [];
    if (feitas.length) return feitas;
  }
  return null;
}

export function novoExercicioSessao(exId: string, historico: Sessao[], series = 3, repsAlvo = "8-12", descanso = 90): SessaoExercicio {
  const ultimo = ultimoDesempenho(historico, exId);
  const repsNum = parseInt(repsAlvo, 10) || 10;
  return {
    exId,
    repsAlvo,
    descanso,
    series: Array.from({ length: series }, (_, i) => ({
      reps: ultimo?.[i]?.reps ?? ultimo?.[0]?.reps ?? repsNum,
      carga: ultimo?.[i]?.carga ?? ultimo?.[0]?.carga ?? 0,
      feita: false
    }))
  };
}

export function SessaoAtiva({ mapa, exercicios, sessao, setSessao, historico, onFinalizar, onCancelar, onOpen }: Props) {
  const [picker, setPicker] = useState(false);
  const [, tick] = useState(0);

  useEffect(() => {
    const t = window.setInterval(() => tick((n) => n + 1), 30000);
    return () => window.clearInterval(t);
  }, []);

  const total = sessao.exercicios.reduce((a, e) => a + e.series.length, 0);
  const feitas = sessao.exercicios.reduce((a, e) => a + e.series.filter((s) => s.feita).length, 0);
  const volume = sessao.exercicios.reduce((a, e) => a + e.series.filter((s) => s.feita).reduce((b, s) => b + s.reps * s.carga, 0), 0);

  function updEx(idx: number, fn: (e: SessaoExercicio) => SessaoExercicio) {
    setSessao((s) => (s ? { ...s, exercicios: s.exercicios.map((e, i) => (i === idx ? fn(e) : e)) } : s));
  }

  const inp = "h-10 w-full rounded-xl border border-zinc-800 bg-zinc-950 text-center text-sm font-bold tabular-nums text-zinc-100 outline-none focus:ring-2 focus:ring-lime-400/40";

  return (
    <div className="space-y-4">
      <div className="sticky top-16 z-20 -mx-4 border-b border-zinc-900 bg-[#09090b]/95 px-4 py-3 backdrop-blur md:top-[72px]">
        <div className="flex items-center justify-between gap-3">
          <div className="min-w-0">
            <p className="text-[11px] font-bold uppercase tracking-widest text-lime-400">Treino em andamento · {fmtDuracao(sessao.inicio)}</p>
            <h2 className="truncate text-lg font-black text-white">{sessao.rotinaNome}</h2>
          </div>
          <Button variant="success" onClick={onFinalizar} disabled={feitas === 0}>
            <Flag className="h-4 w-4" /> Finalizar
          </Button>
        </div>
        <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-zinc-800">
          <div className="h-full rounded-full bg-emerald-500 transition-all" style={{ width: `${total ? (feitas / total) * 100 : 0}%` }} />
        </div>
        <p className="mt-1 text-xs text-zinc-500">
          {feitas}/{total} séries · volume {volume.toLocaleString("pt-BR")} kg
        </p>
      </div>

      {sessao.exercicios.map((e, idx) => {
        const ex = mapa.get(e.exId);
        const ultimo = ultimoDesempenho(historico, e.exId);
        const completo = e.series.length > 0 && e.series.every((s) => s.feita);
        return (
          <div key={`${e.exId}-${idx}`} className={cn("rounded-3xl border bg-zinc-900/60 p-4", completo ? "border-emerald-600/50" : "border-zinc-800")}>
            <div className="mb-3 flex items-center gap-3">
              {ex && (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={ex.imagens[0]} alt="" onClick={() => onOpen(ex.id)} className="h-14 w-16 cursor-pointer rounded-xl bg-white object-contain" />
              )}
              <div className="min-w-0 flex-1">
                <button onClick={() => ex && onOpen(ex.id)} className="line-clamp-2 text-left font-bold text-zinc-50 hover:underline">
                  {ex?.nome ?? e.exId}
                </button>
                <p className="text-xs text-zinc-500">Meta: {e.repsAlvo} reps · descanso {e.descanso}s</p>
                {ultimo && (
                  <p className="mt-0.5 flex items-center gap-1 text-[11px] text-sky-300/80">
                    <History className="h-3 w-3" /> Última vez: {ultimo.map((s) => (s.carga ? `${s.reps}×${s.carga}kg` : `${s.reps}`)).join(" · ")}
                  </p>
                )}
              </div>
              <Button
                size="icon"
                variant="ghost"
                aria-label="Remover exercício"
                onClick={() => setSessao((s) => (s ? { ...s, exercicios: s.exercicios.filter((_, i) => i !== idx) } : s))}
              >
                <Trash2 className="h-4 w-4" />
              </Button>
            </div>

            <div className="grid grid-cols-[28px_1fr_1fr_44px_28px] items-center gap-2 text-[11px] font-bold uppercase tracking-wider text-zinc-500">
              <span>#</span><span className="text-center">Carga (kg)</span><span className="text-center">Reps</span><span /><span />
            </div>
            <div className="mt-1 space-y-1.5">
              {e.series.map((s, si) => {
                const upd = (patch: Partial<typeof s>) => updEx(idx, (x) => ({ ...x, series: x.series.map((y, j) => (j === si ? { ...y, ...patch } : y)) }));
                return (
                  <div key={si} className={cn("grid grid-cols-[28px_1fr_1fr_44px_28px] items-center gap-2 rounded-xl", s.feita && "bg-emerald-500/10")}>
                    <span className="text-center text-sm font-bold text-zinc-400">{si + 1}</span>
                    <input type="number" inputMode="decimal" min={0} step={0.5} value={s.carga} onChange={(ev) => upd({ carga: Number(ev.target.value) || 0 })} className={inp} />
                    <input type="number" inputMode="numeric" min={0} value={s.reps} onChange={(ev) => upd({ reps: Number(ev.target.value) || 0 })} className={inp} />
                    <button
                      aria-label={s.feita ? "Desmarcar série" : "Concluir série"}
                      onClick={() => {
                        upd({ feita: !s.feita });
                        if (!s.feita && e.descanso > 0) timer.start(e.descanso);
                      }}
                      className={cn("grid h-10 w-11 place-items-center rounded-xl transition", s.feita ? "bg-emerald-500 text-white" : "bg-zinc-800 text-zinc-400 hover:bg-zinc-700")}
                    >
                      <Check className="h-5 w-5" />
                    </button>
                    <button
                      aria-label="Remover série"
                      onClick={() => updEx(idx, (x) => ({ ...x, series: x.series.filter((_, j) => j !== si) }))}
                      className="text-zinc-600 hover:text-red-400"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  </div>
                );
              })}
            </div>
            <Button
              size="sm"
              variant="ghost"
              className="mt-2 w-full"
              onClick={() => updEx(idx, (x) => ({ ...x, series: [...x.series, { ...(x.series.at(-1) ?? { reps: 10, carga: 0 }), feita: false }] }))}
            >
              <Plus className="h-4 w-4" /> Adicionar série
            </Button>
          </div>
        );
      })}

      <Button variant="secondary" className="w-full" onClick={() => setPicker(true)}>
        <Plus className="h-4 w-4" /> Adicionar exercício
      </Button>
      <Button variant="ghost" className="w-full text-red-300" onClick={() => confirm("Descartar este treino? Nada será salvo.") && onCancelar()}>
        Descartar treino
      </Button>

      <ExercisePicker
        open={picker}
        onClose={() => setPicker(false)}
        exercicios={exercicios}
        selecionados={sessao.exercicios.map((e) => e.exId)}
        onPick={(ex) => {
          setSessao((s) => (s ? { ...s, exercicios: [...s.exercicios, novoExercicioSessao(ex.id, historico)] } : s));
          setPicker(false);
        }}
      />
    </div>
  );
}
