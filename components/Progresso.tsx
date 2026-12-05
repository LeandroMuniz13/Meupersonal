"use client";

import { muscleLabels } from "@/lib/i18n";
import type { Exercicio, MuscleKey, Sessao } from "@/lib/types";
import { fmtData, fmtDuracao, inicioSemana, nomeLegivel } from "@/lib/utils";
import { BarChart3, ChevronDown, Dumbbell, Flame, Medal, Timer, Trash2 } from "lucide-react";
import { useMemo, useState, type Dispatch, type SetStateAction } from "react";
import { BodyMap } from "./BodyMap";
import { Button, Card, Empty } from "./ui";

interface Props {
  mapa: Map<string, Exercicio>;
  historico: Sessao[];
  setHistorico: Dispatch<SetStateAction<Sessao[]>>;
  onOpen: (id: string) => void;
}

const SEMANA = 7 * 24 * 3600 * 1000;

export function Progresso({ mapa, historico, setHistorico, onOpen }: Props) {
  const [aberta, setAberta] = useState<string | null>(null);

  const stats = useMemo(() => {
    const agora = new Date();
    const semanaAtual = inicioSemana(agora).getTime();
    let series = 0;
    let volume = 0;
    let minutos = 0;
    const heat: Partial<Record<MuscleKey, number>> = {};
    const prs = new Map<string, { carga: number; reps: number; data: string }>();

    for (const s of historico) {
      minutos += Math.max(0, (new Date(s.fim ?? s.inicio).getTime() - new Date(s.inicio).getTime()) / 60000);
      const recente = Date.now() - new Date(s.inicio).getTime() < SEMANA;
      for (const e of s.exercicios) {
        const ex = mapa.get(e.exId);
        for (const sr of e.series.filter((x) => x.feita)) {
          series++;
          volume += sr.reps * sr.carga;
          const pr = prs.get(e.exId);
          if (!pr || sr.carga > pr.carga || (sr.carga === pr.carga && sr.reps > pr.reps)) prs.set(e.exId, { carga: sr.carga, reps: sr.reps, data: s.inicio });
          if (recente && ex) {
            ex.primarios.forEach((m) => (heat[m] = (heat[m] ?? 0) + 1));
            ex.secundarios.forEach((m) => (heat[m] = (heat[m] ?? 0) + 0.5));
          }
        }
      }
    }
    const max = Math.max(1, ...Object.values(heat).map((v) => v ?? 0));
    (Object.keys(heat) as MuscleKey[]).forEach((m) => (heat[m] = (heat[m] ?? 0) / max));

    // Treinos por semana (8 semanas)
    const semanas = Array.from({ length: 8 }, (_, i) => {
      const ini = semanaAtual - (7 - i) * SEMANA;
      const n = historico.filter((s) => {
        const t = new Date(s.inicio).getTime();
        return t >= ini && t < ini + SEMANA;
      }).length;
      return { ini, n };
    });

    // Sequência de semanas com pelo menos 1 treino
    let seq = 0;
    for (let i = semanas.length - 1; i >= 0; i--) {
      if (semanas[i].n > 0) seq++;
      else if (i === semanas.length - 1) continue;
      else break;
    }

    const topMusculos = (Object.entries(heat) as [MuscleKey, number][]).sort((a, b) => b[1] - a[1]).slice(0, 5);
    const esquecidos = (["chest", "lats", "quadriceps", "hamstrings", "shoulders", "glutes", "abdominals", "biceps", "triceps", "calves"] as MuscleKey[]).filter((m) => !heat[m]);

    return { series, volume, minutos, heat, prs, semanas, seq, semanaN: semanas[7].n, topMusculos, esquecidos };
  }, [historico, mapa]);

  if (historico.length === 0) {
    return (
      <div className="space-y-4">
        <Empty icon={<BarChart3 className="h-10 w-10" />} title="Seu progresso aparece aqui">
          Finalize seu primeiro treino na aba Treinos para ver estatísticas, recordes e o mapa dos músculos trabalhados.
        </Empty>
        {/* prévia com dados de exemplo */}
        <section aria-label="Exemplo de progresso" className="space-y-3 rounded-[22px] border border-zinc-800/80 bg-zinc-900/50 p-4">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-zinc-400">Exemplo depois de algumas semanas</p>
          <div className="grid grid-cols-3 gap-2 text-center">
            {[["12", "treinos"], ["−2,4 kg", "em 6 semanas"], ["3", "recordes"]].map(([v, l]) => (
              <div key={l} className="rounded-2xl bg-zinc-950/60 py-2">
                <p className="font-display text-base font-bold text-white">{v}</p>
                <p className="text-[10px] font-semibold uppercase tracking-wide text-zinc-400">{l}</p>
              </div>
            ))}
          </div>
          <div>
            <p className="mb-2 text-xs text-zinc-400">Treinos por semana</p>
            <div className="flex h-16 items-end gap-1.5" aria-hidden>
              {[1, 2, 2, 3, 2, 3, 4, 3].map((n, i) => (
                <div key={i} className="flex-1 rounded-t-md bg-lime-400/70" style={{ height: `${(n / 4) * 100}%` }} />
              ))}
            </div>
          </div>
          <p className="text-xs text-zinc-400">O ritmo do peso usa a tendência de várias pesagens, não uma pesagem isolada.</p>
        </section>
      </div>
    );
  }

  const maxSemana = Math.max(1, ...stats.semanas.map((s) => s.n));

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        {[
          { icon: <Dumbbell className="h-5 w-5" />, label: "Treinos", valor: historico.length },
          { icon: <Flame className="h-5 w-5" />, label: "Semanas seguidas", valor: stats.seq },
          { icon: <BarChart3 className="h-5 w-5" />, label: "Séries feitas", valor: stats.series },
          { icon: <Timer className="h-5 w-5" />, label: "Horas treinadas", valor: (stats.minutos / 60).toFixed(1) }
        ].map((m) => (
          <Card key={m.label} className="p-4">
            <div className="mb-2 text-lime-300">{m.icon}</div>
            <p className="text-2xl font-black text-white">{m.valor}</p>
            <p className="text-[11px] font-semibold uppercase tracking-wider text-zinc-400">{m.label}</p>
          </Card>
        ))}
      </div>

      <div className="grid gap-5 lg:grid-cols-2">
        <Card className="p-4">
          <h3 className="mb-1 font-bold text-zinc-100">Músculos trabalhados (últimos 7 dias)</h3>
          <p className="mb-3 text-xs text-zinc-400">Quanto mais vermelho, mais séries.</p>
          <BodyMap heat={stats.heat} className="mx-auto max-w-sm" />
          {stats.esquecidos.length > 0 && (
            <p className="mt-3 text-xs text-amber-300/90">
              Sem estímulo esta semana: {stats.esquecidos.map((m) => muscleLabels[m]).join(", ")}
            </p>
          )}
        </Card>

        <div className="space-y-5">
          <Card className="p-4">
            <h3 className="mb-3 font-bold text-zinc-100">Treinos por semana</h3>
            <div className="flex h-36 items-end gap-2">
              {stats.semanas.map((s, i) => (
                <div key={s.ini} className="flex flex-1 flex-col items-center gap-1">
                  <span className="text-xs font-bold text-zinc-300">{s.n || ""}</span>
                  <div
                    className={`w-full rounded-t-lg ${i === 7 ? "bg-lime-400" : "bg-zinc-700"}`}
                    style={{ height: `${(s.n / maxSemana) * 100}%`, minHeight: s.n ? 6 : 2 }}
                  />
                  <span className="text-[11px] text-zinc-400">
                    {new Date(s.ini).toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit" })}
                  </span>
                </div>
              ))}
            </div>
          </Card>

          <Card className="p-4">
            <h3 className="mb-3 flex items-center gap-2 font-bold text-zinc-100"><Medal className="h-4 w-4 text-amber-400" /> Recordes pessoais</h3>
            <div className="space-y-1.5">
              {[...stats.prs.entries()]
                .sort((a, b) => b[1].data.localeCompare(a[1].data))
                .slice(0, 8)
                .map(([exId, pr]) => (
                  <button key={exId} onClick={() => onOpen(exId)} className="flex w-full items-center justify-between gap-2 rounded-xl bg-zinc-950/60 px-3 py-2 text-left hover:bg-zinc-800">
                    <span className="line-clamp-1 text-sm text-zinc-200">{mapa.get(exId)?.nome ?? nomeLegivel(exId)}</span>
                    <span className="shrink-0 text-sm font-black tabular-nums text-amber-300">
                      {pr.carga ? `${pr.carga} kg × ${pr.reps}` : `${pr.reps} reps`}
                    </span>
                  </button>
                ))}
            </div>
          </Card>
        </div>
      </div>

      <section>
        <h3 className="mb-3 font-bold text-zinc-100">Histórico</h3>
        <div className="space-y-2">
          {historico.map((s) => {
            const feitas = s.exercicios.reduce((a, e) => a + e.series.filter((x) => x.feita).length, 0);
            const vol = s.exercicios.reduce((a, e) => a + e.series.filter((x) => x.feita).reduce((b, x) => b + x.reps * x.carga, 0), 0);
            const open = aberta === s.id;
            return (
              <div key={s.id} className="rounded-2xl border border-zinc-800 bg-zinc-900/60">
                <button onClick={() => setAberta(open ? null : s.id)} className="flex w-full items-center gap-3 p-3 text-left">
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-semibold text-zinc-100">{s.rotinaNome}</p>
                    <p className="text-xs text-zinc-400">
                      {fmtData(s.inicio)} · {fmtDuracao(s.inicio, s.fim)} · {feitas} séries{vol ? ` · ${vol.toLocaleString("pt-BR")} kg` : ""}
                    </p>
                  </div>
                  <ChevronDown className={`h-4 w-4 text-zinc-400 transition ${open ? "rotate-180" : ""}`} />
                </button>
                {open && (
                  <div className="space-y-1 border-t border-zinc-800 p-3 text-sm">
                    {s.exercicios.map((e, i) => (
                      <p key={i} className="flex justify-between gap-3 text-zinc-300">
                        <span className="line-clamp-1">{mapa.get(e.exId)?.nome ?? nomeLegivel(e.exId)}</span>
                        <span className="shrink-0 text-xs tabular-nums text-zinc-400">
                          {e.series.filter((x) => x.feita).map((x) => (x.carga ? `${x.reps}×${x.carga}` : x.reps)).join(" · ") || "—"}
                        </span>
                      </p>
                    ))}
                    <Button
                      size="sm"
                      variant="ghost"
                      className="mt-2 text-lime-300"
                      onClick={() => confirm("Excluir este treino do histórico?") && setHistorico((h) => h.filter((x) => x.id !== s.id))}
                    >
                      <Trash2 className="h-4 w-4" /> Excluir
                    </Button>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
