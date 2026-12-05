// Missões do dia + Jornada de 66 dias (inspirado em apps de hábito: "Dia N/66", missões curtas, feitas/puladas).
// Treinos guiados viram uma Rotina (`missao:<id>:<data>`) e contam pelo histórico de treinos;
// corrida/caminhada são marcadas com o cronômetro; hábitos (água, proteína, treino do plano) contam sozinhos.
// Desenvolvido por Leandro Muniz.
import type { Rotina, RotinaItem, Sessao } from "./types";

export const DIAS_JORNADA = 66;

export type TipoMissao = "guiado" | "cronometro" | "habito";

export interface Missao {
  id: string;
  nome: string;
  tipo: TipoMissao;
  minutos: number;
  /** linha curta do card (ex.: "12 exercícios · 30 s cada") */
  meta: string;
  descricao: string;
  foto: string; // chave de fotoApp
  cor: string; // destaque do card
  nivel: "Fácil" | "Médio" | "Difícil";
  itens?: RotinaItem[]; // guiado
  alvoMin?: number; // cronômetro: tempo-alvo em minutos (caminhada)
  distanciaKm?: number; // cronômetro: distância-alvo (corrida)
}

const i = (exId: string, reps: string, descanso: number, series = 1): RotinaItem => ({ exId, series, reps, descanso });

export const MISSOES: Missao[] = [
  {
    id: "treino-7min",
    nivel: "Médio",
    nome: "Treino de 7 minutos",
    tipo: "guiado",
    minutos: 8,
    meta: "12 exercícios · 30 s cada",
    descricao: "O clássico circuito de 7 minutos: corpo todo, sem equipamento, 30 s de esforço e 10 s de pausa.",
    foto: "treino_circuito",
    cor: "#a3e635",
    itens: [
      i("Star_Jump", "30s", 10),
      i("Butt_Lift_Bridge", "30s", 10),
      i("Pushups", "30s", 10),
      i("Crunches", "30s", 10),
      i("Step-up_with_Knee_Raise", "30s", 10),
      i("Bodyweight_Squat", "30s", 10),
      i("Bench_Dips", "30s", 10),
      i("Plank", "30s", 10),
      i("Mountain_Climbers", "30s", 10),
      i("Bodyweight_Walking_Lunge", "30s", 10),
      i("Push_Up_to_Side_Plank", "30s", 10),
      i("Side_Bridge", "30s", 0)
    ]
  },
  {
    id: "abdomen-5min",
    nivel: "Médio",
    nome: "Abdômen em 5 min",
    tipo: "guiado",
    minutos: 5,
    meta: "6 exercícios · 40 s cada",
    descricao: "Sequência rápida de abdômen no chão, sem equipamento.",
    foto: "treino_core",
    cor: "#f59e0b",
    itens: [i("Crunches", "40s", 10), i("Russian_Twist", "40s", 10), i("Flutter_Kicks", "40s", 10), i("Reverse_Crunch", "40s", 10), i("Dead_Bug", "40s", 10), i("Plank", "40s", 0)]
  },
  {
    id: "pernas-8min",
    nivel: "Médio",
    nome: "Pernas em 8 min",
    tipo: "guiado",
    minutos: 8,
    meta: "6 exercícios · 2 voltas",
    descricao: "Agachamento, afundo e ponte em duas voltas curtas. Dá para fazer na sala.",
    foto: "treino_legs",
    cor: "#fb7185",
    itens: [i("Bodyweight_Squat", "30s", 10, 2), i("Bodyweight_Walking_Lunge", "30s", 10, 2), i("Butt_Lift_Bridge", "30s", 10, 2), i("Freehand_Jump_Squat", "30s", 10, 2), i("Single_Leg_Glute_Bridge", "30s", 10, 2), i("Standing_Calf_Raises", "30s", 10, 2)]
  },
  {
    id: "cardio-10min",
    nivel: "Difícil",
    nome: "Cardio 10 min em casa",
    tipo: "guiado",
    minutos: 10,
    meta: "4 exercícios · 3 voltas",
    descricao: "Intervalado para suar rápido: 30 s forte, 15 s de pausa, três voltas.",
    foto: "desafio_cardio_casa_14",
    cor: "#facc15",
    itens: [i("Star_Jump", "30s", 15, 3), i("Mountain_Climbers", "30s", 15, 3), i("Freehand_Jump_Squat", "30s", 15, 3), i("Bodyweight_Squat", "30s", 15, 3)]
  },
  {
    id: "flexoes-20",
    nivel: "Médio",
    nome: "20 flexões",
    tipo: "guiado",
    minutos: 3,
    meta: "2 séries de 10",
    descricao: "Duas séries de 10 flexões. Se ficar pesado, apoie os joelhos ou as mãos num banco.",
    foto: "desafio_flexao_do_zero_30",
    cor: "#a78bfa",
    itens: [i("Pushups", "10", 60, 2)]
  },
  {
    id: "prancha-1min",
    nivel: "Fácil",
    nome: "Prancha de 1 minuto",
    tipo: "guiado",
    minutos: 1,
    meta: "1 série de 60 s",
    descricao: "Um minuto de prancha, corpo reto e abdômen firme.",
    foto: "desafio_prancha_30",
    cor: "#fb923c",
    itens: [i("Plank", "60s", 0)]
  },
  {
    id: "mobilidade-5min",
    nivel: "Fácil",
    nome: "Mobilidade 5 min",
    tipo: "guiado",
    minutos: 5,
    meta: "6 alongamentos · 45 s",
    descricao: "Solta quadril, costas e pernas. Ótimo para acordar ou antes de dormir.",
    foto: "treino_mobilidade",
    cor: "#34d399",
    itens: [i("Cat_Stretch", "45s", 5), i("Worlds_Greatest_Stretch", "45s", 5), i("Childs_Pose", "45s", 5), i("Kneeling_Hip_Flexor", "45s", 5), i("Hamstring_Stretch", "45s", 5), i("Quad_Stretch", "45s", 0)]
  },
  {
    id: "corra-2km",
    nivel: "Difícil",
    nome: "Corra 2 km",
    tipo: "cronometro",
    minutos: 14,
    meta: "2 km · no seu ritmo",
    descricao: "Corrida leve de 2 km. Pode intercalar corrida e caminhada. Use o cronômetro e conclua ao terminar.",
    foto: "desafio_volta_ao_jogo_7",
    cor: "#22d3ee",
    distanciaKm: 2
  },
  {
    id: "caminhada-20min",
    nivel: "Fácil",
    nome: "Caminhada de 20 min",
    tipo: "cronometro",
    minutos: 20,
    meta: "20 min · passo firme",
    descricao: "Caminhe 20 minutos num ritmo em que dá para conversar, mas não cantar.",
    foto: "banner_passos",
    cor: "#38bdf8",
    alvoMin: 20
  },
  {
    id: "treino-plano",
    nivel: "Difícil",
    nome: "Treino do seu plano",
    tipo: "habito",
    minutos: 45,
    meta: "o treino de hoje",
    descricao: "Faça o treino que o seu plano marcou para hoje.",
    foto: "treino_fullbody",
    cor: "#a3e635"
  },
  {
    id: "agua",
    nivel: "Fácil",
    nome: "Beba sua meta de água",
    tipo: "habito",
    minutos: 0,
    meta: "copos ao longo do dia",
    descricao: "Marque os copos na aba Início ou na Dieta. Conta sozinha quando bater a meta.",
    foto: "banner_passos",
    cor: "#38bdf8"
  },
  {
    id: "proteina",
    nivel: "Médio",
    nome: "Bata a proteína do dia",
    tipo: "habito",
    minutos: 0,
    meta: "registre o que comer",
    descricao: "Registre as refeições. Conta sozinha quando a proteína do dia chegar na meta.",
    foto: "prato_frango",
    cor: "#f59e0b"
  }
];

export const buscarMissao = (id: string) => MISSOES.find((m) => m.id === id);

/** grupos de onde sai cada missão do dia (rodam em ordem; "trocar" pega a próxima do mesmo grupo) */
export const GRUPOS: { id: string; nome: string; ids: string[] }[] = [
  { id: "rapido", nome: "Treino rápido", ids: ["treino-7min", "abdomen-5min", "pernas-8min", "cardio-10min", "flexoes-20"] },
  { id: "cardio", nome: "Cardio", ids: ["corra-2km", "caminhada-20min"] },
  { id: "leve", nome: "Leve", ids: ["prancha-1min", "mobilidade-5min"] },
  { id: "habito", nome: "Hábito", ids: ["agua", "proteina"] }
];

/** registro guardado em fitbio:missoes */
export interface EstadoMissoes {
  inicio: string | null; // AAAA-MM-DD do dia 1 da jornada
  dias: Record<string, DiaMissoes>;
}
export interface DiaMissoes {
  trocas?: Record<string, string>; // grupo -> id da missão escolhida
  puladas?: string[];
  feitas?: { id: string; hora: string; seg?: number }[]; // missões de cronômetro
}

export const estadoVazio = (): EstadoMissoes => ({ inicio: null, dias: {} });

export function estadoValido(x: unknown): EstadoMissoes {
  if (!x || typeof x !== "object") return estadoVazio();
  const o = x as Partial<EstadoMissoes>;
  const inicio = typeof o.inicio === "string" && /^\d{4}-\d{2}-\d{2}$/.test(o.inicio) ? o.inicio : null;
  const dias: Record<string, DiaMissoes> = {};
  if (o.dias && typeof o.dias === "object")
    for (const [k, v] of Object.entries(o.dias)) {
      if (!/^\d{4}-\d{2}-\d{2}$/.test(k) || !v || typeof v !== "object") continue;
      const d = v as DiaMissoes;
      dias[k] = {
        trocas: d.trocas && typeof d.trocas === "object" ? Object.fromEntries(Object.entries(d.trocas).filter(([, id]) => typeof id === "string" && buscarMissao(id))) : undefined,
        puladas: Array.isArray(d.puladas) ? d.puladas.filter((id) => typeof id === "string") : undefined,
        feitas: Array.isArray(d.feitas) ? d.feitas.filter((f) => f && typeof f.id === "string" && typeof f.hora === "string") : undefined
      };
    }
  return { inicio, dias };
}

const diaNum = (d: string) => Math.floor(Date.parse(d + "T12:00:00Z") / 86400000);
export const dataLocal = (d: Date | string) => new Date(d).toLocaleDateString("sv-SE");

/** dia da jornada (1..66) em `hoje`; 0 se ainda não começou */
export function diaDaJornada(inicio: string | null, hoje: string): number {
  if (!inicio) return 0;
  return Math.max(1, diaNum(hoje) - diaNum(inicio) + 1);
}

/** missões de um dia: uma por grupo (com rodízio pelo dia da jornada) + o treino do plano quando houver */
export function missoesDoDia(st: EstadoMissoes, hoje: string, opts: { treinoNoPlano: boolean; temMetas: boolean }): Missao[] {
  const n = Math.max(1, diaDaJornada(st.inicio, hoje) || 1);
  const trocas = st.dias[hoje]?.trocas ?? {};
  const lista: Missao[] = [];
  if (opts.treinoNoPlano) lista.push(buscarMissao("treino-plano")!);
  for (const g of GRUPOS) {
    const ids = g.id === "habito" && !opts.temMetas ? ["agua"] : g.ids;
    const id = trocas[g.id] && ids.includes(trocas[g.id]) ? trocas[g.id] : ids[(n - 1) % ids.length];
    lista.push(buscarMissao(id)!);
  }
  return lista;
}

/** próxima missão do mesmo grupo (para "Trocar") */
export function trocarMissao(st: EstadoMissoes, hoje: string, missaoId: string, temMetas = true): EstadoMissoes {
  const g = GRUPOS.find((x) => x.ids.includes(missaoId));
  if (!g) return st;
  const ids = g.id === "habito" && !temMetas ? ["agua"] : g.ids;
  if (ids.length < 2) return st;
  const prox = ids[(ids.indexOf(missaoId) + 1) % ids.length];
  const d = st.dias[hoje] ?? {};
  return { ...st, dias: { ...st.dias, [hoje]: { ...d, trocas: { ...(d.trocas ?? {}), [g.id]: prox }, puladas: (d.puladas ?? []).filter((x) => x !== missaoId) } } };
}

export function pularMissao(st: EstadoMissoes, hoje: string, id: string, pular = true): EstadoMissoes {
  const d = st.dias[hoje] ?? {};
  const p = new Set(d.puladas ?? []);
  if (pular) p.add(id);
  else p.delete(id);
  return { ...st, dias: { ...st.dias, [hoje]: { ...d, puladas: [...p] } } };
}

export function marcarCronometro(st: EstadoMissoes, hoje: string, id: string, seg?: number, agora = new Date()): EstadoMissoes {
  const d = st.dias[hoje] ?? {};
  if ((d.feitas ?? []).some((f) => f.id === id)) return st;
  return { ...st, inicio: st.inicio ?? hoje, dias: { ...st.dias, [hoje]: { ...d, feitas: [...(d.feitas ?? []), { id, hora: agora.toISOString(), ...(seg ? { seg: Math.round(seg) } : {}) }], puladas: (d.puladas ?? []).filter((x) => x !== id) } } };
}

export function desmarcarCronometro(st: EstadoMissoes, hoje: string, id: string): EstadoMissoes {
  const d = st.dias[hoje];
  if (!d?.feitas) return st;
  return { ...st, dias: { ...st.dias, [hoje]: { ...d, feitas: d.feitas.filter((f) => f.id !== id) } } };
}

export const comecarJornada = (st: EstadoMissoes, hoje: string): EstadoMissoes => ({ ...st, inicio: hoje });

/** Rotina do treino guiado. O id `missao:<id>:<data>` é o que conta a missão como feita. */
export function rotinaDaMissao(m: Missao, hoje: string): Rotina {
  return { id: `missao:${m.id}:${hoje}`, nome: m.nome, descricao: m.descricao, itens: (m.itens ?? []).map((x) => ({ ...x })) };
}

const fezSerie = (s: Sessao) => (s.exercicios ?? []).some((e) => (e.series ?? []).some((x) => x.feita));

/** datas (AAAA-MM-DD) em que cada missão guiada foi concluída */
export function guiadasFeitas(historico: Sessao[]): Record<string, Set<string>> {
  const r: Record<string, Set<string>> = {};
  for (const s of historico) {
    if (!s.fim || !s.rotinaId?.startsWith("missao:") || !fezSerie(s)) continue;
    const id = s.rotinaId.split(":")[1];
    (r[id] ??= new Set()).add(dataLocal(s.fim));
  }
  return r;
}

export interface Contexto {
  historico: Sessao[];
  aguaOk: boolean; // meta de copos batida hoje
  proteinaOk: boolean;
  treinoPlanoFeito: boolean; // treino que não é missão/desafio concluído hoje
  agua?: number;
  metaCopos?: number;
  proteina?: number;
  metaProteina?: number;
}

/** "0 / 12 exercícios", "3 / 8 copos"… para a linha do card */
export function progressoTexto(m: Missao, s: Situacao, c: Contexto, segRodando = 0): { txt: string; pct: number } {
  const feita = s === "feita";
  if (m.tipo === "guiado") {
    const n = m.itens?.length ?? 0;
    const unico = n === 1 && m.itens![0];
    if (unico && /s$/.test(unico.reps)) {
      const tot = parseInt(unico.reps) || 0;
      return { txt: `${feita ? tot : 0} / ${tot} s`, pct: feita ? 100 : 0 };
    }
    if (unico) {
      const tot = unico.series * (parseInt(unico.reps) || 0);
      return { txt: `${feita ? tot : 0} / ${tot} reps`, pct: feita ? 100 : 0 };
    }
    return { txt: `${feita ? n : 0} / ${n} exercícios`, pct: feita ? 100 : 0 };
  }
  if (m.tipo === "cronometro") {
    if (m.distanciaKm) return { txt: feita ? `${m.distanciaKm} / ${m.distanciaKm} km` : segRodando ? `${fmtTempo(segRodando)} correndo` : `0 / ${m.distanciaKm} km`, pct: feita ? 100 : 0 };
    const alvo = m.alvoMin ?? 0;
    const min = feita ? alvo : Math.floor(segRodando / 60);
    return { txt: `${Math.min(min, alvo)} / ${alvo} min`, pct: alvo ? Math.min(100, (feita ? alvo : segRodando / 60) / alvo * 100) : 0 };
  }
  if (m.id === "agua" && c.metaCopos) {
    const a = c.agua ?? 0;
    return { txt: `${Math.min(a, c.metaCopos)} / ${c.metaCopos} copos`, pct: Math.min(100, (a / c.metaCopos) * 100) };
  }
  if (m.id === "proteina" && c.metaProteina) {
    const pr = Math.round(c.proteina ?? 0);
    return { txt: `${Math.min(pr, c.metaProteina)} / ${c.metaProteina} g`, pct: Math.min(100, (pr / c.metaProteina) * 100) };
  }
  return { txt: feita ? "feito" : "a fazer", pct: feita ? 100 : 0 };
}

/** dias seguidos cumpridos (conta até hoje, ou até ontem se hoje ainda não cumpriu) */
export function sequenciaDeDias(cumpridos: string[], hoje: string): number {
  const set = new Set(cumpridos);
  const txt = (n: number) => new Date(n * 86400000).toISOString().slice(0, 10);
  let d = diaNum(hoje);
  if (!set.has(txt(d))) d--;
  let n = 0;
  while (set.has(txt(d))) {
    n++;
    d--;
  }
  return n;
}

export type Situacao = "afazer" | "feita" | "pulada";

export function situacaoDe(m: Missao, st: EstadoMissoes, hoje: string, c: Contexto, guiadas = guiadasFeitas(c.historico)): Situacao {
  const feita =
    m.tipo === "guiado"
      ? !!guiadas[m.id]?.has(hoje)
      : m.tipo === "cronometro"
        ? !!st.dias[hoje]?.feitas?.some((f) => f.id === m.id)
        : m.id === "agua"
          ? c.aguaOk
          : m.id === "proteina"
            ? c.proteinaOk
            : c.treinoPlanoFeito;
  if (feita) return "feita";
  return st.dias[hoje]?.puladas?.includes(m.id) ? "pulada" : "afazer";
}

/** quantos dias seguidos (até hoje, ou até ontem se hoje ainda não fez) a missão foi feita — só cronômetro/guiado */
export function sequenciaDaMissao(id: string, st: EstadoMissoes, hoje: string, guiadas: Record<string, Set<string>>): number {
  const feitoEm = (d: string) => guiadas[id]?.has(d) || !!st.dias[d]?.feitas?.some((f) => f.id === id);
  let d = diaNum(hoje);
  const txt = (n: number) => new Date(n * 86400000).toISOString().slice(0, 10);
  if (!feitoEm(txt(d))) d--;
  let n = 0;
  while (feitoEm(txt(d)) && n < 400) {
    n++;
    d--;
  }
  return n;
}

/** dias da jornada em que fez pelo menos uma missão de movimento (guiada ou cronômetro) */
export function diasCumpridos(st: EstadoMissoes, historico: Sessao[], hoje: string): string[] {
  if (!st.inicio) return [];
  const g = guiadasFeitas(historico);
  const datas = new Set<string>();
  for (const s of Object.values(g)) for (const d of s) datas.add(d);
  for (const [d, v] of Object.entries(st.dias)) if (v.feitas?.length) datas.add(d);
  return [...datas].filter((d) => d >= st.inicio! && d <= hoje && diaNum(d) - diaNum(st.inicio!) < DIAS_JORNADA).sort();
}

/** XP das missões de cronômetro (os treinos guiados já ganham XP como treino): 20 cada, até 2 por dia */
export function xpMissoes(st: EstadoMissoes): { data: string; xp: number; desc: string }[] {
  const r: { data: string; xp: number; desc: string }[] = [];
  for (const [data, d] of Object.entries(st.dias))
    for (const f of (d.feitas ?? []).slice(0, 2)) {
      const m = buscarMissao(f.id);
      if (m) r.push({ data, xp: 20, desc: `Missão: ${m.nome}` });
    }
  return r;
}

export const fmtTempo = (seg: number) => {
  const s = Math.max(0, Math.floor(seg));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const ss = String(s % 60).padStart(2, "0");
  return h ? `${h}:${String(m).padStart(2, "0")}:${ss}` : `${m}:${ss}`;
};

/** resumo para o Personal (IA) */
export function missoesEmTexto(st: EstadoMissoes, hoje: string, lista: Missao[], c: Contexto): string {
  const n = diaDaJornada(st.inicio, hoje);
  const g = guiadasFeitas(c.historico);
  const linhas = lista.map((m) => `${m.nome} (${situacaoDe(m, st, hoje, c, g)})`);
  return `${n ? `Jornada 66 dias: dia ${Math.min(n, DIAS_JORNADA)}/${DIAS_JORNADA}, ${diasCumpridos(st, c.historico, hoje).length} dias cumpridos.` : "Jornada 66 dias ainda não começou."} Missões de hoje: ${linhas.join("; ")}.`;
}
