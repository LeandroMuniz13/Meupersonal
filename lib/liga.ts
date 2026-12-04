// Cliente da liga semanal (POST /liga no Worker do Personal). Contrato em lib/xp-tipos.ts.
import { WORKER_PADRAO } from "./ia";
import type { LigaLocal, RespostaLiga } from "./xp-tipos";

/** id aleatório do jogador (fica só no aparelho; funciona como segredo) */
export function novoIdLiga(): string {
  return crypto.randomUUID();
}

/** mesmas regras do servidor: trim, colapsa espaços, NFC, 2–20 caracteres, letras latinas (com acento), números, espaço, _ . - */
export function normalizarApelido(s: string): string {
  return String(s ?? "").replace(/\s+/g, " ").trim().normalize("NFC");
}

/** mensagem de erro em português, ou null se o apelido é válido */
export function validarApelido(s: string): string | null {
  const a = normalizarApelido(s);
  if (/<[^>]*>/.test(a) || /[^\p{Script=Latin}\p{N} _.\-]/u.test(a.normalize("NFD").replace(/\p{M}/gu, ""))) return "Use só letras, números, espaço, _ . ou -.";
  const n = [...a].length;
  if (n < 2) return "Apelido muito curto: use pelo menos 2 letras ou números.";
  if (n > 20) return "Apelido muito longo: use no máximo 20 caracteres.";
  return null;
}

async function postLiga(corpo: object): Promise<{ status: number; dados: any }> {
  let r: Response;
  try {
    r = await fetch(`${WORKER_PADRAO}/liga`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(corpo)
    });
  } catch {
    throw new Error("Sem conexão com a liga agora. Tente de novo em instantes.");
  }
  let dados: any = null;
  try {
    dados = await r.json();
  } catch {
    /* corpo vazio ou inválido */
  }
  return { status: r.status, dados };
}

const mensagem = (status: number, dados: any) => dados?.error?.message || `A liga não respondeu (erro ${status}).`;

/** envia o XP da semana e devolve a posição na divisão; em 409 (semana virou) refaz uma vez com a semana do servidor */
export async function syncLiga(local: LigaLocal, semana: string, xp: number): Promise<RespostaLiga> {
  const apelido = normalizarApelido(local.apelido);
  const xpInt = Math.max(0, Math.floor(Number(xp) || 0));
  let { status, dados } = await postLiga({ acao: "sync", id: local.id, apelido, semana, xp: xpInt });
  if (status === 409 && typeof dados?.semanaAtual === "string" && dados.semanaAtual !== semana) {
    // relógio do aparelho fora da semana do servidor: se o servidor já está na semana seguinte, o XP enviado era da semana velha → manda 0
    const novaSemana: string = dados.semanaAtual;
    ({ status, dados } = await postLiga({ acao: "sync", id: local.id, apelido, semana: novaSemana, xp: novaSemana > semana ? 0 : xpInt }));
  }
  if (status !== 200) throw new Error(mensagem(status, dados));
  return dados as RespostaLiga;
}

/** sai da liga: o servidor apaga o jogador e os pontos */
export async function sairLiga(local: LigaLocal): Promise<void> {
  const { status, dados } = await postLiga({ acao: "sair", id: local.id });
  if (status !== 200) throw new Error(mensagem(status, dados));
}
