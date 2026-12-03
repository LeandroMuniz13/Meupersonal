import { distribuirMacros, type Metas } from "./nutricao";
import type { Perfil, Pesagem, Sessao } from "./types";
import { inicioSemana } from "./utils";

/** Alimentos e exercícios que a pessoa não pode ou não quer comer/fazer */
export interface Restricoes {
  /** termos livres (ex.: "camarão", "lactose", "amendoim") */
  alimentos: string[];
  /** ids de exercícios que não quer/não pode fazer */
  exercicios: string[];
  observacoes: string;
}
export const restricoesVazias: Restricoes = { alimentos: [], exercicios: [], observacoes: "" };

/** Ajuste de metas feito pela IA (ou manual) a partir da evolução real */
export interface AjusteMetas {
  kcal: number; // soma às kcal/dia
  proteina: number; // soma aos g de proteína/dia
  motivo: string;
  data: string; // AAAA-MM-DD
}

/** Fechamento de cada dia da dieta, para medir aderência */
export interface DiaResumo {
  data: string;
  feitas: number;
  total: number;
  agua: number; // copos
}

export function aplicarAjuste(m: Metas, a: AjusteMetas | null): Metas {
  if (!a || (!a.kcal && !a.proteina)) return m;
  // nunca abaixo do mínimo seguro da pessoa (1500 kcal homem / 1200 kcal mulher)
  const kcal = Math.max(m.piso ?? 1200, m.kcal + a.kcal);
  const base = m.peso && m.massaMagra ? distribuirMacros(kcal, m.peso, m.massaMagra) : { proteina: m.proteina, gordura: m.gordura, carbo: m.carbo };
  const proteina = Math.max(40, Math.min(base.proteina + a.proteina, Math.floor((kcal - base.gordura * 9 - 200) / 4)));
  const gordura = base.gordura;
  const carbo = Math.max(50, Math.round((kcal - proteina * 4 - gordura * 9) / 4));
  return { ...m, kcal, proteina, gordura, carbo, estrategia: `${m.estrategia} Ajuste do Personal: ${a.kcal >= 0 ? "+" : ""}${a.kcal} kcal (${a.motivo}).` };
}

export interface ResumoProgresso {
  pesoInicial: number | null;
  pesoAtual: number | null;
  /** kg por semana (negativo = perdendo); null se poucos dados */
  ritmoSemanal: number | null;
  semanasMedidas: number;
  treinosPorSemana: number[]; // últimas 4 semanas, da mais antiga para a atual
  treinosPlanejados: number;
  aderenciaDieta: number | null; // 0-100 nos últimos 14 dias registrados
  diasDieta: number;
  /** leitura automática: o que está acontecendo e o que falta */
  situacao: "sem-dados" | "no-ritmo" | "devagar" | "rapido" | "parado" | "contrario";
  leitura: string;
}

export function resumirProgresso(perfil: Perfil | null, pesagens: Pesagem[], historico: Sessao[], dieta: DiaResumo[]): ResumoProgresso {
  const pes = [...pesagens].sort((a, b) => a.data.localeCompare(b.data));
  const pesoInicial = pes[0]?.peso ?? perfil?.peso ?? null;
  const pesoAtual = pes.at(-1)?.peso ?? perfil?.peso ?? null;

  let ritmoSemanal: number | null = null;
  let semanasMedidas = 0;
  if (pes.length >= 2) {
    const ult = pes.filter((p) => Date.now() - new Date(p.data).getTime() <= 42 * 86400000);
    const base = ult.length >= 2 ? ult : pes;
    const dias = (new Date(base.at(-1)!.data).getTime() - new Date(base[0].data).getTime()) / 86400000;
    semanasMedidas = Math.round((dias / 7) * 10) / 10;
    if (dias >= 6) ritmoSemanal = Math.round(((base.at(-1)!.peso - base[0].peso) / (dias / 7)) * 100) / 100;
  }

  const ini = inicioSemana(new Date()).getTime();
  const treinosPorSemana = [3, 2, 1, 0].map((k) => {
    const a = ini - k * 7 * 86400000;
    return historico.filter((s) => s.fim && new Date(s.inicio).getTime() >= a && new Date(s.inicio).getTime() < a + 7 * 86400000).length;
  });
  const treinosPlanejados = perfil?.dias ?? 3;

  const recentes = [...dieta].sort((a, b) => b.data.localeCompare(a.data)).slice(0, 14);
  const total = recentes.reduce((s, d) => s + d.total, 0);
  const aderenciaDieta = total ? Math.round((recentes.reduce((s, d) => s + d.feitas, 0) / total) * 100) : null;

  let situacao: ResumoProgresso["situacao"] = "sem-dados";
  let leitura = "Poucos dados ainda: registre o peso 1–2 vezes por semana, treine e marque as refeições para o Personal ajustar o plano.";
  if (perfil && ritmoSemanal !== null) {
    const perder = perfil.objetivo === "emagrecer" || perfil.gordura > perfil.metaGordura;
    const ganhar = perfil.objetivo === "hipertrofia" && !perder;
    const alvo = perder ? -0.5 : ganhar ? 0.25 : 0; // kg/semana desejado
    const r = ritmoSemanal;
    if (perder) {
      if (r > 0.1) { situacao = "contrario"; leitura = `Objetivo é perder, mas o peso está subindo ${r.toLocaleString("pt-BR")} kg/semana: reduzir calorias e rever aderência.`; }
      else if (r > -0.2) { situacao = "parado"; leitura = "Peso praticamente parado: aumentar o déficit levemente (−150 a −250 kcal) ou o gasto (mais cardio/treinos)."; }
      else if (r < -1) { situacao = "rapido"; leitura = `Perdendo ${Math.abs(r).toLocaleString("pt-BR")} kg/semana: rápido demais, risco de perder músculo. Subir ~200 kcal.`; }
      else { situacao = "no-ritmo"; leitura = "Ritmo ótimo de perda de peso. Manter o plano."; }
    } else if (ganhar) {
      if (r < 0.05) { situacao = "devagar"; leitura = "Peso não está subindo: aumentar ~200–250 kcal e manter progressão de carga."; }
      else if (r > 0.6) { situacao = "rapido"; leitura = "Ganhando rápido demais (muita gordura junto): reduzir ~150–200 kcal."; }
      else { situacao = "no-ritmo"; leitura = "Ganho de peso no ritmo certo. Manter o plano."; }
    } else {
      situacao = Math.abs(r - alvo) <= 0.25 ? "no-ritmo" : r > 0 ? "contrario" : "devagar";
      leitura = situacao === "no-ritmo" ? "Peso estável, como planejado para manutenção/recomposição." : "Peso fugindo do planejado para manutenção: ajustar calorias em ~150 kcal.";
    }
  }
  const media = treinosPorSemana.slice(-3).reduce((s, n) => s + n, 0) / 3;
  if (perfil && media < treinosPlanejados - 1 && historico.length) leitura += ` Treinou em média ${media.toFixed(1)}×/semana (meta ${treinosPlanejados}×): ajustar a rotina para menos dias ou treinos mais curtos.`;
  if (aderenciaDieta !== null && aderenciaDieta < 70) leitura += ` Aderência à dieta em ${aderenciaDieta}%: simplificar o cardápio ou reduzir o número de refeições.`;

  return { pesoInicial, pesoAtual, ritmoSemanal, semanasMedidas, treinosPorSemana, treinosPlanejados, aderenciaDieta, diasDieta: recentes.length, situacao, leitura };
}
