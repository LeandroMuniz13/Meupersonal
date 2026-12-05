"use client";

import { nomeLegivel } from "@/lib/utils";
import { fotoTreino } from "@/lib/fotosApp";
import { duracaoRotina, intensidadeRotina, musculosDaRotina } from "@/lib/musculos";
import type { Exercicio, Rotina } from "@/lib/types";
import { ArrowLeft, BarChart3, Clock, Dumbbell, Flame, Footprints, StretchHorizontal, Zap } from "lucide-react";
import { useEffect, useMemo, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { MusculosAlvo } from "./MusculosAlvo";
import { SetaRedonda } from "./Inicio";
import { Foto, MetaChip, PlayIcon, RoundAction } from "./premium";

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
    <div className="fixed inset-0 z-50 overflow-y-auto bg-zinc-950 animate-slide-up" role="dialog" aria-modal="true" aria-label={rotina.nome}>
      <div className="mx-auto max-w-3xl pb-32">
        {/* Capa com foto */}
        <div className="relative h-[22rem] overflow-hidden sm:h-[26rem] sm:rounded-b-[28px]">
          <Foto src={info.capa} alt="" className="foto-ex absolute inset-0" />
          <div className="absolute inset-0 bg-gradient-to-t from-zinc-950 via-zinc-950/55 to-black/30" />
          <div className="absolute left-0 right-0 top-0 flex items-center justify-between p-4 pt-[max(1rem,env(safe-area-inset-top))]">
            <RoundAction onClick={onClose} aria-label="Voltar">
              <ArrowLeft className="h-5 w-5" />
            </RoundAction>
            <span className="text-sm font-semibold text-white/90">Treino</span>
            <span className="h-10 w-10" />
          </div>
          <div className="absolute bottom-0 left-0 right-0 flex items-end gap-3 p-5">
            <div className="min-w-0 flex-1">
              <p className="line-clamp-1 text-xs font-semibold uppercase tracking-[0.12em] text-lime-400">{info.musculos.resumo}</p>
              <h1 className="mt-1 text-3xl font-bold leading-tight text-white sm:text-4xl">{rotina.nome}</h1>
              <div className="mt-2.5 flex flex-wrap items-center gap-x-4 gap-y-1.5">
                <MetaChip icon={<Clock />} className="text-sm">{info.duracao} min</MetaChip>
                <MetaChip icon={<BarChart3 />} className="text-sm">{info.intensidade}</MetaChip>
                <MetaChip icon={<Footprints />} className="text-sm">{rotina.itens.length} exercícios</MetaChip>
              </div>
            </div>
            <RoundAction tom="lime" tamanho="lg" onClick={() => onIniciar(rotina)} disabled={rotina.itens.length === 0} aria-label="Começar treino" className="disabled:opacity-40">
              <PlayIcon className="ml-0.5 h-6 w-6" />
            </RoundAction>
          </div>
        </div>

        <div className="space-y-7 px-5">
          <button
            onClick={() => onIniciar(rotina)}
            disabled={rotina.itens.length === 0}
            className="flex w-full items-center justify-center gap-2 rounded-full bg-lime-400 py-4 text-base font-semibold text-zinc-950 shadow-[0_10px_40px_-12px] shadow-lime-400/70 transition hover:bg-lime-300 active:scale-[0.98] disabled:opacity-40"
          >
            <PlayIcon /> Começar treino
          </button>

          {acoes && <div className="flex flex-wrap justify-center gap-2">{acoes}</div>}

          <section>
            <h2 className="mb-2 text-xl font-bold text-white">Sobre este treino</h2>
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

          <section className="rounded-[22px] border border-zinc-800/80 bg-zinc-900/70 p-5">
            <h2 className="text-xl font-bold text-white">Músculos trabalhados</h2>
            <p className="mb-4 text-sm text-zinc-400">O que vai ser treinado hoje</p>
            <MusculosAlvo musculos={info.musculos} />
          </section>

          <section>
            <div className="mb-3 flex items-baseline justify-between">
              <h2 className="text-xl font-bold text-white">Plano do treino</h2>
              <span className="text-xs text-zinc-400">{rotina.itens.length} exercícios</span>
            </div>
            <ol className="space-y-2">
              {rotina.itens.map((it, i) => {
                const ex = mapa.get(it.exId);
                const reps = /s$/.test(it.reps) ? it.reps.replace("s", " seg") : `${it.reps} reps`;
                return (
                  <li key={`${it.exId}-${i}`}>
                    <button
                      onClick={() => ex && onOpen(ex.id)}
                      className="flex w-full items-center gap-3 rounded-[22px] border border-zinc-800/80 bg-zinc-900/70 p-2.5 text-left transition hover:border-lime-400/40"
                    >
                      <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-lime-400 text-xs font-bold tabular-nums text-zinc-950">{i + 1}</span>
                      {ex?.imagens[0] ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={ex.imagens[0]} alt="" loading="lazy" className={ex.ilustrado ? "h-16 w-20 shrink-0 rounded-2xl bg-zinc-900 object-contain" : "foto-ex h-16 w-20 shrink-0 rounded-2xl object-cover"} />
                      ) : (
                        <span className="h-16 w-20 shrink-0 rounded-2xl bg-zinc-800" />
                      )}
                      <span className="min-w-0 flex-1">
                        <span className="line-clamp-1 block font-semibold text-white">{ex?.nome ?? nomeLegivel(it.exId)}</span>
                        <span className="text-xs text-zinc-400">
                          {it.series} séries • {reps}
                        </span>
                      </span>
                      <SetaRedonda />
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
