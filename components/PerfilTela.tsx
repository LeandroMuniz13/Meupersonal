"use client";

import { apagarCopiaAntiga, apagarDadosLocais, dataCopiaAntiga, recuperarCopiaAntiga } from "@/lib/reset";
import { NOME_LIGA } from "@/lib/xp-tipos";
import type { Metas } from "@/lib/nutricao";
import type { AjusteMetas, Restricoes } from "@/lib/progresso";
import { buscarExercicio } from "@/lib/exercises";
import type { AvaliacaoSalva, Exercicio, Perfil } from "@/lib/types";
import { cn, nomeLegivel } from "@/lib/utils";
import { Download, Plus, RotateCcw, Sparkles, Target, Trash2, UserRound, X } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { Button, Card } from "./ui";

interface Props {
  perfil: Perfil | null;
  metas: Metas | null;
  ajuste: AjusteMetas | null;
  setAjuste: (a: AjusteMetas | null) => void;
  avaliacao: AvaliacaoSalva | null;
  restricoes: Restricoes;
  setRestricoes: (r: Restricoes) => void;
  exercicios: Exercicio[];
  tema: "verde" | "vermelho";
  setTema: (t: "verde" | "vermelho") => void;
  tomPersonal?: "direto" | "leve";
  setTomPersonal?: (t: "direto" | "leve") => void;
  onBackup?: () => void;
  onAvaliar: () => void;
  onVerPlano: (a: AvaliacaoSalva) => void;
  /** ajusta a avaliação atual (refaz o plano) sem refazer a avaliação */
  onAjustarPerfil?: (patch: Partial<Perfil>) => void;
}

const rotuloObjetivo: Record<string, string> = {
  emagrecer: "Emagrecer",
  hipertrofia: "Ganhar massa",
  forca: "Ficar mais forte",
  skills: "Dominar skills",
  saude: "Saúde e condicionamento"
};

// ---- Backup: o que sai e o que pode entrar ----
const FORA_DO_BACKUP = new Set(["fitbio:ia", "fitbio:ia-chat", "fitbio:liga", "fitbio:liga-cache", "fitbio:desafios-eu", "fitbio:desafios-cache"]);
type Forma = "lista" | "objeto" | "objeto?" | "bool" | "texto" | "texto?";
const FORMAS: Record<string, Forma> = {
  "fitbio:rotinas": "lista", "fitbio:desafios-prontos": "lista", "fitbio:historico": "lista", "fitbio:favoritos": "lista", "fitbio:pesos": "lista",
  "fitbio:fotos": "lista", "fitbio:dieta-hist": "lista", "fitbio:avaliacoes": "lista", "fitbio:checkins": "lista",
  "fitbio:skills": "objeto", "fitbio:dieta-dia": "objeto", "fitbio:restricoes": "objeto",
  "fitbio:perfil": "objeto?", "fitbio:sessao": "objeto?", "fitbio:dieta-pref": "objeto?", "fitbio:ajuste": "objeto?", "fitbio:avaliacao-rascunho": "objeto?", "fitbio:agenda": "objeto?",
  "fitbio:avaliacao-pulada": "bool", "fitbio:avaliacoes-migrado": "bool",
  "fitbio:backup": "texto", "fitbio:tema": "texto", "fitbio:tom-personal": "texto", "fitbio:ultimo-puxao": "texto?"
};
const ENUMS: Record<string, string[]> = { "fitbio:tema": ["verde", "vermelho"], "fitbio:tom-personal": ["direto", "leve"] };

/** Só aceita chaves conhecidas, com o tipo certo; ignora o resto. Devolve null se nada servir. */
export function validarBackup(d: unknown): Record<string, string> | null {
  if (!d || typeof d !== "object" || Array.isArray(d)) return null;
  const saida: Record<string, string> = {};
  for (const [k, bruto] of Object.entries(d as Record<string, unknown>)) {
    const forma = FORMAS[k];
    if (!forma || typeof bruto !== "string" || bruto.length > 20_000_000) continue;
    let v: unknown;
    try {
      v = JSON.parse(bruto);
    } catch {
      continue;
    }
    // fotos só em data URL de imagem: uma URL externa viraria pixel de rastreio
    if (k === "fitbio:fotos" && Array.isArray(v)) {
      const boas = v.filter((x) => x && typeof x === "object" && typeof (x as { img?: unknown }).img === "string" && /^data:image\/(jpeg|png|webp);base64,/.test((x as { img: string }).img));
      if (boas.length !== v.length) {
        saida[k] = JSON.stringify(boas);
        continue;
      }
    }
    const ok =
      forma === "lista" ? Array.isArray(v) && v.every((x) => x !== null && typeof x !== "undefined") :
      forma === "objeto" ? !!v && typeof v === "object" && !Array.isArray(v) :
      forma === "objeto?" ? v === null || (typeof v === "object" && !Array.isArray(v)) :
      forma === "bool" ? typeof v === "boolean" :
      forma === "texto" ? typeof v === "string" && v.length <= 200 && (!ENUMS[k] || ENUMS[k].includes(v)) :
      v === null || (typeof v === "string" && v.length <= 200);
    if (ok) saida[k] = bruto;
  }
  // precisa ser um backup do app (tem a marca de data) e ter algum dado além dela
  return saida["fitbio:backup"] && Object.keys(saida).length > 1 ? saida : null;
}

export function PerfilTela({ perfil, metas, ajuste, setAjuste, avaliacao, restricoes, setRestricoes, exercicios, tema, setTema, tomPersonal = "direto", setTomPersonal, onBackup, onAvaliar, onVerPlano, onAjustarPerfil }: Props) {
  const [copiaAntiga, setCopiaAntiga] = useState<string | null>(null);
  useEffect(() => setCopiaAntiga(dataCopiaAntiga()), []);
  const [novoAlimento, setNovoAlimento] = useState("");
  const [pesoEsp, setPesoEsp] = useState("");
  const [msgPeso, setMsgPeso] = useState("");
  useEffect(() => setPesoEsp(perfil?.pesoMeta ? String(perfil.pesoMeta).replace(".", ",") : ""), [perfil?.pesoMeta]);
  function salvarPesoEsperado(remover = false) {
    if (!onAjustarPerfil) return;
    if (remover) {
      onAjustarPerfil({ pesoMeta: null });
      setMsgPeso("Peso esperado removido: a meta volta a sair da meta de gordura.");
      return;
    }
    const v = Number(pesoEsp.replace(",", "."));
    if (!(v >= 35 && v <= 250)) return setMsgPeso("Informe um peso entre 35 e 250 kg.");
    onAjustarPerfil({ pesoMeta: Math.round(v * 10) / 10 });
    setMsgPeso("Plano atualizado com o novo peso esperado.");
  }
  const [busca, setBusca] = useState("");
  const mapa = useMemo(() => new Map(exercicios.map((e) => [e.id, e])), [exercicios]);
  const achados = useMemo(
    () => (busca.trim().length >= 2 ? exercicios.filter((e) => !restricoes.exercicios.includes(e.id) && buscarExercicio(e, busca)).slice(0, 6) : []),
    [busca, exercicios, restricoes.exercicios]
  );

  function addAlimento() {
    const t = novoAlimento.trim();
    if (!t || restricoes.alimentos.some((a) => a.toLowerCase() === t.toLowerCase())) return setNovoAlimento("");
    setRestricoes({ ...restricoes, alimentos: [...restricoes.alimentos, t] });
    setNovoAlimento("");
  }

  function exportar() {
    onBackup?.();
    const dados: Record<string, string> = { "fitbio:backup": JSON.stringify(new Date().toISOString()) };
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      // o id da liga funciona como senha e a conversa com a IA não vai para o backup
      if (k?.startsWith("fitbio:") && !FORA_DO_BACKUP.has(k)) dados[k] = localStorage.getItem(k) ?? "";
    }
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([JSON.stringify(dados)], { type: "application/json" }));
    a.download = `meu-personal-backup-${new Date().toLocaleDateString("sv-SE")}.json`;
    a.click();
    URL.revokeObjectURL(a.href);
  }

  function importar(f: File | undefined) {
    if (!f) return;
    if (f.size > 30_000_000) return alert("Arquivo grande demais para ser um backup do Meu Personal.");
    f.text().then((t) => {
      let d: Record<string, unknown>;
      try {
        d = JSON.parse(t);
      } catch {
        return alert("Arquivo de backup inválido.");
      }
      const validos = validarBackup(d);
      if (!validos) return alert("Este arquivo não parece um backup do Meu Personal.");
      const n = Object.keys(validos).length - 1;
      const ignorados = Object.keys(d).filter((k) => k.startsWith("fitbio:") && !validos[k] && !FORA_DO_BACKUP.has(k)).length;
      if (!confirm(`Importar este backup (${n} tipos de dados${ignorados ? `; ${ignorados} item(ns) inválido(s) serão ignorados` : ""}) substitui os dados atuais deste aparelho. Continuar?`)) return;
      // substitui de verdade: limpa o que é do app (menos configuração da IA e identidade na liga) e grava o backup
      Object.keys(localStorage)
        .filter((k) => k.startsWith("fitbio:") && !FORA_DO_BACKUP.has(k))
        .forEach((k) => localStorage.removeItem(k));
      for (const [k, v] of Object.entries(validos)) localStorage.setItem(k, v);
      location.reload();
    });
  }

  function apagarTudo() {
    if (!confirm("Apagar TODOS os dados deste aparelho (perfil, treinos, dieta, fotos, chat e cópia de antes do reset)? Você continua na liga e nos desafios. Não dá para desfazer.")) return;
    apagarDadosLocais();
    location.reload();
  }

  const campo = "h-10 min-w-0 flex-1 rounded-2xl border border-zinc-800 bg-zinc-950 px-3 text-sm text-zinc-200 outline-none focus:ring-4 focus:ring-lime-400/30";

  return (
    <div className="mx-auto max-w-2xl space-y-5">
      <Card className="flex items-center gap-4 p-5">
        <span className="grid h-16 w-16 shrink-0 place-items-center rounded-full bg-lime-400 text-zinc-950">
          <UserRound className="h-8 w-8" />
        </span>
        <div className="min-w-0 flex-1">
          <p className="text-[11px] font-bold uppercase tracking-[0.12em] text-lime-400">{perfil ? `Nível ${perfil.nivel}` : "Sem avaliação"}</p>
          <h2 className="text-xl font-black text-white">{perfil ? rotuloObjetivo[perfil.objetivo] ?? perfil.objetivo : "Seu perfil"}</h2>
          <p className="text-sm text-zinc-400">
            {perfil ? `${perfil.idade} anos · ${perfil.peso.toLocaleString("pt-BR")} kg · ${perfil.altura} cm · ${perfil.dias} treinos/semana` : "Faça a avaliação para personalizar treino e dieta."}
          </p>
        </div>
      </Card>

      <div className="grid gap-2 sm:grid-cols-2">
        <Button onClick={onAvaliar} size="lg" className="w-full">
          <Sparkles className="h-4 w-4" /> {perfil ? "Refazer avaliação" : "Fazer avaliação"}
        </Button>
        {avaliacao && (
          <Button onClick={() => onVerPlano(avaliacao)} variant="secondary" size="lg" className="w-full">
            <Target className="h-4 w-4" /> Ver meu plano
          </Button>
        )}
      </div>

      <Card className="space-y-3 p-5">
        <h3 className="font-black text-white">Cor do app</h3>
        <div className="grid grid-cols-2 gap-2">
          {(["verde", "vermelho"] as const).map((t) => (
            <button
              key={t}
              onClick={() => setTema(t)}
              className={cn("flex items-center gap-3 rounded-2xl border p-3 text-left transition", tema === t ? "border-lime-400 bg-lime-400/10" : "border-zinc-800 hover:border-zinc-600")}
            >
              <span className="h-8 w-8 rounded-full" style={{ background: t === "verde" ? "#c6f432" : "#ef4444" }} />
              <span className="text-sm font-bold capitalize text-zinc-100">{t}</span>
            </button>
          ))}
        </div>
      </Card>

      {setTomPersonal && (
        <Card className="space-y-3 p-5">
          <div>
            <h3 className="font-black text-white">Jeito do Personal</h3>
            <p className="mt-1 text-sm text-zinc-400">Como ele te cobra quando a dieta ou o treino saem do plano.</p>
          </div>
          <div className="grid grid-cols-2 gap-2">
            {([
              ["direto", "Sem filtro", "Fala a verdade na cara"],
              ["leve", "Gentil", "Alerta firme, sem ironia"],
            ] as const).map(([t, nome, desc]) => (
              <button
                key={t}
                onClick={() => setTomPersonal(t)}
                aria-pressed={tomPersonal === t}
                className={cn("min-w-0 rounded-2xl border p-3 text-left transition", tomPersonal === t ? "border-lime-400 bg-lime-400/10" : "border-zinc-800 hover:border-zinc-600")}
              >
                <span className="block text-sm font-bold text-zinc-100">{nome}</span>
                <span className="mt-0.5 block text-xs text-zinc-400">{desc}</span>
              </button>
            ))}
          </div>
        </Card>
      )}

      {perfil && onAjustarPerfil && (
        <Card className="space-y-3 p-5">
          <h3 className="font-black text-white">Peso esperado</h3>
          <p className="text-xs text-zinc-400">
            O peso que você quer atingir. Muda calorias e o plano na hora, sem refazer a avaliação. Hoje: {perfil.peso.toLocaleString("pt-BR")} kg.
          </p>
          <div className="flex gap-2">
            <input
              aria-label="Peso esperado em kg"
              inputMode="decimal"
              value={pesoEsp}
              onChange={(e) => setPesoEsp(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && salvarPesoEsperado()}
              placeholder={`ex.: ${perfil.peso.toLocaleString("pt-BR")}`}
              className={campo}
            />
            <Button onClick={() => salvarPesoEsperado()}>Salvar</Button>
            {perfil.pesoMeta ? (
              <Button variant="secondary" onClick={() => salvarPesoEsperado(true)}>
                Remover
              </Button>
            ) : null}
          </div>
          {msgPeso && <p className="text-xs text-lime-300" role="status">{msgPeso}</p>}
          <p className="text-xs text-zinc-500">Também dá para pedir ao Personal: “quero chegar a 80 kg” ou “não quero perder peso”.</p>
        </Card>
      )}

      {metas && (
        <Card className="space-y-3 p-5">
          <h3 className="font-black text-white">Metas de hoje</h3>
          <div className="grid grid-cols-4 gap-2 text-center">
            {[
              ["kcal", metas.kcal],
              ["prot. g", metas.proteina],
              ["carb. g", metas.carbo],
              ["gord. g", metas.gordura]
            ].map(([l, v]) => (
              <div key={l} className="rounded-2xl bg-zinc-950 p-2">
                <p className="text-lg font-black tabular-nums text-white">{Number(v).toLocaleString("pt-BR")}</p>
                <p className="text-[11px] font-semibold uppercase tracking-wide text-zinc-400">{l}</p>
              </div>
            ))}
          </div>
          {ajuste ? (
            <div className="flex items-start gap-3 rounded-2xl border border-lime-400/30 bg-lime-400/10 p-3 text-sm">
              <p className="flex-1 text-zinc-300">
                <b className="text-lime-300">Ajuste do Personal:</b> {ajuste.kcal >= 0 ? "+" : ""}
                {ajuste.kcal} kcal, {ajuste.proteina >= 0 ? "+" : ""}
                {ajuste.proteina} g proteína. {ajuste.motivo}
              </p>
              <Button size="sm" variant="secondary" onClick={() => setAjuste(null)}>
                <RotateCcw className="h-3 w-3" /> Desfazer
              </Button>
            </div>
          ) : (
            <p className="text-xs text-zinc-400">Peça ao Personal para replanejar: ele ajusta calorias, dieta e treinos conforme seu peso, treinos e refeições.</p>
          )}
        </Card>
      )}

      <Card className="space-y-4 p-5">
        <div>
          <h3 className="font-black text-white">O que eu não como / não faço</h3>
          <p className="text-xs text-zinc-400">O cardápio e o Personal passam a respeitar isso. Você também pode só avisar no chat.</p>
        </div>

        <div className="space-y-2">
          <p className="text-xs font-bold uppercase tracking-wider text-zinc-400">Alimentos que não como</p>
          <div className="flex flex-wrap gap-2">
            {restricoes.alimentos.map((a) => (
              <span key={a} className="inline-flex items-center gap-1 rounded-full border border-zinc-700 bg-zinc-800 py-1 pl-3 pr-1 text-xs font-semibold text-zinc-200">
                {a}
                <button aria-label={`Remover ${a}`} onClick={() => setRestricoes({ ...restricoes, alimentos: restricoes.alimentos.filter((x) => x !== a) })} className="rounded-full p-1 hover:bg-zinc-700">
                  <X className="h-3 w-3" />
                </button>
              </span>
            ))}
            {!restricoes.alimentos.length && <span className="text-xs text-zinc-500">Nenhum ainda</span>}
          </div>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              addAlimento();
            }}
            className="flex gap-2"
          >
            <input value={novoAlimento} onChange={(e) => setNovoAlimento(e.target.value)} placeholder="ex.: camarão, amendoim, lactose…" className={campo} />
            <Button type="submit" size="icon" aria-label="Adicionar alimento">
              <Plus className="h-4 w-4" />
            </Button>
          </form>
        </div>

        <div className="space-y-2">
          <p className="text-xs font-bold uppercase tracking-wider text-zinc-400">Exercícios que não faço</p>
          <div className="flex flex-wrap gap-2">
            {restricoes.exercicios.map((id) => (
              <span key={id} className="inline-flex items-center gap-1 rounded-full border border-zinc-700 bg-zinc-800 py-1 pl-3 pr-1 text-xs font-semibold text-zinc-200">
                {mapa.get(id)?.nome ?? nomeLegivel(id)}
                <button aria-label="Remover" onClick={() => setRestricoes({ ...restricoes, exercicios: restricoes.exercicios.filter((x) => x !== id) })} className="rounded-full p-1 hover:bg-zinc-700">
                  <X className="h-3 w-3" />
                </button>
              </span>
            ))}
            {!restricoes.exercicios.length && <span className="text-xs text-zinc-500">Nenhum ainda</span>}
          </div>
          <input value={busca} onChange={(e) => setBusca(e.target.value)} placeholder="Buscar exercício para evitar (ex.: burpee, agachamento)" className={cn(campo, "w-full flex-none")} />
          {achados.length > 0 && (
            <div className="divide-y divide-zinc-800 overflow-hidden rounded-2xl border border-zinc-800">
              {achados.map((e) => (
                <button
                  key={e.id}
                  onClick={() => {
                    setRestricoes({ ...restricoes, exercicios: [...restricoes.exercicios, e.id] });
                    setBusca("");
                  }}
                  className="flex w-full items-center justify-between px-3 py-2 text-left text-sm text-zinc-200 hover:bg-zinc-800"
                >
                  {e.nome}
                  <Plus className="h-4 w-4 text-lime-400" />
                </button>
              ))}
            </div>
          )}
        </div>

        <label className="block space-y-1 text-xs font-bold uppercase tracking-wider text-zinc-400">
          Observações (lesões, alergias…)
          <textarea
            value={restricoes.observacoes}
            onChange={(e) => setRestricoes({ ...restricoes, observacoes: e.target.value })}
            rows={2}
            placeholder="ex.: dor no joelho direito, intolerância a lactose"
            className="w-full resize-none rounded-2xl border border-zinc-800 bg-zinc-950 p-3 text-sm font-normal normal-case tracking-normal text-zinc-200 outline-none focus:ring-4 focus:ring-lime-400/30"
          />
        </label>
      </Card>

      <Card className="space-y-3 p-5">
        <h3 className="font-black text-white">Meus dados</h3>
        <p className="text-xs text-zinc-400">Tudo fica salvo só neste aparelho. Faça backup para não perder ao trocar de celular.</p>
        {copiaAntiga && (
          <div className="space-y-2 rounded-xl border border-amber-400/30 bg-amber-400/10 p-3">
            <p className="text-xs text-amber-200">O app recomeçou do zero em {new Date(copiaAntiga).toLocaleDateString("pt-BR")} (liga nova {NOME_LIGA}). Seus dados antigos ainda estão guardados neste aparelho.</p>
            <div className="flex flex-wrap gap-2">
              <Button
                variant="secondary"
                size="sm"
                onClick={() => {
                  if (!confirm("Voltar os dados de antes do reset? O que você fez depois dele neste aparelho será substituído.")) return;
                  recuperarCopiaAntiga();
                  location.reload();
                }}
              >
                <RotateCcw className="h-4 w-4" /> Recuperar dados antigos
              </Button>
              <Button
                variant="secondary"
                size="sm"
                onClick={() => {
                  if (!confirm("Apagar de vez os dados de antes do reset? Não dá para desfazer.")) return;
                  apagarCopiaAntiga();
                  setCopiaAntiga(null);
                }}
              >
                Apagar dados antigos
              </Button>
            </div>
          </div>
        )}
        <div className="flex flex-wrap gap-2">
          <Button variant="secondary" size="sm" onClick={exportar}>
            <Download className="h-4 w-4" /> Exportar backup
          </Button>
          <label className="inline-flex h-8 cursor-pointer items-center rounded-xl bg-zinc-800 px-3 text-xs font-semibold text-zinc-100 hover:bg-zinc-700">
            Importar backup
            <input type="file" accept="application/json" className="hidden" onChange={(e) => importar(e.target.files?.[0])} />
          </label>
          <Button variant="danger" size="sm" onClick={apagarTudo}>
            <Trash2 className="h-4 w-4" /> Apagar tudo
          </Button>
        </div>
      </Card>

      <p className="pb-2 pt-1 text-center text-xs text-zinc-400">Desenvolvido por Leandro Muniz</p>
    </div>
  );
}
