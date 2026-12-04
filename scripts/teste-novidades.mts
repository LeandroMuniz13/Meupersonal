// Verificações das novidades (dez/2026): check-in semanal, registro rápido e placar dos desafios.
// Rodar: npx tsx scripts/teste-novidades.mts — Desenvolvido por Leandro Muniz.
import { contar, metaDaSemana, precisaCheckin, resumoSemanaPassada, sugerirMetas, textoCheckinParaIA, textoMeta, type CheckIn, type DadosSemana } from "../lib/checkin";
import { refeicaoPeloHorario, textoRegistro } from "../components/RegistroRefeicao";
import { CODIGO_DESAFIO, mensagemConvite, unidade, valorDesafio } from "../lib/desafios";
import { validarApelido } from "../lib/liga";
import { semanaISO } from "../lib/xp";
import type { EventoXP } from "../lib/xp-tipos";

let ok = 0, falhas = 0;
const chk = (nome: string, cond: boolean, extra?: unknown) => {
  if (cond) { ok++; console.log("  ✔", nome); } else { falhas++; console.log("  ✘", nome, extra ?? ""); }
};

// semana fixa: hoje = quarta 2026-12-02 (semana 30/11–06/12); passada = 23/11–29/11
const HOJE = "2026-12-02";
const atual = semanaISO(HOJE);
const passada = semanaISO("2026-11-25");
const sess = (data: string, feita = true) => ({ id: data, rotinaId: null, rotinaNome: "A", inicio: `${data}T15:00:00.000Z`, fim: `${data}T16:00:00.000Z`, exercicios: [{ exId: "x", repsAlvo: "10", descanso: 60, series: [{ reps: 10, carga: 10, feita }] }] }) as never;
const dados: DadosSemana = {
  historico: [sess("2026-11-23"), sess("2026-11-25"), sess("2026-11-27", false), sess("2026-12-01")],
  dietaHist: [
    { data: "2026-11-23", feitas: 5, total: 5, agua: 8 },
    { data: "2026-11-24", feitas: 2, total: 5, agua: 9 },
    { data: "2026-11-26", feitas: 5, total: 5, agua: 4 },
    { data: "2026-11-16", feitas: 5, total: 5, agua: 8 }
  ],
  dia: { data: HOJE, feitas: ["cafe"], agua: 3, variantes: {} },
  totalRefeicoes: 5,
  pesagens: [{ data: "2026-11-18T10:00:00.000Z", peso: 80 }, { data: "2026-11-24T10:00:00.000Z", peso: 79 }, { data: "2026-11-28T10:00:00.000Z", peso: 78.6 }],
  metaCopos: 8,
  treinosMeta: 4
};

console.log("1. Check-in: resumo da semana passada");
chk(`semana atual começa na segunda (${atual.inicio})`, atual.inicio === "2026-11-30" && atual.fim === "2026-12-06");
const r = resumoSemanaPassada(dados, [], HOJE);
chk("2 treinos (o de séries não feitas não conta)", r.treinos === 2, r.treinos);
chk("2 dias de dieta completa, 3 com registro, 2 com água na meta", r.diasDietaCompleta === 2 && r.diasComRegistro === 3 && r.diasAgua === 2, r);
chk("2 pesagens, peso médio 78,8 vs 80 antes", r.pesagens === 2 && r.pesoMedio === 78.8 && r.pesoMedioAnterior === 80, r);
const sug = sugerirMetas(r);
chk("sugere treinos 3 (um passo acima, sem passar de 4)", sug[0].tipo === "treinos" && sug[0].alvo === 3, sug[0]);
chk("com poucos registros sugere 'registrar' em vez de 'dieta'", sug.some((m) => m.tipo === "registro") && !sug.some((m) => m.tipo === "dieta"));
chk("texto da meta no singular/plural", textoMeta("treinos", 1) === "Treinar 1 vez" && textoMeta("agua", 5) === "Bater a meta de água em 5 dias");

console.log("2. Check-in: quando aparece e progresso da meta");
chk("aparece para quem usa o app desde antes da semana", precisaCheckin([], dados, "2026-11-10T00:00:00.000Z", HOJE));
chk("não aparece para quem começou nesta semana", !precisaCheckin([], dados, "2026-12-01T00:00:00.000Z", HOJE));
const ck: CheckIn = { semana: atual.id, criado: `${HOJE}T12:00:00.000Z`, resumo: r, meta: sug[0] };
chk("não aparece depois de feito", !precisaCheckin([ck], dados, "2026-11-10T00:00:00.000Z", HOJE));
const m = metaDaSemana([ck], dados, HOJE);
chk("progresso da meta desta semana = 1/3 treinos", m.progresso?.atual === 1 && m.progresso.alvo === 3 && !m.progresso.cumprida, m.progresso);
chk("dia aberto de hoje entra nos registros", contar(dados, atual.inicio, atual.fim).diasComRegistro === 1);
const ckPassado: CheckIn = { ...ck, semana: passada.id, meta: { tipo: "treinos", alvo: 2, texto: "Treinar 2 vezes" } };
const r2 = resumoSemanaPassada(dados, [ckPassado], HOJE);
chk("meta da semana passada aparece cumprida (2/2)", r2.metaAnterior?.cumprida === true && r2.metaAnterior.atual === 2, r2.metaAnterior);
chk("texto para o Personal cita meta e pede para perguntar antes de mudar", /meta da semana passada/.test(textoCheckinParaIA(r2, sug[0])) && /pergunte antes/.test(textoCheckinParaIA(r2, sug[0])));

console.log("3. Registro rápido");
const refs = [{ id: "cafe", nome: "Café da manhã", feita: true }, { id: "lanche1", nome: "Lanche", feita: false }, { id: "almoco", nome: "Almoço", feita: false }, { id: "lanche2", nome: "Lanche da tarde", feita: false }, { id: "jantar", nome: "Jantar", feita: false }];
chk("8h com café feito → lanche da manhã", refeicaoPeloHorario(refs, 8) === "lanche1");
chk("13h → almoço", refeicaoPeloHorario(refs, 13) === "almoco");
chk("21h → jantar", refeicaoPeloHorario(refs, 21) === "jantar");
chk("3 refeições às 16h (sem lanche) → jantar", refeicaoPeloHorario([refs[0], refs[2], refs[4]], 16) === "jantar");
const t = textoRegistro(refs[2], "  arroz, feijão e bife ", true);
chk("texto marca COM FOTO, refeição e descrição", t.startsWith("REGISTRO RÁPIDO COM FOTO") && t.includes("Almoço (almoco)") && t.includes("“arroz, feijão e bife”"), t);
chk("só foto: descreve 'o que aparece na foto'", textoRegistro(refs[2], "", true).includes("o que aparece na foto"));
chk("descrição gigante é cortada em 600", textoRegistro(refs[2], "a".repeat(2000), false).length < 800);

console.log("4. Desafios: placar a partir do XP");
const ev = (data: string, tipo: EventoXP["tipo"], xp: number): EventoXP => ({ data, tipo, xp, rotulo: tipo }) as EventoXP;
const eventos = [
  ev("2026-12-01", "treino", 50), ev("2026-12-01", "agua", 5),
  ev("2026-12-02", "refeicao", 10), ev("2026-12-02", "refeicao", 10), ev("2026-12-02", "sequencia", 100),
  ev("2026-12-03", "treino", 50), ev("2026-12-03", "treino", 50),
  ev("2026-11-29", "treino", 50) // antes do desafio
];
const x = { eventos };
chk("treinos = 3 (fora do período não conta)", valorDesafio("treinos", "2026-12-01", "2026-12-07", x) === 3);
chk("xp = 175 (sem bônus de sequência)", valorDesafio("xp", "2026-12-01", "2026-12-07", x) === 175, valorDesafio("xp", "2026-12-01", "2026-12-07", x));
chk("dias ativos = 2 (dia com 20 XP não conta)", valorDesafio("dias-ativos", "2026-12-01", "2026-12-07", x) === 2);
chk("código válido / inválido (sem 0, O, 1, I, L)", CODIGO_DESAFIO.test("K7Q2MZ") && !CODIGO_DESAFIO.test("K7Q2M0") && !CODIGO_DESAFIO.test("ABCDE"));
chk("unidade no singular/plural", unidade("treinos", 1) === "1 treino" && unidade("dias-ativos", 3) === "3 dias" && unidade("xp", 1200) === "1.200 XP");
const conv = mensagemConvite({ nome: "Verão", codigo: "K7Q2MZ", metrica: "treinos", fim: "2026-12-14" });
chk("convite tem link com ?desafio=, código e data", conv.includes("/?desafio=K7Q2MZ") && conv.includes("14/12") && conv.includes("treinos"), conv);

console.log("5. Apelido só com letras latinas (igual ao servidor)");
chk("aceita acentos do português", validarApelido("João Ção_1") === null);
chk("recusa cirílico que imita latino", validarApelido("Lеandro") !== null); // 'е' cirílico
chk("recusa emoji", validarApelido("Leo 💪") !== null);

console.log(`\n${ok}/${ok + falhas} verificações passaram.`);
if (falhas) process.exit(1);
