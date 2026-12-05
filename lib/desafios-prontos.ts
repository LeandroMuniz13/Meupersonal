// Desafios prontos (aba "Desafios"): programas de N dias com progressão real e dias leves.
// O progresso é contado pelos treinos finalizados cujo rotinaId começa com `desafio:<id>:`.
// Desenvolvido por Leandro Muniz.
import type { Rotina, RotinaItem } from "./types";

export type CategoriaDesafio = "abdomen" | "bracos" | "pernas" | "core" | "forca" | "cardio" | "recomeco";
export type NivelDesafio = "Iniciante" | "Intermediário" | "Avançado";

export interface DiaDesafio {
  dia: number;
  titulo: string;
  itens: RotinaItem[];
  leve?: boolean;
  dica?: string;
}

export interface DesafioPronto {
  id: string; // kebab-case, estável
  nome: string;
  emoji: string;
  categoria: CategoriaDesafio;
  nivel: NivelDesafio;
  dias: number; // = diasLista.length
  minutos: number; // duração média por dia (estimada a partir das séries, tempos e descansos)
  minutosMin: number; // dia mais curto (mesma estimativa)
  minutosMax: number; // dia mais longo
  local: "casa" | "academia" | "qualquer";
  resumo: string;
  promessa: string;
  aviso?: string;
  diasLista: DiaDesafio[];
}

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

const i = (exId: string, series: number, reps: string, descanso = 60): RotinaItem => ({ exId, series, reps, descanso });

/** Interpola de `a` até `b` conforme o progresso `t` (0..1), arredondando para múltiplos de `passo`. */
const prog = (a: number, b: number, t: number, passo = 1): number => Math.round((a + (b - a) * t) / passo) * passo;

/**
 * Séries em escada: o exercício `k` (0..qtd-1) ganha +1 série quando o progresso `t` passa do seu degrau.
 * Os degraus ficam espalhados entre `ini` e `fim`, um exercício por vez, para o tempo do treino subir aos poucos.
 */
const escada = (t: number, k: number, de: number, ate: number, qtd: number, ini = 0.25, fim = 0.9): number => {
  const passos = (ate - de) * qtd;
  let s = de;
  for (let j = 0; j < ate - de; j++) {
    const limiar = ini + ((fim - ini) * (j * qtd + k)) / Math.max(1, passos - 1);
    if (t >= limiar - 1e-9) s++;
  }
  return s;
};

/** Segundos no formato de reps ("30s"). */
const seg = (s: number): string => `${s}s`;

interface Contexto {
  dia: number; // 1..n
  n: number; // total de dias
  t: number; // progresso 0..1 (dia 1 = 0, último dia = 1)
  semana: number; // 1, 2, 3...
  leve: boolean;
  final: boolean; // último dia
  treino: number; // índice do treino não-leve (0, 1, 2...) para alternar variações A/B/C
}

type Gerador = (c: Contexto) => { titulo: string; itens: RotinaItem[] };

/**
 * Monta a lista de dias: um dia leve a cada `leveACada` dias (nunca o último),
 * dicas em rodízio e o conteúdo vindo do gerador (tabela de progressão).
 */
function gerarDias(n: number, leveACada: number, gerar: Gerador, dicas: string[]): DiaDesafio[] {
  const lista: DiaDesafio[] = [];
  let treino = 0;
  for (let dia = 1; dia <= n; dia++) {
    const leve = dia % leveACada === 0 && dia !== n;
    const c: Contexto = { dia, n, t: n > 1 ? (dia - 1) / (n - 1) : 1, semana: Math.ceil(dia / 7), leve, final: dia === n, treino };
    if (!leve) treino++;
    const { titulo, itens } = gerar(c);
    const d: DiaDesafio = { dia, titulo, itens };
    if (leve) d.leve = true;
    const dica = dicas[(dia - 1) % dicas.length];
    if (dica) d.dica = dica;
    lista.push(d);
  }
  return lista;
}

/** Tempo estimado de uma série, em segundos (≈3 s por repetição; "máx" ≈ 40 s). */
function segundosDaSerie(reps: string): number {
  const s = /^(\d+)s$/.exec(reps);
  if (s) return Number(s[1]);
  if (reps === "máx") return 40;
  const m = /^(\d+)(?:-(\d+))?(\/\S+)?$/.exec(reps);
  if (!m) return 30;
  const base = m[2] ? (Number(m[1]) + Number(m[2])) / 2 : Number(m[1]);
  return base * 3 * (m[3] ? 2 : 1);
}

/** Minutos de um dia: séries × (execução + descanso), sem o descanso da última série, + 20 s de troca por exercício. */
export function estimarMinutosDia(itens: RotinaItem[]): number {
  const total = itens.reduce((acc, it) => acc + it.series * (segundosDaSerie(it.reps) + it.descanso) - it.descanso + 20, 0);
  return total / 60;
}

type Base = Omit<DesafioPronto, "dias" | "minutos" | "minutosMin" | "minutosMax">;

/** Fecha o desafio: `dias`, `minutos` (média honesta) e a faixa min–máx saem da própria lista. */
function criar(base: Base): DesafioPronto {
  const tempos = base.diasLista.map((d) => estimarMinutosDia(d.itens));
  const media = tempos.reduce((a, m) => a + m, 0) / tempos.length;
  return {
    ...base,
    dias: base.diasLista.length,
    minutos: Math.max(5, Math.round(media)),
    minutosMin: Math.max(1, Math.round(Math.min(...tempos))),
    minutosMax: Math.max(1, Math.round(Math.max(...tempos)))
  };
}

/** Dia leve padrão de mobilidade; `extra` permite um exercício leve específico do desafio. */
const mobilidade = (t: number, ...extra: RotinaItem[]): RotinaItem[] => [
  i("Cat_Stretch", 2, seg(prog(30, 40, t, 5)), 30),
  i("Worlds_Greatest_Stretch", 2, "4/lado", 30),
  i("Childs_Pose", 2, seg(prog(30, 45, t, 5)), 30),
  ...extra
];

// ---------------------------------------------------------------------------
// 1. Seca Barriga 20 dias
// ---------------------------------------------------------------------------

const secaBarriga = criar({
  id: "seca-barriga-20",
  nome: "Seca Barriga 20 dias",
  emoji: "🔥",
  categoria: "abdomen",
  nivel: "Iniciante",
  local: "casa",
  resumo: "Vinte dias de abdômen em casa, curtinho e todo dia um pouco mais forte.",
  promessa: "Core mais forte e firme, postura melhor e o hábito de treinar. Abdominal não queima gordura só da barriga: junto com a dieta do app, ajuda a afinar a cintura.",
  aviso: "Lombar sempre apoiada no chão: se ela descolar ou doer (principalmente na tesoura e no infra), reduza a amplitude ou dobre os joelhos. As duas primeiras semanas usam o dead bug no lugar da tesoura justamente para proteger a lombar.",
  diasLista: gerarDias(
    20,
    4,
    (c) => {
      const s = (k: number) => escada(c.t, k, 2, 3, 4);
      const r = prog(10, 20, c.t);
      const inicio = c.semana <= 2; // semanas 1–2: sem tesoura/flutter (mais exigentes para a lombar)
      const p = prog(20, 45, c.t, 5);
      if (c.leve) return { titulo: "Dia leve · mobilidade e respiração", itens: mobilidade(c.t, i("Dead_Bug", 2, "6/lado", 30)) };
      if (c.final)
        return {
          titulo: "Dia 20 · desafio final",
          itens: [
            i("Crunches", 3, "20", 40),
            i("Reverse_Crunch", 3, "15", 40),
            i("Russian_Twist", 3, "12/lado", 40),
            i("Side_Bridge", 2, "30s", 30),
            i("Plank", 3, "45s", 45)
          ]
        };
      const v = c.treino % 3;
      if (v === 0)
        return {
          titulo: `Core A · reto e infra (semana ${c.semana})`,
          itens: [i("Crunches", s(0), String(r), 40), i("Reverse_Crunch", s(1), String(prog(8, 15, c.t)), 40), i("Dead_Bug", s(2), `${prog(6, 10, c.t)}/lado`, 40), i("Plank", s(3), seg(p), 45)]
        };
      if (v === 1)
        return {
          titulo: `Core B · oblíquos e estabilidade (semana ${c.semana})`,
          itens: [
            i("Russian_Twist", s(0), `${prog(8, 12, c.t)}/lado`, 40),
            i("Side_Bridge", s(1), seg(prog(15, 30, c.t, 5)), 30),
            inicio ? i("Dead_Bug", s(2), `${prog(6, 10, c.t)}/lado`, 40) : i("Flutter_Kicks", s(2), seg(prog(20, 40, c.t, 5)), 40),
            i("Mountain_Climbers", s(3), seg(prog(20, 35, c.t, 5)), 45)
          ]
        };
      return {
        titulo: `Core C · resistência (semana ${c.semana})`,
        itens: [
          i("Crunches", s(0), String(r), 40),
          inicio ? i("Dead_Bug", s(1), `${prog(6, 10, c.t)}/lado`, 40) : i("Scissor_Kick", s(1), seg(prog(20, 40, c.t, 5)), 40),
          i("Russian_Twist", s(2), `${prog(8, 14, c.t)}/lado`, 40),
          i("Plank", s(3), seg(p), 45)
        ]
      };
    },
    [
      "Expire ao subir e solte o ar devagar: o core trabalha mais com a respiração certa.",
      "Qualidade antes de quantidade: se a forma piorar, pare a série.",
      "Mãos atrás da cabeça só apoiam, não puxe o pescoço.",
      "Hoje é dia de soltar o corpo. Respire fundo em cada posição.",
      "Abdômen aparece com dieta e constância. Você está construindo as duas."
    ]
  )
});

// ---------------------------------------------------------------------------
// 2. Braço de Aço 21 dias
// ---------------------------------------------------------------------------

const bracoDeAco = criar({
  id: "braco-de-aco-21",
  nome: "Braço de Aço 21 dias",
  emoji: "💪",
  categoria: "bracos",
  nivel: "Intermediário",
  local: "qualquer",
  resumo: "Três semanas alternando bíceps, tríceps e ombros com halteres e peso corporal.",
  promessa: "Braços mais fortes e definidos, mais resistência em flexões e mergulhos e técnica afiada nas roscas.",
  aviso: "Sem halteres? Use garrafas de água ou uma mochila com livros. Escolha um peso que deixe 1–2 repetições sobrando. No mergulho no banco, desça só até o braço ficar paralelo ao chão; se sentir a frente do ombro, reduza a amplitude ou troque por flexão fechada.",
  diasLista: gerarDias(
    21,
    4,
    (c) => {
      const s = (k: number) => escada(c.t, k, 3, 4, 2, 0.4, 0.9);
      if (c.leve)
        return {
          titulo: "Dia leve · ombros soltos",
          itens: [
            i("Worlds_Greatest_Stretch", 2, "5/lado", 30),
            i("Chest_And_Front_Of_Shoulder_Stretch", 2, "30s", 30),
            i("Cat_Stretch", 2, "30s", 30),
            i("Incline_Push-Up", 2, String(prog(8, 12, c.t)), 45)
          ]
        };
      if (c.final)
        return {
          titulo: "Dia 21 · braço completo",
          itens: [
            i("Pushups", 4, "15", 60),
            i("Dumbbell_Bicep_Curl", 4, "12", 60),
            i("Bench_Dips", 4, "18", 60),
            i("Hammer_Curls", 3, "12", 60),
            i("Standing_Dumbbell_Triceps_Extension", 3, "14", 60)
          ]
        };
      const v = c.treino % 3;
      if (v === 0)
        return {
          titulo: `Tríceps e empurrar (semana ${c.semana})`,
          itens: [
            i("Pushups", s(0), String(prog(8, 15, c.t)), 60),
            i("Bench_Dips", s(1), String(prog(10, 18, c.t)), 60),
            i("Push-Ups_-_Close_Triceps_Position", 3, String(prog(6, 12, c.t)), 60),
            i("Standing_Dumbbell_Triceps_Extension", 3, String(prog(10, 14, c.t)), 60)
          ]
        };
      if (v === 1)
        return {
          titulo: `Bíceps e puxar (semana ${c.semana})`,
          itens: [
            i("Dumbbell_Bicep_Curl", s(0), String(prog(10, 14, c.t)), 60),
            i("Hammer_Curls", s(1), String(prog(10, 12, c.t)), 60),
            i("Bent_Over_Two-Dumbbell_Row", 3, String(prog(10, 14, c.t)), 60),
            i("Concentration_Curls", 3, `${prog(8, 12, c.t)}/lado`, 45)
          ]
        };
      return {
        titulo: `Ombros e braço inteiro (semana ${c.semana})`,
        itens: [
          i("Dumbbell_Shoulder_Press", s(0), String(prog(10, 12, c.t)), 75),
          i("Side_Lateral_Raise", s(1), String(prog(10, 15, c.t)), 45),
          i("Zottman_Curl", 3, String(prog(8, 12, c.t)), 60),
          i("Tricep_Dumbbell_Kickback", 3, String(prog(10, 14, c.t)), 45),
          i("Plank", 2, seg(prog(30, 45, c.t, 5)), 45)
        ]
      };
    },
    [
      "Desça o peso em 2–3 segundos: a parte excêntrica é onde o braço mais trabalha.",
      "Cotovelos colados no corpo nas roscas, sem balançar o tronco.",
      "Se fez todas as repetições com folga, suba um pouco o peso no próximo treino.",
      "Dia leve também conta: articulação feliz treina mais.",
      "Braço cresce com proteína e sono. Confira sua meta de proteína no app."
    ]
  )
});

// ---------------------------------------------------------------------------
// 3. Glúteo & Perna 28 dias
// ---------------------------------------------------------------------------

const gluteoPerna = criar({
  id: "gluteo-perna-28",
  nome: "Glúteo & Perna 28 dias",
  emoji: "🍑",
  categoria: "pernas",
  nivel: "Iniciante",
  local: "casa",
  resumo: "Quatro semanas de glúteos e pernas em casa, só com o peso do corpo.",
  promessa: "Glúteos e pernas mais fortes e firmes, mais estabilidade no quadril e joelhos e mais disposição no dia a dia.",
  aviso: "Joelhos acompanham a ponta dos pés no agachamento e no afundo. Tudo aqui é sem salto e sem impacto. Dor aguda é sinal para parar.",
  diasLista: gerarDias(
    28,
    4,
    (c) => {
      const s = (k: number) => escada(c.t, k, 2, 3, 3);
      if (c.leve)
        return {
          titulo: "Dia leve · alongar quadril e coxas",
          itens: [
            i("Kneeling_Hip_Flexor", 2, "30s", 30),
            i("Hamstring_Stretch", 2, "30s", 30),
            i("Quad_Stretch", 2, "30s", 30),
            i("Butt_Lift_Bridge", 2, String(prog(10, 15, c.t)), 30)
          ]
        };
      if (c.final)
        return {
          titulo: "Dia 28 · treino de formatura",
          itens: [
            i("Bodyweight_Squat", 3, "20", 60),
            i("Single_Leg_Glute_Bridge", 3, "15/perna", 45),
            i("Bodyweight_Walking_Lunge", 2, "12/perna", 60),
            i("Glute_Kickback", 3, "15/perna", 45)
          ]
        };
      const v = c.treino % 2;
      if (v === 0) {
        return {
          titulo: `Glúteo A · agachar e elevar (semana ${c.semana})`,
          itens: [
            i("Bodyweight_Squat", s(0), String(prog(12, 20, c.t)), 60),
            i("Butt_Lift_Bridge", s(1), String(prog(12, 20, c.t)), 45),
            i("Glute_Kickback", s(2), `${prog(10, 15, c.t)}/perna`, 45),
            i("Single_Leg_Glute_Bridge", 2, `${prog(10, 15, c.t)}/perna`, 30)
          ]
        };
      }
      return {
        titulo: `Glúteo B · unilateral (semana ${c.semana})`,
        itens: [
          i("Bodyweight_Walking_Lunge", s(0), `${prog(8, 12, c.t)}/perna`, 60),
          i("Single_Leg_Glute_Bridge", s(1), `${prog(8, 15, c.t)}/perna`, 45),
          i("Worlds_Greatest_Stretch", s(2), "5/lado", 30),
          i("Superman", 2, String(prog(10, 15, c.t)), 45)
        ]
      };
    },
    [
      "Aperte o glúteo por 1 segundo no topo da ponte.",
      "Agachamento: peso no meio do pé e peito aberto.",
      "Comece devagar: técnica boa hoje vira força amanhã.",
      "Alongar ajuda a recuperar. Respire e solte o quadril.",
      "Bata sua meta de água: músculo trabalha melhor hidratado.",
      "Unilateral revela o lado mais fraco. Comece sempre por ele."
    ]
  )
});

// ---------------------------------------------------------------------------
// 4. Prancha 30 dias
// ---------------------------------------------------------------------------

const prancha = criar({
  id: "prancha-30",
  nome: "Prancha 30 dias",
  emoji: "🧱",
  categoria: "core",
  nivel: "Iniciante",
  local: "qualquer",
  resumo: "De 20 segundos a 75 segundos de prancha, alguns segundos a mais a cada dia.",
  promessa: "Core estável e resistente, menos desconforto lombar ao ficar sentado e base sólida para qualquer outro treino.",
  aviso: "Quadril alinhado com ombros e calcanhares. Se a lombar afundar, encerre a série. Melhor 20 s bem feitos que 60 s tortos.",
  diasLista: gerarDias(
    30,
    4,
    (c) => {
      const p = prog(20, 70, c.t, 5);
      if (c.leve) return { titulo: "Dia leve · prancha curta e mobilidade", itens: mobilidade(c.t, i("Plank", 2, seg(Math.max(20, Math.round(p / 2 / 5) * 5)), 45)) };
      if (c.final)
        return {
          titulo: "Dia 30 · a prancha de 75 segundos",
          itens: [i("Plank", 3, "75s", 75), i("Side_Bridge", 2, "45s", 45), i("Superman", 2, "15", 45), i("Childs_Pose", 1, "45s", 30)]
        };
      if (c.treino % 2 === 0)
        return {
          titulo: `Prancha ${p}s · anti-extensão (semana ${c.semana})`,
          itens: [i("Plank", 3, seg(p), prog(45, 75, c.t, 15)), i("Dead_Bug", 2, `${prog(6, 12, c.t)}/lado`, 45), i("Side_Bridge", 2, seg(prog(15, 40, c.t, 5)), 45)]
        };
      return {
        titulo: `Prancha ${p}s · core dinâmico (semana ${c.semana})`,
        itens: [i("Plank", 3, seg(p), prog(45, 75, c.t, 15)), i("Mountain_Climbers", 2, seg(prog(20, 40, c.t, 5)), 45), i("Superman", 2, String(prog(10, 15, c.t)), 45)]
      };
    },
    [
      "Empurre o chão com os antebraços e contraia glúteos.",
      "Respire curto e constante. Prender o ar cansa mais rápido.",
      "Olhar para o chão, pescoço neutro.",
      "Dia leve: soltar a coluna também é treino de core.",
      "Tremer é normal: são os músculos se adaptando."
    ]
  )
});

// ---------------------------------------------------------------------------
// 5. Flexão do Zero 30 dias
// ---------------------------------------------------------------------------

const flexaoDoZero = criar({
  id: "flexao-do-zero-30",
  nome: "Flexão do Zero 30 dias",
  emoji: "🚀",
  categoria: "forca",
  nivel: "Iniciante",
  local: "qualquer",
  resumo: "Da flexão inclinada na bancada até umas 20 flexões no chão em 30 dias.",
  promessa: "Peito, ombros e tríceps mais fortes e a primeira série longa de flexões no chão. Meta realista: perto de 20 seguidas no dia 30.",
  aviso: "Se o punho incomodar, apoie as mãos em halteres ou feche os dedos. Se a flexão no chão ainda não sair, faça com os joelhos apoiados. No mergulho no banco, desça só até o braço ficar paralelo ao chão; se sentir a frente do ombro, pule esse exercício.",
  diasLista: gerarDias(
    30,
    4,
    (c) => {
      if (c.leve)
        return {
          titulo: "Dia leve · ombros e peito soltos",
          itens: [
            i("Worlds_Greatest_Stretch", 2, "5/lado", 30),
            i("Chest_And_Front_Of_Shoulder_Stretch", 2, "30s", 30),
            i("Cat_Stretch", 2, "30s", 30),
            i("Incline_Push-Up", 2, String(prog(6, 12, c.t)), 45)
          ]
        };
      if (c.final)
        return {
          titulo: "Dia 30 · teste: máximo de flexões",
          itens: [i("Pushups", 1, "máx", 90), i("Incline_Push-Up", 3, "15", 60), i("Plank", 3, "45s", 45), i("Chest_And_Front_Of_Shoulder_Stretch", 2, "30s", 30)]
        };
      // Fase 1 (dias 1–10): inclinada alta. Fase 2 (11–20): inclinada mais baixa + primeiras no chão. Fase 3 (21–29): chão.
      if (c.dia <= 10) {
        const f = (c.dia - 1) / 9;
        return {
          titulo: `Fase 1 · flexão inclinada (dia ${c.dia})`,
          itens: [
            i("Incline_Push-Up", 3, String(prog(6, 12, f)), 60),
            i("Plank", 2, seg(prog(20, 30, f, 5)), 45),
            c.treino % 2 === 0 ? i("Superman", 2, String(prog(10, 12, f)), 45) : i("Dead_Bug", 2, `${prog(5, 8, f)}/lado`, 45)
          ]
        };
      }
      if (c.dia <= 20) {
        const f = (c.dia - 11) / 9;
        return {
          titulo: `Fase 2 · descendo a altura (dia ${c.dia})`,
          itens: [
            i("Pushups", 3, String(prog(2, 5, f)), 75),
            i("Incline_Push-Up", 3, String(prog(10, 15, f)), 60),
            i("Plank", 2, seg(prog(30, 40, f, 5)), 45),
            c.treino % 2 === 0 ? i("Bench_Dips", 2, String(prog(6, 10, f)), 60) : i("Superman", 2, "12", 45)
          ]
        };
      }
      const f = (c.dia - 21) / 8;
      return {
        titulo: `Fase 3 · flexão no chão (dia ${c.dia})`,
        itens: [
          i("Pushups", 4, String(prog(6, 10, f)), 90),
          i("Incline_Push-Up", 2, String(prog(12, 15, f)), 60),
          i("Plank", 3, seg(prog(35, 45, f, 5)), 45),
          c.treino % 2 === 0 ? i("Superman", 2, "12", 45) : i("Bench_Dips", 2, String(prog(8, 12, f)), 60)
        ]
      };
    },
    [
      "Corpo em linha reta da cabeça ao calcanhar, como uma prancha que se move.",
      "Cotovelos a uns 45° do corpo, não abertos em T.",
      "Quanto mais baixa a superfície, mais difícil. Baixe só quando fizer todas as reps com boa forma.",
      "Dia leve: ombro saudável é o que deixa você treinar flexão por anos.",
      "Desça devagar e suba firme. Meia flexão não vale."
    ]
  )
});

// ---------------------------------------------------------------------------
// 6. Cardio em Casa 14 dias
// ---------------------------------------------------------------------------

const cardioCasa = criar({
  id: "cardio-casa-14",
  nome: "Cardio em Casa 14 dias",
  emoji: "⚡",
  categoria: "cardio",
  nivel: "Intermediário",
  local: "casa",
  resumo: "Duas semanas de circuitos por tempo para suar sem sair de casa.",
  promessa: "Mais fôlego e resistência, coração mais condicionado e um bom gasto calórico que soma com a dieta.",
  aviso: "Tem impacto. Se joelho ou vizinho reclamarem, troque os saltos pela versão sem salto (agachamento normal, polichinelo sem pular). Pare se sentir tontura ou dor no peito.",
  diasLista: gerarDias(
    14,
    4,
    (c) => {
      const s = (k: number) => escada(c.t, k, 3, 4, 5, 0.3, 0.9);
      const w = prog(30, 45, c.t, 5);
      const d = prog(45, 30, c.t, 5);
      if (c.leve)
        return {
          titulo: "Dia leve · cardio suave e mobilidade",
          itens: [i("Bodyweight_Squat", 2, "30s", 30), i("Inchworm", 2, "6", 30), i("Worlds_Greatest_Stretch", 2, "4/lado", 30), i("Cat_Stretch", 2, "30s", 30)]
        };
      if (c.final)
        return {
          titulo: "Dia 14 · circuito final",
          itens: [
            i("Star_Jump", 4, "45s", 30),
            i("Mountain_Climbers", 4, "45s", 30),
            i("Freehand_Jump_Squat", 4, "45s", 30),
            i("Bodyweight_Walking_Lunge", 4, "40s", 30),
            i("Plank", 4, "45s", 30)
          ]
        };
      if (c.treino % 2 === 0)
        return {
          titulo: `Circuito A · ${w}s de esforço (semana ${c.semana})`,
          itens: [
            i("Star_Jump", s(0), seg(w), d),
            i("Freehand_Jump_Squat", s(1), seg(w), d),
            i("Mountain_Climbers", s(2), seg(w), d),
            i("Inchworm", s(3), seg(w), d),
            i("Bodyweight_Squat", s(4), seg(w), d)
          ]
        };
      return {
        titulo: `Circuito B · ${w}s de esforço (semana ${c.semana})`,
        itens: [
          i("Star_Jump", s(0), seg(w), d),
          i("Bodyweight_Squat", s(1), seg(w), d),
          i("Bodyweight_Walking_Lunge", s(2), seg(w), d),
          i("Mountain_Climbers", s(3), seg(w), d),
          i("Plank", s(4), seg(w), d)
        ]
      };
    },
    [
      "Aqueça 2 minutos marchando no lugar antes do primeiro bloco.",
      "Aterrisse macio, com os joelhos levemente dobrados.",
      "Ritmo forte mas sustentável: no fim dos 40s você ainda consegue falar uma frase curta.",
      "Dia leve: deixe o coração descansar para render nos próximos circuitos.",
      "Beba água antes e depois. Suor é água indo embora."
    ]
  )
});

// ---------------------------------------------------------------------------
// 7. Volta ao Jogo 7 dias
// ---------------------------------------------------------------------------

const voltaAoJogo = criar({
  id: "volta-ao-jogo-7",
  nome: "Volta ao Jogo 7 dias",
  emoji: "🌱",
  categoria: "recomeco",
  nivel: "Iniciante",
  local: "qualquer",
  resumo: "Uma semana bem leve, uns 15–20 min por dia, para reativar o corpo sem trauma.",
  promessa: "Retomar o hábito sem dor exagerada no dia seguinte e ter uma base pronta para um programa maior.",
  aviso: "Se parou por lesão ou problema de saúde, converse com um profissional antes de voltar.",
  diasLista: gerarDias(
    7,
    4,
    (c) => {
      if (c.leve)
        return {
          titulo: "Dia leve · só mobilidade",
          itens: [
            i("Cat_Stretch", 3, "45s", 30),
            i("Worlds_Greatest_Stretch", 3, "4/lado", 30),
            i("Inchworm", 3, "5", 30),
            i("Hamstring_Stretch", 2, "45s", 30),
            i("Kneeling_Hip_Flexor", 2, "45s", 30),
            i("Childs_Pose", 2, "60s", 30)
          ]
        };
      const r = (a: number, b: number) => String(prog(a, b, c.t));
      return {
        titulo: c.final ? "Dia 7 · semana completa!" : `Corpo inteiro leve (dia ${c.dia})`,
        itens: [
          i("Worlds_Greatest_Stretch", 2, "4/lado", 30),
          i("Bodyweight_Squat", 3, r(10, 15), 45),
          i("Incline_Push-Up", 3, r(6, 10), 60),
          i("Butt_Lift_Bridge", 3, r(10, 15), 45),
          i(c.treino % 2 === 0 ? "Plank" : "Dead_Bug", 3, c.treino % 2 === 0 ? seg(prog(20, 30, c.t, 5)) : `${prog(5, 8, c.t)}/lado`, 45),
          i(c.treino % 2 === 0 ? "Cat_Stretch" : "Childs_Pose", 2, "40s", 30)
        ]
      };
    },
    [
      "O objetivo hoje é só aparecer. Terminar com energia sobrando é perfeito.",
      "Um pouco de dor muscular é normal nos primeiros dias. Movimento leve ajuda.",
      "Treine no mesmo horário todo dia para firmar o hábito.",
      "Dia leve: alongue e celebre que você já está na metade.",
      "Fez 5 dias? Você já está mais perto da rotina do que pensa.",
      "Durma bem: o corpo se reconstrói enquanto você descansa.",
      "Semana fechada! Escolha o próximo desafio enquanto o ritmo está bom."
    ]
  )
});

// ---------------------------------------------------------------------------
// 8. 100 Agachamentos 21 dias
// ---------------------------------------------------------------------------

/** Divide o total de agachamentos do dia em 5 séries. */
const agachamentosDoDia = (t: number) => prog(50, 100, t, 5);

const agachamento100 = criar({
  id: "agachamento-100-21",
  nome: "100 Agachamentos 21 dias",
  emoji: "🦵",
  categoria: "pernas",
  nivel: "Intermediário",
  local: "qualquer",
  resumo: "Dos 50 aos 100 agachamentos num dia, subindo um pouquinho a cada treino.",
  promessa: "Pernas e glúteos mais fortes e resistentes, agachamento com técnica sólida e 100 repetições no dia 21.",
  aviso: "Desça até onde mantém a coluna neutra e os calcanhares no chão. Joelho doendo? Reduza a profundidade.",
  diasLista: gerarDias(
    21,
    4,
    (c) => {
      if (c.leve)
        return {
          titulo: "Dia leve · pernas soltas",
          itens: [
            i("Bodyweight_Squat", 2, "15", 45),
            i("Quad_Stretch", 2, "30s", 30),
            i("Hamstring_Stretch", 2, "30s", 30),
            i("Kneeling_Hip_Flexor", 2, "30s", 30),
            i("Calf_Stretch_Hands_Against_Wall", 2, "30s", 30)
          ]
        };
      const total = c.final ? 100 : agachamentosDoDia(c.t);
      const porSerie = total / 5;
      const acessorio =
        c.treino % 3 === 0
          ? i("Butt_Lift_Bridge", 3, String(prog(12, 20, c.t)), 45)
          : c.treino % 3 === 1
            ? i("Bodyweight_Walking_Lunge", 2, `${prog(8, 12, c.t)}/perna`, 60)
            : i("Superman", 2, String(prog(10, 15, c.t)), 45);
      return {
        titulo: c.final ? "Dia 21 · os 100 agachamentos!" : `${total} agachamentos hoje (semana ${c.semana})`,
        itens: [
          i("Bodyweight_Squat", 5, String(porSerie), prog(45, 75, c.t, 15)),
          acessorio,
          i("Plank", 2, seg(prog(30, 45, c.t, 5)), 45),
          i("Quad_Stretch", 1, "30s", 30)
        ]
      };
    },
    [
      "Quadril para trás como quem vai sentar numa cadeira.",
      "Joelhos apontando na direção dos pés, sem fechar para dentro.",
      "Suba soltando o ar e empurrando o chão com o pé inteiro.",
      "Dia leve: perna descansada aguenta mais repetições amanhã.",
      "Se precisar, quebre a série no meio. O que vale é fechar o total do dia."
    ]
  )
});

// ---------------------------------------------------------------------------
// Catálogo e funções públicas
// ---------------------------------------------------------------------------

export const DESAFIOS_PRONTOS: DesafioPronto[] = [
  secaBarriga,
  bracoDeAco,
  gluteoPerna,
  prancha,
  flexaoDoZero,
  cardioCasa,
  voltaAoJogo,
  agachamento100
];

/** Rotina do dia N do desafio. O id `desafio:<id>:<dia>` é o que o app usa para contar o progresso. */
export function rotinaDoDia(d: DesafioPronto, dia: number): Rotina {
  const n = Math.min(Math.max(1, Math.round(dia)), d.diasLista.length);
  const dd = d.diasLista.find((x) => x.dia === n) ?? d.diasLista[n - 1];
  return {
    id: `desafio:${d.id}:${n}`,
    nome: `${d.nome} · Dia ${n}`,
    descricao: [dd.titulo, dd.dica].filter(Boolean).join(" — "),
    itens: dd.itens.map((it) => ({ ...it }))
  };
}

export function buscarDesafioPronto(id: string): DesafioPronto | undefined {
  return DESAFIOS_PRONTOS.find((d) => d.id === id);
}
