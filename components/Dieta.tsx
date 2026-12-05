"use client";

import { dicasDieta, montarCardapio, opcaoEscolhida, type Metas, type PreferenciasDieta } from "@/lib/nutricao";
import type { DiaDieta, Perfil } from "@/lib/types";
import { fotoApp, fotoPrato } from "@/lib/fotosApp";
import { cn } from "@/lib/utils";
import { Beef, Check, Cookie, Droplets, Flame, Info, MessageCircle, Mic, Minus, Plus, Salad, SlidersHorizontal, Sparkles, Trash2 } from "lucide-react";
import { useMemo, useState, type Dispatch, type SetStateAction } from "react";
import { DietaQuestionario } from "./DietaQuestionario";
import { Card, Modal } from "./ui";
import { Foto, MetaChip, PhotoHero, RoundAction, SectionHeader } from "./premium";

interface Props {
  perfil: Perfil | null;
  metas: Metas | null;
  dia: DiaDieta;
  setDia: Dispatch<SetStateAction<DiaDieta>>;
  onAvaliar: () => void;
  pref: PreferenciasDieta | null;
  setPref: (p: PreferenciasDieta) => void;
  /** abre o registro rápido (texto, voz ou foto) */
  onRegistrar?: () => void;
  /** manda um pedido ao Personal (nutricionista) e abre a conversa */
  onConversar?: (texto: string) => void;
}

/** o que a pessoa quer ajustar; a refeição é opcional (sem ela = o dia todo) */
export interface AlvoAjuste {
  id?: string;
  nome?: string;
  titulo?: string;
  itens?: { nome: string; qtd: string }[];
  kcal?: number;
}

const MOTIVOS_REFEICAO = ["A porção é grande demais", "Prefiro comer menos de cada vez", "Não tenho fome nesse horário", "Quero algo mais leve ou mais fácil"];
const MOTIVOS_DIA = ["É comida demais no dia", "Não consigo fazer todas as refeições", "Prefiro menos refeições, mais leves", "Quero refeições mais rápidas de preparar"];

/** monta a mensagem que vai para o Personal; exportada para teste */
export function textoAjuste(alvo: AlvoAjuste, motivos: string[], obs: string): string {
  const oQue = alvo.id
    ? `${alvo.nome} (${alvo.id}) de hoje: "${alvo.titulo}"${alvo.kcal ? `, ${alvo.kcal} kcal` : ""}${alvo.itens?.length ? ` — ${alvo.itens.map((i) => `${i.nome} ${i.qtd}`).join(", ")}` : ""}`
    : "o cardápio do dia todo";
  const porque = [...motivos, obs.trim().slice(0, 400)].filter(Boolean).join("; ");
  return `AJUSTE DE QUANTIDADE: quero conversar sobre ${oQue}. ${porque ? `Motivo: ${porque}.` : "Acho que é comida demais para mim."} Como meu nutricionista, me explique em poucas frases o que dá para mudar sem perder o resultado e já ajuste o que fizer sentido.`;
}

function AjusteQuantidade({ alvo, onClose, onEnviar }: { alvo: AlvoAjuste | null; onClose: () => void; onEnviar: (t: string) => void }) {
  const [motivos, setMotivos] = useState<string[]>([]);
  const [obs, setObs] = useState("");
  const lista = alvo?.id ? MOTIVOS_REFEICAO : MOTIVOS_DIA;
  const fechar = () => {
    setMotivos([]);
    setObs("");
    onClose();
  };
  return (
    <Modal open={!!alvo} onClose={fechar} title={alvo?.id ? `Ajustar ${alvo.nome?.toLowerCase()}` : "Ajustar o cardápio"}>
      <div className="space-y-4 p-4 pb-[calc(1rem+env(safe-area-inset-bottom))]">
        <p className="text-sm text-zinc-300">
          Conte para o seu nutricionista o que está difícil. Ele explica o que dá para mudar e ajusta {alvo?.id ? "essa refeição" : "o cardápio"} para você.
        </p>
        <div className="space-y-2" role="group" aria-label="O que está difícil">
          {lista.map((m) => {
            const on = motivos.includes(m);
            return (
              <button
                key={m}
                aria-pressed={on}
                onClick={() => setMotivos((l) => (on ? l.filter((x) => x !== m) : [...l, m]))}
                className={cn("flex min-h-12 w-full items-center gap-3 rounded-2xl border px-4 text-left text-sm font-semibold transition", on ? "border-lime-400 bg-lime-400/10 text-white" : "border-zinc-800 bg-zinc-900 text-zinc-300")}
              >
                <span className={cn("grid h-5 w-5 shrink-0 place-items-center rounded-md border", on ? "border-lime-400 bg-lime-400 text-zinc-950" : "border-zinc-600")}>{on && <Check className="h-3.5 w-3.5" />}</span>
                {m}
              </button>
            );
          })}
        </div>
        <label className="block">
          <span className="text-xs font-semibold uppercase tracking-wider text-zinc-400">Quer explicar melhor? (opcional)</span>
          <textarea
            value={obs}
            onChange={(e) => setObs(e.target.value)}
            maxLength={400}
            rows={3}
            placeholder="Ex.: consigo comer no máximo metade desse arroz"
            className="mt-1.5 w-full resize-none rounded-2xl border border-zinc-800 bg-zinc-900 p-3 text-sm text-white placeholder:text-zinc-500 focus:border-lime-400 focus:outline-none"
          />
        </label>
        <button
          onClick={() => {
            if (!alvo) return;
            onEnviar(textoAjuste(alvo, motivos, obs));
            fechar();
          }}
          className="flex min-h-12 w-full items-center justify-center gap-2 rounded-full bg-lime-400 font-bold text-zinc-950 hover:bg-lime-300"
        >
          <MessageCircle className="h-4 w-4" /> Conversar com o nutricionista
        </button>
      </div>
    </Modal>
  );
}

export function Dieta({ perfil, metas, dia, setDia, onAvaliar, pref, setPref, onRegistrar, onConversar }: Props) {
  const [editando, setEditando] = useState(false);
  const [ajuste, setAjuste] = useState<AlvoAjuste | null>(null);
  const cardapio = useMemo(() => (metas ? montarCardapio(metas.kcal, pref ?? undefined) : []), [metas, pref]);

  if (!perfil || !metas) {
    return (
      <div className="space-y-4">
      <button onClick={onAvaliar} className="relative isolate flex min-h-[380px] w-full flex-col items-start justify-end gap-3 overflow-hidden rounded-[28px] border border-zinc-800/70 p-6 text-left">
        <Foto src={fotoApp("dieta_hero", 1000)} alt="" className="absolute inset-0 -z-10" />
        <span className="absolute inset-0 -z-10 bg-gradient-to-t from-zinc-950 via-zinc-950/70 to-zinc-950/10" />
        <Salad className="h-9 w-9 text-lime-400" />
        <span className="font-display text-2xl font-bold leading-tight text-white">Sua dieta começa pela avaliação</span>
        <span className="max-w-sm text-sm text-zinc-300">
          Com seu peso, altura, idade e objetivo, o app calcula suas calorias, a proteína do dia e monta um cardápio com comida de verdade.
        </span>
        <span className="mt-2 inline-flex items-center gap-2 rounded-full bg-lime-400 px-6 py-3 font-semibold text-zinc-950 shadow-[0_10px_36px_-10px] shadow-lime-400/70">
          <Sparkles className="h-4 w-4" /> Fazer avaliação
        </span>
      </button>
      {/* prévia do que a pessoa recebe (valores de exemplo) */}
      <section aria-label="Exemplo de plano" className="space-y-3 rounded-[22px] border border-zinc-800/80 bg-zinc-900/50 p-4">
        <p className="text-[11px] font-semibold uppercase tracking-wider text-zinc-400">Exemplo do que você recebe</p>
        <div className="flex items-end justify-between gap-2">
          <p className="font-display text-2xl font-bold tabular-nums text-white">2.240 <span className="text-sm font-semibold text-zinc-400">kcal por dia</span></p>
          <p className="text-xs text-zinc-400">homem, 90 kg, quer secar</p>
        </div>
        <div className="grid grid-cols-3 gap-2 text-center">
          {[["176 g", "Proteína", "text-lime-300"], ["244 g", "Carbo", "text-amber-300"], ["62 g", "Gordura", "text-sky-300"]].map(([v, l, c]) => (
            <div key={l} className="rounded-2xl bg-zinc-950/60 py-2">
              <p className={cn("font-display text-base font-bold", c)}>{v}</p>
              <p className="text-[10px] font-semibold uppercase tracking-wide text-zinc-400">{l}</p>
            </div>
          ))}
        </div>
        <div className="rounded-2xl bg-zinc-950/60 p-3 text-sm">
          <p className="font-semibold text-zinc-200">Almoço · ~650 kcal</p>
          <p className="text-xs text-zinc-400">Arroz, feijão, frango grelhado, legumes e azeite. Cada refeição tem opções para trocar.</p>
        </div>
      </section>
      </div>
    );
  }

  if (!pref || editando) {
    return (
      <DietaQuestionario
        inicial={pref}
        onCancelar={pref ? () => setEditando(false) : undefined}
        onSalvar={(p) => {
          setPref(p);
          setDia((d) => ({ ...d, feitas: [], variantes: {}, personalizadas: {}, extras: [] }));
          setEditando(false);
        }}
      />
    );
  }

  const copos = Math.round(metas.agua / 250);
  // a refeição montada pelo Personal (IA) entra como opção 0 da lista (regra única em opcaoEscolhida)
  const opcaoAtual = (r: (typeof cardapio)[number]) => {
    const { lista, v, op, pers } = opcaoEscolhida(r, dia);
    return { lista, v, op: op ?? r.opcoes[0], pers };
  };
  const consumidas = cardapio
    .filter((r) => dia.feitas.includes(r.id))
    .reduce((s, r) => s + opcaoAtual(r).op.kcal, 0) + (dia.extras ?? []).reduce((s, x) => s + x.kcal, 0);
  const extras = dia.extras ?? [];
  const pct = Math.min(100, (consumidas / metas.kcal) * 100);

  const toggleFeita = (id: string) =>
    setDia((d) => ({ ...d, feitas: d.feitas.includes(id) ? d.feitas.filter((x) => x !== id) : [...d.feitas, id] }));

  return (
    <div className="space-y-7">
      {/* Resumo do dia — hero com foto */}
      <PhotoHero foto={fotoApp("dieta_hero", 1000)} altura="min-h-[330px]" className="grid">
        <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-lime-400">Plano alimentar de hoje</p>
        <h1 className="mt-1 text-3xl font-bold leading-tight text-white">Comida de verdade, na medida certa</h1>
        <div className="mt-3 flex flex-wrap items-end justify-between gap-2">
          <p className="font-display text-3xl font-bold tabular-nums text-white">
            {consumidas.toLocaleString("pt-BR")} <span className="text-base font-semibold text-zinc-400">/ {metas.kcal.toLocaleString("pt-BR")} kcal</span>
          </p>
          <span className="rounded-full bg-white/10 px-3 py-1 text-xs font-semibold text-zinc-200 backdrop-blur">
            {dia.feitas.length}/{cardapio.length} refeições{extras.length ? ` + ${extras.length} extra${extras.length > 1 ? "s" : ""}` : ""}
          </span>
        </div>
        <div className="mt-3 h-2.5 overflow-hidden rounded-full bg-white/10">
          <div className="h-full rounded-full bg-lime-400 transition-all" style={{ width: `${pct}%` }} />
        </div>
      </PhotoHero>

      {onRegistrar && (
        <button onClick={onRegistrar} className="flex min-h-12 w-full items-center justify-center gap-2 rounded-full bg-lime-400 font-bold text-zinc-950 shadow-[0_10px_30px_-12px] shadow-lime-400/70 transition hover:bg-lime-300 active:scale-[0.99]">
          <Mic className="h-4 w-4" /> Registrar o que comi (texto, voz ou foto)
        </button>
      )}

      {extras.length > 0 && (
        <section aria-label="Fora do cardápio" className="space-y-2">
          <div className="flex items-baseline justify-between gap-2">
            <h2 className="text-lg font-bold text-white">Fora do cardápio</h2>
            <p className="text-xs text-zinc-400">já soma no total de hoje</p>
          </div>
          <ul className="space-y-2">
            {extras.map((x) => (
              <li key={x.id} className="flex items-center gap-3 rounded-[22px] border border-zinc-800/80 bg-zinc-900/70 p-3">
                <span className="grid h-10 w-10 shrink-0 place-items-center rounded-2xl bg-amber-400/15 text-amber-300" aria-hidden>
                  <Cookie className="h-5 w-5" />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="text-[11px] font-semibold uppercase tracking-wide text-amber-300">{x.rotulo}</p>
                  <p className="truncate text-sm font-semibold text-zinc-100">{x.titulo}</p>
                  <p className="text-xs text-zinc-400 tabular-nums">
                    {x.kcal} kcal · {x.proteina} g de proteína
                  </p>
                </div>
                <button
                  type="button"
                  aria-label={`Apagar ${x.rotulo}: ${x.titulo}`}
                  onClick={() => setDia((d) => ({ ...d, extras: (d.extras ?? []).filter((e) => e.id !== x.id) }))}
                  className="grid h-10 w-10 shrink-0 place-items-center rounded-full text-zinc-400 transition hover:bg-zinc-800 hover:text-red-300"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </li>
            ))}
          </ul>
        </section>
      )}

      {/* Macros */}
      <section className="space-y-3">
        <div className="grid grid-cols-3 gap-2">
          {[
            { label: "Proteína", v: metas.proteina, cor: "text-lime-300" },
            { label: "Carboidrato", v: metas.carbo, cor: "text-amber-300" },
            { label: "Gordura", v: metas.gordura, cor: "text-sky-300" }
          ].map((m) => (
            <div key={m.label} className="rounded-[22px] border border-zinc-800/80 bg-zinc-900/70 px-2 py-3.5 text-center">
              <p className={cn("font-display text-xl font-bold tabular-nums", m.cor)}>{m.v} g</p>
              <p className="text-[10px] font-semibold uppercase text-zinc-400 min-[360px]:text-[11px] min-[360px]:tracking-wide">{m.label}</p>
            </div>
          ))}
        </div>
        <p className="flex gap-2 text-xs text-zinc-400">
          <Info className="mt-0.5 h-3.5 w-3.5 shrink-0" />
          Você gasta cerca de {metas.gasto.toLocaleString("pt-BR")} kcal por dia. {metas.estrategia} Todos os valores são estimativas: o que confirma se estão certos é a média semanal do seu peso, e o Personal ajusta a partir dela. Em caso de doença, gestação ou uso de medicamentos, valide com um profissional.
        </p>
        <button onClick={() => setEditando(true)} className="inline-flex items-center gap-1.5 rounded-full border border-zinc-800 px-3.5 py-1.5 text-xs font-semibold text-zinc-300 transition hover:border-zinc-600 hover:text-white">
          <SlidersHorizontal className="h-3.5 w-3.5 text-lime-400" /> Mudar preferências da dieta
        </button>
      </section>

      {/* Água */}
      <section className="rounded-[22px] border border-zinc-800/80 bg-zinc-900/70 p-4">
        <div className="mb-3 flex items-center justify-between">
          <h3 className="flex items-center gap-2 font-display font-bold text-white">
            <span className="grid h-8 w-8 place-items-center rounded-full bg-sky-400/15"><Droplets className="h-4 w-4 text-sky-400" /></span> Água
          </h3>
          <span className="text-sm font-semibold tabular-nums text-zinc-300">
            {(dia.agua * 0.25).toLocaleString("pt-BR")} / {(metas.agua / 1000).toLocaleString("pt-BR")} L
          </span>
        </div>
        <div className="flex items-center gap-2">
          <RoundAction aria-label="Tirar um copo" onClick={() => setDia((d) => ({ ...d, agua: Math.max(0, d.agua - 1) }))}>
            <Minus className="h-4 w-4" />
          </RoundAction>
          <div className="flex flex-1 flex-wrap gap-1">
            {Array.from({ length: copos }, (_, i) => (
              <span key={i} className={cn("h-7 flex-1 rounded-full transition", i < dia.agua ? "bg-sky-400" : "bg-zinc-800")} style={{ minWidth: 10 }} />
            ))}
          </div>
          <RoundAction tom="lime" aria-label="Adicionar um copo" onClick={() => setDia((d) => ({ ...d, agua: d.agua + 1 }))}>
            <Plus className="h-4 w-4" />
          </RoundAction>
        </div>
        <p className="mt-2 text-xs text-zinc-400">Cada toque = 1 copo de 250 ml</p>
      </section>

      {/* Refeições */}
      <section className="space-y-3">
        <SectionHeader titulo="Refeições de hoje" />
        {onConversar && (
          <button onClick={() => setAjuste({})} className="flex min-h-[56px] w-full items-center gap-3 rounded-2xl border border-dashed border-zinc-700 px-3.5 py-2.5 text-left transition hover:border-lime-400/60">
            <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-lime-400/10 text-lime-400"><MessageCircle className="h-4 w-4" /></span>
            <span className="min-w-0 flex-1">
              <span className="block text-sm font-semibold text-white">Comida demais pra você?</span>
              <span className="block text-xs text-zinc-400">Converse com o nutricionista e ajuste as quantidades</span>
            </span>
          </button>
        )}
        {cardapio.map((r) => {
          const { lista, v, op, pers } = opcaoAtual(r);
          const temPers = !!dia.personalizadas?.[r.id];
          const feita = dia.feitas.includes(r.id);
          return (
            <article key={r.id} className={cn("overflow-hidden rounded-[22px] border transition", feita ? "border-lime-400 bg-lime-400/10" : "border-zinc-800/80 bg-zinc-900/70")}>
              <div className="flex items-stretch">
                <Foto src={fotoPrato(op.titulo, op.itens.map((i) => i.nome), 400)} vazio alt={op.titulo} className="min-h-[112px] w-[38%] shrink-0 sm:w-40" />
                <div className="flex min-w-0 flex-1 items-center gap-3 p-4">
                  <div className="min-w-0 flex-1 space-y-1">
                    <p className="text-[11px] font-semibold uppercase tracking-wide text-zinc-400">{r.hora}</p>
                    <p className="font-display text-base font-bold leading-snug text-white">{r.nome}</p>
                    <p className="text-xs leading-snug text-zinc-400">{op.titulo}</p>
                    {pers && <p className="text-[11px] font-semibold text-lime-300">Montada pelo seu Personal</p>}
                    <div className="flex flex-wrap gap-x-3 gap-y-1 pt-0.5">
                      <MetaChip icon={<Flame />}>{op.kcal} kcal</MetaChip>
                      <MetaChip icon={<Beef />}>{op.proteina} g prot.</MetaChip>
                    </div>
                  </div>
                  <button
                    onClick={() => toggleFeita(r.id)}
                    aria-label={feita ? "Desmarcar refeição" : "Marcar refeição como feita"}
                    aria-pressed={feita}
                    className={cn(
                      "grid h-10 w-10 shrink-0 place-items-center rounded-full border-2 transition active:scale-95",
                      feita ? "border-lime-400 bg-lime-400 text-zinc-950 shadow-[0_0_24px_-6px] shadow-lime-400/60" : "border-zinc-700 text-zinc-500 hover:border-zinc-500"
                    )}
                  >
                    <Check className="h-5 w-5" strokeWidth={3} />
                  </button>
                </div>
              </div>

              <div className="border-t border-zinc-800/80 p-4 pt-3">
                <ul className="space-y-1 text-sm">
                  {op.itens.map((it) => (
                    <li key={it.nome} className="flex justify-between gap-3 text-zinc-300">
                      <span>{it.nome}</span>
                      <span className="shrink-0 tabular-nums text-zinc-400">{it.qtd}</span>
                    </li>
                  ))}
                  {op.livre && <li className="text-xs text-lime-300/80">+ {op.livre}</li>}
                </ul>
                <div className="mt-3 flex flex-wrap gap-1.5">
                  {lista.map((o, i) => (
                    <button
                      key={`${i}-${o.titulo}`}
                      onClick={() => setDia((d) => ({ ...d, variantes: { ...d.variantes, [r.id]: i } }))}
                      className={cn(
                        "rounded-full px-3 py-1.5 text-xs font-semibold transition",
                        i === v ? "bg-lime-400 text-zinc-950" : "border border-zinc-800 text-zinc-400 hover:border-zinc-600 hover:text-zinc-200"
                      )}
                    >
                      {temPers && i === 0 ? `Personal: ${o.titulo}` : o.titulo}
                    </button>
                  ))}
                </div>
                {onConversar && !feita && (
                  <button
                    onClick={() => setAjuste({ id: r.id, nome: r.nome, titulo: op.titulo, itens: op.itens.map((i) => ({ nome: i.nome, qtd: i.qtd })), kcal: op.kcal })}
                    className="mt-3 flex min-h-11 items-center gap-2 rounded-full px-1 text-sm font-semibold text-lime-300 hover:text-lime-200"
                  >
                    <MessageCircle className="h-4 w-4" /> Muito pra mim? Ajustar com o nutricionista
                  </button>
                )}
              </div>
            </article>
          );
        })}
      </section>

      {onConversar && <AjusteQuantidade alvo={ajuste} onClose={() => setAjuste(null)} onEnviar={onConversar} />}

      <Card className="rounded-[22px] border-zinc-800/80 bg-zinc-900/70 p-4">
        <h3 className="mb-3 font-display font-bold text-white">Regras de ouro para perder gordura</h3>
        <ul className="space-y-2 text-sm text-zinc-300">
          {dicasDieta.map((d) => (
            <li key={d} className="flex gap-2">
              <Check className="mt-0.5 h-4 w-4 shrink-0 text-lime-400" />
              {d}
            </li>
          ))}
        </ul>
        <p className="mt-4 text-xs text-zinc-400">
          Os valores são estimativas para pessoas saudáveis. Se você tem alguma condição de saúde, está grávida ou usa medicação, valide o
          plano com um nutricionista.
        </p>
      </Card>
    </div>
  );
}
