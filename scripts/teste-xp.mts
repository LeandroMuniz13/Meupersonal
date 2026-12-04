// Testes do cálculo de XP (lib/xp.ts): casos com valores calculados à mão + teste aleatório de propriedades.
// Rodar: npx tsx scripts/teste-xp.mts
import { calcularXP, dataLocal, nivelDe, semanaISO } from "../lib/xp";
import type { EntradaXP, ResumoXP } from "../lib/xp-tipos";
import type { Sessao } from "../lib/types";
import type { DiaResumo } from "../lib/progresso";

let casos = 0;
let falhas = 0;
const eq = (nome: string, obtido: unknown, esperado: unknown) => {
  casos++;
  const a = JSON.stringify(obtido);
  const b = JSON.stringify(esperado);
  if (a !== b) {
    falhas++;
    console.log(`FALHA ${nome}: obtido ${a}, esperado ${b}`);
  }
};

const HOJE = "2026-12-10";
let seq = 0;
const sessao = (fim: string, series: number, opts: { feitas?: number; reps?: number; carga?: number; nome?: string } = {}): Sessao => ({
  id: `s${seq++}`,
  rotinaId: null,
  rotinaNome: opts.nome ?? "Push",
  inicio: fim,
  fim,
  exercicios: [
    {
      exId: "x",
      repsAlvo: "8-12",
      descanso: 60,
      series: Array.from({ length: series }, (_, i) => ({ reps: opts.reps ?? 10, carga: opts.carga ?? 20, feita: i < (opts.feitas ?? series) })),
    },
  ],
});
const entrada = (p: Partial<EntradaXP> = {}): EntradaXP => ({
  historico: [],
  dietaHist: [],
  dia: { data: p.hoje ?? HOJE, feitas: [], agua: 0, variantes: {} },
  totalRefeicoes: 5,
  pesagens: [],
  avaliacoes: [],
  hoje: HOJE,
  ...p,
});
const xp = (p: Partial<EntradaXP>) => calcularXP(entrada(p));
const dia = (d: string, feitas: number, total: number, agua: number): DiaResumo => ({ data: d, feitas, total, agua });
const pes = (iso: string) => ({ data: iso, peso: 80 });
const d = (n: number) => `2026-12-${String(n).padStart(2, "0")}`;

// ---- vazio
eq("vazio total", xp({}).total, 0);
eq("vazio nível", [xp({}).nivel, xp({}).xpNoNivel, xp({}).xpParaProximo], [1, 0, 100]);

// ---- treino
eq("treino com 0 séries feitas não conta", xp({ historico: [sessao(`${HOJE}T12:00:00-03:00`, 5, { feitas: 0 })] }).total, 0);
eq("treino sem fim não conta", xp({ historico: [{ ...sessao(`${HOJE}T12:00:00-03:00`, 5), fim: undefined }] }).total, 0);
const tres = xp({ historico: [8, 10, 12].map((h) => sessao(`${HOJE}T${h}:00:00-03:00`, 5)) });
eq("3º treino do dia não conta (2×40 + seq 5)", tres.total, 85);
eq("3º treino: eventos de treino", tres.eventos.filter((e) => e.tipo === "treino").length, 2);
eq("treino 5 séries desc", tres.eventos.find((e) => e.tipo === "treino")?.desc, "Treino Push (5 séries)");
eq("treino 39 séries = 108 + 5", xp({ historico: [sessao(`${HOJE}T12:00:00-03:00`, 39)] }).total, 113);
eq("treino 40 séries = 110 + 5", xp({ historico: [sessao(`${HOJE}T12:00:00-03:00`, 40)] }).total, 115);
eq("treino 60 séries = teto 110 + 5", xp({ historico: [sessao(`${HOJE}T12:00:00-03:00`, 60)] }).total, 115);
const madrugada = xp({ historico: [sessao("2026-12-10T01:30:00Z", 5)] }); // 22:30 do dia 9 em Brasília
eq("treino 01:30Z conta no dia anterior", Object.keys(madrugada.porDia), [d(9)]);

// ---- refeições / dieta completa
eq("refeição limitada ao total (5×10 + 20 + seq 5)", xp({ dietaHist: [dia(d(9), 7, 5, 0)] }).total, 75);
eq("3 de 5 refeições (30 + seq 5)", xp({ dietaHist: [dia(d(9), 3, 5, 0)] }).total, 35);
eq("desc refeições", xp({ dietaHist: [dia(d(9), 3, 5, 0)] }).eventos.find((e) => e.tipo === "refeicao")?.desc, "3 refeições do plano");
eq("total 0 não dá dieta completa", xp({ dietaHist: [dia(d(9), 0, 0, 0)] }).total, 0);

// ---- água
eq("água 12 copos = 20 + 10 + seq 5", xp({ dietaHist: [dia(d(9), 0, 5, 12)] }).total, 35);
eq("água 8 copos = 16 + 10 + seq 5", xp({ dietaHist: [dia(d(9), 0, 5, 8)] }).total, 31);
eq("água 7 copos = 14 + seq 5", xp({ dietaHist: [dia(d(9), 0, 5, 7)] }).total, 19);
eq("desc meta de água", xp({ dietaHist: [dia(d(9), 0, 5, 8)] }).eventos.find((e) => e.tipo === "meta-agua")?.desc, "Meta de água (8 copos)");

// ---- dia de hoje substitui o histórico da mesma data
const subst = xp({ dietaHist: [dia(HOJE, 5, 5, 10)], dia: { data: HOJE, feitas: ["a"], agua: 2, variantes: {} } });
eq("dia de hoje substitui dietaHist (10 + 4 + seq 5)", subst.total, 19);
eq("hoje = XP de hoje", subst.hoje, 19);
eq("dia aberto usa totalRefeicoes", xp({ dia: { data: HOJE, feitas: ["a", "b", "c"], agua: 0, variantes: {} }, totalRefeicoes: 3 }).total, 30 + 20 + 5);

// ---- pesagem
eq("pesagem dupla no mesmo dia = 15 + seq 5", xp({ pesagens: [pes("2026-12-09T15:00:00Z"), pes("2026-12-10T01:00:00Z")] }).total, 20);
eq("pesagem dupla: 1 evento", xp({ pesagens: [pes("2026-12-09T15:00:00Z"), pes("2026-12-10T01:00:00Z")] }).eventos.filter((e) => e.tipo === "pesagem").length, 1);
eq("pesagem com data AAAA-MM-DD", Object.keys(xp({ pesagens: [pes(d(9))] }).porDia), [d(9)]);

// ---- avaliação
eq("avaliações a 3 dias = só 50 (+ seq 5)", xp({ avaliacoes: [{ data: "2026-12-01T10:00:00-03:00" }, { data: "2026-12-04T10:00:00-03:00" }] }).total, 55);
eq("avaliações a 7 dias = 2×50 + 2×5", xp({ avaliacoes: [{ data: "2026-12-01T10:00:00-03:00" }, { data: "2026-12-08T10:00:00-03:00" }] }).total, 110);
eq(
  "avaliações 0, 3, 7, 9 dias → contam 0 e 7",
  xp({ avaliacoes: [1, 4, 8, 10].map((n) => ({ data: `${d(n)}T10:00:00-03:00` })) }).eventos.filter((e) => e.tipo === "avaliacao").map((e) => e.data),
  [d(8), d(1)],
);

// ---- sequência
const quebrada = xp({ pesagens: [1, 2, 3, 5, 6].map((n) => pes(`${d(n)}T12:00:00-03:00`)), hoje: d(6) });
eq("sequência quebrada: total (5×15 + 5+10+15+5+10)", quebrada.total, 120);
eq("sequência quebrada: atual/recorde/ativoHoje", quebrada.sequencia, { atual: 2, recorde: 3, ativoHoje: true });
eq("desc sequência", quebrada.eventos[0].desc, "Sequência de 2 dias");
const ontem = xp({ pesagens: [3, 4].map((n) => pes(`${d(n)}T12:00:00-03:00`)), hoje: d(5) });
eq("sequência terminando ontem", ontem.sequencia, { atual: 2, recorde: 2, ativoHoje: false });
eq("hoje sem XP", ontem.hoje, 0);
eq("sequência terminando anteontem zera", xp({ pesagens: [3, 4].map((n) => pes(`${d(n)}T12:00:00-03:00`)), hoje: d(6) }).sequencia, { atual: 0, recorde: 2, ativoHoje: false });
const longa = xp({ pesagens: [1, 2, 3, 4, 5, 6, 7, 8, 9].map((n) => pes(`${d(n)}T12:00:00-03:00`)), hoje: d(9) });
eq("bônus de sequência para em 35 (9×15 + 5..35 + 35 + 35)", longa.total, 135 + 140 + 70);
eq("sequência 9 dias", longa.sequencia, { atual: 9, recorde: 9, ativoHoje: true });

// ---- semana (domingo → segunda)
const fds = { pesagens: [pes(`${d(6)}T12:00:00-03:00`), pes(`${d(7)}T12:00:00-03:00`)] };
eq("segunda: semana nova só com o XP de segunda", xp({ ...fds, hoje: d(7) }).semana, { id: "2026-W50", xp: 25, inicio: d(7), fim: d(13) });
eq("domingo: semana anterior", xp({ ...fds, hoje: d(6), dia: { data: d(6), feitas: [], agua: 0, variantes: {} } }).semana, { id: "2026-W49", xp: 20, inicio: "2026-11-30", fim: d(6) });
eq("semanaISO 2026-12-31", semanaISO("2026-12-31"), { id: "2026-W53", inicio: "2026-12-28", fim: "2027-01-03" });
eq("semanaISO 2027-01-03 (domingo)", semanaISO("2027-01-03").id, "2026-W53");
eq("semanaISO 2027-01-04", semanaISO("2027-01-04").id, "2027-W01");
eq("semanaISO 2021-01-03", semanaISO("2021-01-03").id, "2020-W53");
eq("semanaISO 2024-12-30", semanaISO("2024-12-30").id, "2025-W01");
eq("semanaISO 2026-01-01", semanaISO("2026-01-01").id, "2026-W01");

// ---- datas
eq("dataLocal 23:30-03:00 fica no dia 31", dataLocal("2026-12-31T23:30:00-03:00"), "2026-12-31");
eq("dataLocal 02:59Z é dia anterior", dataLocal("2027-01-01T02:59:00Z"), "2026-12-31");
eq("dataLocal 03:00Z é o dia", dataLocal("2027-01-01T03:00:00Z"), "2027-01-01");
eq("dataLocal inválida", dataLocal("lixo"), "");
const reveillon = xp({ pesagens: [pes("2026-12-31T23:30:00-03:00")], hoje: "2026-12-31", dia: { data: "2026-12-31", feitas: [], agua: 0, variantes: {} } });
eq("pesagem 23:30 de 31/12 conta no dia 31", reveillon.porDia, { "2026-12-31": 20 });

// ---- níveis
eq("nível 0", nivelDe(0), { nivel: 1, xpNoNivel: 0, xpParaProximo: 100 });
eq("nível 99", nivelDe(99), { nivel: 1, xpNoNivel: 99, xpParaProximo: 100 });
eq("nível 100", nivelDe(100), { nivel: 2, xpNoNivel: 0, xpParaProximo: 200 });
eq("nível 299", nivelDe(299), { nivel: 2, xpNoNivel: 199, xpParaProximo: 200 });
eq("nível 300", nivelDe(300), { nivel: 3, xpNoNivel: 0, xpParaProximo: 300 });
eq("nível 4499 / 4500", [nivelDe(4499).nivel, nivelDe(4500).nivel], [9, 10]);

// ---- conquistas
const ids = ["primeiro-treino", "treinos-10", "treinos-50", "sequencia-3", "sequencia-7", "sequencia-30", "dieta-completa-7", "hidratado-7", "primeira-pesagem", "volume-10t", "avaliacao", "nivel-10"];
eq("conquistas: ordem fixa", xp({}).conquistas.map((c) => c.id), ids);
eq("conquistas: nenhuma ganha no vazio", xp({}).conquistas.filter((c) => c.ganha).length, 0);
// 10 treinos em 10 dias, 1 série 10×100 kg cada = 10.000 kg
const dez = xp({ historico: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((n) => sessao(`${d(n)}T12:00:00-03:00`, 1, { reps: 10, carga: 100 })) });
const c = (r: ResumoXP, id: string) => r.conquistas.find((x) => x.id === id)!;
eq("primeiro treino no dia 1", [c(dez, "primeiro-treino").ganha, c(dez, "primeiro-treino").data], [true, d(1)]);
eq("10 treinos no dia 10", [c(dez, "treinos-10").ganha, c(dez, "treinos-10").data], [true, d(10)]);
eq("50 treinos com progresso", [c(dez, "treinos-50").ganha, c(dez, "treinos-50").progresso], [false, { atual: 10, meta: 50 }]);
eq("sequência 3 no dia 3 / 7 no dia 7", [c(dez, "sequencia-3").data, c(dez, "sequencia-7").data], [d(3), d(7)]);
eq("sequência 30 progresso", c(dez, "sequencia-30").progresso, { atual: 10, meta: 30 });
eq("volume 10 t no dia 10", [c(dez, "volume-10t").ganha, c(dez, "volume-10t").data], [true, d(10)]);
eq("volume não conta série não feita", c(xp({ historico: [sessao(`${HOJE}T12:00:00-03:00`, 10, { feitas: 1, reps: 10, carga: 100 })] }), "volume-10t").progresso, { atual: 1000, meta: 10000 });
const dietas = xp({ dietaHist: [1, 3, 5, 7, 9, 11, 13].map((n) => dia(d(n), 5, 5, 9)), hoje: d(13), dia: { data: d(13), feitas: ["a", "b", "c", "d", "e"], agua: 9, variantes: {} } });
eq("dieta completa 7 (dias não seguidos)", [c(dietas, "dieta-completa-7").ganha, c(dietas, "dieta-completa-7").data], [true, d(13)]);
eq("hidratado 7", [c(dietas, "hidratado-7").ganha, c(dietas, "hidratado-7").data], [true, d(13)]);
eq("primeira pesagem / avaliação", [c(quebrada, "primeira-pesagem").data, c(xp({ avaliacoes: [{ data: `${d(2)}T10:00:00-03:00` }] }), "avaliacao").data], [d(1), d(2)]);
eq("eventos mais recentes primeiro", dez.eventos[0].data, d(10));

// ---- teste aleatório de propriedades
let rnd = 12345;
const r = () => ((rnd = (rnd * 1103515245 + 12345) % 2147483648) / 2147483648);
const ri = (a: number, b: number) => a + Math.floor(r() * (b - a + 1));
const N = 3000;
let ok = 0;
for (let i = 0; i < N; i++) {
  const base = Date.parse("2026-09-01T00:00:00Z");
  const iso = () => new Date(base + ri(0, 100 * 86400) * 1000).toISOString();
  const hoje = dataLocal(new Date(base + ri(0, 105) * 86400000).toISOString());
  const historico = Array.from({ length: ri(0, 60) }, () => {
    const s = sessao(iso(), ri(0, 70), { feitas: ri(0, 70), reps: ri(0, 20), carga: ri(0, 150) });
    return r() < 0.1 ? { ...s, fim: undefined } : s;
  });
  const dietaHist = Array.from({ length: ri(0, 80) }, () => dia(dataLocal(iso()), ri(0, 8), ri(0, 6), ri(0, 15)));
  const res = calcularXP({
    historico,
    dietaHist,
    dia: { data: hoje, feitas: Array.from({ length: ri(0, 7) }, (_, k) => `r${k}`), agua: ri(0, 14), variantes: {} },
    totalRefeicoes: ri(1, 6),
    pesagens: Array.from({ length: ri(0, 30) }, () => pes(iso())),
    avaliacoes: Array.from({ length: ri(0, 8) }, () => ({ data: iso() })),
    hoje,
  });
  const somaEv = res.eventos.reduce((s, e) => s + e.xp, 0);
  const somaDia = Object.values(res.porDia).reduce((s, v) => s + v, 0);
  const nv = nivelDe(res.total);
  const nums = [res.total, res.nivel, res.xpNoNivel, res.xpParaProximo, res.hoje, res.semana.xp, res.sequencia.atual, res.sequencia.recorde, ...res.eventos.map((e) => e.xp)];
  const problemas: string[] = [];
  if (somaEv !== res.total) problemas.push(`soma eventos ${somaEv} ≠ total ${res.total}`);
  if (somaDia !== res.total) problemas.push(`soma porDia ${somaDia} ≠ total ${res.total}`);
  if (nv.nivel !== res.nivel || 50 * (res.nivel - 1) * res.nivel > res.total || 50 * res.nivel * (res.nivel + 1) <= res.total) problemas.push(`nível ${res.nivel} incoerente com ${res.total}`);
  if (res.xpNoNivel < 0 || res.xpNoNivel >= res.xpParaProximo) problemas.push("xpNoNivel fora da faixa");
  if (res.semana.xp > res.total || res.hoje > res.semana.xp) problemas.push("semana/hoje maior que o total");
  if (nums.some((n) => !Number.isFinite(n) || n < 0 || !Number.isInteger(n))) problemas.push("número negativo/NaN/fracionado");
  if (res.sequencia.atual > res.sequencia.recorde) problemas.push("sequência atual > recorde");
  if (res.eventos.some((e, k) => k > 0 && e.data > res.eventos[k - 1].data)) problemas.push("eventos fora de ordem");
  if (res.eventos.some((e) => e.tipo === "treino" && e.xp > 110)) problemas.push("treino acima de 110");
  const porDiaTipo: Record<string, number> = {};
  for (const e of res.eventos) porDiaTipo[`${e.data}|${e.tipo}`] = (porDiaTipo[`${e.data}|${e.tipo}`] ?? 0) + 1;
  for (const [k, n] of Object.entries(porDiaTipo)) if (n > (k.endsWith("|treino") ? 2 : 1)) problemas.push(`${k} repetido ${n}×`);
  if (res.conquistas.map((x) => x.id).join() !== ids.join()) problemas.push("conquistas fora de ordem");
  if (res.conquistas.some((x) => x.ganha !== !!x.data || (x.progresso && (x.progresso.atual > x.progresso.meta || x.progresso.atual < 0)))) problemas.push("conquista incoerente");
  if (res.conquistas.some((x) => x.progresso && x.ganha !== (x.progresso.atual >= x.progresso.meta))) problemas.push("conquista ganha ≠ progresso");
  casos++;
  if (problemas.length) {
    if (falhas++ < 10) console.log(`FALHA aleatório #${i}:`, problemas.join("; "));
  } else ok++;
}
console.log(`aleatório: ${ok}/${N} históricos sem problemas`);
console.log(`${casos - falhas}/${casos} ok`);
process.exit(falhas ? 1 : 0);
