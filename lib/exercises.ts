import { ESSENCIAIS } from "./essenciais";
import { categoryLabels, equipLabels, glossario, modalidadeLabels, muscleLabels, nomesPt } from "./i18n";
import type { Exercicio, Modalidade, MuscleKey, Nivel, RawExercise } from "./types";
import { BASE_PATH, MIDIA_LOCAL, normalizar } from "./utils";

export const IMG_BASE = MIDIA_LOCAL
  ? `${BASE_PATH}/media/ex/`
  : "https://raw.githubusercontent.com/yuhonas/free-exercise-db/main/exercises/";
const DATA_REMOTE = "https://raw.githubusercontent.com/yuhonas/free-exercise-db/main/dist/exercises.json";

/** Exercícios com equipamento mínimo (barra fixa, paralelas, argolas) que contam como calistenia */
const CALISTENIA_EXTRA = new Set([
  "Pullups",
  "Chin-Up",
  "Muscle_Up",
  "Kipping_Muscle_Up",
  "Parallel_Bar_Dip",
  "Ring_Dips",
  "Dips_-_Chest_Version",
  "Inverted_Row",
  "Inverted_Row_with_Straps",
  "Suspended_Row",
  "Suspended_Push-Up",
  "Suspended_Split_Squat",
  "Suspended_Reverse_Crunch",
  "Band_Assisted_Pull-Up",
  "Scapular_Pull-Up",
  "Hanging_Leg_Raise",
  "Hanging_Pike",
  "Knee_Hip_Raise_On_Parallel_Bars",
  "One_Arm_Chin-Up",
  "V-Bar_Pullup",
  "Mixed_Grip_Chin",
  "Side_To_Side_Chins",
  "Gironda_Sternum_Chins",
  "Bodyweight_Mid_Row",
  "Natural_Glute_Ham_Raise",
  "Push-Ups_With_Feet_On_An_Exercise_Ball"
]);

const niveis: Record<RawExercise["level"], Nivel> = {
  beginner: "Iniciante",
  intermediate: "Intermediário",
  expert: "Avançado"
};

function modalidadeDe(e: RawExercise): Modalidade {
  if (e.category === "stretching") return "mobilidade";
  if (e.category === "cardio") return "cardio";
  if (e.equipment === "body only" || CALISTENIA_EXTRA.has(e.id)) return "calistenia";
  if (!e.equipment && e.category === "plyometrics") return "calistenia";
  return "musculacao";
}

/** Tradução PT-BR pré-gerada (nome + passo a passo) por id */
export type TraducaoPt = Record<string, { nome: string; passos: string[] }>;

/** Ilustrações RepDB (repdb.co): id do nosso exercício → id RepDB + quadros */
export type MapaRepdb = Record<string, { r: string; f: string[] }>;
export const REPDB_BASE = `${BASE_PATH}/media/repdb/`;

export function normalizarExercicio(e: RawExercise, pt?: TraducaoPt[string], rep?: MapaRepdb[string]): Exercicio {
  const nomePt = nomesPt[e.id] ?? pt?.nome;
  const equipKey = e.equipment ?? "none";
  const modalidade = modalidadeDe(e);
  const nivel = niveis[e.level] ?? "Iniciante";

  const extrasBusca = glossario.filter(([, re]) => re.test(e.name)).map(([pt]) => pt);
  const busca = normalizar(
    [
      nomePt ?? "",
      e.name,
      equipLabels[equipKey] ?? equipKey,
      categoryLabels[e.category] ?? e.category,
      modalidadeLabels[modalidade],
      ...e.primaryMuscles.map((m) => muscleLabels[m]),
      ...e.secondaryMuscles.map((m) => muscleLabels[m]),
      ...extrasBusca
    ].join(" ")
  );

  return {
    id: e.id,
    nome: nomePt ?? e.name,
    nomeOriginal: e.name,
    traduzido: Boolean(nomePt),
    modalidade,
    nivel,
    nivelIdx: ["Iniciante", "Intermediário", "Avançado"].indexOf(nivel),
    equipamento: equipLabels[equipKey] ?? equipKey,
    equipamentoKey: equipKey,
    categoria: categoryLabels[e.category] ?? e.category,
    mecanica: e.mechanic === "compound" ? "Composto" : e.mechanic === "isolation" ? "Isolado" : "—",
    forca: e.force ?? "",
    primarios: e.primaryMuscles ?? [],
    secundarios: e.secondaryMuscles ?? [],
    instrucoes: pt && pt.passos.length === (e.instructions ?? []).length ? pt.passos : e.instructions ?? [],
    instrucoesOriginais: e.instructions ?? [],
    instrucoesPt: Boolean(pt && pt.passos.length === (e.instructions ?? []).length && pt.passos.length > 0),
    imagens: rep ? rep.f.map((f) => `${REPDB_BASE}${rep.r}-${f}.webp`) : (e.images ?? []).map((img) => IMG_BASE + img),
    ilustrado: Boolean(rep),
    busca
  };
}

export async function carregarExercicios(): Promise<Exercicio[]> {
  const fontes = [`${BASE_PATH}/data/exercises.json`, DATA_REMOTE];
  for (const url of fontes) {
    try {
      const res = await fetch(url);
      if (!res.ok) continue;
      const data = (await res.json()) as RawExercise[];
      if (!Array.isArray(data) || data.length === 0) continue;
      const pt: TraducaoPt = await fetch(`${BASE_PATH}/data/exercicios-pt.json`)
        .then((r) => (r.ok ? (r.json() as Promise<TraducaoPt>) : ({} as TraducaoPt)))
        .catch(() => ({}) as TraducaoPt);
      const rep: MapaRepdb = await fetch(`${BASE_PATH}/data/repdb.json`)
        .then((r) => (r.ok ? (r.json() as Promise<MapaRepdb>) : {}))
        .catch(() => ({}));
      return data
        .filter((e) => ESSENCIAIS.has(e.id))
        .map((e) => normalizarExercicio(e, pt[e.id], rep[e.id]))
        .sort((a, b) => Number(b.traduzido) - Number(a.traduzido) || a.nome.localeCompare(b.nome, "pt-BR"));
    } catch {
      // tenta a próxima fonte
    }
  }
  return [];
}

export function buscarExercicio(ex: Exercicio, termo: string) {
  const t = normalizar(termo.trim());
  if (!t) return true;
  return t.split(/\s+/).every((tok) => ex.busca.includes(tok));
}

export function trabalhaMusculo(ex: Exercicio, m: MuscleKey, incluirSecundarios = false) {
  return ex.primarios.includes(m) || (incluirSecundarios && ex.secundarios.includes(m));
}
