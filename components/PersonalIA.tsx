"use client";

import { FERRAMENTAS, criarExecutor, type Acoes } from "@/lib/agente";
import { configPadrao, rodarAgente, ErroIA, montarSistema, MODELOS_IA, type ConfigIA, type ContextoIA, type MsgIA } from "@/lib/ia";
import { useStored } from "@/lib/store";
import { cn } from "@/lib/utils";
import { Bot, Loader2, Wand2, Send, Settings2, Square, Trash2 } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { Button } from "./ui";

const atalhos = [
  "Monte o treino de hoje para mim",
  "Revise meus últimos treinos e diga o que ajustar",
  "Replaneje meu plano com base no meu progresso",
  "Não como camarão e não consigo fazer burpee: ajuste tudo",
  "Abre a dieta e registra 2 copos de água",
  "Cria um treino de peito com 4 exercícios e já começa",
  "Tenho pouco tempo: faça um treino de 20 minutos",
  "Estou com dor/desconforto, o que faço?",
  "Como ajusto a dieta para perder gordura mais rápido?"
];

/** Chat com a IA que age como personal trainer, usando os dados do app como contexto */
export function PersonalIA({ contexto, acoes, pedido }: { contexto: ContextoIA; acoes: Acoes; pedido?: { texto: string; n: number } | null }) {
  const [cfg, setCfg, cfgPronta] = useStored<ConfigIA>("fitbio:ia", configPadrao);
  const [msgs, setMsgs] = useStored<MsgIA[]>("fitbio:ia-chat", []);
  const [config, setConfig] = useState(false);
  const [texto, setTexto] = useState("");
  const [gerando, setGerando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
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

  async function enviar(conteudo: string) {
    const t = conteudo.trim();
    if (!t || gerando) return;
    setErro(null);
    setTexto("");
    const historico: MsgIA[] = [...msgs, { role: "user", content: t }];
    setMsgs(historico);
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
        criarExecutor(() => acoesRef.current),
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
      void enviar(pedido.texto);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pedido, cfgPronta, gerando]);

  const campo = "h-11 w-full rounded-2xl border border-zinc-800 bg-zinc-950 px-3 text-sm text-zinc-200 outline-none focus:ring-4 focus:ring-lime-400/30";

  return (
    <div className="mx-auto flex max-w-2xl flex-col gap-4">
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <span className="grid h-11 w-11 place-items-center rounded-2xl bg-lime-400 text-zinc-950">
            <Bot className="h-6 w-6" />
          </span>
          <div>
            <h2 className="text-lg font-black text-white">Personal IA</h2>
            <p className="text-xs text-zinc-400">Conhece seu perfil, plano, dieta e treinos</p>
          </div>
        </div>
        <div className="flex gap-1">
          {msgs.length > 0 && (
            <Button variant="ghost" size="icon" aria-label="Limpar conversa" onClick={() => setMsgs([])}>
              <Trash2 className="h-4 w-4" />
            </Button>
          )}
          <Button variant={config ? "secondary" : "ghost"} size="icon" aria-label="Configurar IA" onClick={() => setConfig((v) => !v)}>
            <Settings2 className="h-4 w-4" />
          </Button>
        </div>
      </div>

      {config && (
        <div className="space-y-3 rounded-3xl border border-zinc-800 bg-zinc-900/60 p-4">
          <h3 className="font-bold text-zinc-100">Configurar IA (HashIA)</h3>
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
          <p className="text-xs leading-relaxed text-zinc-500">
            A chave da HashIA fica guardada no servidor (Cloudflare Worker), nunca neste app. Aqui só vai o código de acesso. No PC, rode <code className="text-zinc-400">npm run ia-proxy</code> (o endereço automático em localhost é http://localhost:8787). Cada pergunta gasta do saldo da HashIA e envia seu perfil, plano e treinos para a IA.
          </p>
          <Button size="sm" onClick={() => setConfig(false)}>
            Pronto
          </Button>
        </div>
      )}

      <div className="min-h-[40vh] space-y-3">
        {msgs.length === 0 && (
          <div className="space-y-3 rounded-3xl border border-dashed border-zinc-800 p-5">
            <p className="text-sm text-zinc-300">Oi! Sou seu personal. Pergunte qualquer coisa sobre treino, dieta ou evolução, ou comece por aqui:</p>
            <div className="flex flex-wrap gap-2">
              {atalhos.map((a) => (
                <button key={a} onClick={() => enviar(a)} className="rounded-2xl border border-zinc-800 bg-zinc-900 px-3 py-2 text-left text-xs font-bold text-zinc-300 transition hover:border-lime-400/60 hover:text-white">
                  {a}
                </button>
              ))}
            </div>
          </div>
        )}
        {msgs.map((m, i) =>
          m.role === "tool" ? null : (
          <div key={i} className={cn("flex", m.role === "user" ? "justify-end" : "justify-start")}>
            <div
              className={cn(
                "max-w-[88%] whitespace-pre-wrap rounded-3xl px-4 py-3 text-sm leading-relaxed",
                m.role === "user" ? "rounded-br-lg bg-lime-400 font-semibold text-zinc-950" : "rounded-bl-lg border border-zinc-800 bg-zinc-900 text-zinc-200"
              )}
            >
              {m.acoes && m.acoes.length > 0 && (
                <div className="mb-2 flex flex-wrap gap-1.5">
                  {m.acoes.map((a, k) => (
                    <span key={k} className="inline-flex items-center gap-1 rounded-full bg-lime-400/15 px-2 py-0.5 text-[11px] font-bold text-lime-300">
                      <Wand2 className="h-3 w-3" />
                      {a}
                    </span>
                  ))}
                </div>
              )}
              {m.content || (gerando && i === msgs.length - 1 ? <Loader2 className="h-4 w-4 animate-spin text-zinc-500" /> : null)}
            </div>
          </div>
          )
        )}
        {erro && <p className="rounded-2xl border border-red-500/40 bg-red-500/10 p-3 text-sm text-red-200">{erro}</p>}
        <div ref={fim} />
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          void enviar(texto);
        }}
        className="sticky bottom-20 flex gap-2 rounded-3xl border border-zinc-800 bg-[#0c0c0f]/95 p-2 backdrop-blur md:bottom-4"
      >
        <input value={texto} onChange={(e) => setTexto(e.target.value)} placeholder="Pergunte ao seu personal…" className="h-11 min-w-0 flex-1 bg-transparent px-3 text-sm text-zinc-100 outline-none" />
        {gerando ? (
          <Button type="button" size="icon" variant="secondary" aria-label="Parar" onClick={() => abortar.current?.abort()}>
            <Square className="h-4 w-4" />
          </Button>
        ) : (
          <Button type="submit" size="icon" aria-label="Enviar" disabled={!texto.trim()}>
            <Send className="h-4 w-4" />
          </Button>
        )}
      </form>
    </div>
  );
}
