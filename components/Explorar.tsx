"use client";

import { buscarExercicio, trabalhaMusculo } from "@/lib/exercises";
import { allMuscles, equipLabels, modalidadeLabels, muscleLabels } from "@/lib/i18n";
import type { Exercicio, Modalidade, MuscleKey, Nivel } from "@/lib/types";
import { cn } from "@/lib/utils";
import { Heart, Search, X } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { BodyMap } from "./BodyMap";
import { ExerciseCard } from "./ExerciseCard";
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
  const select = "h-10 rounded-2xl border border-zinc-800 bg-zinc-950 px-3 text-sm text-zinc-200 outline-none";

  return (
    <div className="grid gap-5 lg:grid-cols-[300px_1fr]">
      {/* Mapa muscular como filtro */}
      <aside className="space-y-3 lg:sticky lg:top-20 lg:h-fit">
        <div className="rounded-3xl border border-zinc-800 bg-zinc-900/60 p-4">
          <p className="mb-1 text-sm font-bold text-zinc-200">Toque no músculo que quer treinar</p>
          <p className="mb-3 text-xs text-zinc-500">
            {musculo ? <>Filtrando: <b className="text-lime-300">{muscleLabels[musculo]}</b></> : "Mostrando todos os músculos"}
          </p>
          <BodyMap selecionado={musculo} primarios={musculo ? [musculo] : []} onSelect={(m) => setMusculo((at) => (at === m ? null : m))} />
          {musculo && (
            <Button variant="ghost" size="sm" className="mt-2 w-full" onClick={() => setMusculo(null)}>
              <X className="h-4 w-4" /> Limpar músculo
            </Button>
          )}
        </div>
      </aside>

      <div className="min-w-0 space-y-4">
        <div className="space-y-3">
          <div className="flex gap-2">
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-500" />
              <input
                value={q}
                onChange={(e) => setQ(e.target.value)}
                placeholder="Buscar: supino, barra fixa, glúteo, halteres…"
                className="h-11 w-full rounded-2xl border border-zinc-800 bg-zinc-950 pl-10 pr-3 text-sm outline-none focus:ring-4 focus:ring-lime-400/30"
              />
            </div>
          </div>

          <div className="flex gap-1.5 overflow-x-auto pb-1" aria-label="Filtrar por músculo">
            {allMuscles.map((m) => (
              <button
                key={m}
                onClick={() => setMusculo((at) => (at === m ? null : m))}
                className={cn(
                  "shrink-0 rounded-full border px-3 py-1.5 text-xs font-bold transition",
                  musculo === m ? "border-lime-400 bg-lime-400 text-zinc-950" : "border-zinc-800 bg-zinc-900 text-zinc-300 hover:border-zinc-600"
                )}
              >
                {muscleLabels[m]}
              </button>
            ))}
          </div>

          <div className="flex gap-1.5 overflow-x-auto pb-1">
            {(["todos", "musculacao", "calistenia", "mobilidade", "cardio"] as const).map((m) => (
              <button
                key={m}
                onClick={() => setMod(m)}
                className={cn(
                  "shrink-0 rounded-full px-4 py-2 text-sm font-bold transition",
                  mod === m ? "bg-lime-400 text-zinc-950" : "bg-zinc-900 text-zinc-400 hover:bg-zinc-800"
                )}
              >
                {m === "todos" ? "Todos" : modalidadeLabels[m]}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap gap-2">
            <select value={nivel} onChange={(e) => setNivel(e.target.value as Nivel | "todos" | "meu")} className={select}>
              {nivelPerfil && <option value="meu">Até o meu nível ({nivelPerfil})</option>}
              <option value="todos">Todos os níveis</option>
              <option>Iniciante</option>
              <option>Intermediário</option>
              <option>Avançado</option>
            </select>
            <select value={equip} onChange={(e) => setEquip(e.target.value)} className={select}>
              <option value="todos">Todo equipamento</option>
              {Object.entries(equipLabels).map(([k, v]) => (
                <option key={k} value={k}>{v}</option>
              ))}
            </select>
            <Button variant={soFav ? "danger" : "secondary"} onClick={() => setSoFav((v) => !v)}>
              <Heart className={cn("h-4 w-4", soFav && "fill-red-400")} /> Favoritos
            </Button>
            {temFiltro && (
              <Button
                variant="ghost"
                onClick={() => { setQ(""); setMod("todos"); setNivel(nivelPerfil ? "meu" : "todos"); setEquip("todos"); setMusculo(null); setSoFav(false); }}
              >
                <X className="h-4 w-4" /> Limpar
              </Button>
            )}
          </div>
          <p className="text-xs text-zinc-500">{filtrados.length} exercícios encontrados</p>
        </div>

        {filtrados.length === 0 ? (
          <Empty icon={<Search className="h-8 w-8" />} title="Nenhum exercício encontrado">
            Tente outro termo ou limpe os filtros.
          </Empty>
        ) : (
          <>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-4">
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
                <Button variant="secondary" onClick={() => setLimite((l) => l + PAGINA)}>
                  Carregar mais ({filtrados.length - limite} restantes)
                </Button>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
