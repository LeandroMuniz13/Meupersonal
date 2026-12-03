// Proxy local mínimo para a API do HashIA (a API não libera CORS para navegadores).
// Uso:  node scripts/hashia-proxy.mjs        → escuta em http://localhost:8787
// Ele só repassa /v1/chat/completions e /v1/models com a chave que o app envia; não guarda nada.
import { createServer } from "node:http";

const UPSTREAM = "https://api.ia.hashtagtreinamentos.com";
const PORT = Number(process.env.PORT || 8787);
const PERMITIDOS = ["/v1/chat/completions", "/v1/models"];

const cors = (req) => ({
  "Access-Control-Allow-Origin": req.headers.origin || "*",
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
  "Access-Control-Allow-Headers": "authorization, content-type",
  Vary: "Origin"
});

createServer(async (req, res) => {
  const cabecalho = cors(req);
  if (req.method === "OPTIONS") {
    res.writeHead(204, cabecalho).end();
    return;
  }
  const caminho = (req.url || "").split("?")[0];
  if (!PERMITIDOS.includes(caminho)) {
    res.writeHead(404, cabecalho).end("Não encontrado");
    return;
  }
  try {
    const corpo = req.method === "POST" ? Buffer.concat(await req.toArray()) : undefined;
    const resp = await fetch(UPSTREAM + caminho, {
      method: req.method,
      headers: { "Content-Type": "application/json", Authorization: req.headers.authorization || "" },
      body: corpo
    });
    res.writeHead(resp.status, { ...cabecalho, "Content-Type": resp.headers.get("content-type") || "application/json", "Cache-Control": "no-store" });
    if (!resp.body) return res.end();
    for await (const pedaco of resp.body) res.write(pedaco);
    res.end();
  } catch (e) {
    res.writeHead(502, { ...cabecalho, "Content-Type": "application/json" }).end(JSON.stringify({ error: { message: "Proxy não alcançou o HashIA: " + e.message } }));
  }
}).listen(PORT, "127.0.0.1", () => console.log(`Proxy do HashIA em http://localhost:${PORT}`));
