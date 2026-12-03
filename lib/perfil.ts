import { modelos } from "./planos";
import type { Exercicio, Nivel, Perfil, Respostas, Rotina } from "./types";

export interface Opcao {
  valor: string | number;
  label: string;
  desc?: string;
}

export interface Pergunta {
  id: keyof Respostas;
  titulo: string;
  ajuda?: string;
  multi?: boolean;
  opcoes: Opcao[];
  /** Opções que dependem de respostas anteriores (ex.: % de gordura por sexo) */
  opcoesPor?: (r: Partial<Respostas>) => Opcao[];
}

/**
 * % de gordura pela fita métrica (fórmula da Marinha dos EUA).
 * Homem: cintura e pescoço. Mulher: cintura, quadril e pescoço. Retorna null se faltar medida.
 */
export function gorduraPorMedidas(r: Partial<Respostas>): number | null {
  const m = r.medidas;
  const h = r.altura;
  if (!m?.cintura || !m.pescoco || !h) return null;
  let bf: number;
  if (r.sexo === "F") {
    if (!m.quadril || m.cintura + m.quadril - m.pescoco <= 0) return null;
    bf = 495 / (1.29579 - 0.35004 * Math.log10(m.cintura + m.quadril - m.pescoco) + 0.221 * Math.log10(h)) - 450;
  } else {
    if (m.cintura - m.pescoco <= 0) return null;
    bf = 495 / (1.0324 - 0.19077 * Math.log10(m.cintura - m.pescoco) + 0.15456 * Math.log10(h)) - 450;
  }
  if (!Number.isFinite(bf) || bf < 3 || bf > 60) return null;
  return Math.round(bf);
}

const corpos: Array<[string, string, number, number]> = [
  ["Bem definido", "Abdômen aparente, veias nos braços", 11, 19],
  ["Atlético", "Contorno dos músculos visível, pouca barriga", 15, 23],
  ["Normal", "Pouca definição, barriga discreta", 20, 28],
  ["Um pouco acima do peso", "Barriga aparente, pneuzinho", 26, 34],
  ["Acima do peso", "Gordura visível no abdômen, costas e braços", 32, 40],
  ["Bem acima do peso", "Muita gordura acumulada no corpo todo", 38, 46]
];

const metas: Array<[string, string, number, number]> = [
  ["Saudável", "Menos gordura e mais disposição", 20, 28],
  ["Em forma", "Corpo firme, contorno dos músculos aparecendo", 15, 23],
  ["Definido", "Abdômen começando a aparecer", 12, 20],
  ["Bem definido", "Visual de atleta", 10, 17]
];

export const perguntas: Pergunta[] = [
  {
    id: "objetivo",
    titulo: "Qual é o seu principal objetivo?",
    opcoes: [
      { valor: "emagrecer", label: "Perder gordura e secar", desc: "Redução de gordura com treino + dieta" },
      { valor: "condicionamento", label: "Melhorar o condicionamento", desc: "Mais fôlego, resistência e disposição" },
      { valor: "hipertrofia", label: "Ganhar massa muscular", desc: "Hipertrofia" },
      { valor: "forca", label: "Ficar mais forte", desc: "Mais carga e mais repetições" },
      { valor: "skills", label: "Aprender skills de calistenia", desc: "Muscle-up, parada de mão, front lever…" },
      { valor: "saude", label: "Saúde e qualidade de vida", desc: "Treino equilibrado" }
    ]
  },
  {
    id: "gordura",
    titulo: "Como está o seu corpo hoje?",
    ajuda: "Seja sincero: isso define suas calorias e a projeção de evolução. Olhe no espelho ou numa foto.",
    opcoes: [],
    opcoesPor: (r) => {
      const lista: Opcao[] = corpos.map(([label, desc, m, f]) => {
        const v = r.sexo === "F" ? f : m;
        return { valor: v, label, desc: `${desc} · ~${v}% de gordura` };
      });
      const medido = gorduraPorMedidas(r);
      if (medido !== null)
        lista.unshift({ valor: medido, label: "Pelas suas medidas (recomendado)", desc: `Cálculo com a fita métrica · ~${medido}% de gordura` });
      return lista;
    }
  },
  {
    id: "metaGordura",
    titulo: "Qual corpo você quer alcançar?",
    opcoes: [],
    opcoesPor: (r) => {
      const atual = r.gordura ?? 30;
      const lista = metas
        .map(([label, desc, m, f]) => {
          const v = r.sexo === "F" ? f : m;
          return { valor: v, label, desc: `${desc} · ~${v}% de gordura` };
        })
        .filter((o) => Number(o.valor) < atual);
      return lista.length
        ? lista
        : [{ valor: atual, label: "Manter a gordura e ganhar músculo", desc: "Você já está com pouca gordura" }];
    }
  },
  {
    id: "local",
    titulo: "Onde você vai treinar?",
    opcoes: [
      { valor: "academia", label: "Academia", desc: "Máquinas, barras e halteres" },
      { valor: "barra", label: "Casa ou parque com barra/paralelas", desc: "Calistenia" },
      { valor: "casa", label: "Em casa, sem equipamento", desc: "Só o peso do corpo" },
      { valor: "misto", label: "Academia e calistenia", desc: "Um pouco de cada" }
    ]
  },
  {
    id: "dias",
    titulo: "Quantos dias por semana você consegue treinar?",
    opcoes: [2, 3, 4, 5, 6].map((d) => ({ valor: d, label: `${d} dias` }))
  },
  {
    id: "experiencia",
    titulo: "Há quanto tempo você treina com regularidade?",
    opcoes: [
      { valor: 0, label: "Nunca treinei ou estou parado há muito tempo" },
      { valor: 1, label: "Menos de 6 meses" },
      { valor: 2, label: "Entre 6 meses e 2 anos" },
      { valor: 3, label: "Mais de 2 anos" }
    ]
  },
  {
    id: "flexoes",
    titulo: "Quantas flexões de braço você faz seguidas?",
    ajuda: "Com boa forma: corpo reto e peito quase encostando no chão. Se não souber, faça o teste agora.",
    opcoes: [
      { valor: 0, label: "Nenhuma" },
      { valor: 1, label: "1 a 5" },
      { valor: 2, label: "6 a 15" },
      { valor: 3, label: "16 a 30" },
      { valor: 4, label: "Mais de 30" }
    ]
  },
  {
    id: "barras",
    titulo: "E quantas barras fixas (pull-ups)?",
    ajuda: "Partindo dos braços estendidos até o queixo passar a barra, sem balançar.",
    opcoes: [
      { valor: 0, label: "Nenhuma ou nunca tentei" },
      { valor: 1, label: "1 a 3" },
      { valor: 2, label: "4 a 8" },
      { valor: 3, label: "9 a 15" },
      { valor: 4, label: "Mais de 15" }
    ]
  },
  {
    id: "agachamentos",
    titulo: "Quantos agachamentos livres seguidos?",
    ajuda: "Sem peso, descendo até as coxas ficarem paralelas ao chão.",
    opcoes: [
      { valor: 0, label: "Menos de 10" },
      { valor: 1, label: "10 a 25" },
      { valor: 2, label: "26 a 50" },
      { valor: 3, label: "Mais de 50" }
    ]
  },
  {
    id: "prancha",
    titulo: "Quanto tempo você segura uma prancha abdominal?",
    opcoes: [
      { valor: 0, label: "Menos de 20 segundos" },
      { valor: 1, label: "20 a 60 segundos" },
      { valor: 2, label: "1 a 2 minutos" },
      { valor: 3, label: "Mais de 2 minutos" }
    ]
  },
  {
    id: "lesoes",
    titulo: "Tem alguma dor ou lesão que precisa respeitar?",
    ajuda: "Pode marcar mais de uma. O app vai avisar nos exercícios que exigem essa região.",
    multi: true,
    opcoes: [
      { valor: "ombro", label: "Ombro" },
      { valor: "joelho", label: "Joelho" },
      { valor: "lombar", label: "Lombar / coluna" },
      { valor: "punho", label: "Punho / cotovelo" },
      { valor: "nenhuma", label: "Nenhuma" }
    ]
  }
];

/** Pontuação de 0 a 18,5: experiência pesa 1,5 e cada teste físico soma a sua faixa. */
export function calcularNivel(r: Respostas): { nivel: Nivel; pontos: number } {
  const pontos = r.experiencia * 1.5 + r.flexoes + r.barras + r.agachamentos + r.prancha;
  let nivel: Nivel = pontos < 6.5 ? "Iniciante" : pontos < 12.5 ? "Intermediário" : "Avançado";
  // Quem nunca treinou não começa como avançado, mesmo indo bem nos testes
  if (r.experiencia === 0 && nivel === "Avançado") nivel = "Intermediário";
  return { nivel, pontos: Math.round(pontos * 10) / 10 };
}

export const PONTOS_MAX = 18.5;

export const descricaoNivel: Record<Nivel, string> = {
  Iniciante:
    "Foco em aprender os movimentos, criar o hábito e ganhar força básica. Volume moderado, carga leve e muita técnica.",
  Intermediário:
    "Você já domina o básico. Agora o progresso vem de dividir melhor os grupos musculares e aumentar carga ou repetições toda semana.",
  Avançado:
    "Base sólida de força. Treinos divididos, mais volume e progressões difíceis (skills, cargas altas) para continuar evoluindo."
};

const diasSemana: Record<number, string[]> = {
  2: ["Seg", "Qui"],
  3: ["Seg", "Qua", "Sex"],
  4: ["Seg", "Ter", "Qui", "Sex"],
  5: ["Seg", "Ter", "Qua", "Sex", "Sáb"],
  6: ["Seg", "Ter", "Qua", "Qui", "Sex", "Sáb"]
};

export interface Recomendacao {
  rotinas: Rotina[];
  agenda: { dia: string; rotina: Rotina }[];
  dicas: string[];
}

export function recomendar(p: Perfil): Recomendacao {
  const nIdx = ["Iniciante", "Intermediário", "Avançado"].indexOf(p.nivel);
  const porId = (id: string) => modelos.find((m) => m.id === id)!;
  const cali = [porId("modelo-cali-iniciante"), porId("modelo-cali-intermediario"), porId("modelo-cali-avancado")][nIdx];
  const academia =
    nIdx === 0 || p.dias <= 2 ? [porId("modelo-fullbody")] : [porId("modelo-push"), porId("modelo-pull"), porId("modelo-legs")];

  let principal: Rotina[];
  if (p.objetivo === "skills" || p.local === "casa" || p.local === "barra") principal = [cali];
  else if (p.local === "misto") principal = nIdx === 0 ? [porId("modelo-fullbody"), cali] : [...academia, cali];
  else principal = academia;

  const queima = p.objetivo === "emagrecer" || p.objetivo === "condicionamento";
  const querCore = p.objetivo === "saude" || p.dias >= 5 || p.prancha === 0;
  const extras: Rotina[] = [];
  if (queima) extras.push(porId("modelo-circuito"));
  if (querCore) extras.push(porId("modelo-core"));

  const dias = diasSemana[p.dias] ?? diasSemana[3];
  // pelo menos metade da semana fica com o treino principal de força
  const nExtras = Math.min(extras.length, dias.length - Math.ceil(dias.length / 2));
  const agenda = dias.map((dia, i) => {
    const slotExtra = i - (dias.length - nExtras);
    return { dia, rotina: slotExtra >= 0 ? extras[slotExtra] : principal[i % principal.length] };
  });

  const rotinas = Array.from(new Set(agenda.map((a) => a.rotina)));
  const foraDaAgenda = extras.filter((e) => !rotinas.includes(e));
  rotinas.push(...foraDaAgenda);

  const dicas: string[] = [];
  if (nIdx === 0) dicas.push("Nas primeiras 2 semanas, use carga leve e foque em aprender cada movimento.");
  if (p.objetivo === "hipertrofia") dicas.push("Faça a maioria das séries terminando a 1–3 repetições da falha e aumente carga ou reps a cada semana.");
  if (p.objetivo === "forca") dicas.push("Nos exercícios básicos, trabalhe com 4–6 repetições e descanse 2–3 minutos entre as séries.");
  if (p.objetivo === "skills") dicas.push("Treine a skill no início da sessão, descansado. Seu ponto de partida está na aba Skills.");
  if (queima) dicas.push("Descanse pouco (45–60 s) entre as séries e caminhe 30–40 min nos dias sem treino (meta: 8 mil passos por dia).");
  if (p.objetivo === "emagrecer") dicas.push("A dieta decide a perda de gordura: siga as calorias da aba Dieta e bata a meta de proteína todo dia.");
  if (p.objetivo === "saude") dicas.push("Constância vale mais que intensidade: mantenha os dias combinados por 8 semanas.");
  if (p.local === "casa") dicas.push("Sem barra, faça a remada invertida embaixo de uma mesa firme. Uma barra de porta abre muitos exercícios novos.");
  for (const e of foraDaAgenda) dicas.push(`Quando sobrar tempo, faça também a rotina "${e.nome}" ao final de um treino.`);
  if (p.lesoes.includes("ombro")) dicas.push("Ombro: evite carga acima da cabeça e paralelas muito profundas; inclua face pull no aquecimento.");
  if (p.lesoes.includes("joelho")) dicas.push("Joelho: agache só até onde não houver dor e prefira ponte de glúteo e stiff.");
  if (p.lesoes.includes("lombar")) dicas.push("Lombar: coluna neutra sempre; troque o levantamento terra por variações apoiadas até a dor sumir.");
  if (p.lesoes.includes("punho")) dicas.push("Punho: faça flexões apoiado em halteres ou com os punhos fechados para mantê-los retos.");
  if (p.lesoes.some((l) => l !== "nenhuma"))
    dicas.push("Se a dor aparecer durante um exercício, pare e procure um médico ou fisioterapeuta.");

  return { rotinas, agenda, dicas };
}

/** Em que passo de cada progressão de calistenia a pessoa deve começar (passos já dominados). */
export function pontoDePartidaSkills(r: Respostas): Record<string, number> {
  const pega = (tabela: number[], v: number) => tabela[Math.min(v, tabela.length - 1)];
  return {
    "muscle-up": pega([0, 4, 6, 7, 8], r.barras),
    "flexao-1-braco": pega([0, 1, 2, 4, 5], r.flexoes),
    paralelas: r.flexoes >= 3 && r.barras >= 2 ? 3 : r.flexoes >= 2 ? 1 : 0,
    "parada-de-mao": r.prancha >= 2 ? (r.flexoes >= 4 ? 2 : 1) : 0,
    pistol: pega([0, 1, 2, 3], r.agachamentos),
    "core-l-sit": pega([0, 1, 2, 3], r.prancha),
    "front-lever": pega([0, 1, 2, 2, 3], r.barras)
  };
}

/** Avisos de cuidado num exercício, a partir das lesões informadas. */
export function alertasLesao(ex: Exercicio, lesoes: string[]): string[] {
  const todos = [...ex.primarios, ...ex.secundarios];
  const out: string[] = [];
  if (lesoes.includes("ombro") && todos.includes("shoulders"))
    out.push("Você informou dor no ombro: use carga leve, amplitude confortável e pare se doer.");
  if (lesoes.includes("joelho") && (ex.primarios.includes("quadriceps") || /squat|lunge|jump/i.test(ex.nomeOriginal)))
    out.push("Você informou dor no joelho: reduza a amplitude e evite saltos se houver incômodo.");
  if (lesoes.includes("lombar") && (todos.includes("lower back") || /deadlift|good morning|row/i.test(ex.nomeOriginal)))
    out.push("Você informou dor na lombar: mantenha a coluna neutra e comece com pouca carga.");
  if (lesoes.includes("punho") && (todos.includes("forearms") || /push-?up|handstand|plank|dip|curl/i.test(ex.nomeOriginal)))
    out.push("Você informou dor no punho/cotovelo: mantenha o punho reto e use pegadas neutras.");
  return out;
}
