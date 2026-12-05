// Contrato compartilhado da gamificação (XP, níveis, sequência, conquistas e liga).
// Fonte única da verdade: lib/xp.ts implementa, lib/liga.ts e a UI consomem. Não mude sem alinhar as três partes.
import type { DiaDieta, Pesagem, Sessao } from "./types";
import type { DiaResumo } from "./progresso";

export type TipoXP = "treino" | "refeicao" | "dieta-completa" | "agua" | "meta-agua" | "pesagem" | "avaliacao" | "missao" | "sequencia";

export interface EventoXP {
  data: string; // AAAA-MM-DD no horário de Brasília
  tipo: TipoXP;
  xp: number;
  desc: string; // ex.: "Treino Push concluído (12 séries)"
}

export interface Conquista {
  id: string;
  nome: string; // ex.: "Primeiro treino"
  desc: string; // como ganhar
  icone: "dumbbell" | "flame" | "salad" | "droplets" | "scale" | "trophy" | "target" | "medal";
  ganha: boolean;
  data?: string; // AAAA-MM-DD em que foi ganha
  progresso?: { atual: number; meta: number };
}

export interface EntradaXP {
  historico: Sessao[];
  dietaHist: DiaResumo[];
  dia: DiaDieta; // dia de hoje (ainda aberto)
  totalRefeicoes: number; // refeições por dia do plano (prefDieta?.refeicoes ?? 5)
  pesagens: Pesagem[];
  avaliacoes: { data: string }[]; // ISO
  hoje?: string; // AAAA-MM-DD (para testes); padrão: hoje em Brasília
  /** missões de cronômetro concluídas (corrida, caminhada); os treinos guiados já contam como treino */
  missoes?: { data: string; xp: number; desc: string }[];
}

export interface ResumoXP {
  eventos: EventoXP[]; // mais recentes primeiro
  total: number;
  nivel: number; // começa em 1
  xpNoNivel: number; // XP acumulado dentro do nível atual
  xpParaProximo: number; // XP total do nível atual até o próximo
  porDia: Record<string, number>;
  hoje: number; // XP ganho hoje
  sequencia: { atual: number; recorde: number; ativoHoje: boolean };
  semana: { id: string; xp: number; inicio: string; fim: string }; // id "AAAA-Www" (ISO, seg–dom, Brasília)
  conquistas: Conquista[];
}

// ---- Liga (servidor) ----
export const DIVISOES = ["Bronze", "Prata", "Ouro", "Safira", "Diamante"] as const;
/** liga única do app: todo mundo no mesmo ranking */
export const NOME_LIGA = "Cafofo Xp";

export interface LigaLocal {
  id: string; // uuid aleatório gerado no aparelho (segredo do jogador)
  apelido: string;
}

export interface RespostaLiga {
  nome?: string; // nome da liga (liga única "Cafofo Xp")
  semana: string;
  divisao: number; // 0..4
  posicao: number; // 1 = primeiro
  total: number; // jogadores na divisão nesta semana
  sobem: number; // quantos do topo sobem
  descem: number; // quantos do fim descem
  terminaEm: string; // ISO do fim da semana (domingo 23:59:59 Brasília)
  ranking: { apelido: string; xp: number; posicao: number; eu: boolean }[];
}
