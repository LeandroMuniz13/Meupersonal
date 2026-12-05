export type MuscleKey =
  | "abdominals"
  | "abductors"
  | "adductors"
  | "biceps"
  | "calves"
  | "chest"
  | "forearms"
  | "glutes"
  | "hamstrings"
  | "lats"
  | "lower back"
  | "middle back"
  | "neck"
  | "quadriceps"
  | "shoulders"
  | "traps"
  | "triceps";

/** Formato original do dataset yuhonas/free-exercise-db */
export interface RawExercise {
  id: string;
  name: string;
  force: "push" | "pull" | "static" | null;
  level: "beginner" | "intermediate" | "expert";
  mechanic: "compound" | "isolation" | null;
  equipment: string | null;
  primaryMuscles: MuscleKey[];
  secondaryMuscles: MuscleKey[];
  instructions: string[];
  category: string;
  images: string[];
}

export type Modalidade = "musculacao" | "calistenia" | "mobilidade" | "cardio";
export type Nivel = "Iniciante" | "Intermediário" | "Avançado";

export interface Exercicio {
  id: string;
  nome: string;
  nomeOriginal: string;
  traduzido: boolean;
  modalidade: Modalidade;
  nivel: Nivel;
  nivelIdx: number;
  equipamento: string;
  equipamentoKey: string;
  categoria: string;
  mecanica: string;
  forca: string;
  primarios: MuscleKey[];
  secundarios: MuscleKey[];
  instrucoes: string[];
  /** passo a passo original em inglês */
  instrucoesOriginais: string[];
  /** true quando `instrucoes` já está em português */
  instrucoesPt: boolean;
  imagens: string[];
  /** true quando as imagens são as ilustrações coloridas do RepDB */
  ilustrado?: boolean;
  busca: string;
}

/** Respostas da avaliação inicial */
export interface Respostas {
  sexo: "M" | "F";
  idade: number;
  peso: number; // kg
  altura: number; // cm
  gordura: number; // % estimado pela descrição do corpo
  metaGordura: number; // % desejado
  /** peso esperado (kg) escolhido pela pessoa; sem ele a meta de peso sai da meta de gordura */
  pesoMeta?: number | null;
  objetivo: string;
  local: string;
  dias: number;
  experiencia: number;
  flexoes: number;
  barras: number;
  agachamentos: number;
  prancha: number;
  lesoes: string[];
  /** Medidas com fita métrica (cm), opcionais */
  medidas?: Medidas;
}

export interface Medidas {
  cintura?: number;
  quadril?: number;
  pescoco?: number;
  peito?: number;
  braco?: number;
  coxa?: number;
}

export interface Perfil extends Respostas {
  nivel: Nivel;
  pontos: number;
  data: string; // ISO
}

/* ============ Plano completo gerado pela avaliação ============ */

export interface MetaPlano {
  titulo: string;
  detalhe: string;
  /** data-alvo (ISO) */
  prazo: string | null;
}

export interface FasePlano {
  nome: string;
  semanaIni: number;
  semanaFim: number;
  foco: string;
  treino: string[];
  dieta: string[];
  metas: string[];
}

export interface PlanoCompleto {
  titulo: string;
  resumo: string;
  inicio: string; // ISO
  fim: string; // ISO
  semanas: number;
  metas: MetaPlano[];
  fases: FasePlano[];
  semana: { dia: string; treino: string; musculos: string }[];
  reavaliacoes: { semana: number; data: string }[];
  habitos: string[];
}

/** Avaliação salva no histórico, com o plano congelado no dia em que foi feita */
export interface AvaliacaoSalva {
  id: string;
  perfil: Perfil;
  kcal: number;
  proteina: number;
  pesoMeta: number;
  plano: PlanoCompleto;
}

export interface Pesagem {
  data: string; // ISO
  peso: number;
  cintura?: number; // cm
}

export interface FotoEvolucao {
  id: string;
  data: string; // ISO
  img: string; // JPEG comprimido em data URL
  peso?: number;
}

/** Registro da dieta de um dia (reinicia quando a data muda) */
export interface DiaDieta {
  data: string; // AAAA-MM-DD
  feitas: string[]; // ids das refeições concluídas
  agua: number; // copos de 250 ml
  variantes: Record<string, number>; // opção escolhida por refeição
  /** refeição montada pela IA para hoje (o que comeu fora do plano ou um replanejamento); vira a opção 0 */
  personalizadas?: Record<string, RefeicaoPersonalizada>;
  /** o que comeu FORA das refeições do cardápio (ex.: lanche da tarde num plano de 4 refeições); soma no dia */
  extras?: RefeicaoExtra[];
}

export interface RefeicaoExtra extends RefeicaoPersonalizada {
  id: string;
  /** quando comeu, em palavras (ex.: "Lanche da tarde", "Antes do almoço") */
  rotulo: string;
  hora: string; // ISO
}

export interface RefeicaoPersonalizada {
  titulo: string;
  itens: { nome: string; qtd: string; kcal: number }[];
  kcal: number;
  proteina: number;
  livre?: string;
}

export interface RotinaItem {
  exId: string;
  series: number;
  reps: string; // "8-12", "30s", "máx"
  descanso: number; // segundos
}

export interface Rotina {
  id: string;
  nome: string;
  descricao?: string;
  itens: RotinaItem[];
  modelo?: boolean;
}

export interface SerieLog {
  reps: number;
  carga: number; // kg (0 = peso corporal)
  feita: boolean;
}

export interface SessaoExercicio {
  exId: string;
  repsAlvo: string;
  descanso: number;
  series: SerieLog[];
}

export interface Sessao {
  id: string;
  rotinaId: string | null;
  rotinaNome: string;
  inicio: string; // ISO
  fim?: string; // ISO
  exercicios: SessaoExercicio[];
}
