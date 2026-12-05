// Teste do progresso dos desafios prontos (lib/desafios-progresso.ts) e das ferramentas
// entrar_desafio / fazer_dia_desafio do agente (lib/agente.ts).
// Rodar: TZ=America/Sao_Paulo npx tsx scripts/teste-desafios-progresso.mts
// (o script sempre se re-executa em America/Sao_Paulo: os casos de virada de dia usam horário de SP)
// Desenvolvido por Leandro Muniz.
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

if (process.env.TZ !== "America/Sao_Paulo") {
  const r = spawnSync(process.execPath, [...process.execArgv, fileURLToPath(import.meta.url)], { stdio: "inherit", env: { ...process.env, TZ: "America/Sao_Paulo" } });
  process.exit(r.status ?? 1);
}

const { buscarDesafioPronto, rotinaDoDia } = await import("../lib/desafios-prontos");
const P = await import("../lib/desafios-progresso");
const { criarExecutor } = await import("../lib/agente");
const { restricoesVazias } = await import("../lib/progresso");
type Sessao = import("../lib/types").Sessao;
type Insc = import("../lib/desafios-progresso").InscricaoDesafio;
type Acoes = import("../lib/agente").Acoes;
type EstadoApp = import("../lib/agente").EstadoApp;

let total = 0;
let falhas = 0;
function ok(cond: unknown, nome: string, extra?: unknown) {
  total++;
  if (cond) console.log(`  ✔ ${nome}`);
  else {
    falhas++;
    console.log(`  ✘ ${nome}`, extra !== undefined ? JSON.stringify(extra) : "");
  }
}

const D = buscarDesafioPronto("volta-ao-jogo-7")!; // 7 dias
const PR = buscarDesafioPronto("prancha-30")!;
let seq = 0;
/** sessão finalizada no instante ISO `fim` (fuso explícito no texto) */
function sessao(id: string, dia: number, fim: string, opts: { semSeries?: boolean; naoFeitas?: boolean; rotinaId?: string } = {}): Sessao {
  return {
    id: `s${++seq}`,
    rotinaId: opts.rotinaId ?? `desafio:${id}:${dia}`,
    rotinaNome: "x",
    inicio: new Date(Date.parse(fim) - 20 * 60000).toISOString(),
    fim: new Date(fim).toISOString(),
    exercicios: opts.semSeries ? [] : [{ exId: "Plank", repsAlvo: "20s", descanso: 45, series: [{ reps: 20, carga: 0, feita: !opts.naoFeitas }] }]
  };
}
const ins = (id: string, inicio: string, extra: Partial<Insc> = {}): Insc => ({ id, inicio, status: "ativo", ...extra });
const BR = (d: string, h = "19:00") => `${d}T${h}:00-03:00`;

console.log(`\nfuso: ${process.env.TZ}`);

console.log("\n1) básico e dataLocal");
{
  ok(P.dataLocal(BR("2026-03-10", "23:30")) === "2026-03-10", "23:30 em SP continua no mesmo dia (UTC já é dia seguinte)", P.dataLocal(BR("2026-03-10", "23:30")));
  ok(P.dataLocal(BR("2026-03-11", "00:10")) === "2026-03-11", "00:10 em SP é o dia novo");
  const p = P.progressoDesafio(D, ins(D.id, "2026-03-10"), [], "2026-03-10");
  ok(p.feitos === 0 && p.proximo === 1 && p.atraso === 0 && p.sequencia === 0 && p.pct === 0 && !p.concluido && !p.fezHoje, "sem treinos: dia 1, sem atraso", p);
}

console.log("\n2) virada de dia / fuso");
{
  // treino finalizado 23:50 do dia 10 (02:50Z do dia 11) conta para o dia 10
  const h = [sessao(D.id, 1, BR("2026-03-10", "23:50"))];
  const p = P.progressoDesafio(D, ins(D.id, "2026-03-10"), h, "2026-03-10");
  ok(p.fezHoje && p.datas[0] === "2026-03-10", "treino 23:50 conta como hoje (local), não amanhã", p.datas);
  const p2 = P.progressoDesafio(D, ins(D.id, "2026-03-10"), h, "2026-03-11");
  ok(!p2.fezHoje && p2.sequencia === 1 && p2.atraso === 0, "no dia seguinte: sequência 1 (ontem), sem atraso", p2);
  // treino que começa 23:50 e termina 00:15: conta pela data do fim
  const s = sessao(D.id, 1, BR("2026-03-11", "00:15"));
  const p3 = P.progressoDesafio(D, ins(D.id, "2026-03-10"), [s], "2026-03-11");
  ok(p3.fezHoje, "treino que cruza a meia-noite conta pelo fim");
  // treino feito antes da inscrição (dia anterior) não conta
  const p4 = P.progressoDesafio(D, ins(D.id, "2026-03-11"), [sessao(D.id, 1, BR("2026-03-10", "23:59"))], "2026-03-11");
  ok(p4.feitos === 0, "treino da véspera da inscrição não conta", p4);
}

console.log("\n3) treino sem séries / outro desafio / dia inválido");
{
  const i = ins(D.id, "2026-03-10");
  const h = [
    sessao(D.id, 1, BR("2026-03-10"), { semSeries: true }),
    sessao(D.id, 2, BR("2026-03-10"), { naoFeitas: true }),
    sessao(PR.id, 3, BR("2026-03-10")),
    sessao(D.id, 99, BR("2026-03-10")),
    sessao(D.id, 0, BR("2026-03-10")),
    sessao(D.id, 1, BR("2026-03-10"), { rotinaId: `desafio:${D.id}:1:extra` }),
    sessao(D.id, 1, BR("2026-03-10"), { rotinaId: `desafio:${D.id}-x:1` })
  ];
  const p = P.progressoDesafio(D, i, h, "2026-03-10");
  ok(p.feitos === 0 && !p.fezHoje, "ignora: sem exercícios, só séries não feitas, outro desafio, dia 99, dia 0, ids malformados", p);
  ok(P.diaDoTreino({ rotinaId: `desafio:${D.id}:3` }, D.id) === 3 && P.diaDoTreino({ rotinaId: null }, D.id) === null, "diaDoTreino lê o número e tolera null");
}

console.log("\n4) dias fora de ordem e dois dias no mesmo dia");
{
  const i = ins(D.id, "2026-03-10");
  const h = [sessao(D.id, 1, BR("2026-03-10")), sessao(D.id, 3, BR("2026-03-11")), sessao(D.id, 3, BR("2026-03-11", "20:00"))];
  const p = P.progressoDesafio(D, i, h, "2026-03-11");
  ok(p.feitos === 2 && p.diasFeitos.join() === "1,3" && p.proximo === 2, "fez 1 e 3: próximo é o 2, dia repetido conta 1x", p);
  const h2 = [sessao(D.id, 1, BR("2026-03-10", "08:00")), sessao(D.id, 2, BR("2026-03-10", "20:00"))];
  const p2 = P.progressoDesafio(D, i, h2, "2026-03-10");
  ok(p2.feitos === 2 && p2.proximo === 3 && p2.datas.length === 1 && p2.sequencia === 1 && p2.atraso === 0, "dois dias no mesmo dia: 2 feitos, 1 data, sequência 1, sem atraso", p2);
  const p3 = P.progressoDesafio(D, i, h2, "2026-03-12");
  ok(p3.atraso === 0, "adiantou 1 dia e pulou o seguinte: ainda sem atraso", p3);
}

console.log("\n5) atraso");
{
  const i = ins(D.id, "2026-03-10");
  ok(P.progressoDesafio(D, i, [], "2026-03-12").atraso === 2, "2 dias passados sem treinar = 2 de atraso (hoje ainda pendente)");
  const h = [sessao(D.id, 1, BR("2026-03-10")), sessao(D.id, 2, BR("2026-03-12"))];
  const p = P.progressoDesafio(D, i, h, "2026-03-12");
  ok(p.atraso === 1, "fez dia 1 e hoje o dia 2, faltou ontem = 1 de atraso", p);
  ok(P.progressoDesafio(D, i, [], "2026-03-09").atraso === 0, "relógio antes do início: atraso 0 (sem negativo)");
  // atraso nunca passa do que falta
  const h6 = [1, 2, 3, 4, 5].map((n) => sessao(D.id, n, BR("2026-03-10", `0${n}:00`)));
  const pf = P.progressoDesafio(D, i, [...h6, sessao(D.id, 6, BR("2026-03-30"))], "2026-03-30");
  ok(pf.atraso <= D.dias - pf.feitos && pf.atraso === 1, "muito depois do fim: atraso limitado ao que falta (1)", pf);
  const pg = P.progressoDesafio(D, i, h6, "2026-04-30");
  ok(pg.atraso === 2, "muito depois do fim, sem treinar hoje: atraso = dias que faltam (2)", pg);
}

console.log("\n6) sequência");
{
  const i = ins(D.id, "2026-03-10");
  const h = [sessao(D.id, 1, BR("2026-03-10")), sessao(D.id, 2, BR("2026-03-11")), sessao(D.id, 3, BR("2026-03-12"))];
  ok(P.progressoDesafio(D, i, h, "2026-03-12").sequencia === 3, "3 dias seguidos até hoje = 3");
  ok(P.progressoDesafio(D, i, h, "2026-03-13").sequencia === 3, "hoje ainda não fez: conta até ontem = 3");
  ok(P.progressoDesafio(D, i, h, "2026-03-14").sequencia === 0, "pulou ontem: sequência zera");
  const furo = [sessao(D.id, 1, BR("2026-03-10")), sessao(D.id, 2, BR("2026-03-12"))];
  ok(P.progressoDesafio(D, i, furo, "2026-03-12").sequencia === 1, "buraco no meio quebra a sequência");
  // mudança de mês/ano
  const vira = [sessao(D.id, 1, BR("2026-12-31")), sessao(D.id, 2, BR("2027-01-01"))];
  ok(P.progressoDesafio(D, ins(D.id, "2026-12-31"), vira, "2027-01-01").sequencia === 2, "sequência atravessa virada de ano");
}

console.log("\n7) concluído");
{
  const i = ins(D.id, "2026-03-10");
  const h = [1, 2, 3, 4, 5, 6, 7].map((n) => sessao(D.id, n, BR(`2026-03-${String(9 + n).padStart(2, "0")}`)));
  const p = P.progressoDesafio(D, i, h, "2026-03-20");
  ok(p.concluido && p.proximo === null && p.pct === 100 && p.atraso === 0 && p.feitos === 7, "7/7: concluído, 100%, sem atraso", p);
}

console.log("\n8) reinscrever depois de desistir");
{
  const antigos = [sessao(D.id, 1, BR("2026-03-01")), sessao(D.id, 2, BR("2026-03-02"))];
  const lista: Insc[] = [ins(D.id, "2026-03-01", { status: "abandonado", fim: "2026-03-03" })];
  const r = P.entrarNoDesafio(lista, D.id, "2026-03-10", new Date(BR("2026-03-10", "09:00")));
  ok(r.ok && r.lista.length === 2, "pode reentrar depois de desistir (antiga fica no histórico)", r);
  const nova = r.ok ? r.lista.find((x) => x.status === "ativo")! : null!;
  ok(nova.inicio === "2026-03-10" && !!nova.desde, "nova inscrição com início hoje e instante 'desde'", nova);
  ok(P.progressoDesafio(D, nova, antigos, "2026-03-10").feitos === 0, "progresso antigo (dias anteriores) não conta");
  // mesmo dia: fez o dia 1 de manhã, desistiu, reentrou à tarde
  const manha = [sessao(D.id, 1, BR("2026-03-10", "08:00"))];
  const l2: Insc[] = [ins(D.id, "2026-03-10", { status: "abandonado", fim: "2026-03-10", desde: new Date(BR("2026-03-10", "07:00")).toISOString() })];
  const r2 = P.entrarNoDesafio(l2, D.id, "2026-03-10", new Date(BR("2026-03-10", "15:00")));
  const n2 = r2.ok ? r2.lista.find((x) => x.status === "ativo")! : null!;
  ok(r2.ok && r2.lista.length === 1, "reentrar no mesmo dia substitui a abandonada do dia", r2);
  ok(P.progressoDesafio(D, n2, manha, "2026-03-10").feitos === 0, "treino de antes da reinscrição no MESMO dia não conta (usa 'desde')");
  ok(P.progressoDesafio(D, n2, [...manha, sessao(D.id, 1, BR("2026-03-10", "16:00"))], "2026-03-10").feitos === 1, "treino depois da reinscrição conta");
  // inscrição antiga sem 'desde' (dado de versão anterior) continua funcionando
  ok(P.progressoDesafio(D, ins(D.id, "2026-03-10"), manha, "2026-03-10").feitos === 1, "inscrição sem 'desde' (legado) conta pelo dia");
  // entrar com hoje diferente do relógio (teste/fuso): não grava 'desde' errado
  const r3 = P.entrarNoDesafio([], D.id, "2026-01-01", new Date(BR("2026-03-10")));
  ok(r3.ok && !r3.lista[0].desde, "hoje ≠ relógio: não grava 'desde'", r3);
}

console.log("\n9) limite de ativos e validação");
{
  const tres: Insc[] = ["seca-barriga-20", "prancha-30", "cardio-casa-14"].map((id) => ins(id, "2026-03-01"));
  const r = P.entrarNoDesafio(tres, D.id, "2026-03-10");
  ok(!r.ok && /3 desafios ativos/.test(r.motivo), "4º ativo é recusado", r);
  const r2 = P.entrarNoDesafio([...tres.slice(0, 2), { ...tres[2], status: "concluido" }], D.id, "2026-03-10");
  ok(r2.ok, "concluído não conta no limite");
  const r3 = P.entrarNoDesafio([ins(D.id, "2026-03-01")], D.id, "2026-03-10");
  ok(!r3.ok && /já está/.test(r3.motivo), "não entra 2x no mesmo", r3);
  ok(!P.entrarNoDesafio([], "nao-existe").ok, "id inexistente recusado");
  const v = P.inscricoesValidas([ins(D.id, "2026-03-01"), ins(D.id, "2026-03-01"), ins("xx", "2026-03-01"), { id: D.id, inicio: "ontem", status: "ativo" }, null, 3, { ...ins(D.id, "2026-03-02"), status: "pausado" }]);
  ok(v.length === 1, "inscricoesValidas: tira duplicadas, id/data/status inválidos", v);
  ok(P.inscricoesValidas("lixo").length === 0, "inscricoesValidas tolera lixo");
  const txt = P.desafiosEmTexto([ins(D.id, "2026-03-10"), ins(PR.id, "2026-02-01", { status: "concluido" })], [sessao(D.id, 1, BR("2026-03-10"))], "2026-03-12");
  ok(/Volta ao Jogo 7 dias \(id volta-ao-jogo-7\): 1\/7 dias feitos, próximo: dia 2, 1 dia\(s\) de atraso/.test(txt) && /Concluídos: Prancha 30 dias/.test(txt), "desafiosEmTexto resume progresso e concluídos", txt);
  ok(/Nenhum desafio ativo/.test(P.desafiosEmTexto([], [])), "desafiosEmTexto sem ativos");
  const h7 = [1, 2, 3, 4, 5, 6, 7].map((n) => sessao(D.id, n, BR(`2026-03-0${n}`)));
  ok(/TERMINOU: falta pegar a medalha/.test(P.desafiosEmTexto([ins(D.id, "2026-03-01")], h7, "2026-03-08")), "desafiosEmTexto avisa a IA quando terminou e falta a medalha");
}

console.log("\n10) rotinaDoDia (contrato do id)");
{
  const r = rotinaDoDia(D, 3);
  ok(r.id === `desafio:${D.id}:3` && P.diaDoTreino({ rotinaId: r.id }, D.id) === 3, "id da rotina é lido de volta como dia 3", r.id);
  ok(rotinaDoDia(D, 99).id === `desafio:${D.id}:7` && rotinaDoDia(D, 0).id === `desafio:${D.id}:1`, "dia fora da faixa é limitado");
}

console.log("\n11) ferramentas do agente (criarExecutor + Acoes falsas)");
{
  // app falso que usa as funções reais, com estado "vivo" como no page.tsx
  function criarApp(historico: Sessao[], inicial: Insc[] = [], hoje = "2026-03-10") {
    const log: [string, unknown][] = [];
    let inscricoes = inicial;
    const congelado = {
      exercicios: [],
      rotinas: [],
      favoritos: [],
      dia: { data: hoje, feitas: [], agua: 0, variantes: {} },
      pref: { tipo: "onivoro", evita: [], refeicoes: 5, whey: true },
      metas: null,
      perfil: null,
      pesagens: [],
      sessaoAtiva: false,
      restricoes: { ...restricoesVazias },
      ajuste: null,
      progresso: {},
      tema: "verde"
    } as unknown as EstadoApp;
    const reg = (nome: string) => (...a: unknown[]) => void log.push([nome, a.length > 1 ? a : a[0]]);
    const acoes: Acoes = {
      estado: () => congelado,
      navegar: reg("navegar"),
      filtrarMusculo: reg("filtrarMusculo"),
      abrirExercicio: reg("abrirExercicio"),
      salvarRotina: reg("salvarRotina"),
      excluirRotina: reg("excluirRotina"),
      iniciarRotina: reg("iniciarRotina"),
      definirDieta: reg("definirDieta"),
      marcarRefeicao: reg("marcarRefeicao"),
      definirRefeicaoDia: reg("definirRefeicaoDia"),
    registrarExtra: reg("registrarExtra"),
    removerExtra: reg("removerExtra"),
      ajustarAgua: reg("ajustarAgua"),
      registrarPeso: reg("registrarPeso"),
      favoritar: reg("favoritar"),
      abrirAvaliacao: reg("abrirAvaliacao"),
      abrirPlano: reg("abrirPlano"),
      definirRestricoes: reg("definirRestricoes"),
      ajustarMetas: reg("ajustarMetas"),
      atualizarPerfil: reg("atualizarPerfil"),
      definirTema: reg("definirTema"),
      entrarDesafio: (id) => {
        const r = P.entrarNoDesafio(inscricoes, id, hoje);
        if (!r.ok) return r.motivo;
        inscricoes = r.lista;
        log.push(["entrarDesafio", id]);
        return null;
      },
      fazerDiaDesafio: (id) => {
        const d = buscarDesafioPronto(id);
        const insc = inscricoes.find((i) => i.id === id && i.status === "ativo");
        if (!d || !insc) return "A pessoa não está nesse desafio. Use entrar_desafio antes.";
        const p = P.progressoDesafio(d, insc, historico, hoje);
        if (!p.proximo) return "Esse desafio já terminou: falta só pegar a medalha na aba Desafios.";
        log.push(["iniciar", rotinaDoDia(d, p.proximo).id]);
        return null;
      }
    };
    return { log, acoes, insc: () => inscricoes };
  }

  const app = criarApp([]);
  const exec = criarExecutor(() => app.acoes);
  const r0 = exec("fazer_dia_desafio", { id: D.id });
  ok(!r0.ok && /entrar_desafio antes/.test(r0.resultado), "fazer_dia sem inscrição falha com orientação", r0);
  const r1 = exec("entrar_desafio", { id: D.id });
  ok(r1.ok && /Volta ao Jogo/.test(r1.resultado) && app.insc().length === 1, "entrar_desafio inscreve", r1);
  const r2 = exec("fazer_dia_desafio", { id: D.id });
  ok(r2.ok && app.log.some((l) => l[0] === "iniciar" && l[1] === `desafio:${D.id}:1`), "fazer_dia abre o dia 1 no mesmo turno (estado vivo)", app.log);
  const r3 = exec("entrar_desafio", { id: D.id });
  ok(!r3.ok && /já está/.test(r3.resultado), "entrar 2x devolve o motivo", r3);
  const r4 = exec("entrar_desafio", { id: "inventado" });
  ok(!r4.ok && /não encontrado/i.test(r4.resultado), "id inventado recusado", r4);
  const r4b = exec("entrar_desafio", {});
  ok(!r4b.ok, "sem id recusado", r4b);
  exec("entrar_desafio", { id: "prancha-30" });
  exec("entrar_desafio", { id: "seca-barriga-20" });
  const r5 = exec("entrar_desafio", { id: "cardio-casa-14" });
  ok(!r5.ok && /3 desafios ativos/.test(r5.resultado) && app.insc().length === 3, "4º desafio pelo agente recusado", r5);

  // progresso: já fez dias 1 e 2 → abre o 3
  const h = [sessao(D.id, 1, BR("2026-03-08")), sessao(D.id, 2, BR("2026-03-09"))];
  const app2 = criarApp(h, [ins(D.id, "2026-03-08")]);
  const r6 = criarExecutor(() => app2.acoes)("fazer_dia_desafio", { id: D.id });
  ok(r6.ok && app2.log.some((l) => l[1] === `desafio:${D.id}:3`), "fazer_dia abre o próximo dia (3)", app2.log);
  // terminado
  const h7 = [1, 2, 3, 4, 5, 6, 7].map((n) => sessao(D.id, n, BR(`2026-03-0${n}`)));
  const app3 = criarApp(h7, [ins(D.id, "2026-03-01")]);
  const r7 = criarExecutor(() => app3.acoes)("fazer_dia_desafio", { id: D.id });
  ok(!r7.ok && /medalha/.test(r7.resultado), "desafio terminado: pede para pegar a medalha", r7);
  // app sem suporte a desafios
  const app4 = criarApp([]);
  const semDesafio = { ...app4.acoes, entrarDesafio: undefined, fazerDiaDesafio: undefined } as Acoes;
  const r8 = criarExecutor(() => semDesafio)("entrar_desafio", { id: D.id });
  ok(!r8.ok && /não tem desafios/.test(r8.resultado), "versão sem desafios responde sem quebrar", r8);
}

console.log(`\n${total - falhas}/${total} verificações passaram`);
process.exit(falhas ? 1 : 0);
