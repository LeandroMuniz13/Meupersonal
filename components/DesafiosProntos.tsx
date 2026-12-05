"use client";

/**
 * Aba Desafios: programas prontos de N dias (Seca Barriga 20 dias, Prancha 30 dias…).
 * Cada dia vira um treino normal (conta XP); o progresso sai do histórico.
 * Desenvolvido por Leandro Muniz.
 */
import { DESAFIOS_PRONTOS, buscarDesafioPronto, rotinaDoDia, type CategoriaDesafio, type DesafioPronto } from "@/lib/desafios-prontos";
import { dataLocal, entrarNoDesafio, progressoDesafio, type InscricaoDesafio } from "@/lib/desafios-progresso";
import type { Exercicio, Rotina, Sessao } from "@/lib/types";
import { cn } from "@/lib/utils";
import { CREDITO_FOTOS, fotoApp } from "@/lib/fotosApp";
import { Check, Clock, Dumbbell, Flame, Gauge, Home, Medal, Play, Trophy, X } from "lucide-react";
import { useMemo, useState } from "react";
import { Button, Card, Modal } from "./ui";

const CATEGORIAS: { id: CategoriaDesafio | "todos"; label: string }[] = [
  { id: "todos", label: "Todos" },
  { id: "recomeco", label: "Recomeço" },
  { id: "abdomen", label: "Abdômen" },
  { id: "core", label: "Core" },
  { id: "pernas", label: "Pernas" },
  { id: "bracos", label: "Braços" },
  { id: "forca", label: "Força" },
  { id: "cardio", label: "Cardio" }
];

/** cor de destaque de cada desafio (mesma das capas) */
export const ACENTO: Record<string, string> = {
  "seca-barriga-20": "#f59e0b",
  "braco-de-aco-21": "#38bdf8",
  "gluteo-perna-28": "#fb7185",
  "prancha-30": "#fb923c",
  "flexao-do-zero-30": "#a78bfa",
  "cardio-casa-14": "#facc15",
  "volta-ao-jogo-7": "#34d399",
  "agachamento-100-21": "#22d3ee"
};
/** foto de capa do desafio (Unsplash), com tamanho pedido ao CDN */
export const capaDe = (id: string, largura = 900) => fotoApp(`desafio_${id.replace(/-/g, "_")}`, largura) ?? "";

/** imagem de capa; se não carregar, fica um degradê na cor do desafio */
function Capa({ src, acento, className, posicao }: { src: string; acento?: string; className?: string; posicao?: string }) {
  const [erro, setErro] = useState(false);
  const fundo = { background: `radial-gradient(120% 90% at 85% 20%, ${acento ?? "#a3e635"}55, transparent 60%), linear-gradient(135deg, #18181b, #09090b)` };
  return (
    <span className={cn("block overflow-hidden bg-zinc-900", className)} style={fundo} aria-hidden>
      {!erro && src && (
        <span className="relative block h-full w-full">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={src} alt="" loading="lazy" decoding="async" onError={() => setErro(true)} className={cn("h-full w-full object-cover [filter:saturate(.55)_contrast(1.08)_brightness(.85)]", posicao)} />
          {/* leva a foto para a paleta do app: verde-lima + a cor do desafio */}
          <span className="absolute inset-0 mix-blend-color" style={{ background: `linear-gradient(135deg, #a3e63566, ${acento ?? "#a3e635"}66)` }} />
        </span>
      )}
    </span>
  );
}

/** miniatura do exercício (ilustração da biblioteca) */
function Miniatura({ src, ilustrado, pequena }: { src?: string; ilustrado?: boolean; pequena?: boolean }) {
  const [erro, setErro] = useState(false);
  return (
    <span className={cn("grid shrink-0", pequena ? "h-10 w-10" : "h-12 w-12", " place-items-center overflow-hidden rounded-xl", ilustrado ? "bg-zinc-900" : "bg-zinc-800")} aria-hidden>
      {src && !erro ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={src} alt="" loading="lazy" onError={() => setErro(true)} className="h-full w-full object-contain" />
      ) : (
        <Dumbbell className="h-5 w-5 text-zinc-500" />
      )}
    </span>
  );
}

/** anel de progresso */
function Anel({ pct, cor }: { pct: number; cor?: string }) {
  const r = 22;
  const c = 2 * Math.PI * r;
  return (
    <span className="relative grid h-14 w-14 shrink-0 place-items-center" aria-hidden>
      <svg viewBox="0 0 56 56" className="absolute inset-0 -rotate-90">
        <circle cx="28" cy="28" r={r} fill="rgba(9,9,11,.6)" stroke="rgba(255,255,255,.12)" strokeWidth="5" />
        <circle cx="28" cy="28" r={r} fill="none" stroke={cor ?? "#a3e635"} strokeWidth="5" strokeLinecap="round" strokeDasharray={c} strokeDashoffset={c * (1 - pct / 100)} />
      </svg>
      <span className="relative text-xs font-black tabular-nums text-white">{pct}%</span>
    </span>
  );
}

const LOCAL: Record<DesafioPronto["local"], string> = { casa: "Em casa", academia: "Academia", qualquer: "Casa ou academia" };

interface Props {
  inscricoes: InscricaoDesafio[];
  setInscricoes: (f: (l: InscricaoDesafio[]) => InscricaoDesafio[]) => void;
  historico: Sessao[];
  mapa: Map<string, Exercicio>;
  onIniciar: (r: Rotina) => void;
  /** dias sem treinar (para o convite de quem parou) */
  diasParado?: number | null;
}

export function DesafiosProntos({ inscricoes, setInscricoes, historico, mapa, onIniciar, diasParado }: Props) {
  const [cat, setCat] = useState<CategoriaDesafio | "todos">("todos");
  const [aberto, setAberto] = useState<string | null>(null);
  const [aviso, setAviso] = useState("");
  const hoje = dataLocal(new Date());

  const ativos = useMemo(
    () =>
      inscricoes
        .filter((i) => i.status === "ativo")
        .map((i) => ({ i, d: buscarDesafioPronto(i.id)! }))
        .filter((x) => x.d)
        .map((x) => ({ ...x, p: progressoDesafio(x.d, x.i, historico, hoje) })),
    [inscricoes, historico, hoje]
  );
  const concluidos = inscricoes.filter((i) => i.status === "concluido");
  const lista = DESAFIOS_PRONTOS.filter((d) => cat === "todos" || d.categoria === cat);
  const det = aberto ? buscarDesafioPronto(aberto) : null;
  const detAtivo = det ? ativos.find((a) => a.d.id === det.id) : null;

  function entrar(id: string): boolean {
    const r = entrarNoDesafio(inscricoes, id, hoje);
    if (!r.ok) {
      setAviso(r.motivo);
      return false;
    }
    setInscricoes(() => r.lista);
    setAviso("");
    return true;
  }
  function abrir(id: string | null) {
    setAviso("");
    setAberto(id);
  }
  function concluir(id: string) {
    setInscricoes((l) => l.map((i) => (i.id === id && i.status === "ativo" ? { ...i, status: "concluido", fim: hoje } : i)));
  }
  function desistir(id: string) {
    const d = buscarDesafioPronto(id);
    if (!confirm(`Desistir do ${d?.nome}? O progresso fica no histórico, mas o desafio sai dos ativos.`)) return;
    setInscricoes((l) => l.map((i) => (i.id === id && i.status === "ativo" ? { ...i, status: "abandonado", fim: hoje } : i)));
    abrir(null);
  }
  function fazerDia(d: DesafioPronto, dia: number) {
    setAberto(null);
    onIniciar(rotinaDoDia(d, dia));
  }

  const destaque = diasParado !== null && diasParado !== undefined && diasParado >= 4 && ativos.length === 0;

  return (
    <div className="mx-auto max-w-4xl space-y-7">
      {/* Topo com imagem */}
      <header className="relative overflow-hidden rounded-[28px] border border-zinc-800/80 bg-zinc-900">
        <Capa src={fotoApp("desafio_hero", 1200) ?? ""} acento="#a3e635" className="absolute inset-0 h-full w-full" posicao="object-[60%_45%]" />
        <div className="absolute inset-0 bg-gradient-to-t from-[#09090b] via-[#09090b]/70 to-[#09090b]/10" aria-hidden />
        <div className="relative flex min-h-[220px] flex-col justify-end gap-2 p-5 sm:min-h-[260px] sm:p-7">
          <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-lime-400">Desafios</p>
          <h1 className="max-w-md font-display text-[26px] font-black leading-tight text-white sm:text-3xl">Um gás pra voltar com tudo</h1>
          <p className="max-w-md text-sm text-zinc-300">Programas curtos, um treino por dia. Cada dia feito conta XP e sequência.</p>
          <div className="mt-1 flex flex-wrap gap-2 text-[11px] font-bold text-zinc-200">
            <span className="rounded-full bg-white/10 px-3 py-1 backdrop-blur">{DESAFIOS_PRONTOS.length} desafios</span>
            <span className="rounded-full bg-white/10 px-3 py-1 backdrop-blur">7 a 30 dias</span>
            <span className="rounded-full bg-white/10 px-3 py-1 backdrop-blur">Casa ou academia</span>
          </div>
        </div>
      </header>

      {destaque && (
        <button type="button" onClick={() => abrir("volta-ao-jogo-7")} className="group relative flex w-full items-center gap-4 overflow-hidden rounded-[24px] border border-lime-400/30 bg-lime-400/10 p-3 text-left">
          <Capa src={capaDe("volta-ao-jogo-7")} acento={ACENTO["volta-ao-jogo-7"]} className="h-20 w-28 shrink-0 rounded-2xl" />
          <span className="min-w-0 flex-1">
            <span className="block text-[11px] font-bold uppercase tracking-[0.12em] text-lime-300">
              {diasParado! >= 30 ? "Faz tempo que você não treina" : `${diasParado} dias sem treinar`}
            </span>
            <span className="block font-black text-white">Comece pelo Volta ao Jogo</span>
            <span className="block text-xs text-zinc-300">7 dias leves, de 15 a 20 minutos.</span>
          </span>
          <span className="sr-only">Ver o Volta ao Jogo</span>
          <Play className="mr-2 h-5 w-5 shrink-0 text-lime-300 transition group-hover:translate-x-0.5" aria-hidden />
        </button>
      )}

      {aviso && !det && (
        <p role="alert" className="rounded-2xl border border-amber-500/40 bg-amber-500/10 p-3 text-sm text-amber-200">
          {aviso}
        </p>
      )}

      {/* Meus desafios */}
      {ativos.length > 0 && (
        <section className="space-y-3" aria-label="Meus desafios">
          <h2 className="font-display text-lg font-black text-white">Meus desafios</h2>
          {ativos.map(({ d, p }) => (
            <article key={d.id} className="overflow-hidden rounded-[24px] border border-zinc-800/80 bg-zinc-900/80">
              <button type="button" onClick={() => abrir(d.id)} className="relative block h-32 w-full text-left sm:h-36" aria-label={`Ver o ${d.nome}`}>
                <Capa src={capaDe(d.id)} acento={ACENTO[d.id]} className="absolute inset-0 h-full w-full" posicao="object-[50%_40%]" />
                <span className="absolute inset-0 bg-gradient-to-r from-[#09090b]/95 via-[#09090b]/60 to-transparent" aria-hidden />
                <span className="relative flex h-full items-center gap-4 p-4">
                  <Anel pct={p.pct} cor={ACENTO[d.id]} />
                  <span className="min-w-0">
                    <span className="block font-display text-lg font-black leading-tight text-white">{d.nome}</span>
                    <span className="mt-0.5 block text-xs text-zinc-300">
                      {p.feitos}/{d.dias} dias{p.sequencia > 1 ? ` · 🔥 ${p.sequencia} seguidos` : ""}
                      {p.atraso ? ` · ${p.atraso} ${p.atraso === 1 ? "dia" : "dias"} de atraso` : ""}
                    </span>
                  </span>
                </span>
              </button>
              <div className="space-y-3 p-4 pt-3">
                <div className="h-1.5 overflow-hidden rounded-full bg-zinc-800" role="progressbar" aria-valuenow={p.pct} aria-valuemin={0} aria-valuemax={100} aria-label={`Progresso do ${d.nome}`}>
                  <div className="h-full rounded-full bg-lime-400 transition-all" style={{ width: `${p.pct}%` }} />
                </div>
                {p.proximo ? (
                  p.fezHoje ? (
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="flex-1 text-sm text-emerald-300"><Check className="mr-1 inline h-4 w-4" />Dia de hoje feito. Volte amanhã para o dia {p.proximo}.</p>
                      {p.adiantado < 1 && <Button size="sm" variant="ghost" onClick={() => fazerDia(d, p.proximo!)}>Adiantar dia {p.proximo}</Button>}
                    </div>
                  ) : (
                    <Button className="w-full" onClick={() => fazerDia(d, p.proximo!)}>
                      <Play className="h-4 w-4" /> Fazer o dia {p.proximo}: {d.diasLista[p.proximo - 1]?.titulo}
                    </Button>
                  )
                ) : (
                  <Button className="w-full" variant="success" onClick={() => concluir(d.id)}>
                    <Trophy className="h-4 w-4" /> Pegar minha medalha
                  </Button>
                )}
              </div>
            </article>
          ))}
        </section>
      )}

      {/* Catálogo */}
      <section className="space-y-3" aria-label="Escolha um desafio">
        <h2 className="font-display text-lg font-black text-white">{ativos.length ? "Mais desafios" : "Escolha um desafio"}</h2>
        <div className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-1" role="group" aria-label="Filtrar por categoria">
          {CATEGORIAS.filter((c) => c.id === "todos" || DESAFIOS_PRONTOS.some((d) => d.categoria === c.id)).map((c) => (
            <button
              key={c.id}
              type="button"
              aria-pressed={cat === c.id}
              onClick={() => setCat(c.id)}
              className={cn("shrink-0 rounded-full border px-3.5 py-1.5 text-xs font-bold transition", cat === c.id ? "border-lime-400 bg-lime-400 text-zinc-950" : "border-zinc-800 bg-zinc-900 text-zinc-300 hover:border-zinc-700")}
            >
              {c.label}
            </button>
          ))}
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          {lista.map((d) => {
            const ativo = ativos.some((a) => a.d.id === d.id);
            const medalhas = concluidos.filter((c) => c.id === d.id).length;
            return (
              <button key={d.id} type="button" onClick={() => abrir(d.id)} className="group overflow-hidden rounded-[24px] border border-zinc-800/80 bg-zinc-900/80 text-left transition hover:-translate-y-0.5 hover:border-zinc-700">
                <span className="relative block aspect-[16/9] w-full overflow-hidden">
                  <Capa src={capaDe(d.id)} acento={ACENTO[d.id]} className="absolute inset-0 h-full w-full transition duration-500 group-hover:scale-[1.03]" />
                  <span className="absolute inset-0 bg-gradient-to-t from-[#09090b] via-[#09090b]/30 to-transparent" aria-hidden />
                  <span className="absolute left-3 top-3 flex gap-1.5">
                    <span className="rounded-full bg-black/50 px-2.5 py-1 text-[11px] font-bold text-white backdrop-blur">{d.dias} dias</span>
                    {ativo && <span className="rounded-full bg-lime-400 px-2.5 py-1 text-[11px] font-black uppercase text-zinc-950">Ativo</span>}
                    {medalhas > 0 && <span className="rounded-full bg-amber-400 px-2.5 py-1 text-[11px] font-black text-zinc-950">🏅 {medalhas > 1 ? `${medalhas}x` : "Feito"}</span>}
                  </span>
                  <span className="absolute bottom-3 left-4 right-4 flex items-end gap-2">
                    <span className="text-2xl drop-shadow" aria-hidden>{d.emoji}</span>
                    <span className="font-display text-lg font-black leading-tight text-white drop-shadow group-hover:text-lime-300">{d.nome}</span>
                  </span>
                </span>
                <span className="block space-y-2 p-4 pt-3">
                  <span className="block text-sm text-zinc-400">{d.resumo}</span>
                  <span className="flex items-center gap-1.5" aria-hidden>
                    {[...new Set(d.diasLista.flatMap((x) => x.itens.map((i) => i.exId)))].slice(0, 4).map((exId) => {
                      const ex = mapa.get(exId);
                      return ex?.imagens?.[0] ? <Miniatura key={exId} src={ex.imagens[0]} ilustrado={ex.ilustrado} pequena /> : null;
                    })}
                  </span>
                  <span className="flex flex-wrap gap-1.5 text-[11px] font-semibold text-zinc-300">
                    <span className="inline-flex items-center gap-1 rounded-full bg-zinc-800/80 px-2.5 py-1"><Clock className="h-3 w-3" />{d.minutosMin}–{d.minutosMax} min/dia</span>
                    <span className="inline-flex items-center gap-1 rounded-full bg-zinc-800/80 px-2.5 py-1"><Gauge className="h-3 w-3" />{d.nivel}</span>
                    <span className="inline-flex items-center gap-1 rounded-full bg-zinc-800/80 px-2.5 py-1"><Home className="h-3 w-3" />{LOCAL[d.local]}</span>
                  </span>
                </span>
              </button>
            );
          })}
        </div>
      </section>

      {concluidos.length > 0 && (
        <section className="space-y-3" aria-label="Medalhas">
          <h2 className="font-display text-lg font-black text-white">Medalhas</h2>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {concluidos.map((c) => {
              const d = buscarDesafioPronto(c.id)!;
              return (
                <div key={c.id + c.inicio} className="flex flex-col items-center gap-2 rounded-[20px] border border-amber-400/25 bg-amber-400/5 p-3 text-center">
                  <span className="relative">
                    <Capa src={capaDe(d.id)} acento={ACENTO[d.id]} className="h-16 w-16 rounded-full ring-2 ring-amber-400/70" />
                    <Medal className="absolute -bottom-1 -right-1 h-6 w-6 rounded-full bg-amber-400 p-1 text-zinc-950" aria-hidden />
                  </span>
                  <span className="text-xs font-bold text-amber-100">{d.nome}</span>
                  {c.fim && <span className="text-[11px] text-zinc-400">{c.fim.slice(8, 10)}/{c.fim.slice(5, 7)}</span>}
                </div>
              );
            })}
          </div>
        </section>
      )}

      <p className="text-center text-[11px] text-zinc-500">{CREDITO_FOTOS}</p>

      <Modal open={!!det} onClose={() => abrir(null)} title={det ? `${det.emoji} ${det.nome}` : ""}>
        {det && (
          <div className="space-y-4 p-4 sm:p-5">
            <div className="relative aspect-[16/7] overflow-hidden rounded-[20px]">
              <Capa src={capaDe(det.id)} acento={ACENTO[det.id]} className="absolute inset-0 h-full w-full" />
              <span className="absolute inset-0 bg-gradient-to-t from-[#0c0c0f] via-transparent to-transparent" aria-hidden />
            </div>
            <p className="text-sm text-zinc-300">{det.promessa}</p>
            <div className="flex flex-wrap gap-2 text-xs font-semibold text-zinc-300">
              <span className="rounded-full bg-zinc-800 px-3 py-1">{det.dias} dias</span>
              <span className="rounded-full bg-zinc-800 px-3 py-1">{det.minutosMin}–{det.minutosMax} min por dia</span>
              <span className="rounded-full bg-zinc-800 px-3 py-1">{det.nivel}</span>
              <span className="rounded-full bg-zinc-800 px-3 py-1">{LOCAL[det.local]}</span>
            </div>
            {det.aviso && <p className="rounded-2xl border border-amber-500/30 bg-amber-500/10 p-3 text-xs text-amber-200">{det.aviso}</p>}
            {(() => {
              const n = detAtivo ? detAtivo.p.proximo : 1;
              const dia = n ? det.diasLista[n - 1] : null;
              if (!dia) return null;
              return (
              <div className="space-y-2 rounded-2xl bg-zinc-950 p-3">
                <p className="text-xs font-bold uppercase tracking-wide text-zinc-400">Dia {n}: {dia.titulo}</p>
                <ul className="space-y-2 text-sm text-zinc-200">
                  {dia.itens.map((it, k) => {
                    const ex = mapa.get(it.exId);
                    return (
                      <li key={k} className="flex items-center gap-3">
                        <Miniatura src={ex?.imagens?.[0]} ilustrado={ex?.ilustrado} />
                        <span className="min-w-0 flex-1 truncate">{ex?.nome ?? it.exId}</span>
                        <span className="shrink-0 tabular-nums text-zinc-400">{it.series}× {it.reps}</span>
                      </li>
                    );
                  })}
                </ul>
              </div>
              );
            })()}
            <div>
              <p className="mb-2 text-xs font-bold uppercase tracking-wide text-zinc-400">Os {det.dias} dias</p>
              <ol className="grid grid-cols-1 gap-1.5 sm:grid-cols-2" aria-label="Dias do desafio">
                {det.diasLista.map((dd) => {
                  const feito = detAtivo?.p.diasFeitos.includes(dd.dia);
                  const proximo = detAtivo?.p.proximo === dd.dia;
                  return (
                    <li
                      key={dd.dia}
                      className={cn(
                        "flex items-center gap-2 rounded-xl border px-3 py-2 text-xs",
                        feito ? "border-emerald-700/50 bg-emerald-900/20 text-emerald-200" : proximo ? "border-lime-400/50 bg-lime-400/10 text-white" : "border-zinc-800 text-zinc-300"
                      )}
                    >
                      <span className="w-12 shrink-0 font-black tabular-nums">Dia {dd.dia}</span>
                      <span className="min-w-0 flex-1 truncate">{dd.titulo}{dd.leve ? " · leve" : ""}</span>
                      {feito ? (
                        <>
                          <Check className="h-4 w-4 shrink-0" aria-hidden />
                          <span className="sr-only">feito</span>
                        </>
                      ) : proximo ? (
                        <>
                          <Play className="h-3.5 w-3.5 shrink-0" aria-hidden />
                          <span className="sr-only">próximo</span>
                        </>
                      ) : null}
                    </li>
                  );
                })}
              </ol>
            </div>
            {aviso && (
              <p role="alert" className="rounded-2xl border border-amber-500/40 bg-amber-500/10 p-3 text-sm text-amber-200">
                {aviso}
              </p>
            )}
            {detAtivo ? (
              <div className="flex flex-wrap gap-2">
                {detAtivo.p.proximo ? (
                  <Button className="flex-1" onClick={() => fazerDia(det, detAtivo.p.proximo!)}>
                    <Play className="h-4 w-4" /> Fazer o dia {detAtivo.p.proximo}
                  </Button>
                ) : (
                  <Button
                    className="flex-1"
                    variant="success"
                    onClick={() => {
                      concluir(det.id);
                      abrir(null);
                    }}
                  >
                    <Trophy className="h-4 w-4" /> Pegar minha medalha
                  </Button>
                )}
                {detAtivo.p.proximo ? (
                  <Button variant="danger" onClick={() => desistir(det.id)}>
                    <X className="h-4 w-4" /> Desistir
                  </Button>
                ) : null}
              </div>
            ) : (
              <Button
                size="lg"
                className="w-full"
                onClick={() => {
                  if (entrar(det.id)) setAberto(null);
                }}
              >
                <Flame className="h-4 w-4" /> Entrar no desafio
              </Button>
            )}
          </div>
        )}
      </Modal>
    </div>
  );
}

/** Card da tela Início: o dia de hoje do desafio ativo, ou um convite para quem está parado */
export function CardDesafioInicio({ inscricoes, historico, diasParado, irParaDesafios, onIniciar }: { inscricoes: InscricaoDesafio[]; historico: Sessao[]; diasParado: number | null; irParaDesafios: () => void; onIniciar: (r: Rotina) => void }) {
  const hoje = dataLocal(new Date());
  const ativosHoje = inscricoes
    .filter((i) => i.status === "ativo")
    .map((i) => {
      const d = buscarDesafioPronto(i.id);
      return d ? { d, p: progressoDesafio(d, i, historico, hoje) } : null;
    })
    .filter(Boolean);
  const terminado = ativosHoje.find((x) => x && !x.p.proximo);
  if (terminado) {
    return (
      <button type="button" onClick={irParaDesafios} className="flex w-full items-center gap-3 rounded-[22px] border border-amber-400/30 bg-amber-400/10 p-4 text-left">
        <Trophy className="h-6 w-6 shrink-0 text-amber-300" />
        <span className="min-w-0 flex-1">
          <span className="block text-sm font-black text-white">Você terminou o {terminado.d.nome}!</span>
          <span className="block text-xs text-zinc-300">Pegue sua medalha na aba Desafios.</span>
        </span>
      </button>
    );
  }
  const ativo = ativosHoje.find((x) => x && x.p.proximo && !x.p.fezHoje);
  if (ativo) {
    const { d, p } = ativo;
    return (
      <Card className="flex items-center gap-3 p-4">
        <Capa src={capaDe(d.id)} acento={ACENTO[d.id]} className="h-14 w-20 shrink-0 rounded-2xl" />
        <div className="min-w-0 flex-1">
          <p className="text-[11px] font-bold uppercase tracking-[0.12em] text-lime-400">Desafio de hoje</p>
          <p className="truncate text-sm font-black text-white">{d.nome} · Dia {p.proximo}</p>
          <p className="text-xs text-zinc-400">{p.feitos}/{d.dias} feitos{p.atraso ? ` · ${p.atraso} de atraso` : ""}</p>
        </div>
        <Button size="sm" onClick={() => onIniciar(rotinaDoDia(d, p.proximo!))}><Play className="h-3.5 w-3.5" /> Bora</Button>
      </Card>
    );
  }
  if (diasParado === null || diasParado < 4 || inscricoes.some((i) => i.status === "ativo")) return null;
  return (
    <button onClick={irParaDesafios} className="flex w-full items-center gap-3 rounded-[22px] border border-lime-400/30 bg-lime-400/10 p-4 text-left">
      <Flame className="h-6 w-6 shrink-0 text-lime-400" />
      <span className="min-w-0 flex-1">
        <span className="block text-sm font-black text-white">{diasParado >= 30 ? "Bora voltar?" : `${diasParado} dias sem treinar`}</span>
        <span className="block text-xs text-zinc-300">Entre num desafio curto (7 a 30 dias) e ganhe gás de novo.</span>
      </span>
      <span className="text-xs font-bold text-lime-300">Ver desafios</span>
    </button>
  );
}
