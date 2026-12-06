"use client";

import { fraseDoDia } from "@/lib/frases";
import { montarCardapio, type Metas, type PreferenciasDieta, type Projecao } from "@/lib/nutricao";
import type { Recomendacao } from "@/lib/perfil";
import { andamento } from "@/lib/plano";
import type { AvaliacaoSalva, DiaDieta, Exercicio, FotoEvolucao, Perfil, Pesagem, Rotina, Sessao } from "@/lib/types";
import { duracaoRotina, intensidadeRotina, musculosDaRotina } from "@/lib/musculos";
import { fotoApp, fotoTreino } from "@/lib/fotosApp";
import { cn, inicioSemana } from "@/lib/utils";
import type { ResumoProgresso } from "@/lib/progresso";
import { ArrowRight, BarChart3, ChevronRight, Camera, ChartLine, Clock, Droplets, Dumbbell, Flame, Salad, Scale, Search, Sparkles, Target, Utensils } from "lucide-react";
import { useMemo, type ReactNode } from "react";
import { Carrossel, Foto, MetaChip, PhotoHero, PhotoRowCard, PhotoTile, PlayIcon, RoundAction, SectionHeader } from "./premium";

export type AbaApp = "inicio" | "treinos" | "dieta" | "progresso" | "desafios" | "jogo" | "exercicios" | "personal" | "perfil";

interface Props {
  perfil: Perfil | null;
  rec: Recomendacao | null;
  metas: Metas | null;
  proj: Projecao | null;
  mapa: Map<string, Exercicio>;
  dia: DiaDieta;
  pesagens: Pesagem[];
  fotos: FotoEvolucao[];
  historico: Sessao[];
  onAvaliar: () => void;
  avaliacao: AvaliacaoSalva | null;
  onVerPlano: (a: AvaliacaoSalva) => void;
  onIniciar: (r: Rotina) => void;
  onVerTreino: (r: Rotina) => void;
  irPara: (a: AbaApp) => void;
  progresso?: ResumoProgresso;
  pref?: PreferenciasDieta | null;
  onReplanejar?: () => void;
  backupAntigo?: boolean;
  /** card de nível/XP mostrado logo abaixo do hero */
  cardNivel?: ReactNode;
  /** card "Hoje" (treino, água, refeição, meta da semana) mostrado no topo quando há perfil */
  cardHoje?: ReactNode;
  /** desafio de hoje ou convite para quem está parado */
  cardDesafio?: ReactNode;
  /** resumo do jogo (nível, jornada, missões e liga) */
  cardJogo?: ReactNode;
}

const diaHoje = ["Dom", "Seg", "Ter", "Qua", "Qui", "Sex", "Sáb"][new Date().getDay()];

export function Inicio({ perfil, rec, metas, proj, mapa, dia, pesagens, fotos, historico, onAvaliar, avaliacao, onVerPlano, onIniciar, onVerTreino, irPara, progresso, onReplanejar, pref, backupAntigo, cardHoje, cardDesafio, cardJogo }: Props) {
  const hoje = rec?.agenda.find((a) => a.dia === diaHoje)?.rotina ?? null;
  const proximo = rec && !hoje ? rec.agenda[0]?.rotina : null;
  const treinoCard = hoje ?? proximo;
  const musTreino = treinoCard ? musculosDaRotina(treinoCard, mapa) : null;
  const capa = treinoCard ? fotoTreino(treinoCard, mapa, 600) ?? mapa.get(treinoCard.itens[0]?.exId)?.imagens[0] : undefined;
  const cardapio = useMemo(() => (metas ? montarCardapio(metas.kcal, pref ?? undefined) : []), [metas, pref]);
  const treinosSemana = historico.filter((s) => new Date(s.inicio) >= inicioSemana(new Date())).length;
  const ultimoPeso = [...pesagens].sort((a, b) => a.data.localeCompare(b.data)).at(-1)?.peso ?? perfil?.peso;
  const diasDesdeFoto = fotos.length ? Math.floor((Date.now() - new Date([...fotos].sort((a, b) => b.data.localeCompare(a.data))[0].data).getTime()) / 86400000) : null;

  const atalhos: { aba: AbaApp; label: string; sub: string; icon: typeof Dumbbell }[] = [
    { aba: "treinos", label: "Treinos", sub: "Ficar mais forte", icon: Dumbbell },
    { aba: "dieta", label: "Dieta", sub: "Comer melhor", icon: Salad },
    { aba: "progresso", label: "Progresso", sub: "Ver resultados", icon: ChartLine },
    { aba: "exercicios", label: "Exercícios", sub: "Os mais usados", icon: Search }
  ];

  return (
    <div className="space-y-7">
      {/* quem já tem perfil vê primeiro o que fazer hoje; o slogan vira uma faixa menor */}
      <div className="rounded-r-2xl border-l-4 border-lime-400 bg-zinc-900/60 px-4 py-3">
        <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-lime-400">Frase do dia</p>
        <p className="font-jogo mt-1 text-[15px] font-extrabold leading-snug text-white min-[400px]:text-base">{fraseDoDia()}</p>
      </div>
      {cardHoje}
      {perfil && cardJogo}
      {cardDesafio}
      {/* Hero com foto: só para quem ainda não fez a avaliação (quem já tem perfil começa pelo "Hoje") */}
      {!perfil && <PhotoHero foto={fotoApp("hero_inicio", 1000)} altura={perfil ? "min-h-[190px] sm:min-h-[230px]" : "min-h-[300px] sm:min-h-[360px]"} className="grid">
        <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-lime-400">Seu treino · Sua dieta · Seu resultado</p>
        <h1 className={cn("mt-2 font-bold leading-[1.12] tracking-[-0.02em] text-white", perfil ? "text-3xl sm:text-4xl" : "text-4xl sm:text-5xl")}>
          Mais forte.
          <br />
          Mais leve.
          <br />
          <span className="text-lime-400">Mais você.</span>
        </h1>
        <p className="mt-3 max-w-md text-sm text-zinc-300">Treinos personalizados, plano alimentar e evolução com fotos — tudo em um lugar.</p>
        <div className="mt-5">
          <div className="flex flex-col items-start gap-2">
              <button onClick={onAvaliar} className="inline-flex items-center gap-2 rounded-full bg-lime-400 px-6 py-3 font-semibold text-zinc-950 shadow-[0_10px_36px_-10px] shadow-lime-400/70 transition hover:bg-lime-300">
                Monte seu plano · 1 min <ArrowRight className="h-4 w-4" />
              </button>
              <span className="text-xs text-zinc-300">Avaliação rápida em 1 min ou completa em ~3 min</span>
            </div>
        </div>
      </PhotoHero>}

      {!perfil && (
        <PhotoRowCard
          foto={fotoApp("onboarding", 400)}
          titulo="Avaliação rápida · 1 min"
          subtitulo="Descubra seu nível, suas calorias e quanto tempo leva para chegar no seu objetivo."
          onClick={onAvaliar}
          direita={<SetaRedonda tom="lime" />}
        />
      )}

      {/* Plano da avaliação */}
      {avaliacao && (() => {
        const and = andamento(avaliacao.plano);
        return (
          <button onClick={() => onVerPlano(avaliacao)} className="flex w-full items-center gap-4 rounded-[22px] border border-zinc-800/80 bg-zinc-900/70 p-4 text-left transition hover:border-lime-400/60">
            <span className="grid h-12 w-12 shrink-0 place-items-center rounded-full bg-lime-400/15 text-lime-400">
              <Target className="h-6 w-6" />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block text-[11px] font-semibold uppercase tracking-[0.1em] text-lime-400">
                {and.concluido ? "Plano concluído" : `Semana ${and.semana} de ${avaliacao.plano.semanas} · ${and.fase.nome}`}
              </span>
              <span className="mt-0.5 block font-display font-semibold leading-snug text-white [text-wrap:balance]">{avaliacao.plano.titulo}</span>
              <span className="mt-2 block h-1.5 overflow-hidden rounded-full bg-zinc-800">
                <span className="block h-full rounded-full bg-lime-400" style={{ width: `${and.pct}%` }} />
              </span>
            </span>
            <SetaRedonda />
          </button>
        );
      })()}

      {/* Linha de números da semana */}
      {perfil && proj && (
        <section className="space-y-3">
          <SectionHeader titulo="Sua semana em números" acao="Progresso" onAcao={() => irPara("progresso")} />
          <button onClick={() => irPara("progresso")} className="grid w-full grid-cols-3 divide-x divide-zinc-800 rounded-[22px] border border-zinc-800/80 bg-zinc-900/70 py-4 text-center transition hover:border-zinc-700">
            {[
              { icon: Dumbbell, valor: `${treinosSemana}/${perfil.dias}`, rotulo: "treinos" },
              { icon: Scale, valor: `${ultimoPeso ?? "—"} kg`, rotulo: proj.semanas ? `meta ${proj.pesoMeta} kg` : "recomposição" },
              { icon: Utensils, valor: `${dia.feitas.length}/${cardapio.length || "—"}`, rotulo: "refeições hoje" }
            ].map((n) => (
              <span key={n.rotulo} className="flex min-w-0 flex-col items-center gap-1 px-2">
                <span className="grid h-9 w-9 place-items-center rounded-full bg-lime-400/15 text-lime-400"><n.icon className="h-4 w-4" /></span>
                <span className="font-display text-lg font-bold tabular-nums text-white">{n.valor}</span>
                <span className="w-full truncate text-[11px] text-zinc-400">{n.rotulo}</span>
              </span>
            ))}
          </button>
          <p className="flex items-center gap-1.5 text-xs text-zinc-400">
            <Camera className="h-3.5 w-3.5 shrink-0" />
            {diasDesdeFoto == null ? "Tire sua foto do “antes” no Progresso" : diasDesdeFoto >= 14 ? `Última foto há ${diasDesdeFoto} dias: hora de uma nova` : `Última foto há ${diasDesdeFoto} dias`}
            {proj.semanas ? ` · previsão de ~${proj.semanas} semanas` : ""}
          </p>
        </section>
      )}

      {perfil && progresso && onReplanejar && (
        <section className="rounded-[22px] border border-lime-400/30 bg-lime-400/10 p-4">
          <div className="flex items-start gap-3">
            <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-lime-400 text-zinc-950"><Sparkles className="h-5 w-5" /></span>
            <div className="min-w-0 flex-1">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-lime-300">Leitura do Personal</p>
              <p className="text-sm text-zinc-200">{progresso.leitura}</p>
              <button onClick={onReplanejar} className="mt-3 inline-flex items-center gap-2 rounded-full bg-lime-400 px-4 py-2 text-xs font-bold text-zinc-950 transition hover:bg-lime-300">
                Replanejar com a IA <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        </section>
      )}

      {backupAntigo && (
        <button onClick={() => irPara("perfil")} className="flex w-full items-center gap-3 rounded-[22px] border border-zinc-800/80 bg-zinc-900/70 p-3 text-left text-sm text-zinc-300 transition hover:border-lime-400/50">
          <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-zinc-800 text-lime-400"><Sparkles className="h-4 w-4" /></span>
          <span className="flex-1">Seu histórico fica guardado só neste aparelho. <b className="text-white">Faça um backup</b> no Perfil.</span>
          <ArrowRight className="h-4 w-4 text-lime-400" />
        </button>
      )}

      {!perfil && <PhotoHero foto={fotoApp("banner_passos", 800)} altura="min-h-[170px]" className="grid">
        <p className="font-display text-xl font-bold leading-snug text-white">
          Pequenos passos.
          <br />
          <span className="text-lime-400">Grandes mudanças.</span>
        </p>
        <p className="mt-1 text-sm text-zinc-300">Constância vence intensidade. Faça o de hoje.</p>
      </PhotoHero>}
    </div>
  );
}

/**
 * Seta redonda decorativa (span, não botão) para usar DENTRO de cards clicáveis —
 * evita botão dentro de botão. Mesmo visual do RoundAction tamanho "sm".
 */
export function SetaRedonda({ tom = "escuro" }: { tom?: "lime" | "escuro" }) {
  return (
    <span
      aria-hidden
      className={cn(
        "grid h-8 w-8 shrink-0 place-items-center rounded-full transition",
        tom === "lime" ? "bg-lime-400 text-zinc-950 shadow-[0_0_24px_-6px] shadow-lime-400/60" : "bg-white/10 text-white group-hover:bg-white/20"
      )}
    >
      <ChevronRight className="h-5 w-5" />
    </span>
  );
}
