"use client";

import { skills } from "@/lib/skills";
import type { Exercicio } from "@/lib/types";
import { cn } from "@/lib/utils";
import { Check, ChevronDown, Lock, Trophy } from "lucide-react";
import { useState, type Dispatch, type SetStateAction } from "react";

interface Props {
  mapa: Map<string, Exercicio>;
  progresso: Record<string, number>; // skillId -> nº de passos concluídos
  setProgresso: Dispatch<SetStateAction<Record<string, number>>>;
  onOpen: (id: string) => void;
}

export function Skills({ mapa, progresso, setProgresso, onOpen }: Props) {
  const [aberto, setAberto] = useState<string | null>(skills[0].id);

  return (
    <div className="space-y-4">
      <div>
        <h2 className="text-lg font-black text-white">Progressões de calistenia</h2>
        <p className="text-sm text-zinc-400">
          Cada skill é uma escada: só avance quando bater a meta do passo atual com boa técnica. Toque num passo para marcar como conquistado.
        </p>
      </div>

      {skills.map((sk) => {
        const feitos = progresso[sk.id] ?? 0;
        const pct = Math.round((feitos / sk.passos.length) * 100);
        const open = aberto === sk.id;
        return (
          <div key={sk.id} className="overflow-hidden rounded-3xl border border-zinc-800 bg-zinc-900/60">
            <button onClick={() => setAberto(open ? null : sk.id)} className="flex w-full items-center gap-4 p-4 text-left">
              <span className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl border border-zinc-700 bg-zinc-950 font-display text-sm font-bold text-lime-300 tabular-nums" aria-label={`${pct}% concluído`}>{pct}%</span>
              <span className="min-w-0 flex-1">
                <span className="block font-bold text-white">{sk.nome}</span>
                <span className="block text-xs text-zinc-400">{sk.objetivo}</span>
                <span className="mt-2 block h-1.5 overflow-hidden rounded-full bg-zinc-800">
                  <span className="block h-full rounded-full bg-gradient-to-r from-lime-400 to-amber-400" style={{ width: `${pct}%` }} />
                </span>
              </span>
              <span className="shrink-0 text-right">
                <span className="block text-sm font-black text-white">{feitos}/{sk.passos.length}</span>
                {feitos === sk.passos.length && <Trophy className="ml-auto h-4 w-4 text-amber-400" />}
              </span>
              <ChevronDown className={cn("h-5 w-5 shrink-0 text-zinc-400 transition", open && "rotate-180")} />
            </button>

            {open && (
              <ol className="space-y-2 border-t border-zinc-800 p-4">
                {sk.passos.map((p, i) => {
                  const ok = i < feitos;
                  const atual = i === feitos;
                  const ex = p.exId ? mapa.get(p.exId) : undefined;
                  return (
                    <li
                      key={i}
                      className={cn(
                        "flex items-center gap-3 rounded-2xl border p-3",
                        ok ? "border-emerald-600/40 bg-emerald-500/10" : atual ? "border-lime-400/50 bg-lime-400/10" : "border-zinc-800 bg-zinc-950/50 opacity-70"
                      )}
                    >
                      <button
                        aria-label={ok ? "Desmarcar" : "Marcar como conquistado"}
                        onClick={() => setProgresso((pr) => ({ ...pr, [sk.id]: ok ? i : i + 1 }))}
                        className={cn(
                          "grid h-8 w-8 shrink-0 place-items-center rounded-full text-xs font-bold",
                          ok ? "bg-emerald-500 text-white" : atual ? "bg-lime-400 text-zinc-950" : "bg-zinc-800 text-zinc-400"
                        )}
                      >
                        {ok ? <Check className="h-4 w-4" /> : atual ? i + 1 : <Lock className="h-3.5 w-3.5" />}
                      </button>
                      {ex && (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={ex.imagens[0]} alt="" loading="lazy" onClick={() => onOpen(ex.id)} className={ex.ilustrado ? "h-11 w-12 shrink-0 cursor-pointer rounded-lg bg-zinc-900 object-contain" : "h-11 w-12 shrink-0 cursor-pointer rounded-lg bg-white object-contain"} />
                      )}
                      <div className="min-w-0 flex-1">
                        <p className={cn("text-sm font-semibold", ok ? "text-emerald-100" : "text-zinc-100")}>
                          {ex ? <button onClick={() => onOpen(ex.id)} className="text-left hover:underline">{p.nome}</button> : p.nome}
                        </p>
                        {p.dica && <p className="text-xs text-zinc-400">{p.dica}</p>}
                      </div>
                      <span className="shrink-0 rounded-full bg-zinc-800 px-2.5 py-1 text-[11px] font-bold tabular-nums text-zinc-300">{p.meta}</span>
                    </li>
                  );
                })}
              </ol>
            )}
          </div>
        );
      })}
    </div>
  );
}
