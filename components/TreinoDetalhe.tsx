"use client";

import { fotoTreino } from "@/lib/fotosApp";
import { duracaoRotina, intensidadeRotina, musculosDaRotina } from "@/lib/musculos";
import type { Exercicio, Rotina } from "@/lib/types";
import { ArrowLeft, BarChart3, ChevronRight, Clock, Dumbbell, Flame, Footprints, Play, StretchHorizontal, Zap } from "lucide-react";
import { useEffect, useMemo, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { MusculosAlvo } from "./MusculosAlvo";

interface Props {
  rotina: Rotina | null;
  mapa: Map<string, Exercicio>;
  onClose: () => void;
  onIniciar: (r: Rotina) => void;
  onOpen: (exId: string) => void;
  /** Ações extras (editar, personalizar...) */
  acoes?: ReactNode;
}

const tagsModalidade = {
  musculacao: { label: "Força", icon: Dumbbell },
  calistenia: { label: "Peso corporal", icon: Zap },
  cardio: { label: "Resistência", icon: Flame },
  mobilidade: { label: "Flexibilidade", icon: StretchHorizontal }
} as const;

export function TreinoDetalhe({ rotina, mapa, onClose, onIniciar, onOpen, acoes }: Props) {
  useEffect(() => {
    if (!rotina) return;
    const fechar = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    document.addEventListener("keydown", fechar);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", fechar);
      document.body.style.overflow = "";
    };
  }, [rotina, onClose]);

  const info = useMemo(() => {
    if (!rotina) return null;
    const exs = rotina.itens.map((i) => mapa.get(i.exId));
    const modalidades = [...new Set(exs.filter(Boolean).map((e) => e!.modalidade))];
    if (rotina.itens.some((i) => /s$/.test(i.reps)) && !modalidades.includes("cardio")) modalidades.push("cardio");
    return {
      musculos: musculosDaRotina(rotina, mapa),
      duracao: duracaoRotina(rotina),
      intensidade: intensidadeRotina(rotina, mapa),
      capa: fotoTreino(rotina, mapa, 1200) ?? exs.find((e) => e?.imagens[0])?.imagens[0],
      tags: modalidades.slice(0, 3).map((m) => tagsModalidade[m])
    };
  }, [rotina, mapa]);

  if (!rotina || !info) return null;

  return createPortal(
    <div className="fixed inset-0 z-50 overflow-y-auto bg-[#09090b] animate-slide-up" role="dialog" aria-modal="true" aria-label={rotina.nome}>
      <div className="mx-auto max-w-3xl pb-32">
        {/* Capa */}
        <div className="relative h-72 overflow-hidden sm:h-96 sm:rounded-b-[2rem]">
          {info.capa && (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={info.capa} alt="" className="foto-ex h-full w-full scale-105 object-cover" />
          )}
          <div className="absolute inset-0 bg-gradient-to-t from-[#09090b] via-[#09090b]/50 to-black/30" />
          <div className="absolute left-0 right-0 top-0 flex items-center justify-between p-4">
            <button onClick={onClose} aria-label="Voltar" className="grid h-10 w-10 place-items-center rounded-full bg-black/50 text-white backdrop-blur">
              <ArrowLeft className="h-5 w-5" />
            </button>
            <span className="text-sm font-bold text-white/90">Treino</span>
            <span className="h-10 w-10" />
          </div>
          <div className="absolute bottom-0 left-0 right-0 p-5">
            <p className="text-xs font-bold uppercase tracking-[0.12em] text-lime-400">{info.musculos.resumo}</p>
            <h1 className="mt-1 text-[1.75rem] font-bold leading-tight text-white sm:text-4xl">{rotina.nome}</h1>
            <p className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-zinc-300">
              <span className="flex items-center gap-1.5"><Clock className="h-4 w-4" /> {info.duracao} min</span>
              <span className="text-zinc-600">•</span>
              <span className="flex items-center gap-1.5"><BarChart3 className="h-4 w-4" /> {info.intensidade}</span>
              <span className="text-zinc-600">•</span>
              <span className="flex items-center gap-1.5"><Footprints className="h-4 w-4" /> {rotina.itens.length} exercícios</span>
            </p>
          </div>
        </div>

        <div className="space-y-7 px-5">
          <button
            onClick={() => onIniciar(rotina)}
            disabled={rotina.itens.length === 0}
            className="flex w-full items-center justify-center gap-2 rounded-full bg-lime-400 py-4 text-base font-bold text-zinc-950 shadow-[0_10px_40px_-10px_rgba(163,230,53,.6)] transition hover:bg-lime-300 disabled:opacity-40"
          >
            <Play className="h-5 w-5 fill-current" /> Começar treino
          </button>

          {acoes && <div className="flex flex-wrap justify-center gap-2">{acoes}</div>}

          <section>
            <h2 className="mb-2 text-lg font-bold text-white">Sobre este treino</h2>
            <p className="text-sm leading-relaxed text-zinc-400">
              {rotina.descricao ??
                `Treino focado em ${info.musculos.resumo.toLowerCase()}, com ${rotina.itens.length} exercícios. Faça com técnica antes de aumentar a carga.`}
            </p>
            <div className="mt-3 flex flex-wrap gap-2">
              {info.tags.map((t) => (
                <span key={t.label} className="inline-flex items-center gap-1.5 rounded-full border border-zinc-800 bg-zinc-900/70 px-3 py-1.5 text-xs font-semibold text-zinc-300">
                  <t.icon className="h-3.5 w-3.5 text-lime-400" /> {t.label}
                </span>
              ))}
            </div>
          </section>

          <section className="rounded-3xl border border-zinc-800/80 bg-gradient-to-b from-zinc-900/80 to-zinc-950 p-5">
            <h2 className="text-lg font-bold text-white">Músculos trabalhados</h2>
            <p className="mb-4 text-sm text-zinc-500">O que vai ser treinado hoje</p>
            <MusculosAlvo musculos={info.musculos} />
          </section>

          <section>
            <div className="mb-3 flex items-baseline justify-between">
              <h2 className="text-lg font-bold text-white">Plano do treino</h2>
              <span className="text-xs text-zinc-500">{rotina.itens.length} exercícios</span>
            </div>
            <ol className="space-y-2">
              {rotina.itens.map((it, i) => {
                const ex = mapa.get(it.exId);
                const reps = /s$/.test(it.reps) ? it.reps.replace("s", " seg") : `${it.reps} reps`;
                return (
                  <li key={`${it.exId}-${i}`}>
                    <button
                      onClick={() => ex && onOpen(ex.id)}
                      className="flex w-full items-center gap-3 rounded-2xl border border-zinc-800/80 bg-zinc-900/50 p-2.5 text-left transition hover:border-lime-400/40"
                    >
                      <span className="w-6 shrink-0 text-center text-lg font-bold tabular-nums text-zinc-400">{i + 1}</span>
                      {ex?.imagens[0] ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={ex.imagens[0]} alt="" loading="lazy" className={ex.ilustrado ? "h-14 w-[72px] shrink-0 rounded-xl bg-[#d7f1fa] object-contain" : "foto-ex h-14 w-[72px] shrink-0 rounded-xl object-cover"} />
                      ) : (
                        <span className="h-14 w-[72px] shrink-0 rounded-xl bg-zinc-800" />
                      )}
                      <span className="min-w-0 flex-1">
                        <span className="line-clamp-1 block font-semibold text-white">{ex?.nome ?? it.exId}</span>
                        <span className="text-xs text-zinc-500">
                          {it.series} séries • {reps}
                        </span>
                      </span>
                      <ChevronRight className="h-5 w-5 shrink-0 text-zinc-600" />
                    </button>
                  </li>
                );
              })}
            </ol>
          </section>
        </div>
      </div>
    </div>,
    document.body
  );
}
