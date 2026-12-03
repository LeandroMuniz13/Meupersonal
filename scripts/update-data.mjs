// Baixa a versão mais recente do dataset free-exercise-db para public/data/exercises.json
import { writeFile } from "node:fs/promises";

const URL = "https://raw.githubusercontent.com/yuhonas/free-exercise-db/main/dist/exercises.json";
const res = await fetch(URL);
if (!res.ok) throw new Error(`Falha ao baixar: HTTP ${res.status}`);
const data = await res.json();
if (!Array.isArray(data) || data.length < 100) throw new Error("Dataset inesperado");
await writeFile(new URL("../public/data/exercises.json", import.meta.url), JSON.stringify(data));
console.log(`OK: ${data.length} exercícios salvos em public/data/exercises.json`);
