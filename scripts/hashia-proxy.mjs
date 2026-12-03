// Roda o MESMO Worker da Cloudflare (worker/meu-personal-ia.js) localmente, em http://localhost:8787.
// A chave fica no seu terminal, nunca no app:
//   PowerShell:  $env:HASHIA_KEY="hsk_..."; $env:APP_CODE="meu-codigo"; npm run ia-proxy
import { createServer } from "node:http";
import { Readable } from "node:stream";
import worker from "../worker/meu-personal-ia.js";

const PORT = Number(process.env.PORT || 8787);
const env = { HASHIA_KEY: process.env.HASHIA_KEY, APP_CODE: process.env.APP_CODE, HASHIA_MODEL: process.env.HASHIA_MODEL };

if (!env.HASHIA_KEY) console.warn("Aviso: defina HASHIA_KEY (a chave hsk_) antes de usar a IA.");

createServer(async (req, res) => {
  try {
    const temCorpo = !["GET", "HEAD", "OPTIONS"].includes(req.method);
    const pedido = new Request(`http://localhost:${PORT}${req.url}`, {
      method: req.method,
      headers: req.headers,
      body: temCorpo ? Readable.toWeb(req) : undefined,
      duplex: "half"
    });
    const resp = await worker.fetch(pedido, env);
    res.writeHead(resp.status, Object.fromEntries(resp.headers));
    if (!resp.body) return res.end();
    for await (const pedaco of resp.body) res.write(pedaco);
    res.end();
  } catch (e) {
    res.writeHead(502, { "content-type": "application/json" }).end(JSON.stringify({ error: { message: "Proxy local falhou: " + e.message } }));
  }
}).listen(PORT, "127.0.0.1", () => console.log(`Meu Personal IA (local) em http://localhost:${PORT}`));
