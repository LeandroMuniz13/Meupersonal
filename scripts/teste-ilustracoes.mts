// Todo exercício de rotina pronta (planos, desafios, missões) precisa ter ilustração e nome em português.
// Desenvolvido por Leandro Muniz.
import { readFileSync, readdirSync } from "node:fs";
const repdb = JSON.parse(readFileSync("public/data/repdb.json", "utf8"));
const pt = JSON.parse(readFileSync("public/data/exercicios-pt.json", "utf8"));
let ok = 0;
const falhas: string[] = [];
for (const f of readdirSync("lib").filter((x) => x.endsWith(".ts"))) {
  const s = readFileSync(`lib/${f}`, "utf8");
  for (const m of s.matchAll(/\bi\("([A-Za-z0-9_\-]+)"/g)) {
    if (repdb[m[1]] && pt[m[1]]?.nome) ok++;
    else falhas.push(`${f}: ${m[1]}`);
  }
}
if (falhas.length) {
  console.log("Sem ilustração ou nome:", [...new Set(falhas)].join(", "));
  process.exit(1);
}
console.log(`${ok}/${ok} exercícios com ilustração e nome`);
