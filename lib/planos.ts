import type { Rotina, RotinaItem } from "./types";

const i = (exId: string, series: number, reps: string, descanso = 90): RotinaItem => ({ exId, series, reps, descanso });

/** Rotinas prontas (modelos). O usuário pode duplicar e editar. */
export const modelos: Rotina[] = [
  {
    id: "modelo-cali-iniciante",
    nome: "Calistenia Iniciante — Corpo inteiro",
    descricao: "3x por semana, sem equipamento além de uma barra baixa ou mesa firme.",
    modelo: true,
    itens: [
      i("Bodyweight_Squat", 3, "12-15", 60),
      i("Incline_Push-Up", 3, "8-12", 60),
      i("Inverted_Row", 3, "6-10", 75),
      i("Bodyweight_Walking_Lunge", 3, "10/perna", 60),
      i("Butt_Lift_Bridge", 3, "15", 45),
      i("Plank", 3, "30s", 45)
    ]
  },
  {
    id: "modelo-cali-intermediario",
    nome: "Calistenia Intermediário — Barra e paralelas",
    descricao: "Foco em força relativa: barra fixa, paralelas e core suspenso.",
    modelo: true,
    itens: [
      i("Pullups", 4, "6-10", 120),
      i("Parallel_Bar_Dip", 4, "8-12", 120),
      i("Chin-Up", 3, "máx", 90),
      i("Push-Ups_With_Feet_Elevated", 3, "12-15", 75),
      i("Hanging_Leg_Raise", 3, "8-12", 75),
      i("Single_Leg_Glute_Bridge", 3, "12/perna", 45)
    ]
  },
  {
    id: "modelo-cali-avancado",
    nome: "Calistenia Avançado — Força e skills",
    descricao: "Para quem já faz 10+ barras e 20+ paralelas. Treine as skills descansado, no início.",
    modelo: true,
    itens: [
      i("Muscle_Up", 5, "3-5", 150),
      i("Handstand_Push-Ups", 4, "5-8", 120),
      i("Ring_Dips", 4, "8-12", 120),
      i("Pullups", 4, "10-15", 120),
      i("Single-Arm_Push-Up", 3, "3-5/lado", 90),
      i("Natural_Glute_Ham_Raise", 3, "4-6", 120),
      i("Hanging_Pike", 3, "8-10", 75)
    ]
  },
  {
    id: "modelo-fullbody",
    nome: "Academia Iniciante — Corpo inteiro",
    descricao: "2–3x por semana em dias alternados. Aprenda os movimentos com carga leve antes de progredir.",
    modelo: true,
    itens: [
      i("Goblet_Squat", 3, "10-12", 90),
      i("Dumbbell_Bench_Press", 3, "8-12", 90),
      i("Wide-Grip_Lat_Pulldown", 3, "10-12", 90),
      i("Seated_Cable_Rows", 3, "10-12", 75),
      i("Dumbbell_Shoulder_Press", 2, "10-12", 75),
      i("Lying_Leg_Curls", 2, "12", 60),
      i("Plank", 2, "30s", 45)
    ]
  },
  {
    id: "modelo-push",
    nome: "Push — Peito, ombro e tríceps",
    descricao: "Divisão Push/Pull/Legs. Faça 2x por semana cada dia para hipertrofia.",
    modelo: true,
    itens: [
      i("Barbell_Bench_Press_-_Medium_Grip", 4, "6-10", 150),
      i("Incline_Dumbbell_Press", 3, "8-12", 120),
      i("Dumbbell_Shoulder_Press", 3, "8-12", 90),
      i("Side_Lateral_Raise", 3, "12-15", 60),
      i("Triceps_Pushdown_-_Rope_Attachment", 3, "10-12", 60),
      i("Dips_-_Triceps_Version", 2, "máx", 90)
    ]
  },
  {
    id: "modelo-pull",
    nome: "Pull — Costas e bíceps",
    modelo: true,
    descricao: "Divisão Push/Pull/Legs.",
    itens: [
      i("Pullups", 4, "6-10", 150),
      i("Bent_Over_Barbell_Row", 4, "6-10", 120),
      i("Seated_Cable_Rows", 3, "10-12", 90),
      i("Face_Pull", 3, "12-15", 60),
      i("Barbell_Curl", 3, "8-12", 75),
      i("Hammer_Curls", 3, "10-12", 60)
    ]
  },
  {
    id: "modelo-legs",
    nome: "Legs — Pernas e glúteos",
    modelo: true,
    descricao: "Divisão Push/Pull/Legs.",
    itens: [
      i("Barbell_Squat", 4, "6-10", 180),
      i("Romanian_Deadlift", 3, "8-10", 150),
      i("Leg_Press", 3, "10-12", 120),
      i("Lying_Leg_Curls", 3, "10-12", 75),
      i("Leg_Extensions", 3, "12-15", 60),
      i("Standing_Calf_Raises", 4, "12-15", 45)
    ]
  },
  {
    id: "modelo-circuito",
    nome: "Circuito Queima de Gordura (25 min)",
    descricao: "Sem equipamento. Faça os exercícios em sequência, descanse 1 min e repita a volta 4 vezes.",
    modelo: true,
    itens: [
      i("Freehand_Jump_Squat", 4, "30s", 15),
      i("Pushups", 4, "30s", 15),
      i("Mountain_Climbers", 4, "30s", 15),
      i("Bodyweight_Walking_Lunge", 4, "30s", 15),
      i("Star_Jump", 4, "30s", 15),
      i("Plank", 4, "30s", 60)
    ]
  },
  {
    id: "modelo-core",
    nome: "Core & Mobilidade (20 min)",
    modelo: true,
    descricao: "Bom para dias de descanso ativo ou como finalização.",
    itens: [
      i("Dead_Bug", 3, "10/lado", 30),
      i("Side_Bridge", 3, "30s/lado", 30),
      i("Reverse_Crunch", 3, "12-15", 30),
      i("Russian_Twist", 3, "20", 30),
      i("Superman", 3, "12", 30)
    ]
  }
];
