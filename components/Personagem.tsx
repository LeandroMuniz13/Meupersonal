"use client";

/**
 * Modo personagem (RPG): card no Início, ficha completa (atributos, ranks E→S, capítulos, escudos)
 * e a tela de subida de rank. Fotos de cinema no padrão do app.
 * Desenvolvido por Leandro Muniz.
 */
import { fotoApp } from "@/lib/fotosApp";
import { DIAS_JORNADA } from "@/lib/missoes";
import { ATRIBUTOS, CAPITULOS, RANKS, capituloDe, nivelAtributo, type FichaRPG, type Rank } from "@/lib/rpg";
import { BASE_PATH, cn } from "@/lib/utils";
import { ChevronRight, Lock, Shield, Sparkles } from "lucide-react";
import { useContext } from "react";
import { SexoCorpoContext } from "./BodyMap";
import { FotoCinema } from "./premium";
import { Modal } from "./ui";

/** avatar ilustrado de cada rank (o personagem evolui do E ao S) */
export const avatarDoRank = (letra: string, sexo: "M" | "F" = "M") => `${BASE_PATH}/img/avatar/rank-${letra}${sexo === "F" ? "-f" : ""}.webp`;

function AvatarRank({ letra, className, alt = "" }: { letra: string; className?: string; alt?: string }) {
  const sexo = useContext(SexoCorpoContext);
  return <img src={avatarDoRank(letra, sexo)} alt={alt} loading="lazy" decoding="async" draggable={false} className={cn("select-none object-cover", className)} />;
}

/** letra do rank num selo angular (hexágono) */
export function SeloRank({ letra, tamanho = "md", apagado }: { letra: string; tamanho?: "sm" | "md" | "lg" | "xl"; apagado?: boolean }) {
  const t = { sm: "h-9 w-9 text-base", md: "h-14 w-14 text-2xl", lg: "h-20 w-20 text-4xl", xl: "h-32 w-32 text-7xl" }[tamanho];
  const hex = "[clip-path:polygon(50%_0,100%_25%,100%_75%,50%_100%,0_75%,0_25%)]";
  return (
    <span aria-label={`Rank ${letra}`} className={cn("relative grid shrink-0 place-items-center", t)}>
      <span aria-hidden className={cn("absolute inset-0", hex, apagado ? "bg-zinc-700" : "bg-gradient-to-b from-lime-300 to-lime-500")} />
      <span aria-hidden className={cn("absolute inset-[2px]", hex, apagado ? "bg-zinc-900" : "bg-zinc-950")} />
      <span aria-hidden className={cn("relative font-jogo font-extrabold leading-none", apagado ? "text-zinc-600" : "text-lime-300 [text-shadow:0_0_18px_rgba(163,230,53,.55)]")}>{letra}</span>
    </span>
  );
}

function Barra({ pct, fina }: { pct: number; fina?: boolean }) {
  return (
    <span className={cn("block overflow-hidden rounded-full bg-zinc-800/90", fina ? "h-1" : "h-1.5")}>
      <span className="block h-full rounded-full bg-lime-400 transition-[width] duration-700" style={{ width: `${Math.max(0, Math.min(100, pct))}%` }} />
    </span>
  );
}

interface CardProps {
  ficha: FichaRPG;
  nivel: number;
  xpPct: number;
  /** XP que falta para o próximo nível */
  xpFalta?: number;
  diaJornada: number;
  /** apelido da liga (se tiver) */
  nome?: string | null;
  /** divisão da liga semanal (Bronze, Prata…) */
  divisao?: string | null;
  onAbrir: () => void;
}

/** cor de cada atributo (barras do card) */
const COR_ATRIBUTO: Record<string, string> = {
  forca: "bg-rose-400",
  resistencia: "bg-cyan-400",
  vitalidade: "bg-emerald-400",
  disciplina: "bg-violet-400"
};

/** barra de XP em blocos */
function BarraBlocos({ pct, blocos = 12 }: { pct: number; blocos?: number }) {
  const cheios = (Math.max(0, Math.min(100, pct)) / 100) * blocos;
  return (
    <span aria-hidden className="flex gap-[3px]">
      {Array.from({ length: blocos }, (_, k) => {
        const f = Math.max(0, Math.min(1, cheios - k));
        return (
          <span key={k} className="relative h-3 flex-1 overflow-hidden rounded-[2px] bg-zinc-800">
            <span className="absolute inset-y-0 left-0 bg-lime-400" style={{ width: `${f * 100}%` }} />
          </span>
        );
      })}
    </span>
  );
}

/** card do personagem (Início), no estilo ficha de jogo: nome, nível gigante, XP em blocos, atributos e selo */
export function CardPersonagem({ ficha, nivel, xpPct, xpFalta, diaJornada, nome, divisao, onAbrir }: CardProps) {
  const cap = capituloDe(diaJornada || 1);
  const titulo = nome?.trim() || "Personagem";
  return (
    <button
      type="button"
      onClick={onAbrir}
      aria-label={`Personagem: rank ${ficha.rank.atual.letra}, nível ${nivel}, ${ficha.classe.nome}. Abrir ficha`}
      className="group relative isolate block w-full overflow-hidden rounded-[26px] border border-zinc-800/80 bg-zinc-950 text-left transition active:scale-[0.99]"
    >
      {/* foto no lado direito, esmaecendo para a esquerda */}
      <span aria-hidden className="absolute inset-0 -z-10">
        <AvatarRank letra={ficha.rank.atual.letra} className="absolute inset-y-0 right-0 h-full w-[78%] object-[70%_12%] min-[400px]:w-[68%]" />
        <span className="absolute inset-0 bg-gradient-to-r from-zinc-950 from-35% via-zinc-950/80 via-60% to-transparent" />
        <span className="absolute inset-x-0 bottom-0 h-1/2 bg-gradient-to-t from-zinc-950 via-zinc-950/80 to-transparent" />
      </span>
      <div className="relative px-4 pt-4">
        <div className="flex items-start justify-between gap-2">
          <p className="min-w-0 truncate font-jogo text-[22px] font-extrabold min-[360px]:text-[26px] leading-none tracking-tight text-white">{titulo}</p>
          <ChevronRight className="mt-0.5 h-5 w-5 shrink-0 text-zinc-500 transition group-hover:translate-x-0.5 group-hover:text-lime-300" />
        </div>
        <p className="mt-1 max-w-[62%] text-[11px] font-bold uppercase leading-snug tracking-[0.12em] text-zinc-300">
          {ficha.classe.nome} · Rank {ficha.rank.atual.letra} {ficha.rank.atual.nome}
        </p>
        <div className="mt-3 flex items-end gap-2">
          <span className="font-jogo text-2xl font-extrabold leading-none text-lime-400">NV</span>
        </div>
        <p
          aria-label={`Nível ${nivel}`}
          className="font-jogo text-[64px] font-black leading-[0.85] tracking-tighter text-zinc-50 tabular-nums [text-shadow:4px_4px_0_#65a30d]"
        >
          {nivel}
        </p>
        <div className="mt-3 w-[62%] min-w-[180px]">
          <BarraBlocos pct={xpPct} />
          <p className="mt-1.5 text-xs font-semibold text-zinc-300">
            {xpFalta != null ? `${xpFalta.toLocaleString("pt-BR")} XP para o nível ${nivel + 1}` : `Nível ${nivel}`}
          </p>
        </div>
        {/* selo: liga + rank */}
        <span className="absolute bottom-0 right-4 flex items-center gap-2">
          <SeloRank letra={ficha.rank.atual.letra} tamanho="md" />
        </span>
      </div>
      <div className="mx-4 mt-3 flex items-center justify-between gap-2 border-t border-white/10 pt-3">
        <div className="grid flex-1 grid-cols-4 gap-2.5">
          {ATRIBUTOS.map((a) => {
            const n = nivelAtributo(ficha.pontos[a.id]);
            return (
              <span key={a.id} className="min-w-0">
                <span className="flex items-baseline gap-1">
                  <span className="text-[10px] font-bold tracking-[0.12em] text-zinc-400">{a.sigla}</span>
                  <span className="font-jogo text-base font-extrabold text-white tabular-nums">{n.nivel}</span>
                </span>
                <span className="mt-1 block h-1.5 overflow-hidden rounded-[2px] bg-zinc-800">
                  <span className={cn("block h-full", COR_ATRIBUTO[a.id] ?? "bg-lime-400")} style={{ width: `${Math.max(6, n.pct)}%` }} />
                </span>
              </span>
            );
          })}
        </div>
      </div>
      <div className="mt-3 flex items-center justify-between gap-2 border-t border-white/5 bg-zinc-950/80 px-4 py-2">
        <p className="min-w-0 truncate text-[11px] font-semibold uppercase tracking-[0.14em] text-zinc-400">
          {diaJornada > 0 ? (
            <>
              Capítulo {cap.n} · <span className="text-zinc-200">{cap.nome}</span>
            </>
          ) : (
            "Comece a jornada"
          )}
        </p>
        <span className="flex shrink-0 items-center gap-2 text-[11px] font-bold uppercase tracking-wide">
          <span className="inline-flex items-center gap-1 text-zinc-300">
            <Shield className="h-3.5 w-3.5 text-lime-300" /> {ficha.seq.escudos}
            <span className="sr-only">{ficha.seq.escudos === 1 ? " escudo" : " escudos"}</span>
          </span>
          {divisao && <span className="rounded-md bg-lime-400 px-2 py-0.5 text-zinc-950">{divisao}</span>}
        </span>
      </div>
    </button>
  );
}

interface FichaProps {
  aberto: boolean;
  onFechar: () => void;
  ficha: FichaRPG;
  nivel: number;
  xpNoNivel: number;
  xpParaProximo: number;
  diaJornada: number;
}

/** ficha completa do personagem */
export function FichaPersonagem({ aberto, onFechar, ficha, nivel, xpNoNivel, xpParaProximo, diaJornada }: FichaProps) {
  const capAtual = capituloDe(diaJornada || 1);
  return (
    <Modal open={aberto} onClose={onFechar} title="Ficha do personagem" wide>
      <div className="pb-[calc(1.25rem+env(safe-area-inset-bottom))]">
        {/* herói */}
        <div className="relative isolate overflow-hidden">
          <div aria-hidden className="relative h-[300px] min-[420px]:h-[360px]">
            <AvatarRank letra={ficha.rank.atual.letra} className="absolute inset-0 h-full w-full object-[70%_15%]" />
            <span className="absolute inset-0 bg-gradient-to-t from-zinc-950 via-zinc-950/20 to-transparent" />
            <span className="absolute left-5 top-5">
              <SeloRank letra={ficha.rank.atual.letra} tamanho="lg" />
            </span>
          </div>
          <div className="-mt-16 flex flex-col items-center px-5 pb-6 text-center">
            <p className=" text-[11px] font-bold uppercase tracking-[0.2em] text-lime-300">Rank {ficha.rank.atual.letra} · {ficha.rank.atual.nome}</p>
            <h3 className="mt-1 font-jogo text-3xl font-extrabold text-white">
              Nível {nivel} · {ficha.classe.nome}
            </h3>
            <p className="mt-2 max-w-xs text-sm text-zinc-300">{ficha.rank.atual.frase}</p>
            <div className="mt-4 w-full max-w-xs">
              <Barra pct={xpParaProximo ? (xpNoNivel / xpParaProximo) * 100 : 0} />
              <p className="mt-1.5 text-xs text-zinc-400 tabular-nums">
                {xpNoNivel.toLocaleString("pt-BR")} / {xpParaProximo.toLocaleString("pt-BR")} XP para o nível {nivel + 1}
              </p>
            </div>
          </div>
        </div>

        <div className="space-y-6 px-5 pt-5">
          {/* status */}
          <div className="grid grid-cols-3 gap-2">
            <Stat rotulo="Poder" valor={ficha.poder} />
            <Stat rotulo="Sequência" valor={`${ficha.seq.atual}d`} />
            <Stat rotulo="Escudos" valor={`${ficha.seq.escudos}/2`} />
          </div>
          <p className="-mt-3 flex items-start gap-2 text-xs text-zinc-400">
            <Shield className="mt-0.5 h-3.5 w-3.5 shrink-0 text-lime-300" />
            {ficha.seq.escudos >= 2
              ? "Escudos cheios. Um dia perdido gasta um escudo e a sequência continua."
              : `Cada 7 dias cumpridos dão 1 escudo (máx. 2). Próximo em ${ficha.seq.proximoEscudo} ${ficha.seq.proximoEscudo === 1 ? "dia" : "dias"}.`}
            {ficha.seq.usados.length > 0 && ` Escudos já usados: ${ficha.seq.usados.length}.`}
          </p>

          {/* atributos */}
          <section aria-label="Atributos" className="space-y-2.5">
            <h4 className="text-[11px] font-bold uppercase tracking-[0.18em] text-zinc-400">Atributos</h4>
            {ATRIBUTOS.map((a) => {
              const n = nivelAtributo(ficha.pontos[a.id]);
              return (
                <div key={a.id} className="relative isolate flex items-center gap-3 overflow-hidden rounded-2xl border border-zinc-800 p-3">
                  <FotoCinema src={fotoApp(a.foto, 600)} className="absolute inset-0 -z-10 opacity-70" intensidade="forte" />
                  <span aria-hidden className="absolute inset-0 -z-10 bg-gradient-to-r from-zinc-950 via-zinc-950/85 to-zinc-950/40" />
                  <span className="grid h-12 w-12 shrink-0 place-items-center rounded-xl border border-lime-400/40 bg-zinc-950/80">
                    <span className="font-jogo text-lg font-extrabold text-lime-300 tabular-nums">{n.nivel}</span>
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="flex items-baseline justify-between gap-2">
                      <span className="font-jogo text-base font-bold text-white">
                        {a.nome} <span className="text-[11px] font-bold tracking-[0.14em] text-zinc-500">{a.sigla}</span>
                      </span>
                      <span className="text-[11px] text-zinc-400 tabular-nums">{ficha.pontos[a.id]} pts</span>
                    </span>
                    <span className="mt-1.5 block">
                      <Barra pct={n.pct} />
                    </span>
                    <span className="mt-1.5 block text-xs text-zinc-400">{a.comoSobe}</span>
                  </span>
                </div>
              );
            })}
          </section>

          {/* ranks */}
          <section aria-label="Ranks" className="space-y-2.5">
            <h4 className="text-[11px] font-bold uppercase tracking-[0.18em] text-zinc-400">Ranks da jornada</h4>
            <ol className="grid grid-cols-6 gap-1.5">
              {RANKS.map((r, i) => {
                const liberado = i <= ficha.rank.indice;
                return (
                  <li key={r.letra} className="flex flex-col items-center gap-1 text-center" aria-label={`Rank ${r.letra}: ${liberado ? "liberado" : `libera com ${r.min} dias`}`}>
                    <span className={cn("relative block aspect-[3/4] w-full overflow-hidden rounded-lg border", i === ficha.rank.indice ? "border-lime-400" : "border-zinc-800")}>
                      <AvatarRank letra={r.letra} className={cn("h-full w-full object-[70%_10%]", !liberado && "brightness-0")} />
                      {!liberado && <Lock aria-hidden className="absolute left-1/2 top-1/2 h-3.5 w-3.5 -translate-x-1/2 -translate-y-1/2 text-zinc-500" />}
                      <span className={cn("absolute bottom-0.5 left-1 font-jogo text-xs font-black", liberado ? "text-lime-300" : "text-zinc-500")}>{r.letra}</span>
                    </span>
                    <span className={cn("text-[10px] font-semibold leading-tight", liberado ? "text-zinc-200" : "text-zinc-600")}>{r.min}d</span>
                  </li>
                );
              })}
            </ol>
            {ficha.rank.prox && (
              <div className="space-y-1.5">
                <Barra pct={ficha.rank.pct} />
                <p className="text-xs text-zinc-400">
                  Faltam {ficha.rank.faltam} {ficha.rank.faltam === 1 ? "dia cumprido" : "dias cumpridos"} para o rank {ficha.rank.prox.letra} ({ficha.rank.prox.nome}).
                </p>
              </div>
            )}
          </section>

          {/* capítulos */}
          <section aria-label="Capítulos" className="space-y-2.5">
            <h4 className="text-[11px] font-bold uppercase tracking-[0.18em] text-zinc-400">Capítulos</h4>
            {CAPITULOS.map((c) => {
              const liberado = diaJornada >= c.de;
              const atual = diaJornada > 0 && c.n === capAtual.n;
              return (
                <div key={c.n} className={cn("relative isolate overflow-hidden rounded-2xl border", atual ? "border-lime-400/60" : "border-zinc-800")}>
                  <FotoCinema src={liberado ? fotoApp(c.foto, 800) : undefined} className={cn("absolute inset-0 -z-10", !liberado && "opacity-40")} intensidade="forte" />
                  <div className="flex min-h-[96px] items-end gap-3 p-3.5">
                    <span className="min-w-0 flex-1">
                      <span className="text-[10px] font-bold uppercase tracking-[0.18em] text-lime-300">
                        Capítulo {c.n} · dias {c.de}–{c.ate}
                        {atual && " · agora"}
                      </span>
                      <span className="mt-0.5 block font-jogo text-xl font-extrabold text-white">{c.nome}</span>
                      <span className="mt-0.5 block text-xs text-zinc-300">{liberado ? c.texto : `Libera no dia ${c.de}.`}</span>
                    </span>
                    {!liberado && <Lock className="h-5 w-5 shrink-0 text-zinc-500" />}
                  </div>
                </div>
              );
            })}
          </section>
          <p className="text-center text-[11px] text-zinc-600">
            Jornada de {DIAS_JORNADA} dias · Fotos: Unsplash · Desenvolvido por Leandro Muniz
          </p>
        </div>
      </div>
    </Modal>
  );
}

function Stat({ rotulo, valor }: { rotulo: string; valor: string | number }) {
  return (
    <div className="rounded-2xl border border-zinc-800 bg-zinc-900/70 p-3 text-center">
      <p className="font-jogo text-xl font-bold text-white tabular-nums">{valor}</p>
      <p className="mt-0.5 text-[10px] font-semibold uppercase tracking-[0.14em] text-zinc-500">{rotulo}</p>
    </div>
  );
}

/** tela de subida de rank */
export function SubidaDeRank({ rank, classe, onFechar }: { rank: Rank | null; classe: string; onFechar: () => void }) {
  return (
    <Modal open={!!rank} onClose={onFechar} title="Novo rank">
      {rank && (
        <div className="relative isolate overflow-hidden">
          <div className="relative h-[320px] animate-fade-in">
            <AvatarRank letra={rank.letra} alt={`Seu personagem no rank ${rank.letra}`} className="absolute inset-0 h-full w-full object-[70%_15%]" />
            <span aria-hidden className="absolute inset-0 bg-gradient-to-t from-zinc-950 via-zinc-950/10 to-transparent" />
            <span className="absolute left-5 top-5">
              <SeloRank letra={rank.letra} tamanho="lg" />
            </span>
          </div>
          <div className="-mt-10 flex flex-col items-center px-6 pb-[calc(1.5rem+env(safe-area-inset-bottom))] text-center">
            <p className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.22em] text-lime-300">
              <Sparkles className="h-3.5 w-3.5" /> Rank alcançado
            </p>
            <h3 className="mt-5 font-jogo text-3xl font-extrabold text-white">{rank.nome}</h3>
            <p className="mt-1 text-sm font-semibold text-zinc-300">{classe}</p>
            <p className="mt-3 max-w-xs text-sm text-zinc-300">{rank.frase}</p>
            <button type="button" onClick={onFechar} className="mt-7 h-12 w-full max-w-xs rounded-xl border-2 border-lime-300 bg-lime-400 text-sm font-bold uppercase tracking-wide text-zinc-950 shadow-[3px_3px_0_0_rgba(0,0,0,.6)] transition active:translate-x-[2px] active:translate-y-[2px] active:shadow-none">
              Continuar
            </button>
          </div>
        </div>
      )}
    </Modal>
  );
}
