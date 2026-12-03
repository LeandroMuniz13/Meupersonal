"use client";

import type { Exercicio } from "@/lib/types";
import { cn, parseYoutubeId, youtubeSearchUrl } from "@/lib/utils";
import { ExternalLink, ImageOff, Pause, Play, Youtube } from "lucide-react";
import { useEffect, useState } from "react";
import { Button } from "./ui";

export function Player({ ex }: { ex: Exercicio }) {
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

  return (
    <div className="overflow-hidden rounded-3xl border border-zinc-800 bg-zinc-900/60">
      <div className="flex gap-1 border-b border-zinc-800 p-1.5">
        {(["anim", "video"] as const).map((a) => (
          <button
            key={a}
            onClick={() => setAba(a)}
            className={cn(
              "flex-1 rounded-2xl px-3 py-2 text-sm font-bold transition",
              aba === a ? "bg-lime-400 text-zinc-950" : "text-zinc-400 hover:bg-zinc-800"
            )}
          >
            {a === "anim" ? "Demonstração" : "Vídeo"}
          </button>
        ))}
      </div>

      {aba === "anim" ? (
        <div className="p-3">
          <div className={cn("relative aspect-[4/3] overflow-hidden rounded-2xl", ex.ilustrado ? "bg-[#d7f1fa]" : "bg-white")}>
            {!erro && ex.imagens.length ? (
              ex.imagens.slice(0, 2).map((src, i) => (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  key={src}
                  src={src}
                  alt={`${ex.nome} — ${i === 0 ? "posição inicial" : "posição final"}`}
                  onError={() => setErro(true)}
                  className={cn(
                    "absolute inset-0 h-full w-full object-contain transition-opacity duration-300",
                    frame === i ? "opacity-100" : "opacity-0"
                  )}
                />
              ))
            ) : (
              <div className="grid h-full place-items-center bg-zinc-950 text-center text-sm text-zinc-500">
                <div>
                  <ImageOff className="mx-auto mb-2 h-8 w-8" />
                  Imagem indisponível — veja o vídeo.
                </div>
              </div>
            )}
            {temDoisFrames && (
              <span className="absolute left-2 top-2 rounded-full bg-black/75 px-2.5 py-1 text-[11px] font-bold text-white">
                {frame === 0 ? "Posição inicial" : "Posição final"}
              </span>
            )}
          </div>
          <div className="mt-3 flex flex-wrap gap-2">
            <Button size="sm" onClick={() => setPlaying((v) => !v)} disabled={!temDoisFrames}>
              {playing ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
              {playing ? "Pausar" : "Animar"}
            </Button>
            <Button size="sm" variant={lento ? "secondary" : "ghost"} onClick={() => setLento((v) => !v)}>
              Câmera lenta
            </Button>
            <Button size="sm" variant="ghost" onClick={() => { setPlaying(false); setFrame(0); }}>
              Início
            </Button>
            <Button size="sm" variant="ghost" onClick={() => { setPlaying(false); setFrame(1); }} disabled={!temDoisFrames}>
              Fim
            </Button>
          </div>
        </div>
      ) : (
        <div className="space-y-3 p-3">
          {ytId ? (
            <iframe
              src={`https://www.youtube-nocookie.com/embed/${ytId}`}
              title={`Vídeo de ${ex.nome}`}
              className="aspect-video w-full rounded-2xl"
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
              allowFullScreen
            />
          ) : (
            <div className="rounded-2xl border border-dashed border-zinc-800 p-4 text-sm text-zinc-400">
              Abra a busca no YouTube, escolha um bom vídeo e cole o link abaixo: ele fica salvo neste exercício.
            </div>
          )}
          <input
            value={ytUrl}
            onChange={(e) => {
              setYtUrl(e.target.value);
              localStorage.setItem(chave, e.target.value);
            }}
            placeholder="Cole aqui o link do YouTube"
            className="w-full rounded-2xl border border-zinc-800 bg-zinc-950 px-4 py-2.5 text-sm outline-none focus:ring-4 focus:ring-lime-400/30"
          />
          <div className="grid grid-cols-2 gap-2">
            <a href={youtubeSearchUrl(ex.nome)} target="_blank" rel="noreferrer">
              <Button size="sm" variant="secondary" className="w-full">
                <Youtube className="h-4 w-4 text-red-500" /> Buscar (PT) <ExternalLink className="h-3 w-3" />
              </Button>
            </a>
            <a href={youtubeSearchUrl(ex.nomeOriginal, false)} target="_blank" rel="noreferrer">
              <Button size="sm" variant="secondary" className="w-full">
                <Youtube className="h-4 w-4 text-red-500" /> Buscar (EN) <ExternalLink className="h-3 w-3" />
              </Button>
            </a>
          </div>
        </div>
      )}
    </div>
  );
}
