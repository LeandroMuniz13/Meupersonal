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
import { Check, Clock, Flame, Home, Medal, Play, Trophy, X } from "lucide-react";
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

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <header className="space-y-1">
        <p className="text-[11px] font-bold uppercase tracking-[0.12em] text-lime-400">Desafios</p>
        <h1 className="font-display text-2xl font-black text-white">Um gás pra voltar com tudo</h1>
        <p className="text-sm text-zinc-400">Programas curtos, um treino por dia. Cada dia feito conta XP e sequência.</p>
      </header>

      {diasParado !== null && diasParado !== undefined && diasParado >= 4 && ativos.length === 0 && (
        <Card className="flex items-center gap-3 border-lime-400/30 bg-lime-400/10 p-4">
          <Flame className="h-6 w-6 shrink-0 text-lime-400" />
          <p className="flex-1 text-sm text-zinc-200">
            {diasParado >= 30 ? "Faz tempo que você não treina." : `${diasParado} dias sem treinar.`} Comece leve: o <b>Volta ao Jogo</b> tem 7 dias de 15 a 20 minutos.
          </p>
          <Button size="sm" onClick={() => abrir("volta-ao-jogo-7")}>Ver o Volta ao Jogo</Button>
        </Card>
      )}

      {aviso && !det && (
        <p role="alert" className="rounded-2xl border border-amber-500/40 bg-amber-500/10 p-3 text-sm text-amber-200">
          {aviso}
        </p>
      )}

      {/* Meus desafios */}
      {ativos.length > 0 && (
        <section className="space-y-3" aria-label="Meus desafios">
          <h2 className="font-black text-white">Meus desafios</h2>
          {ativos.map(({ d, p }) => (
            <Card key={d.id} className="space-y-3 p-4">
              <div className="flex items-start gap-3">
                <span className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-zinc-950 text-2xl" aria-hidden>{d.emoji}</span>
                <div className="min-w-0 flex-1">
                  <button onClick={() => abrir(d.id)} className="text-left font-black text-white hover:text-lime-300">{d.nome}</button>
                  <p className="text-xs text-zinc-400">
                    {p.feitos}/{d.dias} dias{p.sequencia > 1 ? ` · 🔥 ${p.sequencia} seguidos` : ""}
                    {p.atraso ? ` · ${p.atraso} ${p.atraso === 1 ? "dia" : "dias"} de atraso` : ""}
                  </p>
                </div>
                <span className="text-lg font-black tabular-nums text-lime-400">{p.pct}%</span>
              </div>
              <div className="h-2 overflow-hidden rounded-full bg-zinc-800" role="progressbar" aria-valuenow={p.pct} aria-valuemin={0} aria-valuemax={100} aria-label={`Progresso do ${d.nome}`}>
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
            </Card>
          ))}
        </section>
      )}

      {/* Catálogo */}
      <section className="space-y-3" aria-label="Escolha um desafio">
        <h2 className="font-black text-white">{ativos.length ? "Mais desafios" : "Escolha um desafio"}</h2>
        <div className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-1" role="group" aria-label="Filtrar por categoria">
          {CATEGORIAS.filter((c) => c.id === "todos" || DESAFIOS_PRONTOS.some((d) => d.categoria === c.id)).map((c) => (
            <button
              key={c.id}
              type="button"
              aria-pressed={cat === c.id}
              onClick={() => setCat(c.id)}
              className={cn("shrink-0 rounded-full border px-3 py-1.5 text-xs font-bold transition", cat === c.id ? "border-lime-400 bg-lime-400 text-zinc-950" : "border-zinc-800 bg-zinc-900 text-zinc-300 hover:border-zinc-700")}
            >
              {c.label}
            </button>
          ))}
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          {lista.map((d) => {
            const ativo = ativos.some((a) => a.d.id === d.id);
            const medalhas = concluidos.filter((c) => c.id === d.id).length;
            return (
              <button key={d.id} type="button" onClick={() => abrir(d.id)} className="group flex gap-3 rounded-[22px] border border-zinc-800/80 bg-zinc-900/70 p-4 text-left transition hover:border-zinc-700">
                <span className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-zinc-950 text-2xl" aria-hidden>{d.emoji}</span>
                <span className="min-w-0 flex-1 space-y-1">
                  <span className="flex flex-wrap items-center gap-1.5">
                    <span className="font-black text-white group-hover:text-lime-300">{d.nome}</span>
                    {ativo && <span className="rounded-full bg-lime-400/15 px-2 py-0.5 text-[10px] font-bold uppercase text-lime-300">Ativo</span>}
                    {medalhas > 0 && <span className="rounded-full bg-amber-400/15 px-2 py-0.5 text-[10px] font-bold uppercase text-amber-300">🏅 {medalhas > 1 ? `${medalhas}x` : "feito"}</span>}
                  </span>
                  <span className="block text-xs text-zinc-400">{d.resumo}</span>
                  <span className="flex flex-wrap gap-x-3 gap-y-1 text-[11px] font-semibold text-zinc-500">
                    <span>{d.dias} dias</span>
                    <span><Clock className="mr-0.5 inline h-3 w-3" />{d.minutosMin}–{d.minutosMax} min/dia</span>
                    <span>{d.nivel}</span>
                    <span><Home className="mr-0.5 inline h-3 w-3" />{LOCAL[d.local]}</span>
                  </span>
                </span>
              </button>
            );
          })}
        </div>
      </section>

      {concluidos.length > 0 && (
        <section className="space-y-2" aria-label="Medalhas">
          <h2 className="font-black text-white">Medalhas</h2>
          <div className="flex flex-wrap gap-2">
            {concluidos.map((c) => {
              const d = buscarDesafioPronto(c.id)!;
              return (
                <span key={c.id + c.inicio} className="inline-flex items-center gap-1.5 rounded-full border border-amber-400/30 bg-amber-400/10 px-3 py-1.5 text-xs font-bold text-amber-200">
                  <Medal className="h-3.5 w-3.5" /> {d.nome}{c.fim ? ` · ${c.fim.slice(8, 10)}/${c.fim.slice(5, 7)}` : ""}
                </span>
              );
            })}
          </div>
        </section>
      )}

      <Modal open={!!det} onClose={() => abrir(null)} title={det ? `${det.emoji} ${det.nome}` : ""} wide>
        {det && (
          <div className="space-y-4 p-4 sm:p-5">
            <p className="text-sm text-zinc-300">{det.promessa}</p>
            <div className="flex flex-wrap gap-2 text-xs font-semibold text-zinc-300">
              <span className="rounded-full bg-zinc-800 px-3 py-1">{det.dias} dias</span>
              <span className="rounded-full bg-zinc-800 px-3 py-1">{det.minutosMin}–{det.minutosMax} min por dia</span>
              <span className="rounded-full bg-zinc-800 px-3 py-1">{det.nivel}</span>
              <span className="rounded-full bg-zinc-800 px-3 py-1">{LOCAL[det.local]}</span>
            </div>
            {det.aviso && <p className="rounded-2xl border border-amber-500/30 bg-amber-500/10 p-3 text-xs text-amber-200">{det.aviso}</p>}
            {detAtivo ? null : (
              <div className="space-y-2 rounded-2xl bg-zinc-950 p-3">
                <p className="text-xs font-bold uppercase tracking-wide text-zinc-400">Dia 1: {det.diasLista[0]?.titulo}</p>
                <ul className="space-y-1 text-sm text-zinc-200">
                  {det.diasLista[0]?.itens.map((it, k) => (
                    <li key={k} className="flex justify-between gap-3">
                      <span className="min-w-0 truncate">{mapa.get(it.exId)?.nome ?? it.exId}</span>
                      <span className="shrink-0 tabular-nums text-zinc-400">{it.series}× {it.reps}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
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
        <span className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-zinc-950 text-xl" aria-hidden>{d.emoji}</span>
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
