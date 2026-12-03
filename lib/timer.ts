"use client";

/** Cronômetro de descanso global (baseado em timestamp: continua certo com a aba em segundo plano). */
export interface TimerState {
  endAt: number | null;
  duration: number;
  pausedRemaining: number | null;
  open: boolean;
}

let state: TimerState = { endAt: null, duration: 90, pausedRemaining: null, open: false };
const listeners = new Set<() => void>();

function set(patch: Partial<TimerState>) {
  state = { ...state, ...patch };
  listeners.forEach((l) => l());
}

let audioCtx: AudioContext | null = null;
function getAudio() {
  if (typeof window === "undefined") return null;
  if (!audioCtx) {
    const Ctx =
      window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Ctx) return null;
    audioCtx = new Ctx();
  }
  if (audioCtx.state === "suspended") void audioCtx.resume();
  return audioCtx;
}

export function beep() {
  const ctx = getAudio();
  if (ctx) {
    [0, 0.25, 0.5].forEach((offset, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.value = i === 2 ? 1175 : 880;
      const t = ctx.currentTime + offset;
      gain.gain.setValueAtTime(0.001, t);
      gain.gain.exponentialRampToValueAtTime(0.4, t + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.2);
      osc.connect(gain).connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.22);
    });
  }
  if ("vibrate" in navigator) navigator.vibrate([200, 100, 200]);
}

export const timer = {
  get: () => state,
  subscribe(l: () => void) {
    listeners.add(l);
    return () => {
      listeners.delete(l);
    };
  },
  start(seconds: number) {
    getAudio(); // desbloqueia o áudio no gesto do usuário
    set({ endAt: Date.now() + seconds * 1000, duration: seconds, pausedRemaining: null, open: true });
  },
  pause() {
    if (state.endAt) set({ pausedRemaining: Math.max(0, state.endAt - Date.now()), endAt: null });
  },
  resume() {
    if (state.pausedRemaining != null) set({ endAt: Date.now() + state.pausedRemaining, pausedRemaining: null });
  },
  add(seconds: number) {
    if (state.endAt) set({ endAt: state.endAt + seconds * 1000, duration: state.duration + seconds });
    else if (state.pausedRemaining != null)
      set({ pausedRemaining: state.pausedRemaining + seconds * 1000, duration: state.duration + seconds });
  },
  stop() {
    set({ endAt: null, pausedRemaining: null });
  },
  setOpen(open: boolean) {
    set({ open });
  }
};
