"use client";

/**
 * Card "Hoje" (topo do Início): treino do dia, +1 copo de água e próxima refeição a um toque,
 * registro rápido de refeição e a meta da semana. Também o modal do check-in semanal.
 * Desenvolvido por Leandro Muniz.
 */
import type { CheckIn, MetaSemana, ResumoSemana } from "@/lib/checkin";
import { sugerirMetas, textoPeso } from "@/lib/checkin";
import { cn } from "@/lib/utils";
import { Check, CheckCircle2, ClipboardCheck, Droplets, Dumbbell, Mic, Plus, Sparkles, Target, Utensils } from "lucide-react";
import { useEffect, useState } from "react";
import { PlayIcon } from "./premium";
import { Modal } from "./ui";

export interface HojeProps {
  treino: { nome: string; minutos: number; deHoje: boolean } | null;
  treinoFeito: boolean;
  onTreino: () => void;
  agua: number;
  metaCopos: number;
  onAgua: () => void;
  refeicao: { nome: string; titulo: string; kcal: number } | null;
  refeicoesFeitas: number;
  refeicoesTotal: number;
  onMarcarRefeicao: () => void;
  onRegistrar: () => void;
  meta: { texto: string; atual: number; alvo: number; cumprida: boolean } | null;
  checkinPendente: boolean;
  onCheckin: () => void;
}

export function CardHoje(p: HojeProps) {
  const pctAgua = Math.min(100, (p.agua / Math.max(1, p.metaCopos)) * 100);
  const linha = "flex min-h-[68px] w-full items-center gap-3 rounded-2xl bg-zinc-950/60 px-3.5 py-3 text-left transition active:scale-[0.99]";
  const icone = "grid h-10 w-10 shrink-0 place-items-center rounded-full";
  return (
    <section aria-label="Hoje" className="space-y-3 rounded-[26px] border border-zinc-800/80 bg-zinc-900/70 p-4">
      <div className="flex items-center justify-between px-1">
        <h2 className="font-display text-xl font-bold text-white">Hoje</h2>
        <span className="text-xs text-zinc-400">{new Date().toLocaleDateString("pt-BR", { weekday: "long", day: "2-digit", month: "short" })}</span>
      </div>

      {/* Treino */}
      {p.treino || p.treinoFeito ? (
        <button onClick={p.treinoFeito ? undefined : p.onTreino} disabled={p.treinoFeito} className={cn(linha, p.treinoFeito && "cursor-default")} aria-label={p.treinoFeito ? "Treino de hoje feito" : `Começar ${p.treino?.nome}`}>
          <span className={cn(icone, p.treinoFeito ? "bg-lime-400/15 text-lime-400" : "bg-lime-400 text-zinc-950")}>
            {p.treinoFeito ? <CheckCircle2 className="h-5 w-5" /> : <PlayIcon className="ml-0.5 h-4 w-4" />}
          </span>
          <span className="min-w-0 flex-1">
            <span className="block text-[11px] font-semibold uppercase tracking-wider text-lime-400">{p.treinoFeito ? "Treino feito" : p.treino?.deHoje ? "Treino de hoje" : "Hoje é descanso · adiantar?"}</span>
            <span className="mt-0.5 block text-[15px] font-semibold leading-snug text-white">{p.treinoFeito ? "Mandou bem! Descanse e coma bem." : p.treino?.nome}</span>
            {!p.treinoFeito && p.treino?.minutos ? <span className="mt-0.5 block text-xs text-zinc-400">{p.treino.minutos} min · toque para começar</span> : null}
          </span>
          {!p.treinoFeito && <Dumbbell className="h-4 w-4 shrink-0 text-zinc-500" aria-hidden />}
        </button>
      ) : null}

      {/* Água */}
      <div className={linha}>
        <span className={cn(icone, "bg-sky-400/15 text-sky-300")}><Droplets className="h-5 w-5" /></span>
        <span className="min-w-0 flex-1">
          <span className="block text-[11px] font-semibold uppercase tracking-wider text-sky-300">Água</span>
          <span className="mt-0.5 block text-[15px] font-semibold text-white">
            {p.agua}/{p.metaCopos} copos {p.agua >= p.metaCopos && <Check className="inline h-4 w-4 text-lime-400" aria-label="meta batida" />}
          </span>
          <span className="mt-2 block h-1.5 overflow-hidden rounded-full bg-zinc-800"><span className="block h-full rounded-full bg-sky-400" style={{ width: `${pctAgua}%` }} /></span>
        </span>
        <button onClick={p.onAgua} aria-label="Somar 1 copo de água" className="grid h-11 shrink-0 place-items-center rounded-full border border-zinc-600 bg-zinc-800 px-3.5 text-sm font-bold text-zinc-100 active:scale-95">
          <span className="flex items-center gap-1"><Plus className="h-4 w-4" />1</span>
        </button>
      </div>

      {/* Próxima refeição */}
      <div className={linha}>
        <span className={cn(icone, "bg-amber-400/15 text-amber-300")}><Utensils className="h-5 w-5" /></span>
        <span className="min-w-0 flex-1">
          <span className="block text-[11px] font-semibold uppercase tracking-wider text-amber-300">
            {p.refeicao ? `Próxima: ${p.refeicao.nome}` : `Refeições · ${p.refeicoesFeitas}/${p.refeicoesTotal}`}
          </span>
          <span className="mt-0.5 block text-[15px] font-semibold leading-snug text-white">{p.refeicao ? p.refeicao.titulo : "Todas as refeições do plano feitas!"}</span>
          {p.refeicao && <span className="mt-0.5 block text-xs text-zinc-400">{p.refeicao.kcal} kcal · {p.refeicoesFeitas} de {p.refeicoesTotal} feitas hoje</span>}
        </span>
        {p.refeicao && (
          <button onClick={p.onMarcarRefeicao} aria-label={`Marcar ${p.refeicao.nome} como feita`} className="grid h-11 shrink-0 place-items-center rounded-full border border-zinc-600 bg-zinc-800 px-3.5 text-sm font-bold text-zinc-100 active:scale-95">
            <span className="flex items-center gap-1"><Check className="h-4 w-4" />Comi</span>
          </button>
        )}
      </div>

      {p.checkinPendente && (
        <button onClick={p.onCheckin} className="flex w-full items-center gap-3 rounded-2xl border border-zinc-700 px-3 py-3 text-left transition hover:border-zinc-500">
          <span className={cn(icone, "bg-zinc-800 text-zinc-200")}><ClipboardCheck className="h-5 w-5" /></span>
          <span className="min-w-0 flex-1">
            <span className="block text-sm font-bold text-white">Check-in da semana</span>
            <span className="block text-xs text-zinc-300">Veja como foi a semana passada e escolha 1 meta (1 min)</span>
          </span>
          <span className="rounded-full border border-zinc-600 px-3 py-1.5 text-xs font-bold text-zinc-100">Fazer</span>
        </button>
      )}

      <button onClick={p.onRegistrar} className="flex min-h-[64px] w-full items-center gap-3 rounded-2xl border border-dashed border-zinc-700 px-3.5 py-3 text-left transition hover:border-lime-400/60">
        <span className={cn(icone, "bg-lime-400/10 text-lime-400")}><Mic className="h-5 w-5" /></span>
        <span className="min-w-0 flex-1">
          <span className="block text-[15px] font-semibold text-white">Comi outra coisa?</span>
          <span className="block text-xs text-zinc-400">Registrar por texto, voz ou foto</span>
        </span>
      </button>

      {p.meta && (
        <div className="flex items-center gap-3 border-t border-zinc-800/80 px-1 pt-3">
          <Target className={cn("h-4 w-4 shrink-0", p.meta.cumprida ? "text-lime-400" : "text-zinc-400")} aria-hidden />
          <span className="min-w-0 flex-1">
            <span className="flex items-start justify-between gap-2 text-xs leading-snug">
              <span className="text-zinc-300">Meta da semana: {p.meta.texto}</span>
              <span className={cn("shrink-0 font-bold tabular-nums", p.meta.cumprida ? "text-lime-400" : "text-zinc-200")}>
                {Math.min(p.meta.atual, p.meta.alvo)}/{p.meta.alvo}
                {p.meta.cumprida ? " ✓" : ""}
              </span>
            </span>
            <span className="mt-1 block h-1.5 overflow-hidden rounded-full bg-zinc-800">
              <span className="block h-full rounded-full bg-lime-400" style={{ width: `${Math.min(100, (p.meta.atual / p.meta.alvo) * 100)}%` }} />
            </span>
          </span>
        </div>
      )}
    </section>
  );
}

export function ModalCheckin({
  open,
  onClose,
  resumo,
  onConcluir
}: {
  open: boolean;
  onClose: () => void;
  resumo: ResumoSemana | null;
  onConcluir: (meta: MetaSemana | null, pedirAnalise: boolean) => void;
}) {
  const sugestoes = resumo ? sugerirMetas(resumo) : [];
  const [escolha, setEscolha] = useState<number | null>(0);
  useEffect(() => {
    if (open) setEscolha(0);
  }, [open]);
  if (!resumo) return null;
  const meta = escolha === null ? null : sugestoes[escolha] ?? null;
  const fmt = (d: string) => `${d.slice(8, 10)}/${d.slice(5, 7)}`;
  const itens = [
    { rotulo: "Treinos", valor: `${resumo.treinos}/${resumo.treinosMeta}`, bom: resumo.treinos >= resumo.treinosMeta },
    { rotulo: "Dieta completa", valor: `${resumo.diasDietaCompleta} ${resumo.diasDietaCompleta === 1 ? "dia" : "dias"}`, bom: resumo.diasDietaCompleta >= 4 },
    { rotulo: "Registrou comida", valor: `${resumo.diasComRegistro} ${resumo.diasComRegistro === 1 ? "dia" : "dias"}`, bom: resumo.diasComRegistro >= 5 },
    { rotulo: "Água na meta", valor: `${resumo.diasAgua} ${resumo.diasAgua === 1 ? "dia" : "dias"}`, bom: resumo.diasAgua >= 4 }
  ];
  return (
    <Modal open={open} onClose={onClose} title="Check-in da semana">
      <div className="space-y-5 p-4 pb-[calc(1rem+env(safe-area-inset-bottom))]">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-zinc-400">
            Semana de {fmt(resumo.inicio)} a {fmt(resumo.fim)}
          </p>
          <div className="mt-2 grid grid-cols-2 gap-2">
            {itens.map((i) => (
              <div key={i.rotulo} className="rounded-2xl bg-zinc-900 p-3">
                <p className="text-xs text-zinc-400">{i.rotulo}</p>
                <p className={cn("font-display text-lg font-bold", i.bom ? "text-lime-400" : "text-white")}>{i.valor}</p>
              </div>
            ))}
          </div>
          <p className="mt-2 text-sm text-zinc-300">{textoPeso(resumo)}</p>
          {resumo.metaAnterior && (
            <p className={cn("mt-2 rounded-xl px-3 py-2 text-sm", resumo.metaAnterior.cumprida ? "bg-lime-400/10 text-lime-300" : "bg-amber-400/10 text-amber-300")}>
              Meta passada: {resumo.metaAnterior.meta.texto} · {resumo.metaAnterior.atual}/{resumo.metaAnterior.meta.alvo} {resumo.metaAnterior.cumprida ? "— cumprida!" : "— não deu desta vez"}
            </p>
          )}
        </div>

        <div>
          <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-zinc-400">Sua meta para esta semana</p>
          <div className="space-y-2" role="radiogroup" aria-label="Meta da semana">
            {sugestoes.map((m, i) => (
              <button
                key={m.tipo}
                role="radio"
                aria-checked={escolha === i}
                onClick={() => setEscolha(i)}
                className={cn("flex min-h-12 w-full items-center gap-3 rounded-2xl border px-4 text-left text-sm font-semibold transition", escolha === i ? "border-lime-400 bg-lime-400/10 text-white" : "border-zinc-800 bg-zinc-900 text-zinc-300")}
              >
                <span className={cn("grid h-5 w-5 shrink-0 place-items-center rounded-full border", escolha === i ? "border-lime-400 bg-lime-400 text-zinc-950" : "border-zinc-600")}>{escolha === i && <Check className="h-3.5 w-3.5" />}</span>
                {m.texto}
              </button>
            ))}
            <button role="radio" aria-checked={escolha === null} onClick={() => setEscolha(null)} className={cn("min-h-11 w-full rounded-2xl px-4 text-left text-sm", escolha === null ? "text-white underline" : "text-zinc-400")}>
              Sem meta esta semana
            </button>
          </div>
        </div>

        <div className="grid gap-2">
          <button onClick={() => onConcluir(meta, true)} className="flex min-h-12 items-center justify-center gap-2 rounded-full bg-lime-400 font-bold text-zinc-950 hover:bg-lime-300">
            <Sparkles className="h-4 w-4" /> Salvar e pedir análise ao Personal
          </button>
          <button onClick={() => onConcluir(meta, false)} className="min-h-11 rounded-full border border-zinc-700 text-sm font-semibold text-zinc-200">
            Só salvar a meta
          </button>
        </div>
      </div>
    </Modal>
  );
}

export type { CheckIn };
