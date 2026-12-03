"use client";

import { Avaliacoes, PlanoSheet } from "@/components/Avaliacoes";
import { SexoCorpoContext } from "@/components/BodyMap";
import { Corpo } from "@/components/Corpo";
import { Dieta } from "@/components/Dieta";
import { PersonalIA } from "@/components/PersonalIA";
import type { Acoes } from "@/lib/agente";
import { ExerciseDetail } from "@/components/ExerciseDetail";
import { Explorar } from "@/components/Explorar";
import { Inicio, type AbaApp } from "@/components/Inicio";
import { Onboarding } from "@/components/Onboarding";
import { Progresso } from "@/components/Progresso";
import { RestTimer } from "@/components/RestTimer";
import { novoExercicioSessao, SessaoAtiva } from "@/components/SessaoAtiva";
import { Skills } from "@/components/Skills";
import { TreinoDetalhe } from "@/components/TreinoDetalhe";
import { Treinos } from "@/components/Treinos";
import { carregarExercicios } from "@/lib/exercises";
import { calcularMetas, projetar } from "@/lib/nutricao";
import { pontoDePartidaSkills, recomendar } from "@/lib/perfil";
import { modelos } from "@/lib/planos";
import { useStored } from "@/lib/store";
import { timer } from "@/lib/timer";
import { criarAvaliacao } from "@/lib/plano";
import type { PreferenciasDieta } from "@/lib/nutricao";
import type { AvaliacaoSalva, DiaDieta, Exercicio, FotoEvolucao, MuscleKey, Perfil, Pesagem, Rotina, Sessao } from "@/lib/types";
import { cn, fmtDuracao, uid } from "@/lib/utils";
import { Bot, ChartLine, Dumbbell, House, Loader2, Salad, Search, Sparkles, UserRound } from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";

const abas: { id: AbaApp; label: string; icon: typeof Search }[] = [
  { id: "inicio", label: "Início", icon: House },
  { id: "treinos", label: "Treinos", icon: Dumbbell },
  { id: "dieta", label: "Dieta", icon: Salad },
  { id: "progresso", label: "Progresso", icon: ChartLine },
  { id: "exercicios", label: "Exercícios", icon: Search },
  { id: "personal", label: "Personal", icon: Bot }
];

const hojeStr = () => new Date().toLocaleDateString("sv-SE"); // AAAA-MM-DD no fuso local
const diaVazio = (): DiaDieta => ({ data: hojeStr(), feitas: [], agua: 0, variantes: {} });

export default function Home() {
  const [exercicios, setExercicios] = useState<Exercicio[]>([]);
  const [carregando, setCarregando] = useState(true);
  const [aba, setAbaState] = useState<AbaApp>("inicio");
  const [subTreino, setSubTreino] = useState<"plano" | "skills">("plano");
  const [detalheId, setDetalheId] = useState<string | null>(null);

  const [rotinas, setRotinas] = useStored<Rotina[]>("fitbio:rotinas", []);
  const [historico, setHistorico] = useStored<Sessao[]>("fitbio:historico", []);
  const [sessao, setSessao] = useStored<Sessao | null>("fitbio:sessao", null);
  const [favoritos, setFavoritos] = useStored<string[]>("fitbio:favoritos", []);
  const [skillsProg, setSkillsProg] = useStored<Record<string, number>>("fitbio:skills", {});
  const [perfil, setPerfil, perfilPronto] = useStored<Perfil | null>("fitbio:perfil", null);
  const [avaliacaoPulada, setAvaliacaoPulada, puladaPronta] = useStored<boolean>("fitbio:avaliacao-pulada", false);
  const [pesagens, setPesagens] = useStored<Pesagem[]>("fitbio:pesos", []);
  const [fotos, setFotos] = useStored<FotoEvolucao[]>("fitbio:fotos", []);
  const [dia, setDia, diaPronto] = useStored<DiaDieta>("fitbio:dieta-dia", diaVazio());
  const [prefDieta, setPrefDieta] = useStored<PreferenciasDieta | null>("fitbio:dieta-pref", null);
  const [avaliacoes, setAvaliacoes, avaliacoesProntas] = useStored<AvaliacaoSalva[]>("fitbio:avaliacoes", []);
  const [migrado, setMigrado, migradoPronto] = useStored<boolean>("fitbio:avaliacoes-migrado", false);
  const [planoAberto, setPlanoAberto] = useState<AvaliacaoSalva | null>(null);
  const [avaliacaoAberta, setAvaliacaoAberta] = useState(false);
  const [treinoAberto, setTreinoAberto] = useState<Rotina | null>(null);
  const [musculoIA, setMusculoIA] = useState<{ m: MuscleKey; n: number } | null>(null);
  const fecharTreino = useCallback(() => setTreinoAberto(null), []);

  useEffect(() => {
    carregarExercicios().then((d) => {
      setExercicios(d);
      setCarregando(false);
    });
    const h = window.location.hash.slice(1) as AbaApp;
    if (abas.some((a) => a.id === h)) setAbaState(h);
  }, []);

  // Primeira visita: abre a avaliação automaticamente
  useEffect(() => {
    if (perfilPronto && puladaPronta && !perfil && !avaliacaoPulada) setAvaliacaoAberta(true);
  }, [perfilPronto, puladaPronta, perfil, avaliacaoPulada]);

  // Novo dia: zera refeições e água
  useEffect(() => {
    if (diaPronto && dia.data !== hojeStr()) setDia(diaVazio());
  }, [diaPronto, dia.data, setDia]);

  const setAba = useCallback((a: AbaApp) => {
    setAbaState(a);
    history.replaceState(null, "", `#${a}`);
    window.scrollTo({ top: 0 });
  }, []);

  const mapa = useMemo(() => new Map(exercicios.map((e) => [e.id, e])), [exercicios]);
  const detalhe = detalheId ? mapa.get(detalheId) ?? null : null;
  const rec = useMemo(() => (perfil ? recomendar(perfil) : null), [perfil]);
  const metas = useMemo(() => (perfil ? calcularMetas(perfil) : null), [perfil]);
  const proj = useMemo(() => (perfil && metas ? projetar(perfil, metas) : null), [perfil, metas]);

  // Quem já tinha feito a avaliação antes do histórico existir ganha o registro dela
  useEffect(() => {
    if (!avaliacoesProntas || !migradoPronto || migrado || !perfil || !rec || !metas || !proj || mapa.size === 0) return;
    if (avaliacoes.length === 0) setAvaliacoes([criarAvaliacao(perfil, metas, proj, rec, mapa)]);
    setMigrado(true);
  }, [avaliacoesProntas, migradoPronto, migrado, perfil, rec, metas, proj, mapa, avaliacoes.length, setAvaliacoes, setMigrado]);

  const avaliacaoAtual = useMemo(
    () => [...avaliacoes].sort((a, b) => b.perfil.data.localeCompare(a.perfil.data))[0] ?? null,
    [avaliacoes]
  );

  function concluirAvaliacao(p: Perfil, aplicarSkills: boolean, foto: string | null) {
    setPerfil(p);
    const m = calcularMetas(p);
    setAvaliacoes((l) => [...l, criarAvaliacao(p, m, projetar(p, m), recomendar(p), mapa)]);
    setPesagens((l) => [...l, { data: p.data, peso: p.peso, cintura: p.medidas?.cintura }]);
    if (foto) setFotos((l) => [...l, { id: uid(), data: p.data, img: foto, peso: p.peso }]);
    if (aplicarSkills) {
      const partida = pontoDePartidaSkills(p);
      setSkillsProg((atual) => {
        const novo = { ...atual };
        for (const [k, v] of Object.entries(partida)) novo[k] = Math.max(novo[k] ?? 0, v);
        return novo;
      });
    }
    setAvaliacaoAberta(false);
    setAba("inicio");
  }

  function fecharAvaliacao() {
    if (!perfil) setAvaliacaoPulada(true);
    setAvaliacaoAberta(false);
  }

  function toggleFav(id: string) {
    setFavoritos((f) => (f.includes(id) ? f.filter((x) => x !== id) : [...f, id]));
  }

  function addToRotina(rotinaId: string, exId: string) {
    const item = { exId, series: 3, reps: "8-12", descanso: 90 };
    if (rotinaId === "nova") {
      setRotinas((l) => [...l, { id: uid(), nome: `Minha rotina ${l.filter((r) => !r.modelo).length + 1}`, itens: [item] }]);
      return;
    }
    setRotinas((l) => l.map((r) => (r.id === rotinaId && !r.itens.some((i) => i.exId === exId) ? { ...r, itens: [...r.itens, item] } : r)));
  }

  function iniciar(r: Rotina | null) {
    if (sessao && !confirm("Já existe um treino em andamento. Substituir por um novo?")) {
      setAba("treinos");
      return;
    }
    setSessao({
      id: uid(),
      rotinaId: r?.id ?? null,
      rotinaNome: r?.nome ?? "Treino livre",
      inicio: new Date().toISOString(),
      exercicios: (r?.itens ?? []).map((it) => novoExercicioSessao(it.exId, historico, it.series, it.reps, it.descanso))
    });
    setAba("treinos");
  }

  function finalizar() {
    if (!sessao) return;
    const final: Sessao = { ...sessao, fim: new Date().toISOString(), exercicios: sessao.exercicios.filter((e) => e.series.some((s) => s.feita)) };
    setHistorico((h) => [final, ...h]);
    setSessao(null);
    timer.stop();
    setAba("progresso");
  }

  function addToSessao(exId: string) {
    setSessao((s) => (s ? { ...s, exercicios: [...s.exercicios, novoExercicioSessao(exId, historico)] } : s));
  }

  // Estado sempre atual para a IA (vários passos de ferramentas no mesmo turno)
  const vivo = useRef({ exercicios, rotinas, favoritos, dia, prefDieta, metas, perfil, pesagens, sessao, avaliacaoAtual, historico });
  vivo.current = { exercicios, rotinas, favoritos, dia, prefDieta, metas, perfil, pesagens, sessao, avaliacaoAtual, historico };

  const acoesIA: Acoes = {
    estado: () => {
      const v = vivo.current;
      return { exercicios: v.exercicios, rotinas: v.rotinas, favoritos: v.favoritos, dia: v.dia, pref: v.prefDieta, metas: v.metas, perfil: v.perfil, pesagens: v.pesagens, sessaoAtiva: !!v.sessao };
    },
    navegar: (a) => setAba(a),
    filtrarMusculo: (m) => {
      setMusculoIA({ m, n: Date.now() });
      setAba("exercicios");
    },
    abrirExercicio: (id) => setDetalheId(id),
    salvarRotina: (r) => {
      vivo.current.rotinas = [...vivo.current.rotinas.filter((x) => x.id !== r.id), r];
      setRotinas((l) => (l.some((x) => x.id === r.id) ? l.map((x) => (x.id === r.id ? r : x)) : [...l, r]));
    },
    excluirRotina: (id) => {
      vivo.current.rotinas = vivo.current.rotinas.filter((x) => x.id !== id);
      setRotinas((l) => l.filter((x) => x.id !== id));
    },
    iniciarRotina: (id) => iniciar(id ? vivo.current.rotinas.find((r) => r.id === id) ?? null : null),
    definirDieta: (p) => {
      setPrefDieta(p);
      setDia((d) => ({ ...d, feitas: [], variantes: {} }));
    },
    marcarRefeicao: (id, feita) => setDia((d) => ({ ...d, feitas: feita ? (d.feitas.includes(id) ? d.feitas : [...d.feitas, id]) : d.feitas.filter((x) => x !== id) })),
    ajustarAgua: (delta) => setDia((d) => ({ ...d, agua: Math.max(0, d.agua + delta) })),
    registrarPeso: (peso, cintura) => setPesagens((l) => [...l, { data: hojeStr(), peso, cintura }]),
    favoritar: (id, valor) => setFavoritos((f) => (valor ? (f.includes(id) ? f : [...f, id]) : f.filter((x) => x !== id))),
    abrirAvaliacao: () => setAvaliacaoAberta(true),
    abrirPlano: () => {
      if (vivo.current.avaliacaoAtual) setPlanoAberto(vivo.current.avaliacaoAtual);
    }
  };

  return (
    <SexoCorpoContext.Provider value={perfil?.sexo ?? "M"}>
    <div className="min-h-screen pb-28 md:pb-10">
      <header className="sticky top-0 z-30 border-b border-zinc-900 bg-[#09090b]/90 backdrop-blur-xl">
        <div className="mx-auto flex h-16 max-w-6xl items-center gap-4 px-4 md:h-[72px]">
          <button onClick={() => setAba("inicio")} className="flex items-center gap-2">
            <span className="grid h-9 w-9 place-items-center rounded-xl bg-lime-400 text-zinc-950"><Dumbbell className="h-5 w-5" /></span>
            <span className="text-lg font-black tracking-tight text-white">Meu <span className="text-lime-400">Personal</span></span>
          </button>
          <nav className="ml-6 hidden gap-1 md:flex">
            {abas.map((a) => (
              <button
                key={a.id}
                onClick={() => setAba(a.id)}
                className={cn("flex items-center gap-2 rounded-2xl px-4 py-2 text-sm font-bold transition", aba === a.id ? "bg-zinc-800 text-lime-300" : "text-zinc-400 hover:text-white")}
              >
                <a.icon className="h-4 w-4" /> {a.label}
              </button>
            ))}
          </nav>
          <button
            onClick={() => setAvaliacaoAberta(true)}
            className={cn(
              "ml-auto flex items-center gap-2 rounded-2xl border px-3 py-2 text-xs font-bold transition",
              perfil ? "border-zinc-800 text-zinc-300 hover:border-zinc-600" : "border-lime-400/50 bg-lime-400/10 text-lime-200"
            )}
          >
            {perfil ? <UserRound className="h-4 w-4 text-lime-400" /> : <Sparkles className="h-4 w-4" />}
            {perfil ? perfil.nivel : "Fazer avaliação"}
          </button>
        </div>
      </header>

      {sessao && aba !== "treinos" && (
        <button onClick={() => setAba("treinos")} className="sticky top-16 z-20 flex w-full items-center justify-center gap-2 bg-lime-400 px-4 py-2 text-sm font-bold text-zinc-950 md:top-[72px]">
          <span className="h-2 w-2 animate-pulse rounded-full bg-zinc-950" />
          Treino em andamento ({fmtDuracao(sessao.inicio)}) — toque para continuar
        </button>
      )}

      <main className="mx-auto max-w-6xl px-4 py-5">
        {carregando ? (
          <div className="flex flex-col items-center justify-center py-32 text-zinc-500">
            <Loader2 className="mb-3 h-8 w-8 animate-spin text-lime-400" />
            Carregando…
          </div>
        ) : exercicios.length === 0 ? (
          <div className="py-32 text-center text-zinc-400">Não foi possível carregar os exercícios. Verifique sua conexão e recarregue.</div>
        ) : (
          <>
            {aba === "inicio" && (
              <Inicio
                perfil={perfil}
                rec={rec}
                metas={metas}
                proj={proj}
                mapa={mapa}
                dia={dia}
                pesagens={pesagens}
                fotos={fotos}
                historico={historico}
                onAvaliar={() => setAvaliacaoAberta(true)}
                avaliacao={avaliacaoAtual}
                onVerPlano={setPlanoAberto}
                onIniciar={iniciar}
                onVerTreino={setTreinoAberto}
                irPara={setAba}
              />
            )}

            {aba === "treinos" &&
              (sessao ? (
                <SessaoAtiva
                  mapa={mapa}
                  exercicios={exercicios}
                  sessao={sessao}
                  setSessao={setSessao}
                  historico={historico}
                  onFinalizar={finalizar}
                  onCancelar={() => { setSessao(null); timer.stop(); }}
                  onOpen={setDetalheId}
                />
              ) : (
                <div className="space-y-5">
                  <div className="grid grid-cols-2 rounded-2xl border border-zinc-800 bg-zinc-900/60 p-1">
                    {(["plano", "skills"] as const).map((s) => (
                      <button
                        key={s}
                        onClick={() => setSubTreino(s)}
                        className={cn("rounded-xl py-2.5 text-sm font-bold transition", subTreino === s ? "bg-lime-400 text-zinc-950" : "text-zinc-400 hover:text-white")}
                      >
                        {s === "plano" ? "Plano e rotinas" : "Skills de calistenia"}
                      </button>
                    ))}
                  </div>
                  {subTreino === "plano" ? (
                    <Treinos
                      mapa={mapa}
                      exercicios={exercicios}
                      rotinas={rotinas}
                      setRotinas={setRotinas}
                      historico={historico}
                      onIniciar={iniciar}
                      onOpen={setDetalheId}
                      perfil={perfil}
                      onAvaliar={() => setAvaliacaoAberta(true)}
                    />
                  ) : (
                    <Skills mapa={mapa} progresso={skillsProg} setProgresso={setSkillsProg} onOpen={setDetalheId} />
                  )}
                </div>
              ))}

            {aba === "dieta" && <Dieta perfil={perfil} metas={metas} dia={dia} setDia={setDia} onAvaliar={() => setAvaliacaoAberta(true)} pref={prefDieta} setPref={setPrefDieta} />}

            {aba === "progresso" && (
              <div className="space-y-8">
                {perfil && proj ? (
                  <Corpo perfil={perfil} proj={proj} pesagens={pesagens} setPesagens={setPesagens} fotos={fotos} setFotos={setFotos} />
                ) : (
                  <button onClick={() => setAvaliacaoAberta(true)} className="w-full rounded-3xl border border-lime-400/40 bg-lime-400/10 p-5 text-left">
                    <p className="font-bold text-white">Faça a avaliação para ver sua projeção de evolução</p>
                    <p className="text-sm text-zinc-400">Peso, % de gordura, meta e fotos de antes e depois.</p>
                  </button>
                )}
                <Avaliacoes avaliacoes={avaliacoes} setAvaliacoes={setAvaliacoes} onAbrir={setPlanoAberto} onNova={() => setAvaliacaoAberta(true)} />
                <section>
                  <h2 className="mb-3 text-lg font-black text-white">Treinos</h2>
                  <Progresso mapa={mapa} historico={historico} setHistorico={setHistorico} onOpen={setDetalheId} />
                </section>
              </div>
            )}

            {/* sempre montado: a IA troca de aba durante a conversa e o chat não pode ser perdido */}
            <div hidden={aba !== "personal"}>
              <PersonalIA contexto={{ perfil, metas, avaliacao: avaliacaoAtual, pref: prefDieta, historico, rotinas, exercicios }} acoes={acoesIA} />
            </div>

            {aba === "exercicios" && (
              <Explorar exercicios={exercicios} favoritos={favoritos} onToggleFav={toggleFav} onOpen={setDetalheId} nivelPerfil={perfil?.nivel ?? null} musculoExterno={musculoIA} />
            )}
          </>
        )}
      </main>

      <nav className="fixed bottom-0 left-0 right-0 z-40 grid grid-cols-6 border-t border-zinc-900 bg-[#09090b]/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-xl md:hidden">
        {abas.map((a) => (
          <button key={a.id} onClick={() => setAba(a.id)} className={cn("flex flex-col items-center gap-1 py-3 text-[10px] font-bold", aba === a.id ? "text-lime-400" : "text-zinc-500")}>
            <a.icon className="h-5 w-5" />
            {a.label}
          </button>
        ))}
      </nav>

      <TreinoDetalhe
        rotina={treinoAberto}
        mapa={mapa}
        onClose={fecharTreino}
        onIniciar={(r) => { setTreinoAberto(null); iniciar(r); }}
        onOpen={setDetalheId}
      />

      <RestTimer />

      <ExerciseDetail
        ex={detalhe}
        todos={exercicios}
        onClose={() => setDetalheId(null)}
        onOpen={setDetalheId}
        favorito={detalhe ? favoritos.includes(detalhe.id) : false}
        onToggleFav={() => detalhe && toggleFav(detalhe.id)}
        rotinas={[...rotinas, ...modelos]}
        onAddToRotina={addToRotina}
        sessaoAtiva={Boolean(sessao)}
        onAddToSessao={addToSessao}
        lesoes={perfil?.lesoes ?? []}
      />

      <PlanoSheet avaliacao={planoAberto} onClose={() => setPlanoAberto(null)} />

      <Onboarding open={avaliacaoAberta} perfilAtual={perfil} mapa={mapa} onClose={fecharAvaliacao} onConcluir={concluirAvaliacao} />
    </div>
    </SexoCorpoContext.Provider>
  );
}
