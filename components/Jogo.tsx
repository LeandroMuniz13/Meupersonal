"use client";

/**
 * Aba Jogo: tudo que é gamificação num lugar só (missões, liga, desafios e conquistas).
 * A liga aparece no topo, sempre visível. Desenvolvido por Leandro Muniz.
 */
import { DIVISOES, NOME_LIGA } from "@/lib/xp-tipos";
import type { ResumoXP } from "@/lib/xp-tipos";
import { cn } from "@/lib/utils";
import { ChevronRight, Trophy } from "lucide-react";
import type { ReactNode } from "react";
import { CorpoConquistas, LigaPainel, type EstadoLiga } from "./Gamificacao";

export type SubJogo = "missoes" | "liga" | "desafios" | "conquistas";

const SUBS: { id: SubJogo; label: string }[] = [
  { id: "missoes", label: "Hoje" },
  { id: "liga", label: "Liga" },
  { id: "desafios", label: "Desafios" },
  { id: "conquistas", label: "Medalhas" }
];

function diasAte(iso: string) {
  const ms = new Date(iso).getTime() - Date.now();
  return Math.max(0, Math.ceil(ms / 86400000));
}

export function Jogo({
  sub,
  setSub,
  xp,
  liga,
  personagem,
  missoes,
  desafios,
  diaJornada,
  onFicha
}: {
  diaJornada: number | null;
  onFicha?: () => void;
  sub: SubJogo;
  setSub: (s: SubJogo) => void;
  xp: ResumoXP;
  liga: EstadoLiga;
  personagem: ReactNode;
  missoes: ReactNode;
  desafios: ReactNode;
}) {
  const atual = liga.local && liga.cache && liga.cache.semana === xp.semana.id ? liga.cache : null;
  const dias = atual ? diasAte(atual.terminaEm) : 0;
  return (
    <div className="space-y-5">
      {/* nível sempre no topo: toque abre a ficha do personagem */}
      <button
        type="button"
        onClick={onFicha}
        aria-label={`Nível ${xp.nivel}. Abrir ficha do personagem`}
        className="flex w-full items-center gap-3 rounded-[22px] border border-zinc-800/80 bg-zinc-900/70 p-3 text-left transition hover:border-lime-400/50 active:scale-[0.99]"
      >
        <span className="grid h-14 w-14 shrink-0 place-items-center rounded-full bg-lime-400 text-zinc-950 shadow-[0_0_24px_-8px] shadow-lime-400/70">
          <span className="text-center leading-none">
            <span className="block text-[9px] font-bold uppercase tracking-wider">Nível</span>
            <span className="font-jogo block text-xl font-black">{xp.nivel}</span>
          </span>
        </span>
        <span className="min-w-0 flex-1">
          <span className="font-jogo block truncate text-base font-black leading-tight text-white">
            {diaJornada ? `Dia ${diaJornada} de 66` : "Sua jornada de 66 dias"}
          </span>
          <span className="mt-1.5 block h-2 overflow-hidden rounded-full bg-zinc-800">
            <span className="block h-full rounded-full bg-lime-400 transition-[width] duration-500" style={{ width: `${xp.xpParaProximo ? Math.min(100, Math.round((xp.xpNoNivel / xp.xpParaProximo) * 100)) : 0}%` }} />
          </span>
          <span className="mt-1 block truncate text-xs text-zinc-300">
            {xp.xpParaProximo ? `${Math.max(0, xp.xpParaProximo - xp.xpNoNivel).toLocaleString("pt-BR")} XP para o nível ${xp.nivel + 1}` : `Nível ${xp.nivel}`}
            {diaJornada ? ` · faltam ${Math.max(0, 66 - diaJornada)} dias` : ""}
          </span>
        </span>
        <ChevronRight className="h-5 w-5 shrink-0 text-zinc-400" />
      </button>

      {/* faixa da liga + abas ficam fixas sob o cabeçalho: a liga está sempre à vista, em qualquer aba */}
      <div className="sticky top-[calc(4rem+env(safe-area-inset-top))] z-20 -mx-4 space-y-2 bg-[#09090b]/95 px-4 pb-2 pt-2 backdrop-blur-xl md:top-[72px]">
        {sub !== "liga" && (
          <button
            onClick={() => setSub("liga")}
            className="flex w-full items-center gap-3 rounded-2xl border border-lime-400/40 bg-lime-400/10 px-3 py-2.5 text-left transition hover:border-lime-400 active:scale-[0.99]"
            aria-label={atual ? `Liga ${atual.nome ?? NOME_LIGA}: você está em ${atual.posicao}º lugar. Ver ranking` : `Liga ${NOME_LIGA}: entrar`}
          >
            <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-lime-400 text-zinc-950"><Trophy className="h-5 w-5" /></span>
            <span className="min-w-0 flex-1">
              <span className="font-jogo block truncate text-sm font-black leading-tight text-white">
                {atual ? `${atual.posicao}º de ${atual.total}` : liga.local ? "Você está na liga" : "Dispute o topo"}
              </span>
              <span className="block truncate text-xs text-zinc-300">
                {atual
                  ? `${DIVISOES[atual.divisao] ?? "Divisão"} · ${dias === 0 ? "fecha hoje" : `fecha em ${dias} ${dias === 1 ? "dia" : "dias"}`}`
                  : liga.local
                    ? "Faça uma missão para aparecer no ranking"
                    : "Liga semanal: quem lidera sobe de divisão"}
              </span>
            </span>
            <span className="shrink-0 text-xs font-bold text-lime-300">{!atual && !liga.local ? "Entrar" : "Ranking"}</span>
          </button>
        )}
        <div role="tablist" aria-label="Seções do jogo" className="grid grid-cols-4 gap-1.5 rounded-2xl bg-zinc-900/80 p-1">
        {SUBS.map((s) => (
          <button
            key={s.id}
            role="tab"
            aria-selected={sub === s.id}
            onClick={() => setSub(s.id)}
            className={cn(
              "font-jogo rounded-2xl px-0.5 py-3 text-[11px] min-[360px]:text-xs font-extrabold transition",
              sub === s.id ? "bg-lime-400 text-zinc-950" : "text-zinc-300 hover:text-white"
            )}
          >
            {s.label}
          </button>
        ))}
        </div>
      </div>

      {sub === "missoes" && (
        <div className="space-y-6">
          {missoes}
          {personagem}
        </div>
      )}
      {sub === "liga" && <LigaPainel xp={xp} liga={liga} />}
      {sub === "desafios" && desafios}
      {sub === "conquistas" && <CorpoConquistas xp={xp} liga={liga} parte="conquistas" />}
    </div>
  );
}

/** Resumo do jogo no Início: um card só, em vez de personagem + missões + nível + liga espalhados */
export function ResumoJogo({
  xp,
  liga,
  iniciou,
  diaJornada,
  feitas,
  total,
  onAbrir
}: {
  xp: ResumoXP;
  liga: EstadoLiga;
  iniciou: boolean;
  diaJornada: number | null;
  feitas: number;
  total: number;
  onAbrir: (sub: SubJogo) => void;
}) {
  const pct = xp.xpParaProximo ? Math.min(100, Math.round((xp.xpNoNivel / xp.xpParaProximo) * 100)) : 0;
  const atual = liga.local && liga.cache && liga.cache.semana === xp.semana.id ? liga.cache : null;
  const tudo = total > 0 && feitas >= total;
  return (
    <section aria-label="Seu jogo" className="space-y-2.5 rounded-[22px] border border-zinc-800/80 bg-zinc-900/70 p-4">
      <button onClick={() => onAbrir("missoes")} className="flex w-full items-center gap-3 text-left" aria-label={`Nível ${xp.nivel}. Abrir missões`}>
        <span className="font-jogo grid h-12 w-12 shrink-0 place-items-center rounded-full bg-lime-400 text-lg font-black text-zinc-950">{xp.nivel}</span>
        <span className="min-w-0 flex-1 space-y-1.5">
          <span className="flex items-baseline justify-between gap-2">
            <span className="font-jogo text-sm font-extrabold text-white">{iniciou && diaJornada ? `Dia ${diaJornada} de 66` : "Jornada de 66 dias"}</span>
            <span className="shrink-0 text-xs font-semibold tabular-nums text-lime-300">+{xp.hoje} XP hoje</span>
          </span>
          <span className="block h-1.5 overflow-hidden rounded-full bg-zinc-800">
            <span className="block h-full rounded-full bg-lime-400" style={{ width: `${pct}%` }} />
          </span>
          <span className="block text-xs text-zinc-400">
            {iniciou ? (tudo ? `${total} de ${total}. Dia cumprido.` : `${feitas} de ${total} missões hoje`) : "Comece hoje. 66 dias mudam o hábito."}
          </span>
        </span>
        <ChevronRight className="h-5 w-5 shrink-0 text-zinc-400" />
      </button>
      <button
        onClick={() => onAbrir("liga")}
        className="flex w-full items-center gap-3 rounded-2xl border border-lime-400/30 bg-lime-400/10 p-3 text-left text-sm transition hover:border-lime-400"
        aria-label={atual ? `Liga: ${atual.posicao}º lugar. Ver ranking` : "Entrar na liga"}
      >
        <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-lime-400 text-zinc-950"><Trophy className="h-5 w-5" /></span>
        <span className="min-w-0 flex-1 truncate font-extrabold text-white">
          {atual ? `Liga · ${atual.posicao}º de ${atual.total}` : liga.local ? "Liga · você está dentro" : "Entrar na liga"}
        </span>
        <ChevronRight className="h-5 w-5 shrink-0 text-lime-300" />
      </button>
    </section>
  );
}
