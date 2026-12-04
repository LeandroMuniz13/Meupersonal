"use client";

import { encontrarVariacoes, gerarDicas, gerarErros } from "@/lib/biomecanica";
import { forceLabels, modalidadeLabels, muscleLabels } from "@/lib/i18n";
import { alertasLesao } from "@/lib/perfil";
import { googleTradutorUrl, traducaoEmCache, traduzir } from "@/lib/traducao";
import type { Exercicio, Rotina } from "@/lib/types";
import { cn } from "@/lib/utils";
import { AlertTriangle, BarChart3, Check, ChevronDown, ChevronRight, Dumbbell, Heart, Languages, Loader2, Plus, ShieldCheck, X } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { BodyMap } from "./BodyMap";
import { Player } from "./Player";
import { MetaChip, RoundAction, SegmentTabs } from "./premium";
import { Button, Modal } from "./ui";

interface Props {
  ex: Exercicio | null;
  todos: Exercicio[];
  onClose: () => void;
  onOpen: (id: string) => void;
  favorito: boolean;
  onToggleFav: () => void;
  rotinas: Rotina[];
  onAddToRotina: (rotinaId: string, exId: string) => void;
  sessaoAtiva: boolean;
  onAddToSessao: (exId: string) => void;
  lesoes: string[];
}

export function ExerciseDetail(props: Props) {
  const { ex } = props;
  return (
    <Modal open={Boolean(ex)} onClose={props.onClose} title={ex ? <span className="text-sm font-medium text-zinc-400">{modalidadeLabels[ex.modalidade]} · Detalhe do exercício</span> : undefined} wide>
      {ex && <Conteudo {...props} ex={ex} />}
    </Modal>
  );
}

function Conteudo({ ex, todos, onOpen, favorito, onToggleFav, rotinas, onAddToRotina, sessaoAtiva, onAddToSessao, lesoes }: Props & { ex: Exercicio }) {
  const alertas = useMemo(() => alertasLesao(ex, lesoes), [ex, lesoes]);
  const [feitos, setFeitos] = useState<number[]>([]);
  const [traducao, setTraducao] = useState<string[] | null>(null);
  const [traduzindo, setTraduzindo] = useState(false);
  const [semTradutor, setSemTradutor] = useState(false);
  const [aviso, setAviso] = useState("");
  const [verOriginal, setVerOriginal] = useState(false);
  const [aba, setAba] = useState<"como" | "musculos" | "dicas">("como");

  const dicas = useMemo(() => gerarDicas(ex), [ex]);
  const erros = useMemo(() => gerarErros(ex), [ex]);
  const variacoes = useMemo(() => encontrarVariacoes(ex, todos), [ex, todos]);

  useEffect(() => {
    setFeitos([]);
    setSemTradutor(false);
    setAviso("");
    setVerOriginal(false);
    setAba("como");
    setTraducao(ex.instrucoesPt ? null : traducaoEmCache(ex.id));
  }, [ex.id, ex.instrucoesPt]);

  async function traduzirInstrucoes() {
    setTraduzindo(true);
    const out = await traduzir(ex.instrucoes, ex.id);
    setTraduzindo(false);
    if (out) setTraducao(out);
    else setSemTradutor(true);
  }

  function flash(msg: string) {
    setAviso(msg);
    window.setTimeout(() => setAviso(""), 2200);
  }

  const instrucoes = verOriginal ? ex.instrucoesOriginais : traducao ?? ex.instrucoes;
  const minhasRotinas = rotinas.filter((r) => !r.modelo);

  const metaChip = "inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border border-zinc-800 bg-zinc-900 px-3 py-1.5 text-xs font-medium text-zinc-300";

  return (
    <div className="space-y-4 p-4 pb-10">
      <Player
        ex={ex}
        topo={
          <RoundAction aria-label={favorito ? "Remover dos favoritos" : "Favoritar"} onClick={onToggleFav} className="bg-zinc-950/60 hover:bg-zinc-950/80">
            <Heart className={cn("h-5 w-5", favorito && "fill-red-500 text-red-500")} />
          </RoundAction>
        }
        rodape={
          <div className="space-y-2">
            <span className="inline-flex rounded-full bg-lime-400/15 px-2.5 py-1 text-[11px] font-semibold text-lime-300">{modalidadeLabels[ex.modalidade]}</span>
            <h2 className="font-display text-2xl font-bold leading-tight text-white sm:text-3xl">{ex.nome}</h2>
            <p className="line-clamp-1 text-sm text-zinc-300">{ex.primarios.map((m) => muscleLabels[m]).join(" + ") || ex.categoria}</p>
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
              <MetaChip icon={<BarChart3 />}>{ex.nivel}</MetaChip>
              <MetaChip icon={<Dumbbell />}>{ex.equipamento}</MetaChip>
            </div>
          </div>
        }
      />
      {ex.traduzido && <p className="-mt-1 px-1 text-xs text-zinc-400">Nome original: {ex.nomeOriginal}</p>}

      {alertas.map((a) => (
        <div key={a} className="flex gap-2 rounded-[22px] border border-amber-600/50 bg-amber-500/10 p-3 text-sm text-amber-100">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" />
          {a}
        </div>
      ))}

      <div className="flex flex-wrap items-center gap-2">
        {sessaoAtiva && (
          <button
            onClick={() => { onAddToSessao(ex.id); flash("Adicionado ao treino em andamento"); }}
            className="inline-flex h-11 items-center gap-2 rounded-full bg-lime-400 px-5 text-sm font-semibold text-zinc-950 shadow-[0_0_24px_-8px] shadow-lime-400/60 transition hover:bg-lime-300 active:scale-[0.98]"
          >
            <Plus className="h-4 w-4" /> Adicionar ao treino atual
          </button>
        )}
        <label className="relative inline-flex">
          <span className="sr-only">Adicionar a uma rotina</span>
          <select
            value=""
            onChange={(e) => {
              if (!e.target.value) return;
              onAddToRotina(e.target.value, ex.id);
              flash(e.target.value === "nova" ? "Nova rotina criada" : "Adicionado à rotina");
            }}
            className="h-11 max-w-full appearance-none rounded-full border border-zinc-800 bg-zinc-900 pl-4 pr-10 text-sm font-semibold text-zinc-200 outline-none hover:border-zinc-600 focus:ring-4 focus:ring-lime-400/30"
          >
            <option value="">+ Adicionar a uma rotina…</option>
            {minhasRotinas.map((r) => (
              <option key={r.id} value={r.id}>{r.nome}</option>
            ))}
            <option value="nova">➕ Nova rotina com este exercício</option>
          </select>
          <ChevronDown className="pointer-events-none absolute right-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400" />
        </label>
        {aviso && <span className="text-xs font-semibold text-lime-300">✓ {aviso}</span>}
      </div>

      <SegmentTabs
        opcoes={[{ id: "como", label: "Como fazer" }, { id: "musculos", label: "Músculos" }, { id: "dicas", label: "Dicas" }]}
        valor={aba}
        onChange={setAba}
      />

      {aba === "como" && (
      <section className="rounded-[22px] border border-zinc-800/80 bg-zinc-900/70 p-4">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <h3 className="font-display text-base font-bold text-white">Passo a passo</h3>
          {ex.instrucoesPt && (
            <button onClick={() => setVerOriginal((v) => !v)} className="text-xs font-semibold text-zinc-400 underline-offset-2 hover:text-zinc-300 hover:underline">
              {verOriginal ? "Ver em português" : "Ver original (inglês)"}
            </button>
          )}
          {!ex.instrucoesPt && !traducao && ex.instrucoes.length > 0 && (
            semTradutor ? (
              <a href={googleTradutorUrl(ex.instrucoes.join("\n\n"))} target="_blank" rel="noreferrer">
                <Button size="sm" variant="secondary"><Languages className="h-4 w-4" /> Abrir no Google Tradutor</Button>
              </a>
            ) : (
              <Button size="sm" variant="secondary" onClick={traduzirInstrucoes} disabled={traduzindo}>
                {traduzindo ? <Loader2 className="h-4 w-4 animate-spin" /> : <Languages className="h-4 w-4" />}
                Traduzir para português
              </Button>
            )
          )}
        </div>
        <p className="mb-3 text-xs text-zinc-400">Toque em cada passo para marcar como entendido.</p>
        <ol className="space-y-1">
          {instrucoes.map((passo, i) => {
            const ok = feitos.includes(i);
            return (
              <li
                key={i}
                onClick={() => setFeitos((f) => (ok ? f.filter((x) => x !== i) : [...f, i]))}
                className={cn("flex cursor-pointer gap-3 rounded-2xl p-2.5 transition", ok ? "bg-lime-400/10" : "hover:bg-white/[0.03]")}
              >
                <span className={cn("grid h-7 w-7 shrink-0 place-items-center rounded-full text-xs font-bold", ok ? "bg-lime-400 text-zinc-950" : "bg-lime-400 text-zinc-950 shadow-[0_0_16px_-6px] shadow-lime-400/70")}>
                  {ok ? <Check className="h-4 w-4" /> : i + 1}
                </span>
                <span className={cn("pt-0.5 text-sm leading-6", ok ? "text-zinc-400 line-through decoration-zinc-600" : "text-zinc-200")}>{passo}</span>
              </li>
            );
          })}
        </ol>
      </section>
      )}

      {aba === "musculos" && (
      <div className="grid gap-4 md:grid-cols-2">
        <section className="rounded-[22px] border border-zinc-800/80 bg-zinc-900/70 p-4">
          <h3 className="mb-3 font-display text-base font-bold text-white">Músculos trabalhados</h3>
          <BodyMap primarios={ex.primarios} secundarios={ex.secundarios} className="mx-auto max-w-xs" />
          <div className="mt-4 space-y-2.5 text-sm">
            <p className="flex gap-2">
              <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-lime-400" />
              <span><span className="font-semibold text-white">Principais: </span><span className="text-zinc-300">{ex.primarios.map((m) => muscleLabels[m]).join(", ") || "—"}</span></span>
            </p>
            <p className="flex gap-2">
              <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-amber-400" />
              <span><span className="font-semibold text-white">Auxiliares: </span><span className="text-zinc-300">{ex.secundarios.map((m) => muscleLabels[m]).join(", ") || "—"}</span></span>
            </p>
          </div>
        </section>
        <section className="rounded-[22px] border border-zinc-800/80 bg-zinc-900/70 p-4">
          <h3 className="mb-3 font-display text-base font-bold text-white">Ficha técnica</h3>
          <div className="flex flex-wrap gap-2">
            <span className={metaChip}>{modalidadeLabels[ex.modalidade]}</span>
            <span className={metaChip}><BarChart3 className="h-3.5 w-3.5 text-zinc-400" />{ex.nivel}</span>
            <span className={metaChip}><Dumbbell className="h-3.5 w-3.5 text-zinc-400" />{ex.equipamento}</span>
            <span className={metaChip}>{ex.categoria}</span>
            {ex.mecanica !== "—" && <span className={metaChip}>{ex.mecanica}</span>}
            {ex.forca && <span className={metaChip}>{forceLabels[ex.forca] ?? ex.forca}</span>}
          </div>
        </section>
      </div>
      )}

      {aba === "dicas" && (
      <div className="grid gap-4 md:grid-cols-2">
        <section className="rounded-[22px] border border-zinc-800/80 bg-zinc-900/70 p-4">
          <h3 className="mb-3 flex items-center gap-2 font-display text-base font-bold text-white">
            <span className="grid h-8 w-8 place-items-center rounded-full bg-lime-400/15 text-lime-300"><ShieldCheck className="h-4 w-4" /></span>
            Dicas de ouro
          </h3>
          <ul className="space-y-2.5 text-sm text-zinc-200">
            {dicas.map((d) => <li key={d} className="flex gap-2.5"><span className="mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full bg-lime-400 text-zinc-950"><Check className="h-3 w-3" /></span>{d}</li>)}
          </ul>
        </section>
        <section className="rounded-[22px] border border-zinc-800/80 bg-zinc-900/70 p-4">
          <h3 className="mb-3 flex items-center gap-2 font-display text-base font-bold text-white">
            <span className="grid h-8 w-8 place-items-center rounded-full bg-red-500/15 text-red-300"><AlertTriangle className="h-4 w-4" /></span>
            Erros comuns
          </h3>
          <ul className="space-y-2.5 text-sm text-zinc-200">
            {erros.map((d) => <li key={d} className="flex gap-2.5"><span className="mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full bg-red-500/20 text-red-300"><X className="h-3 w-3" /></span>{d}</li>)}
          </ul>
        </section>
      </div>
      )}

      {aba === "musculos" && (
      <section className="space-y-3">
        <h3 className="px-1 font-display text-base font-bold text-white">Regressões, similares e progressões</h3>
        <div className="grid gap-4 md:grid-cols-3">
          {([
            ["Mais fácil", variacoes.regressoes],
            ["Mesmo nível", variacoes.similares],
            ["Mais difícil", variacoes.progressoes]
          ] as const).map(([titulo, lista]) => (
            <div key={titulo}>
              <p className="mb-2 px-1 text-xs font-semibold uppercase tracking-wider text-zinc-400">{titulo}</p>
              <div className="space-y-2">
                {lista.length ? lista.map((v) => (
                  <button key={v.id} onClick={() => onOpen(v.id)} className="group flex w-full items-stretch overflow-hidden rounded-[18px] border border-zinc-800/80 bg-zinc-900/70 text-left transition hover:border-zinc-700">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={v.imagens[0]} alt="" loading="lazy" className={cn("h-16 w-[30%] max-w-[96px] shrink-0 object-contain p-1", v.ilustrado ? "bg-[#d7f1fa]" : "bg-white")} />
                    <span className="flex min-w-0 flex-1 items-center gap-2 p-3">
                      <span className="min-w-0 flex-1">
                        <span className="line-clamp-1 text-sm font-semibold text-white">{v.nome}</span>
                        <span className="text-[11px] text-zinc-400">{v.nivel} · {v.equipamento}</span>
                      </span>
                      <ChevronRight className="h-4 w-4 shrink-0 text-zinc-400 group-hover:text-white" />
                    </span>
                  </button>
                )) : <p className="px-1 text-xs text-zinc-500">Nada encontrado.</p>}
              </div>
            </div>
          ))}
        </div>
      </section>
      )}
    </div>
  );
}
