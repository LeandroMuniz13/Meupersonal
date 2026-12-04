/**
 * Calendário semanal: a pessoa muda em que dia da semana cai cada treino do plano.
 * Guarda só os dias (fitbio:agenda) junto com a "assinatura" do plano; se o plano mudar
 * (nova avaliação), a arrumação antiga é ignorada. Desenvolvido por Leandro Muniz.
 */
import type { Recomendacao } from "./perfil";

export const DIAS = ["Seg", "Ter", "Qua", "Qui", "Sex", "Sáb", "Dom"] as const;
export const NOME_DIA: Record<string, string> = { Seg: "Segunda", Ter: "Terça", Qua: "Quarta", Qui: "Quinta", Sex: "Sexta", Sáb: "Sábado", Dom: "Domingo" };

export interface AgendaSalva {
  base: string;
  dias: string[];
}

/** identifica o plano (rotinas na ordem); muda quando a avaliação gera outro plano */
export const assinatura = (rec: Pick<Recomendacao, "agenda">) => rec.agenda.map((a) => a.rotina.id).join("|");

export function agendaValida(rec: Pick<Recomendacao, "agenda">, s: AgendaSalva | null | undefined): s is AgendaSalva {
  if (!s || s.base !== assinatura(rec) || !Array.isArray(s.dias) || s.dias.length !== rec.agenda.length) return false;
  return s.dias.every((d) => (DIAS as readonly string[]).includes(d)) && new Set(s.dias).size === s.dias.length;
}

/** plano com os dias escolhidos pela pessoa, em ordem de segunda a domingo */
export function aplicarAgenda<R extends Pick<Recomendacao, "agenda">>(rec: R, s: AgendaSalva | null | undefined): R & { agenda: (R["agenda"][number] & { slot: number })[] } {
  const ok = agendaValida(rec, s);
  const agenda = rec.agenda
    .map((a, i) => ({ ...a, slot: i, dia: ok ? s.dias[i] : a.dia }))
    .sort((x, y) => DIAS.indexOf(x.dia as never) - DIAS.indexOf(y.dia as never));
  return { ...rec, agenda };
}

/** move o treino da posição `i` (na ordem do plano original) para `dia`; se já houver treino lá, eles trocam de dia */
export function moverTreino(rec: Pick<Recomendacao, "agenda">, s: AgendaSalva | null | undefined, i: number, dia: string): AgendaSalva {
  const dias = agendaValida(rec, s) ? [...s.dias] : rec.agenda.map((a) => a.dia);
  const outro = dias.indexOf(dia);
  if (outro >= 0) dias[outro] = dias[i];
  dias[i] = dia;
  return { base: assinatura(rec), dias };
}

/** avisos simples sobre a semana montada (mesmo treino em dias seguidos, muitos dias seguidos) */
export function avisosSemana(agenda: { dia: string; rotina: { id: string; nome: string } }[]): string[] {
  const porDia = new Map(agenda.map((a) => [a.dia, a.rotina]));
  const out: string[] = [];
  let seguidos = 0;
  let maior = 0;
  DIAS.forEach((d, k) => {
    const r = porDia.get(d);
    seguidos = r ? seguidos + 1 : 0;
    maior = Math.max(maior, seguidos);
    const amanha = porDia.get(DIAS[(k + 1) % 7]);
    if (r && amanha && amanha.id === r.id) out.push(`"${r.nome}" ficou em dias seguidos (${d} e ${DIAS[(k + 1) % 7]}): o músculo cresce no descanso, deixe 1 dia entre eles se puder.`);
  });
  if (maior >= 4 && agenda.length < 7) out.push(`São ${maior} dias de treino seguidos. Dá para fazer, mas um descanso no meio ajuda a render mais.`);
  return out;
}
