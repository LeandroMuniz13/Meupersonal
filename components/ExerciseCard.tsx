"use client";

import { modalidadeLabels, muscleLabels } from "@/lib/i18n";
import type { Exercicio } from "@/lib/types";
import { Dumbbell, Heart, ImageOff } from "lucide-react";
import { useState } from "react";
import { Badge, modalidadeCor } from "./ui";

interface Props {
  ex: Exercicio;
  favorito: boolean;
  onOpen: () => void;
  onToggleFav: () => void;
}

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
      className="group flex cursor-pointer flex-col overflow-hidden rounded-3xl border border-zinc-800 bg-zinc-900/60 transition hover:-translate-y-0.5 hover:border-lime-400/50"
    >
      <div className="relative aspect-[4/3] overflow-hidden bg-zinc-900">
        {img && !erro ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={img} alt={ex.nome} loading="lazy" className={ex.ilustrado ? "h-full w-full bg-[#d7f1fa] object-contain" : "foto-ex h-full w-full object-cover transition duration-300 group-hover:[filter:none]"} onError={() => setErro(true)} />
        ) : (
          <div className="grid h-full place-items-center bg-zinc-950 text-zinc-700">
            <ImageOff className="h-8 w-8" />
          </div>
        )}
        <Badge className={`absolute left-2 top-2 ${modalidadeCor[ex.modalidade]}`}>{modalidadeLabels[ex.modalidade]}</Badge>
        <button
          aria-label={favorito ? "Remover dos favoritos" : "Favoritar"}
          onClick={(e) => {
            e.stopPropagation();
            onToggleFav();
          }}
          className="absolute right-2 top-2 grid h-8 w-8 place-items-center rounded-full bg-black/60 backdrop-blur"
        >
          <Heart className={`h-4 w-4 ${favorito ? "fill-red-500 text-red-500" : "text-zinc-300"}`} />
        </button>
      </div>
      <div className="flex flex-1 flex-col gap-2 p-3">
        <h3 className="line-clamp-2 text-sm font-bold leading-snug text-zinc-50">{ex.nome}</h3>
        {ex.traduzido && <p className="-mt-1 line-clamp-1 text-[11px] text-zinc-500">{ex.nomeOriginal}</p>}
        <div className="mt-auto flex flex-wrap items-center gap-1.5 text-[11px] text-zinc-400">
          <span className="inline-flex items-center gap-1">
            <Dumbbell className="h-3 w-3 text-lime-400" />
            {ex.equipamento}
          </span>
          <span className="text-zinc-700">•</span>
          <span>{ex.nivel}</span>
        </div>
        <p className="line-clamp-1 text-[11px] font-semibold text-amber-300/90">
          {ex.primarios.map((m) => muscleLabels[m]).join(", ")}
        </p>
      </div>
    </div>
  );
}
