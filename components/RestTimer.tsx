"use client";

import { beep, timer } from "@/lib/timer";
import { formatSeconds } from "@/lib/utils";
import { Pause, Play, SkipForward, Timer, X } from "lucide-react";
import { useEffect, useState, useSyncExternalStore } from "react";
import { RoundAction } from "./premium";

const presets = [30, 60, 90, 120, 180];

export function RestTimer() {
  const s = useSyncExternalStore(timer.subscribe, timer.get, timer.get);
  const [, tick] = useState(0);

  useEffect(() => {
    if (!s.endAt) return;
    const t = window.setInterval(() => {
      if (s.endAt && Date.now() >= s.endAt) {
        beep();
        timer.stop();
      }
      tick((n) => n + 1);
    }, 250);
    return () => window.clearInterval(t);
  }, [s.endAt]);

  const restante = s.endAt ? (s.endAt - Date.now()) / 1000 : s.pausedRemaining != null ? s.pausedRemaining / 1000 : 0;
  const ativo = s.endAt != null || s.pausedRemaining != null;
  const progresso = ativo && s.duration ? 1 - restante / s.duration : 0;

  if (!s.open) {
    return (
      <button
        onClick={() => timer.setOpen(true)}
        className="fixed bottom-[calc(5.75rem+env(safe-area-inset-bottom))] right-3 z-40 grid h-11 w-11 place-items-center rounded-full border border-zinc-700/80 bg-zinc-900/90 shadow-lg shadow-black/50 backdrop-blur-md transition active:scale-95 md:bottom-6 md:right-6"
        aria-label="Abrir cronômetro de descanso"
      >
        <Timer className="h-5 w-5 text-lime-300" />
      </button>
    );
  }

  const R = 26;
  const C = 2 * Math.PI * R;
  return (
    <div className="fixed bottom-[calc(5.75rem+env(safe-area-inset-bottom))] left-3 right-3 z-40 mx-auto max-w-md rounded-[28px] border border-zinc-800/80 bg-zinc-950/95 p-4 shadow-2xl shadow-black/60 backdrop-blur-xl md:bottom-6 md:left-auto md:right-6 md:w-96">
      <div className="flex items-center gap-4">
        <div className="relative grid h-16 w-16 shrink-0 place-items-center">
          <svg className="absolute inset-0 -rotate-90" viewBox="0 0 64 64" aria-hidden>
            <circle cx="32" cy="32" r={R} className="fill-none stroke-zinc-800" strokeWidth="5" />
            <circle cx="32" cy="32" r={R} className="fill-none stroke-lime-400 transition-[stroke-dashoffset] duration-300" strokeWidth="5" strokeLinecap="round" strokeDasharray={C} strokeDashoffset={C * (1 - Math.min(1, Math.max(0, progresso)))} />
          </svg>
          <Timer className="h-5 w-5 text-lime-300" />
        </div>
        <div className="min-w-0 flex-1">
          <p className="text-xs font-semibold text-lime-400">{ativo ? (s.endAt ? "Descanso" : "Pausado") : "Cronômetro de descanso"}</p>
          <p className="font-display text-3xl font-bold leading-tight tabular-nums text-white">{formatSeconds(ativo ? restante : s.duration)}</p>
        </div>
        <button onClick={() => timer.setOpen(false)} className="grid h-9 w-9 shrink-0 place-items-center self-start rounded-full bg-white/10 text-zinc-300 hover:bg-white/20" aria-label="Minimizar">
          <X className="h-4 w-4" />
        </button>
      </div>
      <div className="mt-3 flex flex-wrap items-center gap-2">
        {ativo ? (
          <>
            <RoundAction tom="lime" onClick={() => (s.endAt ? timer.pause() : timer.resume())} aria-label={s.endAt ? "Pausar" : "Retomar"} className="h-11 w-11">
              {s.endAt ? <Pause className="h-5 w-5 fill-current" /> : <Play className="ml-0.5 h-5 w-5 fill-current" />}
            </RoundAction>
            <button onClick={() => timer.add(15)} className="h-11 rounded-full bg-white/10 px-4 text-sm font-semibold text-white hover:bg-white/20">+15s</button>
            <button onClick={() => timer.stop()} className="ml-auto inline-flex h-11 items-center gap-1.5 rounded-full px-4 text-sm font-semibold text-zinc-300 hover:bg-white/10">
              <SkipForward className="h-4 w-4" /> Pular
            </button>
          </>
        ) : (
          presets.map((p) => (
            <button
              key={p}
              onClick={() => timer.start(p)}
              className="h-10 flex-1 rounded-full border border-zinc-800 bg-zinc-900 px-2 text-sm font-semibold text-zinc-200 transition hover:border-lime-400 hover:bg-lime-400 hover:text-zinc-950"
            >
              {p < 60 ? `${p}s` : p % 60 ? `${Math.floor(p / 60)}:${String(p % 60).padStart(2, "0")}` : `${p / 60}min`}
            </button>
          ))
        )}
      </div>
    </div>
  );
}
