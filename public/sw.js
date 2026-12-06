// Service worker do Meu Personal: cache das páginas, dados e imagens dos exercícios para uso offline.
const CACHE = "meupersonal-v12";

self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) => Promise.all(keys.filter((k) => k.startsWith("meupersonal-") && k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);

  // Imagens do GitHub e fotos do Unsplash: cache primeiro (não mudam)
  if (url.hostname === "raw.githubusercontent.com" || url.hostname === "images.unsplash.com") {
    event.respondWith(
      caches.open(CACHE).then(async (cache) => {
        const hit = await cache.match(req);
        if (hit) return hit;
        const res = await fetch(req);
        if (res.ok || res.type === "opaque") cache.put(req, res.clone());
        return res;
      })
    );
    return;
  }

  // Páginas e assets do próprio app: rede primeiro, cache como reserva
  if (url.origin === self.location.origin) {
    // cache: "no-cache" confirma com o servidor, para nunca abrir uma versão antiga depois de publicar
    event.respondWith(
      fetch(req, { cache: "no-cache" })
        .then((res) => {
          if (res.ok) caches.open(CACHE).then((c) => c.put(req, res.clone()));
          return res;
        })
        .catch(() => caches.match(req).then((hit) => hit || caches.match("./")))
    );
  }
});
