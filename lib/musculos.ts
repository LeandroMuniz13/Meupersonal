import type { Exercicio, MuscleKey, Rotina } from "./types";

/** Grupos amigáveis mostrados nos chips (como "Ombro ✓", "Peito ✓") */
export const grupos: { id: string; label: string; musculos: MuscleKey[] }[] = [
  { id: "ombros", label: "Ombros", musculos: ["shoulders"] },
  { id: "peito", label: "Peito", musculos: ["chest"] },
  { id: "costas", label: "Costas", musculos: ["lats", "middle back", "traps"] },
  { id: "lombar", label: "Lombar", musculos: ["lower back"] },
  { id: "biceps", label: "Bíceps", musculos: ["biceps"] },
  { id: "triceps", label: "Tríceps", musculos: ["triceps"] },
  { id: "antebraco", label: "Antebraço", musculos: ["forearms"] },
  { id: "abdomen", label: "Abdômen", musculos: ["abdominals"] },
  { id: "gluteos", label: "Glúteos", musculos: ["glutes"] },
  { id: "pernas", label: "Pernas", musculos: ["quadriceps", "hamstrings", "adductors", "abductors"] },
  { id: "panturrilha", label: "Panturrilha", musculos: ["calves"] }
];

export interface MusculosTreino {
  primarios: MuscleKey[];
  secundarios: MuscleKey[];
  /** ids dos grupos com algum músculo principal */
  gruposAtivos: string[];
  /** ids dos grupos que só aparecem como secundários */
  gruposApoio: string[];
  /** frase curta: "Peito, Ombros e Tríceps" */
  resumo: string;
}

export function musculosDe(exs: (Exercicio | undefined)[]): MusculosTreino {
  const contagem = new Map<MuscleKey, number>();
  const sec = new Set<MuscleKey>();
  for (const ex of exs) {
    if (!ex) continue;
    ex.primarios.forEach((m) => contagem.set(m, (contagem.get(m) ?? 0) + 1));
    ex.secundarios.forEach((m) => sec.add(m));
  }
  const primarios = [...contagem.keys()];
  const secundarios = [...sec].filter((m) => !contagem.has(m));
  const pesoGrupo = (g: (typeof grupos)[number]) => g.musculos.reduce((s, m) => s + (contagem.get(m) ?? 0), 0);
  const ativos = grupos.filter((g) => pesoGrupo(g) > 0).sort((a, b) => pesoGrupo(b) - pesoGrupo(a));
  const apoio = grupos.filter((g) => pesoGrupo(g) === 0 && g.musculos.some((m) => sec.has(m)));
  const nomes = ativos.slice(0, 3).map((g) => g.label);
  const resumo =
    ativos.length >= 6 ? "Corpo inteiro" : nomes.length > 1 ? `${nomes.slice(0, -1).join(", ")} e ${nomes.at(-1)}` : nomes[0] ?? "Treino livre";
  return { primarios, secundarios, gruposAtivos: ativos.map((g) => g.id), gruposApoio: apoio.map((g) => g.id), resumo };
}

export function musculosDaRotina(r: Rotina, mapa: Map<string, Exercicio>) {
  return musculosDe(r.itens.map((i) => mapa.get(i.exId)));
}

/** Duração estimada: ~40 s por série + descanso, mais 5 min de aquecimento */
export function duracaoRotina(r: Rotina) {
  const seg = r.itens.reduce((s, i) => s + i.series * (40 + i.descanso), 0);
  return Math.max(10, Math.round(seg / 60 / 5) * 5 + 5);
}

export function intensidadeRotina(r: Rotina, mapa: Map<string, Exercicio>) {
  const niveis = r.itens.map((i) => mapa.get(i.exId)?.nivelIdx ?? 0);
  const media = niveis.length ? niveis.reduce((a, b) => a + b, 0) / niveis.length : 0;
  const series = r.itens.reduce((s, i) => s + i.series, 0);
  const descanso = r.itens.length ? r.itens.reduce((s, i) => s + i.descanso, 0) / r.itens.length : 90;
  // pontua nível dos exercícios, volume de séries e descanso curto
  const pts = media * 1.5 + (series >= 20 ? 2 : series >= 12 ? 1 : 0) + (descanso <= 45 ? 1.5 : descanso <= 75 ? 0.5 : 0);
  return pts < 1.5 ? "Leve" : pts < 3 ? "Moderado" : "Intenso";
}
