// Testa a adaptação das missões por intensidade. Desenvolvido por Leandro Muniz.
import { readFileSync } from "node:fs";
import { MISSOES, adaptarMissao, ajustarIntensidade, intensidadeDoPerfil, type Intensidade } from "../lib/missoes.ts";
const rep = JSON.parse(readFileSync("public/data/repdb.json", "utf8"));
const pt = JSON.parse(readFileSync("public/data/exercicios-pt.json", "utf8"));
let ok = 0, falhas = 0;
const t = (c: boolean, m: string) => (c ? ok++ : (falhas++, console.log("FALHA", m)));
const s = (r: string) => parseInt(r, 10);
for (const m of MISSOES) {
  for (const int of ["leve", "normal", "forte"] as Intensidade[]) {
    const a = adaptarMissao(m, int);
    t(a.id === m.id, `${m.id} mantém id`);
    t(a.minutos > 0 || m.tipo === "habito" || m.minutos === 0, `${m.id}/${int} minutos`);
    for (const x of a.itens ?? []) {
      t(!!rep[x.exId], `${m.id}/${int} ${x.exId} tem foto`);
      t(!!pt[x.exId]?.nome, `${m.id}/${int} ${x.exId} tem nome PT`);
      t(x.series >= 1 && s(x.reps) > 0, `${m.id}/${int} ${x.exId} reps válidas`);
    }
    const ids = (a.itens ?? []).map((x) => x.exId);
    t(new Set(ids).size === ids.length, `${m.id}/${int} sem repetidos ${ids}`);
    t(!/undefined|NaN/.test(a.meta + a.nome + a.descricao), `${m.id}/${int} textos`);
  }
}
const sete = MISSOES.find((m) => m.id === "treino-7min")!;
const L = adaptarMissao(sete, "leve"), F = adaptarMissao(sete, "forte");
t(!L.itens!.some((x) => /Jump|Pushups|Mountain|Lunge/.test(x.exId)), "7min leve sem salto/flexão cheia/afundo");
t(L.itens!.every((x) => x.reps === "20s"), "7min leve 20 s");
t(L.itens!.slice(0, -1).every((x) => x.descanso === 20), "7min leve 20 s de pausa");
t(L.nivel === "Fácil" && F.nivel === "Difícil", "níveis exibidos");
t(F.itens!.every((x) => x.reps === "40s" && x.series === 2), "7min forte 40 s x2");
t(L.meta === "12 exercícios · 20 s cada", "meta leve: " + L.meta);
t(F.meta === "12 exercícios · 40 s cada · 2 voltas", "meta forte: " + F.meta);
const corr = MISSOES.find((m) => m.id === "corra-2km")!;
t(adaptarMissao(corr, "leve").distanciaKm === 1 && adaptarMissao(corr, "forte").distanciaKm === 3, "corrida 1/3 km");
t(adaptarMissao(corr, "leve").nome === "Corra 1 km", "nome corrida");
const cam = MISSOES.find((m) => m.id === "caminhada-20min")!;
t(adaptarMissao(cam, "leve").nome === "Caminhada de 15 min" && adaptarMissao(cam, "forte").alvoMin === 30, "caminhada");
const flex = adaptarMissao(MISSOES.find((m) => m.id === "flexoes-20")!, "leve");
t(flex.itens![0].exId === "Incline_Push-Up" && flex.itens![0].reps === "7", "flexões leve inclinada 7: " + JSON.stringify(flex.itens));
t(adaptarMissao(MISSOES.find((m) => m.id === "prancha-1min")!, "leve").itens![0].reps === "30s", "prancha 30 s");
t(adaptarMissao(MISSOES.find((m) => m.id === "prancha-1min")!, "forte").itens![0].reps === "90s", "prancha 90 s");
t(intensidadeDoPerfil("Iniciante") === "leve" && intensidadeDoPerfil(undefined) === "leve" && intensidadeDoPerfil("Intermediário") === "normal" && intensidadeDoPerfil("Avançado") === "forte", "perfil");
t(ajustarIntensidade("normal", "dificil") === "leve" && ajustarIntensidade("leve", "dificil") === "leve" && ajustarIntensidade("normal", "facil") === "forte" && ajustarIntensidade("forte", "facil") === "forte" && ajustarIntensidade("leve", "certo") === "leve", "ajuste");
console.log(`${ok} ok / ${falhas} falhas`);
if (falhas) process.exit(1);
