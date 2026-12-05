"use client";

import { recomendar, type Recomendacao } from "@/lib/perfil";
import { aplicarAgenda } from "@/lib/agenda";
import { modelos } from "@/lib/planos";
import type { Exercicio, Perfil, Rotina, Sessao } from "@/lib/types";
import { cn, fmtData, uid, nomeLegivel } from "@/lib/utils";
import { fotoApp, fotoTreino } from "@/lib/fotosApp";
import { duracaoRotina, intensidadeRotina, musculosDaRotina } from "@/lib/musculos";
import { ArrowDown, ArrowUp, BarChart3, CalendarDays, ClipboardList, Clock, Copy, Dumbbell, History, Lightbulb, Pencil, Plus, RefreshCw, Trash2, Zap } from "lucide-react";
import { useCallback, useMemo, useState, type Dispatch, type SetStateAction } from "react";
import { BodyMap } from "./BodyMap";
import { FaixaSemana, OrganizarSemana, type ItemAgenda } from "./Calendario";
import { ExercisePicker } from "./ExercisePicker";
import { TreinoDetalhe } from "./TreinoDetalhe";
import { SetaRedonda } from "./Inicio";
import { Button, Empty, Modal } from "./ui";
import { Carrossel, Foto, MetaChip, PhotoHero, PhotoRowCard, PillTabs, PlayIcon, SectionHeader } from "./premium";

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
  /** plano já com os dias que a pessoa escolheu (calendário) */
  rec?: (Recomendacao & { agenda: ItemAgenda[] }) | null;
  agendaPersonalizada?: boolean;
  onMoverTreino?: (slot: number, dia: string) => void;
  onRestaurarAgenda?: () => void;
}

const diaHoje = ["Dom", "Seg", "Ter", "Qua", "Qui", "Sex", "Sáb"][new Date().getDay()];

export function Treinos({ mapa, exercicios, rotinas, setRotinas, historico, onIniciar, onOpen, perfil, onAvaliar, rec: recProp, agendaPersonalizada, onMoverTreino, onRestaurarAgenda }: Props) {
  const [organizando, setOrganizando] = useState(false);
  const [editando, setEditando] = useState<Rotina | null>(null);
  const [aberta, setAberta] = useState<Rotina | null>(null);
  const fecharDetalhe = useCallback(() => setAberta(null), []);
  const rec = useMemo(() => recProp ?? (perfil ? aplicarAgenda(recomendar(perfil), null) : null), [recProp, perfil]);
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

  /** equipamento que a rotina pede, curto para caber no card */
  const equipDe = (r: Rotina) => {
    const curto: Record<string, string> = { other: "barra/paralela", dumbbell: "halteres", barbell: "barra", machine: "máquina", cable: "polia", kettlebells: "kettlebell", bands: "elástico", "e-z curl bar": "barra W" };
    const l = [...new Set(r.itens.map((i) => mapa.get(i.exId)?.equipamentoKey).filter(Boolean) as string[])].filter((k) => k !== "body only" && k !== "none");
    if (!l.length) return "sem equipamento";
    const nomes = l.map((k) => curto[k] ?? k);
    return nomes.length > 1 ? `${nomes[0]} +${nomes.length - 1}` : nomes[0];
  };

  const RotinaCard = ({ r, recomendado }: { r: Rotina; recomendado?: boolean }) => {
    const quando = ultimaVez(r);
    const mus = musculosDaRotina(r, mapa);
    const capa = fotoTreino(r, mapa, 500) ?? r.itens.map((i) => mapa.get(i.exId)?.imagens[0]).find(Boolean);
    return (
      <PhotoRowCard
        foto={capa}
        titulo={r.nome}
        subtitulo={mus.resumo}
        onClick={() => setAberta(r)}
        direita={<SetaRedonda />}
        metas={
          <>
            {recomendado && <span className="rounded-full bg-lime-400 px-2 py-0.5 text-[11px] font-bold text-zinc-950">Recomendado</span>}
            <MetaChip icon={<Clock />}>{duracaoRotina(r)} min</MetaChip>
            <MetaChip icon={<BarChart3 />}>{intensidadeRotina(r, mapa)}</MetaChip>
            <MetaChip icon={<Dumbbell />}>{r.itens.length} exerc. · {equipDe(r)}</MetaChip>
            {quando && <MetaChip icon={<History />}>{quando}</MetaChip>}
          </>
        }
      />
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

  const filtros = [
    { id: "todos", label: "Todos" },
    { id: "musculacao", label: "Força" },
    { id: "calistenia", label: "Calistenia" },
    { id: "mobilidade", label: "Mobilidade" },
    { id: "cardio", label: "Cardio" }
  ] as const;
  const biblioteca = [...modelos]
    .filter((r) => filtroMod === "todos" || modalidadeDe(r, mapa) === filtroMod)
    .sort((a, b) => Number(rec?.rotinas.includes(b) ?? 0) - Number(rec?.rotinas.includes(a) ?? 0));

  return (
    <div className="space-y-8">
      <header>
        <h1 className="text-3xl font-bold text-white">Seus treinos</h1>
        <p className="mt-1 text-sm text-zinc-400">Plano do seu nível, suas rotinas e programas prontos.</p>
      </header>

      {perfil && rec ? (
        <section className="space-y-4">
          {treinoHoje ? (
            <PhotoHero foto={fotoTreino(treinoHoje.rotina, mapa, 1000)} altura="min-h-[280px]" className="grid">
              <span className="w-fit rounded-full bg-lime-400 px-2.5 py-0.5 text-[11px] font-bold text-zinc-950">Hoje · {diaHoje}</span>
              <h2 className="mt-2 text-2xl font-bold leading-tight text-white">{treinoHoje.rotina.nome}</h2>
              <p className="mt-1 line-clamp-2 text-sm text-zinc-300">{musculosDaRotina(treinoHoje.rotina, mapa).resumo}</p>
              <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1">
                <MetaChip icon={<Clock />}>{duracaoRotina(treinoHoje.rotina)} min</MetaChip>
                <MetaChip icon={<BarChart3 />}>{intensidadeRotina(treinoHoje.rotina, mapa)}</MetaChip>
                <MetaChip icon={<Dumbbell />}>{treinoHoje.rotina.itens.length} exercícios</MetaChip>
              </div>
              <button
                onClick={() => setAberta(treinoHoje.rotina)}
                className="mt-4 inline-flex w-fit items-center gap-2.5 rounded-full bg-lime-400 py-2 pl-2 pr-5 text-sm font-semibold text-zinc-950 shadow-[0_10px_36px_-10px] shadow-lime-400/70 transition hover:bg-lime-300"
              >
                <span className="grid h-8 w-8 place-items-center rounded-full bg-zinc-950 text-lime-400"><PlayIcon className="h-4 w-4" /></span>
                Ver treino de hoje
              </button>
            </PhotoHero>
          ) : (
            <div className="flex items-center gap-3 rounded-[22px] border border-zinc-800/80 bg-zinc-900/70 p-4">
              <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-lime-400/15 text-lime-400"><CalendarDays className="h-5 w-5" /></span>
              <p className="text-sm text-zinc-300">
                Hoje ({diaHoje}) é dia de <b className="text-white">descanso</b> no seu plano. Se quiser treinar mesmo assim, escolha uma rotina abaixo.
              </p>
            </div>
          )}

          <div className="flex items-end justify-between gap-3">
            <div className="min-w-0">
              <h2 className="text-xl font-bold text-white">Plano da semana</h2>
              <p className="text-sm text-zinc-400">{perfil.nivel} · {perfil.dias} treinos por semana</p>
            </div>
            <button onClick={onAvaliar} className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-zinc-800 px-3 py-1.5 text-xs font-semibold text-zinc-300 transition hover:border-zinc-600 hover:text-white">
              <RefreshCw className="h-3.5 w-3.5" /> Refazer avaliação
            </button>
          </div>

          {onMoverTreino && <FaixaSemana agenda={rec.agenda} historico={historico} onOrganizar={() => setOrganizando(true)} />}
          {onMoverTreino && (
            <OrganizarSemana
              open={organizando}
              onClose={() => setOrganizando(false)}
              agenda={rec.agenda}
              personalizada={!!agendaPersonalizada}
              onMover={onMoverTreino}
              onRestaurar={() => onRestaurarAgenda?.()}
            />
          )}

          <Carrossel>
            {rec.agenda.map((a) => {
              const mus = musculosDaRotina(a.rotina, mapa);
              const ehHoje = a.dia === diaHoje;
              return (
                <button
                  key={a.dia}
                  onClick={() => setAberta(a.rotina)}
                  className={cn(
                    "flex w-36 shrink-0 flex-col overflow-hidden rounded-[22px] border text-left transition sm:w-40",
                    ehHoje ? "border-lime-400 bg-lime-400/10" : "border-zinc-800/80 bg-zinc-900/70 hover:border-zinc-700"
                  )}
                >
                  <div className="relative h-24 w-full">
                    <Foto src={fotoTreino(a.rotina, mapa, 400)} alt="" className="foto-ex absolute inset-0" />
                    <div className="absolute inset-0 bg-gradient-to-t from-zinc-950/90 to-transparent" />
                    <span className={cn("absolute left-2.5 top-2.5 rounded-full px-2 py-0.5 text-[11px] font-bold", ehHoje ? "bg-lime-400 text-zinc-950" : "bg-black/60 text-white backdrop-blur")}>
                      {a.dia}{ehHoje ? " · hoje" : ""}
                    </span>
                    <BodyMap compacto lado="frente" primarios={mus.primarios} secundarios={mus.secundarios} className="absolute bottom-1.5 right-2 w-7" />
                  </div>
                  <div className="space-y-0.5 p-3">
                    <p className="line-clamp-2 text-[11px] font-semibold uppercase tracking-wide text-lime-400">{mus.resumo}</p>
                    <p className="font-display text-sm font-bold leading-snug text-white">{a.rotina.nome}</p>
                  </div>
                </button>
              );
            })}
          </Carrossel>

          {rec.dicas.length > 0 && (
            <ul className="space-y-2 rounded-[22px] border border-zinc-800/80 bg-zinc-900/70 p-4 text-sm text-zinc-300">
              {rec.dicas.map((d) => (
                <li key={d} className="flex gap-2.5">
                  <Lightbulb className="mt-0.5 h-4 w-4 shrink-0 text-lime-400" />
                  {d}
                </li>
              ))}
            </ul>
          )}
        </section>
      ) : (
        <PhotoRowCard
          foto={fotoApp("onboarding", 400)}
          titulo="Comece aqui: descubra seu nível"
          subtitulo="Avaliação rápida (1 min) ou completa (3 min)."
          onClick={onAvaliar}
          direita={<SetaRedonda tom="lime" />}
        />
      )}

      <div className="grid grid-cols-2 gap-3">
        <button
          onClick={() => onIniciar(null)}
          className={cn(
            "flex flex-col gap-3 rounded-[22px] border p-4 text-left transition active:scale-[0.98]",
            // sem avaliação, o destaque principal é a avaliação (acima); treino livre vira opção secundária
            perfil ? "border-lime-400 bg-lime-400 text-zinc-950 shadow-[0_10px_30px_-12px] shadow-lime-400/70" : "border-zinc-800/80 bg-zinc-900/70 text-white hover:border-zinc-700"
          )}
        >
          <Zap className={cn("h-6 w-6", !perfil && "text-lime-400")} />
          <span>
            <span className="block font-display font-bold">Treino livre</span>
            <span className={cn("text-xs", perfil ? "text-zinc-950/70" : "text-zinc-400")}>Comece agora e adicione exercícios no caminho.</span>
          </span>
        </button>
        <button
          onClick={() => setEditando({ id: uid(), nome: "Minha rotina", itens: [] })}
          className="flex flex-col gap-3 rounded-[22px] border border-zinc-800/80 bg-zinc-900/70 p-4 text-left transition hover:border-zinc-700 active:scale-[0.98]"
        >
          <Plus className="h-6 w-6 text-lime-400" />
          <span>
            <span className="block font-display font-bold text-white">Criar rotina</span>
            <span className="text-xs text-zinc-400">Monte seu treino A/B/C com séries, reps e descanso.</span>
          </span>
        </button>
      </div>

      <section className="space-y-3">
        <SectionHeader titulo="Minhas rotinas" />
        {minhas.length === 0 ? (
          <Empty icon={<ClipboardList className="h-8 w-8" />} title="Você ainda não tem rotinas">
            Crie uma do zero ou personalize um dos modelos abaixo.
          </Empty>
        ) : (
          <div className="grid gap-3 md:grid-cols-2">
            {minhas.map((r) => <RotinaCard key={r.id} r={r} />)}
          </div>
        )}
      </section>

      <section className="space-y-3">
        <div>
          <h2 className="text-xl font-bold text-white">Biblioteca de treinos</h2>
          <p className="mt-0.5 text-sm text-zinc-400">Programas prontos para os seus objetivos. Use como estão ou personalize.</p>
          <p className="mt-1.5 text-xs text-zinc-400">
            Intensidade: <b className="font-semibold text-zinc-400">Leve</b> = exercícios simples e descanso longo, bom para começar ·{" "}
            <b className="font-semibold text-zinc-400">Moderado</b> = mais séries ou exercícios intermediários ·{" "}
            <b className="font-semibold text-zinc-400">Intenso</b> = exercícios avançados, muito volume ou pouco descanso.
          </p>
        </div>
        <PillTabs opcoes={[...filtros]} valor={filtroMod} onChange={setFiltroMod} />
        <div className="grid gap-3 md:grid-cols-2">
          {biblioteca.map((r) => (
            <RotinaCard key={r.id} r={r} recomendado={rec?.rotinas.includes(r)} />
          ))}
        </div>
        {biblioteca.length === 0 && <p className="py-6 text-center text-sm text-zinc-400">Nenhum programa nesta categoria ainda.</p>}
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
                  {ex && <img src={ex.imagens[0]} alt="" className={ex.ilustrado ? "h-9 w-10 rounded-lg bg-zinc-900 object-contain" : "h-9 w-10 rounded-lg bg-white object-contain"} />}
                  <span className="line-clamp-1 flex-1 text-sm font-semibold text-zinc-100">{ex?.nome ?? nomeLegivel(it.exId)}</span>
                  <Button size="icon" variant="ghost" onClick={() => mover(idx, -1)} aria-label="Subir"><ArrowUp className="h-4 w-4" /></Button>
                  <Button size="icon" variant="ghost" onClick={() => mover(idx, 1)} aria-label="Descer"><ArrowDown className="h-4 w-4" /></Button>
                  <Button size="icon" variant="ghost" onClick={() => setR({ ...r, itens: r.itens.filter((_, i) => i !== idx) })} aria-label="Remover"><Trash2 className="h-4 w-4" /></Button>
                </div>
                <div className="grid grid-cols-3 gap-2 text-[11px] text-zinc-400">
                  <label>Séries<input type="number" min={1} max={10} value={it.series} onChange={(e) => upd({ series: Math.max(1, Number(e.target.value) || 1) })} className={`${inp} mt-0.5 w-full`} /></label>
                  <label>Reps<input value={it.reps} onChange={(e) => upd({ reps: e.target.value })} className={`${inp} mt-0.5 w-full`} placeholder="8-12" /></label>
                  <label>Descanso (s)<input type="number" min={0} step={15} value={it.descanso} onChange={(e) => upd({ descanso: Math.max(0, Number(e.target.value) || 0) })} className={`${inp} mt-0.5 w-full`} /></label>
                </div>
              </div>
            );
          })}
          {r.itens.length === 0 && <p className="py-4 text-center text-sm text-zinc-400">Nenhum exercício ainda.</p>}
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
