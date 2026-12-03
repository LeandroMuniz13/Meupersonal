"use client";

import { dicasDieta, montarCardapio, type Metas, type PreferenciasDieta } from "@/lib/nutricao";
import type { DiaDieta, Perfil } from "@/lib/types";
import { fotoApp, fotoRefeicao } from "@/lib/fotosApp";
import { cn } from "@/lib/utils";
import { Check, Droplets, Flame, Info, Minus, Plus, Salad, Sparkles, Utensils } from "lucide-react";
import { useMemo, useState, type Dispatch, type SetStateAction } from "react";
import { DietaQuestionario } from "./DietaQuestionario";
import { Button, Card } from "./ui";

interface Props {
  perfil: Perfil | null;
  metas: Metas | null;
  dia: DiaDieta;
  setDia: Dispatch<SetStateAction<DiaDieta>>;
  onAvaliar: () => void;
  pref: PreferenciasDieta | null;
  setPref: (p: PreferenciasDieta) => void;
}

export function Dieta({ perfil, metas, dia, setDia, onAvaliar, pref, setPref }: Props) {
  const [editando, setEditando] = useState(false);
  const cardapio = useMemo(() => (metas ? montarCardapio(metas.kcal, pref ?? undefined) : []), [metas, pref]);

  if (!perfil || !metas) {
    return (
      <button onClick={onAvaliar} className="flex w-full flex-col items-center gap-3 rounded-3xl border border-lime-400/40 bg-lime-400/10 p-10 text-center">
        <Salad className="h-10 w-10 text-lime-300" />
        <span className="text-lg font-black text-white">Sua dieta começa pela avaliação</span>
        <span className="max-w-sm text-sm text-zinc-400">
          Com seu peso, altura, idade e objetivo, o app calcula suas calorias, a proteína do dia e monta um cardápio com comida de verdade.
        </span>
        <span className="mt-2 inline-flex items-center gap-2 rounded-2xl bg-lime-400 px-5 py-3 font-bold text-zinc-950">
          <Sparkles className="h-4 w-4" /> Fazer avaliação
        </span>
      </button>
    );
  }

  if (!pref || editando) {
    return (
      <DietaQuestionario
        inicial={pref}
        onCancelar={pref ? () => setEditando(false) : undefined}
        onSalvar={(p) => {
          setPref(p);
          setDia((d) => ({ ...d, feitas: [], variantes: {} }));
          setEditando(false);
        }}
      />
    );
  }

  const copos = Math.round(metas.agua / 250);
  const consumidas = cardapio
    .filter((r) => dia.feitas.includes(r.id))
    .reduce((s, r) => s + r.opcoes[dia.variantes[r.id] ?? 0].kcal, 0);
  const pct = Math.min(100, (consumidas / metas.kcal) * 100);

  const toggleFeita = (id: string) =>
    setDia((d) => ({ ...d, feitas: d.feitas.includes(id) ? d.feitas.filter((x) => x !== id) : [...d.feitas, id] }));

  return (
    <div className="space-y-5">
      {/* Resumo do dia */}
      <section className="relative overflow-hidden rounded-3xl border border-zinc-800 bg-gradient-to-br from-lime-400/15 via-zinc-900/70 to-zinc-900/70 p-5">
        {fotoApp("dieta_hero") && (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={fotoApp("dieta_hero", 800)}
            alt=""
            className="pointer-events-none absolute -right-6 -top-6 h-52 w-52 rounded-full object-cover opacity-90 shadow-2xl sm:h-64 sm:w-64"
            style={{ maskImage: "radial-gradient(circle, black 60%, transparent 72%)", WebkitMaskImage: "radial-gradient(circle, black 60%, transparent 72%)" }}
          />
        )}
        <div className="relative">
        <p className="text-xs font-bold uppercase tracking-widest text-lime-300">Plano alimentar de hoje</p>
        <h2 className="mt-1 max-w-[75%] text-xl font-bold leading-tight text-white sm:max-w-[60%] sm:text-2xl">Dieta equilibrada para uma versão melhor de você</h2>
        <div className="mt-1 flex flex-wrap items-end justify-between gap-3">
          <h2 className="text-3xl font-black tabular-nums text-white">
            {consumidas.toLocaleString("pt-BR")} <span className="text-lg text-zinc-500">/ {metas.kcal.toLocaleString("pt-BR")} kcal</span>
          </h2>
          <span className="rounded-full bg-zinc-950/60 px-3 py-1 text-xs font-bold text-zinc-300">
            {dia.feitas.length}/{cardapio.length} refeições
          </span>
        </div>
        <div className="mt-3 h-2.5 overflow-hidden rounded-full bg-zinc-800">
          <div className="h-full rounded-full bg-lime-400 transition-all" style={{ width: `${pct}%` }} />
        </div>
        <div className="mt-4 grid grid-cols-3 gap-2">
          {[
            { label: "Proteína", v: metas.proteina, cor: "text-lime-300" },
            { label: "Carboidrato", v: metas.carbo, cor: "text-amber-300" },
            { label: "Gordura", v: metas.gordura, cor: "text-sky-300" }
          ].map((m) => (
            <div key={m.label} className="rounded-2xl border border-zinc-800 bg-zinc-950/60 p-3 text-center">
              <p className={cn("text-xl font-black tabular-nums", m.cor)}>{m.v} g</p>
              <p className="text-[11px] font-semibold uppercase tracking-wide text-zinc-500">{m.label}</p>
            </div>
          ))}
        </div>
        <p className="mt-3 flex gap-2 text-xs text-zinc-400">
          <Info className="mt-0.5 h-3.5 w-3.5 shrink-0" />
          Você gasta cerca de {metas.gasto.toLocaleString("pt-BR")} kcal por dia. {metas.estrategia}
        </p>
        <button onClick={() => setEditando(true)} className="mt-3 text-xs font-bold text-lime-300 underline-offset-2 hover:underline">
          Mudar preferências da dieta
        </button>
        </div>
      </section>

      {/* Água */}
      <Card className="p-4">
        <div className="mb-3 flex items-center justify-between">
          <h3 className="flex items-center gap-2 font-bold text-zinc-100">
            <Droplets className="h-4 w-4 text-sky-400" /> Água
          </h3>
          <span className="text-sm font-bold tabular-nums text-zinc-300">
            {(dia.agua * 0.25).toLocaleString("pt-BR")} / {(metas.agua / 1000).toLocaleString("pt-BR")} L
          </span>
        </div>
        <div className="flex items-center gap-2">
          <Button size="icon" variant="secondary" aria-label="Tirar um copo" onClick={() => setDia((d) => ({ ...d, agua: Math.max(0, d.agua - 1) }))}>
            <Minus className="h-4 w-4" />
          </Button>
          <div className="flex flex-1 flex-wrap gap-1">
            {Array.from({ length: copos }, (_, i) => (
              <span key={i} className={cn("h-7 flex-1 rounded-md transition", i < dia.agua ? "bg-sky-400" : "bg-zinc-800")} style={{ minWidth: 10 }} />
            ))}
          </div>
          <Button size="icon" aria-label="Adicionar um copo" onClick={() => setDia((d) => ({ ...d, agua: d.agua + 1 }))}>
            <Plus className="h-4 w-4" />
          </Button>
        </div>
        <p className="mt-2 text-xs text-zinc-500">Cada toque = 1 copo de 250 ml</p>
      </Card>

      {/* Refeições */}
      <section className="space-y-3">
        <h3 className="flex items-center gap-2 text-lg font-black text-white">
          <Utensils className="h-5 w-5 text-lime-300" /> Refeições de hoje
        </h3>
        {cardapio.map((r) => {
          const v = dia.variantes[r.id] ?? 0;
          const op = r.opcoes[v];
          const feita = dia.feitas.includes(r.id);
          return (
            <div key={r.id} className={cn("rounded-3xl border bg-zinc-900/60 p-4 transition", feita ? "border-lime-400/50" : "border-zinc-800")}>
              <div className="flex items-start gap-3">
                {fotoRefeicao(r.id, v) && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={fotoRefeicao(r.id, v, 240)} alt={op.titulo} loading="lazy" className="h-20 w-20 shrink-0 rounded-2xl object-cover" />
                )}
                <button
                  onClick={() => toggleFeita(r.id)}
                  aria-label={feita ? "Desmarcar refeição" : "Marcar refeição como feita"}
                  className={cn("mt-0.5 grid h-9 w-9 shrink-0 place-items-center rounded-full border-2 transition", feita ? "border-lime-400 bg-lime-400 text-zinc-950" : "border-zinc-700 text-zinc-600")}
                >
                  <Check className="h-5 w-5" />
                </button>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <p className="font-bold text-white">{r.nome}</p>
                    <span className="inline-flex items-center gap-1 rounded-full bg-lime-400/15 px-2 py-0.5 text-[11px] font-bold text-lime-300">
                      <Flame className="h-3 w-3" /> {op.kcal} kcal · {op.proteina} g prot.
                    </span>
                  </div>
                  <p className="text-xs text-zinc-500">{r.hora} · {op.titulo}</p>
                </div>
              </div>

              <ul className="mt-3 space-y-1 text-sm sm:pl-12">
                {op.itens.map((it) => (
                  <li key={it.nome} className="flex justify-between gap-3 text-zinc-300">
                    <span>{it.nome}</span>
                    <span className="shrink-0 tabular-nums text-zinc-500">{it.qtd}</span>
                  </li>
                ))}
                {op.livre && <li className="text-xs text-lime-300/80">+ {op.livre}</li>}
              </ul>

              <div className="mt-3 flex flex-wrap gap-1 sm:pl-12">
                {r.opcoes.map((o, i) => (
                  <button
                    key={o.titulo}
                    onClick={() => setDia((d) => ({ ...d, variantes: { ...d.variantes, [r.id]: i } }))}
                    className={cn("rounded-full px-3 py-1 text-xs font-bold transition", i === v ? "bg-zinc-100 text-zinc-950" : "bg-zinc-800 text-zinc-400 hover:text-zinc-200")}
                  >
                    {o.titulo}
                  </button>
                ))}
              </div>
            </div>
          );
        })}
      </section>

      <Card className="p-4">
        <h3 className="mb-3 font-bold text-zinc-100">Regras de ouro para perder gordura</h3>
        <ul className="space-y-2 text-sm text-zinc-300">
          {dicasDieta.map((d) => (
            <li key={d} className="flex gap-2">
              <Check className="mt-0.5 h-4 w-4 shrink-0 text-lime-400" />
              {d}
            </li>
          ))}
        </ul>
        <p className="mt-4 text-xs text-zinc-500">
          Os valores são estimativas para pessoas saudáveis. Se você tem alguma condição de saúde, está grávida ou usa medicação, valide o
          plano com um nutricionista.
        </p>
      </Card>
    </div>
  );
}
