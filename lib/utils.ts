import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export const BASE_PATH = process.env.NEXT_PUBLIC_ASSET_BASE ?? (process.env.NEXT_PUBLIC_BASE_PATH || "");
/** Versão publicada como artifact: fotos e imagens servidas junto do app (sem hosts externos) */
export const MIDIA_LOCAL = process.env.NEXT_PUBLIC_MIDIA_LOCAL === "1";

export function uid() {
  return Math.random().toString(36).slice(2, 9) + Date.now().toString(36);
}

export function normalizar(valor: string) {
  return valor
    .toLowerCase()
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "");
}

export function formatSeconds(total: number) {
  const t = Math.max(0, Math.round(total));
  const minutes = Math.floor(t / 60);
  const seconds = t % 60;
  return `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
}

export function youtubeSearchUrl(termo: string, pt = true) {
  const q = pt ? `${termo} execução correta` : `${termo} exercise proper form`;
  return `https://www.youtube.com/results?search_query=${encodeURIComponent(q)}`;
}

export function parseYoutubeId(url: string) {
  const match = url.match(/(?:v=|youtu\.be\/|embed\/|shorts\/)([a-zA-Z0-9_-]{11})/);
  return match?.[1] ?? null;
}

export function fmtData(iso: string) {
  return new Date(iso).toLocaleDateString("pt-BR", { weekday: "short", day: "2-digit", month: "short" });
}

export function fmtDuracao(inicio: string, fim?: string) {
  const ms = (fim ? new Date(fim).getTime() : Date.now()) - new Date(inicio).getTime();
  const min = Math.max(0, Math.round(ms / 60000));
  if (min < 60) return `${min} min`;
  return `${Math.floor(min / 60)}h${String(min % 60).padStart(2, "0")}`;
}

/** Segunda-feira 00:00 da semana da data */
export function inicioSemana(d: Date) {
  const r = new Date(d);
  const dia = (r.getDay() + 6) % 7;
  r.setHours(0, 0, 0, 0);
  r.setDate(r.getDate() - dia);
  return r;
}

/** nome de reserva de um exercício sem tradução: "Step-up_with_Knee_Raise" → "Step-up with Knee Raise" */
export const nomeLegivel = (id: string) => id.replace(/_/g, " ").replace(/\s+-\s+/g, " · ");
