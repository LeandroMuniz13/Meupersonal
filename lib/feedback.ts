// "Verdade na cara": detecta quando o dia (ou a semana) saiu muito do plano e libera UMA chamada de atenção
// do Personal, no máximo a cada 18 h, para não virar sermão repetitivo.
import { montarCardapio, opcaoEscolhida, type Metas, type PreferenciasDieta } from "./nutricao";
import type { ResumoProgresso } from "./progresso";
import type { DiaDieta, Perfil } from "./types";

export type TomPersonal = "direto" | "leve";
export const INTERVALO_PUXAO_H = 18;

export interface Consumo {
  kcal: number;
  proteina: number;
  feitas: number;
  total: number;
  /** quantas coisas comeu fora do cardápio (já somadas em kcal e proteína) */
  extras?: number;
}

/** kcal e proteína das refeições marcadas como feitas hoje (opção escolhida ou montada pelo Personal) */
export function consumoHoje(dia: DiaDieta, metas: Metas | null, pref: PreferenciasDieta | null): Consumo | null {
  if (!metas) return null;
  const cardapio = montarCardapio(metas.kcal, pref ?? undefined);
  let kcal = 0;
  let proteina = 0;
  let feitas = 0;
  for (const r of cardapio) {
    if (!dia.feitas.includes(r.id)) continue;
    const escolhida = opcaoEscolhida(r, dia).op;
    if (!escolhida) continue;
    kcal += escolhida.kcal;
    proteina += escolhida.proteina;
    feitas++;
  }
  // o que comeu fora do cardápio também conta no total do dia
  for (const x of dia.extras ?? []) {
    kcal += x.kcal;
    proteina += x.proteina;
  }
  return { kcal: Math.round(kcal), proteina: Math.round(proteina), feitas, total: cardapio.length, extras: (dia.extras ?? []).length };
}

export interface Desvio {
  tipo: "excesso" | "muito-pouco" | "pouca-proteina" | "fugindo";
  fatos: string;
}

/**
 * Desvios que merecem cobrança (do mais grave para o mais leve). `hora` = hora local (0–23).
 * Comer pouco só é cobrado à noite e se a pessoa está registrando (pelo menos 1 refeição marcada),
 * para não confundir "não registrou" com "não comeu".
 */
export function detectarDesvio(c: Consumo | null, metas: Metas | null, hora: number, progresso?: ResumoProgresso | null): Desvio | null {
  if (c && metas) {
    const pct = Math.round((c.kcal / metas.kcal) * 100);
    if (c.kcal > metas.kcal * 1.15 && c.kcal - metas.kcal >= 250)
      return { tipo: "excesso", fatos: `já comeu ~${c.kcal} kcal hoje, ${pct}% da meta de ${metas.kcal} kcal (${c.kcal - metas.kcal} kcal acima)` };
    if (hora >= 19 && c.feitas >= 1 && c.kcal < metas.kcal * 0.55)
      return { tipo: "muito-pouco", fatos: `já são ${hora}h e comeu só ~${c.kcal} kcal hoje, ${pct}% da meta de ${metas.kcal} kcal (${c.feitas} de ${c.total} refeições)` };
    if (hora >= 19 && c.feitas >= 2 && c.proteina < metas.proteina * 0.5)
      return { tipo: "pouca-proteina", fatos: `já são ${hora}h e comeu só ~${c.proteina} g de proteína hoje, de uma meta de ${metas.proteina} g` };
  }
  if (progresso && progresso.aderenciaDieta !== null && progresso.diasDieta >= 5 && progresso.aderenciaDieta < 50)
    return { tipo: "fugindo", fatos: `seguiu só ${progresso.aderenciaDieta}% da dieta nos últimos ${progresso.diasDieta} dias registrados` };
  return null;
}

export function puxaoLiberado(ultimo: string | undefined | null, agora = Date.now()): boolean {
  if (!ultimo) return true;
  const t = Date.parse(ultimo);
  return !Number.isFinite(t) || agora - t >= INTERVALO_PUXAO_H * 3600_000;
}

/** quem nunca deve receber a versão dura (menor de idade) */
export function podeSerDuro(perfil: Perfil | null): boolean {
  return !perfil || perfil.idade >= 18;
}

/** linha anexada ao resultado da ferramenta quando há desvio e a cobrança está liberada */
export function textoChamada(d: Desvio, tom: TomPersonal, perfil: Perfil | null): string {
  const duro = tom === "direto" && podeSerDuro(perfil);
  return `CHAMADA DE ATENÇÃO LIBERADA (${d.tipo}): a pessoa ${d.fatos}. Depois de confirmar o registro, faça ${duro ? "a cobrança no estilo VERDADE NA CARA" : "um alerta firme mas gentil"} (regra CHAMADA DE ATENÇÃO), uma vez só.`;
}
