"use client";

import { evitaOpcoes, prefPadrao, type PreferenciasDieta } from "@/lib/nutricao";
import { cn } from "@/lib/utils";
import { ClipboardList, Plus, X } from "lucide-react";
import { useState } from "react";
import { Button } from "./ui";

const tipos: { id: PreferenciasDieta["tipo"]; titulo: string; desc: string }[] = [
  { id: "onivoro", titulo: "Como de tudo", desc: "Carnes, peixes, ovos e laticínios" },
  { id: "vegetariano", titulo: "Vegetariana", desc: "Sem carne e peixe; com ovos e laticínios" },
  { id: "vegano", titulo: "Vegana", desc: "Só alimentos de origem vegetal" }
];

/** Questionário rápido que molda o cardápio (tipo de dieta, restrições, nº de refeições, whey) */
export function DietaQuestionario({
  inicial,
  onSalvar,
  onCancelar
}: {
  inicial: PreferenciasDieta | null;
  onSalvar: (p: PreferenciasDieta) => void;
  onCancelar?: () => void;
}) {
  const [p, setP] = useState<PreferenciasDieta>(inicial ?? prefPadrao);
  const [novo, setNovo] = useState("");
  const livres = p.naoComo ?? [];
  // aceita vários de uma vez: "queijo, camarão; pimentão"
  const adicionarLivre = () => {
    const termos = novo
      .split(/[,;\n]/)
      .map((t) => t.trim())
      .filter(Boolean);
    if (!termos.length) return;
    setP((a) => {
      const atuais = a.naoComo ?? [];
      const unicos = termos.filter((t) => !atuais.some((x) => x.toLowerCase() === t.toLowerCase()));
      return { ...a, naoComo: [...atuais, ...unicos] };
    });
    setNovo("");
  };
  const removerLivre = (t: string) => setP((a) => ({ ...a, naoComo: (a.naoComo ?? []).filter((x) => x !== t) }));
  const alternar = (id: string) => setP((a) => ({ ...a, evita: a.evita.includes(id) ? a.evita.filter((x) => x !== id) : [...a.evita, id] }));
  const chip = (ativo: boolean) =>
    cn("rounded-2xl border px-3 py-2 text-sm font-bold transition", ativo ? "border-lime-400 bg-lime-400 text-zinc-950" : "border-zinc-800 bg-zinc-900 text-zinc-300 hover:border-zinc-600");

  return (
    <div className="space-y-6 rounded-3xl border border-lime-400/40 bg-zinc-900/60 p-5">
      <div className="flex items-start gap-3">
        <span className="grid h-10 w-10 shrink-0 place-items-center rounded-2xl bg-lime-400/15 text-lime-300">
          <ClipboardList className="h-5 w-5" />
        </span>
        <div>
          <h2 className="text-lg font-black text-white">Questionário da dieta</h2>
          <p className="text-sm text-zinc-400">Quatro perguntas rápidas para o cardápio ficar com a sua cara. Dá para mudar depois.</p>
        </div>
      </div>

      <fieldset className="space-y-2">
        <legend className="mb-1 text-sm font-bold text-zinc-200">1. Como você come?</legend>
        <div className="grid gap-2 sm:grid-cols-3">
          {tipos.map((t) => (
            <button key={t.id} onClick={() => setP((a) => ({ ...a, tipo: t.id }))} className={cn("rounded-2xl border p-3 text-left transition", p.tipo === t.id ? "border-lime-400 bg-lime-400/10" : "border-zinc-800 bg-zinc-900 hover:border-zinc-600")}>
              <p className="font-bold text-white">{t.titulo}</p>
              <p className="text-xs text-zinc-400">{t.desc}</p>
            </button>
          ))}
        </div>
      </fieldset>

      <fieldset className="space-y-2">
        <legend className="mb-1 text-sm font-bold text-zinc-200">2. O que você evita ou não pode comer?</legend>
        <div className="flex flex-wrap gap-2">
          {evitaOpcoes.map((o) => (
            <button key={o.id} onClick={() => alternar(o.id)} aria-pressed={p.evita.includes(o.id)} className={chip(p.evita.includes(o.id))}>
              {o.label}
            </button>
          ))}
        </div>
        <div className="space-y-2 pt-2">
          <label htmlFor="nao-como" className="block text-sm font-semibold text-zinc-300">
            Outro alimento? Escreva aqui
          </label>
          <div className="flex gap-2">
            <input
              id="nao-como"
              value={novo}
              onChange={(e) => setNovo(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  adicionarLivre();
                }
              }}
              enterKeyHint="done"
              autoCapitalize="none"
              placeholder="ex.: queijo, camarão, pimentão"
              className="min-w-0 flex-1 rounded-2xl border border-zinc-800 bg-zinc-950 px-4 py-3 text-base text-white placeholder:text-zinc-500 focus:border-lime-400 focus:outline-none"
            />
            <Button variant="secondary" onClick={adicionarLivre} disabled={!novo.trim()} aria-label="Adicionar alimento">
              <Plus className="h-4 w-4" /> Adicionar
            </Button>
          </div>
          {livres.length > 0 && (
            <div className="flex flex-wrap gap-2">
              {livres.map((t) => (
                <span key={t} className="inline-flex items-center gap-1.5 rounded-2xl border border-lime-400/60 bg-lime-400/10 py-1.5 pl-3 pr-1.5 text-sm font-semibold text-lime-200">
                  {t}
                  <button onClick={() => removerLivre(t)} aria-label={`Remover ${t}`} className="grid h-6 w-6 place-items-center rounded-full hover:bg-lime-400/20">
                    <X className="h-3.5 w-3.5" />
                  </button>
                </span>
              ))}
            </div>
          )}
          <p className="text-xs text-zinc-400">
            Só bloqueia o que você escrever: &quot;queijo&quot; tira o queijo e mantém leite e iogurte. Para tirar todos os laticínios, marque &quot;Leite e derivados&quot;. Pode deixar em branco se come de tudo.
          </p>
        </div>
      </fieldset>

      <fieldset className="space-y-2">
        <legend className="mb-1 text-sm font-bold text-zinc-200">3. Quantas refeições por dia?</legend>
        <div className="flex gap-2">
          {([3, 4, 5] as const).map((n) => (
            <button key={n} onClick={() => setP((a) => ({ ...a, refeicoes: n }))} className={cn(chip(p.refeicoes === n), "flex flex-1 flex-col items-center px-2 leading-tight")}>
              <span className="text-lg font-bold">{n}</span>
              <span className="text-xs font-semibold">refeições</span>
            </button>
          ))}
        </div>
      </fieldset>

      <fieldset className="space-y-2">
        <legend className="mb-1 text-sm font-bold text-zinc-200">4. Quer incluir whey protein no cardápio?</legend>
        <div className="flex gap-2">
          <button onClick={() => setP((a) => ({ ...a, whey: true }))} className={cn(chip(p.whey), "flex-1")}>Sim</button>
          <button onClick={() => setP((a) => ({ ...a, whey: false }))} className={cn(chip(!p.whey), "flex-1")}>Não</button>
        </div>
      </fieldset>

      <div className="flex gap-2">
        {onCancelar && (
          <Button variant="ghost" onClick={onCancelar}>
            Cancelar
          </Button>
        )}
        <Button size="lg" className="flex-1" onClick={() => onSalvar(p)}>
          Montar minha dieta
        </Button>
      </div>
    </div>
  );
}
