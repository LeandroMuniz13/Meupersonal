"use client";

import { modalidadeLabels, muscleLabels } from "@/lib/i18n";
import type { Exercicio } from "@/lib/types";
import { cn } from "@/lib/utils";
import { BarChart3, ChevronRight, Dumbbell, Heart, ImageOff } from "lucide-react";
import { useState } from "react";
import { MetaChip } from "./premium";

interface Props {
  ex: Exercicio;
  favorito: boolean;
  onOpen: () => void;
  onToggleFav: () => void;
}

/** Card de exercício estilo biblioteca premium: ilustração à esquerda, metadados e seta redonda */
export function ExerciseCard({ ex, favorito, onOpen, onToggleFav }: Props) {
  const [hover, setHover] = useState(false);
  const [erro, setErro] = useState(false);
  const img = ex.imagens[hover && ex.imagens[1] ? 1 : 0];

  return (
    <div
      role="button"
      tabIndex={0}
      onClick={onOpen}
      onKeyDown={(e) => e.key === "Enter" && onOpen()}
      onMouseEnter={() => setHover(true)}
      onMouseLeave={() => setHover(false)}
      className="group flex w-full cursor-pointer items-stretch overflow-hidden rounded-[22px] border border-zinc-800/80 bg-zinc-900/70 text-left transition hover:border-zinc-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-lime-400/50"
    >
      <div className={cn("relative w-[38%] min-h-[112px] shrink-0 overflow-hidden sm:w-36", ex.ilustrado ? "bg-[#d7f1fa]" : "bg-white")}>
        {img && !erro ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={img}
            alt={ex.nome}
            loading="lazy"
            className={ex.ilustrado ? "absolute inset-0 h-full w-full object-contain p-1.5" : "foto-ex absolute inset-0 h-full w-full object-cover transition duration-300 group-hover:[filter:none]"}
            onError={() => setErro(true)}
          />
        ) : (
          <div className="grid h-full place-items-center bg-zinc-900 text-zinc-700">
            <ImageOff className="h-7 w-7" />
          </div>
        )}
        <button
          aria-label={favorito ? "Remover dos favoritos" : "Favoritar"}
          onClick={(e) => {
            e.stopPropagation();
            onToggleFav();
          }}
          className="absolute left-2 top-2 grid h-8 w-8 place-items-center rounded-full bg-zinc-950/70 backdrop-blur transition active:scale-95"
        >
          <Heart className={cn("h-4 w-4", favorito ? "fill-red-500 text-red-500" : "text-zinc-200")} />
        </button>
      </div>
      <div className="flex min-w-0 flex-1 items-center gap-2 p-3.5">
        <div className="min-w-0 flex-1 space-y-1">
          <p className="text-[11px] font-semibold text-lime-300">{modalidadeLabels[ex.modalidade]}</p>
          <h3 className="line-clamp-2 font-display text-[15px] font-bold leading-snug text-white">{ex.nome}</h3>
          <p className="line-clamp-1 text-xs text-zinc-400">{ex.primarios.map((m) => muscleLabels[m]).join(", ") || ex.categoria}</p>
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 pt-0.5">
            <MetaChip icon={<BarChart3 />}>{ex.nivel}</MetaChip>
            <MetaChip icon={<Dumbbell />} className="min-w-0 max-w-full truncate">{ex.equipamento}</MetaChip>
          </div>
        </div>
        <span aria-hidden className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-white/10 text-white transition group-hover:bg-lime-400 group-hover:text-zinc-950">
          <ChevronRight className="h-4 w-4" />
        </span>
      </div>
    </div>
  );
}
