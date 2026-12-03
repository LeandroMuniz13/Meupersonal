// Cloudflare Worker do Meu Personal — guarda a chave da HashIA (segredo HASHIA_KEY) fora do app.
// Mesmo padrão do Nômade Bilíngue: o navegador nunca vê a chave; o app só envia o código de acesso (APP_CODE).
// Libera só o GitHub Pages do Leandro (e localhost para testes) e só o endpoint de chat em stream.
const HASHIA_URL = "https://api.ia.hashtagtreinamentos.com/v1/chat/completions";
const ORIGENS = ["https://leandromuniz13.github.io", "http://localhost:3000", "http://127.0.0.1:3000"];
const MODELOS = new Set([
  "hashia-eficiente",
  "anthropic/claude-haiku-5.5",
  "claude-sonnet-5-5",
  "gpt-5.5",
  "hashia-premium",
  "anthropic/claude-opus-5.5"
]);
const MAX_CORPO = 300_000;

function cors(req) {
  const o = req.headers.get("Origin") || "";
  return {
    "Access-Control-Allow-Origin": ORIGENS.includes(o) ? o : ORIGENS[0],
    "Access-Control-Allow-Headers": "content-type,x-app-code",
    "Access-Control-Allow-Methods": "POST,OPTIONS",
    Vary: "Origin"
  };
}

const erro = (req, status, mensagem) =>
  new Response(JSON.stringify({ error: { message: mensagem } }), { status, headers: { "content-type": "application/json", ...cors(req) } });

export default {
  async fetch(req, env) {
    if (req.method === "OPTIONS") return new Response(null, { status: 204, headers: cors(req) });
    const origem = req.headers.get("Origin");
    if (origem && !ORIGENS.includes(origem)) return erro(req, 403, "Origem não permitida.");
    if (req.method !== "POST" || new URL(req.url).pathname !== "/v1/chat/completions") return erro(req, 404, "Não encontrado.");
    if (!env.HASHIA_KEY) return erro(req, 500, "O servidor ainda não tem a chave da HashIA (wrangler secret put HASHIA_KEY).");
    if (env.APP_CODE && req.headers.get("x-app-code") !== env.APP_CODE) return erro(req, 401, "Código de acesso inválido. Digite o código em Configurar IA.");

    const texto = await req.text();
    if (texto.length > MAX_CORPO) return erro(req, 413, "Conversa grande demais. Limpe o chat e tente de novo.");
    let corpo;
    try {
      corpo = JSON.parse(texto);
    } catch {
      return erro(req, 400, "Pedido inválido.");
    }
    if (!Array.isArray(corpo.messages)) return erro(req, 400, "Pedido sem mensagens.");

    const modelo = MODELOS.has(corpo.model) ? corpo.model : env.HASHIA_MODEL || "claude-sonnet-5-5";
    const envio = { ...corpo, model: modelo, stream: true, max_tokens: Math.min(Number(corpo.max_tokens) || 2000, 3000) };

    const r = await fetch(HASHIA_URL, {
      method: "POST",
      headers: { "content-type": "application/json", authorization: "Bearer " + env.HASHIA_KEY },
      body: JSON.stringify(envio)
    });
    return new Response(r.body, {
      status: r.status,
      headers: { "content-type": r.headers.get("content-type") || "application/json", "cache-control": "no-store", ...cors(req) }
    });
  }
};
