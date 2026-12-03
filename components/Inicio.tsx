"use client";

import { montarCardapio, type Metas, type PreferenciasDieta, type Projecao } from "@/lib/nutricao";
import type { Recomendacao } from "@/lib/perfil";
import { andamento } from "@/lib/plano";
import type { AvaliacaoSalva, DiaDieta, Exercicio, FotoEvolucao, Perfil, Pesagem, Rotina, Sessao } from "@/lib/types";
import { duracaoRotina, musculosDaRotina } from "@/lib/musculos";
import { fotoApp, fotoTreino } from "@/lib/fotosApp";
import { inicioSemana } from "@/lib/utils";
import type { ResumoProgresso } from "@/lib/progresso";
import { BodyMap } from "./BodyMap";
import { ArrowRight, Camera, ChartLine, Dumbbell, Flame, Play, Salad, Search, Sparkles, Target } from "lucide-react";
import { useMemo } from "react";

export type AbaApp = "inicio" | "treinos" | "dieta" | "progresso" | "exercicios" | "personal" | "perfil";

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
}

const diaHoje = ["Dom", "Seg", "Ter", "Qua", "Qui", "Sex", "Sáb"][new Date().getDay()];

export function Inicio({ perfil, rec, metas, proj, mapa, dia, pesagens, fotos, historico, onAvaliar, avaliacao, onVerPlano, onIniciar, onVerTreino, irPara, progresso, onReplanejar, pref, backupAntigo }: Props) {
  const hoje = rec?.agenda.find((a) => a.dia === diaHoje)?.rotina ?? null;
  const proximo = rec && !hoje ? rec.agenda[0]?.rotina : null;
  const treinoCard = hoje ?? proximo;
  const musTreino = treinoCard ? musculosDaRotina(treinoCard, mapa) : null;
  const capa = treinoCard ? fotoTreino(treinoCard, mapa, 300) ?? mapa.get(treinoCard.itens[0]?.exId)?.imagens[0] : undefined;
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
    <div className="space-y-5">
      {/* Hero */}
      <section className="relative overflow-hidden rounded-[2rem] border border-zinc-800 bg-[#101012] p-6 sm:p-8">
        <div className="pointer-events-none absolute -right-16 -top-16 h-64 w-64 rounded-full bg-lime-400/20 blur-3xl" />
        {fotoApp("hero_inicio") && (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={fotoApp("hero_inicio", 900)}
            alt=""
            className="foto-pessoa pointer-events-none absolute inset-y-0 right-0 h-full w-[62%] object-cover sm:w-1/2"
            style={{ maskImage: "linear-gradient(to left, black 45%, transparent)", WebkitMaskImage: "linear-gradient(to left, black 45%, transparent)" }}
          />
        )}
        <div className="relative z-10">
        <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-zinc-400 sm:text-xs sm:tracking-[0.16em]">Seu treino. Sua dieta. Seu resultado.</p>
        <h1 className="mt-3 text-4xl font-extrabold leading-[1.12] tracking-[-0.025em] text-white sm:text-5xl">
          Mais forte.
          <br />
          Mais leve.
          <br />
          <span className="text-lime-400">Mais você.</span>
        </h1>
        {perfil && metas ? (
          <p className="mt-4 max-w-md text-sm text-zinc-400">
            Nível <b className="text-zinc-200">{perfil.nivel}</b> · {metas.kcal.toLocaleString("pt-BR")} kcal por dia
            {proj?.semanas ? <> · meta de <b className="text-zinc-200">{proj.pesoMeta.toLocaleString("pt-BR")} kg</b> em ~{proj.semanas} semanas</> : null}
          </p>
        ) : (
          <p className="mt-4 max-w-md text-sm text-zinc-400">
            Treinos personalizados, plano alimentar e acompanhamento da sua evolução com fotos — tudo em um lugar.
          </p>
        )}
        <div className="mt-6">
          {perfil && treinoCard ? (
            <button onClick={() => onIniciar(treinoCard)} className="inline-flex items-center gap-2 rounded-full bg-lime-400 px-6 py-3 font-bold text-zinc-950 transition hover:bg-lime-300">
              <Play className="h-4 w-4" /> {hoje ? "Começar treino de hoje" : "Adiantar o próximo treino"}
            </button>
          ) : (
            <button onClick={onAvaliar} className="inline-flex items-center gap-2 rounded-full bg-lime-400 px-6 py-3 font-bold text-zinc-950 transition hover:bg-lime-300">
              Começar agora <ArrowRight className="h-4 w-4" />
            </button>
          )}
        </div>
        </div>
      </section>

      {/* Atalhos */}
      <section className="grid grid-cols-4 gap-2 rounded-3xl border border-zinc-800 bg-zinc-900/50 p-3">
        {atalhos.map((a) => (
          <button key={a.aba} onClick={() => irPara(a.aba)} className="flex flex-col items-center gap-1.5 rounded-2xl p-2 text-center transition hover:bg-zinc-800/60">
            <span className="grid h-11 w-11 place-items-center rounded-2xl border border-lime-400/40 text-lime-400">
              <a.icon className="h-5 w-5" />
            </span>
            <span className="text-xs font-bold text-zinc-100">{a.label}</span>
            <span className="hidden text-[11px] text-zinc-400 sm:block">{a.sub}</span>
          </button>
        ))}
      </section>

      {avaliacao && (() => {
        const and = andamento(avaliacao.plano);
        return (
          <button onClick={() => onVerPlano(avaliacao)} className="flex w-full items-center gap-4 rounded-3xl border border-zinc-800 bg-zinc-900/60 p-4 text-left transition hover:border-lime-400/60">
            <span className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl border border-lime-400/40 text-lime-400">
              <Target className="h-6 w-6" />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block text-[11px] font-bold uppercase tracking-[0.1em] text-lime-400">
                {and.concluido ? "Plano concluído" : `Semana ${and.semana} de ${avaliacao.plano.semanas} · ${and.fase.nome}`}
              </span>
              <span className="mt-0.5 block font-semibold leading-snug text-white [text-wrap:balance]">{avaliacao.plano.titulo}</span>
              <span className="mt-2 block h-1.5 overflow-hidden rounded-full bg-zinc-800">
                <span className="block h-full rounded-full bg-lime-400" style={{ width: `${and.pct}%` }} />
              </span>
            </span>
            <ArrowRight className="h-5 w-5 shrink-0 text-lime-400" />
          </button>
        );
      })()}

      {!perfil && (
        <button onClick={onAvaliar} className="flex w-full items-center gap-4 rounded-3xl border border-lime-400/40 bg-lime-400/10 p-5 text-left">
          <span className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-lime-400 text-zinc-950"><Sparkles className="h-6 w-6" /></span>
          <span className="min-w-0 flex-1">
            <span className="block font-bold text-white">Faça sua avaliação (2 min)</span>
            <span className="text-sm text-zinc-400">Descubra seu nível, suas calorias e quanto tempo leva para chegar no seu objetivo.</span>
          </span>
          <ArrowRight className="h-5 w-5 shrink-0 text-lime-400" />
        </button>
      )}

      {perfil && (
        <section>
          <div className="mb-2 flex items-center justify-between">
            <h2 className="text-lg font-black text-white">Plano de hoje</h2>
            <span className="text-xs text-zinc-500">{diaHoje}</span>
          </div>
          <div className="space-y-2">
            <button onClick={() => (treinoCard ? onVerTreino(treinoCard) : irPara("treinos"))} className="flex w-full items-center gap-3 rounded-3xl border border-zinc-800 bg-zinc-900/60 p-3 text-left transition hover:border-lime-400/50">
              {capa ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={capa} alt="" className="foto-ex h-16 w-20 shrink-0 rounded-2xl object-cover" />
              ) : (
                <span className="grid h-16 w-20 shrink-0 place-items-center rounded-2xl bg-zinc-800"><Dumbbell className="h-6 w-6 text-zinc-500" /></span>
              )}
              <span className="min-w-0 flex-1">
                <span className="block text-[11px] font-bold uppercase tracking-wider text-lime-300">{hoje ? "Treino" : "Hoje é descanso · próximo treino"}</span>
                <span className="line-clamp-1 block font-bold text-white">{treinoCard?.nome ?? "Escolha uma rotina"}</span>
                <span className="text-xs text-zinc-500">{treinoCard ? `${musTreino?.resumo} • ${duracaoRotina(treinoCard)} min` : ""}</span>
              </span>
              {musTreino && <BodyMap compacto lado="frente" primarios={musTreino.primarios} secundarios={musTreino.secundarios} className="w-9 shrink-0" />}
              <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-lime-400 text-zinc-950"><ArrowRight className="h-4 w-4" /></span>
            </button>

            {metas && (
              <button onClick={() => irPara("dieta")} className="flex w-full items-center gap-3 rounded-3xl border border-zinc-800 bg-zinc-900/60 p-3 text-left transition hover:border-lime-400/50">
                {fotoApp("dieta_hero") ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={fotoApp("dieta_hero", 300)} alt="" className="h-16 w-20 shrink-0 rounded-2xl object-cover" />
                ) : (
                  <span className="grid h-16 w-20 shrink-0 place-items-center rounded-2xl bg-lime-400/15"><Salad className="h-7 w-7 text-lime-300" /></span>
                )}
                <span className="min-w-0 flex-1">
                  <span className="block text-[11px] font-bold uppercase tracking-wider text-lime-300">Dieta</span>
                  <span className="block font-bold text-white">{metas.kcal.toLocaleString("pt-BR")} kcal · {metas.proteina} g de proteína</span>
                  <span className="text-xs text-zinc-500">{dia.feitas.length}/{cardapio.length} refeições · {(dia.agua * 0.25).toLocaleString("pt-BR")} L de água</span>
                </span>
                <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-lime-400 text-zinc-950"><ArrowRight className="h-4 w-4" /></span>
              </button>
            )}
          </div>
        </section>
      )}

      {perfil && proj && (
        <section className="grid gap-2 sm:grid-cols-2">
          <button onClick={() => irPara("progresso")} className="rounded-3xl border border-zinc-800 bg-zinc-900/60 p-4 text-left transition hover:border-lime-400/50">
            <p className="text-[11px] font-bold uppercase tracking-wider text-zinc-500">Peso</p>
            <p className="text-2xl font-black tabular-nums text-white">
              {ultimoPeso} kg {proj.semanas ? <span className="text-base text-zinc-500">→ {proj.pesoMeta} kg</span> : null}
            </p>
            <p className="text-xs text-zinc-500">{proj.semanas ? `Previsão: ~${proj.semanas} semanas no plano` : "Foco em recomposição"}</p>
          </button>
          <button onClick={() => irPara("progresso")} className="rounded-3xl border border-zinc-800 bg-zinc-900/60 p-4 text-left transition hover:border-lime-400/50">
            <p className="text-[11px] font-bold uppercase tracking-wider text-zinc-500">Esta semana</p>
            <p className="text-2xl font-black tabular-nums text-white">
              {treinosSemana} <span className="text-base text-zinc-500">de {perfil.dias} treinos</span>
            </p>
            <p className="flex items-center gap-1 text-xs text-zinc-500">
              <Camera className="h-3 w-3" />
              {diasDesdeFoto == null ? "Tire sua foto do “antes”" : diasDesdeFoto >= 14 ? `Última foto há ${diasDesdeFoto} dias: hora de uma nova` : `Última foto há ${diasDesdeFoto} dias`}
            </p>
          </button>
        </section>
      )}

      {backupAntigo && (
        <button onClick={() => irPara("perfil")} className="flex w-full items-center gap-3 rounded-3xl border border-zinc-800 bg-zinc-900/60 p-3 text-left text-sm text-zinc-300 transition hover:border-lime-400/50">
          <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-zinc-800 text-lime-400"><Sparkles className="h-4 w-4" /></span>
          <span className="flex-1">Seus dados ficam só neste aparelho. <b className="text-white">Faça um backup</b> no Perfil.</span>
          <ArrowRight className="h-4 w-4 text-lime-400" />
        </button>
      )}

      {perfil && progresso && onReplanejar && (
        <section className="rounded-3xl border border-lime-400/30 bg-lime-400/10 p-4">
          <div className="flex items-start gap-3">
            <span className="grid h-10 w-10 shrink-0 place-items-center rounded-2xl bg-lime-400 text-zinc-950"><Sparkles className="h-5 w-5" /></span>
            <div className="min-w-0 flex-1">
              <p className="text-[11px] font-bold uppercase tracking-wider text-lime-300">Leitura do Personal</p>
              <p className="text-sm text-zinc-200">{progresso.leitura}</p>
              <button onClick={onReplanejar} className="mt-3 inline-flex items-center gap-2 rounded-full bg-lime-400 px-4 py-2 text-xs font-bold text-zinc-950 transition hover:bg-lime-300">
                Replanejar com a IA <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        </section>
      )}

      <section className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-zinc-900 to-lime-500/40 p-5">
        {fotoApp("banner_passos") && (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={fotoApp("banner_passos", 700)} alt="" className="foto-pessoa absolute inset-y-0 right-0 h-full w-1/2 object-cover opacity-70" style={{ maskImage: "linear-gradient(to left, black 30%, transparent)", WebkitMaskImage: "linear-gradient(to left, black 30%, transparent)" }} />
        )}
        <p className="relative text-lg font-black text-white">Pequenos passos.<br />Grandes mudanças.</p>
        <p className="relative mt-1 text-sm text-zinc-300">Constância vence intensidade. Faça o de hoje.</p>
        <Flame className="absolute -bottom-3 right-3 h-24 w-24 text-lime-300/40" />
      </section>
    </div>
  );
}
