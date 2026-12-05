// Cálculo de XP, níveis, sequência, semana e conquistas da gamificação.
// Puro: sem React e sem localStorage. Tudo é recalculado a partir dos registros (ver BRIEF-GAMIFICACAO.md),
// então marcar/desmarcar algo nunca acumula XP "fantasma".
import type { Conquista, EntradaXP, EventoXP, ResumoXP, TipoXP } from "./xp-tipos";

const DIA_MS = 86400000;
const FUSO_MS = 3 * 3600000; // Brasília, UTC−3 (sem horário de verão)

/** Converte ISO em data local de Brasília (AAAA-MM-DD). Datas já em AAAA-MM-DD voltam como estão; inválidas viram "". */
export function dataLocal(iso: string): string {
  if (typeof iso !== "string") return "";
  if (/^\d{4}-\d{2}-\d{2}$/.test(iso)) return iso;
  const t = Date.parse(iso);
  if (!Number.isFinite(t)) return "";
  return new Date(t - FUSO_MS).toISOString().slice(0, 10);
}

const diaNum = (d: string) => Math.round(Date.parse(`${d}T00:00:00Z`) / DIA_MS);
const numDia = (n: number) => new Date(n * DIA_MS).toISOString().slice(0, 10);

/** Semana ISO (segunda a domingo) do dia AAAA-MM-DD: id "AAAA-Www", início (segunda) e fim (domingo). */
export function semanaISO(data: string): { id: string; inicio: string; fim: string } {
  const n = diaNum(data);
  const dow = (new Date(n * DIA_MS).getUTCDay() + 6) % 7; // 0 = segunda
  const seg = n - dow;
  const quinta = new Date((seg + 3) * DIA_MS);
  const ano = quinta.getUTCFullYear();
  const semana = Math.floor((seg + 3 - diaNum(`${ano}-01-01`)) / 7) + 1; // semana da quinta-feira
  return { id: `${ano}-W${String(semana).padStart(2, "0")}`, inicio: numDia(seg), fim: numDia(seg + 6) };
}

/** XP acumulado necessário para chegar ao nível n: 50 × (n−1) × n. */
export const xpDoNivel = (n: number) => 50 * (n - 1) * n;

/** Nível a partir do XP total. */
export function nivelDe(total: number): { nivel: number; xpNoNivel: number; xpParaProximo: number } {
  const t = Number.isFinite(total) && total > 0 ? Math.floor(total) : 0;
  let nivel = Math.max(1, Math.floor((1 + Math.sqrt(1 + (8 * t) / 100)) / 2));
  while (xpDoNivel(nivel + 1) <= t) nivel++;
  while (nivel > 1 && xpDoNivel(nivel) > t) nivel--;
  return { nivel, xpNoNivel: t - xpDoNivel(nivel), xpParaProximo: 100 * nivel };
}

const inteiro = (v: unknown) => (typeof v === "number" && Number.isFinite(v) && v > 0 ? Math.floor(v) : 0);
const num = (v: unknown) => (typeof v === "number" && Number.isFinite(v) && v > 0 ? v : 0);

const ORDEM: TipoXP[] = ["treino", "refeicao", "dieta-completa", "agua", "meta-agua", "pesagem", "avaliacao", "missao", "sequencia"];

export function calcularXP(e: EntradaXP): ResumoXP {
  const hoje = e.hoje && /^\d{4}-\d{2}-\d{2}$/.test(e.hoje) ? e.hoje : dataLocal(new Date().toISOString());
  const eventos: EventoXP[] = [];
  const add = (data: string, tipo: TipoXP, xp: number, desc: string) => {
    if (data && xp > 0) eventos.push({ data, tipo, xp, desc });
  };

  // 1. Treinos: concluídos com ≥1 série feita; 30 + 2/série, teto 110; só 2 por dia
  const treinos = (e.historico ?? [])
    .filter((s) => s && s.fim && dataLocal(s.fim))
    .map((s) => {
      let feitas = 0;
      let volume = 0;
      for (const ex of s.exercicios ?? [])
        for (const se of ex?.series ?? [])
          if (se?.feita) {
            feitas++;
            volume += num(se.reps) * num(se.carga);
          }
      return { s, data: dataLocal(s.fim!), t: Date.parse(s.fim!) || 0, feitas, volume };
    })
    .filter((x) => x.feitas > 0)
    .sort((a, b) => a.t - b.t);
  const treinosPorDia: Record<string, number> = {};
  const treinosContados: { data: string; volume: number }[] = [];
  const volumes: { data: string; volume: number }[] = [];
  for (const x of treinos) {
    volumes.push({ data: x.data, volume: x.volume });
    const n = (treinosPorDia[x.data] = (treinosPorDia[x.data] ?? 0) + 1);
    if (n > 2) continue;
    treinosContados.push({ data: x.data, volume: x.volume });
    add(x.data, "treino", Math.min(110, 30 + 2 * x.feitas), `Treino ${x.s.rotinaNome || "livre"} (${x.feitas} ${x.feitas === 1 ? "série" : "séries"})`);
  }

  // 2–4. Dieta e água: dietaHist + dia de hoje (o dia aberto substitui a mesma data do histórico)
  const dias = new Map<string, { feitas: number; total: number; agua: number }>();
  for (const d of e.dietaHist ?? []) {
    if (!d || !/^\d{4}-\d{2}-\d{2}$/.test(d.data)) continue;
    dias.set(d.data, { feitas: inteiro(d.feitas), total: inteiro(d.total), agua: inteiro(d.agua) });
  }
  if (e.dia && /^\d{4}-\d{2}-\d{2}$/.test(e.dia.data))
    dias.set(e.dia.data, { feitas: Array.isArray(e.dia.feitas) ? e.dia.feitas.length : 0, total: inteiro(e.totalRefeicoes), agua: inteiro(e.dia.agua) });
  const diasDietaCompleta: string[] = [];
  const diasMetaAgua: string[] = [];
  for (const [data, d] of [...dias].sort((a, b) => a[0].localeCompare(b[0]))) {
    const ref = Math.min(d.feitas, d.total);
    add(data, "refeicao", 10 * ref, `${ref} ${ref === 1 ? "refeição" : "refeições"} do plano`);
    if (d.total > 0 && d.feitas >= d.total) {
      add(data, "dieta-completa", 20, "Dieta completa");
      diasDietaCompleta.push(data);
    }
    const copos = Math.min(d.agua, 10);
    add(data, "agua", 2 * copos, `${copos} ${copos === 1 ? "copo" : "copos"} de água`);
    if (d.agua >= 8) {
      add(data, "meta-agua", 10, `Meta de água (${d.agua} copos)`);
      diasMetaAgua.push(data);
    }
  }

  // 5. Pesagem: 1 por dia
  const diasPesagem = [...new Set((e.pesagens ?? []).map((p) => dataLocal(p?.data)).filter(Boolean))].sort();
  for (const d of diasPesagem) add(d, "pesagem", 15, "Pesagem registrada");

  // 6. Avaliação: a primeira de cada janela de 7 dias
  const diasAval = (e.avaliacoes ?? []).map((a) => dataLocal(a?.data)).filter(Boolean).sort();
  const avalContadas: string[] = [];
  for (const d of diasAval) {
    const ult = avalContadas.at(-1);
    if (ult && diaNum(d) - diaNum(ult) < 7) continue;
    avalContadas.push(d);
    add(d, "avaliacao", 50, "Avaliação física");
  }

  // 6b. Missões de cronômetro (corrida/caminhada): até 40 XP por dia
  const missaoPorDia: Record<string, number> = {};
  for (const m of e.missoes ?? []) {
    if (!m || !/^\d{4}-\d{2}-\d{2}$/.test(m.data) || m.data > hoje) continue;
    const ja = missaoPorDia[m.data] ?? 0;
    const xp = Math.min(inteiro(m.xp), 40 - ja);
    if (xp <= 0) continue;
    missaoPorDia[m.data] = ja + xp;
    add(m.data, "missao", xp, String(m.desc || "Missão").slice(0, 60));
  }

  // 7. Sequência: bônus 5 × min(n, 7) por dia ativo
  const ativos = [...new Set(eventos.map((ev) => ev.data))].sort();
  let recorde = 0;
  let corrida = 0;
  let anterior = NaN;
  const seqPorDia: Record<string, number> = {};
  for (const d of ativos) {
    const n = diaNum(d);
    corrida = n - anterior === 1 ? corrida + 1 : 1;
    anterior = n;
    seqPorDia[d] = corrida;
    recorde = Math.max(recorde, corrida);
    add(d, "sequencia", 5 * Math.min(corrida, 7), `Sequência de ${corrida} ${corrida === 1 ? "dia" : "dias"}`);
  }
  const ativoHoje = hoje in seqPorDia;
  const ontem = numDia(diaNum(hoje) - 1);
  const atual = ativoHoje ? seqPorDia[hoje] : (seqPorDia[ontem] ?? 0);

  // Totais
  const porDia: Record<string, number> = {};
  let total = 0;
  for (const ev of eventos) {
    porDia[ev.data] = (porDia[ev.data] ?? 0) + ev.xp;
    total += ev.xp;
  }
  const nv = nivelDe(total);
  const sem = semanaISO(hoje);
  let xpSemana = 0;
  for (const [d, v] of Object.entries(porDia)) if (d >= sem.inicio && d <= sem.fim) xpSemana += v;

  // Conquistas
  const quando = (datas: string[], meta: number) => (datas.length >= meta ? datas[meta - 1] : undefined);
  const conquista = (id: string, nome: string, desc: string, icone: Conquista["icone"], atual: number, meta: number, data: string | undefined, comProgresso = true): Conquista => {
    const ganha = data !== undefined;
    const c: Conquista = { id, nome, desc, icone, ganha };
    if (ganha) c.data = data;
    if (comProgresso) c.progresso = { atual: Math.min(Math.floor(atual), meta), meta };
    return c;
  };
  const diasTreino = treinosContados.map((t) => t.data);
  const diaSeq = (meta: number) => ativos.find((d) => seqPorDia[d] >= meta);
  let vol = 0;
  let diaVolume: string | undefined;
  for (const v of volumes) {
    vol += v.volume;
    if (diaVolume === undefined && vol >= 10000) diaVolume = v.data;
  }
  const NIVEL_ALVO = 10;
  let acum = 0;
  let diaNivel: string | undefined;
  for (const d of Object.keys(porDia).sort()) {
    acum += porDia[d];
    if (acum >= xpDoNivel(NIVEL_ALVO)) {
      diaNivel = d;
      break;
    }
  }
  const conquistas: Conquista[] = [
    conquista("primeiro-treino", "Primeiro treino", "Conclua seu primeiro treino", "dumbbell", diasTreino.length, 1, quando(diasTreino, 1), false),
    conquista("treinos-10", "10 treinos", "Conclua 10 treinos", "dumbbell", diasTreino.length, 10, quando(diasTreino, 10)),
    conquista("treinos-50", "50 treinos", "Conclua 50 treinos", "trophy", diasTreino.length, 50, quando(diasTreino, 50)),
    conquista("sequencia-3", "Pegando ritmo", "Fique 3 dias seguidos ativo", "flame", recorde, 3, diaSeq(3)),
    conquista("sequencia-7", "Semana cheia", "Fique 7 dias seguidos ativo", "flame", recorde, 7, diaSeq(7)),
    conquista("sequencia-30", "Mês imparável", "Fique 30 dias seguidos ativo", "flame", recorde, 30, diaSeq(30)),
    conquista("dieta-completa-7", "Dieta em dia", "Complete a dieta em 7 dias", "salad", diasDietaCompleta.length, 7, quando(diasDietaCompleta, 7)),
    conquista("hidratado-7", "Bem hidratado", "Bata a meta de água em 7 dias", "droplets", diasMetaAgua.length, 7, quando(diasMetaAgua, 7)),
    conquista("primeira-pesagem", "Primeira pesagem", "Registre seu peso", "scale", diasPesagem.length, 1, quando(diasPesagem, 1), false),
    conquista("volume-10t", "10 toneladas", "Levante 10.000 kg somando todas as séries", "target", vol, 10000, diaVolume),
    conquista("avaliacao", "Avaliado", "Faça uma avaliação física", "medal", avalContadas.length, 1, quando(avalContadas, 1), false),
    conquista("nivel-10", "Nível 10", "Chegue ao nível 10", "trophy", nv.nivel, NIVEL_ALVO, diaNivel),
  ];

  // Mais recentes primeiro; no mesmo dia, segue a ordem dos tipos com a sequência no topo
  eventos.sort((a, b) => b.data.localeCompare(a.data) || ORDEM.indexOf(b.tipo) - ORDEM.indexOf(a.tipo));

  return {
    eventos,
    total,
    nivel: nv.nivel,
    xpNoNivel: nv.xpNoNivel,
    xpParaProximo: nv.xpParaProximo,
    porDia,
    hoje: porDia[hoje] ?? 0,
    sequencia: { atual, recorde, ativoHoje },
    semana: { id: sem.id, xp: xpSemana, inicio: sem.inicio, fim: sem.fim },
    conquistas,
  };
}
