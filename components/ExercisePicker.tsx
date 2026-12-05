"use client";

import { buscarExercicio } from "@/lib/exercises";
import { modalidadeLabels } from "@/lib/i18n";
import type { Exercicio, Modalidade } from "@/lib/types";
import { cn } from "@/lib/utils";
import { Check, Search } from "lucide-react";
import { useMemo, useState } from "react";
import { Modal } from "./ui";

interface Props {
  open: boolean;
  onClose: () => void;
  exercicios: Exercicio[];
  selecionados: string[];
  onPick: (ex: Exercicio) => void;
}

export function ExercisePicker({ open, onClose, exercicios, selecionados, onPick }: Props) {
  const [q, setQ] = useState("");
  const [mod, setMod] = useState<Modalidade | "todos">("todos");

  const lista = useMemo(
    () => exercicios.filter((e) => (mod === "todos" || e.modalidade === mod) && buscarExercicio(e, q)).slice(0, 80),
    [exercicios, q, mod]
  );

  return (
    <Modal open={open} onClose={onClose} title="Escolher exercícios">
      <div className="space-y-3 p-4">
        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400" />
          <input
            autoFocus
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Ex.: supino, barra fixa, agachamento…"
            className="w-full rounded-2xl border border-zinc-800 bg-zinc-950 py-3 pl-10 pr-3 text-sm outline-none focus:ring-4 focus:ring-lime-400/30"
          />
        </div>
        <div className="flex gap-1.5 overflow-x-auto pb-1">
          {(["todos", "musculacao", "calistenia", "mobilidade", "cardio"] as const).map((m) => (
            <button
              key={m}
              onClick={() => setMod(m)}
              className={cn(
                "shrink-0 rounded-full px-3 py-1.5 text-xs font-bold",
                mod === m ? "bg-lime-400 text-zinc-950" : "bg-zinc-800 text-zinc-400"
              )}
            >
              {m === "todos" ? "Todos" : modalidadeLabels[m]}
            </button>
          ))}
        </div>
        <div className="space-y-1.5">
          {lista.map((ex) => {
            const sel = selecionados.includes(ex.id);
            return (
              <button
                key={ex.id}
                onClick={() => onPick(ex)}
                className={cn(
                  "flex w-full items-center gap-3 rounded-2xl border p-2 text-left transition",
                  sel ? "border-emerald-500/50 bg-emerald-500/10" : "border-zinc-800 bg-zinc-900/50 hover:bg-zinc-800"
                )}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={ex.imagens[0]} alt="" loading="lazy" className={ex.ilustrado ? "h-12 w-14 shrink-0 rounded-xl bg-zinc-900 object-contain" : "h-12 w-14 shrink-0 rounded-xl bg-white object-contain"} />
                <span className="min-w-0 flex-1">
                  <span className="line-clamp-1 text-sm font-semibold text-zinc-100">{ex.nome}</span>
                  <span className="text-xs text-zinc-400">{ex.equipamento} · {ex.nivel}</span>
                </span>
                {sel && <Check className="h-5 w-5 shrink-0 text-emerald-400" />}
              </button>
            );
          })}
          {lista.length === 0 && <p className="py-6 text-center text-sm text-zinc-400">Nenhum exercício encontrado.</p>}
        </div>
      </div>
    </Modal>
  );
}
