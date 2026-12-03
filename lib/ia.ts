import type { Metas, PreferenciasDieta } from "./nutricao";
import { planoEmTexto } from "./plano";
import type { AjusteMetas, ResumoProgresso, Restricoes } from "./progresso";
import type { AvaliacaoSalva, Exercicio, Perfil, Rotina, Sessao } from "./types";

/**
 * Personal com IA (HashIA, formato OpenAI, só em stream) que orquestra o app por function calling.
 * O navegador não chama a HashIA direto (CORS fechado): fala com um Cloudflare Worker (worker/meu-personal-ia.js)
 * que guarda a chave hsk_ como segredo. O app só envia um código de acesso.
 */

/** Endereço padrão do Worker (mesma conta Cloudflare do Nômade Bilíngue); em localhost usa o proxy local. */
export const WORKER_PADRAO = "https://meu-personal-ia.leandromuniz.workers.dev";

export const MODELOS_IA: { id: string; nome: string }[] = [
  { id: "claude-sonnet-5-5", nome: "Claude Sonnet 5.5 (recomendado para o agente)" },
  { id: "anthropic/claude-haiku-5.5", nome: "Claude Haiku 5.5 (rápido)" },
  { id: "hashia-eficiente", nome: "HashIA Eficiente (mais econômico)" },
  { id: "gpt-5.5", nome: "GPT 5.5" },
  { id: "hashia-premium", nome: "HashIA Premium" },
  { id: "anthropic/claude-opus-5.5", nome: "Claude Opus 5.5 (mais forte)" }
];

export interface ConfigIA {
  /** código de acesso ao Worker (APP_CODE); a chave da HashIA fica só no servidor */
  codigo: string;
  /** vazio = automático (localhost → proxy local; senão o Worker padrão) */
  proxy: string;
  modelo: string;
}

export const configPadrao: ConfigIA = { codigo: "", proxy: "", modelo: "claude-sonnet-5-5" };

export function urlProxy(cfg: ConfigIA): string {
  const manual = cfg.proxy.trim().replace(/\/+$/, "");
  if (manual) return manual;
  const local = typeof window !== "undefined" && ["localhost", "127.0.0.1"].includes(window.location.hostname);
  return local ? "http://localhost:8787" : WORKER_PADRAO;
}

export interface ChamadaFerramenta {
  id: string;
  type: "function";
  function: { name: string; arguments: string };
}

export interface MsgIA {
  role: "user" | "assistant" | "tool";
  content: string;
  tool_calls?: ChamadaFerramenta[];
  tool_call_id?: string;
  /** frases mostradas ao usuário sobre o que a IA fez no app (não vai para a API) */
  acoes?: string[];
}

export interface ContextoIA {
  perfil: Perfil | null;
  metas: Metas | null;
  avaliacao: AvaliacaoSalva | null;
  pref: PreferenciasDieta | null;
  historico: Sessao[];
  rotinas: Rotina[];
  exercicios: Exercicio[];
  progresso?: ResumoProgresso;
  restricoes?: Restricoes;
  ajuste?: AjusteMetas | null;
}

const kg = (v: number) => v.toLocaleString("pt-BR", { maximumFractionDigits: 1 });

function resumoSessoes(historico: Sessao[], nomes: Map<string, string>) {
  const ult = [...historico].filter((s) => s.fim).sort((a, b) => b.inicio.localeCompare(a.inicio)).slice(0, 6);
  if (!ult.length) return "Nenhum treino registrado ainda.";
  return ult
    .map((s) => {
      const data = new Date(s.inicio).toLocaleDateString("pt-BR");
      const exs = s.exercicios
        .filter((e) => e.series.length)
        .map((e) => {
          const melhor = e.series.reduce((m, x) => (x.carga * x.reps > m.carga * m.reps ? x : m), e.series[0]);
          return `${nomes.get(e.exId) ?? e.exId} ${e.series.length}x (melhor: ${melhor.reps} reps${melhor.carga ? ` com ${melhor.carga} kg` : ""})`;
        });
      return `- ${data} · ${s.rotinaNome}: ${exs.join("; ") || "sem séries registradas"}`;
    })
    .join("\n");
}

/** Prompt de sistema: persona de personal trainer + dados reais do usuário */
export function montarSistema(c: ContextoIA): string {
  const nomes = new Map(c.exercicios.map((e) => [e.id, e.nome]));
  const l: string[] = [];
  l.push(
    "Você é o Personal do app Meu Personal: um personal trainer brasileiro, motivador e direto, especialista em emagrecimento, condicionamento, musculação e calistenia.",
    "Você ORQUESTRA o app inteiro por ferramentas: navegar entre abas, criar/editar/apagar rotinas, iniciar treinos, responder o questionário da dieta, marcar refeições, registrar água e peso, favoritar, abrir exercícios, avaliação e plano. Quando o pedido puder ser resolvido no app, FAÇA com as ferramentas em vez de só explicar, e depois conte em uma frase o que fez. Antes de apagar algo, peça confirmação. Use buscar_exercicios para obter nomes válidos antes de montar rotinas.",
    "REPLANEJAR: quando a pessoa registrar peso novo, pedir para replanejar, ou a leitura do progresso mostrar desvio (peso parado, subindo, perdendo rápido demais, poucos treinos, dieta mal seguida), chame ver_estado, explique o que viu em 1-2 frases e AJUSTE: ajustar_metas (kcal/proteína), salvar_rotina (mais/menos volume, treinos mais curtos, cardio), definir_dieta (menos refeições/mais simples). Mudanças pequenas e graduais (±100–250 kcal). Avise o que mudou e por quê. Nunca baixe de 1200 kcal (mulher) ou 1500 kcal (homem).",
    "RESTRIÇÕES: se a pessoa disser que não come/não pode/não gosta de algo ou não consegue/não quer fazer um exercício, chame definir_restricoes na hora e refaça o que for afetado. Nunca coloque alimento ou exercício restrito.",
    "Responda sempre em português do Brasil, em tom próximo e encorajador, com respostas curtas e práticas (use listas e séries x repetições quando montar treino).",
    "Use os dados reais da pessoa abaixo; se faltar informação importante, faça UMA pergunta objetiva antes de prescrever.",
    "Ajuste a carga ao nível e às lesões. Priorize técnica e segurança. Em dor aguda, tontura, dor no peito ou qualquer sinal de alerta, mande parar e procurar um médico.",
    "Sobre dieta: dê orientações gerais coerentes com as metas do app e lembre de validar com nutricionista quando houver condição de saúde. Não prescreva medicamentos nem suplementos fora do básico.",
    "Quando sugerir exercícios, prefira os que existem na biblioteca do app (lista abaixo), citando o nome exato em português.",
    ""
  );

  if (c.perfil) {
    const p = c.perfil;
    l.push(
      "## Perfil",
      `${p.sexo === "M" ? "Homem" : "Mulher"}, ${p.idade} anos, ${kg(p.peso)} kg, ${p.altura} cm, ~${p.gordura}% de gordura (meta ${p.metaGordura}%). Objetivo: ${p.objetivo}.`,
      `Nível ${p.nivel} (${p.pontos} pontos). Treina ${p.dias} dias/semana, local: ${p.local}. Testes: ${p.flexoes} flexões, ${p.barras} barras, ${p.agachamentos} agachamentos, prancha ${p.prancha}s.`,
      `Lesões/limitações: ${p.lesoes.length ? p.lesoes.join(", ") : "nenhuma informada"}.`,
      ""
    );
    if (p.medidas) {
      const m = Object.entries(p.medidas).filter(([, v]) => v).map(([k, v]) => `${k} ${v} cm`);
      if (m.length) l.push(`Medidas: ${m.join(", ")}.`, "");
    }
  } else {
    l.push("## Perfil", "A pessoa ainda não fez a avaliação inicial. Incentive-a a fazer a avaliação no app (aba Início) para personalizar tudo.", "");
  }

  if (c.metas) {
    l.push("## Metas nutricionais", `${c.metas.kcal} kcal/dia, proteína ${c.metas.proteina} g, carboidrato ${c.metas.carbo} g, gordura ${c.metas.gordura} g, água ${(c.metas.agua / 1000).toLocaleString("pt-BR")} L. ${c.metas.estrategia}`, "");
  }
  if (c.pref) {
    l.push("## Preferências da dieta", `Tipo: ${c.pref.tipo}. Evita: ${c.pref.evita.join(", ") || "nada"}. ${c.pref.refeicoes} refeições/dia. Whey: ${c.pref.whey ? "sim" : "não"}.`, "");
  }
  if (c.restricoes && (c.restricoes.alimentos.length || c.restricoes.exercicios.length || c.restricoes.observacoes)) {
    const ex = c.restricoes.exercicios.map((id) => nomes.get(id) ?? id);
    l.push("## Restrições da pessoa (RESPEITE SEMPRE)", `Não come: ${c.restricoes.alimentos.join(", ") || "nada informado"}. Não faz: ${ex.join(", ") || "nada informado"}.${c.restricoes.observacoes ? ` Observações: ${c.restricoes.observacoes}` : ""}`, "");
  }
  if (c.progresso) {
    const p = c.progresso;
    l.push(
      "## Progresso real (use para replanejar)",
      `Peso: ${p.pesoInicial ?? "?"} → ${p.pesoAtual ?? "?"} kg${p.ritmoSemanal !== null ? `, ritmo ${p.ritmoSemanal} kg/semana em ${p.semanasMedidas} semanas` : " (poucas pesagens)"}.`,
      `Treinos nas últimas 4 semanas: ${p.treinosPorSemana.join(", ")} (meta ${p.treinosPlanejados}/semana). Aderência à dieta: ${p.aderenciaDieta === null ? "sem registros" : `${p.aderenciaDieta}% em ${p.diasDieta} dias`}.`,
      `Leitura automática: ${p.leitura}`,
      c.ajuste ? `Ajuste de metas ativo: ${c.ajuste.kcal >= 0 ? "+" : ""}${c.ajuste.kcal} kcal, ${c.ajuste.proteina >= 0 ? "+" : ""}${c.ajuste.proteina} g proteína (${c.ajuste.motivo}, ${c.ajuste.data}).` : "Nenhum ajuste de metas ativo.",
      ""
    );
  }
  if (c.avaliacao) l.push("## Plano atual", planoEmTexto(c.avaliacao), "");

  const minhas = c.rotinas.filter((r) => !r.modelo);
  if (minhas.length) {
    l.push("## Rotinas da pessoa", ...minhas.map((r) => `- ${r.nome}: ${r.itens.map((i) => `${nomes.get(i.exId) ?? i.exId} ${i.series}x${i.reps}`).join(", ")}`), "");
  }
  l.push("## Últimos treinos registrados", resumoSessoes(c.historico, nomes), "");
  l.push("## Biblioteca de exercícios do app", c.exercicios.map((e) => e.nome).join(", "));
  return l.join("\n");
}

export class ErroIA extends Error {}

export type ExecutarFerramenta = (nome: string, args: Record<string, unknown>) => { ok: boolean; resultado: string; resumo?: string };

interface RespostaUnica {
  texto: string;
  chamadas: ChamadaFerramenta[];
}

/** Corta o histórico enviado à API sem deixar mensagens `tool` órfãs no começo */
function recortar(msgs: MsgIA[]): MsgIA[] {
  let r = msgs.slice(-40);
  const i = r.findIndex((m) => m.role === "user");
  r = i > 0 ? r.slice(i) : r;
  return r;
}

const paraApi = (m: MsgIA) =>
  m.role === "tool"
    ? { role: "tool", tool_call_id: m.tool_call_id, content: m.content }
    : m.tool_calls?.length
      ? { role: "assistant", content: m.content || null, tool_calls: m.tool_calls }
      : { role: m.role, content: m.content };

async function umaRodada(
  cfg: ConfigIA,
  sistema: string,
  historico: MsgIA[],
  ferramentas: unknown[],
  onTexto: (parcial: string) => void,
  sinal?: AbortSignal
): Promise<RespostaUnica> {
  const base = urlProxy(cfg);
  let res: Response;
  try {
    res = await fetch(`${base}/v1/chat/completions`, {
      method: "POST",
      headers: { "Content-Type": "application/json", ...(cfg.codigo.trim() ? { "x-app-code": cfg.codigo.trim() } : {}) },
      body: JSON.stringify({
        model: cfg.modelo,
        stream: true,
        tools: ferramentas,
        messages: [{ role: "system", content: sistema }, ...recortar(historico).map(paraApi)]
      }),
      signal: sinal
    });
  } catch (e) {
    if ((e as Error).name === "AbortError") throw e;
    throw new ErroIA("Não consegui falar com o servidor da IA. Confira o endereço em Configurar IA (README → Personal com IA).");
  }

  if (!res.ok) {
    let msg = `Erro ${res.status}.`;
    try {
      const j = await res.json();
      msg = j?.error?.message ?? msg;
    } catch {
      // corpo não era JSON
    }
    throw new ErroIA(msg);
  }
  if (!res.body) throw new ErroIA("A resposta veio vazia.");

  const leitor = res.body.getReader();
  const dec = new TextDecoder();
  let buf = "";
  let texto = "";
  const parciais = new Map<number, ChamadaFerramenta>();

  const tratar = (linha: string): boolean => {
    const t = linha.trim();
    if (!t.startsWith("data:")) return false;
    const dado = t.slice(5).trim();
    if (dado === "[DONE]") return true;
    let j;
    try {
      j = JSON.parse(dado);
    } catch {
      return false; // linha parcial ou keep-alive
    }
    if (j?.error?.message) throw new ErroIA(j.error.message);
    const d = j?.choices?.[0]?.delta;
    if (d?.content) {
      texto += d.content;
      onTexto(texto);
    }
    for (const tc of d?.tool_calls ?? []) {
      const idx = tc.index ?? 0;
      const atual = parciais.get(idx) ?? { id: "", type: "function" as const, function: { name: "", arguments: "" } };
      if (tc.id) atual.id = tc.id;
      if (tc.function?.name) atual.function.name += tc.function.name;
      if (tc.function?.arguments) atual.function.arguments += tc.function.arguments;
      parciais.set(idx, atual);
    }
    return false;
  };

  let fim = false;
  while (!fim) {
    const { done, value } = await leitor.read();
    if (done) break;
    buf += dec.decode(value, { stream: true });
    const linhas = buf.split("\n");
    buf = linhas.pop() ?? "";
    for (const l of linhas) if (tratar(l)) fim = true;
  }
  if (buf) tratar(buf);

  const chamadas = [...parciais.entries()].sort((a, b) => a[0] - b[0]).map(([, c], i) => ({ ...c, id: c.id || `call_${Date.now()}_${i}` }));
  return { texto, chamadas };
}

/**
 * Laço do agente: a IA responde, pede ferramentas, o app as executa e devolve o resultado,
 * até a IA terminar com texto (limite de passos para não gastar saldo à toa).
 */
export async function rodarAgente(
  cfg: ConfigIA,
  sistema: string,
  inicial: MsgIA[],
  ferramentas: unknown[],
  executar: ExecutarFerramenta,
  onMsgs: (msgs: MsgIA[]) => void,
  sinal?: AbortSignal,
  maxPassos = 8
): Promise<MsgIA[]> {
  let msgs = [...inicial];
  for (let passo = 0; passo < maxPassos; passo++) {
    const indice = msgs.length;
    msgs = [...msgs, { role: "assistant", content: "" }];
    onMsgs(msgs);
    const { texto, chamadas } = await umaRodada(
      cfg,
      sistema,
      msgs.slice(0, indice),
      ferramentas,
      (parcial) => {
        const copia = [...msgs];
        copia[indice] = { role: "assistant", content: parcial };
        onMsgs(copia);
      },
      sinal
    );
    if (!chamadas.length) {
      msgs = msgs.map((m, i) => (i === indice ? { role: "assistant" as const, content: texto || "(sem resposta)" } : m));
      onMsgs(msgs);
      return msgs;
    }
    const acoes: string[] = [];
    const resultados: MsgIA[] = [];
    for (const c of chamadas) {
      let args: Record<string, unknown> = {};
      try {
        args = c.function.arguments ? JSON.parse(c.function.arguments) : {};
      } catch {
        resultados.push({ role: "tool", tool_call_id: c.id, content: "Argumentos inválidos (JSON). Tente de novo." });
        continue;
      }
      const r = executar(c.function.name, args);
      if (r.ok && r.resumo) acoes.push(r.resumo);
      resultados.push({ role: "tool", tool_call_id: c.id, content: r.resultado });
    }
    msgs = [...msgs.map((m, i) => (i === indice ? { role: "assistant" as const, content: texto, tool_calls: chamadas, acoes } : m)), ...resultados];
    onMsgs(msgs);
  }
  msgs = [...msgs, { role: "assistant", content: "Cheguei ao limite de passos desta vez. Me diga se quer que eu continue." }];
  onMsgs(msgs);
  return msgs;
}
