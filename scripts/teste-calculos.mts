// Teste de propriedades dos cálculos: varre toda a faixa aceita pela avaliação e confere que
// nenhuma meta fica abaixo do piso, que os macros nunca passam das calorias e que a projeção é coerente.
// Rodar: npx tsx scripts/teste-calculos.mts
import { calcularMetas, distribuirMacros, projetar } from "../lib/nutricao";
import { aplicarAjuste, resumirProgresso } from "../lib/progresso";
import type { Perfil } from "../lib/types";

let falhas = 0;
let casos = 0;
const erro = (msg: string) => {
  if (falhas++ < 15) console.log("FALHA:", msg);
};
const kcalDe = (m: { proteina: number; gordura: number; carbo: number }) => m.proteina * 4 + m.gordura * 9 + m.carbo * 4;

const objetivos = ["emagrecer", "condicionamento", "hipertrofia", "forca", "skills", "saude"];
for (const sexo of ["M", "F"] as const)
  for (let idade = 14; idade <= 90; idade += 4)
    for (let peso = 35; peso <= 250; peso += 7)
      for (let altura = 130; altura <= 220; altura += 15)
        for (const gordura of [5, 12, 20, 28, 36, 45, 55])
          for (const metaGordura of [8, 15, 25, 35])
            for (const dias of [2, 3, 4, 5, 6])
              for (const objetivo of objetivos) {
                casos++;
                const p = { sexo, idade, peso, altura, gordura, metaGordura, dias, objetivo, data: "2026-12-01" } as unknown as Perfil;
                const m = calcularMetas(p);
                const piso = sexo === "F" ? 1200 : 1500;
                const id = `${sexo} ${idade}a ${peso}kg ${altura}cm ${gordura}%→${metaGordura}% ${dias}d ${objetivo}`;
                if (m.kcal < piso) erro(`${id}: ${m.kcal} kcal abaixo do piso`);
                if (kcalDe(m) > m.kcal) erro(`${id}: macros ${kcalDe(m)} > ${m.kcal} kcal`);
                if (m.carbo < 50 || m.proteina < 0 || m.gordura <= 0) erro(`${id}: macro inválido ${JSON.stringify(m)}`);
                if (idade < 18 && m.ajustePct !== 0) erro(`${id}: menor com ajuste ${m.ajustePct}%`);
                if ((objetivo === "forca" || objetivo === "skills") && m.ajustePct !== 0) erro(`${id}: força/skills com ajuste ${m.ajustePct}%`);
                for (const delta of [-500, -250, 250, 500]) {
                  const a = aplicarAjuste(m, { kcal: delta, proteina: delta > 0 ? 40 : -40, motivo: "t", data: "2026-12-01" });
                  if (a.kcal < piso) erro(`${id} ajuste ${delta}: ${a.kcal} abaixo do piso`);
                  if (kcalDe(a) > a.kcal) erro(`${id} ajuste ${delta}: macros ${kcalDe(a)} > ${a.kcal}`);
                  if (a.carbo < 50 || a.proteina < 0) erro(`${id} ajuste ${delta}: macro inválido`);
                }
                const pr = projetar(p, m);
                if (pr.ritmo > Math.min(1, 0.01 * peso) + 0.005) erro(`${id}: ritmo ${pr.ritmo} acima do teto`);
                const real = Math.max(0, ((m.gasto - m.kcal) * 7) / 7700);
                if (pr.ritmo > real + 0.01) erro(`${id}: ritmo ${pr.ritmo} maior que o déficit permite (${real.toFixed(2)})`);
                if (pr.semanas && pr.ritmo < 0.1) erro(`${id}: data prometida com ritmo ${pr.ritmo}`);
              }

// O caso apontado na avaliação: 250 kg no piso de 1.200 kcal
const caso = distribuirMacros(1200, 250, 130);
console.log("250 kg em 1.200 kcal →", caso, "=", kcalDe(caso), "kcal");
if (kcalDe(caso) > 1200) erro("caso 250 kg / 1.200 kcal ainda estoura");

// Progresso: poucos dados não sugerem corte; aderência baixa não vira corte
const perfil = { sexo: "M", idade: 30, peso: 90, altura: 178, gordura: 25, metaGordura: 15, dias: 4, objetivo: "emagrecer", data: "2026-11-01" } as unknown as Perfil;
const d = (n: number) => new Date(Date.now() - n * 86400000).toISOString().slice(0, 10);
const r1 = resumirProgresso(perfil, [{ data: d(8), peso: 90 }, { data: d(1), peso: 90.4 }], [], []);
console.log("2 pesagens / 1 semana →", r1.situacao, "|", r1.leitura);
if (r1.situacao !== "sem-dados") erro("progresso com poucos dados sugeriu mudança");
const pes = [{ data: d(20), peso: 90 }, { data: d(13), peso: 90.2 }, { data: d(6), peso: 90.1 }, { data: d(1), peso: 90.3 }];
const dieta = Array.from({ length: 14 }, (_, i) => ({ data: d(i), feitas: 2, total: 5, agua: 4 }));
const r2 = resumirProgresso(perfil, pes, [], dieta);
console.log("peso parado + aderência 40% →", r2.situacao, "|", r2.leitura);
if (!r2.leitura.includes("seguida só")) erro("aderência baixa não foi apontada antes de cortar calorias");
const r3 = resumirProgresso(perfil, pes, [], dieta.map((x) => ({ ...x, feitas: 5 })));
console.log("peso parado + aderência 100% →", r3.situacao, "|", r3.leitura);
if (r3.situacao !== "parado" && r3.situacao !== "contrario") erro("peso parado com dieta seguida não foi detectado");

console.log(`\n${casos.toLocaleString("pt-BR")} perfis testados (× 4 ajustes cada). ${falhas ? `${falhas} FALHAS` : "Nenhuma falha."}`);
process.exit(falhas ? 1 : 0);
