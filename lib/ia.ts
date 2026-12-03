import type { Metas, PreferenciasDieta } from "./nutricao";
import { planoEmTexto } from "./plano";
import type { AvaliacaoSalva, Exercicio, Perfil, Rotina, Sessao } from "./types";

/**
 * Personal com IA usando a API do HashIA (formato OpenAI, só em stream).
 * Navegadores não conseguem chamar a API direto (CORS fechado), então o app fala com um
 * proxy mínimo (scripts/hashia-proxy.mjs no PC, ou worker/hashia-proxy.js na Cloudflare)
 * que só repassa o pedido. A chave hsk_ fica apenas no localStorage deste aparelho.
 */

export const HASHIA_URL = "https://api.ia.hashtagtreinamentos.com/v1";

export const MODELOS_IA: { id: string; nome: string }[] = [
  { id: "hashia-eficiente", nome: "HashIA Eficiente (mais econômico)" },
  { id: "anthropic/claude-haiku-5.5", nome: "Claude Haiku 5.5 (rápido)" },
  { id: "claude-sonnet-5-5", nome: "Claude Sonnet 5.5 (equilibrado)" },
  { id: "gpt-5.5", nome: "GPT 5.5" },
  { id: "hashia-premium", nome: "HashIA Premium" },
  { id: "anthropic/claude-opus-5.5", nome: "Claude Opus 5.5 (mais forte)" }
];

export interface ConfigIA {
  chave: string;
  /** endereço do proxy (ex.: https://hashia.seunome.workers.dev ou http://localhost:8787) */
  proxy: string;
  modelo: string;
}

export const configPadrao: ConfigIA = { chave: "", proxy: "http://localhost:8787", modelo: "hashia-eficiente" };

export interface MsgIA {
  role: "user" | "assistant";
  content: string;
}

export interface ContextoIA {
  perfil: Perfil | null;
  metas: Metas | null;
  avaliacao: AvaliacaoSalva | null;
  pref: PreferenciasDieta | null;
  historico: Sessao[];
  rotinas: Rotina[];
  exercicios: Exercicio[];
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

/** Chama o proxy → HashIA em stream e devolve os pedaços de texto à medida que chegam */
export async function conversar(
  cfg: ConfigIA,
  sistema: string,
  historico: MsgIA[],
  onTexto: (parcial: string) => void,
  sinal?: AbortSignal
): Promise<string> {
  if (!cfg.chave.trim().startsWith("hsk_")) throw new ErroIA("Cole sua chave do HashIA (começa com hsk_) em Configurar IA.");
  const base = cfg.proxy.trim().replace(/\/+$/, "");
  if (!base) throw new ErroIA("Informe o endereço do proxy em Configurar IA (veja o README).");

  let res: Response;
  try {
    res = await fetch(`${base}/v1/chat/completions`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${cfg.chave.trim()}` },
      body: JSON.stringify({
        model: cfg.modelo,
        stream: true,
        messages: [{ role: "system", content: sistema }, ...historico.slice(-16)]
      }),
      signal: sinal
    });
  } catch (e) {
    if ((e as Error).name === "AbortError") throw e;
    throw new ErroIA("Não consegui falar com o proxy. Confira se ele está rodando e se o endereço está certo (README → Personal com IA).");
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
  for (;;) {
    const { done, value } = await leitor.read();
    if (done) break;
    buf += dec.decode(value, { stream: true });
    const linhas = buf.split("\n");
    buf = linhas.pop() ?? "";
    for (const linha of linhas) {
      const t = linha.trim();
      if (!t.startsWith("data:")) continue;
      const dado = t.slice(5).trim();
      if (dado === "[DONE]") return texto;
      try {
        const j = JSON.parse(dado);
        if (j?.error?.message) throw new ErroIA(j.error.message);
        const parte = j?.choices?.[0]?.delta?.content;
        if (parte) {
          texto += parte;
          onTexto(texto);
        }
      } catch (e) {
        if (e instanceof ErroIA) throw e;
        // linha parcial ou keep-alive: ignora
      }
    }
  }
  return texto;
}
