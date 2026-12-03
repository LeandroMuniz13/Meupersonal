"use client";

import { encontrarVariacoes, gerarDicas, gerarErros } from "@/lib/biomecanica";
import { forceLabels, modalidadeLabels, muscleLabels } from "@/lib/i18n";
import { alertasLesao } from "@/lib/perfil";
import { googleTradutorUrl, traducaoEmCache, traduzir } from "@/lib/traducao";
import type { Exercicio, Rotina } from "@/lib/types";
import { AlertTriangle, Check, Heart, Languages, Loader2, Plus, ShieldCheck } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { BodyMap } from "./BodyMap";
import { Player } from "./Player";
import { Badge, Button, Modal, modalidadeCor } from "./ui";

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
    <Modal open={Boolean(ex)} onClose={props.onClose} title={ex?.nome} wide>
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

  return (
    <div className="space-y-4 p-4">
      <div className="flex flex-wrap items-center gap-1.5">
        <Badge className={modalidadeCor[ex.modalidade]}>{modalidadeLabels[ex.modalidade]}</Badge>
        <Badge>{ex.nivel}</Badge>
        <Badge>{ex.equipamento}</Badge>
        <Badge>{ex.categoria}</Badge>
        {ex.mecanica !== "—" && <Badge>{ex.mecanica}</Badge>}
        {ex.forca && <Badge>{forceLabels[ex.forca] ?? ex.forca}</Badge>}
      </div>
      {ex.traduzido && <p className="-mt-2 text-xs text-zinc-500">Nome original: {ex.nomeOriginal}</p>}

      {alertas.map((a) => (
        <div key={a} className="flex gap-2 rounded-2xl border border-amber-600/50 bg-amber-500/10 p-3 text-sm text-amber-100">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" />
          {a}
        </div>
      ))}

      <div className="flex flex-wrap gap-2">
        <Button variant={favorito ? "danger" : "secondary"} size="sm" onClick={onToggleFav}>
          <Heart className={`h-4 w-4 ${favorito ? "fill-red-400" : ""}`} /> {favorito ? "Favorito" : "Favoritar"}
        </Button>
        {sessaoAtiva && (
          <Button size="sm" onClick={() => { onAddToSessao(ex.id); flash("Adicionado ao treino em andamento"); }}>
            <Plus className="h-4 w-4" /> Adicionar ao treino atual
          </Button>
        )}
        <select
          value=""
          onChange={(e) => {
            if (!e.target.value) return;
            onAddToRotina(e.target.value, ex.id);
            flash(e.target.value === "nova" ? "Nova rotina criada" : "Adicionado à rotina");
          }}
          className="h-8 rounded-xl border border-zinc-800 bg-zinc-900 px-2 text-xs font-semibold text-zinc-200"
        >
          <option value="">+ Adicionar a uma rotina…</option>
          {minhasRotinas.map((r) => (
            <option key={r.id} value={r.id}>{r.nome}</option>
          ))}
          <option value="nova">➕ Nova rotina com este exercício</option>
        </select>
        {aviso && <span className="self-center text-xs font-semibold text-emerald-400">✓ {aviso}</span>}
      </div>

      <div className="grid grid-cols-3 rounded-full border border-zinc-800 bg-zinc-900/60 p-1">
        {([["como", "Como fazer"], ["musculos", "Músculos"], ["dicas", "Dicas"]] as const).map(([id, rot]) => (
          <button key={id} onClick={() => setAba(id)} className={`rounded-full py-2 text-sm font-bold transition ${aba === id ? "bg-lime-400 text-zinc-950" : "text-zinc-400 hover:text-white"}`}>
            {rot}
          </button>
        ))}
      </div>

      {aba === "como" && <Player ex={ex} />}

      {aba === "musculos" && (
      <div className="grid gap-4">
        <div className="rounded-3xl border border-zinc-800 bg-zinc-900/60 p-4">
          <h3 className="mb-3 text-sm font-bold text-zinc-200">Músculos trabalhados</h3>
          <BodyMap primarios={ex.primarios} secundarios={ex.secundarios} className="mx-auto max-w-xs" />
          <div className="mt-3 space-y-2 text-xs">
            <p>
              <span className="font-bold text-lime-300">Principais: </span>
              <span className="text-zinc-300">{ex.primarios.map((m) => muscleLabels[m]).join(", ") || "—"}</span>
            </p>
            <p>
              <span className="font-bold text-amber-300">Auxiliares: </span>
              <span className="text-zinc-300">{ex.secundarios.map((m) => muscleLabels[m]).join(", ") || "—"}</span>
            </p>
          </div>
        </div>
      </div>
      )}

      {aba === "como" && (
      <section className="rounded-3xl border border-zinc-800 bg-zinc-900/60 p-4">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-sm font-bold text-zinc-200">Passo a passo</h3>
          {ex.instrucoesPt && (
            <button onClick={() => setVerOriginal((v) => !v)} className="text-xs font-semibold text-zinc-500 underline-offset-2 hover:text-zinc-300 hover:underline">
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
        <ol className="space-y-2">
          {instrucoes.map((passo, i) => {
            const ok = feitos.includes(i);
            return (
              <li
                key={i}
                onClick={() => setFeitos((f) => (ok ? f.filter((x) => x !== i) : [...f, i]))}
                className={`flex cursor-pointer gap-3 rounded-2xl border p-3 transition ${ok ? "border-lime-400/40 bg-lime-400/10" : "border-zinc-800 bg-zinc-950/60"}`}
              >
                <span className={`grid h-6 w-6 shrink-0 place-items-center rounded-full text-xs font-bold ${ok ? "bg-lime-400 text-zinc-950" : "bg-zinc-800 text-zinc-400"}`}>
                  {ok ? <Check className="h-3.5 w-3.5" /> : i + 1}
                </span>
                <span className={`text-sm leading-6 ${ok ? "text-lime-100" : "text-zinc-300"}`}>{passo}</span>
              </li>
            );
          })}
        </ol>
      </section>
      )}

      {aba === "dicas" && (
      <div className="grid gap-4 md:grid-cols-2">
        <section className="rounded-3xl border border-emerald-900/60 bg-emerald-950/20 p-4">
          <h3 className="mb-3 flex items-center gap-2 text-sm font-bold text-emerald-300"><ShieldCheck className="h-4 w-4" /> Dicas de ouro</h3>
          <ul className="space-y-2 text-sm text-emerald-100/90">
            {dicas.map((d) => <li key={d} className="flex gap-2"><Check className="mt-1 h-3.5 w-3.5 shrink-0 text-emerald-400" />{d}</li>)}
          </ul>
        </section>
        <section className="rounded-3xl border border-red-900/60 bg-red-950/20 p-4">
          <h3 className="mb-3 flex items-center gap-2 text-sm font-bold text-red-300"><AlertTriangle className="h-4 w-4" /> Erros comuns</h3>
          <ul className="space-y-2 text-sm text-red-100/90">
            {erros.map((d) => <li key={d} className="flex gap-2"><AlertTriangle className="mt-1 h-3.5 w-3.5 shrink-0 text-red-400" />{d}</li>)}
          </ul>
        </section>
      </div>
      )}

      {aba === "musculos" && (
      <section className="rounded-3xl border border-zinc-800 bg-zinc-900/60 p-4">
        <h3 className="mb-3 text-sm font-bold text-zinc-200">Regressões, similares e progressões</h3>
        <div className="grid gap-3 md:grid-cols-3">
          {([
            ["Mais fácil", variacoes.regressoes],
            ["Mesmo nível", variacoes.similares],
            ["Mais difícil", variacoes.progressoes]
          ] as const).map(([titulo, lista]) => (
            <div key={titulo}>
              <p className="mb-2 text-xs font-bold uppercase tracking-wider text-zinc-500">{titulo}</p>
              <div className="space-y-1.5">
                {lista.length ? lista.map((v) => (
                  <button key={v.id} onClick={() => onOpen(v.id)} className="flex w-full items-center gap-2 rounded-2xl bg-zinc-950/70 p-2 text-left hover:bg-zinc-800">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={v.imagens[0]} alt="" loading="lazy" className="h-10 w-12 shrink-0 rounded-lg bg-white object-contain" />
                    <span className="min-w-0">
                      <span className="line-clamp-1 text-xs font-semibold text-zinc-200">{v.nome}</span>
                      <span className="text-[11px] text-zinc-500">{v.nivel} · {v.equipamento}</span>
                    </span>
                  </button>
                )) : <p className="text-xs text-zinc-600">Nada encontrado.</p>}
              </div>
            </div>
          ))}
        </div>
      </section>
      )}
    </div>
  );
}
