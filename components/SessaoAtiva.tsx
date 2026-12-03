"use client";

import { timer } from "@/lib/timer";
import type { Exercicio, Sessao, SessaoExercicio } from "@/lib/types";
import { cn, fmtDuracao, formatSeconds } from "@/lib/utils";
import { beep } from "@/lib/timer";
import { Check, Flag, History, Pause, Play, Plus, SkipForward, Trash2, X } from "lucide-react";
import { useEffect, useState, useSyncExternalStore, type Dispatch, type SetStateAction } from "react";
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


/** Painel principal: cronômetro circular (descanso ou tempo de treino), exercício atual e botão de concluir série */
function PainelTreino({ sessao, setSessao, mapa, feitas, total, onOpen }: { sessao: Sessao; setSessao: Dispatch<SetStateAction<Sessao | null>>; mapa: Map<string, Exercicio>; feitas: number; total: number; onOpen: (id: string) => void }) {
  const t = useSyncExternalStore(timer.subscribe, timer.get, timer.get);
  const [, tick] = useState(0);
  useEffect(() => {
    const id = window.setInterval(() => {
      if (t.endAt && Date.now() >= t.endAt) {
        beep();
        timer.stop();
      }
      tick((n) => n + 1);
    }, 250);
    return () => window.clearInterval(id);
  }, [t.endAt]);

  const descansando = t.endAt != null || t.pausedRemaining != null;
  const restante = t.endAt ? Math.max(0, (t.endAt - Date.now()) / 1000) : (t.pausedRemaining ?? 0) / 1000;
  const decorrido = Math.max(0, (Date.now() - new Date(sessao.inicio).getTime()) / 1000);
  const frac = descansando ? (t.duration ? 1 - restante / t.duration : 0) : total ? feitas / total : 0;

  const idx = sessao.exercicios.findIndex((e) => e.series.some((x) => !x.feita));
  const atual = idx >= 0 ? sessao.exercicios[idx] : null;
  const ex = atual ? mapa.get(atual.exId) : undefined;
  const serieAtual = atual ? atual.series.findIndex((x) => !x.feita) : -1;

  function concluir() {
    if (!atual) return;
    setSessao((s) =>
      s ? { ...s, exercicios: s.exercicios.map((e, i) => (i === idx ? { ...e, series: e.series.map((x, j) => (j === serieAtual ? { ...x, feita: true } : x)) } : e)) } : s
    );
    if (atual.descanso > 0) timer.start(atual.descanso);
  }

  const R = 88;
  const C = 2 * Math.PI * R;
  return (
    <section className="rounded-[2rem] border border-zinc-800 bg-gradient-to-b from-zinc-900 to-[#101012] p-5 text-center">
      <div className="relative mx-auto grid h-56 w-56 place-items-center">
        <svg className="absolute inset-0 -rotate-90" viewBox="0 0 200 200">
          <circle cx="100" cy="100" r={R} className="fill-none stroke-zinc-800" strokeWidth="12" />
          <circle cx="100" cy="100" r={R} className="fill-none stroke-lime-400 transition-[stroke-dashoffset]" strokeWidth="12" strokeLinecap="round" strokeDasharray={C} strokeDashoffset={C * (1 - Math.min(1, Math.max(0, frac)))} />
        </svg>
        <div>
          <p className="text-5xl font-black tabular-nums text-white">{formatSeconds(descansando ? restante : decorrido)}</p>
          <p className="mt-1 text-xs font-bold uppercase tracking-[0.16em] text-lime-400">{descansando ? (t.endAt ? "Descanso" : "Pausado") : "Tempo de treino"}</p>
        </div>
      </div>

      {descansando ? (
        <div className="mt-3 flex items-center justify-center gap-3">
          <button onClick={() => timer.add(-15)} className="grid h-12 w-12 place-items-center rounded-full bg-zinc-800 text-xs font-black text-zinc-200 hover:bg-zinc-700" aria-label="Menos 15 segundos">−15</button>
          <button onClick={() => (t.endAt ? timer.pause() : timer.resume())} className="grid h-16 w-16 place-items-center rounded-full bg-lime-400 text-zinc-950 hover:bg-lime-300" aria-label={t.endAt ? "Pausar" : "Retomar"}>
            {t.endAt ? <Pause className="h-7 w-7" /> : <Play className="h-7 w-7" />}
          </button>
          <button onClick={() => timer.stop()} className="grid h-12 w-12 place-items-center rounded-full bg-zinc-800 text-zinc-200 hover:bg-zinc-700" aria-label="Pular descanso">
            <SkipForward className="h-5 w-5" />
          </button>
        </div>
      ) : atual ? (
        <button onClick={concluir} className="mt-3 inline-flex h-14 w-full max-w-sm items-center justify-center gap-2 rounded-full bg-lime-400 text-base font-black text-zinc-950 transition hover:bg-lime-300 active:scale-[0.98]">
          <Check className="h-5 w-5" /> Concluir série {serieAtual + 1} de {atual.series.length}
        </button>
      ) : (
        <p className="mt-3 text-sm font-bold text-lime-300">Todas as séries feitas. Toque em Finalizar!</p>
      )}

      {atual && (
        <button onClick={() => ex && onOpen(ex.id)} className="mt-4 flex w-full items-center gap-3 rounded-2xl bg-zinc-950/70 p-2 text-left">
          {ex && (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={ex.imagens[0]} alt="" className="h-14 w-16 shrink-0 rounded-xl bg-white object-contain" />
          )}
          <span className="min-w-0 flex-1">
            <span className="block text-[11px] font-bold uppercase tracking-wider text-zinc-500">Agora</span>
            <span className="line-clamp-1 block font-bold text-white">{ex?.nome ?? atual.exId}</span>
            <span className="text-xs text-zinc-400">Meta {atual.repsAlvo} reps · descanso {atual.descanso}s</span>
          </span>
        </button>
      )}
    </section>
  );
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
          <Button onClick={onFinalizar} disabled={feitas === 0}>
            <Flag className="h-4 w-4" /> Finalizar
          </Button>
        </div>
        <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-zinc-800">
          <div className="h-full rounded-full bg-lime-400 transition-all" style={{ width: `${total ? (feitas / total) * 100 : 0}%` }} />
        </div>
        <p className="mt-1 text-xs text-zinc-500">
          {feitas}/{total} séries · volume {volume.toLocaleString("pt-BR")} kg
        </p>
      </div>

      <PainelTreino sessao={sessao} setSessao={setSessao} mapa={mapa} feitas={feitas} total={total} onOpen={onOpen} />

      <div className="flex items-center justify-between px-1">
        <h3 className="font-black text-white">Checklist de séries</h3>
        <span className="rounded-full bg-zinc-800 px-3 py-1 text-xs font-bold text-zinc-300">{feitas} de {total}</span>
      </div>

      {sessao.exercicios.map((e, idx) => {
        const ex = mapa.get(e.exId);
        const ultimo = ultimoDesempenho(historico, e.exId);
        const completo = e.series.length > 0 && e.series.every((s) => s.feita);
        return (
          <div key={`${e.exId}-${idx}`} className={cn("rounded-3xl border bg-zinc-900/60 p-4", completo ? "border-lime-400/50" : "border-zinc-800")}>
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
                  <div key={si} className={cn("grid grid-cols-[28px_1fr_1fr_44px_28px] items-center gap-2 rounded-xl", s.feita && "bg-lime-400/10")}>
                    <span className="text-center text-sm font-bold text-zinc-400">{si + 1}</span>
                    <input type="number" inputMode="decimal" min={0} step={0.5} value={s.carga} onChange={(ev) => upd({ carga: Number(ev.target.value) || 0 })} className={inp} />
                    <input type="number" inputMode="numeric" min={0} value={s.reps} onChange={(ev) => upd({ reps: Number(ev.target.value) || 0 })} className={inp} />
                    <button
                      aria-label={s.feita ? "Desmarcar série" : "Concluir série"}
                      onClick={() => {
                        upd({ feita: !s.feita });
                        if (!s.feita && e.descanso > 0) timer.start(e.descanso);
                      }}
                      className={cn("grid h-10 w-11 place-items-center rounded-xl transition", s.feita ? "bg-lime-400 text-zinc-950" : "bg-zinc-800 text-zinc-400 hover:bg-zinc-700")}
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
