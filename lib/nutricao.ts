import type { DiaDieta, Perfil } from "./types";
import { normalizar } from "./utils";

/* ============ Calorias e macros ============ */

export interface Metas {
  tmb: number;
  gasto: number;
  kcal: number;
  ajustePct: number; // negativo = déficit
  proteina: number; // g
  gordura: number; // g
  carbo: number; // g
  agua: number; // ml
  estrategia: string;
  /** mínimo seguro de kcal para esta pessoa (por sexo; nunca abaixo disso, nem com ajuste) */
  piso?: number;
  /** base para redistribuir os macros quando há ajuste */
  peso?: number;
  massaMagra?: number;
}

/**
 * Proteína, gordura e carboidrato que SEMPRE cabem nas calorias (proteína×4 + gordura×9 + carbo×4 ≤ kcal):
 * gordura entre 25% e 35% das kcal (mira 0,5 g/kg, mas nunca passa de 35% — em pesos altos o g/kg estouraria);
 * proteína = mín(2 g/kg, 2,6 g/kg de massa magra), cedendo se não couber; carboidrato = o resto, no mínimo 50 g.
 * Vale para qualquer kcal ≥ 1.000 (o app nunca usa menos de 1.200).
 */
export function distribuirMacros(kcal: number, peso: number, massaMagra: number) {
  const gordura = Math.round(Math.min(0.35 * kcal, Math.max(0.25 * kcal, 0.5 * peso * 9)) / 9);
  const carboMin = 50;
  const tetoProteina = Math.floor((kcal - gordura * 9 - carboMin * 4) / 4);
  const proteina = Math.max(0, Math.min(Math.round(Math.min(2 * peso, 2.6 * massaMagra)), tetoProteina));
  const carbo = Math.floor((kcal - proteina * 4 - gordura * 9) / 4);
  return { proteina, gordura, carbo };
}

const fatorAtividade: Record<number, number> = { 2: 1.375, 3: 1.45, 4: 1.5, 5: 1.6, 6: 1.7 };

/** Taxa metabólica basal (Mifflin-St Jeor) */
export function calcularTmb(p: Pick<Perfil, "peso" | "altura" | "idade" | "sexo">) {
  return 10 * p.peso + 6.25 * p.altura - 5 * p.idade + (p.sexo === "M" ? 5 : -161);
}

export function calcularMetas(p: Perfil): Metas {
  const tmb = calcularTmb(p);
  const gasto = tmb * (fatorAtividade[p.dias] ?? 1.45);
  const acimaDaMeta = p.gordura > p.metaGordura;
  const esperado = pesoEsperado(p);
  // com peso esperado, é ele que diz se a pessoa quer perder peso
  const querPerder = esperado ? esperado < p.peso - 0.5 : acimaDaMeta;
  const muitaGordura = p.gordura >= (p.sexo === "F" ? 36 : 28);

  let ajustePct = 0;
  let estrategia = "Manutenção: comer o que você gasta, focando em qualidade e proteína.";
  if (p.idade < 18) {
    // adolescente: corpo em crescimento, as fórmulas e pisos de adulto não valem — sem déficit automático
    estrategia =
      "Menor de 18 anos: o app não aplica déficit nem superávit, só manutenção com alimentação equilibrada. Qualquer dieta para perder ou ganhar peso deve ser acompanhada por médico ou nutricionista, com um responsável.";
  } else if (p.objetivo === "emagrecer") {
    if (querPerder) {
      ajustePct = muitaGordura ? -25 : -20;
      estrategia = `Déficit de ${-ajustePct}%: perda de gordura constante preservando os músculos.`;
    } else {
      estrategia = esperado
        ? `Seu peso esperado (${esperado.toLocaleString("pt-BR")} kg) não pede perder peso, então o app manteve as calorias em manutenção.`
        : `Você já está na sua meta de gordura (~${p.metaGordura}%), então o app manteve as calorias em manutenção. Para seguir secando, peça ao Personal uma meta menor.`;
    }
  } else if (p.objetivo === "hipertrofia") {
    ajustePct = muitaGordura ? -10 : p.gordura > (p.sexo === "F" ? 28 : 20) ? 0 : 10;
    // peso esperado manda: quer ganhar peso → superávit; não quer perder → nada de déficit
    if (esperado && esperado > p.peso + 0.5) ajustePct = muitaGordura ? 5 : 10;
    else if (esperado && !querPerder) ajustePct = Math.max(0, ajustePct);
    estrategia =
      ajustePct > 0
        ? `Superávit leve de ${ajustePct}%: ganhar músculo com o mínimo de gordura${esperado ? ` rumo aos ${esperado.toLocaleString("pt-BR")} kg esperados` : ""}.`
        : ajustePct < 0
          ? "Recomposição: déficit leve de 10% porque a gordura está alta; o treino constrói músculo enquanto seca."
          : "Recomposição: manutenção com proteína alta para trocar gordura por músculo (a gordura atual não pede superávit).";
  } else if (p.objetivo === "forca" || p.objetivo === "skills") {
    // força e skills dependem de recuperação: nada de déficit escondido
    estrategia = acimaDaMeta
      ? "Manutenção para render nos treinos de força/skills. Se também quiser perder gordura, escolha o objetivo 'Perder gordura' na avaliação."
      : "Manutenção para render e recuperar bem nos treinos de força/skills.";
  } else if (acimaDaMeta) {
    ajustePct = -10;
    estrategia = "Déficit leve de 10%: reduzir gordura aos poucos sem perder disposição nos treinos.";
  }

  const piso = p.sexo === "F" ? 1200 : 1500;
  const kcal = Math.max(piso, Math.round((gasto * (1 + ajustePct / 100)) / 10) * 10);
  const massaMagra = p.peso * (1 - p.gordura / 100);
  const { proteina, gordura, carbo } = distribuirMacros(kcal, p.peso, massaMagra);

  return {
    tmb: Math.round(tmb),
    gasto: Math.round(gasto),
    kcal,
    ajustePct,
    proteina,
    gordura,
    carbo,
    agua: Math.min(4500, Math.round((p.peso * 35) / 250) * 250),
    estrategia,
    piso,
    peso: p.peso,
    massaMagra
  };
}

/* ============ Projeção de evolução ============ */

export interface Marco {
  semana: number;
  peso: number;
  gordura: number;
}

export interface Projecao {
  massaMagra: number;
  pesoMeta: number;
  /** true quando o peso-alvo veio do "peso esperado" da pessoa */
  esperado: boolean;
  /** % de gordura estimado no peso-alvo (mesma massa magra) */
  gorduraMeta: number;
  perder: number;
  /** kg a ganhar até o peso esperado (0 se não for ganho) */
  ganhar: number;
  ritmo: number; // kg/semana
  semanas: number;
  dataMeta: string | null;
  marcos: Marco[];
}

/** peso esperado válido escolhido pela pessoa (ou null) */
export function pesoEsperado(p: Pick<Perfil, "pesoMeta">): number | null {
  const v = Number(p.pesoMeta);
  return Number.isFinite(v) && v >= 35 && v <= 250 ? Math.round(v * 10) / 10 : null;
}

export function projetar(p: Perfil, metas: Metas): Projecao {
  const massaMagra = p.peso * (1 - p.gordura / 100);
  const esperado = pesoEsperado(p);
  const pesoMeta = esperado ?? massaMagra / (1 - p.metaGordura / 100);
  const perder = Math.max(0, p.peso - pesoMeta);
  // Ritmo pelo déficit real (≈7.700 kcal por kg de gordura, aproximação linear), sem mínimo artificial;
  // teto de 1% do peso por semana (ou 1 kg): perder mais rápido que isso custa músculo
  const deficit = metas.gasto - metas.kcal;
  const teto = Math.min(1, 0.01 * p.peso);
  const ritmo = deficit > 0 ? Math.round(Math.min(teto, (deficit * 7) / 7700) * 100) / 100 : 0;
  // déficit pequeno demais (< 0,1 kg/semana) não vira promessa de data
  // ganho de peso (peso esperado acima do atual): ritmo pelo superávit, com teto de 0,25 kg/semana
  const ganhar = Math.max(0, pesoMeta - p.peso);
  const superavit = metas.kcal - metas.gasto;
  const ritmoGanho = ganhar > 0.5 && superavit > 0 ? Math.round(Math.max(0.1, Math.min(0.25, (superavit * 7) / 7700)) * 100) / 100 : 0;
  const semanas = perder > 0.5 && ritmo >= 0.1 ? Math.ceil(perder / ritmo) : ritmoGanho ? Math.ceil(ganhar / ritmoGanho) : 0;
  const passo = ritmoGanho ? ritmoGanho : -ritmo;

  const pontos = new Set([4, 8, 12, 16, 24, 36, 52].filter((s) => s < semanas));
  if (semanas) pontos.add(semanas);
  const marcos = [...pontos]
    .sort((a, b) => a - b)
    .map((s) => {
      const peso = passo >= 0 ? Math.min(pesoMeta, p.peso + passo * s) : Math.max(pesoMeta, p.peso + passo * s);
      return { semana: s, peso: Math.round(peso * 10) / 10, gordura: Math.round(((peso - massaMagra) / peso) * 1000) / 10 };
    });

  const inicio = Number.isFinite(new Date(p.data).getTime()) ? new Date(p.data) : new Date();
  const dataMeta = semanas ? new Date(inicio.getTime() + semanas * 7 * 86400000).toISOString() : null;
  return {
    massaMagra: Math.round(massaMagra * 10) / 10,
    pesoMeta: Math.round(pesoMeta * 10) / 10,
    esperado: !!esperado,
    gorduraMeta: esperado ? Math.max(3, Math.round(((pesoMeta - massaMagra) / pesoMeta) * 1000) / 10) : p.metaGordura,
    perder: Math.round(perder * 10) / 10,
    ganhar: Math.round(ganhar * 10) / 10,
    ritmo: ritmoGanho || Math.round(ritmo * 100) / 100,
    semanas,
    dataMeta,
    marcos
  };
}

/* ============ Cardápio ============ */

interface Alimento {
  nome: string;
  un: "g" | "un" | "fatia";
  kcal: number; // por 100 g ou por unidade
  p: number;
  c: number;
  g: number;
}

const A: Record<string, Alimento> = {
  ovo: { nome: "Ovo (cozido ou mexido)", un: "un", kcal: 70, p: 6, c: 0.5, g: 5 },
  pao: { nome: "Pão integral", un: "fatia", kcal: 70, p: 3.5, c: 12, g: 1 },
  banana: { nome: "Banana", un: "un", kcal: 90, p: 1, c: 23, g: 0.3 },
  maca: { nome: "Maçã ou pera", un: "un", kcal: 70, p: 0.3, c: 19, g: 0.2 },
  iogurte: { nome: "Iogurte natural desnatado", un: "g", kcal: 45, p: 4.5, c: 6, g: 0.3 },
  aveia: { nome: "Aveia em flocos", un: "g", kcal: 390, p: 14, c: 66, g: 7 },
  castanha: { nome: "Castanhas ou amendoim", un: "g", kcal: 620, p: 18, c: 16, g: 55 },
  queijo: { nome: "Queijo branco (minas)", un: "g", kcal: 260, p: 17, c: 3, g: 20 },
  whey: { nome: "Whey protein", un: "g", kcal: 400, p: 80, c: 8, g: 6 },
  arroz: { nome: "Arroz (cozido)", un: "g", kcal: 130, p: 2.5, c: 28, g: 0.3 },
  feijao: { nome: "Feijão (cozido)", un: "g", kcal: 77, p: 4.8, c: 14, g: 0.5 },
  frango: { nome: "Frango grelhado", un: "g", kcal: 165, p: 31, c: 0, g: 3.6 },
  patinho: { nome: "Carne magra (patinho)", un: "g", kcal: 200, p: 30, c: 0, g: 8 },
  peixe: { nome: "Peixe (tilápia/merluza)", un: "g", kcal: 130, p: 26, c: 0, g: 2.7 },
  batata: { nome: "Batata-doce (cozida)", un: "g", kcal: 86, p: 1.6, c: 20, g: 0.1 },
  legumes: { nome: "Legumes cozidos", un: "g", kcal: 35, p: 2, c: 7, g: 0.2 },
  azeite: { nome: "Azeite", un: "g", kcal: 884, p: 0, c: 0, g: 100 },
  tapioca: { nome: "Tapioca (goma)", un: "g", kcal: 340, p: 0, c: 85, g: 0 },
  tofu: { nome: "Tofu firme", un: "g", kcal: 145, p: 15, c: 3, g: 8 }
};

/* ============ Preferências (questionário da dieta) ============ */

export interface PreferenciasDieta {
  tipo: "onivoro" | "vegetariano" | "vegano";
  /** ids de EVITAR: ovo, leite, gluten, peixe, carne, frango, castanha, feijao */
  evita: string[];
  refeicoes: 3 | 4 | 5;
  whey: boolean;
  /** termos livres que a pessoa não come (ex.: "camarão") */
  naoComo?: string[];
}

export const evitaOpcoes: { id: string; label: string }[] = [
  { id: "leite", label: "Leite e derivados (lactose)" },
  { id: "gluten", label: "Glúten (pão, aveia)" },
  { id: "ovo", label: "Ovo" },
  { id: "peixe", label: "Peixe" },
  { id: "frango", label: "Frango" },
  { id: "carne", label: "Carne vermelha" },
  { id: "castanha", label: "Castanhas e amendoim" },
  { id: "feijao", label: "Feijão" }
];

export const prefPadrao: PreferenciasDieta = { tipo: "onivoro", evita: [], refeicoes: 5, whey: true };

/** categorias de cada alimento, usadas para respeitar o que a pessoa evita */
const TAGS: Record<string, string[]> = {
  ovo: ["ovo"],
  pao: ["gluten"],
  aveia: ["gluten"],
  iogurte: ["leite"],
  queijo: ["leite"],
  whey: ["leite"],
  castanha: ["castanha"],
  frango: ["frango"],
  patinho: ["carne"],
  peixe: ["peixe"],
  feijao: ["feijao"]
};

/** termos livres que bloqueiam um grupo inteiro; "queijo" sozinho NÃO bloqueia leite/iogurte */
const GRUPO_POR_TERMO: Record<string, string> = {
  lactose: "leite",
  laticinio: "leite",
  laticinios: "leite",
  "leite e derivados": "leite",
  gluten: "gluten",
  trigo: "gluten",
  amendoim: "castanha",
  castanha: "castanha",
  castanhas: "castanha",
  nozes: "castanha",
  "carne vermelha": "carne",
  "carne de boi": "carne"
};

const escapar = (t: string) => t.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/** procura o termo como palavra inteira, aceitando plural simples ("ovos" bloqueia "ovo", "ovo" bloqueia "ovos") */
export function contemTermo(textoNormalizado: string, termo: string): boolean {
  const raizes = [termo, termo.replace(/s$/, ""), termo.replace(/es$/, "")].filter((r) => r.length >= 2);
  return raizes.some((r) => new RegExp(`(^|[^a-z0-9])${escapar(r)}(s|es)?($|[^a-z0-9])`).test(textoNormalizado));
}

function bloqueados(pref: PreferenciasDieta): Set<string> {
  const b = new Set(pref.evita);
  if (pref.tipo !== "onivoro") ["frango", "carne", "peixe"].forEach((x) => b.add(x));
  if (pref.tipo === "vegano") ["ovo", "leite"].forEach((x) => b.add(x));
  return b;
}

type ItemBase = [chave: string, qtd: number, escala: boolean];

interface Refeicao {
  id: string;
  nome: string;
  hora: string;
  pct: number;
  opcoes: { titulo: string; itens: ItemBase[]; livre?: string }[];
}

const refeicoes: Refeicao[] = [
  {
    id: "cafe",
    nome: "Café da manhã",
    hora: "07:00",
    pct: 0.25,
    opcoes: [
      { titulo: "Ovos e pão", itens: [["ovo", 2, true], ["pao", 2, true], ["banana", 1, false]], livre: "Café ou chá sem açúcar" },
      { titulo: "Iogurte com aveia", itens: [["iogurte", 170, false], ["aveia", 30, true], ["banana", 1, false], ["whey", 15, true]] },
      { titulo: "Tapioca com ovo", itens: [["tapioca", 40, true], ["ovo", 2, true], ["banana", 1, false]] },
      { titulo: "Tapioca com banana e castanhas", itens: [["tapioca", 40, true], ["banana", 1, false], ["castanha", 15, true]] },
      { titulo: "Tapioca com banana", itens: [["tapioca", 50, true], ["banana", 2, false]] }
    ]
  },
  {
    id: "lanche1",
    nome: "Lanche da manhã",
    hora: "10:00",
    pct: 0.1,
    opcoes: [
      { titulo: "Fruta e castanhas", itens: [["maca", 1, false], ["castanha", 15, true]] },
      { titulo: "Queijo e fruta", itens: [["queijo", 40, true], ["maca", 1, false]] },
      { titulo: "Frutas", itens: [["maca", 1, true], ["banana", 1, true]] }
    ]
  },
  {
    id: "almoco",
    nome: "Almoço",
    hora: "12:30",
    pct: 0.3,
    opcoes: [
      { titulo: "Prato brasileiro", itens: [["arroz", 100, true], ["feijao", 80, true], ["frango", 120, true], ["azeite", 5, false]], livre: "Salada verde à vontade" },
      { titulo: "Carne com batata-doce", itens: [["batata", 150, true], ["patinho", 120, true], ["legumes", 150, false], ["azeite", 5, false]], livre: "Salada verde à vontade" },
      { titulo: "Peixe com arroz", itens: [["arroz", 100, true], ["peixe", 150, true], ["legumes", 150, false], ["azeite", 5, false]], livre: "Salada verde à vontade" },
      { titulo: "Arroz, feijão e ovos", itens: [["arroz", 100, true], ["feijao", 80, true], ["ovo", 2, true], ["legumes", 150, false]], livre: "Salada verde à vontade" },
      { titulo: "Arroz, feijão e tofu", itens: [["arroz", 100, true], ["feijao", 80, true], ["tofu", 120, true], ["azeite", 5, false]], livre: "Salada verde à vontade" },
      { titulo: "Tofu com batata-doce", itens: [["batata", 150, true], ["tofu", 150, true], ["legumes", 150, false], ["azeite", 5, false]], livre: "Salada verde à vontade" }
    ]
  },
  {
    id: "lanche2",
    nome: "Lanche da tarde",
    hora: "16:00",
    pct: 0.15,
    opcoes: [
      { titulo: "Iogurte proteico", itens: [["iogurte", 170, false], ["aveia", 20, true], ["whey", 20, true]] },
      { titulo: "Sanduíche leve", itens: [["pao", 2, true], ["queijo", 40, true]] },
      { titulo: "Fruta e castanhas", itens: [["banana", 1, false], ["castanha", 20, true]] },
      { titulo: "Frutas", itens: [["maca", 1, true], ["banana", 1, true]] }
    ]
  },
  {
    id: "jantar",
    nome: "Jantar",
    hora: "19:30",
    pct: 0.2,
    opcoes: [
      { titulo: "Peixe com legumes", itens: [["peixe", 150, true], ["batata", 100, true], ["legumes", 200, false], ["azeite", 5, false]] },
      { titulo: "Omelete com arroz", itens: [["ovo", 3, true], ["arroz", 80, true], ["legumes", 150, false]], livre: "Salada verde à vontade" },
      { titulo: "Frango com batata-doce", itens: [["frango", 150, true], ["batata", 100, true], ["legumes", 200, false]] },
      { titulo: "Arroz, feijão e tofu", itens: [["arroz", 80, true], ["feijao", 80, true], ["tofu", 120, true], ["legumes", 150, false]] },
      { titulo: "Tofu com batata-doce", itens: [["batata", 150, true], ["tofu", 150, true], ["legumes", 200, false]] }
    ]
  }
];

function valores(a: Alimento, qtd: number) {
  const f = a.un === "g" ? qtd / 100 : qtd;
  return { kcal: a.kcal * f, p: a.p * f, c: a.c * f, g: a.g * f };
}

function arredondar(a: Alimento, qtd: number) {
  if (a.un === "g") return Math.max(a.kcal > 500 ? 5 : 10, Math.round(qtd / (a.kcal > 500 ? 5 : 10)) * (a.kcal > 500 ? 5 : 10));
  return Math.max(1, Math.round(qtd));
}

export interface ItemCardapio {
  nome: string;
  qtd: string;
  kcal: number;
}

export interface RefeicaoCardapio {
  id: string;
  nome: string;
  hora: string;
  alvo: number;
  opcoes: { titulo: string; itens: ItemCardapio[]; livre?: string; kcal: number; proteina: number }[];
}

/** fatia do dia de cada refeição conforme o nº de refeições escolhido */
const DIVISAO: Record<3 | 4 | 5, Record<string, number>> = {
  3: { cafe: 0.3, almoco: 0.4, jantar: 0.3 },
  4: { cafe: 0.27, almoco: 0.33, lanche2: 0.15, jantar: 0.25 },
  5: { cafe: 0.25, lanche1: 0.1, almoco: 0.3, lanche2: 0.15, jantar: 0.2 }
};

/**
 * Opção que a pessoa está vendo/comendo numa refeição: a montada pelo Personal entra como opção 0
 * da lista e o índice escolhido é limitado ao tamanho da lista. Usada pela tela, pelo consumo e pela IA.
 */
export function opcaoEscolhida(r: RefeicaoCardapio, dia: Pick<DiaDieta, "variantes" | "personalizadas">) {
  const pers = dia.personalizadas?.[r.id];
  const lista = pers ? [{ ...pers }, ...r.opcoes] : r.opcoes;
  const v = Math.max(0, Math.min(dia.variantes[r.id] ?? 0, lista.length - 1));
  return { lista, v, op: lista[v] as (typeof lista)[number] | undefined, pers: !!pers && v === 0 };
}

/** ids das refeições do cardápio para um nº de refeições (3, 4 ou 5) */
export function idsRefeicoes(n: number | undefined): string[] {
  const k = (n === 3 || n === 4 ? n : 5) as 3 | 4 | 5;
  return Object.keys(DIVISAO[k]);
}

export function montarCardapio(kcalDia: number, pref: PreferenciasDieta = prefPadrao): RefeicaoCardapio[] {
  const bloq = bloqueados(pref);
  const termos = (pref.naoComo ?? []).map((t) => normalizar(t).trim()).filter(Boolean);
  // termos livres que equivalem a um grupo inteiro (ex.: "lactose" = todos os laticínios)
  termos.forEach((t) => GRUPO_POR_TERMO[t] && bloq.add(GRUPO_POR_TERMO[t]));
  const proibido = (op: { titulo: string; itens: [string, number, boolean?][] | readonly (readonly [string, number, boolean?])[] }) => {
    const texto = normalizar(op.titulo + " " + op.itens.map(([k]) => A[k]?.nome ?? k).join(" "));
    return termos.some((t) => contemTermo(texto, t));
  };
  const divisao = DIVISAO[pref.refeicoes] ?? DIVISAO[5];
  return refeicoes.filter((r) => divisao[r.id] !== undefined).map((r) => {
    const alvo = Math.round((kcalDia * divisao[r.id]) / 10) * 10;
    const permitidas = r.opcoes
      .map((op) => ({ ...op, itens: pref.whey ? op.itens : op.itens.filter((i) => i[0] !== "whey") }))
      .filter((op) => op.itens.every(([k]) => !(TAGS[k] ?? []).some((t) => bloq.has(t))) && !proibido(op));
    // se tudo foi bloqueado, cai na primeira opção sem restrição de grupo (frutas ou tapioca)
    const opcoes = permitidas.length ? permitidas : r.opcoes.filter((o) => o.itens.every(([k]) => !TAGS[k]) && !proibido(o)).slice(0, 1);
    return {
      id: r.id,
      nome: r.nome,
      hora: r.hora,
      alvo,
      opcoes: (opcoes.length ? opcoes : r.opcoes.slice(0, 1)).map((op) => {
        const fixo = op.itens.filter((i) => !i.at(2)).reduce((s, [k, q]) => s + valores(A[k], q).kcal, 0);
        const escalavel = op.itens.filter((i) => i.at(2)).reduce((s, [k, q]) => s + valores(A[k], q).kcal, 0);
        const fator = escalavel ? Math.min(2.5, Math.max(0.4, (alvo - fixo) / escalavel)) : 1;
        let kcal = 0;
        let proteina = 0;
        const itens = op.itens.map(([k, q, esc]) => {
          const a = A[k];
          const qtd = arredondar(a, esc ? q * fator : q);
          const v = valores(a, qtd);
          kcal += v.kcal;
          proteina += v.p;
          const unidade = a.un === "g" ? `${qtd} g` : a.un === "fatia" ? `${qtd} ${qtd > 1 ? "fatias" : "fatia"}` : `${qtd} un`;
          return { nome: a.nome, qtd: unidade, kcal: Math.round(v.kcal) };
        });
        return { titulo: op.titulo, itens, livre: op.livre, kcal: Math.round(kcal), proteina: Math.round(proteina) };
      })
    };
  });
}

export const dicasDieta = [
  "Coloque uma fonte de proteína em todas as refeições: ela segura a fome e protege os músculos.",
  "Metade do prato de verduras e legumes: muito volume e poucas calorias.",
  "Evite calorias líquidas (refrigerante, suco, álcool). Prefira água, café e chá sem açúcar.",
  "Durma 7–8 horas: dormir pouco aumenta a fome e atrapalha a perda de gordura.",
  "Regra 80/20: siga o plano em 80% das refeições e aproveite a vida no resto, sem culpa.",
  "Pese-se 1–2 vezes por semana, em jejum, e olhe a média — o peso oscila de um dia para o outro."
];
