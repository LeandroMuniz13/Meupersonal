"use client";

import { buscarExercicio, trabalhaMusculo } from "@/lib/exercises";
import { allMuscles, equipLabels, modalidadeLabels, muscleLabels } from "@/lib/i18n";
import type { Exercicio, Modalidade, MuscleKey, Nivel } from "@/lib/types";
import { cn } from "@/lib/utils";
import { ChevronDown, Heart, Search, Target, X } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { BodyMap } from "./BodyMap";
import { ExerciseCard } from "./ExerciseCard";
import { PillTabs } from "./premium";
import { Button, Empty } from "./ui";

interface Props {
  exercicios: Exercicio[];
  favoritos: string[];
  onToggleFav: (id: string) => void;
  onOpen: (id: string) => void;
  nivelPerfil: Nivel | null;
  /** pedido externo (ex.: da IA) para filtrar por músculo; `n` muda a cada pedido */
  musculoExterno?: { m: MuscleKey; n: number } | null;
}

const ordemNivel: Nivel[] = ["Iniciante", "Intermediário", "Avançado"];

const PAGINA = 36;

export function Explorar({ exercicios, favoritos, onToggleFav, onOpen, nivelPerfil, musculoExterno }: Props) {
  const [q, setQ] = useState("");
  const [mod, setMod] = useState<Modalidade | "todos">("todos");
  const [nivel, setNivel] = useState<Nivel | "todos" | "meu">(nivelPerfil ? "meu" : "todos");
  const limiteNivel = nivelPerfil ? ordemNivel.indexOf(nivelPerfil) : 2;
  const [equip, setEquip] = useState("todos");
  const [musculo, setMusculo] = useState<MuscleKey | null>(null);
  const [soFav, setSoFav] = useState(false);
  const [limite, setLimite] = useState(PAGINA);
  const [mapaAberto, setMapaAberto] = useState(false);

  useEffect(() => {
    if (musculoExterno) setMusculo(musculoExterno.m);
  }, [musculoExterno]);

  const filtrados = useMemo(
    () =>
      exercicios.filter(
        (e) =>
          (mod === "todos" || e.modalidade === mod) &&
          (nivel === "todos" || (nivel === "meu" ? e.nivelIdx <= limiteNivel : e.nivel === nivel)) &&
          (equip === "todos" || e.equipamentoKey === equip) &&
          (!musculo || trabalhaMusculo(e, musculo)) &&
          (!soFav || favoritos.includes(e.id)) &&
          buscarExercicio(e, q)
      ),
    [exercicios, mod, nivel, limiteNivel, equip, musculo, soFav, favoritos, q]
  );

  useEffect(() => setLimite(PAGINA), [mod, nivel, equip, musculo, soFav, q]);

  const temFiltro = mod !== "todos" || (nivel !== "todos" && nivel !== "meu") || equip !== "todos" || musculo || soFav || q;
  const select = "h-10 appearance-none rounded-full border border-zinc-800 bg-zinc-900 pl-4 pr-9 text-sm font-medium text-zinc-200 outline-none hover:border-zinc-600 focus:ring-4 focus:ring-lime-400/30";
  const opcoesMod = (["todos", "musculacao", "calistenia", "mobilidade", "cardio"] as const).map((m) => ({ id: m, label: m === "todos" ? "Todos" : modalidadeLabels[m] }));

  return (
    <div className="space-y-5">
      <header className="space-y-1">
        <h1 className="font-display text-3xl font-bold text-white sm:text-4xl">Biblioteca de exercícios</h1>
        <p className="text-sm text-zinc-400">Demonstração, passo a passo e músculos de cada movimento.</p>
      </header>

      <div className="grid gap-5 lg:grid-cols-[300px_1fr]">
        {/* Mapa muscular como filtro (recolhível no celular) */}
        <aside className="space-y-3 lg:sticky lg:top-20 lg:h-fit">
          <div className="rounded-[22px] border border-zinc-800/80 bg-zinc-900/70 p-4">
            <button onClick={() => setMapaAberto((v) => !v)} className="flex w-full items-center gap-3 text-left lg:pointer-events-none" aria-expanded={mapaAberto}>
              <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-lime-400/15 text-lime-300"><Target className="h-5 w-5" /></span>
              <span className="min-w-0 flex-1">
                <span className="block font-display text-sm font-bold text-white">Toque no músculo que quer treinar</span>
                <span className="block text-xs text-zinc-400">
                  {musculo ? <>Filtrando: <b className="text-lime-300">{muscleLabels[musculo]}</b></> : "Mostrando todos os músculos"}
                </span>
              </span>
              <ChevronDown className={cn("h-5 w-5 shrink-0 text-zinc-400 transition lg:hidden", mapaAberto && "rotate-180")} />
            </button>
            <div className={cn("mt-3", !mapaAberto && "hidden lg:block")}>
              <BodyMap selecionado={musculo} primarios={musculo ? [musculo] : []} onSelect={(m) => setMusculo((at) => (at === m ? null : m))} />
            </div>
            {musculo && (
              <Button variant="ghost" size="sm" className="mt-2 w-full rounded-full" onClick={() => setMusculo(null)}>
                <X className="h-4 w-4" /> Limpar músculo
              </Button>
            )}
          </div>
        </aside>

        <div className="min-w-0 space-y-4">
          <div className="space-y-3">
            <div className="relative">
              <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400" />
              <input
                value={q}
                onChange={(e) => setQ(e.target.value)}
                placeholder="Buscar: supino, barra fixa, glúteo, halteres…"
                className="h-12 w-full rounded-full border border-zinc-800 bg-zinc-900 pl-11 pr-4 text-sm text-zinc-100 outline-none placeholder:text-zinc-500 focus:ring-4 focus:ring-lime-400/30"
              />
            </div>

            <PillTabs opcoes={opcoesMod} valor={mod} onChange={setMod} />

            <div className="-mx-4 flex gap-1.5 overflow-x-auto px-4 pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden" aria-label="Filtrar por músculo">
              {allMuscles.map((m) => (
                <button
                  key={m}
                  onClick={() => setMusculo((at) => (at === m ? null : m))}
                  className={cn(
                    "shrink-0 whitespace-nowrap rounded-full border px-3 py-1.5 text-xs font-semibold transition",
                    musculo === m ? "border-lime-400 bg-lime-400/15 text-lime-300" : "border-zinc-800 text-zinc-400 hover:border-zinc-600 hover:text-zinc-200"
                  )}
                >
                  {muscleLabels[m]}
                </button>
              ))}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <label className="relative inline-flex">
                <span className="sr-only">Nível</span>
                <select value={nivel} onChange={(e) => setNivel(e.target.value as Nivel | "todos" | "meu")} className={select}>
                  {nivelPerfil && <option value="meu">Até o meu nível ({nivelPerfil})</option>}
                  <option value="todos">Todos os níveis</option>
                  <option>Iniciante</option>
                  <option>Intermediário</option>
                  <option>Avançado</option>
                </select>
                <ChevronDown className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400" />
              </label>
              <label className="relative inline-flex">
                <span className="sr-only">Equipamento</span>
                <select value={equip} onChange={(e) => setEquip(e.target.value)} className={select}>
                  <option value="todos">Todo equipamento</option>
                  {Object.entries(equipLabels).map(([k, v]) => (
                    <option key={k} value={k}>{v}</option>
                  ))}
                </select>
                <ChevronDown className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400" />
              </label>
              <button
                onClick={() => setSoFav((v) => !v)}
                aria-pressed={soFav}
                className={cn(
                  "inline-flex h-10 items-center gap-1.5 rounded-full border px-4 text-sm font-medium transition",
                  soFav ? "border-red-500/50 bg-red-500/15 text-red-200" : "border-zinc-800 bg-zinc-900 text-zinc-200 hover:border-zinc-600"
                )}
              >
                <Heart className={cn("h-4 w-4", soFav && "fill-red-400 text-red-400")} /> Favoritos
              </button>
              {temFiltro && (
                <button
                  onClick={() => { setQ(""); setMod("todos"); setNivel(nivelPerfil ? "meu" : "todos"); setEquip("todos"); setMusculo(null); setSoFav(false); }}
                  className="inline-flex h-10 items-center gap-1 rounded-full px-3 text-sm font-medium text-zinc-400 hover:text-white"
                >
                  <X className="h-4 w-4" /> Limpar
                </button>
              )}
            </div>
            <p className="text-xs text-zinc-400">{filtrados.length} exercícios encontrados</p>
          </div>

          {filtrados.length === 0 ? (
            <Empty icon={<Search className="h-8 w-8" />} title="Nenhum exercício encontrado">
              Tente outro termo ou limpe os filtros.
            </Empty>
          ) : (
            <>
              <div className="grid gap-3 xl:grid-cols-2">
                {filtrados.slice(0, limite).map((ex) => (
                  <ExerciseCard
                    key={ex.id}
                    ex={ex}
                    favorito={favoritos.includes(ex.id)}
                    onOpen={() => onOpen(ex.id)}
                    onToggleFav={() => onToggleFav(ex.id)}
                  />
                ))}
              </div>
              {limite < filtrados.length && (
                <div className="flex justify-center">
                  <button onClick={() => setLimite((l) => l + PAGINA)} className="h-11 rounded-full bg-white/10 px-5 text-sm font-semibold text-white transition hover:bg-white/20">
                    Carregar mais ({filtrados.length - limite} restantes)
                  </button>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
