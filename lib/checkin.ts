// Check-in semanal: resumo da semana que passou, escolha de UMA meta para a semana e o progresso dela.
// Puro (sem React/localStorage): tudo sai dos registros do app. Semanas ISO (seg–dom) no horário de Brasília.
// Desenvolvido por Leandro Muniz.
import type { DiaResumo } from "./progresso";
import type { DiaDieta, Pesagem, Sessao } from "./types";
import { dataLocal, semanaISO } from "./xp";

export type TipoMeta = "treinos" | "dieta" | "agua" | "pesagem" | "registro";

export interface MetaSemana {
  tipo: TipoMeta;
  alvo: number;
  texto: string; // ex.: "Treinar 4 vezes"
}

export interface ResumoSemana {
  semana: string; // id "AAAA-Www" da semana resumida
  inicio: string;
  fim: string;
  treinos: number;
  treinosMeta: number;
  diasDietaCompleta: number;
  diasComRegistro: number;
  diasAgua: number; // dias que bateu a meta de água
  pesagens: number;
  pesoMedio: number | null;
  pesoMedioAnterior: number | null;
  metaAnterior?: { meta: MetaSemana; atual: number; cumprida: boolean };
}

export interface CheckIn {
  semana: string; // semana EM QUE o check-in foi feito (a meta vale para ela)
  criado: string; // ISO
  resumo: ResumoSemana;
  meta: MetaSemana | null;
}

export interface DadosSemana {
  historico: Sessao[];
  dietaHist: DiaResumo[];
  dia: DiaDieta; // hoje (aberto)
  totalRefeicoes: number;
  pesagens: Pesagem[];
  metaCopos: number;
  treinosMeta: number;
}

const DIA_MS = 86400000;
const hojeBrt = () => dataLocal(new Date().toISOString());
const somaDias = (d: string, n: number) => new Date(Date.parse(`${d}T00:00:00Z`) + n * DIA_MS).toISOString().slice(0, 10);

/** dias do período (AAAA-MM-DD, inclusive) com dieta: histórico fechado + o dia aberto de hoje */
function diasDieta(d: DadosSemana, inicio: string, fim: string): DiaResumo[] {
  const lista = d.dietaHist.filter((x) => x.data >= inicio && x.data <= fim && x.data !== d.dia.data);
  if (d.dia.data >= inicio && d.dia.data <= fim) lista.push({ data: d.dia.data, feitas: d.dia.feitas.length, total: d.totalRefeicoes, agua: d.dia.agua });
  return lista;
}

/** contadores de um período */
export function contar(d: DadosSemana, inicio: string, fim: string) {
  const treinos = d.historico.filter((s) => s.fim && s.exercicios.some((e) => e.series.some((x) => x.feita))).filter((s) => {
    const dl = dataLocal(s.inicio);
    return dl >= inicio && dl <= fim;
  }).length;
  const dieta = diasDieta(d, inicio, fim);
  const pes = d.pesagens.filter((p) => {
    const dl = dataLocal(p.data);
    return dl >= inicio && dl <= fim;
  });
  return {
    treinos,
    diasDietaCompleta: dieta.filter((x) => x.total > 0 && x.feitas >= x.total).length,
    diasComRegistro: dieta.filter((x) => x.feitas > 0).length,
    diasAgua: dieta.filter((x) => x.agua >= d.metaCopos).length,
    pesagens: new Set(pes.map((p) => dataLocal(p.data))).size,
    pesoMedio: pes.length ? Math.round((pes.reduce((s, p) => s + p.peso, 0) / pes.length) * 10) / 10 : null
  };
}

/** resumo da semana anterior à semana de `hoje` */
export function resumoSemanaPassada(d: DadosSemana, checkins: CheckIn[], hoje = hojeBrt()): ResumoSemana {
  const atual = semanaISO(hoje);
  const passada = semanaISO(somaDias(atual.inicio, -7));
  const antes = semanaISO(somaDias(atual.inicio, -14));
  const c = contar(d, passada.inicio, passada.fim);
  const c0 = contar(d, antes.inicio, antes.fim);
  const ck = checkins.find((x) => x.semana === passada.id && x.meta);
  let metaAnterior: ResumoSemana["metaAnterior"];
  if (ck?.meta) {
    const atualMeta = valorMeta(ck.meta, d, passada.inicio, passada.fim);
    metaAnterior = { meta: ck.meta, atual: atualMeta, cumprida: atualMeta >= ck.meta.alvo };
  }
  return {
    semana: passada.id,
    inicio: passada.inicio,
    fim: passada.fim,
    treinos: c.treinos,
    treinosMeta: d.treinosMeta,
    diasDietaCompleta: c.diasDietaCompleta,
    diasComRegistro: c.diasComRegistro,
    diasAgua: c.diasAgua,
    pesagens: c.pesagens,
    pesoMedio: c.pesoMedio,
    pesoMedioAnterior: c0.pesoMedio,
    metaAnterior
  };
}

const plural = (n: number, s: string, p: string) => `${n} ${n === 1 ? s : p}`;

export function textoMeta(tipo: TipoMeta, alvo: number): string {
  switch (tipo) {
    case "treinos":
      return `Treinar ${plural(alvo, "vez", "vezes")}`;
    case "dieta":
      return `Seguir a dieta inteira em ${plural(alvo, "dia", "dias")}`;
    case "agua":
      return `Bater a meta de água em ${plural(alvo, "dia", "dias")}`;
    case "pesagem":
      return `Me pesar ${plural(alvo, "vez", "vezes")}`;
    case "registro":
      return `Registrar o que comi em ${plural(alvo, "dia", "dias")}`;
  }
}

/** 3–4 metas sugeridas a partir da semana passada: um passo acima do que a pessoa fez, sem exagero */
export function sugerirMetas(r: ResumoSemana): MetaSemana[] {
  const m = (tipo: TipoMeta, alvo: number): MetaSemana => ({ tipo, alvo, texto: textoMeta(tipo, alvo) });
  const lista: MetaSemana[] = [];
  lista.push(m("treinos", Math.max(1, Math.min(r.treinosMeta, Math.max(r.treinos + 1, Math.ceil(r.treinosMeta * 0.75))))));
  if (r.diasComRegistro < 5) lista.push(m("registro", Math.min(7, Math.max(3, r.diasComRegistro + 2))));
  else lista.push(m("dieta", Math.min(7, Math.max(3, r.diasDietaCompleta + 1))));
  lista.push(m("agua", Math.min(7, Math.max(3, r.diasAgua + 2))));
  if (r.pesagens < 2) lista.push(m("pesagem", 2));
  return lista;
}

/** valor atual de uma meta num período */
export function valorMeta(meta: MetaSemana, d: DadosSemana, inicio: string, fim: string): number {
  const c = contar(d, inicio, fim);
  return meta.tipo === "treinos" ? c.treinos : meta.tipo === "dieta" ? c.diasDietaCompleta : meta.tipo === "agua" ? c.diasAgua : meta.tipo === "pesagem" ? c.pesagens : c.diasComRegistro;
}

/** check-in da semana atual (se já feito) e o progresso da meta dela */
export function metaDaSemana(checkins: CheckIn[], d: DadosSemana, hoje = hojeBrt()) {
  const s = semanaISO(hoje);
  const ck = checkins.find((x) => x.semana === s.id) ?? null;
  if (!ck?.meta) return { checkin: ck, semana: s, progresso: null };
  const atual = valorMeta(ck.meta, d, s.inicio, s.fim);
  return { checkin: ck, semana: s, progresso: { atual, alvo: ck.meta.alvo, cumprida: atual >= ck.meta.alvo } };
}

/** o check-in aparece quando ainda não foi feito nesta semana e a pessoa já usava o app antes dela */
export function precisaCheckin(checkins: CheckIn[], d: DadosSemana, desde: string | null, hoje = hojeBrt()): boolean {
  const s = semanaISO(hoje);
  if (checkins.some((x) => x.semana === s.id)) return false;
  const inicioUso = desde ? dataLocal(desde) : "";
  const temHistorico = d.historico.some((x) => dataLocal(x.inicio) < s.inicio) || d.dietaHist.some((x) => x.data < s.inicio) || d.pesagens.some((p) => dataLocal(p.data) < s.inicio);
  return !!inicioUso && inicioUso < s.inicio && temHistorico;
}

/** frase curta sobre o peso médio para o resumo */
export function textoPeso(r: ResumoSemana): string {
  if (r.pesoMedio == null) return "Sem pesagem na semana";
  if (r.pesoMedioAnterior == null) return `Peso médio ${r.pesoMedio.toLocaleString("pt-BR")} kg`;
  const dif = Math.round((r.pesoMedio - r.pesoMedioAnterior) * 10) / 10;
  return `Peso médio ${r.pesoMedio.toLocaleString("pt-BR")} kg (${dif > 0 ? "+" : ""}${dif.toLocaleString("pt-BR")} kg)`;
}

/** texto do check-in para o Personal analisar */
export function textoCheckinParaIA(r: ResumoSemana, meta: MetaSemana | null): string {
  const partes = [
    `CHECK-IN SEMANAL (semana ${r.inicio.slice(8, 10)}/${r.inicio.slice(5, 7)} a ${r.fim.slice(8, 10)}/${r.fim.slice(5, 7)}):`,
    `treinos ${r.treinos}/${r.treinosMeta}`,
    `dieta completa em ${r.diasDietaCompleta} dias, registro em ${r.diasComRegistro} dias`,
    `água na meta em ${r.diasAgua} dias`,
    textoPeso(r).toLowerCase()
  ];
  if (r.metaAnterior) partes.push(`meta da semana passada "${r.metaAnterior.meta.texto}": ${r.metaAnterior.atual}/${r.metaAnterior.meta.alvo} ${r.metaAnterior.cumprida ? "(cumprida)" : "(não cumprida)"}`);
  partes.push(meta ? `minha meta desta semana: ${meta.texto}` : "não escolhi meta");
  return `${partes.join("; ")}. Analise em poucas frases o que foi bem e o que precisa melhorar e proponha UM ajuste concreto para a semana (se for mudar metas, rotina ou dieta, pergunte antes de aplicar).`;
}
