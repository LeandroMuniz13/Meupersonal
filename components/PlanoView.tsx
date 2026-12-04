"use client";

import { fotoApp } from "@/lib/fotosApp";
import { andamento, fmtData } from "@/lib/plano";
import type { PlanoCompleto } from "@/lib/types";
import { cn } from "@/lib/utils";
import { CalendarCheck, CalendarDays, Check, ChevronDown, Flag, HeartPulse, Target } from "lucide-react";
import { Foto, MetaChip, PhotoHero } from "./premium";

/** Foto do dia da semana pelo grupo muscular descrito (texto livre do plano) */
function fotoDoDia(musculos: string, treino: string): string | undefined {
  const t = `${musculos} ${treino}`.toLowerCase();
  if (/mobilidade|alongamento|descanso ativo/.test(t)) return fotoApp("treino_mobilidade", 300);
  if (/corpo todo|full|inteiro/.test(t)) return fotoApp("treino_fullbody", 300);
  if (/perna|glúteo|gluteo|quadr|posterior/.test(t)) return fotoApp("treino_legs", 300);
  if (/costa|bíceps|biceps|puxa/.test(t)) return fotoApp("treino_pull", 300);
  if (/peito|ombro|tríceps|triceps|empurra/.test(t)) return fotoApp("treino_push", 300);
  if (/core|abd/.test(t)) return fotoApp("treino_core", 300);
  if (/cardio|circuito|hiit/.test(t)) return fotoApp("treino_circuito", 300);
  if (/calistenia/.test(t)) return fotoApp("treino_calistenia", 300);
  return fotoApp("treino_fullbody", 300);
}

/** Plano completo: metas, fases semana a semana, rotina semanal, reavaliações e hábitos */
export function PlanoView({ plano, mostrarAndamento = true }: { plano: PlanoCompleto; mostrarAndamento?: boolean }) {
  const and = andamento(plano);
  const emAndamento = mostrarAndamento && !and.concluido;

  return (
    <div className="space-y-7">
      <PhotoHero foto={fotoApp("onboarding", 900)} altura="min-h-[260px]" className="grid">
        <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-lime-400">Seu plano</p>
        <h3 className="mt-1 font-display text-2xl font-bold leading-tight text-white">{plano.titulo}</h3>
        <p className="mt-1 text-sm text-zinc-300">{plano.resumo}</p>
        <div className="mt-2.5 flex flex-wrap gap-x-4 gap-y-1">
          <MetaChip icon={<CalendarDays />}>{fmtData(plano.inicio)} → {fmtData(plano.fim)}</MetaChip>
          <MetaChip icon={<Flag />}>{plano.semanas} semanas</MetaChip>
        </div>
        {mostrarAndamento && (
          <div className="mt-3">
            <div className="h-2 overflow-hidden rounded-full bg-white/10">
              <div className="h-full rounded-full bg-lime-400" style={{ width: `${and.pct}%` }} />
            </div>
            <p className="mt-1.5 text-xs text-zinc-300">
              {and.concluido ? "Plano concluído. Faça uma nova avaliação para montar o próximo ciclo." : `Semana ${and.semana} de ${plano.semanas} · fase ${and.fase.nome}`}
              {emAndamento && and.proxima && ` · próxima reavaliação em ${fmtData(and.proxima.data)}`}
            </p>
          </div>
        )}
      </PhotoHero>

      <section>
        <h4 className="mb-3 flex items-center gap-2 font-display text-lg font-bold text-white">
          <Target className="h-5 w-5 text-lime-400" /> Objetivos
        </h4>
        <ul className="space-y-2">
          {plano.metas.map((m) => (
            <li key={m.titulo} className="rounded-[22px] border border-zinc-800/80 bg-zinc-900/70 p-4">
              <div className="flex items-start justify-between gap-3">
                <p className="font-semibold text-white">{m.titulo}</p>
                {m.prazo && <span className="shrink-0 rounded-full bg-lime-400/15 px-2.5 py-0.5 text-[11px] font-semibold text-lime-300">até {fmtData(m.prazo)}</span>}
              </div>
              <p className="mt-1 text-sm text-zinc-400">{m.detalhe}</p>
            </li>
          ))}
        </ul>
      </section>

      <section>
        <h4 className="mb-3 flex items-center gap-2 font-display text-lg font-bold text-white">
          <Flag className="h-5 w-5 text-lime-400" /> Fases do plano
        </h4>
        <ol className="space-y-2">
          {plano.fases.map((f, i) => {
            const atual = emAndamento && and.fase === f;
            const feita = mostrarAndamento && (and.concluido || and.semana > f.semanaFim);
            return (
              <li key={f.nome}>
                <details
                  open={atual || (!emAndamento && i === 0)}
                  className={cn("group rounded-[22px] border transition", atual ? "border-lime-400 bg-lime-400/10" : "border-zinc-800/80 bg-zinc-900/70")}
                >
                  <summary className="flex cursor-pointer list-none items-center gap-3 p-4 [&::-webkit-details-marker]:hidden">
                    <span className={cn("grid h-9 w-9 shrink-0 place-items-center rounded-full font-display text-sm font-bold", atual ? "bg-lime-400 text-zinc-950" : "bg-zinc-800 text-zinc-300")}>
                      {i + 1}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block font-display font-bold text-white">{f.nome}</span>
                      <span className="block text-xs text-zinc-400">
                        {atual ? <b className="font-semibold text-lime-300">Você está aqui · </b> : null}
                        Semanas {f.semanaIni} a {f.semanaFim} · {f.semanaFim - f.semanaIni + 1} semana{f.semanaFim > f.semanaIni ? "s" : ""}
                      </span>
                    </span>
                    {/* círculo de seleção: lime com check = atual ou concluída */}
                    <span
                      className={cn(
                        "grid h-6 w-6 shrink-0 place-items-center rounded-full border-2",
                        atual || feita ? "border-lime-400 bg-lime-400 text-zinc-950" : "border-zinc-700"
                      )}
                    >
                      {(atual || feita) && <Check className="h-3.5 w-3.5" strokeWidth={3} />}
                    </span>
                    <ChevronDown className="h-4 w-4 shrink-0 text-zinc-400 transition group-open:rotate-180" />
                  </summary>
                  <div className="space-y-3 border-t border-zinc-800/80 p-4 text-sm">
                    <p className="text-zinc-300">{f.foco}</p>
                    {(
                      [
                        ["Treino", f.treino],
                        ["Dieta", f.dieta],
                        ["Metas da fase", f.metas]
                      ] as const
                    ).map(([rotulo, itens]) => (
                      <div key={rotulo}>
                        <p className="mb-1 text-[11px] font-semibold uppercase tracking-wider text-zinc-400">{rotulo}</p>
                        <ul className="space-y-1 text-zinc-300">
                          {itens.map((t) => (
                            <li key={t} className="flex gap-2">
                              <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-lime-400" />
                              {t}
                            </li>
                          ))}
                        </ul>
                      </div>
                    ))}
                  </div>
                </details>
              </li>
            );
          })}
        </ol>
      </section>

      <section>
        <h4 className="mb-3 flex items-center gap-2 font-display text-lg font-bold text-white">
          <CalendarDays className="h-5 w-5 text-lime-400" /> Semana de treino
        </h4>
        <div className="space-y-2">
          {plano.semana.map((s) => (
            <div key={s.dia} className="flex items-stretch overflow-hidden rounded-[22px] border border-zinc-800/80 bg-zinc-900/70">
              <div className="relative w-20 shrink-0">
                <Foto src={fotoDoDia(s.musculos, s.treino)} alt="" className="foto-ex absolute inset-0" />
                <div className="absolute inset-0 bg-zinc-950/40" />
                <span className="absolute inset-0 grid place-items-center font-display text-sm font-bold text-white">{s.dia}</span>
              </div>
              <span className="min-w-0 flex-1 px-4 py-3">
                <span className="line-clamp-1 block text-[11px] font-semibold uppercase tracking-wide text-lime-400">{s.musculos}</span>
                <span className="line-clamp-2 text-sm text-zinc-200">{s.treino}</span>
              </span>
            </div>
          ))}
        </div>
      </section>

      {plano.reavaliacoes.length > 0 && (
        <section>
          <h4 className="mb-1 flex items-center gap-2 font-display text-lg font-bold text-white">
            <CalendarCheck className="h-5 w-5 text-lime-400" /> Reavaliações
          </h4>
          <p className="mb-3 text-sm text-zinc-400">Peso, medidas, foto e testes de força. Cada uma ajusta calorias e treino.</p>
          <div className="flex flex-wrap gap-2">
            {plano.reavaliacoes.map((r) => (
              <span key={r.semana} className="rounded-full border border-zinc-800 bg-zinc-900/70 px-3 py-1.5 text-xs text-zinc-300">
                <b className="text-white">Semana {r.semana}</b> · {fmtData(r.data)}
              </span>
            ))}
          </div>
        </section>
      )}

      <section className="rounded-[22px] border border-zinc-800/80 bg-zinc-900/70 p-4">
        <h4 className="mb-3 flex items-center gap-2 font-display text-lg font-bold text-white">
          <HeartPulse className="h-5 w-5 text-lime-400" /> Hábitos que sustentam o resultado
        </h4>
        <ul className="space-y-2 text-sm text-zinc-300">
          {plano.habitos.map((h) => (
            <li key={h} className="flex gap-2.5">
              <Check className="mt-0.5 h-4 w-4 shrink-0 text-lime-400" />
              {h}
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
