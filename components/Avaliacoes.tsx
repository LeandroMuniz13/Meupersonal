"use client";

import { andamento, fmtData, planoEmTexto } from "@/lib/plano";
import type { AvaliacaoSalva } from "@/lib/types";
import { cn } from "@/lib/utils";
import { Check, ClipboardCheck, ClipboardList, Copy, FileText, Plus, Trash2 } from "lucide-react";
import { fotoApp } from "@/lib/fotosApp";
import { useState } from "react";
import { PlanoView } from "./PlanoView";
import { Button, Modal } from "./ui";
import { PhotoHero, PhotoRowCard } from "./premium";
import { SetaRedonda } from "./Inicio";

const kg = (v: number) => v.toLocaleString("pt-BR", { maximumFractionDigits: 1 });

function Delta({ v, unidade, inverter }: { v: number; unidade: string; inverter?: boolean }) {
  if (Math.abs(v) < 0.05) return <span className="text-zinc-500">=</span>;
  const bom = inverter ? v < 0 : v > 0;
  return (
    <span className={cn("font-bold", bom ? "text-lime-300" : "text-amber-300")}>
      {v > 0 ? "+" : "−"}
      {kg(Math.abs(v))}
      {unidade}
    </span>
  );
}

/** Histórico de avaliações salvas, com comparação entre elas */
export function Avaliacoes({
  avaliacoes,
  setAvaliacoes,
  onAbrir,
  onNova
}: {
  avaliacoes: AvaliacaoSalva[];
  setAvaliacoes: (fn: (l: AvaliacaoSalva[]) => AvaliacaoSalva[]) => void;
  onAbrir: (a: AvaliacaoSalva) => void;
  onNova: () => void;
}) {
  const [excluindo, setExcluindo] = useState<string | null>(null);
  const ordenadas = [...avaliacoes].sort((a, b) => b.perfil.data.localeCompare(a.perfil.data));
  const atual = ordenadas[0];

  return (
    <section className="space-y-4">
      <div className="flex items-end justify-between gap-3">
        <div className="min-w-0">
          <h2 className="text-xl font-bold text-white">Avaliações e plano</h2>
          <p className="text-sm text-zinc-400">Seu plano atual e o histórico das avaliações.</p>
        </div>
        <button onClick={onNova} className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-lime-400 px-3.5 py-2 text-xs font-bold text-zinc-950 shadow-[0_0_24px_-6px] shadow-lime-400/60 transition hover:bg-lime-300">
          <Plus className="h-4 w-4" /> Nova avaliação
        </button>
      </div>

      {!atual ? (
        <PhotoRowCard
          foto={fotoApp("onboarding", 400)}
          titulo="Nenhuma avaliação salva ainda"
          subtitulo="Faça a avaliação para gerar seu plano completo: objetivos, prazo, fases e reavaliações."
          onClick={onNova}
          direita={<SetaRedonda tom="lime" />}
        />
      ) : (
        <>
          {(() => {
            const and = andamento(atual.plano);
            return (
              <button onClick={() => onAbrir(atual)} className="group block w-full text-left">
                <PhotoHero foto={fotoApp("onboarding", 900)} altura="min-h-[230px]" className="grid transition group-hover:border-lime-400/60">
                  <span className="w-fit rounded-full bg-lime-400 px-2.5 py-0.5 text-[11px] font-bold text-zinc-950">Plano atual</span>
                  <p className="mt-2 font-display text-xl font-bold leading-snug text-white [text-wrap:balance]">{atual.plano.titulo}</p>
                  <div className="mt-3 h-2 overflow-hidden rounded-full bg-white/10">
                    <div className="h-full rounded-full bg-lime-400" style={{ width: `${and.pct}%` }} />
                  </div>
                  <div className="mt-2 flex items-center justify-between gap-3">
                    <p className="text-xs text-zinc-300">
                      {and.concluido ? "Concluído: hora de reavaliar" : `Semana ${and.semana} de ${atual.plano.semanas} · fase ${and.fase.nome}`}
                    </p>
                    <span className="inline-flex shrink-0 items-center gap-1.5 text-sm font-semibold text-lime-300">
                      <FileText className="h-4 w-4" /> Ver plano
                    </span>
                  </div>
                </PhotoHero>
              </button>
            );
          })()}

          <div className="space-y-2">
            {ordenadas.map((a, i) => {
              const ant = ordenadas[i + 1];
              const p = a.perfil;
              const ehAtual = i === 0;
              return (
                <div
                  key={a.id}
                  className={cn(
                    "flex items-center gap-3 rounded-[22px] border p-3 transition",
                    ehAtual ? "border-lime-400 bg-lime-400/10" : "border-zinc-800/80 bg-zinc-900/70"
                  )}
                >
                  <span
                    className={cn(
                      "grid h-6 w-6 shrink-0 place-items-center rounded-full border-2",
                      ehAtual ? "border-lime-400 bg-lime-400 text-zinc-950" : "border-zinc-700"
                    )}
                    aria-label={ehAtual ? "Avaliação atual" : undefined}
                  >
                    {ehAtual && <Check className="h-3.5 w-3.5" strokeWidth={3} />}
                  </span>
                  <button onClick={() => onAbrir(a)} className="min-w-0 flex-1 text-left">
                    <p className="text-sm font-semibold text-white">
                      {fmtData(p.data)} <span className="font-medium text-zinc-400">· {p.nivel}</span>
                    </p>
                    <p className="text-xs tabular-nums text-zinc-400">
                      {kg(p.peso)} kg {ant && <Delta v={p.peso - ant.perfil.peso} unidade=" kg" inverter={p.objetivo === "emagrecer"} />} · ~{p.gordura}% gordura{" "}
                      {ant && <Delta v={p.gordura - ant.perfil.gordura} unidade=" pp" inverter />} · {kg(p.pontos)} pts{" "}
                      {ant && <Delta v={p.pontos - ant.perfil.pontos} unidade="" />}
                      {p.medidas?.cintura ? ` · cintura ${p.medidas.cintura} cm` : ""}
                    </p>
                  </button>
                  {excluindo === a.id ? (
                    <span className="flex shrink-0 gap-1">
                      <Button size="sm" variant="ghost" onClick={() => setExcluindo(null)}>Manter</Button>
                      <Button
                        size="sm"
                        variant="danger"
                        onClick={() => {
                          setAvaliacoes((l) => l.filter((x) => x.id !== a.id));
                          setExcluindo(null);
                        }}
                      >
                        Excluir
                      </Button>
                    </span>
                  ) : (
                    <button onClick={() => setExcluindo(a.id)} aria-label="Excluir avaliação" className="grid h-10 w-10 shrink-0 place-items-center rounded-full text-zinc-500 transition hover:bg-white/10 hover:text-red-300">
                      <Trash2 className="h-4 w-4" />
                    </button>
                  )}
                </div>
              );
            })}
          </div>
          <p className="text-xs text-zinc-400">As avaliações ficam salvas neste aparelho. Use “Copiar plano em texto” para guardar uma cópia onde quiser.</p>
        </>
      )}
    </section>
  );
}

/** Tela cheia com o plano de uma avaliação salva */
export function PlanoSheet({ avaliacao, onClose }: { avaliacao: AvaliacaoSalva | null; onClose: () => void }) {
  const [copiado, setCopiado] = useState<"ok" | "falhou" | null>(null);
  const texto = avaliacao ? planoEmTexto(avaliacao) : "";

  async function copiar() {
    try {
      await navigator.clipboard.writeText(texto);
      setCopiado("ok");
    } catch {
      setCopiado("falhou");
    }
  }

  if (!avaliacao) return null;
  const p = avaliacao.perfil;
  return (
    <Modal
      open
      onClose={() => {
        setCopiado(null);
        onClose();
      }}
      title={`Avaliação de ${fmtData(p.data)}`}
    >
      <div className="space-y-5 p-5">
        <div className="grid grid-cols-2 gap-2 text-sm sm:grid-cols-4">
          {[
            ["Nível", `${p.nivel}`],
            ["Peso", `${kg(p.peso)} kg`],
            ["Gordura", `~${p.gordura}%`],
            ["Calorias", `${avaliacao.kcal.toLocaleString("pt-BR")} kcal`]
          ].map(([r, v]) => (
            <div key={r} className="rounded-[22px] border border-zinc-800/80 bg-zinc-900/70 p-3">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-zinc-400">{r}</p>
              <p className="font-display font-bold tabular-nums text-white">{v}</p>
            </div>
          ))}
        </div>

        <PlanoView plano={avaliacao.plano} />

        <div className="space-y-2">
          <Button size="lg" variant="secondary" className="w-full rounded-full" onClick={copiar}>
            {copiado === "ok" ? <ClipboardCheck className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
            {copiado === "ok" ? "Plano copiado" : "Copiar plano em texto"}
          </Button>
          {copiado === "falhou" && (
            <div>
              <p className="mb-1 flex items-center gap-1.5 text-xs text-zinc-400">
                <ClipboardList className="h-3.5 w-3.5" /> Não consegui copiar automaticamente. Selecione o texto abaixo e copie:
              </p>
              <textarea readOnly value={texto} onFocus={(e) => e.currentTarget.select()} className="h-48 w-full rounded-2xl border border-zinc-800 bg-zinc-950 p-3 text-xs text-zinc-300" />
            </div>
          )}
        </div>
      </div>
    </Modal>
  );
}
