"use client";

import { recomendar } from "@/lib/perfil";
import { modelos } from "@/lib/planos";
import type { Exercicio, Perfil, Rotina, Sessao } from "@/lib/types";
import { fmtData, uid } from "@/lib/utils";
import { fotoTreino } from "@/lib/fotosApp";
import { duracaoRotina, intensidadeRotina, musculosDaRotina } from "@/lib/musculos";
import { ArrowDown, ArrowUp, CalendarDays, ClipboardList, Clock, Copy, Dumbbell, Lightbulb, Pencil, Play, Plus, RefreshCw, Sparkles, Trash2, Zap } from "lucide-react";
import { useCallback, useMemo, useState, type Dispatch, type SetStateAction } from "react";
import { BodyMap } from "./BodyMap";
import { ExercisePicker } from "./ExercisePicker";
import { TreinoDetalhe } from "./TreinoDetalhe";
import { Button, Empty, Modal } from "./ui";

interface Props {
  mapa: Map<string, Exercicio>;
  exercicios: Exercicio[];
  rotinas: Rotina[];
  setRotinas: Dispatch<SetStateAction<Rotina[]>>;
  historico: Sessao[];
  onIniciar: (r: Rotina | null) => void;
  onOpen: (id: string) => void;
  perfil: Perfil | null;
  onAvaliar: () => void;
}

const diaHoje = ["Dom", "Seg", "Ter", "Qua", "Qui", "Sex", "Sáb"][new Date().getDay()];

export function Treinos({ mapa, exercicios, rotinas, setRotinas, historico, onIniciar, onOpen, perfil, onAvaliar }: Props) {
  const [editando, setEditando] = useState<Rotina | null>(null);
  const [aberta, setAberta] = useState<Rotina | null>(null);
  const fecharDetalhe = useCallback(() => setAberta(null), []);
  const rec = useMemo(() => (perfil ? recomendar(perfil) : null), [perfil]);
  const treinoHoje = rec?.agenda.find((a) => a.dia === diaHoje);

  function ultimaVez(r: Rotina) {
    const s = historico.find((h) => h.rotinaId === r.id);
    return s ? fmtData(s.inicio) : null;
  }

  function salvar(r: Rotina) {
    setRotinas((lista) => (lista.some((x) => x.id === r.id) ? lista.map((x) => (x.id === r.id ? r : x)) : [...lista, r]));
    setEditando(null);
  }

  function duplicar(r: Rotina) {
    setEditando({ ...r, id: uid(), nome: r.modelo ? r.nome : `${r.nome} (cópia)`, modelo: false, itens: r.itens.map((i) => ({ ...i })) });
  }

  const RotinaCard = ({ r, recomendado }: { r: Rotina; recomendado?: boolean }) => {
    const quando = ultimaVez(r);
    const mus = musculosDaRotina(r, mapa);
    const capa = fotoTreino(r, mapa, 700) ?? r.itens.map((i) => mapa.get(i.exId)?.imagens[0]).find(Boolean);
    return (
      <button
        onClick={() => setAberta(r)}
        className="group flex flex-col overflow-hidden rounded-3xl border border-zinc-800/80 bg-zinc-900/50 text-left transition hover:-translate-y-0.5 hover:border-lime-400/50"
      >
        <div className="relative h-36 w-full overflow-hidden">
          {capa ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={capa} alt="" loading="lazy" className="foto-ex h-full w-full object-cover transition duration-500 group-hover:scale-105" />
          ) : (
            <span className="grid h-full place-items-center bg-zinc-900"><Dumbbell className="h-8 w-8 text-zinc-700" /></span>
          )}
          <div className="absolute inset-0 bg-gradient-to-t from-zinc-950 via-zinc-950/30 to-transparent" />
          <div className="absolute left-3 top-3 flex gap-1.5">
            {recomendado && <span className="rounded-full bg-lime-400 px-2.5 py-1 text-[11px] font-bold text-zinc-950">Recomendado</span>}
            {quando && <span className="rounded-full bg-black/60 px-2.5 py-1 text-[11px] font-semibold text-zinc-200 backdrop-blur">Último: {quando}</span>}
          </div>
          <span className="absolute bottom-3 right-3 grid h-10 w-10 place-items-center rounded-full bg-lime-400 text-zinc-950 shadow-lg transition group-hover:scale-110">
            <Play className="h-4 w-4 fill-current" />
          </span>
        </div>
        <div className="flex flex-1 items-center gap-3 p-4 pt-3">
          <div className="min-w-0 flex-1">
            <p className="line-clamp-2 text-[11px] font-bold uppercase leading-snug tracking-wider text-lime-400">{mus.resumo}</p>
            <h3 className="line-clamp-2 font-bold leading-snug text-white">{r.nome}</h3>
            <p className="mt-1 flex items-center gap-1.5 text-xs text-zinc-500">
              <Clock className="h-3.5 w-3.5" /> {duracaoRotina(r)} min • {intensidadeRotina(r, mapa)} • {r.itens.length} exercícios
            </p>
          </div>
          <BodyMap compacto lado="frente" primarios={mus.primarios} secundarios={mus.secundarios} className="w-11 shrink-0" />
        </div>
      </button>
    );
  };

  const acoesDe = (r: Rotina) =>
    r.modelo ? (
      <Button size="sm" variant="secondary" onClick={() => { setAberta(null); duplicar(r); }}>
        <Copy className="h-4 w-4" /> Personalizar
      </Button>
    ) : (
      <>
        <Button size="sm" variant="secondary" onClick={() => { setAberta(null); setEditando(r); }}>
          <Pencil className="h-4 w-4" /> Editar
        </Button>
        <Button size="sm" variant="secondary" onClick={() => { setAberta(null); duplicar(r); }}>
          <Copy className="h-4 w-4" /> Duplicar
        </Button>
        <Button
          size="sm"
          variant="ghost"
          onClick={() => {
            if (!confirm(`Excluir a rotina "${r.nome}"?`)) return;
            setRotinas((l) => l.filter((x) => x.id !== r.id));
            setAberta(null);
          }}
        >
          <Trash2 className="h-4 w-4" /> Excluir
        </Button>
      </>
    );

  const minhas = rotinas.filter((r) => !r.modelo);
  const [filtroMod, setFiltroMod] = useState<"todos" | "musculacao" | "calistenia" | "mobilidade" | "cardio">("todos");

  return (
    <div className="space-y-8">
      {perfil && rec ? (
        <section className="rounded-3xl border border-lime-400/30 bg-gradient-to-br from-lime-400/10 via-zinc-900/60 to-zinc-900/60 p-5">
          <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
            <div>
              <p className="text-xs font-bold uppercase tracking-widest text-lime-300">Plano para o seu nível</p>
              <h2 className="text-xl font-black text-white">
                {perfil.nivel} · {perfil.dias} treinos por semana
              </h2>
            </div>
            <Button size="sm" variant="secondary" onClick={onAvaliar}>
              <RefreshCw className="h-4 w-4" /> Refazer avaliação
            </Button>
          </div>

          {treinoHoje ? (
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-lime-400 p-4 text-zinc-950">
              <div>
                <p className="text-xs font-bold uppercase tracking-widest text-zinc-950/70">Hoje ({diaHoje}) · {musculosDaRotina(treinoHoje.rotina, mapa).resumo}</p>
                <p className="font-display text-lg font-bold">{treinoHoje.rotina.nome}</p>
              </div>
              <button onClick={() => setAberta(treinoHoje.rotina)} className="inline-flex items-center gap-2 rounded-full bg-zinc-950 px-5 py-2.5 text-sm font-bold text-lime-300">
                <Play className="h-4 w-4 fill-current" /> Ver treino de hoje
              </button>
            </div>
          ) : (
            <p className="mb-4 rounded-2xl border border-zinc-800 bg-zinc-950/50 p-3 text-sm text-zinc-400">
              Hoje ({diaHoje}) é dia de descanso no seu plano. Se quiser treinar mesmo assim, escolha uma rotina abaixo.
            </p>
          )}

          <div className="mb-4 grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-6">
            {rec.agenda.map((a) => {
              const mus = musculosDaRotina(a.rotina, mapa);
              return (
                <button
                  key={a.dia}
                  onClick={() => setAberta(a.rotina)}
                  className={`flex flex-col rounded-2xl border p-3 text-left transition hover:border-lime-400/60 ${a.dia === diaHoje ? "border-lime-400 bg-lime-400/10" : "border-zinc-800 bg-zinc-950/50"}`}
                >
                  <span className="flex items-center gap-1 text-xs font-black text-lime-300">
                    <CalendarDays className="h-3.5 w-3.5" /> {a.dia}
                  </span>
                  <BodyMap compacto primarios={mus.primarios} secundarios={mus.secundarios} className="mx-auto my-2 w-24" />
                  <span className="line-clamp-2 text-[11px] font-bold uppercase leading-snug tracking-wide text-lime-400/90">{mus.resumo}</span>
                  <span className="line-clamp-2 text-xs font-semibold text-zinc-300">{a.rotina.nome}</span>
                </button>
              );
            })}
          </div>

          {rec.dicas.length > 0 && (
            <ul className="space-y-1 text-sm text-zinc-300">
              {rec.dicas.map((d) => (
                <li key={d} className="flex gap-2">
                  <Lightbulb className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" />
                  {d}
                </li>
              ))}
            </ul>
          )}
        </section>
      ) : (
        <button
          onClick={onAvaliar}
          className="flex w-full items-center gap-4 rounded-3xl border border-lime-400/40 bg-lime-400/10 p-5 text-left transition hover:border-lime-400"
        >
          <span className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-lime-400 text-zinc-950">
            <Sparkles className="h-6 w-6" />
          </span>
          <span>
            <span className="block font-bold text-white">Descubra seu nível e receba um plano</span>
            <span className="text-sm text-zinc-400">9 perguntas rápidas sobre objetivo, rotina e testes de força.</span>
          </span>
        </button>
      )}

      <div className="grid gap-3 sm:grid-cols-2">
        <button
          onClick={() => onIniciar(null)}
          className="flex items-center gap-4 rounded-3xl border border-lime-400/30 bg-gradient-to-br from-lime-400/20 to-transparent p-5 text-left transition hover:border-lime-400/60"
        >
          <span className="grid h-12 w-12 place-items-center rounded-2xl bg-lime-400 text-zinc-950"><Zap className="h-6 w-6" /></span>
          <span>
            <span className="block font-bold text-white">Treino livre</span>
            <span className="text-sm text-zinc-400">Comece agora e adicione exercícios no caminho.</span>
          </span>
        </button>
        <button
          onClick={() => setEditando({ id: uid(), nome: "Minha rotina", itens: [] })}
          className="flex items-center gap-4 rounded-3xl border border-zinc-800 bg-zinc-900/60 p-5 text-left transition hover:border-zinc-600"
        >
          <span className="grid h-12 w-12 place-items-center rounded-2xl bg-zinc-800 text-zinc-200"><Plus className="h-6 w-6" /></span>
          <span>
            <span className="block font-bold text-white">Criar rotina</span>
            <span className="text-sm text-zinc-400">Monte seu treino A/B/C com séries, reps e descanso.</span>
          </span>
        </button>
      </div>

      <section>
        <h2 className="mb-3 text-lg font-black text-white">Minhas rotinas</h2>
        {minhas.length === 0 ? (
          <Empty icon={<ClipboardList className="h-8 w-8" />} title="Você ainda não tem rotinas">
            Crie uma do zero ou personalize um dos modelos abaixo.
          </Empty>
        ) : (
          <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
            {minhas.map((r) => <RotinaCard key={r.id} r={r} />)}
          </div>
        )}
      </section>

      <section>
        <h2 className="mb-1 text-lg font-black text-white">Biblioteca de treinos</h2>
        <p className="mb-3 text-sm text-zinc-500">Programas prontos feitos para os seus objetivos. Use como estão ou personalize.</p>
        <div className="mb-3 flex gap-2 overflow-x-auto pb-1">
          {(["todos", "musculacao", "calistenia", "mobilidade", "cardio"] as const).map((m) => (
            <button
              key={m}
              onClick={() => setFiltroMod(m)}
              className={`shrink-0 rounded-full border px-4 py-1.5 text-sm font-bold transition ${filtroMod === m ? "border-lime-400 bg-lime-400 text-zinc-950" : "border-zinc-800 bg-zinc-900 text-zinc-300 hover:border-zinc-600"}`}
            >
              {{ todos: "Todos", musculacao: "Força", calistenia: "Calistenia", mobilidade: "Mobilidade", cardio: "Cardio" }[m]}
            </button>
          ))}
        </div>
        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
          {[...modelos]
            .filter((r) => filtroMod === "todos" || modalidadeDe(r, mapa) === filtroMod)
            .sort((a, b) => Number(rec?.rotinas.includes(b) ?? 0) - Number(rec?.rotinas.includes(a) ?? 0))
            .map((r) => (
              <RotinaCard key={r.id} r={r} recomendado={rec?.rotinas.includes(r)} />
            ))}
        </div>
      </section>

      <TreinoDetalhe
        rotina={aberta}
        mapa={mapa}
        onClose={fecharDetalhe}
        onIniciar={(r) => { setAberta(null); onIniciar(r); }}
        onOpen={onOpen}
        acoes={aberta ? acoesDe(aberta) : null}
      />

      {editando && (
        <EditorRotina rotina={editando} mapa={mapa} exercicios={exercicios} onCancel={() => setEditando(null)} onSave={salvar} />
      )}
    </div>
  );
}

/** modalidade predominante da rotina (para os filtros da biblioteca) */
function modalidadeDe(r: Rotina, mapa: Map<string, Exercicio>): string {
  const cont: Record<string, number> = {};
  for (const i of r.itens) {
    const m = mapa.get(i.exId)?.modalidade;
    if (m) cont[m] = (cont[m] ?? 0) + 1;
  }
  return Object.entries(cont).sort((a, b) => b[1] - a[1])[0]?.[0] ?? "musculacao";
}

function EditorRotina({
  rotina,
  mapa,
  exercicios,
  onCancel,
  onSave
}: {
  rotina: Rotina;
  mapa: Map<string, Exercicio>;
  exercicios: Exercicio[];
  onCancel: () => void;
  onSave: (r: Rotina) => void;
}) {
  const [r, setR] = useState<Rotina>(rotina);
  const [picker, setPicker] = useState(false);
  const inp = "h-9 rounded-xl border border-zinc-800 bg-zinc-950 px-2 text-sm text-zinc-100 outline-none focus:ring-2 focus:ring-lime-400/40";

  function mover(idx: number, dir: -1 | 1) {
    const itens = [...r.itens];
    const alvo = idx + dir;
    if (alvo < 0 || alvo >= itens.length) return;
    [itens[idx], itens[alvo]] = [itens[alvo], itens[idx]];
    setR({ ...r, itens });
  }

  return (
    <Modal open onClose={onCancel} title="Editar rotina">
      <div className="space-y-4 p-4">
        <input value={r.nome} onChange={(e) => setR({ ...r, nome: e.target.value })} className={`${inp} h-11 w-full text-base font-bold`} placeholder="Nome (ex.: Treino A — Peito e tríceps)" />
        <input value={r.descricao ?? ""} onChange={(e) => setR({ ...r, descricao: e.target.value })} className={`${inp} w-full`} placeholder="Descrição (opcional)" />

        <div className="space-y-2">
          {r.itens.map((it, idx) => {
            const ex = mapa.get(it.exId);
            const upd = (patch: Partial<typeof it>) => setR({ ...r, itens: r.itens.map((x, i) => (i === idx ? { ...x, ...patch } : x)) });
            return (
              <div key={`${it.exId}-${idx}`} className="rounded-2xl border border-zinc-800 bg-zinc-900/60 p-3">
                <div className="mb-2 flex items-center gap-2">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  {ex && <img src={ex.imagens[0]} alt="" className="h-9 w-10 rounded-lg bg-white object-contain" />}
                  <span className="line-clamp-1 flex-1 text-sm font-semibold text-zinc-100">{ex?.nome ?? it.exId}</span>
                  <Button size="icon" variant="ghost" onClick={() => mover(idx, -1)} aria-label="Subir"><ArrowUp className="h-4 w-4" /></Button>
                  <Button size="icon" variant="ghost" onClick={() => mover(idx, 1)} aria-label="Descer"><ArrowDown className="h-4 w-4" /></Button>
                  <Button size="icon" variant="ghost" onClick={() => setR({ ...r, itens: r.itens.filter((_, i) => i !== idx) })} aria-label="Remover"><Trash2 className="h-4 w-4" /></Button>
                </div>
                <div className="grid grid-cols-3 gap-2 text-[11px] text-zinc-500">
                  <label>Séries<input type="number" min={1} max={10} value={it.series} onChange={(e) => upd({ series: Math.max(1, Number(e.target.value) || 1) })} className={`${inp} mt-0.5 w-full`} /></label>
                  <label>Reps<input value={it.reps} onChange={(e) => upd({ reps: e.target.value })} className={`${inp} mt-0.5 w-full`} placeholder="8-12" /></label>
                  <label>Descanso (s)<input type="number" min={0} step={15} value={it.descanso} onChange={(e) => upd({ descanso: Math.max(0, Number(e.target.value) || 0) })} className={`${inp} mt-0.5 w-full`} /></label>
                </div>
              </div>
            );
          })}
          {r.itens.length === 0 && <p className="py-4 text-center text-sm text-zinc-500">Nenhum exercício ainda.</p>}
        </div>

        <Button variant="secondary" className="w-full" onClick={() => setPicker(true)}>
          <Plus className="h-4 w-4" /> Adicionar exercícios
        </Button>

        <div className="flex gap-2 border-t border-zinc-900 pt-4">
          <Button variant="ghost" className="flex-1" onClick={onCancel}>Cancelar</Button>
          <Button className="flex-1" onClick={() => onSave({ ...r, nome: r.nome.trim() || "Minha rotina" })}>Salvar rotina</Button>
        </div>
      </div>

      <ExercisePicker
        open={picker}
        onClose={() => setPicker(false)}
        exercicios={exercicios}
        selecionados={r.itens.map((i) => i.exId)}
        onPick={(ex) =>
          setR((at) =>
            at.itens.some((i) => i.exId === ex.id)
              ? { ...at, itens: at.itens.filter((i) => i.exId !== ex.id) }
              : { ...at, itens: [...at.itens, { exId: ex.id, series: 3, reps: ex.modalidade === "mobilidade" ? "30s" : "8-12", descanso: 90 }] }
          )
        }
      />
    </Modal>
  );
}
