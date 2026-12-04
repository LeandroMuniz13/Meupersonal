/**
 * Teste: a análise da foto (header x-analise-foto) segue para as rodadas seguintes do agente
 * e fica salva na mensagem, sem a foto. Rodar: npx tsx scripts/teste-analise-foto.mts
 */
import http from "node:http";
import type { AddressInfo } from "node:net";
import { configPadrao, lerAnaliseFoto, rodarAgente, type MsgIA } from "../lib/ia";

let falhas = 0;
const ok = (c: unknown, n: string, x?: unknown) => { if (c) console.log(`  ✔ ${n}`); else { falhas++; console.log(`  ✘ ${n}`, x ?? ""); } };
const ANALISE = "[ANÁLISE DA FOTO feita por um modelo de visão: «Rigatoni com almôndegas, ~650 kcal»]";
const b64 = Buffer.from(ANALISE, "utf8").toString("base64");
const pedidos: any[] = [];
let n = 0;
const sse = (chunks: unknown[]) => chunks.map((c) => `data: ${JSON.stringify(c)}\n\n`).join("") + "data: [DONE]\n\n";
const srv = http.createServer((req, res) => {
  let corpo = ""; req.on("data", (d) => (corpo += d));
  req.on("end", () => {
    pedidos.push(JSON.parse(corpo));
    const passo = n++;
    const temFoto = JSON.stringify(pedidos.at(-1)).includes("image_url");
    res.writeHead(200, { "Content-Type": "text/event-stream", ...(temFoto ? { "x-analise-foto": b64 } : {}) });
    res.end(passo === 0
      ? sse([{ choices: [{ delta: { tool_calls: [{ index: 0, id: "c1", function: { name: "registrar", arguments: "{}" } }] } }] }])
      : sse([{ choices: [{ delta: { content: "Registrado." } }] }]));
  });
});
await new Promise<void>((r) => srv.listen(0, "127.0.0.1", r));
const cfg = { ...configPadrao, proxy: `http://127.0.0.1:${(srv.address() as AddressInfo).port}` };

ok(lerAnaliseFoto(b64) === ANALISE, "decodifica base64 UTF-8 (acentos e «»)");
ok(lerAnaliseFoto("%%%") === undefined && lerAnaliseFoto(null) === undefined, "header quebrado/ausente → undefined");

let salvas: MsgIA[] = [];
const inicial: MsgIA[] = [{ role: "user", content: "almocei isso", imagem: "data:image/jpeg;base64,AAAA" }];
const fim = await rodarAgente(cfg, "sis", inicial, [], () => ({ ok: true, resultado: "ok" }), (l) => (salvas = l));
const u2 = pedidos[1]?.messages?.find((m: any) => m.role === "user");
ok(pedidos.length === 2, "duas rodadas", pedidos.length);
ok(JSON.stringify(pedidos[0]).includes("image_url"), "1ª rodada leva a foto");
ok(!JSON.stringify(pedidos[1]).includes("image_url"), "2ª rodada sem a foto");
ok(typeof u2?.content === "string" && u2.content.includes("almocei isso") && u2.content.includes("Rigatoni"), "2ª rodada leva texto + análise", u2);
const user = fim.find((m) => m.role === "user")!;
ok(user.analise === ANALISE && !user.imagem && user.foto && user.content === "almocei isso", "mensagem final: análise guardada, sem foto, balão só com o texto", user);
ok(salvas.find((m) => m.role === "user")?.analise === ANALISE, "o app salva a análise");
srv.close();
console.log(falhas ? `\n${falhas} falha(s)` : "\nTudo certo"); process.exit(falhas ? 1 : 0);
