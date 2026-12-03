"use client";

import { beep, timer } from "@/lib/timer";
import { formatSeconds } from "@/lib/utils";
import { Pause, Play, Timer, X } from "lucide-react";
import { useEffect, useState, useSyncExternalStore } from "react";
import { Button } from "./ui";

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
        className="fixed bottom-[calc(5.75rem+env(safe-area-inset-bottom))] right-3 z-40 grid h-11 w-11 place-items-center rounded-full border border-zinc-700/80 bg-zinc-900/85 shadow-lg shadow-black/50 backdrop-blur-md transition active:scale-95 md:bottom-6 md:right-6"
        aria-label="Abrir cronômetro de descanso"
      >
        <Timer className="h-5 w-5 text-lime-300" />
      </button>
    );
  }

  return (
    <div className="fixed bottom-[calc(5.75rem+env(safe-area-inset-bottom))] left-3 right-3 z-40 mx-auto max-w-md rounded-3xl border border-zinc-800 bg-zinc-950/95 p-3 shadow-2xl shadow-black/60 backdrop-blur-xl md:bottom-6 md:left-auto md:right-6 md:w-96">
      <div className="flex items-center gap-3">
        <div className="relative grid h-14 w-14 shrink-0 place-items-center">
          <svg className="absolute inset-0 -rotate-90" viewBox="0 0 56 56">
            <circle cx="28" cy="28" r="24" className="fill-none stroke-zinc-800" strokeWidth="5" />
            <circle
              cx="28"
              cy="28"
              r="24"
              className="fill-none stroke-lime-400"
              strokeWidth="5"
              strokeLinecap="round"
              strokeDasharray={150.8}
              strokeDashoffset={150.8 * (1 - progresso)}
            />
          </svg>
          <Timer className="h-5 w-5 text-lime-300" />
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex items-center justify-between">
            <p className="text-2xl font-black tabular-nums text-white">{formatSeconds(ativo ? restante : s.duration)}</p>
            <button onClick={() => timer.setOpen(false)} className="rounded-lg p-1 text-zinc-500 hover:bg-zinc-800" aria-label="Minimizar">
              <X className="h-4 w-4" />
            </button>
          </div>
          <div className="mt-1 flex flex-wrap gap-1">
            {ativo ? (
              <>
                <Button size="sm" onClick={() => (s.endAt ? timer.pause() : timer.resume())}>
                  {s.endAt ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
                  {s.endAt ? "Pausar" : "Retomar"}
                </Button>
                <Button size="sm" variant="secondary" onClick={() => timer.add(15)}>+15s</Button>
                <Button size="sm" variant="ghost" onClick={() => timer.stop()}>Pular</Button>
              </>
            ) : (
              presets.map((p) => (
                <button
                  key={p}
                  onClick={() => timer.start(p)}
                  className="rounded-xl bg-zinc-800 px-2.5 py-1.5 text-xs font-bold text-zinc-300 hover:bg-lime-400 hover:text-zinc-950"
                >
                  {p < 60 ? `${p}s` : p % 60 ? `${Math.floor(p / 60)}:${String(p % 60).padStart(2, "0")}` : `${p / 60}min`}
                </button>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
