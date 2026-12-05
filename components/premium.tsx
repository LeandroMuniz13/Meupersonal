"use client";

/**
 * Peças visuais "premium" compartilhadas por todas as telas (foto com degradê, filtros em pílula,
 * botões redondos, chips de meta, cabeçalho de seção). Use estas peças em vez de recriar estilos.
 * Desenvolvido por Leandro Muniz.
 */
import { cn } from "@/lib/utils";
import { ChevronRight, Dumbbell, Play, UtensilsCrossed } from "lucide-react";
import { useState, type ButtonHTMLAttributes, type ReactNode } from "react";

/** Filtros em pílula (ex.: Todos / Força / HIIT / Mobilidade). Rola na horizontal no celular. */
export function PillTabs<T extends string>({
  opcoes,
  valor,
  onChange,
  className
}: {
  opcoes: { id: T; label: string }[];
  valor: T;
  onChange: (v: T) => void;
  className?: string;
}) {
  return (
    <div className={cn("-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden", className)} role="tablist">
      {opcoes.map((o) => {
        const ativo = o.id === valor;
        return (
          <button
            key={o.id}
            role="tab"
            aria-selected={ativo}
            onClick={() => onChange(o.id)}
            className={cn(
              "shrink-0 whitespace-nowrap rounded-full px-4 py-2 text-sm font-semibold transition",
              ativo ? "bg-lime-400 text-zinc-950" : "border border-zinc-800 bg-zinc-900 text-zinc-300 hover:border-zinc-600"
            )}
          >
            {o.label}
          </button>
        );
      })}
    </div>
  );
}

/** Abas segmentadas dentro de um card (ex.: Como fazer / Músculos / Dicas). */
export function SegmentTabs<T extends string>({ opcoes, valor, onChange }: { opcoes: { id: T; label: string }[]; valor: T; onChange: (v: T) => void }) {
  return (
    <div className="flex rounded-full border border-zinc-800 bg-zinc-900 p-1" role="tablist">
      {opcoes.map((o) => (
        <button
          key={o.id}
          role="tab"
          aria-selected={o.id === valor}
          onClick={() => onChange(o.id)}
          className={cn("flex-1 rounded-full px-3 py-2 text-sm font-semibold transition", o.id === valor ? "bg-lime-400 text-zinc-950" : "text-zinc-400 hover:text-white")}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

/** Botão redondo de ação (seta, play, enviar). `tom="lime"` = destaque; `tom="escuro"` = discreto. */
export function RoundAction({
  className,
  tom = "escuro",
  tamanho = "md",
  children,
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { tom?: "lime" | "escuro"; tamanho?: "sm" | "md" | "lg" }) {
  const t = { sm: "h-8 w-8", md: "h-10 w-10", lg: "h-14 w-14" }[tamanho];
  return (
    <button
      className={cn(
        "grid shrink-0 place-items-center rounded-full transition active:scale-95",
        t,
        tom === "lime" ? "bg-lime-400 text-zinc-950 shadow-[0_0_24px_-6px] shadow-lime-400/60 hover:bg-lime-300" : "bg-white/10 text-white backdrop-blur hover:bg-white/20",
        className
      )}
      {...props}
    >
      {children ?? <ChevronRight className="h-5 w-5" />}
    </button>
  );
}

export const PlayIcon = ({ className }: { className?: string }) => <Play className={cn("h-5 w-5 fill-current", className)} />;

/** Chip pequeno de metadado (⏱ 40 min, nível, kcal). */
export function MetaChip({ icon, children, className }: { icon?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <span className={cn("inline-flex items-center gap-1.5 whitespace-nowrap text-xs font-medium text-zinc-300", className)}>
      {icon && <span className="text-zinc-400 [&>svg]:h-3.5 [&>svg]:w-3.5">{icon}</span>}
      {children}
    </span>
  );
}

/** Cabeçalho de seção com ação "Ver tudo". */
export function SectionHeader({ titulo, acao, onAcao }: { titulo: string; acao?: string; onAcao?: () => void }) {
  return (
    <div className="flex items-end justify-between gap-3">
      <h2 className="text-xl font-bold text-white">{titulo}</h2>
      {acao && onAcao && (
        <button onClick={onAcao} className="inline-flex shrink-0 items-center gap-0.5 text-sm font-semibold text-zinc-400 hover:text-white">
          {acao} <ChevronRight className="h-4 w-4" />
        </button>
      )}
    </div>
  );
}

/** Imagem com fallback elegante (degradê) quando a foto não carrega. */
export function Foto({ src, alt, className, vazio }: { src?: string; alt: string; className?: string; vazio?: boolean }) {
  // foto que falhou (offline, rede lenta) vira ícone, em vez de um buraco vazio
  const [falhou, setFalhou] = useState<string | null>(null);
  const semFoto = !src || falhou === src;
  return (
    <div className={cn("relative overflow-hidden bg-gradient-to-br from-zinc-800 via-zinc-900 to-zinc-950", className)}>
      {semFoto && (
        <span aria-hidden className="absolute inset-0 grid place-items-center text-lime-400/60">
          {vazio ? <UtensilsCrossed className="h-9 w-9" strokeWidth={1.5} /> : <Dumbbell className="h-9 w-9" strokeWidth={1.5} />}
        </span>
      )}
      {src && !semFoto && (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={src}
          alt={alt}
          loading="lazy"
          className="absolute inset-0 h-full w-full object-cover"
          onError={() => setFalhou(src)}
        />
      )}
    </div>
  );
}

/**
 * Card com foto à esquerda (lista de treinos/planos), estilo biblioteca premium.
 * `selecionado` mostra borda e check lime (seleção de plano).
 */
export function PhotoRowCard({
  foto,
  titulo,
  subtitulo,
  metas,
  selecionado,
  direita,
  onClick
}: {
  foto?: string;
  titulo: string;
  subtitulo?: string;
  metas?: ReactNode;
  selecionado?: boolean;
  direita?: ReactNode;
  onClick?: () => void;
}) {
  return (
    <button
      onClick={onClick}
      className={cn(
        "group flex w-full items-stretch gap-0 overflow-hidden rounded-[22px] border text-left transition",
        selecionado ? "border-lime-400 bg-lime-400/10" : "border-zinc-800/80 bg-zinc-900/70 hover:border-zinc-700"
      )}
    >
      <Foto src={foto} alt="" className="w-[38%] min-h-[104px] shrink-0 sm:w-40" />
      <div className="flex min-w-0 flex-1 items-center gap-3 p-4">
        <div className="min-w-0 flex-1 space-y-1">
          <p className="font-display text-base font-bold leading-snug text-white">{titulo}</p>
          {subtitulo && <p className="text-xs leading-snug text-zinc-400">{subtitulo}</p>}
          {metas && <div className="flex flex-wrap items-center gap-x-3 gap-y-1 pt-1">{metas}</div>}
        </div>
        {direita ?? (
          <span aria-hidden className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-white/10 text-white">
            <ChevronRight className="h-4 w-4" />
          </span>
        )}
      </div>
    </button>
  );
}

/** Hero com foto de fundo inteira e degradê de baixo para cima (texto por cima). */
export function PhotoHero({ foto, children, className, altura = "min-h-[360px]" }: { foto?: string; children: ReactNode; className?: string; altura?: string }) {
  return (
    <section className={cn("relative isolate grid overflow-hidden rounded-[28px] border border-zinc-800/70", altura, className)}>
      <Foto src={foto} alt="" className="absolute inset-0 -z-10" />
      <div className="absolute inset-0 -z-10 bg-gradient-to-t from-zinc-950 via-zinc-950/70 to-zinc-950/10" />
      <div className="absolute inset-0 -z-10 bg-gradient-to-r from-zinc-950/70 to-transparent" />
      <div className="flex flex-col justify-end p-5 sm:p-7">{children}</div>
    </section>
  );
}

/** Card de mídia vertical (carrossel de conteúdo/programas). */
export function PhotoTile({ foto, titulo, subtitulo, onClick }: { foto?: string; titulo: string; subtitulo?: string; onClick?: () => void }) {
  return (
    <button onClick={onClick} className="group relative isolate h-44 w-40 shrink-0 overflow-hidden rounded-[22px] border border-zinc-800/70 text-left sm:w-48">
      <Foto src={foto} alt="" className="absolute inset-0 -z-10 transition duration-500 group-hover:scale-105" />
      <div className="absolute inset-0 -z-10 bg-gradient-to-t from-zinc-950 via-zinc-950/40 to-transparent" />
      <div className="flex h-full flex-col justify-end p-3">
        <p className="font-display text-sm font-bold leading-snug text-white">{titulo}</p>
        {subtitulo && <p className="text-[11px] text-zinc-300">{subtitulo}</p>}
      </div>
    </button>
  );
}

/** Carrossel horizontal que vaza a margem no celular. */
export function Carrossel({ children }: { children: ReactNode }) {
  return <div className="-mx-4 flex gap-3 overflow-x-auto px-4 pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">{children}</div>;
}

/**
 * Foto "de cinema": escurecida, quase sem cor e banhada no verde-lima do app, para todas as fotos
 * do modo personagem e das missões terem o mesmo acabamento.
 */
export function FotoCinema({ src, className, intensidade = "normal" }: { src?: string; className?: string; intensidade?: "normal" | "forte" }) {
  return (
    <div aria-hidden className={cn("pointer-events-none overflow-hidden", className)}>
      <Foto src={src} alt="" className="absolute inset-0 [&>span]:hidden [&_img]:[filter:grayscale(.85)_contrast(1.18)_brightness(.72)]" />
      <span className="absolute inset-0 bg-lime-400/25 mix-blend-soft-light" />
      <span className="absolute inset-0 bg-[radial-gradient(120%_80%_at_80%_10%,rgba(163,230,53,.16),transparent_60%)]" />
      <span className={cn("absolute inset-0 bg-gradient-to-t", intensidade === "forte" ? "from-zinc-950 via-zinc-950/80 to-zinc-950/20" : "from-zinc-950 via-zinc-950/60 to-transparent")} />
    </div>
  );
}
