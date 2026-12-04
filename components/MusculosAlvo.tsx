"use client";

import { grupos, type MusculosTreino } from "@/lib/musculos";
import { cn } from "@/lib/utils";
import { Check } from "lucide-react";
import { BodyMap } from "./BodyMap";

/** Boneco com os músculos do treino acesos + chips "Ombros ✓ Peito ✓" */
export function MusculosAlvo({ musculos, className }: { musculos: MusculosTreino; className?: string }) {
  const visiveis = grupos.filter((g) => musculos.gruposAtivos.includes(g.id) || musculos.gruposApoio.includes(g.id));
  return (
    <div className={cn("grid items-center gap-4 sm:grid-cols-[1fr_1.1fr]", className)}>
      <BodyMap primarios={musculos.primarios} secundarios={musculos.secundarios} className="mx-auto w-full max-w-[280px]" />
      <div>
        <div className="flex flex-wrap gap-2">
          {visiveis.map((g) => {
            const ativo = musculos.gruposAtivos.includes(g.id);
            return (
              <span
                key={g.id}
                className={cn(
                  "inline-flex items-center gap-1.5 rounded-full border py-1.5 pl-1.5 pr-3.5 text-sm font-semibold",
                  ativo ? "border-lime-400/70 text-white" : "border-zinc-700 text-zinc-400"
                )}
              >
                <span className={cn("grid h-5 w-5 place-items-center rounded-full", ativo ? "bg-lime-400 text-zinc-950" : "border border-zinc-600 text-zinc-400")}>
                  <Check className="h-3 w-3" strokeWidth={3} />
                </span>
                {g.label}
              </span>
            );
          })}
        </div>
        <div className="mt-4 flex gap-4 text-[11px] text-zinc-400">
          <span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-full bg-lime-400" /> Foco principal</span>
          <span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-full bg-lime-400/40" /> Ajuda no movimento</span>
        </div>
      </div>
    </div>
  );
}
