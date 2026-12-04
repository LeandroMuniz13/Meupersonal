"use client";

import type { Exercicio } from "@/lib/types";
import { cn, parseYoutubeId, youtubeSearchUrl } from "@/lib/utils";
import { ExternalLink, ImageOff, Pause, Youtube } from "lucide-react";
import { useEffect, useState, type ReactNode } from "react";
import { PlayIcon, RoundAction } from "./premium";

/**
 * Hero do exercício: ilustração grande animada (posição inicial ↔ final) com degradê,
 * botão play lime e controles em pílula; o vídeo do YouTube abre logo abaixo.
 * `rodape` = conteúdo sobre o degradê (nome, metas); `topo` = ações no canto superior direito.
 */
export function Player({ ex, rodape, topo }: { ex: Exercicio; rodape?: ReactNode; topo?: ReactNode }) {
  const [aba, setAba] = useState<"anim" | "video">("anim");
  const [frame, setFrame] = useState(0);
  const [playing, setPlaying] = useState(true);
  const [lento, setLento] = useState(false);
  const [erro, setErro] = useState(false);
  const [ytUrl, setYtUrl] = useState("");
  const chave = `fitbio:yt:${ex.id}`;
  const temDoisFrames = ex.imagens.length > 1;

  useEffect(() => {
    setFrame(0);
    setErro(false);
    setYtUrl(localStorage.getItem(chave) ?? "");
  }, [ex.id, chave]);

  useEffect(() => {
    if (!playing || aba !== "anim" || !temDoisFrames) return;
    const t = window.setInterval(() => setFrame((f) => (f === 0 ? 1 : 0)), lento ? 1800 : 900);
    return () => window.clearInterval(t);
  }, [playing, lento, aba, temDoisFrames]);

  const ytId = parseYoutubeId(ytUrl);
  const chip = (ativo: boolean) =>
    cn(
      "inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full px-3.5 py-2 text-xs font-semibold transition disabled:opacity-40",
      ativo ? "bg-lime-400 text-zinc-950" : "border border-zinc-800 bg-zinc-900 text-zinc-300 hover:border-zinc-600"
    );

  return (
    <div className="space-y-3">
      <section className={cn("relative isolate overflow-hidden rounded-[28px] border border-zinc-800/70", ex.ilustrado ? "bg-[#d7f1fa]" : "bg-white")}>
        <div className="relative aspect-[4/5] w-full sm:aspect-auto sm:h-[440px]">
          {/* ilustração ocupa a parte de cima; o degradê cobre só o rodapé */}
          <div className="absolute inset-x-0 top-0 bottom-[30%]">
            {!erro && ex.imagens.length ? (
              ex.imagens.slice(0, 2).map((src, i) => (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  key={src}
                  src={src}
                  alt={`${ex.nome} — ${i === 0 ? "posição inicial" : "posição final"}`}
                  onError={() => setErro(true)}
                  className={cn("absolute inset-0 h-full w-full object-contain p-4 transition-opacity duration-300", frame === i ? "opacity-100" : "opacity-0")}
                />
              ))
            ) : (
              <div className="grid h-full place-items-center bg-zinc-900 text-center text-sm text-zinc-400">
                <div>
                  <ImageOff className="mx-auto mb-2 h-8 w-8" />
                  Imagem indisponível — veja o vídeo.
                </div>
              </div>
            )}
          </div>
          <div className="pointer-events-none absolute inset-x-0 bottom-0 h-[55%] bg-gradient-to-t from-zinc-950 via-zinc-950/90 to-transparent" />

          {temDoisFrames && (
            <span className="absolute left-3 top-3 rounded-full bg-zinc-950/80 px-3 py-1 text-[11px] font-semibold text-white backdrop-blur">
              {frame === 0 ? "Posição inicial" : "Posição final"}
            </span>
          )}
          {topo && <div className="absolute right-3 top-3 flex gap-2">{topo}</div>}

          <div className="absolute inset-x-0 bottom-0 flex items-end gap-3 p-5">
            <div className="min-w-0 flex-1">{rodape}</div>
            <RoundAction
              tom="lime"
              tamanho="lg"
              onClick={() => { setAba("anim"); setPlaying((v) => !v); }}
              disabled={!temDoisFrames}
              aria-label={playing ? "Pausar demonstração" : "Animar demonstração"}
              className="disabled:opacity-50"
            >
              {playing && temDoisFrames ? <Pause className="h-6 w-6 fill-current" /> : <PlayIcon className="ml-0.5 h-6 w-6" />}
            </RoundAction>
          </div>
        </div>
      </section>

      <div className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 [scrollbar-width:none] sm:mx-0 sm:px-0 [&::-webkit-scrollbar]:hidden">
        <button className={chip(lento)} onClick={() => setLento((v) => !v)} disabled={!temDoisFrames}>Câmera lenta</button>
        <button className={chip(false)} onClick={() => { setPlaying(false); setFrame(0); }}>Início</button>
        <button className={chip(false)} onClick={() => { setPlaying(false); setFrame(1); }} disabled={!temDoisFrames}>Fim</button>
        <button className={chip(aba === "video")} onClick={() => setAba((a) => (a === "video" ? "anim" : "video"))}>
          <Youtube className="h-3.5 w-3.5" /> Vídeo
        </button>
      </div>

      {aba === "video" && (
        <div className="space-y-3 rounded-[22px] border border-zinc-800/80 bg-zinc-900/70 p-4">
          {ytId ? (
            <iframe
              src={`https://www.youtube-nocookie.com/embed/${ytId}`}
              title={`Vídeo de ${ex.nome}`}
              className="aspect-video w-full rounded-2xl"
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
              allowFullScreen
            />
          ) : (
            <p className="text-sm text-zinc-400">Abra a busca no YouTube, escolha um bom vídeo e cole o link abaixo: ele fica salvo neste exercício.</p>
          )}
          <input
            value={ytUrl}
            onChange={(e) => {
              setYtUrl(e.target.value);
              localStorage.setItem(chave, e.target.value);
            }}
            placeholder="Cole aqui o link do YouTube"
            className="h-11 w-full rounded-full border border-zinc-800 bg-zinc-950 px-4 text-sm outline-none focus:ring-4 focus:ring-lime-400/30"
          />
          <div className="grid grid-cols-2 gap-2">
            <a href={youtubeSearchUrl(ex.nome)} target="_blank" rel="noreferrer" className="inline-flex h-10 items-center justify-center gap-1.5 rounded-full bg-white/10 text-xs font-semibold text-white hover:bg-white/20">
              <Youtube className="h-4 w-4 text-red-500" /> Buscar (PT) <ExternalLink className="h-3 w-3" />
            </a>
            <a href={youtubeSearchUrl(ex.nomeOriginal, false)} target="_blank" rel="noreferrer" className="inline-flex h-10 items-center justify-center gap-1.5 rounded-full bg-white/10 text-xs font-semibold text-white hover:bg-white/20">
              <Youtube className="h-4 w-4 text-red-500" /> Buscar (EN) <ExternalLink className="h-3 w-3" />
            </a>
          </div>
        </div>
      )}
    </div>
  );
}
