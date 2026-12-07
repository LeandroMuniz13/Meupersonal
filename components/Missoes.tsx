"use client";

/**
 * Missões do dia + Jornada de 66 dias (topo do Início): "Dia N / 66", abas A fazer / Feitas / Puladas,
 * cards com foto, treinos rápidos guiados (7 min, abdômen 5 min…), corrida/caminhada com cronômetro e hábitos.
 * Desenvolvido por Leandro Muniz.
 */
import { fotoApp } from "@/lib/fotosApp";
import {
  DIAS_JORNADA,
  diaDaJornada,
  diasCumpridos,
  fmtTempo,
  guiadasFeitas,
  progressoTexto,
  sequenciaDeDias,
  sequenciaDaMissao,
  situacaoDe,
  type Contexto,
  type EstadoMissoes,
  INTENSIDADES,
  type Intensidade,
  type Missao,
  type Situacao
} from "@/lib/missoes";
import { GANHO_MISSAO } from "@/lib/rpg";
import { cn } from "@/lib/utils";
import { Check, Clock, Flame, Pause, Play, RefreshCw, Repeat, SkipForward, Sparkles, Star, Timer, Trophy, Undo2, Zap } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { FotoCinema } from "./premium";
import { Modal } from "./ui";

export interface CronometroSalvo {
  id: string;
  inicio: string | null; // ISO quando está rodando
  acumulado: number; // segundos já contados antes da última pausa
}

interface Props {
  st: EstadoMissoes;
  hoje: string;
  lista: Missao[];
  ctx: Contexto;
  crono: CronometroSalvo | null;
  setCrono: (c: CronometroSalvo | null) => void;
  onComecarJornada: () => void;
  onGuiado: (m: Missao) => void;
  onHabito: (m: Missao) => void;
  onConcluirCronometro: (m: Missao, seg?: number) => void;
  onDesfazerCronometro: (m: Missao) => void;
  onTrocar: (m: Missao) => void;
  onPular: (m: Missao, pular: boolean) => void;
  xpTotal?: number;
  /** sequência com escudos (modo personagem) */
  seqDias?: number;
  intensidade?: Intensidade;
  onIntensidade?: (i: Intensidade) => void;
}

const FRASES = [
  "Um dia de cada vez. Hoje conta.",
  "Pequeno e todo dia vence grande e às vezes.",
  "Faz o mínimo hoje. O mínimo, todo dia, vira hábito.",
  "Não precisa ser perfeito, precisa ser hoje.",
  "Cada missão feita é um voto na pessoa que você quer ser."
];

const SIGLA: Record<string, string> = { forca: "FOR", resistencia: "RES", vitalidade: "VIT", disciplina: "DIS" };
const ganhoTexto = (id: string) =>
  Object.entries(GANHO_MISSAO[id] ?? {})
    .map(([k, v]) => `+${v} ${SIGLA[k]}`)
    .join(" ");

const XP_TEXTO = (m: Missao) => (m.tipo === "cronometro" ? "+20 XP" : m.tipo === "guiado" ? "+30 XP" : "+XP");

export function Missoes(p: Props) {
  const [aba, setAba] = useState<Situacao>("afazer");
  const [cronoAberto, setCronoAberto] = useState<Missao | null>(null);
  const guiadas = useMemo(() => guiadasFeitas(p.ctx.historico), [p.ctx.historico]);
  const sit = useMemo(() => new Map(p.lista.map((m) => [m.id, situacaoDe(m, p.st, p.hoje, p.ctx, guiadas)])), [p.lista, p.st, p.hoje, p.ctx, guiadas]);
  const n = diaDaJornada(p.st.inicio, p.hoje);
  const cumpridos = useMemo(() => diasCumpridos(p.st, p.ctx.historico, p.hoje), [p.st, p.ctx.historico, p.hoje]);
  const seqCalc = useMemo(() => sequenciaDeDias(cumpridos, p.hoje), [cumpridos, p.hoje]);
  const seqDias = p.seqDias ?? seqCalc;
  const feitas = p.lista.filter((m) => sit.get(m.id) === "feita").length;
  const visiveis = p.lista.filter((m) => sit.get(m.id) === aba);
  const conta = (s: Situacao) => p.lista.filter((m) => sit.get(m.id) === s).length;
  const completo = n > DIAS_JORNADA;
  const tudoFeito = feitas === p.lista.length && p.lista.length > 0;

  // corrida em andamento: reabre o cronômetro sozinho
  const missaoCrono = p.crono ? p.lista.find((m) => m.id === p.crono!.id) ?? null : null;

  return (
    <section aria-label="Missões de hoje" className="space-y-3">
      {/* Cabeçalho da jornada (estilo "Day 14 / 66") */}
      <div className="rounded-[26px] border border-zinc-800/80 bg-zinc-900/70 p-4">
        <div className="mb-3 flex items-center gap-1.5">
          <Chip rotulo={`${seqDias} ${seqDias === 1 ? "dia seguido" : "dias seguidos"}`} cor="text-orange-400 border-orange-500/60 bg-orange-500/10">
            <Flame className="h-3.5 w-3.5" /> {seqDias}
          </Chip>
          <Chip rotulo={`${cumpridos.length} dias cumpridos`}>
            <Trophy className="h-3.5 w-3.5 text-amber-300" /> {cumpridos.length}
          </Chip>
          {p.xpTotal != null && (
            <Chip rotulo={`${p.xpTotal} XP no total`}>
              <Star className="h-3.5 w-3.5 fill-lime-400 text-lime-400" /> {p.xpTotal.toLocaleString("pt-BR")}
            </Chip>
          )}
        </div>
        {n === 0 ? (
          <div className="space-y-3">
            <h2 className="font-jogo text-[34px] font-extrabold uppercase leading-none tracking-tight text-white">
              66 <span className="text-lime-400">dias</span>
            </h2>
            <p className="text-sm text-zinc-300">66 dias para virar hábito. Todo dia: um treino rápido, um cardio, algo leve e um hábito. Faça pelo menos uma missão para o dia contar.</p>
            <button type="button" onClick={p.onComecarJornada} className="inline-flex h-11 items-center gap-2 rounded-xl border-2 border-lime-300 bg-lime-400 px-5 text-sm font-bold uppercase tracking-wide text-zinc-950 shadow-[3px_3px_0_0_rgba(0,0,0,.6)] transition active:translate-x-[2px] active:translate-y-[2px] active:shadow-none">
              <Play className="h-4 w-4 fill-current" /> Começar hoje
            </button>
          </div>
        ) : (
          <div className="space-y-3">
            <div>
              <h2 className="font-jogo text-[40px] font-extrabold uppercase leading-none tracking-tight text-white tabular-nums" aria-label={`Dia ${Math.min(n, DIAS_JORNADA)} de ${DIAS_JORNADA}`}>
                Dia {Math.min(n, DIAS_JORNADA)} <span className="text-lg font-bold tracking-normal text-zinc-500">/ {DIAS_JORNADA}</span>
              </h2>
              <p className="mt-1.5 text-sm text-zinc-300">{completo ? `Você fechou os 66 dias com ${cumpridos.length} dias cumpridos.` : FRASES[(n - 1) % FRASES.length]}</p>
            </div>
            <div className="flex gap-[2px]" aria-hidden>
              {Array.from({ length: DIAS_JORNADA }, (_, k) => {
                const d = new Date(Date.parse(p.st.inicio + "T12:00:00Z") + k * 86400000).toISOString().slice(0, 10);
                const ok = cumpridos.includes(d);
                const atual = k === n - 1;
                return <span key={k} className={cn("h-2.5 min-w-0 flex-1 rounded-[2px]", ok ? "bg-lime-400" : atual ? "bg-zinc-400" : k < n - 1 ? "bg-zinc-700" : "bg-zinc-800")} />;
              })}
            </div>
          </div>
        )}
      </div>

      {/* Intensidade: os treinos se ajustam ao nível */}
      {p.intensidade && p.onIntensidade && (
        <details className="group rounded-2xl border border-zinc-800/80 bg-zinc-900/50 p-3" data-intensidade>
          <summary className="flex cursor-pointer list-none items-center justify-between text-[11px] font-bold uppercase tracking-[0.14em] text-zinc-300">
            <span>Intensidade: {INTENSIDADES.find((x) => x.id === p.intensidade)?.nome}</span>
            <span className="text-lime-300 group-open:hidden">Ajustar</span>
          </summary>
          <div className="mt-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div role="radiogroup" aria-label="Intensidade das missões" className="grid w-full grid-cols-3 gap-1 min-[360px]:w-auto min-[360px]:min-w-[220px]">
              {INTENSIDADES.map((x) => (
                <button
                  key={x.id}
                  type="button"
                  role="radio"
                  aria-checked={p.intensidade === x.id}
                  onClick={() => p.onIntensidade!(x.id)}
                  className={cn(
                    "h-8 rounded-lg border px-1 text-[11px] font-bold uppercase tracking-wide transition",
                    p.intensidade === x.id ? "border-lime-300 bg-lime-400 text-zinc-950" : "border-zinc-700 text-zinc-300 hover:border-zinc-500"
                  )}
                >
                  {x.nome}
                </button>
              ))}
            </div>
          </div>
          <p className="mt-2 text-xs text-zinc-400">{INTENSIDADES.find((x) => x.id === p.intensidade)?.resumo}</p>
          </div>
        </details>
      )}

      {/* Abas */}
      <div className="flex items-center gap-2">
        <div role="tablist" aria-label="Situação das missões" className="flex flex-1 gap-1.5">
          {(
            [
              ["afazer", "A fazer"],
              ["feita", "Feitas"],
              ["pulada", "Puladas"]
            ] as [Situacao, string][]
          ).map(([k, rot]) => (
            <button
              key={k}
              role="tab"
              aria-selected={aba === k}
              onClick={() => setAba(k)}
              className={cn(
                "h-9 flex-1 rounded-md border-2 px-1.5 font-jogo text-[11px] font-bold transition",
                aba === k ? "border-zinc-100 bg-zinc-100 text-zinc-950 shadow-[2px_2px_0_0_rgba(163,230,53,.55)]" : "border-zinc-700 text-zinc-300 hover:border-zinc-500"
              )}
            >
              {rot} <span className="text-[11px] tabular-nums opacity-70">{conta(k)}</span>
            </button>
          ))}
        </div>
      </div>
      <p className="-mt-1 px-1 text-xs font-semibold text-zinc-400 tabular-nums">
        {feitas}/{p.lista.length} missões feitas hoje
      </p>

      {tudoFeito && aba !== "feita" && (
        <div className="flex items-center gap-3 rounded-2xl border border-lime-400/40 bg-lime-400/10 p-3 text-sm text-lime-200">
          <Sparkles className="h-5 w-5 shrink-0 text-lime-300" /> Todas as missões de hoje feitas. Dia {Math.min(Math.max(n, 1), DIAS_JORNADA)} garantido!
        </div>
      )}

      {visiveis.length === 0 ? (
        <p className="rounded-2xl border border-dashed border-zinc-800 p-4 text-center text-sm text-zinc-500">
          {aba === "afazer" ? "Nada pendente por hoje." : aba === "feita" ? "Nenhuma missão feita ainda. Comece pela mais curta." : "Nenhuma missão pulada."}
        </p>
      ) : (
        <ul className="space-y-3">
          {visiveis.map((m) => (
            <CardMissao
              key={m.id}
              m={m}
              s={sit.get(m.id)!}
              seq={m.tipo === "habito" ? 0 : sequenciaDaMissao(m.id, p.st, p.hoje, guiadas)}
              rodando={p.crono?.id === m.id}
              prog={progressoTexto(m, sit.get(m.id)!, p.ctx, p.crono?.id === m.id ? segundos(p.crono) : 0)}
              onAcao={() => {
                if (m.tipo === "guiado") p.onGuiado(m);
                else if (m.tipo === "cronometro") setCronoAberto(m);
                else p.onHabito(m);
              }}
              onDesfazer={m.tipo === "cronometro" ? () => p.onDesfazerCronometro(m) : undefined}
              onTrocar={() => p.onTrocar(m)}
              onPular={(v) => p.onPular(m, v)}
            />
          ))}
        </ul>
      )}

      <div className="h-1.5 overflow-hidden rounded-full bg-zinc-800" role="progressbar" aria-label="Missões de hoje feitas" aria-valuenow={feitas} aria-valuemin={0} aria-valuemax={p.lista.length}>
        <div className="h-full rounded-full bg-lime-400 transition-all" style={{ width: `${(feitas / Math.max(1, p.lista.length)) * 100}%` }} />
      </div>

      <Cronometro
        m={cronoAberto ?? missaoCrono}
        aberto={!!cronoAberto}
        crono={p.crono}
        setCrono={p.setCrono}
        onFechar={() => setCronoAberto(null)}
        onConcluir={(m, seg) => {
          p.onConcluirCronometro(m, seg);
          p.setCrono(null);
          setCronoAberto(null);
        }}
      />
      {missaoCrono && !cronoAberto && (
        <button type="button" onClick={() => setCronoAberto(missaoCrono)} className="flex w-full items-center gap-3 rounded-2xl border border-cyan-400/40 bg-cyan-400/10 p-3 text-left text-sm text-cyan-100">
          <Timer className="h-5 w-5 shrink-0 text-cyan-300" />
          <span className="flex-1">
            {missaoCrono.nome} em andamento · <TempoVivo crono={p.crono!} />
          </span>
          <span className="font-semibold">Abrir</span>
        </button>
      )}
    </section>
  );
}

function Chip({ children, rotulo, cor }: { children: React.ReactNode; rotulo: string; cor?: string }) {
  return (
    <span aria-label={rotulo} className={cn("inline-flex h-7 items-center gap-1 rounded-md border px-2 font-jogo text-[11px] font-bold tabular-nums", cor ?? "border-zinc-700 bg-zinc-950/50 text-zinc-100")}>
      {children}
    </span>
  );
}

const BARRAS = { Fácil: 1, Médio: 2, Difícil: 3 } as const;

function CardMissao({ m, s, seq, rodando, prog, onAcao, onDesfazer, onTrocar, onPular }: { m: Missao; s: Situacao; seq: number; rodando: boolean; prog: { txt: string; pct: number }; onAcao: () => void; onDesfazer?: () => void; onTrocar: () => void; onPular: (v: boolean) => void }) {
  const feita = s === "feita";
  const rotuloAcao = feita ? `${m.nome}: feita` : m.tipo === "guiado" ? `Começar ${m.nome}` : m.tipo === "cronometro" ? `Abrir cronômetro: ${m.nome}` : `Ir para ${m.nome}`;
  const icoBtn = "grid h-11 w-11 place-items-center rounded-lg border border-white/15 bg-zinc-950/60 text-zinc-200 backdrop-blur transition hover:bg-zinc-900";
  return (
    <li className={cn("relative isolate min-h-[148px] overflow-hidden rounded-xl border-2 bg-zinc-900 shadow-[3px_3px_0_0_rgba(0,0,0,.5)]", feita ? "border-lime-400/70" : "border-zinc-700/80")}>
      <FotoCinema src={fotoApp(m.foto, 700)} className="absolute inset-0 -z-10" />
      <div className="flex min-h-[148px] flex-col justify-between p-3.5">
        <div className="flex items-start justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1.5">
            {seq > 0 ? (
              <span className="inline-flex h-6 items-center gap-1 rounded-md border border-orange-500/70 bg-zinc-950/70 px-1.5 text-[11px] font-bold text-orange-400" aria-label={`${seq} ${seq === 1 ? "dia seguido" : "dias seguidos"}`}>
                <Flame className="h-3 w-3" /> {seq}d
              </span>
            ) : null}
            {rodando && <span className="inline-flex h-6 items-center rounded-md bg-cyan-400 px-1.5 text-[11px] font-bold text-zinc-950">rodando</span>}
          </div>
          {!feita && (
            <div className="flex gap-1.5">
              {s === "pulada" ? (
                <button type="button" onClick={() => onPular(false)} className={cn(icoBtn, "w-auto gap-1 px-2.5 text-xs font-semibold")}>
                  <Undo2 className="h-3.5 w-3.5" /> Voltar para a fazer
                </button>
              ) : (
                <>
                  {m.id !== "treino-plano" && (
                    <button type="button" onClick={onTrocar} aria-label={`Trocar ${m.nome}`} title="Trocar por outra" className={icoBtn}>
                      <RefreshCw className="h-4 w-4" />
                    </button>
                  )}
                  <button type="button" onClick={() => onPular(true)} aria-label={`Pular ${m.nome}`} title="Pular hoje" className={icoBtn}>
                    <SkipForward className="h-4 w-4" />
                  </button>
                </>
              )}
            </div>
          )}
        </div>
        <div className="mt-6 flex items-end gap-3">
          <div className="min-w-0 flex-1">
            <h3 className="font-jogo text-xl font-extrabold leading-tight text-white [text-shadow:0_2px_10px_rgba(0,0,0,.6)]">{m.nome}</h3>
            <p className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs font-medium text-zinc-200 [&>*]:whitespace-nowrap">
              <span className="inline-flex items-center gap-1" aria-label={`Nível ${m.nivel}`}>
                <span aria-hidden className="inline-flex items-end gap-[2px]">
                  {[1, 2, 3].map((b) => (
                    <span key={b} className={cn("w-[3px] rounded-[1px]", b <= BARRAS[m.nivel] ? "bg-zinc-100" : "bg-zinc-600")} style={{ height: 4 + b * 2 }} />
                  ))}
                </span>
                {m.nivel}
              </span>
              <span aria-hidden className="text-zinc-500">|</span>
              <span className="tabular-nums">{prog.txt}</span>
            </p>
            <p className="mt-1 inline-flex flex-wrap items-center gap-1 whitespace-nowrap text-xs font-semibold text-zinc-300">
              {m.minutos > 0 && (
                <>
                  <Clock className="h-3 w-3" /> {m.minutos} min <span aria-hidden className="mx-1 text-zinc-600">·</span>
                </>
              )}
              <Zap className="h-3 w-3 text-lime-300" /> {XP_TEXTO(m)}
              {ganhoTexto(m.id) && (
                <>
                  <span aria-hidden className="mx-1 text-zinc-600">·</span>
                  <span className="font-bold tracking-wide text-lime-300">{ganhoTexto(m.id)}</span>
                </>
              )}
            </p>
          </div>
          <button
            type="button"
            onClick={feita ? onDesfazer : onAcao}
            disabled={feita && !onDesfazer}
            aria-label={feita && onDesfazer ? `Desfazer ${m.nome}` : rotuloAcao}
            title={feita && onDesfazer ? "Desfazer" : undefined}
            className={cn(
              "grid h-12 w-12 shrink-0 place-items-center rounded-md border-2 shadow-[3px_3px_0_0_rgba(0,0,0,.6)] transition active:translate-x-[2px] active:translate-y-[2px] active:shadow-none disabled:cursor-default",
              feita ? "border-lime-300 bg-lime-400 text-zinc-950" : "border-zinc-300/70 bg-zinc-200/85 text-zinc-800 hover:bg-zinc-100"
            )}
          >
            {feita ? <Check className="h-6 w-6" strokeWidth={3} /> : m.tipo === "cronometro" ? <Timer className="h-5 w-5" /> : m.tipo === "guiado" ? <Play className="h-5 w-5 fill-current" /> : <Check className="h-5 w-5" strokeWidth={2.5} />}
          </button>
        </div>
      </div>
      {prog.pct > 0 && prog.pct < 100 && (
        <span aria-hidden className="absolute inset-x-0 bottom-0 h-1 bg-zinc-800">
          <span className="block h-full bg-sky-400" style={{ width: `${prog.pct}%` }} />
        </span>
      )}
    </li>
  );
}

const segundos = (c: CronometroSalvo, agora = Date.now()) => c.acumulado + (c.inicio ? Math.max(0, (agora - Date.parse(c.inicio)) / 1000) : 0);

function TempoVivo({ crono }: { crono: CronometroSalvo }) {
  const [, tic] = useState(0);
  useEffect(() => {
    if (!crono.inicio) return;
    const t = setInterval(() => tic((x) => x + 1), 1000);
    return () => clearInterval(t);
  }, [crono.inicio]);
  return <span className="tabular-nums">{fmtTempo(segundos(crono))}</span>;
}

function Cronometro({ m, aberto, crono, setCrono, onFechar, onConcluir }: { m: Missao | null; aberto: boolean; crono: CronometroSalvo | null; setCrono: (c: CronometroSalvo | null) => void; onFechar: () => void; onConcluir: (m: Missao, seg?: number) => void }) {
  const [, tic] = useState(0);
  const meu = crono && m && crono.id === m.id ? crono : null;
  const rodando = !!meu?.inicio;
  useEffect(() => {
    if (!rodando || !aberto) return;
    const t = setInterval(() => tic((x) => x + 1), 250);
    return () => clearInterval(t);
  }, [rodando, aberto]);
  if (!m) return null;
  const seg = meu ? segundos(meu) : 0;
  const alvoSeg = (m.alvoMin ?? 0) * 60;
  const pct = alvoSeg ? Math.min(100, (seg / alvoSeg) * 100) : 0;
  const ritmo = m.distanciaKm && seg >= 60 ? seg / m.distanciaKm : 0;
  const outroRodando = crono && crono.id !== m.id;

  return (
    <Modal open={aberto} onClose={onFechar} title={m.nome}>
      <div className="space-y-5 p-5 pb-[calc(1.25rem+env(safe-area-inset-bottom))]">
        <p className="text-sm text-zinc-400">{m.descricao}</p>
        <div className="rounded-3xl border border-zinc-800 bg-zinc-950/70 p-6 text-center">
          <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-zinc-500">{m.distanciaKm ? `Meta: ${m.distanciaKm} km` : `Meta: ${m.alvoMin} min`}</p>
          <p className="mt-2 font-jogo text-6xl font-bold text-white tabular-nums" aria-live="off" aria-label="Tempo">
            {fmtTempo(seg)}
          </p>
          {alvoSeg > 0 && (
            <div className="mx-auto mt-4 h-2 max-w-xs overflow-hidden rounded-full bg-zinc-800">
              <div className="h-full rounded-full bg-cyan-400 transition-all" style={{ width: `${pct}%` }} />
            </div>
          )}
          {ritmo > 0 && <p className="mt-3 text-sm text-zinc-400">Se terminar agora: ritmo de {fmtTempo(ritmo)} por km</p>}
        </div>
        {outroRodando ? (
          <p className="rounded-2xl bg-amber-400/10 p-3 text-sm text-amber-200">Já tem outro cronômetro rodando. Conclua ou zere ele antes.</p>
        ) : (
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => setCrono(rodando ? { id: m.id, inicio: null, acumulado: seg } : { id: m.id, inicio: new Date().toISOString(), acumulado: meu?.acumulado ?? 0 })}
              className={cn("inline-flex h-12 items-center justify-center gap-2 rounded-2xl text-sm font-bold transition active:scale-[0.97]", rodando ? "bg-zinc-800 text-zinc-100" : "bg-cyan-400 text-zinc-950")}
            >
              {rodando ? <Pause className="h-5 w-5" /> : <Play className="h-5 w-5 fill-current" />} {rodando ? "Pausar" : seg > 0 ? "Continuar" : "Iniciar"}
            </button>
            <button type="button" disabled={seg < 1} onClick={() => onConcluir(m, seg)} className="inline-flex h-12 items-center justify-center gap-2 rounded-2xl bg-lime-400 text-sm font-bold text-zinc-950 transition active:scale-[0.97] disabled:opacity-40">
              <Check className="h-5 w-5" strokeWidth={3} /> Concluir
            </button>
          </div>
        )}
        <div className="flex items-center justify-between gap-2 text-sm">
          {meu && seg > 0 ? (
            <button type="button" onClick={() => setCrono(null)} className="font-semibold text-zinc-400 hover:text-zinc-200">
              Zerar
            </button>
          ) : (
            <span />
          )}
          <button type="button" onClick={() => onConcluir(m)} className="font-semibold text-lime-300 underline-offset-4 hover:underline">
            Já fiz sem cronômetro
          </button>
        </div>
        <p className="text-xs text-zinc-500">O cronômetro continua contando se você fechar o app. Ele não mede distância (sem GPS): conclua quando completar a meta.</p>
      </div>
    </Modal>
  );
}


/** Depois de um treino de missão: "Como foi?" ajusta a intensidade das próximas */
export function ComoFoi({ nome, intensidade, onResponder, onFechar }: { nome: string | null; intensidade: Intensidade; onResponder: (r: "facil" | "certo" | "dificil") => void; onFechar: () => void }) {
  const opcoes: { id: "facil" | "certo" | "dificil"; titulo: string; texto: string }[] = [
    { id: "dificil", titulo: "Difícil demais", texto: intensidade === "leve" ? "Mantém no Leve. Vá no seu ritmo e pause quando precisar." : "Baixa a intensidade das próximas missões." },
    { id: "certo", titulo: "Na medida", texto: "Mantém como está." },
    { id: "facil", titulo: "Fácil demais", texto: intensidade === "forte" ? "Já está no Forte. Tente fazer mais repetições no tempo." : "Sobe a intensidade das próximas missões." }
  ];
  return (
    <Modal open={!!nome} onClose={onFechar} title="Como foi o treino?">
      <div className="space-y-3 px-5 pb-[calc(1.5rem+env(safe-area-inset-bottom))] pt-1">
        <p className="text-sm text-zinc-300">
          {nome} foi feito na intensidade <b className="text-white">{INTENSIDADES.find((x) => x.id === intensidade)?.nome}</b>. Sua resposta ajusta as próximas missões.
        </p>
        {opcoes.map((o) => (
          <button key={o.id} type="button" onClick={() => onResponder(o.id)} className="w-full rounded-2xl border border-zinc-700 bg-zinc-900 p-3.5 text-left transition hover:border-lime-400">
            <p className="text-sm font-bold text-white">{o.titulo}</p>
            <p className="mt-0.5 text-xs text-zinc-400">{o.texto}</p>
          </button>
        ))}
      </div>
    </Modal>
  );
}
