"use client";

import { timer } from "@/lib/timer";
import type { Exercicio, Sessao, SessaoExercicio } from "@/lib/types";
import { cn, fmtDuracao, formatSeconds, nomeLegivel } from "@/lib/utils";
import { beep } from "@/lib/timer";
import { Check, ChevronRight, Flag, History, Pause, Play, Plus, Repeat, SkipForward, Timer as TimerIcon, Trash2, X } from "lucide-react";
import { useEffect, useState, useSyncExternalStore, type Dispatch, type SetStateAction } from "react";
import { ExercisePicker } from "./ExercisePicker";
import { MetaChip, RoundAction } from "./premium";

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

  const R = 90;
  const C = 2 * Math.PI * R;
  const pct = Math.min(1, Math.max(0, frac));
  return (
    <section className="relative isolate overflow-hidden rounded-[28px] border border-zinc-800/80 bg-zinc-900/70 p-5 text-center">
      <div className="pointer-events-none absolute left-1/2 top-10 -z-10 h-56 w-56 -translate-x-1/2 rounded-full bg-lime-400/10 blur-3xl" />
      <div className="relative mx-auto grid aspect-square w-full max-w-[260px] place-items-center">
        <svg className="absolute inset-0 -rotate-90" viewBox="0 0 200 200" aria-hidden>
          <circle cx="100" cy="100" r={R} className="fill-none stroke-zinc-800" strokeWidth="10" />
          <circle
            cx="100"
            cy="100"
            r={R}
            className="fill-none stroke-lime-400 transition-[stroke-dashoffset] duration-300 [filter:drop-shadow(0_0_6px_rgb(var(--ac-400)/0.45))]"
            strokeWidth="10"
            strokeLinecap="round"
            strokeDasharray={C}
            strokeDashoffset={C * (1 - pct)}
          />
        </svg>
        <div>
          <p className="font-display text-[3.5rem] font-bold leading-none tabular-nums tracking-tight text-white">{formatSeconds(descansando ? restante : decorrido)}</p>
          <p className="mt-2 text-sm font-semibold text-lime-400">{descansando ? (t.endAt ? "Descanso" : "Pausado") : "Tempo de treino"}</p>
          {!descansando && total > 0 && <p className="mt-0.5 text-xs text-zinc-400">{feitas} de {total} séries</p>}
        </div>
      </div>

      {descansando ? (
        <div className="mt-4 flex items-center justify-center gap-5">
          <RoundAction tamanho="md" onClick={() => timer.add(-15)} aria-label="Menos 15 segundos" className="h-12 w-12 text-xs font-bold">−15</RoundAction>
          <RoundAction tom="lime" tamanho="lg" onClick={() => (t.endAt ? timer.pause() : timer.resume())} aria-label={t.endAt ? "Pausar" : "Retomar"} className="h-16 w-16">
            {t.endAt ? <Pause className="h-7 w-7 fill-current" /> : <Play className="ml-0.5 h-7 w-7 fill-current" />}
          </RoundAction>
          <RoundAction tamanho="md" onClick={() => timer.stop()} aria-label="Pular descanso" className="h-12 w-12">
            <SkipForward className="h-5 w-5 fill-current" />
          </RoundAction>
        </div>
      ) : atual ? (
        <button onClick={concluir} className="mt-4 inline-flex h-14 w-full max-w-sm items-center justify-center gap-2 rounded-full bg-lime-400 text-base font-semibold text-zinc-950 shadow-[0_0_28px_-8px] shadow-lime-400/70 transition hover:bg-lime-300 active:scale-[0.98]">
          <Check className="h-5 w-5" /> Concluir série {serieAtual + 1} de {atual.series.length}
        </button>
      ) : (
        total === 0 ? (
          <p className="mt-4 text-sm font-medium text-zinc-400">Adicione um exercício abaixo para começar.</p>
        ) : (
          <p className="mt-4 text-sm font-semibold text-lime-300">Todas as séries feitas. Toque em Finalizar!</p>
        )
      )}

      {atual && (
        <button onClick={() => ex && onOpen(ex.id)} className="group mt-5 flex w-full items-stretch overflow-hidden rounded-[22px] border border-zinc-800/80 bg-zinc-950/60 text-left transition hover:border-zinc-700">
          {ex && (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={ex.imagens[0]} alt="" className={cn("w-[30%] max-w-[110px] shrink-0 object-contain p-1.5", ex.ilustrado ? "bg-zinc-900" : "bg-white")} />
          )}
          <span className="flex min-w-0 flex-1 items-center gap-2 p-3.5">
            <span className="min-w-0 flex-1">
              <span className="block text-[11px] font-semibold uppercase tracking-wider text-lime-400">Agora</span>
              <span className="line-clamp-2 block font-display text-[15px] font-bold leading-snug text-white">{ex?.nome ?? nomeLegivel(atual.exId)}</span>
              <span className="mt-1 flex flex-wrap gap-x-3 gap-y-1">
                <MetaChip icon={<Repeat />}>{atual.repsAlvo} reps</MetaChip>
                <MetaChip icon={<TimerIcon />}>{atual.descanso}s</MetaChip>
              </span>
            </span>
            <span aria-hidden className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-white/10 text-white"><ChevronRight className="h-4 w-4" /></span>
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

  const inp = "h-10 w-full rounded-full border border-zinc-800 bg-zinc-950 text-center text-sm font-semibold tabular-nums text-zinc-100 outline-none focus:ring-2 focus:ring-lime-400/40";

  return (
    <div className="space-y-5">
      <div className="sticky top-16 z-20 -mx-4 border-b border-zinc-900 bg-[#09090b]/95 px-4 py-3 backdrop-blur md:top-[72px]">
        <div className="flex items-center justify-between gap-3">
          <div className="min-w-0">
            <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-lime-400">Treino em andamento · {fmtDuracao(sessao.inicio)}</p>
            <h1 className="truncate font-display text-xl font-bold leading-tight text-white ![text-wrap:nowrap]">{sessao.rotinaNome}</h1>
          </div>
          <button
            onClick={feitas === 0 ? () => { if (total === 0 || confirm("Sair do treino? Os exercícios montados aqui não serão salvos.")) onCancelar(); } : onFinalizar}
            aria-label={feitas === 0 ? "Sair do treino sem salvar (nenhuma série feita)" : "Finalizar e salvar o treino"}
            className={cn(
              "inline-flex h-10 shrink-0 items-center gap-1.5 rounded-full px-4 text-sm font-semibold transition active:scale-95",
              feitas === 0 ? "border border-zinc-700 bg-white/5 text-zinc-200 hover:bg-white/10" : "bg-lime-400 text-zinc-950 hover:bg-lime-300",
            )}
          >
            {feitas === 0 ? <><X className="h-4 w-4" /> Sair</> : <><Flag className="h-4 w-4" /> Finalizar</>}
          </button>
        </div>
        <div className="mt-2.5 h-1.5 overflow-hidden rounded-full bg-zinc-800">
          <div className="h-full rounded-full bg-lime-400 transition-all" style={{ width: `${total ? (feitas / total) * 100 : 0}%` }} />
        </div>
        <p className="mt-1.5 text-xs text-zinc-400">
          {feitas}/{total} séries · volume {volume.toLocaleString("pt-BR")} kg
        </p>
      </div>

      <PainelTreino sessao={sessao} setSessao={setSessao} mapa={mapa} feitas={feitas} total={total} onOpen={onOpen} />

      <div className="flex items-end justify-between gap-3 px-1">
        <h2 className="font-display text-xl font-bold text-white">Checklist de séries</h2>
        <span className="text-sm font-semibold tabular-nums text-zinc-400"><span className="text-lime-400">{feitas}</span> de {total}</span>
      </div>

      {sessao.exercicios.map((e, idx) => {
        const ex = mapa.get(e.exId);
        const ultimo = ultimoDesempenho(historico, e.exId);
        const completo = e.series.length > 0 && e.series.every((s) => s.feita);
        return (
          <div key={`${e.exId}-${idx}`} className={cn("overflow-hidden rounded-[22px] border bg-zinc-900/70", completo ? "border-lime-400/50" : "border-zinc-800/80")}>
            <div className="flex items-stretch">
              {ex && (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={ex.imagens[0]} alt="" onClick={() => onOpen(ex.id)} className={cn("w-[26%] max-w-[96px] shrink-0 cursor-pointer object-contain p-1", ex.ilustrado ? "bg-zinc-900" : "bg-white")} />
              )}
              <div className="flex min-w-0 flex-1 items-start gap-2 p-3.5">
                <div className="min-w-0 flex-1">
                  <button onClick={() => ex && onOpen(ex.id)} className="line-clamp-2 text-left font-display text-[15px] font-bold leading-snug text-white hover:underline">
                    {ex?.nome ?? nomeLegivel(e.exId)}
                  </button>
                  <div className="mt-1 flex flex-wrap gap-x-3 gap-y-1">
                    <MetaChip icon={<Repeat />}>Meta {e.repsAlvo}</MetaChip>
                    <MetaChip icon={<TimerIcon />}>{e.descanso}s</MetaChip>
                    {completo && <MetaChip icon={<Check />} className="text-lime-300">Feito</MetaChip>}
                  </div>
                  {ultimo && (
                    <p className="mt-1 flex items-center gap-1 text-[11px] text-sky-300/80">
                      <History className="h-3 w-3 shrink-0" /> <span className="line-clamp-1">Última vez: {ultimo.map((s) => (s.carga ? `${s.reps}×${s.carga}kg` : `${s.reps}`)).join(" · ")}</span>
                    </p>
                  )}
                </div>
                <button
                  aria-label="Remover exercício"
                  onClick={() => setSessao((s) => (s ? { ...s, exercicios: s.exercicios.filter((_, i) => i !== idx) } : s))}
                  className="grid h-8 w-8 shrink-0 place-items-center rounded-full text-zinc-400 transition hover:bg-white/10 hover:text-red-300"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </div>

            <div className="border-t border-zinc-800/80 px-3.5 pb-3 pt-2.5">
              <div className="grid grid-cols-[44px_1fr_1fr_44px] items-center gap-2 text-[11px] font-semibold uppercase tracking-wider text-zinc-400">
                <span className="text-center">Série</span><span className="text-center">Carga (kg)</span><span className="text-center">Reps</span><span />
              </div>
              <div className="mt-1.5 space-y-1.5">
                {e.series.map((s, si) => {
                  const upd = (patch: Partial<typeof s>) => updEx(idx, (x) => ({ ...x, series: x.series.map((y, j) => (j === si ? { ...y, ...patch } : y)) }));
                  return (
                    <div key={si} className={cn("grid grid-cols-[44px_1fr_1fr_44px] items-center gap-2 rounded-2xl py-0.5 transition", s.feita && "bg-lime-400/[0.07]")}>
                      <button
                        aria-label={s.feita ? "Desmarcar série" : "Concluir série"}
                        aria-pressed={s.feita}
                        onClick={() => {
                          upd({ feita: !s.feita });
                          if (!s.feita && e.descanso > 0) timer.start(e.descanso);
                        }}
                        className={cn(
                          "mx-auto grid h-9 w-9 place-items-center rounded-xl border-2 text-sm font-bold tabular-nums transition active:scale-95",
                          s.feita ? "border-lime-400 bg-lime-400 text-zinc-950 shadow-[0_0_16px_-6px] shadow-lime-400/70" : "border-zinc-700 text-zinc-400 hover:border-lime-400/60"
                        )}
                      >
                        {s.feita ? <Check className="h-5 w-5" strokeWidth={3} /> : si + 1}
                      </button>
                      <input type="number" inputMode="decimal" min={0} step={0.5} value={s.carga} aria-label={`Carga da série ${si + 1}`} onChange={(ev) => upd({ carga: Number(ev.target.value) || 0 })} className={inp} />
                      <input type="number" inputMode="numeric" min={0} value={s.reps} aria-label={`Repetições da série ${si + 1}`} onChange={(ev) => upd({ reps: Number(ev.target.value) || 0 })} className={inp} />
                      <button
                        aria-label={`Remover série ${si + 1}`}
                        onClick={() => {
                          if (s.feita && !confirm(`Remover a série ${si + 1}, que já foi feita?`)) return;
                          updEx(idx, (x) => ({ ...x, series: x.series.filter((_, j) => j !== si) }));
                        }}
                        className="grid h-11 w-11 place-items-center rounded-xl text-zinc-500 hover:bg-red-500/10 hover:text-red-400"
                      >
                        <X className="h-4 w-4" />
                      </button>
                    </div>
                  );
                })}
              </div>
              <button
                className="mt-2 inline-flex h-9 w-full items-center justify-center gap-1.5 rounded-full text-sm font-medium text-zinc-400 transition hover:bg-white/5 hover:text-white"
                onClick={() => updEx(idx, (x) => ({ ...x, series: [...x.series, { ...(x.series.at(-1) ?? { reps: 10, carga: 0 }), feita: false }] }))}
              >
                <Plus className="h-4 w-4" /> Adicionar série
              </button>
            </div>
          </div>
        );
      })}

      <button onClick={() => setPicker(true)} className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-full bg-white/10 text-sm font-semibold text-white transition hover:bg-white/20">
        <Plus className="h-4 w-4" /> Adicionar exercício
      </button>
      <button className="inline-flex h-11 w-full items-center justify-center rounded-full text-sm font-medium text-red-300 transition hover:bg-red-500/10" onClick={() => confirm("Descartar este treino? Nada será salvo.") && onCancelar()}>
        Descartar treino
      </button>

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
