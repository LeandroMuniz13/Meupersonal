// Progresso dos desafios prontos (aba Desafios). O progresso sai dos treinos finalizados
// cujo rotinaId é `desafio:<id>:<dia>`; a inscrição só guarda quando a pessoa entrou.
// Desenvolvido por Leandro Muniz.
import { buscarDesafioPronto, type DesafioPronto } from "./desafios-prontos";
import type { Sessao } from "./types";

export interface InscricaoDesafio {
  id: string;
  inicio: string; // AAAA-MM-DD (fuso local)
  status: "ativo" | "concluido" | "abandonado";
  fim?: string; // AAAA-MM-DD em que concluiu/desistiu
  /** instante ISO da inscrição: separa treinos de uma inscrição antiga feitos no mesmo dia */
  desde?: string;
}

export const MAX_DESAFIOS_ATIVOS = 3;

export interface ProgressoDesafio {
  feitos: number;
  diasFeitos: number[]; // números dos dias concluídos
  datas: string[]; // datas (AAAA-MM-DD) com dia do desafio feito
  proximo: number | null; // próximo dia a fazer (null = terminou)
  fezHoje: boolean;
  atraso: number; // dias de atraso em relação a 1 dia por dia
  adiantado: number; // dias à frente de 1 por dia (contando hoje)
  sequencia: number; // dias seguidos fazendo o desafio (até hoje ou ontem)
  pct: number;
  concluido: boolean;
}

export const dataLocal = (d: Date | string) => new Date(d).toLocaleDateString("sv-SE");

function diasEntre(a: string, b: string): number {
  return Math.round((Date.parse(b + "T12:00:00") - Date.parse(a + "T12:00:00")) / 86400000);
}

/** dia do desafio de um treino (ou null se o treino não é desse desafio) */
export function diaDoTreino(s: Pick<Sessao, "rotinaId">, id: string): number | null {
  const m = /^desafio:([a-z0-9-]+):(\d+)$/.exec(s.rotinaId ?? "");
  return m && m[1] === id ? Number(m[2]) : null;
}

export function progressoDesafio(d: DesafioPronto, insc: InscricaoDesafio, historico: Sessao[], hoje = dataLocal(new Date())): ProgressoDesafio {
  const feitosSet = new Set<number>();
  const datas = new Set<string>();
  for (const s of historico) {
    const n = diaDoTreino(s, d.id);
    // só conta treino com ao menos uma série feita
    if (!n || n > d.dias || !s.exercicios?.some((e) => e.series?.some((x) => x.feita))) continue;
    const data = dataLocal(s.fim ?? s.inicio);
    if (data < insc.inicio) continue;
    if (insc.desde && (s.fim ?? s.inicio) < insc.desde) continue;
    feitosSet.add(n);
    datas.add(data);
  }
  const diasFeitos = [...feitosSet].sort((a, b) => a - b);
  let proximo: number | null = null;
  for (let i = 1; i <= d.dias; i++) if (!feitosSet.has(i)) { proximo = i; break; }
  const fezHoje = datas.has(hoje);
  const decorridos = Math.max(0, diasEntre(insc.inicio, hoje)); // dias completos antes de hoje
  // esperado até agora: os dias já passados (+ hoje, se já treinou hoje), limitado ao total do desafio
  const atraso = proximo === null ? 0 : Math.max(0, Math.min(d.dias, decorridos + (fezHoje ? 1 : 0)) - diasFeitos.length);
  // sequência: dias consecutivos com treino do desafio, contando de hoje (ou de ontem, se hoje ainda não fez)
  let sequencia = 0;
  let cursor = fezHoje ? hoje : dataLocal(new Date(Date.parse(hoje + "T12:00:00") - 86400000));
  while (datas.has(cursor)) {
    sequencia++;
    cursor = dataLocal(new Date(Date.parse(cursor + "T12:00:00") - 86400000));
  }
  return {
    feitos: diasFeitos.length,
    diasFeitos,
    datas: [...datas].sort(),
    proximo,
    fezHoje,
    atraso,
    adiantado: Math.max(0, diasFeitos.length - Math.min(d.dias, decorridos + 1)),
    sequencia,
    pct: Math.round((diasFeitos.length / d.dias) * 100),
    concluido: proximo === null
  };
}

/** inscrições válidas (desafio existe), sem duplicar */
export function inscricoesValidas(lista: unknown): InscricaoDesafio[] {
  if (!Array.isArray(lista)) return [];
  const vistos = new Set<string>();
  return lista.filter((x): x is InscricaoDesafio => {
    if (!x || typeof x !== "object") return false;
    const i = x as InscricaoDesafio;
    if (!buscarDesafioPronto(i.id) || !/^\d{4}-\d{2}-\d{2}$/.test(i.inicio) || !["ativo", "concluido", "abandonado"].includes(i.status)) return false;
    const k = `${i.id}|${i.inicio}`;
    if (vistos.has(k)) return false;
    vistos.add(k);
    return true;
  });
}

/** entra num desafio: recusa se já está nele ou se já tem o máximo de ativos */
export function entrarNoDesafio(lista: InscricaoDesafio[], id: string, hoje = dataLocal(new Date()), agora = new Date()): { ok: true; lista: InscricaoDesafio[] } | { ok: false; motivo: string } {
  const d = buscarDesafioPronto(id);
  if (!d) return { ok: false, motivo: "Desafio não encontrado." };
  if (lista.some((i) => i.id === id && i.status === "ativo")) return { ok: false, motivo: `Você já está no ${d.nome}.` };
  if (lista.filter((i) => i.status === "ativo").length >= MAX_DESAFIOS_ATIVOS)
    return { ok: false, motivo: `Você já tem ${MAX_DESAFIOS_ATIVOS} desafios ativos. Termine ou desista de um antes.` };
  const nova: InscricaoDesafio = { id, inicio: hoje, status: "ativo" };
  if (dataLocal(agora) === hoje) nova.desde = agora.toISOString();
  return { ok: true, lista: [...lista.filter((i) => !(i.id === id && i.inicio === hoje)), nova] };
}

/** texto para o Personal: desafios ativos e progresso */
export function desafiosEmTexto(lista: InscricaoDesafio[], historico: Sessao[], hoje = dataLocal(new Date())): string {
  const ativos = lista.filter((i) => i.status === "ativo");
  const concluidos = lista.filter((i) => i.status === "concluido").map((i) => buscarDesafioPronto(i.id)?.nome).filter(Boolean);
  const linhas = ativos.map((i) => {
    const d = buscarDesafioPronto(i.id)!;
    const p = progressoDesafio(d, i, historico, hoje);
    return `- ${d.nome} (id ${d.id}): ${p.feitos}/${d.dias} dias feitos${p.concluido ? ", TERMINOU: falta pegar a medalha na aba Desafios" : p.fezHoje ? ", já fez hoje" : `, próximo: dia ${p.proximo}`}${p.atraso ? `, ${p.atraso} dia(s) de atraso` : ""}${p.sequencia > 1 ? `, sequência de ${p.sequencia} dias` : ""}.`;
  });
  return [
    "## Desafios prontos (aba Desafios)",
    ativos.length ? "Ativos:\n" + linhas.join("\n") : "Nenhum desafio ativo.",
    concluidos.length ? `Concluídos: ${concluidos.join(", ")}.` : ""
  ]
    .filter(Boolean)
    .join("\n");
}
