"use client";

import { andamento, fmtData } from "@/lib/plano";
import type { PlanoCompleto } from "@/lib/types";
import { cn } from "@/lib/utils";
import { CalendarCheck, CalendarDays, ChevronDown, Flag, HeartPulse, Target } from "lucide-react";

/** Plano completo: metas, fases semana a semana, rotina semanal, reavaliações e hábitos */
export function PlanoView({ plano, mostrarAndamento = true }: { plano: PlanoCompleto; mostrarAndamento?: boolean }) {
  const and = andamento(plano);
  const emAndamento = mostrarAndamento && !and.concluido;

  return (
    <div className="space-y-6">
      <section className="rounded-3xl border border-zinc-800 bg-zinc-900/60 p-4">
        <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-lime-400">Seu plano</p>
        <h3 className="mt-1 text-xl font-black text-white">{plano.titulo}</h3>
        <p className="mt-1 text-sm text-zinc-400">{plano.resumo}</p>
        <p className="mt-3 text-xs font-semibold text-zinc-500">
          {fmtData(plano.inicio)} → {fmtData(plano.fim)} · {plano.semanas} semanas
        </p>
        {mostrarAndamento && (
          <div className="mt-3">
            <div className="h-2 overflow-hidden rounded-full bg-zinc-800">
              <div className="h-full rounded-full bg-lime-400" style={{ width: `${and.pct}%` }} />
            </div>
            <p className="mt-1.5 text-xs text-zinc-400">
              {and.concluido ? "Plano concluído. Faça uma nova avaliação para montar o próximo ciclo." : `Semana ${and.semana} de ${plano.semanas} · fase ${and.fase.nome}`}
              {emAndamento && and.proxima && ` · próxima reavaliação em ${fmtData(and.proxima.data)}`}
            </p>
          </div>
        )}
      </section>

      <section>
        <h4 className="mb-2 flex items-center gap-2 font-bold text-zinc-100">
          <Target className="h-4 w-4 text-lime-300" /> Objetivos
        </h4>
        <ul className="space-y-2">
          {plano.metas.map((m) => (
            <li key={m.titulo} className="rounded-2xl border border-zinc-800 bg-zinc-900/60 p-3">
              <div className="flex items-start justify-between gap-3">
                <p className="font-bold text-zinc-100">{m.titulo}</p>
                {m.prazo && <span className="shrink-0 rounded-full bg-lime-400/10 px-2 py-0.5 text-[11px] font-bold text-lime-300">até {fmtData(m.prazo)}</span>}
              </div>
              <p className="mt-1 text-sm text-zinc-400">{m.detalhe}</p>
            </li>
          ))}
        </ul>
      </section>

      <section>
        <h4 className="mb-2 flex items-center gap-2 font-bold text-zinc-100">
          <Flag className="h-4 w-4 text-lime-300" /> Fases do plano
        </h4>
        <ol className="space-y-2">
          {plano.fases.map((f, i) => {
            const atual = emAndamento && and.fase === f;
            return (
              <li key={f.nome}>
                <details open={atual || (!emAndamento && i === 0)} className={cn("group rounded-2xl border bg-zinc-900/60", atual ? "border-lime-400/60" : "border-zinc-800")}>
                  <summary className="flex cursor-pointer list-none items-center gap-3 p-3">
                    <span className={cn("grid h-8 w-8 shrink-0 place-items-center rounded-full text-sm font-black", atual ? "bg-lime-400 text-zinc-950" : "bg-zinc-800 text-zinc-300")}>
                      {i + 1}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block font-bold text-zinc-100">
                        {f.nome} {atual && <span className="ml-1 text-xs font-bold text-lime-300">· você está aqui</span>}
                      </span>
                      <span className="block text-xs text-zinc-500">
                        Semanas {f.semanaIni} a {f.semanaFim} · {f.semanaFim - f.semanaIni + 1} semana{f.semanaFim > f.semanaIni ? "s" : ""}
                      </span>
                    </span>
                    <ChevronDown className="h-4 w-4 shrink-0 text-zinc-500 transition group-open:rotate-180" />
                  </summary>
                  <div className="space-y-3 border-t border-zinc-800 p-3 text-sm">
                    <p className="text-zinc-300">{f.foco}</p>
                    {(
                      [
                        ["Treino", f.treino],
                        ["Dieta", f.dieta],
                        ["Metas da fase", f.metas]
                      ] as const
                    ).map(([rotulo, itens]) => (
                      <div key={rotulo}>
                        <p className="mb-1 text-[11px] font-bold uppercase tracking-wider text-zinc-500">{rotulo}</p>
                        <ul className="space-y-1 text-zinc-300">
                          {itens.map((t) => (
                            <li key={t} className="flex gap-2">
                              <span className="mt-2 h-1 w-1 shrink-0 rounded-full bg-lime-400" />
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
        <h4 className="mb-2 flex items-center gap-2 font-bold text-zinc-100">
          <CalendarDays className="h-4 w-4 text-lime-300" /> Semana de treino
        </h4>
        <div className="space-y-1.5">
          {plano.semana.map((s) => (
            <div key={s.dia} className="flex items-center gap-3 rounded-2xl border border-zinc-800 bg-zinc-900/60 px-3 py-2">
              <span className="w-10 shrink-0 text-sm font-black text-lime-300">{s.dia}</span>
              <span className="min-w-0 flex-1">
                <span className="block text-[11px] font-bold uppercase tracking-wide text-lime-400/90">{s.musculos}</span>
                <span className="line-clamp-1 text-sm text-zinc-200">{s.treino}</span>
              </span>
            </div>
          ))}
        </div>
      </section>

      {plano.reavaliacoes.length > 0 && (
        <section>
          <h4 className="mb-2 flex items-center gap-2 font-bold text-zinc-100">
            <CalendarCheck className="h-4 w-4 text-lime-300" /> Reavaliações
          </h4>
          <p className="mb-2 text-sm text-zinc-400">Peso, medidas, foto e testes de força. Cada uma ajusta calorias e treino.</p>
          <div className="flex flex-wrap gap-2">
            {plano.reavaliacoes.map((r) => (
              <span key={r.semana} className="rounded-xl border border-zinc-800 bg-zinc-900/60 px-3 py-1.5 text-xs text-zinc-300">
                <b className="text-white">Semana {r.semana}</b> · {fmtData(r.data)}
              </span>
            ))}
          </div>
        </section>
      )}

      <section>
        <h4 className="mb-2 flex items-center gap-2 font-bold text-zinc-100">
          <HeartPulse className="h-4 w-4 text-lime-300" /> Hábitos que sustentam o resultado
        </h4>
        <ul className="space-y-1.5 text-sm text-zinc-300">
          {plano.habitos.map((h) => (
            <li key={h} className="flex gap-2">
              <span className="mt-2 h-1 w-1 shrink-0 rounded-full bg-lime-400" />
              {h}
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
