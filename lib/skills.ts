/** Árvores de progressão de calistenia. Passos com exId têm imagem/detalhe do dataset. */
export interface PassoSkill {
  nome: string;
  meta: string;
  exId?: string;
  dica?: string;
}

export interface Skill {
  id: string;
  nome: string;
  objetivo: string;
  emoji: string;
  passos: PassoSkill[];
}

export const skills: Skill[] = [
  {
    id: "muscle-up",
    nome: "Barra fixa → Muscle-up",
    objetivo: "Subir acima da barra num movimento só",
    emoji: "🧗",
    passos: [
      { nome: "Pendurar ativo (hang)", meta: "3 × 30s", dica: "Ombros longe das orelhas, abdômen firme." },
      { nome: "Barra escapular", meta: "3 × 10", exId: "Scapular_Pull-Up" },
      { nome: "Remada australiana", meta: "3 × 12", exId: "Inverted_Row" },
      { nome: "Barra assistida (elástico)", meta: "3 × 8", exId: "Band_Assisted_Pull-Up" },
      { nome: "Negativas na barra (5 s)", meta: "3 × 5", dica: "Suba com um banco e desça bem devagar." },
      { nome: "Chin-up (supinada)", meta: "3 × 8", exId: "Chin-Up" },
      { nome: "Barra fixa pronada", meta: "3 × 10", exId: "Pullups" },
      { nome: "Barra explosiva até o peito", meta: "3 × 5", dica: "Puxe a barra até a linha do peito/umbigo." },
      { nome: "Muscle-up com kipping", meta: "3 × 3", exId: "Kipping_Muscle_Up" },
      { nome: "Muscle-up estrito", meta: "3 × 3", exId: "Muscle_Up" }
    ]
  },
  {
    id: "flexao-1-braco",
    nome: "Flexão → Flexão com um braço",
    objetivo: "Força de empurrar e estabilidade de core",
    emoji: "💪",
    passos: [
      { nome: "Flexão na parede", meta: "3 × 20", dica: "Corpo reto, desça até o nariz quase tocar a parede." },
      { nome: "Flexão inclinada", meta: "3 × 15", exId: "Incline_Push-Up" },
      { nome: "Flexão de braço", meta: "3 × 20", exId: "Pushups" },
      { nome: "Flexão diamante", meta: "3 × 12", exId: "Push-Ups_-_Close_Triceps_Position" },
      { nome: "Flexão com pés elevados", meta: "3 × 15", exId: "Push-Ups_With_Feet_Elevated" },
      { nome: "Flexão pliométrica", meta: "3 × 8", exId: "Plyo_Push-up" },
      { nome: "Flexão arqueiro", meta: "3 × 6/lado", dica: "Um braço faz o trabalho, o outro fica estendido de apoio." },
      { nome: "Flexão com um braço", meta: "3 × 3/lado", exId: "Single-Arm_Push-Up" }
    ]
  },
  {
    id: "paralelas",
    nome: "Mergulho → Paralelas com carga",
    objetivo: "Peitoral inferior, tríceps e ombros fortes",
    emoji: "🏋️",
    passos: [
      { nome: "Mergulho no banco", meta: "3 × 15", exId: "Bench_Dips" },
      { nome: "Apoio estático nas paralelas", meta: "3 × 30s", dica: "Braços travados, ombros para baixo." },
      { nome: "Negativas nas paralelas", meta: "3 × 5", dica: "Desça em 4–5 segundos." },
      { nome: "Paralelas", meta: "3 × 10", exId: "Parallel_Bar_Dip" },
      { nome: "Mergulho nas argolas", meta: "3 × 8", exId: "Ring_Dips" },
      { nome: "Paralelas com +20% do peso", meta: "3 × 6", dica: "Use cinto de carga ou mochila." }
    ]
  },
  {
    id: "parada-de-mao",
    nome: "Parada de mão (handstand)",
    objetivo: "Equilíbrio invertido e ombros fortes",
    emoji: "🤸",
    passos: [
      { nome: "Prancha", meta: "3 × 60s", exId: "Plank" },
      { nome: "Pike push-up", meta: "3 × 10", dica: "Quadril alto, cabeça desce entre as mãos." },
      { nome: "Pés na parede (wall walk)", meta: "3 × 3", dica: "Suba caminhando com os pés na parede." },
      { nome: "Parada na parede (peito para a parede)", meta: "3 × 45s" },
      { nome: "Flexão em parada de mão (parede)", meta: "3 × 5", exId: "Handstand_Push-Ups" },
      { nome: "Parada de mão livre", meta: "10 × 10s", dica: "Corrija com os dedos e o punho." }
    ]
  },
  {
    id: "pistol",
    nome: "Agachamento → Pistol squat",
    objetivo: "Força unilateral de pernas e mobilidade de tornozelo",
    emoji: "🦵",
    passos: [
      { nome: "Agachamento livre", meta: "3 × 20", exId: "Bodyweight_Squat" },
      { nome: "Avanço caminhando", meta: "3 × 12/perna", exId: "Bodyweight_Walking_Lunge" },
      { nome: "Agachamento búlgaro", meta: "3 × 10/perna", exId: "Split_Squat_with_Dumbbells" },
      { nome: "Pistol para um banco", meta: "3 × 6/perna", dica: "Sente devagar num banco com uma perna só." },
      { nome: "Pistol assistido (segurando um poste)", meta: "3 × 6/perna" },
      { nome: "Pistol squat", meta: "3 × 5/perna", dica: "Braços à frente como contrapeso." },
      { nome: "Pistol com carga", meta: "3 × 5/perna", exId: "Kettlebell_Pistol_Squat" }
    ]
  },
  {
    id: "core-l-sit",
    nome: "Core → L-sit e toes to bar",
    objetivo: "Abdômen e flexores de quadril fortes",
    emoji: "🔥",
    passos: [
      { nome: "Dead bug", meta: "3 × 10/lado", exId: "Dead_Bug" },
      { nome: "Elevação de pernas no banco", meta: "3 × 12", exId: "Flat_Bench_Lying_Leg_Raise" },
      { nome: "Elevação de joelhos nas paralelas", meta: "3 × 12", exId: "Knee_Hip_Raise_On_Parallel_Bars" },
      { nome: "Tuck L-sit", meta: "3 × 15s", dica: "Nas paralelas ou no chão, joelhos no peito." },
      { nome: "Elevação de pernas na barra", meta: "3 × 10", exId: "Hanging_Leg_Raise" },
      { nome: "L-sit", meta: "3 × 15s", dica: "Pernas estendidas paralelas ao chão." },
      { nome: "Toes to bar (pike)", meta: "3 × 8", exId: "Hanging_Pike" }
    ]
  },
  {
    id: "front-lever",
    nome: "Front lever",
    objetivo: "Corpo horizontal pendurado na barra",
    emoji: "🦅",
    passos: [
      { nome: "Remada australiana", meta: "3 × 15", exId: "Inverted_Row" },
      { nome: "Barra fixa", meta: "3 × 10", exId: "Pullups" },
      { nome: "Tuck front lever", meta: "5 × 10s", dica: "Joelhos no peito, costas paralelas ao chão." },
      { nome: "Advanced tuck", meta: "5 × 10s", dica: "Costas retas, quadril a 90°." },
      { nome: "Uma perna estendida", meta: "5 × 8s/perna" },
      { nome: "Straddle front lever", meta: "5 × 8s" },
      { nome: "Front lever completo", meta: "5 × 5s" }
    ]
  }
];
