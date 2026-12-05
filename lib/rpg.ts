// Modo personagem (RPG) da jornada de 66 dias: atributos, ranks E→S, títulos, capítulos e escudos de sequência.
// Tudo é recalculado a partir dos registros do app (treinos, missões, dieta), como o XP — nada a "farmar" à mão.
// Desenvolvido por Leandro Muniz.
import type { DiaResumo } from "./progresso";
import type { Sessao } from "./types";
import { DIAS_JORNADA, dataLocal, type EstadoMissoes } from "./missoes";

export type Atributo = "forca" | "resistencia" | "vitalidade" | "disciplina";

export interface InfoAtributo {
  id: Atributo;
  nome: string;
  sigla: string;
  descricao: string;
  comoSobe: string;
  foto: string; // chave de fotoApp
}

export const ATRIBUTOS: InfoAtributo[] = [
  { id: "forca", nome: "Força", sigla: "FOR", descricao: "Músculo e potência.", comoSobe: "Treinos do plano, flexões, pernas, abdômen e prancha.", foto: "rpg_forca" },
  { id: "resistencia", nome: "Resistência", sigla: "RES", descricao: "Fôlego e coração.", comoSobe: "Corrida, caminhada, cardio e o treino de 7 minutos.", foto: "rpg_resistencia" },
  { id: "vitalidade", nome: "Vitalidade", sigla: "VIT", descricao: "Corpo bem cuidado.", comoSobe: "Meta de água, dieta do dia completa e mobilidade.", foto: "rpg_vitalidade" },
  { id: "disciplina", nome: "Disciplina", sigla: "DIS", descricao: "Aparecer todo dia.", comoSobe: "Cada dia cumprido da jornada e cada semana sem falhar.", foto: "rpg_disciplina" }
];

export type Pontos = Record<Atributo, number>;
const zero = (): Pontos => ({ forca: 0, resistencia: 0, vitalidade: 0, disciplina: 0 });

/** quanto cada missão dá de atributo */
export const GANHO_MISSAO: Record<string, Partial<Pontos>> = {
  "treino-7min": { resistencia: 2, forca: 2 },
  "abdomen-5min": { forca: 2, disciplina: 1 },
  "pernas-8min": { forca: 3 },
  "cardio-10min": { resistencia: 3 },
  "flexoes-20": { forca: 2 },
  "prancha-1min": { forca: 1, disciplina: 1 },
  "mobilidade-5min": { vitalidade: 2 },
  "corra-2km": { resistencia: 4 },
  "caminhada-20min": { resistencia: 2, vitalidade: 1 },
  "treino-plano": { forca: 4, resistencia: 1 },
  agua: { vitalidade: 1 },
  proteina: { vitalidade: 2 }
};

const somar = (p: Pontos, g: Partial<Pontos> | undefined, n = 1) => {
  if (!g) return;
  for (const k of Object.keys(g) as Atributo[]) p[k] += (g[k] ?? 0) * n;
};

const fezSerie = (s: Sessao) => (s.exercicios ?? []).some((e) => (e.series ?? []).some((x) => x.feita));

export interface EntradaRPG {
  historico: Sessao[];
  missoes: EstadoMissoes;
  dietaHist: DiaResumo[];
  hoje: string;
  hojeDieta: { agua: number; completa: boolean; proteinaOk: boolean };
  metaCopos: number;
  diasCumpridos: string[]; // da jornada (lib/missoes)
}

/** pontos de cada atributo, a partir de todo o histórico */
export function calcularPontos(e: EntradaRPG): Pontos {
  const p = zero();
  // treinos: missão guiada usa a tabela; desafio e treino do plano contam como força
  const porDia = new Map<string, number>();
  for (const s of e.historico) {
    if (!s.fim || !fezSerie(s)) continue;
    const d = dataLocal(s.fim);
    const n = porDia.get(d) ?? 0;
    if (n >= 3) continue; // no máximo 3 treinos por dia contam
    porDia.set(d, n + 1);
    if (s.rotinaId?.startsWith("missao:")) somar(p, GANHO_MISSAO[s.rotinaId.split(":")[1]]);
    else if (s.rotinaId?.startsWith("desafio:")) somar(p, { forca: 2, resistencia: 1 });
    else somar(p, GANHO_MISSAO["treino-plano"]);
  }
  // corrida e caminhada (cronômetro)
  for (const d of Object.values(e.missoes.dias)) for (const f of (d.feitas ?? []).slice(0, 2)) somar(p, GANHO_MISSAO[f.id]);
  // dieta e água (dias passados do histórico + hoje)
  for (const d of e.dietaHist) {
    if (d.data >= e.hoje) continue;
    if (d.agua >= e.metaCopos) p.vitalidade += 1;
    if (d.total > 0 && d.feitas >= d.total) p.vitalidade += 2;
  }
  if (e.hojeDieta.agua >= e.metaCopos) p.vitalidade += 1;
  if (e.hojeDieta.completa) p.vitalidade += 2;
  else if (e.hojeDieta.proteinaOk) p.vitalidade += 1;
  // disciplina: dias cumpridos + semanas completas (7 dias seguidos)
  p.disciplina += e.diasCumpridos.length * 2 + Math.floor(sequenciaComEscudos(e.diasCumpridos, e.hoje, e.missoes.inicio).melhor / 7) * 3;
  return p;
}

/** nível de um atributo: 0→1, 1→2, 4→3, 9→4, 16→5… (raiz quadrada) */
export function nivelAtributo(pts: number) {
  const n = 1 + Math.floor(Math.sqrt(Math.max(0, pts)));
  const base = (n - 1) ** 2;
  const prox = n ** 2;
  return { nivel: n, pct: Math.round(((pts - base) / (prox - base)) * 100), faltam: prox - pts };
}

// ---- Ranks ----
export interface Rank {
  letra: "E" | "D" | "C" | "B" | "A" | "S";
  nome: string;
  min: number; // dias cumpridos na jornada
  frase: string;
}
export const RANKS: Rank[] = [
  { letra: "E", nome: "Recruta", min: 0, frase: "Todo mundo começa aqui. O que importa é aparecer amanhã." },
  { letra: "D", nome: "Aprendiz", min: 7, frase: "Uma semana de pé. O corpo já percebeu que é sério." },
  { letra: "C", nome: "Combatente", min: 14, frase: "Duas semanas. A preguiça perdeu a primeira batalha." },
  { letra: "B", nome: "Veterano", min: 30, frase: "Trinta dias. Isso já não é motivação, é rotina." },
  { letra: "A", nome: "Elite", min: 45, frase: "Pouca gente chega aqui. Você chegou." },
  { letra: "S", nome: "Lenda", min: 66, frase: "66 dias. O hábito agora é seu." }
];

export function rankDe(diasCumpridos: number) {
  let i = 0;
  for (let k = 0; k < RANKS.length; k++) if (diasCumpridos >= RANKS[k].min) i = k;
  const atual = RANKS[i];
  const prox = RANKS[i + 1] ?? null;
  return { atual, prox, indice: i, faltam: prox ? prox.min - diasCumpridos : 0, pct: prox ? Math.round(((diasCumpridos - atual.min) / (prox.min - atual.min)) * 100) : 100 };
}

export const ordemRank = (l: string) => RANKS.findIndex((r) => r.letra === l);

// ---- Títulos (classe pelo atributo mais forte) ----
const CLASSES: Record<Atributo, string> = { forca: "Guerreiro", resistencia: "Corredor", vitalidade: "Guardião", disciplina: "Monge" };

export function classeDe(p: Pontos): { nome: string; atributo: Atributo | null } {
  const ordem = (Object.keys(p) as Atributo[]).sort((a, b) => p[b] - p[a]);
  if (p[ordem[0]] < 3) return { nome: "Iniciante", atributo: null };
  return { nome: CLASSES[ordem[0]], atributo: ordem[0] };
}

// ---- Capítulos ----
export interface Capitulo {
  n: number;
  nome: string;
  de: number;
  ate: number;
  foto: string;
  texto: string;
}
export const CAPITULOS: Capitulo[] = [
  { n: 1, nome: "O despertar", de: 1, ate: 14, foto: "rpg_cap1", texto: "Acordar mais cedo, mexer o corpo, beber água. O começo é simples e é o que mais pesa." },
  { n: 2, nome: "A forja", de: 15, ate: 30, foto: "rpg_cap2", texto: "A empolgação passa. Agora quem treina é a disciplina, não a vontade." },
  { n: 3, nome: "A provação", de: 31, ate: 50, foto: "rpg_cap3", texto: "O meio da jornada é onde a maioria desiste. Um degrau de cada vez." },
  { n: 4, nome: "A ascensão", de: 51, ate: 66, foto: "rpg_cap4", texto: "Reta final. Você já não é quem começou no dia 1." }
];

export function capituloDe(diaJornada: number): Capitulo {
  const d = Math.min(Math.max(diaJornada, 1), DIAS_JORNADA);
  return CAPITULOS.find((c) => d >= c.de && d <= c.ate) ?? CAPITULOS[0];
}

// ---- Escudos: protegem a sequência num dia perdido ----
const dn = (d: string) => Math.floor(Date.parse(d + "T12:00:00Z") / 86400000);
const MAX_ESCUDOS = 2;
const DIAS_POR_ESCUDO = 7;

/**
 * Sequência de dias cumpridos com escudos: a cada 7 dias cumpridos ganha 1 escudo (máx. 2).
 * Um dia perdido (que não seja hoje) gasta um escudo em vez de zerar a sequência.
 */
export function sequenciaComEscudos(cumpridos: string[], hoje: string, inicio: string | null) {
  const set = new Set(cumpridos);
  const ini = inicio ?? cumpridos[0];
  if (!ini) return { atual: 0, melhor: 0, escudos: 0, usados: [] as string[], proximoEscudo: DIAS_POR_ESCUDO };
  let atual = 0;
  let melhor = 0;
  let escudos = 0;
  let total = 0;
  const usados: string[] = [];
  const hojeN = dn(hoje);
  for (let d = dn(ini); d <= hojeN; d++) {
    const txt = new Date(d * 86400000).toISOString().slice(0, 10);
    if (set.has(txt)) {
      atual++;
      total++;
      if (total % DIAS_POR_ESCUDO === 0) escudos = Math.min(MAX_ESCUDOS, escudos + 1);
    } else if (d === hojeN) {
      // hoje ainda pode ser cumprido: não quebra
    } else if (escudos > 0 && atual > 0) {
      escudos--;
      usados.push(txt);
    } else atual = 0;
    melhor = Math.max(melhor, atual);
  }
  return { atual, melhor, escudos, usados, proximoEscudo: escudos >= MAX_ESCUDOS ? 0 : DIAS_POR_ESCUDO - (total % DIAS_POR_ESCUDO) };
}

export interface FichaRPG {
  pontos: Pontos;
  rank: ReturnType<typeof rankDe>;
  classe: ReturnType<typeof classeDe>;
  seq: ReturnType<typeof sequenciaComEscudos>;
  poder: number; // soma dos níveis dos atributos
}

export function montarFicha(e: EntradaRPG): FichaRPG {
  const pontos = calcularPontos(e);
  const poder = ATRIBUTOS.reduce((s, a) => s + nivelAtributo(pontos[a.id]).nivel, 0);
  return { pontos, rank: rankDe(e.diasCumpridos.length), classe: classeDe(pontos), seq: sequenciaComEscudos(e.diasCumpridos, e.hoje, e.missoes.inicio), poder };
}

/** resumo para o Personal (IA) */
export function fichaEmTexto(f: FichaRPG): string {
  const at = ATRIBUTOS.map((a) => `${a.nome} nv ${nivelAtributo(f.pontos[a.id]).nivel}`).join(", ");
  return `Personagem: rank ${f.rank.atual.letra} (${f.rank.atual.nome}), classe ${f.classe.nome}, ${at}. Sequência ${f.seq.atual} dias, ${f.seq.escudos} escudo(s).`;
}
