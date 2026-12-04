"use client";

/**
 * Desafios entre amigos (estilo GymRats): criar, entrar por link/código, ranking e convite no WhatsApp.
 * O placar sai do XP de cada um (lib/desafios.ts) e sincroniza sozinho, no máximo 1 vez por minuto.
 * Desenvolvido por Leandro Muniz.
 */
import {
  CODIGO_DESAFIO,
  METRICAS,
  compartilharDesafio,
  criarDesafio,
  entrarDesafio,
  listarDesafios,
  sairDesafio,
  syncDesafios,
  unidade,
  valorDesafio,
  type EstadoDesafio,
  type EuDesafio,
  type MetricaDesafio
} from "@/lib/desafios";
import { normalizarApelido, novoIdLiga, validarApelido } from "@/lib/liga";
import { useStored } from "@/lib/store";
import { cn } from "@/lib/utils";
import type { LigaLocal, ResumoXP } from "@/lib/xp-tipos";
import { Crown, Loader2, LogOut, Plus, RefreshCw, Share2, Swords, Users } from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Modal } from "./ui";

export type EstadoDesafios = ReturnType<typeof useDesafios>;

const hojeBrt = () => new Date(Date.now() - 3 * 3600000).toISOString().slice(0, 10);

export function useDesafios(xp: ResumoXP, pronto: boolean) {
  const [eu, setEu, euPronto] = useStored<EuDesafio | null>("fitbio:desafios-eu", null);
  const [lista, setLista] = useStored<EstadoDesafio[]>("fitbio:desafios-cache", []);
  const [carregando, setCarregando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const ultimo = useRef(0);
  const ref = useRef({ eu, lista, xp });
  ref.current = { eu, lista, xp };

  /** placar atual de cada desafio em andamento */
  const valores = useCallback(() => {
    const hoje = hojeBrt();
    return ref.current.lista
      .filter((d) => !d.encerrado && d.inicio <= hoje && d.fim >= hoje)
      .map((d) => ({ codigo: d.codigo, valor: valorDesafio(d.metrica, d.inicio, d.fim, ref.current.xp) }));
  }, []);

  const sincronizar = useCallback(
    async (manual: boolean) => {
      const e = ref.current.eu;
      if (!e) return;
      ultimo.current = Date.now();
      if (manual) {
        setCarregando(true);
        setErro(null);
      }
      try {
        const v = valores();
        setLista(v.length ? await syncDesafios(e, v) : await listarDesafios(e));
      } catch (x) {
        if (manual) setErro((x as Error).message);
      } finally {
        if (manual) setCarregando(false);
      }
    },
    [setLista, valores]
  );

  // sincroniza ao abrir e quando o XP muda (debounce 5 s, mínimo 1 min entre envios automáticos)
  const assinatura = useMemo(() => JSON.stringify(lista.map((d) => [d.codigo, valorDesafio(d.metrica, d.inicio, d.fim, xp)])), [lista, xp]);
  useEffect(() => {
    if (!pronto || !euPronto || !eu || !lista.length) return;
    const espera = Math.max(5000, 60000 - (Date.now() - ultimo.current));
    const t = setTimeout(() => void sincronizar(false), ultimo.current ? espera : 3000);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pronto, euPronto, eu?.id, assinatura]);

  /** garante uma identidade: reaproveita a da liga (mesmo apelido) ou cria uma nova */
  const identidade = useCallback(
    (apelido: string): EuDesafio => {
      const atual = ref.current.eu;
      let liga: LigaLocal | null = null;
      try {
        liga = JSON.parse(localStorage.getItem("fitbio:liga") || "null");
      } catch {
        liga = null;
      }
      const novo = { id: atual?.id ?? liga?.id ?? novoIdLiga(), apelido: normalizarApelido(apelido) };
      setEu(novo);
      ref.current.eu = novo;
      return novo;
    },
    [setEu]
  );

  const acao = useCallback(async <T,>(f: () => Promise<T>): Promise<T | null> => {
    setCarregando(true);
    setErro(null);
    try {
      return await f();
    } catch (x) {
      setErro((x as Error).message);
      return null;
    } finally {
      setCarregando(false);
    }
  }, []);

  const criar = (apelido: string, nome: string, metrica: MetricaDesafio, dias: number) =>
    acao(async () => {
      const d = await criarDesafio(identidade(apelido), nome, metrica, dias);
      setLista((l) => [d, ...l.filter((x) => x.codigo !== d.codigo)]);
      return d;
    });

  const entrar = (apelido: string, codigo: string) =>
    acao(async () => {
      const e = identidade(apelido);
      const d = await entrarDesafio(e, codigo);
      setLista((l) => [d, ...l.filter((x) => x.codigo !== d.codigo)]);
      // já manda o placar atual (o desafio começa no dia da criação: quem entra depois conta desde então)
      const v = valorDesafio(d.metrica, d.inicio, d.fim, ref.current.xp);
      if (v > 0 && !d.encerrado) setLista(await syncDesafios(e, [{ codigo: d.codigo, valor: v }]));
      return d;
    });

  const sair = (codigo: string) =>
    acao(async () => {
      const e = ref.current.eu;
      if (!e) return null;
      setLista(await sairDesafio(e, codigo));
      return true;
    });

  return { eu, lista, carregando, erro, setErro, criar, entrar, sair, atualizar: () => sincronizar(true) };
}

// ---------------- UI ----------------

function Ranking({ d }: { d: EstadoDesafio }) {
  const membros = d.membros.length > 8 ? d.membros.filter((m, i) => i < 3 || m.eu || Math.abs(i - d.membros.findIndex((x) => x.eu)) <= 1) : d.membros;
  return (
    <ol className="space-y-1">
      {membros.map((m) => (
        <li key={m.posicao} className={cn("flex items-center gap-2 rounded-xl px-2.5 py-1.5 text-sm", m.eu ? "bg-lime-400/15 font-bold text-white" : "text-zinc-300")}>
          <span className="w-6 text-center tabular-nums text-zinc-400">{m.posicao === 1 && m.valor > 0 ? <Crown className="mx-auto h-4 w-4 text-amber-300" aria-label="1º lugar" /> : `${m.posicao}º`}</span>
          <span className="min-w-0 flex-1 truncate">{m.apelido}{m.eu ? " (você)" : ""}</span>
          <span className="tabular-nums">{unidade(d.metrica, m.valor)}</span>
        </li>
      ))}
    </ol>
  );
}

function CardDesafio({ d, onSair, carregando }: { d: EstadoDesafio; onSair: () => void; carregando: boolean }) {
  const hoje = hojeBrt();
  const faltam = Math.round((Date.parse(d.fim) - Date.parse(hoje)) / 86400000);
  const lider = d.membros[0];
  const eu = d.membros.find((m) => m.eu);
  return (
    <article className={cn("space-y-3 rounded-[22px] border p-3.5", d.encerrado ? "border-zinc-800 bg-zinc-900/40" : "border-zinc-800/80 bg-zinc-900/70")}>
      <div className="flex items-start gap-3">
        <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-lime-400/15 text-lime-400"><Swords className="h-5 w-5" /></span>
        <div className="min-w-0 flex-1">
          <h3 className="truncate font-display font-bold text-white">{d.nome}</h3>
          <p className="text-xs text-zinc-400">
            {METRICAS.find((m) => m.id === d.metrica)?.nome} · {d.membros.length} {d.membros.length === 1 ? "pessoa" : "pessoas"} ·{" "}
            {d.encerrado ? "encerrado" : faltam <= 0 ? "termina hoje" : `faltam ${faltam} ${faltam === 1 ? "dia" : "dias"}`}
          </p>
        </div>
        <span className="rounded-lg bg-zinc-800 px-2 py-1 font-mono text-xs font-bold tracking-widest text-zinc-200">{d.codigo}</span>
      </div>
      {d.encerrado && lider && (
        <p className="rounded-xl bg-amber-400/10 px-3 py-2 text-sm text-amber-200">
          {lider.eu ? "Você venceu! 🏆" : `${lider.apelido} venceu com ${unidade(d.metrica, lider.valor)}.`}
          {eu && !lider.eu ? ` Você ficou em ${eu.posicao}º.` : ""}
        </p>
      )}
      <Ranking d={d} />
      <div className="flex gap-2">
        {!d.encerrado && (
          <button onClick={() => void compartilharDesafio(d)} className="flex min-h-11 flex-1 items-center justify-center gap-2 rounded-full bg-[#25D366] text-sm font-bold text-zinc-950">
            <Share2 className="h-4 w-4" /> Chamar amigos
          </button>
        )}
        <button
          onClick={() => confirm(d.encerrado ? "Tirar este desafio da sua lista?" : "Sair do desafio? Seu placar some do ranking.") && onSair()}
          disabled={carregando}
          aria-label={`Sair do desafio ${d.nome}`}
          className="grid h-11 w-11 place-items-center rounded-full border border-zinc-700 text-zinc-400 hover:text-red-400"
        >
          <LogOut className="h-4 w-4" />
        </button>
      </div>
    </article>
  );
}

function CampoApelido({ valor, onChange }: { valor: string; onChange: (v: string) => void }) {
  const erro = valor ? validarApelido(valor) : null;
  return (
    <label className="block">
      <span className="mb-1 block text-xs font-semibold uppercase tracking-wider text-zinc-400">Seu apelido</span>
      <input value={valor} onChange={(e) => onChange(e.target.value)} maxLength={20} placeholder="Como seus amigos te chamam" className="h-11 w-full rounded-2xl border border-zinc-800 bg-zinc-950 px-4 text-sm text-zinc-100 outline-none placeholder:text-zinc-500 focus:ring-4 focus:ring-lime-400/30" />
      {erro && <span className="mt-1 block text-xs text-amber-300">{erro}</span>}
    </label>
  );
}

function apelidoInicial(eu: EuDesafio | null): string {
  if (eu?.apelido) return eu.apelido;
  try {
    return (JSON.parse(localStorage.getItem("fitbio:liga") || "null") as LigaLocal | null)?.apelido ?? "";
  } catch {
    return "";
  }
}

export function TelaDesafios({ open, onClose, desafios }: { open: boolean; onClose: () => void; desafios: EstadoDesafios }) {
  const [modo, setModo] = useState<"lista" | "criar" | "entrar">("lista");
  const [apelido, setApelido] = useState("");
  const [nome, setNome] = useState("");
  const [metrica, setMetrica] = useState<MetricaDesafio>("dias-ativos");
  const [dias, setDias] = useState(7);
  const [codigo, setCodigo] = useState("");
  const { lista, carregando, erro, setErro } = desafios;

  useEffect(() => {
    if (!open) return;
    setModo(lista.length ? "lista" : "criar");
    setApelido(apelidoInicial(desafios.eu));
    setErro(null);
    if (lista.length) void desafios.atualizar();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  const ativos = lista.filter((d) => !d.encerrado);
  const encerrados = lista.filter((d) => d.encerrado);
  const apelidoOk = !validarApelido(apelido);

  async function criar() {
    const d = await desafios.criar(apelido, nome.trim() || "Desafio da galera", metrica, dias);
    if (d) {
      setModo("lista");
      void compartilharDesafio(d);
    }
  }
  async function entrar() {
    const d = await desafios.entrar(apelido, codigo.trim().toUpperCase());
    if (d) setModo("lista");
  }

  const chip = (ativo: boolean) => cn("min-h-11 rounded-full border px-4 text-sm font-semibold transition", ativo ? "border-lime-400 bg-lime-400 text-zinc-950" : "border-zinc-800 bg-zinc-900 text-zinc-300");

  return (
    <Modal open={open} onClose={onClose} title="Desafios com amigos">
      <div className="space-y-5 p-4 pb-[calc(1rem+env(safe-area-inset-bottom))]">
        <div className="grid grid-cols-3 gap-1 rounded-full bg-zinc-900 p-1" role="tablist">
          {(
            [
              ["lista", `Meus (${ativos.length})`],
              ["criar", "Criar"],
              ["entrar", "Tenho código"]
            ] as const
          ).map(([id, rot]) => (
            <button key={id} role="tab" aria-selected={modo === id} onClick={() => setModo(id)} className={cn("min-h-10 rounded-full text-sm font-semibold", modo === id ? "bg-lime-400 text-zinc-950" : "text-zinc-300")}>
              {rot}
            </button>
          ))}
        </div>

        {erro && <p className="rounded-xl bg-red-500/10 px-3 py-2 text-sm text-red-300">{erro}</p>}

        {modo === "lista" && (
          <div className="space-y-3">
            {!lista.length && (
              <div className="rounded-[22px] border border-dashed border-zinc-800 p-6 text-center">
                <Users className="mx-auto h-8 w-8 text-lime-400" />
                <p className="mt-2 font-semibold text-white">Nenhum desafio ainda</p>
                <p className="text-sm text-zinc-400">Crie um e mande o link no grupo do WhatsApp.</p>
              </div>
            )}
            {ativos.map((d) => (
              <CardDesafio key={d.codigo} d={d} carregando={carregando} onSair={() => void desafios.sair(d.codigo)} />
            ))}
            {encerrados.length > 0 && <p className="pt-2 text-xs font-semibold uppercase tracking-wider text-zinc-400">Encerrados</p>}
            {encerrados.map((d) => (
              <CardDesafio key={d.codigo} d={d} carregando={carregando} onSair={() => void desafios.sair(d.codigo)} />
            ))}
            {lista.length > 0 && (
              <button onClick={() => void desafios.atualizar()} disabled={carregando} className="flex min-h-11 w-full items-center justify-center gap-2 text-sm text-zinc-400">
                {carregando ? <Loader2 className="h-4 w-4 animate-spin" /> : <RefreshCw className="h-4 w-4" />} Atualizar placar
              </button>
            )}
          </div>
        )}

        {modo === "criar" && (
          <div className="space-y-4">
            <CampoApelido valor={apelido} onChange={setApelido} />
            <label className="block">
              <span className="mb-1 block text-xs font-semibold uppercase tracking-wider text-zinc-400">Nome do desafio</span>
              <input value={nome} onChange={(e) => setNome(e.target.value)} maxLength={30} placeholder="Ex.: Projeto verão da firma" className="h-11 w-full rounded-2xl border border-zinc-800 bg-zinc-950 px-4 text-sm text-zinc-100 outline-none placeholder:text-zinc-500 focus:ring-4 focus:ring-lime-400/30" />
            </label>
            <div>
              <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-zinc-400">Quem ganha</p>
              <div className="space-y-2" role="radiogroup" aria-label="Tipo de desafio">
                {METRICAS.map((m) => (
                  <button key={m.id} role="radio" aria-checked={metrica === m.id} onClick={() => setMetrica(m.id)} className={cn("w-full rounded-2xl border p-3 text-left", metrica === m.id ? "border-lime-400 bg-lime-400/10" : "border-zinc-800 bg-zinc-900")}>
                    <span className="block text-sm font-bold text-white">{m.nome}</span>
                    <span className="block text-xs text-zinc-400">{m.desc}</span>
                  </button>
                ))}
              </div>
            </div>
            <div>
              <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-zinc-400">Duração</p>
              <div className="flex flex-wrap gap-2" role="radiogroup" aria-label="Duração">
                {[7, 14, 21, 30].map((n) => (
                  <button key={n} role="radio" aria-checked={dias === n} onClick={() => setDias(n)} className={chip(dias === n)}>
                    {n} dias
                  </button>
                ))}
              </div>
              <p className="mt-1.5 text-xs text-zinc-400">Começa hoje. Quem entrar depois conta a partir de hoje também.</p>
            </div>
            <button disabled={!apelidoOk || carregando} onClick={() => void criar()} className="flex min-h-12 w-full items-center justify-center gap-2 rounded-full bg-lime-400 font-bold text-zinc-950 disabled:opacity-40">
              {carregando ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />} Criar e chamar no WhatsApp
            </button>
          </div>
        )}

        {modo === "entrar" && (
          <div className="space-y-4">
            <CampoApelido valor={apelido} onChange={setApelido} />
            <label className="block">
              <span className="mb-1 block text-xs font-semibold uppercase tracking-wider text-zinc-400">Código do desafio</span>
              <input
                value={codigo}
                onChange={(e) => setCodigo(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 6))}
                placeholder="Ex.: K7Q2MZ"
                autoCapitalize="characters"
                className="h-12 w-full rounded-2xl border border-zinc-800 bg-zinc-950 px-4 text-center font-mono text-lg tracking-[0.3em] text-zinc-100 outline-none placeholder:text-zinc-600 focus:ring-4 focus:ring-lime-400/30"
              />
            </label>
            <button disabled={!apelidoOk || !CODIGO_DESAFIO.test(codigo) || carregando} onClick={() => void entrar()} className="flex min-h-12 w-full items-center justify-center gap-2 rounded-full bg-lime-400 font-bold text-zinc-950 disabled:opacity-40">
              {carregando ? <Loader2 className="h-4 w-4 animate-spin" /> : <Swords className="h-4 w-4" />} Entrar no desafio
            </button>
          </div>
        )}
        <p className="text-center text-[11px] text-zinc-500">Só seu apelido e o placar vão para o servidor. Desafios somem 30 dias depois de acabar.</p>
      </div>
    </Modal>
  );
}

/** convite aberto pelo link ?desafio=CODIGO */
export function ConviteDesafio({ codigo, onClose, desafios, onEntrou }: { codigo: string | null; onClose: () => void; desafios: EstadoDesafios; onEntrou: () => void }) {
  const [apelido, setApelido] = useState("");
  useEffect(() => {
    if (codigo) {
      setApelido(apelidoInicial(desafios.eu));
      desafios.setErro(null);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [codigo]);
  if (!codigo) return null;
  const ja = desafios.lista.some((d) => d.codigo === codigo);
  return (
    <Modal open={!!codigo} onClose={onClose} title="Convite para desafio">
      <div className="space-y-4 p-4 pb-[calc(1rem+env(safe-area-inset-bottom))]">
        <div className="flex items-center gap-3 rounded-2xl bg-lime-400/10 p-3">
          <Swords className="h-8 w-8 shrink-0 text-lime-400" />
          <p className="text-sm text-zinc-200">
            Você foi chamado para o desafio <b className="font-mono tracking-widest text-white">{codigo}</b>. Escolha seu apelido e entre: o placar sai dos seus treinos e registros no app.
          </p>
        </div>
        {ja ? (
          <p className="text-sm text-lime-300">Você já está nesse desafio.</p>
        ) : (
          <CampoApelido valor={apelido} onChange={setApelido} />
        )}
        {desafios.erro && <p className="rounded-xl bg-red-500/10 px-3 py-2 text-sm text-red-300">{desafios.erro}</p>}
        <button
          disabled={(!ja && !!validarApelido(apelido)) || desafios.carregando}
          onClick={async () => {
            if (ja || (await desafios.entrar(apelido, codigo))) onEntrou();
          }}
          className="flex min-h-12 w-full items-center justify-center gap-2 rounded-full bg-lime-400 font-bold text-zinc-950 disabled:opacity-40"
        >
          {desafios.carregando ? <Loader2 className="h-4 w-4 animate-spin" /> : <Swords className="h-4 w-4" />} {ja ? "Ver desafio" : "Entrar no desafio"}
        </button>
      </div>
    </Modal>
  );
}
