// Testes da lógica de Missões + Jornada 66 dias. Desenvolvido por Leandro Muniz.
import * as M from "../lib/missoes.ts";
import { calcularXP } from "../lib/xp.ts";
let ok = 0, falhas = 0;
const t = (nome: string, c: boolean) => { if (c) ok++; else { falhas++; console.log("FALHOU:", nome); } };
const H = "2026-12-05";
let st = M.estadoVazio();
t("dia 0 sem início", M.diaDaJornada(null, H) === 0);
const ctx0 = { historico: [], aguaOk: false, proteinaOk: false, treinoPlanoFeito: false };
let l = M.missoesDoDia(st, H, { treinoNoPlano: true, temMetas: true });
t("5 missões com plano", l.length === 5 && l[0].id === "treino-plano");
t("4 sem plano", M.missoesDoDia(st, H, { treinoNoPlano: false, temMetas: true }).length === 4);
t("sem metas: hábito só água", M.missoesDoDia(st, H, { treinoNoPlano: false, temMetas: false }).at(-1)!.id === "agua");
t("dia 1 começa com 7min", l[1].id === "treino-7min");
st = M.comecarJornada(st, "2026-12-04");
t("dia 2", M.diaDaJornada(st.inicio, H) === 2);
t("rodízio dia 2", M.missoesDoDia(st, H, { treinoNoPlano: false, temMetas: true })[0].id === "abdomen-5min");
st = M.trocarMissao(st, H, "abdomen-5min");
t("trocar", M.missoesDoDia(st, H, { treinoNoPlano: false, temMetas: true })[0].id === "pernas-8min");
st = M.trocarMissao(st, H, "flexoes-20"); // grupo rápido: flexões -> 7min
t("trocar dá volta", M.missoesDoDia(st, H, { treinoNoPlano: false, temMetas: true })[0].id === "treino-7min");
st = M.pularMissao(st, H, "agua");
const lista = M.missoesDoDia(st, H, { treinoNoPlano: false, temMetas: true });
const agua = lista.find((m) => m.id === "agua") ?? M.buscarMissao("agua")!;
t("pulada", M.situacaoDe(agua, st, H, ctx0) === "pulada");
t("água feita vence pulada", M.situacaoDe(agua, st, H, { ...ctx0, aguaOk: true }) === "feita");
st = M.pularMissao(st, H, "agua", false);
t("despular", M.situacaoDe(agua, st, H, ctx0) === "afazer");
const corrida = M.buscarMissao("corra-2km")!;
st = M.marcarCronometro(st, H, "corra-2km", 812.4, new Date(H + "T10:00:00"));
t("corrida feita", M.situacaoDe(corrida, st, H, ctx0) === "feita");
t("seg arredondado", st.dias[H].feitas![0].seg === 812);
t("não duplica", M.marcarCronometro(st, H, "corra-2km").dias[H].feitas!.length === 1);
t("desfazer", M.situacaoDe(corrida, M.desmarcarCronometro(st, H, "corra-2km"), H, ctx0) === "afazer");
// guiada pelo histórico
const m7 = M.buscarMissao("treino-7min")!;
const r = M.rotinaDaMissao(m7, H);
t("rotina id", r.id === `missao:treino-7min:${H}` && r.itens.length === 12);
const sess: any = { id: "s", rotinaId: r.id, rotinaNome: r.nome, inicio: H + "T09:00:00", fim: H + "T09:08:00", exercicios: [{ exId: "Star_Jump", series: [{ feita: true, reps: 0, peso: 0 }] }] };
const ctx1 = { ...ctx0, historico: [sess] };
t("guiada feita", M.situacaoDe(m7, st, H, ctx1) === "feita");
t("sem série feita não conta", M.situacaoDe(m7, st, H, { ...ctx0, historico: [{ ...sess, exercicios: [{ exId: "x", series: [{ feita: false }] }] }] }) === "afazer");
t("dias cumpridos", M.diasCumpridos(st, [sess], H).join() === H);
// sequência
const ontem = "2026-12-04";
st = M.marcarCronometro(st, ontem, "corra-2km");
t("sequência 2", M.sequenciaDaMissao("corra-2km", st, H, M.guiadasFeitas([])) === 2);
t("sequência conta até ontem", M.sequenciaDaMissao("corra-2km", M.desmarcarCronometro(st, H, "corra-2km"), H, M.guiadasFeitas([])) === 1);
// XP
const xm = M.xpMissoes(st);
t("xp missões 2 eventos", xm.length === 2 && xm.every((x) => x.xp === 20));
const base = { historico: [], dietaHist: [], dia: { data: H, feitas: [], agua: 0 } as any, totalRefeicoes: 4, pesagens: [], hoje: H };
const x0 = calcularXP(base as any).total, x1 = calcularXP({ ...base, missoes: xm } as any).total;
t("xp soma 40", x1 - x0 >= 40);
const muitas = Array.from({ length: 5 }, () => ({ data: H, xp: 20, desc: "m" }));
const x2 = calcularXP({ ...base, missoes: muitas } as any).total;
t("teto 40/dia", x2 - x0 <= 40 + 10);
t("futuro ignorado", calcularXP({ ...base, missoes: [{ data: "2027-01-01", xp: 20, desc: "m" }] } as any).total === x0);
// validação
t("estado inválido", M.estadoValido("lixo").inicio === null);
t("estado limpa troca ruim", !M.estadoValido({ inicio: H, dias: { [H]: { trocas: { rapido: "nada" } } } }).dias[H].trocas!.rapido);
t("fmtTempo", M.fmtTempo(812) === "13:32" && M.fmtTempo(3725) === "1:02:05");
t("texto IA", M.missoesEmTexto(st, H, lista, ctx1).includes("dia 2/66"));
// todo exercício existe
import { readFileSync } from "node:fs";
const ids = new Set(JSON.parse(readFileSync("public/data/exercises.json", "utf8")).map((e: any) => e.id));
const repdb = JSON.parse(readFileSync("public/data/repdb.json", "utf8"));
const pt = JSON.parse(readFileSync("public/data/exercicios-pt.json", "utf8"));
for (const m of M.MISSOES) for (const it of m.itens ?? []) {
  t(`ex ${it.exId}`, ids.has(it.exId));
  t(`ilustração ${it.exId}`, !!repdb[it.exId]);
  t(`nome em português ${it.exId}`, !!pt[it.exId]?.nome);
}
console.log(`${ok}/${ok + falhas} ok`);
if (falhas) process.exit(1);
