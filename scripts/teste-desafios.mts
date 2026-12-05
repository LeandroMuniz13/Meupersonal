// Validação dos desafios prontos (lib/desafios-prontos.ts).
// Rodar: npx tsx scripts/teste-desafios.mts
// Desenvolvido por Leandro Muniz.
import { readFileSync } from "node:fs";
import { DESAFIOS_PRONTOS, rotinaDoDia, buscarDesafioPronto, estimarMinutosDia } from "../lib/desafios-prontos";
import type { RotinaItem } from "../lib/types";

const exercicios: { id: string }[] = JSON.parse(readFileSync(new URL("../public/data/exercises.json", import.meta.url), "utf8"));
const IDS = new Set(exercicios.map((e) => e.id));
const PT: Record<string, unknown> = JSON.parse(readFileSync(new URL("../public/data/exercicios-pt.json", import.meta.url), "utf8"));
const MIDIA: Record<string, unknown> = JSON.parse(readFileSync(new URL("../public/data/repdb.json", import.meta.url), "utf8"));

let total = 0;
let falhas = 0;
const ok = (nome: string, cond: boolean, detalhe = "") => {
  total++;
  if (!cond) {
    falhas++;
    console.log(`FALHA ${nome}${detalhe ? `: ${detalhe}` : ""}`);
  }
};

const REPS = /^(\d+(-\d+)?(\/(perna|lado|braço))?|\d+s|máx)$/;
const PROIBIDO = /perca|kg em|chapad|garantid/i;

/** Volume em "repetições equivalentes": a-b = média, /perna|/lado = ×2, Ns = N/3 (≈3 s por rep), máx = 10. */
function volumeItem(it: RotinaItem): number {
  const r = it.reps;
  let v: number;
  const s = /^(\d+)s$/.exec(r);
  if (s) v = Number(s[1]) / 3;
  else if (r === "máx") v = 10;
  else {
    const m = /^(\d+)(?:-(\d+))?(\/\S+)?$/.exec(r)!;
    v = (m[2] ? (Number(m[1]) + Number(m[2])) / 2 : Number(m[1])) * (m[3] ? 2 : 1);
  }
  return v * it.series;
}
const volumeDia = (itens: RotinaItem[]) => itens.reduce((a, it) => a + volumeItem(it), 0);

ok("8 desafios", DESAFIOS_PRONTOS.length === 8, String(DESAFIOS_PRONTOS.length));
ok("ids únicos", new Set(DESAFIOS_PRONTOS.map((d) => d.id)).size === DESAFIOS_PRONTOS.length);

const ESPERADOS = ["seca-barriga-20", "braco-de-aco-21", "gluteo-perna-28", "prancha-30", "flexao-do-zero-30", "cardio-casa-14", "volta-ao-jogo-7", "agachamento-100-21"];
ok("catálogo do brief", JSON.stringify(DESAFIOS_PRONTOS.map((d) => d.id)) === JSON.stringify(ESPERADOS));

const semPT = new Set<string>();
const semMidia = new Set<string>();

for (const d of DESAFIOS_PRONTOS) {
  const p = `[${d.id}]`;
  ok(`${p} id kebab-case`, /^[a-z0-9]+(-[a-z0-9]+)*$/.test(d.id));
  ok(`${p} dias === diasLista.length`, d.dias === d.diasLista.length, `${d.dias} vs ${d.diasLista.length}`);
  ok(`${p} numeração 1..N`, d.diasLista.every((x, k) => x.dia === k + 1));
  ok(`${p} buscarDesafioPronto`, buscarDesafioPronto(d.id) === d);
  ok(`${p} campos de texto preenchidos`, [d.nome, d.emoji, d.resumo, d.promessa].every((s) => s.trim().length > 0));
  ok(`${p} minutos > 0`, d.minutos > 0);

  // Minutos coerentes com a média calculada pelas séries
  const media = d.diasLista.reduce((a, x) => a + estimarMinutosDia(x.itens), 0) / d.diasLista.length;
  ok(`${p} minutos coerente`, Math.abs(d.minutos - media) <= 1.5, `${d.minutos} vs ${media.toFixed(1)}`);
  const tempos = d.diasLista.map((x) => estimarMinutosDia(x.itens));
  ok(`${p} minutosMin/minutosMax = faixa real`, d.minutosMin === Math.round(Math.min(...tempos)) && d.minutosMax === Math.round(Math.max(...tempos)), `${d.minutosMin}–${d.minutosMax}`);
  ok(`${p} minutosMin ≤ minutos ≤ minutosMax`, d.minutosMin <= d.minutos && d.minutos <= d.minutosMax);

  // Sem saltos de tempo: nenhum dia não-leve passa de +35% do dia não-leve anterior
  const saltos: string[] = [];
  let anterior = 0;
  d.diasLista.forEach((x, k) => {
    if (x.leve) return;
    if (anterior && tempos[k] > anterior * 1.35) saltos.push(`dia ${x.dia}: ${anterior.toFixed(1)} → ${tempos[k].toFixed(1)} min`);
    anterior = tempos[k];
  });
  ok(`${p} tempo sobe no máx. 35% entre dias não-leves`, saltos.length === 0, saltos.join("; "));

  const textos = [d.nome, d.resumo, d.promessa, d.aviso ?? "", ...d.diasLista.flatMap((x) => [x.titulo, x.dica ?? ""])];
  const ruim = textos.find((t) => PROIBIDO.test(t));
  ok(`${p} sem promessas proibidas`, !ruim, ruim);

  let exOk = true, qtdOk = true, repsOk = true, descOk = true, serOk = true, repetido = false;
  for (const x of d.diasLista) {
    if (x.itens.length < 3 || x.itens.length > 7) { qtdOk = false; console.log(`  ${p} dia ${x.dia}: ${x.itens.length} itens`); }
    if (new Set(x.itens.map((it) => it.exId)).size !== x.itens.length) { repetido = true; console.log(`  ${p} dia ${x.dia}: exercício repetido no dia`); }
    for (const it of x.itens) {
      if (!IDS.has(it.exId)) { exOk = false; console.log(`  ${p} dia ${x.dia}: exId inexistente ${it.exId}`); }
      if (!(it.exId in PT)) semPT.add(it.exId);
      if (!(it.exId in MIDIA)) semMidia.add(it.exId);
      if (!REPS.test(it.reps)) { repsOk = false; console.log(`  ${p} dia ${x.dia}: reps "${it.reps}"`); }
      if (!(it.descanso >= 20 && it.descanso <= 120)) { descOk = false; console.log(`  ${p} dia ${x.dia}: descanso ${it.descanso}`); }
      if (!(Number.isInteger(it.series) && it.series >= 1 && it.series <= 6)) serOk = false;
    }
  }
  ok(`${p} todo exId existe em exercises.json`, exOk);
  ok(`${p} 3–7 itens por dia`, qtdOk);
  ok(`${p} sem exercício repetido no mesmo dia`, !repetido);
  ok(`${p} reps no formato permitido`, repsOk);
  ok(`${p} descanso 20–120`, descOk);
  ok(`${p} séries inteiras 1–6`, serOk);

  const leves = d.diasLista.filter((x) => x.leve);
  if (d.dias >= 14) ok(`${p} tem dia leve`, leves.length > 0);
  ok(`${p} último dia não é leve`, !d.diasLista[d.dias - 1].leve);

  // Nunca mais de 4 dias seguidos sem dia leve em desafios ≥ 14 dias (exceto a reta final)
  if (d.dias >= 14) {
    let seguidos = 0, max = 0;
    for (const x of d.diasLista.slice(0, -2)) { seguidos = x.leve ? 0 : seguidos + 1; max = Math.max(max, seguidos); }
    ok(`${p} dia leve a cada 3–4 dias`, max <= 4, `máx ${max} seguidos`);
  }

  // Progressão: volume do último dia não-leve > dia 1
  const naoLeves = d.diasLista.filter((x) => !x.leve);
  const vIni = volumeDia(d.diasLista[0].itens);
  const vFim = volumeDia(naoLeves[naoLeves.length - 1].itens);
  ok(`${p} progressão de volume`, vFim > vIni, `${vIni.toFixed(1)} → ${vFim.toFixed(1)}`);

  // Não repete o mesmo dia: nenhum dia é idêntico ao anterior e há variedade de conteúdo
  const assin = d.diasLista.map((x) => JSON.stringify(x.itens));
  ok(`${p} nenhum dia idêntico ao anterior`, assin.every((a, k) => k === 0 || a !== assin[k - 1]));
  // Mesmo conteúdo em outra ordem também conta como repetido
  const conj = d.diasLista.map((x) => x.itens.map((it) => `${it.exId}|${it.series}|${it.reps}`).sort().join(";"));
  ok(`${p} dias consecutivos com conteúdo diferente (ignorando ordem)`, conj.every((a, k) => k === 0 || a !== conj[k - 1]));
  ok(`${p} variedade de dias`, new Set(assin).size >= Math.ceil(d.dias * 0.6), `${new Set(assin).size} distintos`);

  // rotinaDoDia
  let rotOk = true;
  for (const x of d.diasLista) {
    const r = rotinaDoDia(d, x.dia);
    if (r.id !== `desafio:${d.id}:${x.dia}` || r.nome !== `${d.nome} · Dia ${x.dia}` || JSON.stringify(r.itens) !== JSON.stringify(x.itens)) rotOk = false;
  }
  ok(`${p} rotinaDoDia gera id desafio:<id>:<dia>`, rotOk);
  const r1 = rotinaDoDia(d, 1);
  r1.itens[0].series = 99;
  ok(`${p} rotinaDoDia devolve cópia`, d.diasLista[0].itens[0].series !== 99);
}

// Regras específicas do catálogo
const b = (id: string) => buscarDesafioPronto(id)!;
ok("prancha-30 progride em segundos", /s$/.test(b("prancha-30").diasLista[0].itens[0].reps) && parseInt(b("prancha-30").diasLista[29].itens[0].reps) > parseInt(b("prancha-30").diasLista[0].itens[0].reps));
ok("agachamento-100-21 chega a 100 no último dia", b("agachamento-100-21").diasLista[20].itens.filter((it) => it.exId === "Bodyweight_Squat").reduce((a, it) => a + it.series * Number(it.reps), 0) === 100);
ok("cardio-casa-14 usa circuitos por tempo", b("cardio-casa-14").diasLista.filter((x) => !x.leve).every((x) => x.itens.every((it) => /s$/.test(it.reps))));
{
  const v = b("volta-ao-jogo-7");
  ok("volta-ao-jogo-7: faixa real dentro do texto 15–20 min", v.minutosMin >= 15 && v.minutosMax <= 20 && /15–20 min/.test(v.resumo), `${v.minutosMin}–${v.minutosMax}`);
}
ok("gluteo-perna-28 sem saltos (iniciante em casa)", b("gluteo-perna-28").diasLista.every((x) => x.itens.every((it) => !/Jump/.test(it.exId))));
ok("seca-barriga-20 sem tesoura/flutter nas semanas 1–2", b("seca-barriga-20").diasLista.slice(0, 14).every((x) => x.itens.every((it) => it.exId !== "Flutter_Kicks" && it.exId !== "Scissor_Kick")));
ok("seca-barriga-20 aviso de lombar", /lombar/i.test(b("seca-barriga-20").aviso ?? ""));
for (const d of DESAFIOS_PRONTOS) {
  if (d.diasLista.some((x) => x.itens.some((it) => it.exId === "Bench_Dips"))) ok(`[${d.id}] aviso de ombro onde há Bench_Dips`, /ombro/i.test(d.aviso ?? ""));
}
{
  const pr = b("prancha-30").diasLista;
  const topo = Math.max(...pr.flatMap((x) => x.itens.filter((it) => it.exId === "Plank").map((it) => parseInt(it.reps))));
  ok("prancha-30 topo entre 60 e 75 s", topo >= 60 && topo <= 75, String(topo));
}
ok("flexao-do-zero-30 começa inclinada e termina no chão", b("flexao-do-zero-30").diasLista[0].itens[0].exId === "Incline_Push-Up" && b("flexao-do-zero-30").diasLista[29].itens[0].exId === "Pushups");

if (semPT.size) console.log(`Aviso: ids sem tradução PT: ${[...semPT].join(", ")}`);
if (semMidia.size) console.log(`Aviso: ids sem mídia animada: ${[...semMidia].join(", ")}`);
for (const d of DESAFIOS_PRONTOS) console.log(`  ${d.emoji} ${d.nome} — ${d.dias} dias, ~${d.minutos} min (${d.minutosMin}–${d.minutosMax}), ${d.diasLista.filter((x) => x.leve).length} leves`);

console.log(`${total - falhas}/${total} verificações passaram`);
if (falhas) process.exit(1);
