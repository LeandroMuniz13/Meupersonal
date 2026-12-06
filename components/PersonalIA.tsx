"use client";

import { FERRAMENTAS, criarExecutor, type Acoes } from "@/lib/agente";
import { configPadrao, rodarAgente, ErroIA, montarSistema, MODELOS_IA, semImagem, type ConfigIA, type ContextoIA, type MsgIA } from "@/lib/ia";
import { useStored } from "@/lib/store";
import { cn } from "@/lib/utils";
import { fotoTreino } from "@/lib/fotosApp";
import { duracaoRotina } from "@/lib/musculos";
import { Bot, Camera, CalendarDays, Clock, Dumbbell, Loader2, Wand2, Send, Settings2, Square, Trash2, Undo2, X } from "lucide-react";
import { comprimirFoto } from "@/lib/fotos";
import { useEffect, useMemo, useRef, useState } from "react";
import { Foto, MetaChip, PlayIcon, RoundAction } from "./premium";

/** sugestões principais conforme a fase da pessoa; as demais ficam em "Mais sugestões" */
function sugestoes(temPerfil: boolean, temTreinos: boolean) {
  const principais = !temPerfil
    ? ["Sou iniciante: por onde eu começo?", "Monte um treino leve de 20 minutos em casa", "Quero fazer a avaliação", "Abre a dieta e registra 2 copos de água"]
    : !temTreinos
      ? ["Monte o treino de hoje para mim", "Me explique como fazer meu primeiro treino", "Abre a dieta e registra 2 copos de água", "Como perder gordura de forma segura?"]
      : ["Monte o treino de hoje para mim", "Revise meus últimos treinos e diga o que ajustar", "Replaneje meu plano com base no meu progresso", "Abre a dieta e registra 2 copos de água"];
  const todas = [
    "Monte o treino de hoje para mim",
    "Revise meus últimos treinos e diga o que ajustar",
    "Replaneje meu plano com base no meu progresso",
    "Não como camarão e não consigo fazer burpee: ajuste tudo",
    "Cria um treino de peito com 4 exercícios e já começa",
    "Tenho pouco tempo: faça um treino de 20 minutos",
    "Estou com dor/desconforto, o que faço?",
    "Como perder gordura de forma segura?"
  ];
  return { principais, extras: todas.filter((t) => !principais.includes(t)) };
}

/** ferramentas que mudam dados (as outras só leem ou navegam) — se alguma rodou, a resposta pode ser desfeita */
const MUTANTES = new Set([
  "salvar_rotina", "editar_rotina", "excluir_rotina", "iniciar_treino", "definir_dieta", "marcar_refeicao", "definir_refeicao_do_dia",
  "registrar_agua", "registrar_peso", "favoritar_exercicio", "definir_restricoes", "ajustar_metas", "atualizar_perfil", "definir_tema"
]);

export interface PontoRestauracao {
  salvar(): unknown;
  restaurar(foto: unknown): void;
}

/** Chat com a IA que age como personal trainer, usando os dados do app como contexto */
export function PersonalIA({ contexto, acoes, pedido, ponto }: { contexto: ContextoIA; acoes: Acoes; pedido?: { texto: string; n: number; imagem?: string } | null; ponto?: PontoRestauracao }) {
  const [cfg, setCfg, cfgPronta] = useStored<ConfigIA>("fitbio:ia", configPadrao);
  const [msgs, setMsgs] = useStored<MsgIA[]>("fitbio:ia-chat", []);
  // versões antigas guardavam a chave da HashIA aqui; hoje ela fica só no servidor: apaga o resto
  useEffect(() => {
    if (cfgPronta && "chave" in (cfg as object)) {
      const { chave: _velha, ...resto } = cfg as ConfigIA & { chave?: string };
      setCfg(resto);
    }
  }, [cfgPronta, cfg, setCfg]);
  const [config, setConfig] = useState(false);
  const [texto, setTexto] = useState("");
  // foto anexada no chat (data URL reduzida): vai só nesta mensagem e não fica salva no aparelho
  const [anexo, setAnexo] = useState<string | null>(null);
  const [reduzindo, setReduzindo] = useState(false);
  const arquivo = useRef<HTMLInputElement>(null);
  async function escolherAnexo(f: File | undefined) {
    if (!f) return;
    setReduzindo(true);
    try {
      setAnexo(await comprimirFoto(f, 768, 0.7));
    } catch {
      setErro("Não consegui abrir essa imagem. Tente outra foto (JPG ou PNG).");
    } finally {
      setReduzindo(false);
      if (arquivo.current) arquivo.current.value = "";
    }
  }
  const [gerando, setGerando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const [maisSugestoes, setMaisSugestoes] = useState(false);
  /** foto do app antes da última resposta que mudou algo (para o botão Desfazer) */
  const [desfazer, setDesfazer] = useState<unknown>(null);
  const abortar = useRef<AbortController | null>(null);
  const fim = useRef<HTMLDivElement>(null);
  // ações sempre da renderização mais recente (o laço do agente dura vários renders)
  const acoesRef = useRef(acoes);
  acoesRef.current = acoes;

  // conexão automática: o Worker não exige código, então a configuração só abre se a pessoa pedir
  useEffect(() => {
    fim.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [msgs, gerando]);

  const sistema = useMemo(() => montarSistema(contexto), [contexto]);

  async function enviar(conteudo: string, imagem?: string) {
    const t = conteudo.trim();
    if (!t || gerando) return;
    setErro(null);
    setTexto("");
    setDesfazer(null);
    const antes = ponto?.salvar();
    let mudou = false;
    const executar = criarExecutor(() => acoesRef.current);
    const historico: MsgIA[] = [...msgs, { role: "user", content: t, ...(imagem ? { imagem } : {}) }];
    setMsgs(semImagem(historico));
    setGerando(true);
    const ctrl = new AbortController();
    abortar.current = ctrl;
    let ultimas = historico;
    try {
      await rodarAgente(
        cfg,
        sistema,
        historico,
        FERRAMENTAS,
        async (nome, args) => {
          const r = await executar(nome, args);
          if (r.ok && MUTANTES.has(nome)) mudou = true;
          return r;
        },
        (l) => {
          ultimas = l;
          setMsgs(l);
        },
        ctrl.signal
      );
    } catch (e) {
      if ((e as Error).name === "AbortError") {
        setMsgs(ultimas.filter((m, i) => !(i === ultimas.length - 1 && m.role === "assistant" && !m.content && !m.tool_calls)));
      } else {
        // mantém no chat o que já foi feito no app antes do erro
        setMsgs(ultimas.filter((m, i) => !(i === ultimas.length - 1 && m.role === "assistant" && !m.content && !m.tool_calls)));
        setErro(e instanceof ErroIA ? e.message : "Algo deu errado. Tente de novo.");
        if (e instanceof ErroIA && /código|401|chave/i.test(e.message)) setConfig(true);
      }
    } finally {
      if (mudou && antes !== undefined) setDesfazer(antes);
      setGerando(false);
      abortar.current = null;
    }
  }

  // pedidos vindos de outros botões do app (ex.: "Replanejar com a IA")
  const ultimoPedido = useRef(0);
  useEffect(() => {
    // se a IA estiver ocupada, o pedido espera terminar (não se perde)
    if (pedido && pedido.n !== ultimoPedido.current && cfgPronta && !gerando) {
      ultimoPedido.current = pedido.n;
      void enviar(pedido.texto, pedido.imagem);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pedido, cfgPronta, gerando]);

  // cartão "Próximo treino": a rotina do usuário treinada há mais tempo (ou nunca) — só apresentação
  const mapaEx = useMemo(() => new Map(contexto.exercicios.map((e) => [e.id, e])), [contexto.exercicios]);
  const proximo = useMemo(() => {
    const minhas = contexto.rotinas.filter((r) => !r.modelo && r.itens.length > 0);
    if (!minhas.length) return null;
    const ultimo = (id: string) => contexto.historico.filter((h) => h.rotinaId === id).reduce((m, h) => (h.inicio > m ? h.inicio : m), "");
    return [...minhas].sort((x, y) => ultimo(x.id).localeCompare(ultimo(y.id)))[0];
  }, [contexto.rotinas, contexto.historico]);

  const campo = "h-11 w-full rounded-full border border-zinc-800 bg-zinc-950 px-4 text-sm text-zinc-200 outline-none focus:ring-4 focus:ring-lime-400/30";

  const Avatar = ({ pequeno }: { pequeno?: boolean }) => (
    <span className={cn("grid shrink-0 place-items-center rounded-full bg-lime-400 text-zinc-950 shadow-[0_0_20px_-6px] shadow-lime-400/70", pequeno ? "h-8 w-8" : "h-12 w-12")} aria-hidden>
      <Bot className={pequeno ? "h-4 w-4" : "h-6 w-6"} />
    </span>
  );

  return (
    <div className="mx-auto flex max-w-2xl flex-col gap-5">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h1 className="font-display text-3xl font-bold text-white sm:text-4xl">Seu Personal</h1>
          <p className="mt-1 text-sm text-zinc-400">Conhece seu perfil, plano, dieta e treinos — e age no app por você.</p>
        </div>
        <div className="flex shrink-0 gap-1.5">
          {msgs.length > 0 && (
            <button className="grid h-10 w-10 place-items-center rounded-full bg-white/10 text-zinc-200 transition hover:bg-white/20" aria-label="Limpar conversa" onClick={() => setMsgs([])}>
              <Trash2 className="h-4 w-4" />
            </button>
          )}
          <button className={cn("grid h-10 w-10 place-items-center rounded-full transition", config ? "bg-lime-400 text-zinc-950" : "bg-white/10 text-zinc-200 hover:bg-white/20")} aria-label="Configurar IA" onClick={() => setConfig((v) => !v)}>
            <Settings2 className="h-4 w-4" />
          </button>
        </div>
      </div>

      {config && (
        <div className="space-y-3 rounded-[22px] border border-zinc-800/80 bg-zinc-900/70 p-4">
          <h3 className="font-display font-bold text-white">Configurar IA (HashIA)</h3>
          <label className="block space-y-1 text-xs font-semibold text-zinc-400">
            Código de acesso (opcional)
            <input type="password" autoComplete="off" value={cfg.codigo} onChange={(e) => setCfg({ ...cfg, codigo: e.target.value })} placeholder="não precisa — conexão automática" className={campo} />
          </label>
          <label className="block space-y-1 text-xs font-semibold text-zinc-400">
            Endereço do servidor (opcional)
            <input value={cfg.proxy} onChange={(e) => setCfg({ ...cfg, proxy: e.target.value })} placeholder="automático" className={campo} />
          </label>
          <label className="block space-y-1 text-xs font-semibold text-zinc-400">
            Modelo
            <select value={cfg.modelo} onChange={(e) => setCfg({ ...cfg, modelo: e.target.value })} className={campo}>
              {MODELOS_IA.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.nome}
                </option>
              ))}
            </select>
          </label>
          <p className="text-xs leading-relaxed text-zinc-400">
            A chave da HashIA fica guardada no servidor (Cloudflare Worker), nunca neste app. Aqui só vai o código de acesso. No PC, rode <code className="text-zinc-400">npm run ia-proxy</code> (o endereço automático em localhost é http://localhost:8787). Cada pergunta gasta do saldo da HashIA e envia seu perfil, plano e treinos para a IA.
          </p>
          <button className="h-10 rounded-full bg-lime-400 px-5 text-sm font-semibold text-zinc-950 hover:bg-lime-300" onClick={() => setConfig(false)}>
            Pronto
          </button>
        </div>
      )}

      <div className="min-h-[40vh] space-y-4">
        {msgs.length === 0 && (
          <div className="space-y-4">
            <div className="flex items-end gap-2.5">
              <Avatar pequeno />
              <div className="max-w-[85%] rounded-[22px] rounded-bl-md bg-zinc-800/80 px-3.5 py-2.5 text-[13px] leading-normal text-zinc-100">
                Oi! Sou seu personal. Pergunte qualquer coisa sobre treino, dieta ou evolução, ou comece por uma das sugestões abaixo.
              </div>
            </div>

            {proximo && (
              <div className="ml-[42px] overflow-hidden rounded-[22px] border border-zinc-800/80 bg-zinc-900/70">
                <div className="flex items-stretch">
                  <div className="flex min-w-0 flex-1 flex-col justify-center gap-1.5 p-4">
                    <p className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-lime-400"><CalendarDays className="h-3.5 w-3.5" /> Próximo treino</p>
                    <p className="line-clamp-2 font-display text-base font-bold leading-snug text-white">{proximo.nome}</p>
                    <div className="flex flex-wrap gap-x-3 gap-y-1">
                      <MetaChip icon={<Clock />}>{duracaoRotina(proximo)} min</MetaChip>
                      <MetaChip icon={<Dumbbell />}>{proximo.itens.length} exercícios</MetaChip>
                    </div>
                  </div>
                  <div className="relative w-[38%] shrink-0">
                    <Foto src={fotoTreino(proximo, mapaEx, 400)} alt="" className="absolute inset-0" />
                    <div className="absolute inset-0 bg-gradient-to-r from-zinc-900/90 to-transparent" />
                    <RoundAction tom="lime" aria-label={`Começar ${proximo.nome}`} onClick={() => acoes.iniciarRotina(proximo.id)} className="absolute bottom-3 right-3">
                      <PlayIcon className="ml-0.5 h-4 w-4" />
                    </RoundAction>
                  </div>
                </div>
              </div>
            )}

            <div className="space-y-2 pl-[42px]">
              <p className="pb-1 text-[11px] leading-relaxed text-zinc-400">
                Para responder, suas mensagens e um resumo do seu perfil (incluindo peso, lesões e restrições), metas, dieta e treinos passam pelo servidor do app e vão para a IA (HashIA e o provedor do modelo, fora do Brasil). Nada fica salvo no servidor. É uma orientação educativa: não substitui nutricionista, educador físico ou médico. Os números são estimativas, e tudo que o Personal mudar pode ser desfeito.
              </p>
              <p className="text-xs font-semibold text-zinc-400">Sugestões</p>
              <div className="flex flex-wrap gap-2">
                {(() => {
                  const { principais, extras } = sugestoes(!!contexto.perfil, contexto.historico.some((h) => h.fim));
                  return (
                    <>
                      {[...principais, ...(maisSugestoes ? extras : [])].map((a) => (
                        <button key={a} onClick={() => enviar(a)} className="rounded-full border border-zinc-800 bg-zinc-900/70 px-3.5 py-2 text-left text-xs font-medium text-zinc-300 transition hover:border-lime-400/60 hover:text-white">
                          {a}
                        </button>
                      ))}
                      {!maisSugestoes && (
                        <button onClick={() => setMaisSugestoes(true)} className="rounded-full px-3.5 py-2 text-xs font-semibold text-lime-400 hover:text-lime-300">
                          Mais sugestões ({extras.length})
                        </button>
                      )}
                    </>
                  );
                })()}
              </div>
            </div>
          </div>
        )}
        {msgs.map((m, i) =>
          m.role === "tool" ? null : m.role === "user" ? (
            <div key={i} className="flex justify-end">
              <div className="max-w-[88%] whitespace-pre-wrap rounded-[22px] rounded-br-md bg-lime-400 px-3.5 py-2.5 text-[13px] font-medium leading-normal text-zinc-950">
                {m.foto && <span className="mb-1 flex items-center gap-1.5 text-xs font-bold text-zinc-950/70"><Camera className="h-3.5 w-3.5" /> Foto enviada</span>}
                {m.content}
              </div>
            </div>
          ) : (
            <div key={i} className="flex items-end gap-2.5">
              <Avatar pequeno />
              <div className="min-w-0 max-w-[85%] space-y-2">
                {m.acoes && m.acoes.length > 0 && (
                  <div className="flex flex-wrap gap-1.5">
                    {m.acoes.map((a, k) => (
                      <span key={k} className="inline-flex items-center gap-1 rounded-full border border-zinc-800 bg-zinc-900/70 px-2.5 py-1 text-[11px] font-medium text-zinc-400">
                        <Wand2 className="h-3 w-3 text-lime-400" />
                        {a}
                      </span>
                    ))}
                  </div>
                )}
                {(m.content || (gerando && i === msgs.length - 1)) && (
                  <div className="whitespace-pre-wrap rounded-[22px] rounded-bl-md bg-zinc-800/80 px-3.5 py-2.5 text-[13px] leading-normal text-zinc-100">
                    {m.content || <Loader2 className="h-4 w-4 animate-spin text-zinc-400" />}
                  </div>
                )}
              </div>
            </div>
          )
        )}
        {desfazer !== null && !gerando && (
          <div className="pl-[42px]">
            <button
              onClick={() => {
                ponto?.restaurar(desfazer);
                setDesfazer(null);
                setMsgs((l) => [...l, { role: "assistant", content: "Pronto, desfiz as alterações da minha última resposta. O app voltou a ficar como estava antes." }]);
              }}
              className="inline-flex items-center gap-1.5 rounded-full border border-zinc-700 bg-zinc-900/70 px-3.5 py-2 text-xs font-semibold text-zinc-200 transition hover:border-lime-400/60 hover:text-white"
            >
              <Undo2 className="h-3.5 w-3.5 text-lime-400" /> Desfazer o que o Personal mudou
            </button>
          </div>
        )}
        {erro && <p className="rounded-[22px] border border-red-500/40 bg-red-500/10 p-3 text-sm text-red-200">{erro}</p>}
        <div ref={fim} className="scroll-mb-[calc(11rem+env(safe-area-inset-bottom))]" />
      </div>

      {/* campo em pílula fixo acima da nav, com degradê por trás */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (gerando) return;
          const foto = anexo;
          setAnexo(null);
          void enviar(texto.trim() || (foto ? "Analise esta foto." : ""), foto ?? undefined);
        }}
        className="sticky bottom-[calc(5.5rem+env(safe-area-inset-bottom))] z-10 flex before:pointer-events-none before:absolute before:-bottom-4 before:-left-4 before:-right-4 before:-top-6 before:-z-10 before:bg-gradient-to-t before:from-zinc-950 before:via-zinc-950/95 before:to-transparent before:content-[''] md:before:hidden items-center gap-2 rounded-full border border-zinc-800 bg-zinc-900/95 p-1.5 pl-2 shadow-xl shadow-black/40 backdrop-blur md:bottom-4 md:mr-0"
      >
        <input ref={arquivo} type="file" accept="image/*" className="hidden" aria-hidden tabIndex={-1} onChange={(e) => void escolherAnexo(e.target.files?.[0])} />
        {anexo ? (
          <span className="relative ml-1 h-9 w-9 shrink-0">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={anexo} alt="Foto anexada" className="h-9 w-9 rounded-full object-cover ring-2 ring-lime-400" />
            <button type="button" aria-label="Tirar a foto anexada" onClick={() => setAnexo(null)} className="absolute -right-1.5 -top-1.5 grid h-5 w-5 place-items-center rounded-full bg-zinc-800 text-zinc-100 ring-1 ring-zinc-600">
              <X className="h-3 w-3" />
            </button>
          </span>
        ) : (
          <button type="button" aria-label="Anexar foto" title="Anexar foto (refeição, rótulo, exame de bioimpedância…)" disabled={gerando || reduzindo} onClick={() => arquivo.current?.click()} className="grid h-10 w-10 shrink-0 place-items-center rounded-full text-zinc-300 transition hover:bg-zinc-800 hover:text-lime-300 disabled:opacity-40">
            {reduzindo ? <Loader2 className="h-5 w-5 animate-spin" /> : <Camera className="h-5 w-5" />}
          </button>
        )}
        <input value={texto} onChange={(e) => setTexto(e.target.value)} placeholder={anexo ? "Algo sobre a foto?" : "Fale com o personal…"} aria-label="Mensagem para o seu personal" className="h-10 min-w-0 flex-1 bg-transparent px-3 text-sm text-zinc-100 outline-none placeholder:text-zinc-500" />
        {gerando ? (
          <RoundAction type="button" aria-label="Parar" onClick={() => abortar.current?.abort()}>
            <Square className="h-4 w-4 fill-current" />
          </RoundAction>
        ) : (
          <RoundAction type="submit" tom="lime" aria-label="Enviar" disabled={!texto.trim() && !anexo} className="disabled:opacity-40 disabled:shadow-none">
            <Send className="h-4 w-4" />
          </RoundAction>
        )}
      </form>
    </div>
  );
}
