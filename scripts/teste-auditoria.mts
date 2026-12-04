// Verificações das correções da auditoria (dez/2026). Rodar: npx tsx scripts/teste-auditoria.mts
// Desenvolvido por Leandro Muniz.
import { calcularMetas, idsRefeicoes, montarCardapio, opcaoEscolhida } from "../lib/nutricao";
import { resumirProgresso } from "../lib/progresso";
import { consumoHoje } from "../lib/feedback";
import { validarBackup } from "../components/PerfilTela";
import type { Perfil, Pesagem } from "../lib/types";

let ok = 0, falhas = 0;
const chk = (nome: string, cond: boolean, extra?: unknown) => {
  if (cond) { ok++; console.log("  ✔", nome); } else { falhas++; console.log("  ✘", nome, extra ?? ""); }
};
const DIA = 86400000;
const iso = (diasAtras: number) => new Date(Date.now() - diasAtras * DIA).toISOString();
const base = { sexo: "M", idade: 30, peso: 75, altura: 178, local: "academia", dias: 4, experiencia: 1, flexoes: 20, barras: 5, agachamentos: 30, prancha: 60, lesoes: [], nivel: "Intermediário", pontos: 12 };

console.log("1. Leitura do progresso segue a estratégia das metas");
const hiper = { ...base, gordura: 18, metaGordura: 15, objetivo: "hipertrofia", data: iso(60) } as unknown as Perfil;
const subindo: Pesagem[] = Array.from({ length: 8 }, (_, i) => ({ data: iso(56 - i * 7), peso: 75 + i * 0.3 }));
const ajuste = calcularMetas(hiper).ajustePct;
const r1 = resumirProgresso(hiper, subindo, [], []);
chk(`superávit (${ajuste}%) + peso subindo 0,3/sem não vira "contrario"`, ajuste <= 0 || r1.situacao !== "contrario", r1);
const emag = { ...base, gordura: 28, metaGordura: 18, objetivo: "emagrecer", data: iso(60) } as unknown as Perfil;
chk("emagrecer + peso subindo continua 'contrario'", resumirProgresso(emag, subindo, [], []).situacao === "contrario");

console.log("2. Aderência conta dias sem registro e limita feitas ≤ total");
const hist = [{ data: new Date(Date.now() - DIA).toLocaleDateString("sv-SE"), feitas: 5, total: 5, agua: 8 }, { data: new Date(Date.now() - 4 * DIA).toLocaleDateString("sv-SE"), feitas: 9, total: 5, agua: 8 }];
const r2 = resumirProgresso(emag, [], [], hist);
chk(`2 dias cheios em 4 dias corridos = 50% (deu ${r2.aderenciaDieta}%)`, r2.aderenciaDieta === 50, r2.aderenciaDieta);

console.log("3. Frequência de treino não cobra iniciante");
const novo = { ...emag, dias: 4, data: iso(2) } as unknown as Perfil;
const sess = [{ id: "s", rotinaId: null, rotinaNome: "Treino", inicio: iso(0), fim: iso(0), exercicios: [] }] as never;
chk("1º treino não gera bronca de frequência", !/média/.test(resumirProgresso(novo, [], sess, []).leitura));

console.log("4. Opção escolhida é a mesma para tela, consumo e IA");
const metas = calcularMetas(emag);
const card = montarCardapio(metas.kcal, { tipo: "onivoro", evita: [], refeicoes: 5, whey: true });
const almoco = card.find((r) => r.id === "almoco")!;
const pers = { titulo: "Pão com salame", itens: [], kcal: 900, proteina: 30 } as never;
const dia = { data: "x", feitas: ["almoco"], agua: 0, variantes: { almoco: 2 }, personalizadas: { almoco: pers } };
const esc = opcaoEscolhida(almoco, dia);
chk("com refeição do Personal, variante 2 = opções[1]", esc.op?.titulo === almoco.opcoes[1].titulo && !esc.pers);
chk("consumoHoje conta a mesma opção", consumoHoje(dia, metas, { tipo: "onivoro", evita: [], refeicoes: 5, whey: true })!.kcal === Math.round(almoco.opcoes[1].kcal));
chk("índice fora da lista é limitado", opcaoEscolhida(almoco, { variantes: { almoco: 99 } }).op === almoco.opcoes[almoco.opcoes.length - 1]);
chk("ids de 3 refeições", idsRefeicoes(3).join() === "cafe,almoco,jantar");

console.log("5. Backup: só chaves conhecidas, tipos certos, sem credenciais");
const bom = { "fitbio:backup": JSON.stringify("2026-12-04"), "fitbio:historico": JSON.stringify([{ a: 1 }]), "fitbio:liga": JSON.stringify({ id: "x" }), "fitbio:ia-chat": "[]", "fitbio:qualquer": "1", "fitbio:tema": JSON.stringify("rosa") };
const v = validarBackup(bom)!;
chk("aceita histórico", !!v["fitbio:historico"]);
chk("ignora liga, chat, chave desconhecida e tema inválido", !v["fitbio:liga"] && !v["fitbio:ia-chat"] && !v["fitbio:qualquer"] && !v["fitbio:tema"]);
chk("recusa histórico como objeto (não string)", !validarBackup({ "fitbio:backup": "\"x\"", "fitbio:historico": [{}] } as never));
chk("recusa arquivo sem marca de backup", !validarBackup({ "fitbio:historico": "[]" }));
chk("recusa lixo", !validarBackup("abc") && !validarBackup([1]));

console.log(`\n${ok}/${ok + falhas} verificações passaram.`);
if (falhas) process.exit(1);
