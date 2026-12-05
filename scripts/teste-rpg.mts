// Testes do modo personagem (RPG). Desenvolvido por Leandro Muniz.
import * as R from "../lib/rpg.ts";
import * as M from "../lib/missoes.ts";
let ok = 0, falhas = 0;
const t = (n: string, c: boolean, x?: unknown) => { if (c) ok++; else { falhas++; console.log("FALHOU:", n, x ?? ""); } };
const dias = (ini: string, n: number, pular: number[] = []) => Array.from({ length: n }, (_, k) => new Date(Date.parse(ini + "T12:00:00Z") + k * 86400000).toISOString().slice(0, 10)).filter((_, k) => !pular.includes(k));
// ranks
t("rank E", R.rankDe(0).atual.letra === "E" && R.rankDe(0).faltam === 7);
t("rank D", R.rankDe(7).atual.letra === "D");
t("rank C", R.rankDe(20).atual.letra === "C" && R.rankDe(20).prox!.letra === "B");
t("rank S", R.rankDe(66).atual.letra === "S" && R.rankDe(66).prox === null && R.rankDe(70).pct === 100);
t("ordem", R.ordemRank("S") > R.ordemRank("A") && R.ordemRank("E") === 0);
// nível de atributo
t("nv 0", R.nivelAtributo(0).nivel === 1);
t("nv 4", R.nivelAtributo(4).nivel === 3 && R.nivelAtributo(4).pct === 0);
t("nv 6", R.nivelAtributo(6).pct === 40, R.nivelAtributo(6));
// capítulos
t("cap 1", R.capituloDe(1).n === 1 && R.capituloDe(14).n === 1);
t("cap 2", R.capituloDe(15).n === 2);
t("cap 4", R.capituloDe(66).n === 4 && R.capituloDe(80).n === 4);
// escudos
const H = "2026-12-20";
let s = R.sequenciaComEscudos(dias("2026-12-01", 20), H, "2026-12-01");
t("20 seguidos (hoje incluído)", s.atual === 20 && s.escudos === 2, s);
s = R.sequenciaComEscudos(dias("2026-12-01", 19), H, "2026-12-01");
t("hoje pendente não quebra", s.atual === 19, s);
s = R.sequenciaComEscudos(dias("2026-12-01", 20, [10]), H, "2026-12-01");
t("falha no dia 11 gasta escudo", s.atual === 19 && s.usados.length === 1 && s.escudos === 1, s);
s = R.sequenciaComEscudos(dias("2026-12-01", 20, [3]), H, "2026-12-01");
t("falha antes do 1º escudo zera", s.atual === 16 && s.melhor === 16, s);
s = R.sequenciaComEscudos(dias("2026-12-01", 20, [8, 9, 10]), H, "2026-12-01");
t("3 falhas seguidas com 1 escudo zera", s.atual === 9, s);
t("sem dias", R.sequenciaComEscudos([], H, null).atual === 0);
t("próximo escudo", R.sequenciaComEscudos(dias("2026-12-01", 3), "2026-12-03", "2026-12-01").proximoEscudo === 4);
// pontos
const sess = (rot: string | null, fim: string): any => ({ id: fim + rot, rotinaId: rot, inicio: fim, fim, exercicios: [{ exId: "x", series: [{ feita: true }] }] });
let st = M.marcarCronometro(M.comecarJornada(M.estadoVazio(), "2026-12-01"), "2026-12-02", "corra-2km", 700);
const hist = [sess("missao:treino-7min:2026-12-01", "2026-12-01T10:00:00"), sess(null, "2026-12-02T10:00:00"), sess("desafio:x:1", "2026-12-03T10:00:00")];
const cump = M.diasCumpridos(st, hist, "2026-12-03");
const e = { historico: hist, missoes: st, dietaHist: [{ data: "2026-12-01", feitas: 4, total: 4, agua: 8 }], hoje: "2026-12-03", hojeDieta: { agua: 8, completa: false, proteinaOk: true }, metaCopos: 8, diasCumpridos: cump };
const p = R.calcularPontos(e);
t("força", p.forca === 2 + 4 + 2, p);
t("resistência", p.resistencia === 2 + 1 + 1 + 4, p);
t("vitalidade", p.vitalidade === 3 + 1 + 1, p);
t("disciplina", p.disciplina === cump.length * 2, { p, cump });
t("série não feita não conta", R.calcularPontos({ ...e, historico: [{ ...hist[0], exercicios: [{ exId: "x", series: [{ feita: false }] }] }] }).forca === 0 + 0);
const f = R.montarFicha(e);
t("classe", ["Guerreiro", "Corredor"].includes(f.classe.nome), f.classe);
t("poder", f.poder === Object.values(p).reduce((s2, v) => s2 + R.nivelAtributo(v).nivel, 0));
t("iniciante", R.classeDe({ forca: 1, resistencia: 0, vitalidade: 0, disciplina: 2 }).nome === "Iniciante");
t("texto IA", R.fichaEmTexto(f).includes("rank E"));
// teto de 3 treinos por dia
const muitos = Array.from({ length: 6 }, (_, k) => sess(null, `2026-12-02T1${k}:00:00`));
t("teto 3/dia", R.calcularPontos({ ...e, historico: muitos, missoes: M.estadoVazio(), dietaHist: [], hojeDieta: { agua: 0, completa: false, proteinaOk: false }, diasCumpridos: [] }).forca === 12);
// todas as missões têm ganho
for (const m of M.MISSOES) t(`ganho ${m.id}`, !!R.GANHO_MISSAO[m.id]);
console.log(`${ok}/${ok + falhas} ok`);
if (falhas) process.exit(1);
