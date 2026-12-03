"use client";

/**
 * Tradução das instruções (que no dataset estão em inglês).
 * Usa a Translator API do próprio navegador (Chrome/Edge recentes, roda offline no aparelho).
 * Sem suporte, o app oferece abrir o Google Tradutor.
 */
interface TranslatorLike {
  translate(texto: string): Promise<string>;
}

let translatorPromise: Promise<TranslatorLike | null> | null = null;

export function traducaoNativaDisponivel() {
  return typeof self !== "undefined" && "Translator" in self;
}

async function obterTradutor(): Promise<TranslatorLike | null> {
  if (!translatorPromise) {
    translatorPromise = (async () => {
      try {
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        const T = (self as any).Translator;
        if (!T) return null;
        const disp = await T.availability({ sourceLanguage: "en", targetLanguage: "pt" });
        if (disp === "unavailable") return null;
        return (await T.create({ sourceLanguage: "en", targetLanguage: "pt" })) as TranslatorLike;
      } catch {
        return null;
      }
    })();
  }
  const t = await translatorPromise;
  if (!t) translatorPromise = null;
  return t;
}

export function traducaoEmCache(chave: string): string[] | null {
  try {
    const raw = localStorage.getItem(`fitbio:tr:${chave}`);
    return raw ? (JSON.parse(raw) as string[]) : null;
  } catch {
    return null;
  }
}

export async function traduzir(textos: string[], chave: string): Promise<string[] | null> {
  const cache = traducaoEmCache(chave);
  if (cache && cache.length === textos.length) return cache;
  const tradutor = await obterTradutor();
  if (!tradutor) return null;
  try {
    const out: string[] = [];
    for (const t of textos) out.push(await tradutor.translate(t));
    localStorage.setItem(`fitbio:tr:${chave}`, JSON.stringify(out));
    return out;
  } catch {
    return null;
  }
}

export function googleTradutorUrl(texto: string) {
  return `https://translate.google.com/?sl=en&tl=pt&op=translate&text=${encodeURIComponent(texto.slice(0, 4500))}`;
}
