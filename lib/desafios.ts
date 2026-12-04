// Desafios entre amigos (POST /liga com acao "desafio-*"). Código de 6 letras, compartilhado por link no WhatsApp.
// O placar de cada pessoa sai dos registros dela (XP por dia), calculado no aparelho; o servidor limita ao possível.
// Desenvolvido por Leandro Muniz.
import { WORKER_PADRAO } from "./ia";
import { BASE_PATH } from "./utils";
import type { ResumoXP } from "./xp-tipos";

export type MetricaDesafio = "treinos" | "dias-ativos" | "xp";

export interface EstadoDesafio {
  codigo: string;
  nome: string;
  metrica: MetricaDesafio;
  inicio: string; // AAAA-MM-DD (Brasília)
  fim: string;
  encerrado: boolean;
  comecou: boolean;
  criador: boolean;
  membros: { apelido: string; valor: number; posicao: number; eu: boolean }[];
}

export interface EuDesafio {
  id: string; // uuid secreto (mesmo formato da liga)
  apelido: string;
}

export const METRICAS: { id: MetricaDesafio; nome: string; desc: string; unidade: [string, string] }[] = [
  { id: "dias-ativos", nome: "Dias ativos", desc: "Ganha quem tiver mais dias com pelo menos 30 XP (um treino, 3 refeições do plano…)", unidade: ["dia", "dias"] },
  { id: "treinos", nome: "Treinos", desc: "Ganha quem fizer mais treinos no período", unidade: ["treino", "treinos"] },
  { id: "xp", nome: "XP", desc: "Ganha quem somar mais XP com treinos, dieta, água e pesagens", unidade: ["XP", "XP"] }
];

export const CODIGO_DESAFIO = /^[ABCDEFGHJKMNPQRSTUVWXYZ23456789]{6}$/;
const DIA_ATIVO_XP = 30;

export const unidade = (m: MetricaDesafio, n: number) => {
  const u = METRICAS.find((x) => x.id === m)?.unidade ?? ["", ""];
  return `${n.toLocaleString("pt-BR")} ${n === 1 ? u[0] : u[1]}`;
};

/** placar da pessoa num desafio, a partir do XP (sem o bônus de sequência, para ser justo com quem entrou depois) */
export function valorDesafio(metrica: MetricaDesafio, inicio: string, fim: string, xp: Pick<ResumoXP, "eventos">): number {
  const ev = xp.eventos.filter((e) => e.tipo !== "sequencia" && e.data >= inicio && e.data <= fim);
  if (metrica === "treinos") return ev.filter((e) => e.tipo === "treino").length;
  if (metrica === "xp") return ev.reduce((s, e) => s + e.xp, 0);
  const porDia = new Map<string, number>();
  for (const e of ev) porDia.set(e.data, (porDia.get(e.data) ?? 0) + e.xp);
  return [...porDia.values()].filter((v) => v >= DIA_ATIVO_XP).length;
}

export function linkDesafio(codigo: string): string {
  const origem = typeof window !== "undefined" ? window.location.origin : "https://leandromuniz13.github.io";
  return `${origem}${BASE_PATH}/?desafio=${codigo}`;
}

export function mensagemConvite(d: Pick<EstadoDesafio, "nome" | "codigo" | "metrica" | "fim">): string {
  const m = METRICAS.find((x) => x.id === d.metrica)?.nome ?? "";
  return `Bora pro desafio "${d.nome}" no Meu Personal? 💪 Quem tiver mais ${m.toLowerCase()} até ${d.fim.slice(8, 10)}/${d.fim.slice(5, 7)} ganha. Entra pelo link: ${linkDesafio(d.codigo)} (código ${d.codigo})`;
}

/** abre o compartilhamento do celular; sem ele, o WhatsApp direto */
export async function compartilharDesafio(d: Pick<EstadoDesafio, "nome" | "codigo" | "metrica" | "fim">): Promise<void> {
  const texto = mensagemConvite(d);
  const nav = typeof navigator !== "undefined" ? (navigator as Navigator & { share?: (x: { text: string }) => Promise<void> }) : null;
  if (nav?.share) {
    try {
      await nav.share({ text: texto });
      return;
    } catch (e) {
      if ((e as Error).name === "AbortError") return;
    }
  }
  window.open(`https://wa.me/?text=${encodeURIComponent(texto)}`, "_blank", "noopener,noreferrer");
}

async function post(corpo: object): Promise<any> {
  let r: Response;
  try {
    r = await fetch(`${WORKER_PADRAO}/liga`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(corpo) });
  } catch {
    throw new Error("Sem conexão agora. Tente de novo com internet.");
  }
  let dados: any = null;
  try {
    dados = await r.json();
  } catch {
    /* vazio */
  }
  if (!r.ok) throw new Error(dados?.error?.message || `O servidor não respondeu (erro ${r.status}).`);
  return dados;
}

export const criarDesafio = (eu: EuDesafio, nome: string, metrica: MetricaDesafio, dias: number) =>
  post({ acao: "desafio-criar", id: eu.id, apelido: eu.apelido, nome, metrica, dias }).then((d) => d.desafio as EstadoDesafio);
export const entrarDesafio = (eu: EuDesafio, codigo: string) => post({ acao: "desafio-entrar", id: eu.id, apelido: eu.apelido, codigo }).then((d) => d.desafio as EstadoDesafio);
export const syncDesafios = (eu: EuDesafio, valores: { codigo: string; valor: number }[]) =>
  post({ acao: "desafio-sync", id: eu.id, apelido: eu.apelido, valores }).then((d) => d.desafios as EstadoDesafio[]);
export const listarDesafios = (eu: EuDesafio) => post({ acao: "desafio-lista", id: eu.id }).then((d) => d.desafios as EstadoDesafio[]);
export const sairDesafio = (eu: EuDesafio, codigo: string) => post({ acao: "desafio-sair", id: eu.id, codigo }).then((d) => d.desafios as EstadoDesafio[]);
