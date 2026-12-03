// Cloudflare Worker (plano grátis): proxy mínimo para a API do HashIA, para usar o app pelo GitHub Pages.
// A chave hsk_ vem do navegador em cada pedido e não é guardada aqui.
// Variável opcional ORIGEM_PERMITIDA (ex.: https://seuusuario.github.io) restringe quem pode usar.
const UPSTREAM = "https://api.ia.hashtagtreinamentos.com";
const PERMITIDOS = ["/v1/chat/completions", "/v1/models"];

export default {
  async fetch(req, env) {
    const origem = req.headers.get("Origin") || "";
    const liberada = env.ORIGEM_PERMITIDA ? env.ORIGEM_PERMITIDA : "*";
    const cors = {
      "Access-Control-Allow-Origin": liberada === "*" ? "*" : liberada,
      "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
      "Access-Control-Allow-Headers": "authorization, content-type",
      Vary: "Origin"
    };
    if (liberada !== "*" && origem !== liberada) return new Response("Origem não permitida", { status: 403, headers: cors });
    if (req.method === "OPTIONS") return new Response(null, { status: 204, headers: cors });

    const { pathname } = new URL(req.url);
    if (!PERMITIDOS.includes(pathname)) return new Response("Não encontrado", { status: 404, headers: cors });

    const resp = await fetch(UPSTREAM + pathname, {
      method: req.method,
      headers: { "Content-Type": "application/json", Authorization: req.headers.get("Authorization") || "" },
      body: req.method === "POST" ? req.body : undefined
    });
    return new Response(resp.body, {
      status: resp.status,
      headers: { ...cors, "Content-Type": resp.headers.get("Content-Type") || "application/json", "Cache-Control": "no-store" }
    });
  }
};
