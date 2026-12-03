// Gera a versão do app para publicar como artifact (claude.ai):
// 1) baixa fotos (Unsplash) e imagens dos exercícios para public/media (o artifact bloqueia hosts externos)
// 2) compila com caminhos relativos e mídia local
// 3) ajusta os caminhos absolutos /_next/ para relativos
// Uso: node scripts/build-artifact.mjs
import { execSync } from "node:child_process";
import { existsSync, mkdirSync, readdirSync, readFileSync, renameSync, rmSync, statSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";

const raiz = process.cwd();
const pub = join(raiz, "public");

async function baixar(url, destino) {
  if (existsSync(destino) && statSync(destino).size > 0) return false;
  mkdirSync(dirname(destino), { recursive: true });
  const r = await fetch(url);
  if (!r.ok) throw new Error(`${r.status} ${url}`);
  writeFileSync(destino, Buffer.from(await r.arrayBuffer()));
  return true;
}

async function emLotes(tarefas, n = 8) {
  let novos = 0;
  for (let i = 0; i < tarefas.length; i += n) {
    const r = await Promise.all(tarefas.slice(i, i + n).map((t) => t()));
    novos += r.filter(Boolean).length;
  }
  return novos;
}

// Fotos editoriais
const fotosTs = readFileSync(join(raiz, "lib/fotosApp.ts"), "utf8");
const fotos = [...fotosTs.matchAll(/^\s+(\w+): "(https:\/\/images\.unsplash\.com\/[^"]+)"/gm)];
const nFotos = await emLotes(
  fotos.map(([, chave, url]) => () => baixar(`${url}?w=1000&q=70&fm=jpg&fit=crop`, join(pub, "media/fotos", `${chave}.jpg`)))
);
console.log(`fotos: ${fotos.length} (${nFotos} novas)`);

// Imagens dos exercícios essenciais
const ess = new Set([...readFileSync(join(raiz, "lib/essenciais.ts"), "utf8").matchAll(/"([^"]+)"/g)].map((m) => m[1]));
// Exercícios com ilustração RepDB não precisam das fotos antigas
const repdb = JSON.parse(readFileSync(join(pub, "data/repdb.json"), "utf8"));
const exs = JSON.parse(readFileSync(join(pub, "data/exercises.json"), "utf8")).filter((e) => ess.has(e.id) && !repdb[e.id]);
const BASE = "https://raw.githubusercontent.com/yuhonas/free-exercise-db/main/exercises/";
const imgs = exs.flatMap((e) => e.images ?? []);
const nImgs = await emLotes(imgs.map((img) => () => baixar(BASE + img, join(pub, "media/ex", img))));
console.log(`imagens de exercícios: ${imgs.length} (${nImgs} novas)`);

// Build
execSync("npx next build", {
  stdio: "inherit",
  env: { ...process.env, NEXT_PUBLIC_ASSET_BASE: ".", NEXT_PUBLIC_MIDIA_LOCAL: "1" }
});

// Caminhos relativos
const out = join(raiz, "out");
function arquivos(d) {
  return readdirSync(d).flatMap((n) => {
    const p = join(d, n);
    return statSync(p).isDirectory() ? arquivos(p) : [p];
  });
}
for (const f of arquivos(out)) {
  if (!/\.(html|js|css)$/.test(f)) continue;
  let t = readFileSync(f, "utf8");
  const antes = t;
  if (f.endsWith(".css")) t = t.replaceAll("url(/_next/static/media/", "url(../media/");
  else t = t.replaceAll('"/_next/', '"./nx/').replaceAll("'/_next/", "'./nx/");
  // o artifact recusa o caractere U+FFFD literal; nos polyfills ele só aparece dentro de strings
  if (f.endsWith(".js")) t = t.replaceAll("�", "\\ufffd");
  if (f.endsWith(".html")) {
    t = t.replace(/^<!DOCTYPE html>/i, "");
    t = t.replace(/(href|src)="\/(manifest\.webmanifest|icon\.svg)"/g, '$1="./$2"');
  }
  if (t !== antes) writeFileSync(f, t);
}
// o artifact reserva nomes que começam com "_": _next vira nx
renameSync(join(out, "_next"), join(out, "nx"));
for (const lixo of ["404", "404.html", "index.txt", "sw.js"]) rmSync(join(out, lixo), { recursive: true, force: true });
for (const id of Object.keys(repdb)) rmSync(join(out, "media/ex", id), { recursive: true, force: true });
writeFileSync(
  join(raiz, "artifact-arquivos.json"),
  JSON.stringify(arquivos(out).map((f) => f.slice(out.length + 1).replaceAll("\\", "/")).filter((f) => f !== "index.html"))
);
console.log(`pronto: ${arquivos(out).length} arquivos em out/`);
