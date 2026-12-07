"use client";

/**
 * Gamificação: card de nível no Início, tela de conquistas, liga semanal e toast de XP.
 * O XP vem sempre de calcularXP (lib/xp.ts); a liga conversa com o Worker via lib/liga.ts.
 * Desenvolvido por Leandro Muniz.
 */
import { normalizarApelido, novoIdLiga, sairLiga, syncLiga, validarApelido } from "@/lib/liga";
import { useStored } from "@/lib/store";
import { cn } from "@/lib/utils";
import { NOME_LIGA, type Conquista, type LigaLocal, type RespostaLiga, type ResumoXP } from "@/lib/xp-tipos";
import { ArrowDown, ArrowUp, ChevronRight, Droplets, Dumbbell, Flame, Loader2, Medal, RefreshCw, Salad, Scale, Target, Trophy, Users, Zap } from "lucide-react";
import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { Modal } from "./ui";

// ---------- datas (horário de Brasília) ----------
const hojeBrasilia = () => new Date(Date.now() - 3 * 3600 * 1000).toISOString().slice(0, 10);
const somaDias = (data: string, n: number) => {
  const d = new Date(`${data}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
};
const SEMANA_CURTA = ["dom", "seg", "ter", "qua", "qui", "sex", "sáb"];
const diaSemana = (data: string) => new Date(`${data}T12:00:00Z`).getUTCDay();
/** "qui 04/12" */
export const dataCurta = (data: string) => `${SEMANA_CURTA[diaSemana(data)]} ${data.slice(8, 10)}/${data.slice(5, 7)}`;
const fmt = (n: number) => n.toLocaleString("pt-BR");

function terminaEmTexto(iso: string) {
  const ms = Date.parse(iso) - Date.now();
  if (!Number.isFinite(ms) || ms <= 0) return "semana encerrando";
  const dias = Math.ceil(ms / 86400000);
  if (dias <= 1) return ms < 12 * 3600 * 1000 ? "termina hoje" : "termina amanhã";
  return `termina em ${dias} dias`;
}

// ---------- Liga (estado + sincronização) ----------
export type EstadoLiga = ReturnType<typeof useLiga>;

const DEBOUNCE = 5000;
const INTERVALO_AUTO = 60000;

/**
 * Estado da liga: jogador local, último ranking (cache offline) e sincronização.
 * Sincroniza sozinho (se a pessoa entrou) ao abrir o app e quando o XP da semana muda,
 * com debounce de 5 s e no máximo 1 vez por minuto. Falhas automáticas são silenciosas.
 */
export function useLiga(semana: string, xpSemana: number, pronto: boolean) {
  const [local, setLocal, localPronto] = useStored<LigaLocal | null>("fitbio:liga", null);
  const [cache, setCache] = useStored<RespostaLiga | null>("fitbio:liga-cache", null);
  const [status, setStatus] = useState<"ocioso" | "carregando" | "erro">("ocioso");
  const [erro, setErro] = useState<string | null>(null);
  const ultimo = useRef(0);
  const atual = useRef({ semana, xpSemana, local });
  atual.current = { semana, xpSemana, local };

  const executar = useCallback(async (manual: boolean) => {
    const { local: l, semana: s, xpSemana: x } = atual.current;
    if (!l) return;
    ultimo.current = Date.now();
    if (manual) {
      setStatus("carregando");
      setErro(null);
    }
    try {
      const r = await syncLiga(l, s, x);
      setCache(r);
      setStatus("ocioso");
      setErro(null);
    } catch (e) {
      if (manual) {
        setStatus("erro");
        setErro(e instanceof Error && e.message ? e.message : "Não consegui falar com o servidor da liga.");
      }
    }
  }, [setCache]);

  // sync automático
  useEffect(() => {
    if (!pronto || !localPronto || !local) return;
    let t: ReturnType<typeof setTimeout>;
    const agendar = (espera: number) => {
      t = setTimeout(() => {
        const falta = INTERVALO_AUTO - (Date.now() - ultimo.current);
        if (ultimo.current && falta > 0) agendar(falta);
        else void executar(false);
      }, espera);
    };
    agendar(DEBOUNCE);
    return () => clearTimeout(t);
  }, [pronto, localPronto, local, semana, xpSemana, executar]);

  /** Atualização pedida pela pessoa (mostra carregando/erro). */
  const atualizar = useCallback(() => executar(true), [executar]);

  const entrar = useCallback(async (apelido: string) => {
    const l: LigaLocal = { id: atual.current.local?.id ?? novoIdLiga(), apelido };
    setStatus("carregando");
    setErro(null);
    try {
      const r = await syncLiga(l, atual.current.semana, atual.current.xpSemana);
      ultimo.current = Date.now();
      setLocal(l);
      setCache(r);
      setStatus("ocioso");
      return true;
    } catch (e) {
      setStatus("erro");
      setErro(e instanceof Error && e.message ? e.message : "Não consegui falar com o servidor da liga.");
      return false;
    }
  }, [setLocal, setCache]);

  const sair = useCallback(async () => {
    const l = atual.current.local;
    if (!l) return;
    setStatus("carregando");
    setErro(null);
    try {
      await sairLiga(l);
      setLocal(null);
      setCache(null);
      setStatus("ocioso");
    } catch (e) {
      setStatus("erro");
      setErro(e instanceof Error && e.message ? `Não consegui sair agora: ${e.message}` : "Não consegui sair agora. Tente com internet.");
    }
  }, [setLocal, setCache]);

  return { local, cache, status, erro, atualizar, entrar, sair, desde: () => ultimo.current };
}

// ---------- Card do Início ----------
export function CardNivel({ xp, liga, onAbrir }: { xp: ResumoXP; liga: EstadoLiga; onAbrir: () => void }) {
  const pct = xp.xpParaProximo ? Math.min(100, Math.round((xp.xpNoNivel / xp.xpParaProximo) * 100)) : 0;
  const seq = xp.sequencia;
  const ligaAtual = liga.local && liga.cache && liga.cache.semana === xp.semana.id ? liga.cache : null;
  return (
    <button
      onClick={onAbrir}
      className="group flex w-full items-center gap-3 rounded-[22px] border border-zinc-800/80 bg-zinc-900/70 p-3.5 text-left transition hover:border-lime-400/50 active:scale-[0.99]"
      aria-label={`Nível ${xp.nivel}. Abrir nível e medalhas`}
    >
      <span className="grid h-12 w-12 shrink-0 place-items-center rounded-full bg-lime-400 font-display text-lg font-bold text-zinc-950 shadow-[0_0_24px_-8px] shadow-lime-400/70">
        {xp.nivel}
      </span>
      <span className="min-w-0 flex-1 space-y-1.5">
        <span className="flex items-baseline justify-between gap-2">
          <span className="font-display text-base font-bold leading-none text-white">Nível {xp.nivel}</span>
          <span className={cn("shrink-0 text-xs font-semibold tabular-nums", xp.hoje > 0 ? "text-lime-300" : "text-zinc-400")}>+{fmt(xp.hoje)} XP hoje</span>
        </span>
        <span className="block h-1.5 overflow-hidden rounded-full bg-zinc-800" role="progressbar" aria-valuenow={xp.xpNoNivel} aria-valuemax={xp.xpParaProximo}>
          <span className="block h-full rounded-full bg-lime-400 transition-[width] duration-500" style={{ width: `${pct}%` }} />
        </span>
        <span className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-zinc-400">
          <span className="tabular-nums">{fmt(xp.xpNoNivel)}/{fmt(xp.xpParaProximo)} XP</span>
          <span className={cn("inline-flex items-center gap-1 font-semibold", seq.atual > 0 ? "text-amber-300" : "text-zinc-400")}>
            <Flame className="h-3.5 w-3.5" /> {seq.atual} {seq.atual === 1 ? "dia" : "dias"}
          </span>
          {ligaAtual ? (
            <span className="inline-flex min-w-0 items-center gap-1 font-semibold text-zinc-200">
              <Trophy className="h-3.5 w-3.5 shrink-0 text-lime-400" />
              <span className="truncate">{ligaAtual.nome ?? NOME_LIGA} · {ligaAtual.posicao}º</span>
            </span>
          ) : liga.local ? (
            <span className="inline-flex items-center gap-1 font-semibold text-zinc-300"><Trophy className="h-3.5 w-3.5 text-lime-400" /> {NOME_LIGA}</span>
          ) : xp.total > 0 ? (
            <span className="inline-flex items-center gap-1 font-semibold text-lime-300"><Trophy className="h-3.5 w-3.5" /> Entrar na {NOME_LIGA}</span>
          ) : (
            <span className="text-zinc-400">Treine ou registre uma refeição para ganhar XP</span>
          )}
        </span>
        {!seq.ativoHoje && seq.atual > 0 && <span className="block text-[11px] font-medium text-amber-300/90">Faça algo hoje para manter a sequência</span>}
      </span>
      <ChevronRight className="h-5 w-5 shrink-0 text-zinc-400 transition group-hover:text-white" />
    </button>
  );
}

// ---------- Tela completa ----------
const iconeConquista: Record<Conquista["icone"], typeof Dumbbell> = {
  dumbbell: Dumbbell,
  flame: Flame,
  salad: Salad,
  droplets: Droplets,
  scale: Scale,
  trophy: Trophy,
  target: Target,
  medal: Medal
};

const tabelaXP: [string, string][] = [
  ["Treino concluído", "30 + 2 por série (até 110; 2 por dia)"],
  ["Refeição marcada", "10"],
  ["Dieta completa no dia", "+20"],
  ["Copo de água", "2 (até 10 copos)"],
  ["Meta de água (8 copos)", "+10"],
  ["Pesagem", "15 (1 por dia)"],
  ["Avaliação", "50 (1 por semana)"],
  ["Dia de sequência", "+5 por dia seguido (até +35)"]
];

function Secao({ titulo, children, direita }: { titulo: string; children: ReactNode; direita?: ReactNode }) {
  return (
    <section className="space-y-3">
      <div className="flex items-end justify-between gap-3">
        <h3 className="font-display text-lg font-bold text-white">{titulo}</h3>
        {direita}
      </div>
      {children}
    </section>
  );
}

const cartao = "rounded-[22px] border border-zinc-800/80 bg-zinc-900/70";

export function TelaConquistas({
  open,
  onClose,
  xp,
  liga,
  desafios
}: {
  open: boolean;
  onClose: () => void;
  xp: ResumoXP;
  liga: EstadoLiga;
  desafios?: { ativos: number; lider?: string; onAbrir: () => void };
}) {
  return (
    <Modal open={open} onClose={onClose} title="Nível e medalhas">
      {open ? <CorpoConquistas xp={xp} liga={liga} desafios={desafios} parte="tudo" /> : null}
    </Modal>
  );
}

/** Painel da liga semanal (usado na aba Jogo): atualiza o ranking ao abrir */
export function LigaPainel({ xp, liga }: { xp: ResumoXP; liga: EstadoLiga }) {
  const { local, atualizar, desde } = liga;
  useEffect(() => {
    if (local && Date.now() - desde() > 15000) void atualizar();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [local?.id]);
  return <LigaSecao xp={xp} liga={liga} />;
}

/** Corpo da tela de conquistas. parte="tudo" inclui a liga; "conquistas" mostra só nível, sequência e medalhas (a liga tem aba própria). */
export function CorpoConquistas({
  xp,
  liga,
  desafios,
  parte
}: {
  xp: ResumoXP;
  liga: EstadoLiga;
  desafios?: { ativos: number; lider?: string; onAbrir: () => void };
  parte: "tudo" | "conquistas";
}) {
  const [verTodoXP, setVerTodoXP] = useState(false);
  const pct = xp.xpParaProximo ? Math.min(100, Math.round((xp.xpNoNivel / xp.xpParaProximo) * 100)) : 0;
  const hoje = hojeBrasilia();
  const ultimos7 = Array.from({ length: 7 }, (_, i) => somaDias(hoje, i - 6));
  const ganhas = xp.conquistas.filter((c) => c.ganha).length;
  const conquistas = [...xp.conquistas].sort((a, b) => Number(b.ganha) - Number(a.ganha));

  // ao abrir, atualiza o ranking (no máximo a cada 15 s)
  const { local, atualizar, desde } = liga;
  useEffect(() => {
    if (parte === "tudo" && local && Date.now() - desde() > 15000) void atualizar();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [local?.id]);

  return (
    <>
      <div className="space-y-7 px-4 pb-[calc(2rem+env(safe-area-inset-bottom))] pt-4">
        {/* Nível */}
        <section className={cn(cartao, "flex items-center gap-4 p-4")}>
          <span className="grid h-16 w-16 shrink-0 place-items-center rounded-full bg-lime-400 font-display text-2xl font-bold text-zinc-950 shadow-[0_0_30px_-8px] shadow-lime-400/70">{xp.nivel}</span>
          <div className="min-w-0 flex-1 space-y-1.5">
            <p className="font-display text-xl font-bold leading-none text-white">Nível {xp.nivel}</p>
            <p className="text-xs text-zinc-400"><b className="tabular-nums text-zinc-200">{fmt(xp.total)} XP</b> no total · {fmt(xp.xpParaProximo - xp.xpNoNivel)} para o nível {xp.nivel + 1}</p>
            <div className="h-2 overflow-hidden rounded-full bg-zinc-800">
              <div className="h-full rounded-full bg-lime-400" style={{ width: `${pct}%` }} />
            </div>
            <p className="text-[11px] tabular-nums text-zinc-400">{fmt(xp.xpNoNivel)}/{fmt(xp.xpParaProximo)} XP neste nível · +{fmt(xp.hoje)} hoje</p>
          </div>
        </section>

        {/* Sequência */}
        <Secao titulo="Sequência">
          <div className={cn(cartao, "space-y-4 p-4")}>
            <div className="grid grid-cols-2 gap-3">
              <div className="flex min-w-0 items-center gap-3">
                <span className={cn("grid h-11 w-11 shrink-0 place-items-center rounded-full", xp.sequencia.atual > 0 ? "bg-amber-400/15 text-amber-300" : "bg-zinc-800 text-zinc-400")}><Flame className="h-5 w-5" /></span>
                <div className="min-w-0">
                  <p className="font-display text-xl font-bold tabular-nums leading-none text-white">{xp.sequencia.atual}</p>
                  <p className="text-xs text-zinc-400">{xp.sequencia.atual === 1 ? "dia seguido" : "dias seguidos"}</p>
                </div>
              </div>
              <div className="flex min-w-0 items-center gap-3">
                <span className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-zinc-800 text-lime-400"><Medal className="h-5 w-5" /></span>
                <div className="min-w-0">
                  <p className="font-display text-xl font-bold tabular-nums leading-none text-white">{xp.sequencia.recorde}</p>
                  <p className="text-xs text-zinc-400">recorde</p>
                </div>
              </div>
            </div>
            <div className="grid grid-cols-7 gap-1.5" aria-label="Últimos 7 dias">
              {ultimos7.map((d) => {
                const v = xp.porDia[d] ?? 0;
                const eHoje = d === hoje;
                return (
                  <div key={d} className="flex min-w-0 flex-col items-center gap-1">
                    <span className={cn("text-[11px] font-semibold", eHoje ? "text-white" : "text-zinc-400")}>{eHoje ? "hoje" : SEMANA_CURTA[diaSemana(d)]}</span>
                    <span
                      title={`${dataCurta(d)}: ${v} XP`}
                      className={cn(
                        "grid h-9 w-full place-items-center rounded-xl border",
                        v > 0 ? "border-lime-400 bg-lime-400 text-zinc-950" : eHoje ? "border-dashed border-zinc-600 text-zinc-400" : "border-zinc-800 bg-zinc-950/60 text-zinc-700"
                      )}
                    >
                      {v > 0 ? <Flame className="h-4 w-4" /> : <span className="h-1.5 w-1.5 rounded-full bg-current" />}
                    </span>
                  </div>
                );
              })}
            </div>
            {!xp.sequencia.ativoHoje && xp.sequencia.atual > 0 && <p className="text-xs font-medium text-amber-300">Faça qualquer coisa hoje (treino, refeição, água) para manter a sequência.</p>}
          </div>
        </Secao>

        {/* Desafios com amigos */}
        {desafios && (
          <Secao titulo="Desafios com amigos">
            <button onClick={desafios.onAbrir} className={cn(cartao, "flex w-full items-center gap-3 p-4 text-left transition hover:border-lime-400/60")}>
              <span className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-[#25D366]/15 text-[#25D366]"><Users className="h-5 w-5" /></span>
              <span className="min-w-0 flex-1">
                <span className="block font-semibold text-white">{desafios.ativos ? `${desafios.ativos} ${desafios.ativos === 1 ? "desafio ativo" : "desafios ativos"}` : "Desafie seus amigos"}</span>
                <span className="block truncate text-xs text-zinc-400">{desafios.lider ? desafios.lider : "Crie um desafio e mande o link no WhatsApp"}</span>
              </span>
              <ChevronRight className="h-5 w-5 text-zinc-500" />
            </button>
          </Secao>
        )}

        {/* Liga */}
        {parte === "tudo" && (
          <Secao titulo={`Liga ${NOME_LIGA}`}>
            <LigaSecao xp={xp} liga={liga} />
          </Secao>
        )}

        {/* Medalhas */}
        <Secao titulo="Medalhas" direita={<span className="text-sm font-semibold tabular-nums text-zinc-400">{ganhas}/{xp.conquistas.length}</span>}>
          <div className="grid grid-cols-2 gap-2.5">
            {conquistas.map((c) => {
              const Ic = iconeConquista[c.icone] ?? Trophy;
              const p = c.progresso ? Math.min(100, Math.round((c.progresso.atual / Math.max(1, c.progresso.meta)) * 100)) : 0;
              return (
                <div key={c.id} className={cn("flex min-w-0 flex-col gap-2 rounded-[22px] border p-3", c.ganha ? "border-lime-400/60 bg-lime-400/10" : "border-zinc-800/80 bg-zinc-900/50")}>
                  <span className={cn("grid h-10 w-10 place-items-center rounded-full", c.ganha ? "bg-lime-400 text-zinc-950" : "bg-zinc-800 text-zinc-400")}><Ic className="h-5 w-5" /></span>
                  <div className="min-w-0">
                    <p className={cn("font-display text-sm font-bold leading-snug [overflow-wrap:anywhere]", c.ganha ? "text-white" : "text-zinc-300")}>{c.nome}</p>
                    <p className="mt-0.5 text-[11px] leading-snug text-zinc-400 [overflow-wrap:anywhere]">{c.desc}</p>
                  </div>
                  <div className="mt-auto">
                    {c.ganha ? (
                      <p className="text-xs font-bold text-lime-300">Conquistada{c.data ? ` em ${dataCurta(c.data)}` : ""}</p>
                    ) : c.progresso ? (
                      <div className="space-y-1">
                        <div className="h-1.5 overflow-hidden rounded-full bg-zinc-800"><div className="h-full rounded-full bg-lime-400/70" style={{ width: `${p}%` }} /></div>
                        <p className="text-xs tabular-nums text-zinc-300">{fmt(Math.min(c.progresso.atual, c.progresso.meta))}/{fmt(c.progresso.meta)}</p>
                      </div>
                    ) : (
                      <p className="text-[11px] text-zinc-500">Bloqueada</p>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </Secao>

        {/* XP recente */}
        <Secao titulo="XP recente">
          {xp.eventos.length === 0 ? (
            <p className={cn(cartao, "p-4 text-sm text-zinc-400")}>Ainda sem XP. Marque uma refeição, beba água ou faça um treino para começar.</p>
          ) : (
            <ul className={cn(cartao, "divide-y divide-zinc-800/80")}>
              {xp.eventos.slice(0, verTodoXP ? 15 : 5).map((e, i) => (
                <li key={`${e.data}-${e.tipo}-${i}`} className="flex items-center gap-3 px-4 py-2.5">
                  <span className="w-[4.5rem] shrink-0 text-xs tabular-nums text-zinc-400">{dataCurta(e.data)}</span>
                  <span className="min-w-0 flex-1 truncate text-sm text-zinc-200">{e.desc}</span>
                  <span className="shrink-0 text-sm font-bold tabular-nums text-lime-300">+{fmt(e.xp)}</span>
                </li>
              ))}
            </ul>
          )}
          {xp.eventos.length > 5 && (
            <button type="button" onClick={() => setVerTodoXP((v) => !v)} className="w-full rounded-2xl border border-zinc-800 py-2.5 text-xs font-bold text-lime-300 transition hover:border-lime-400/50">
              {verTodoXP ? "Ver menos" : "Ver mais"}
            </button>
          )}
        </Secao>

        {/* Como ganhar */}
        <details className="group rounded-[22px] border border-zinc-800/80 bg-zinc-900/70">
          <summary className="flex cursor-pointer list-none items-center justify-between px-4 py-3.5 font-display text-base font-bold text-white">
            Como ganhar XP <span className="text-xs font-semibold text-lime-300 group-open:hidden">Ver</span>
          </summary>
          <div className="divide-y divide-zinc-800/80 border-t border-zinc-800/80">
            {tabelaXP.map(([o, v]) => (
              <div key={o} className="flex items-start justify-between gap-3 px-4 py-2.5 text-sm">
                <span className="min-w-0 text-zinc-300">{o}</span>
                <span className="max-w-[55%] shrink-0 text-right font-semibold text-lime-300">{v}</span>
              </div>
            ))}
          </div>
          <p className="px-4 pb-3 pt-2 text-xs text-zinc-400">Desmarcou? O XP sai junto.</p>
        </details>
      </div>
    </>
  );
}

function LigaSecao({ xp, liga }: { xp: ResumoXP; liga: EstadoLiga }) {
  const [apelido, setApelido] = useState("");
  const [aviso, setAviso] = useState<string | null>(null);
  const carregando = liga.status === "carregando";

  if (!liga.local) {
    const entrar = async () => {
      const erro = validarApelido(apelido);
      if (erro) {
        setAviso(erro);
        return;
      }
      setAviso(null);
      await liga.entrar(normalizarApelido(apelido));
    };
    return (
      <div className={cn(cartao, "space-y-3 p-4")}>
        <p className="text-sm text-zinc-300">Todo mundo do app joga na mesma liga, a <b className="text-white">{NOME_LIGA}</b>: ranking pelo XP da semana, que zera toda segunda. Não precisa criar nada, é só escolher o apelido.</p>
        <p className="text-xs text-zinc-400">É opcional. Só o apelido e o XP da semana vão para o servidor — nada de treino, dieta ou peso.</p>
        <form
          className="flex gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            void entrar();
          }}
        >
          <input
            value={apelido}
            onChange={(e) => setApelido(e.target.value)}
            maxLength={20}
            placeholder="Seu apelido"
            aria-label="Apelido na liga"
            className="h-11 min-w-0 flex-1 rounded-full border border-zinc-800 bg-zinc-950 px-4 text-sm text-white placeholder:text-zinc-600 focus:border-lime-400 focus:outline-none"
          />
          <button type="submit" disabled={carregando} className="inline-flex h-11 shrink-0 items-center gap-2 rounded-full bg-lime-400 px-4 text-sm font-bold text-zinc-950 transition hover:bg-lime-300 disabled:opacity-60">
            {carregando ? <Loader2 className="h-4 w-4 animate-spin" /> : <Trophy className="h-4 w-4" />} Entrar na liga
          </button>
        </form>
        {aviso && <p className="text-xs font-medium text-red-300">{aviso}</p>}
        {liga.status === "erro" && <p className="text-xs font-medium text-red-300">{liga.erro}</p>}
      </div>
    );
  }

  const r = liga.cache;
  const antiga = r && r.semana !== xp.semana.id;

  if (!r) {
    return (
      <div className={cn(cartao, "flex flex-col items-center gap-3 p-6 text-center")}>
        {liga.status === "erro" ? (
          <>
            <p className="text-sm text-zinc-300">Não consegui carregar o ranking.</p>
            {liga.erro && <p className="text-xs text-zinc-400">{liga.erro}</p>}
            <button onClick={() => void liga.atualizar()} className="inline-flex items-center gap-2 rounded-full bg-lime-400 px-5 py-2.5 text-sm font-bold text-zinc-950 transition hover:bg-lime-300">
              <RefreshCw className="h-4 w-4" /> Tentar de novo
            </button>
          </>
        ) : (
          <>
            <Loader2 className="h-6 w-6 animate-spin text-lime-400" />
            <p className="text-sm text-zinc-400">Carregando o ranking…</p>
          </>
        )}
        <SairLiga liga={liga} />
      </div>
    );
  }

  const nomeLiga = r.nome ?? NOME_LIGA;
  const limiteQueda = r.total - r.descem;
  return (
    <div className="space-y-3">
      <div className={cn(cartao, "flex items-center gap-3 p-4")}>
        <span className="grid h-12 w-12 shrink-0 place-items-center rounded-full bg-lime-400/15 text-lime-400"><Trophy className="h-6 w-6" /></span>
        <div className="min-w-0 flex-1">
          <p className="font-display text-lg font-bold leading-tight text-white">{nomeLiga}</p>
          <p className="text-xs text-zinc-400">
            {antiga ? "Ranking da semana passada" : `${r.posicao}º de ${r.total} · ${terminaEmTexto(r.terminaEm)}`}
          </p>
        </div>
        <button
          onClick={() => void liga.atualizar()}
          disabled={carregando}
          aria-label="Atualizar ranking"
          className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-white/10 text-white transition hover:bg-white/20 disabled:opacity-60"
        >
          <RefreshCw className={cn("h-4 w-4", carregando && "animate-spin")} />
        </button>
      </div>

      {liga.status === "erro" && (
        <div className="flex items-center justify-between gap-3 rounded-2xl border border-red-900/60 bg-red-950/40 px-3 py-2 text-xs text-red-200">
          <span className="min-w-0">Sem conexão com a liga. Mostrando o último ranking salvo.</span>
          <button onClick={() => void liga.atualizar()} className="shrink-0 font-bold text-white underline-offset-2 hover:underline">Tentar de novo</button>
        </div>
      )}

      <div className="flex flex-wrap gap-x-4 gap-y-1 px-1 text-[11px] text-zinc-400">
        {r.sobem > 0 && <span className="inline-flex items-center gap-1"><ArrowUp className="h-3.5 w-3.5 text-emerald-400" /> {r.sobem === 1 ? "1º sobe" : `${r.sobem} primeiros sobem`}</span>}
        {r.descem > 0 && <span className="inline-flex items-center gap-1"><ArrowDown className="h-3.5 w-3.5 text-red-400" /> {r.descem === 1 ? "último desce" : `${r.descem} últimos descem`}</span>}
        <span>Seu XP na semana: <b className="tabular-nums text-zinc-200">{fmt(xp.semana.xp)}</b></span>
      </div>

      <ol className={cn(cartao, "overflow-hidden")}>
        {r.ranking.map((j, i) => {
          const sobe = j.posicao <= r.sobem;
          const desce = r.descem > 0 && j.posicao > limiteQueda;
          const salto = i > 0 && j.posicao - r.ranking[i - 1].posicao > 1;
          return (
            <li
              key={`${j.posicao}-${j.apelido}`}
              className={cn(
                "flex items-center gap-3 px-4 py-2.5 text-sm",
                i > 0 && "border-t border-zinc-800/70",
                salto && "border-t-2 border-dashed border-zinc-700",
                desce && "bg-red-500/[0.07]",
                j.eu && "bg-lime-400/15 ring-1 ring-inset ring-lime-400/60"
              )}
            >
              <span className={cn("w-7 shrink-0 text-right font-display font-bold tabular-nums", j.eu ? "text-lime-300" : sobe ? "text-emerald-400" : desce ? "text-red-300" : "text-zinc-400")}>{j.posicao}</span>
              <span className="grid w-4 shrink-0 place-items-center">
                {sobe ? <ArrowUp className="h-4 w-4 text-emerald-400" aria-label="zona de subida" /> : desce ? <ArrowDown className="h-4 w-4 text-red-400" aria-label="zona de queda" /> : null}
              </span>
              <span className={cn("min-w-0 flex-1 truncate", j.eu ? "font-bold text-white" : "text-zinc-200")}>
                {j.apelido}
                {j.eu && <span className="ml-1.5 text-[11px] font-semibold text-lime-300">(você)</span>}
              </span>
              <span className={cn("shrink-0 tabular-nums", j.eu ? "font-bold text-lime-300" : "font-semibold text-zinc-300")}>{fmt(j.xp)} XP</span>
            </li>
          );
        })}
      </ol>
      <div className="flex items-center justify-between gap-3 px-1 text-[11px] text-zinc-400">
        <span className="min-w-0 truncate">Jogando como <b className="text-zinc-300">{liga.local.apelido}</b></span>
        <SairLiga liga={liga} />
      </div>
    </div>
  );
}

function SairLiga({ liga }: { liga: EstadoLiga }) {
  return (
    <button
      onClick={() => {
        if (confirm("Sair da liga? Seu apelido e seu XP serão apagados do servidor.")) void liga.sair();
      }}
      className="shrink-0 text-[11px] font-medium text-zinc-400 underline-offset-2 hover:text-zinc-300 hover:underline"
    >
      Sair da liga
    </button>
  );
}

// ---------- Toast "+N XP" ----------
/**
 * Mostra "+N XP" (ou "Nível N!") quando o total sobe. Ignora a primeira renderização e
 * a carga do armazenamento: só começa a comparar 1,5 s depois de `pronto`.
 */
export function ToastXP({ total, nivel, pronto }: { total: number; nivel: number; pronto: boolean }) {
  const base = useRef<{ total: number; nivel: number } | null>(null);
  const armado = useRef(false);
  const [toast, setToast] = useState<{ texto: string; nivel: boolean; k: number } | null>(null);

  useEffect(() => {
    if (!pronto) return;
    const t = setTimeout(() => {
      armado.current = true;
    }, 1500);
    return () => clearTimeout(t);
  }, [pronto]);

  useEffect(() => {
    const ant = base.current;
    base.current = { total, nivel };
    if (!ant || !armado.current || total <= ant.total) return;
    const subiuNivel = nivel > ant.nivel;
    setToast({ texto: subiuNivel ? `Nível ${nivel}!` : `+${fmt(total - ant.total)} XP`, nivel: subiuNivel, k: Date.now() });
  }, [total, nivel]);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 2500);
    return () => clearTimeout(t);
  }, [toast]);

  if (!toast) return null;
  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-[calc(5.5rem+env(safe-area-inset-bottom))] z-[70] flex justify-center md:bottom-8" role="status" aria-live="polite">
      <span
        key={toast.k}
        className="inline-flex animate-slide-up items-center gap-1.5 rounded-full bg-lime-400 px-4 py-2 font-display text-sm font-bold text-zinc-950 shadow-[0_10px_30px_-8px] shadow-lime-400/70"
      >
        {toast.nivel ? <Trophy className="h-4 w-4" /> : <Zap className="h-4 w-4 fill-current" />}
        {toast.texto}
      </span>
    </div>
  );
}
