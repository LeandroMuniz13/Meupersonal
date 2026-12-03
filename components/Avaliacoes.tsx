"use client";

import { andamento, fmtData, planoEmTexto } from "@/lib/plano";
import type { AvaliacaoSalva } from "@/lib/types";
import { cn } from "@/lib/utils";
import { ClipboardCheck, ClipboardList, Copy, FileText, Plus, Trash2 } from "lucide-react";
import { useState } from "react";
import { PlanoView } from "./PlanoView";
import { Button, Modal } from "./ui";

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
    <section className="space-y-3">
      <div className="flex items-center justify-between gap-3">
        <h2 className="text-lg font-black text-white">Avaliações e plano</h2>
        <Button size="sm" variant="secondary" onClick={onNova}>
          <Plus className="h-4 w-4" /> Nova avaliação
        </Button>
      </div>

      {!atual ? (
        <button onClick={onNova} className="w-full rounded-3xl border border-lime-400/40 bg-lime-400/10 p-5 text-left">
          <p className="font-bold text-white">Nenhuma avaliação salva ainda</p>
          <p className="text-sm text-zinc-400">Faça a avaliação para gerar seu plano completo: objetivos, prazo, fases e reavaliações.</p>
        </button>
      ) : (
        <>
          <button onClick={() => onAbrir(atual)} className="w-full rounded-3xl border border-lime-400/40 bg-gradient-to-br from-lime-400/15 to-transparent p-4 text-left transition hover:border-lime-400">
            <p className="text-[11px] font-bold uppercase tracking-[0.12em] text-lime-400">Plano atual</p>
            <p className="mt-1 text-lg font-black text-white">{atual.plano.titulo}</p>
            {(() => {
              const and = andamento(atual.plano);
              return (
                <>
                  <div className="mt-3 h-2 overflow-hidden rounded-full bg-zinc-800">
                    <div className="h-full rounded-full bg-lime-400" style={{ width: `${and.pct}%` }} />
                  </div>
                  <p className="mt-1.5 text-xs text-zinc-400">
                    {and.concluido ? "Concluído: hora de reavaliar" : `Semana ${and.semana} de ${atual.plano.semanas} · fase ${and.fase.nome}`}
                  </p>
                </>
              );
            })()}
            <span className="mt-3 inline-flex items-center gap-1.5 text-sm font-bold text-lime-300">
              <FileText className="h-4 w-4" /> Ver plano completo
            </span>
          </button>

          <div className="overflow-hidden rounded-3xl border border-zinc-800">
            {ordenadas.map((a, i) => {
              const ant = ordenadas[i + 1];
              const p = a.perfil;
              return (
                <div key={a.id} className={cn("flex items-center gap-3 bg-zinc-900/50 p-3", i > 0 && "border-t border-zinc-800")}>
                  <button onClick={() => onAbrir(a)} className="min-w-0 flex-1 text-left">
                    <p className="text-sm font-bold text-zinc-100">
                      {fmtData(p.data)} <span className="font-semibold text-zinc-500">· {p.nivel}</span>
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
                    <button onClick={() => setExcluindo(a.id)} aria-label="Excluir avaliação" className="grid h-10 w-10 shrink-0 place-items-center rounded-xl text-zinc-500 hover:bg-zinc-800 hover:text-red-300">
                      <Trash2 className="h-4 w-4" />
                    </button>
                  )}
                </div>
              );
            })}
          </div>
          <p className="text-xs text-zinc-500">As avaliações ficam salvas neste aparelho. Use “Copiar plano em texto” para guardar uma cópia onde quiser.</p>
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
            <div key={r} className="rounded-2xl border border-zinc-800 bg-zinc-900/60 p-3">
              <p className="text-[11px] font-bold uppercase tracking-wider text-zinc-500">{r}</p>
              <p className="font-black tabular-nums text-white">{v}</p>
            </div>
          ))}
        </div>

        <PlanoView plano={avaliacao.plano} />

        <div className="space-y-2">
          <Button size="lg" variant="secondary" className="w-full" onClick={copiar}>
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
