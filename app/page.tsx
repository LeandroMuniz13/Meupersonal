"use client";

import { DIVISOES } from "@/lib/xp-tipos";
import { Avaliacoes, PlanoSheet } from "@/components/Avaliacoes";
import { SexoCorpoContext } from "@/components/BodyMap";
import { Corpo } from "@/components/Corpo";
import { Dieta } from "@/components/Dieta";
import { PerfilTela } from "@/components/PerfilTela";
import { PersonalIA } from "@/components/PersonalIA";
import { Jogo, ResumoJogo, type SubJogo } from "@/components/Jogo";
import type { Acoes } from "@/lib/agente";
import { ExerciseDetail } from "@/components/ExerciseDetail";
import { Explorar } from "@/components/Explorar";
import { CardNivel, TelaConquistas, ToastXP, useLiga } from "@/components/Gamificacao";
import { ConviteDesafio, TelaDesafios, useDesafios } from "@/components/Desafios";
import { CODIGO_DESAFIO, unidade } from "@/lib/desafios";
import { Inicio, type AbaApp } from "@/components/Inicio";
import { CardHoje, ModalCheckin } from "@/components/Hoje";
import { RegistroRefeicao } from "@/components/RegistroRefeicao";
import { metaDaSemana, precisaCheckin, resumoSemanaPassada, textoCheckinParaIA, type CheckIn, type DadosSemana, type MetaSemana } from "@/lib/checkin";
import { dataLocal, semanaISO } from "@/lib/xp";
import { duracaoRotina } from "@/lib/musculos";
import { Onboarding } from "@/components/Onboarding";
import { Progresso } from "@/components/Progresso";
import { RestTimer } from "@/components/RestTimer";
import { agendaValida, aplicarAgenda, moverTreino, type AgendaSalva } from "@/lib/agenda";
import { SegmentTabs } from "@/components/premium";
import { novoExercicioSessao, SessaoAtiva } from "@/components/SessaoAtiva";
import { Skills } from "@/components/Skills";
import { TreinoDetalhe } from "@/components/TreinoDetalhe";
import { Treinos } from "@/components/Treinos";
import { carregarExercicios } from "@/lib/exercises";
import { calcularXP } from "@/lib/xp";
import { calcularMetas, idsRefeicoes, montarCardapio, opcaoEscolhida, prefPadrao, projetar } from "@/lib/nutricao";
import { aplicarAjuste, resumirProgresso, restricoesVazias, type AjusteMetas, type DiaResumo, type Restricoes } from "@/lib/progresso";
import { pontoDePartidaSkills, recomendar } from "@/lib/perfil";
import { modelos } from "@/lib/planos";
import { useStored } from "@/lib/store";
import { ComoFoi, Missoes, type CronometroSalvo } from "@/components/Missoes";
import { adaptarMissao, ajustarIntensidade, comecarJornada, desmarcarCronometro, ehIntensidade, intensidadeDoPerfil, type Intensidade, estadoValido, estadoVazio, marcarCronometro, missoesDoDia, missoesEmTexto, pularMissao, rotinaDaMissao, trocarMissao, xpMissoes, type EstadoMissoes } from "@/lib/missoes";
import { consumoHoje } from "@/lib/feedback";
import { CardPersonagem, FichaPersonagem, SubidaDeRank } from "@/components/Personagem";
import { fichaEmTexto, montarFicha, ordemRank } from "@/lib/rpg";
import { diaDaJornada, diasCumpridos, situacaoDe, guiadasFeitas } from "@/lib/missoes";
import type { TomPersonal } from "@/lib/feedback";
import { timer } from "@/lib/timer";
import { criarAvaliacao } from "@/lib/plano";
import type { PreferenciasDieta } from "@/lib/nutricao";
import type { AvaliacaoSalva, DiaDieta, Exercicio, FotoEvolucao, MuscleKey, Perfil, Pesagem, Rotina, Sessao } from "@/lib/types";
import { cn, fmtDuracao, uid } from "@/lib/utils";
import { Bot, ChartLine, ChevronRight, Dumbbell, Flame, House, Loader2, Salad, Search, Sparkles, Trophy, UserRound } from "lucide-react";
import { CardDesafioInicio, DesafiosProntos } from "@/components/DesafiosProntos";
import { buscarDesafioPronto, rotinaDoDia } from "@/lib/desafios-prontos";
import { dataLocal as dataLocalD, desafiosEmTexto, entrarNoDesafio, inscricoesValidas, progressoDesafio, type InscricaoDesafio } from "@/lib/desafios-progresso";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";

const abas: { id: AbaApp; label: string; icon: typeof Search }[] = [
  { id: "inicio", label: "Início", icon: House },
  { id: "treinos", label: "Treinos", icon: Dumbbell },
  { id: "dieta", label: "Dieta", icon: Salad },
  { id: "progresso", label: "Progresso", icon: ChartLine },
  { id: "jogo", label: "Jogo", icon: Trophy },
  { id: "personal", label: "Personal", icon: Bot }
];
const abasMovel = abas.filter((a) => a.id !== "personal");

const hojeStr = () => new Date().toLocaleDateString("sv-SE"); // AAAA-MM-DD no fuso local
const diaVazio = (): DiaDieta => ({ data: hojeStr(), feitas: [], agua: 0, variantes: {} });

export default function Home() {
  const [exercicios, setExercicios] = useState<Exercicio[]>([]);
  const [carregando, setCarregando] = useState(true);
  const [aba, setAbaState] = useState<AbaApp>("inicio");
  const [subTreino, setSubTreino] = useState<"plano" | "skills">("plano");
  const [detalheId, setDetalheId] = useState<string | null>(null);

  const [rotinas, setRotinas] = useStored<Rotina[]>("fitbio:rotinas", []);
  const [historico, setHistorico, historicoPronto] = useStored<Sessao[]>("fitbio:historico", []);
  const [sessao, setSessao] = useStored<Sessao | null>("fitbio:sessao", null);
  const [favoritos, setFavoritos] = useStored<string[]>("fitbio:favoritos", []);
  const [skillsProg, setSkillsProg] = useStored<Record<string, number>>("fitbio:skills", {});
  const [perfil, setPerfil, perfilPronto] = useStored<Perfil | null>("fitbio:perfil", null);
  const [avaliacaoPulada, setAvaliacaoPulada, puladaPronta] = useStored<boolean>("fitbio:avaliacao-pulada", false);
  const [pesagens, setPesagens, pesagensProntas] = useStored<Pesagem[]>("fitbio:pesos", []);
  const [fotos, setFotos] = useStored<FotoEvolucao[]>("fitbio:fotos", []);
  const [dia, setDia, diaPronto] = useStored<DiaDieta>("fitbio:dieta-dia", diaVazio());
  const [prefDieta, setPrefDieta, prefDietaPronta] = useStored<PreferenciasDieta | null>("fitbio:dieta-pref", null);
  const [restricoes, setRestricoes] = useStored<Restricoes>("fitbio:restricoes", restricoesVazias);
  const [ajuste, setAjuste] = useStored<AjusteMetas | null>("fitbio:ajuste", null);
  const [dietaHist, setDietaHist, dietaHistPronto] = useStored<DiaResumo[]>("fitbio:dieta-hist", []);
  const [ultimoBackup, setUltimoBackup] = useStored<string>("fitbio:backup", "");
  const [tema, setTema] = useStored<"verde" | "vermelho">("fitbio:tema", "verde");
  const [tomPersonal, setTomPersonal] = useStored<TomPersonal>("fitbio:tom-personal", "direto");
  const [ultimoPuxao, setUltimoPuxao] = useStored<string | null>("fitbio:ultimo-puxao", null);
  const [avaliacoes, setAvaliacoes, avaliacoesProntas] = useStored<AvaliacaoSalva[]>("fitbio:avaliacoes", []);
  const [migrado, setMigrado, migradoPronto] = useStored<boolean>("fitbio:avaliacoes-migrado", false);
  const [planoAberto, setPlanoAberto] = useState<AvaliacaoSalva | null>(null);
  const [avaliacaoAberta, setAvaliacaoAberta] = useState(false);
  const [treinoAberto, setTreinoAberto] = useState<Rotina | null>(null);
  const [pedidoIA, setPedidoIA] = useState<{ texto: string; n: number; imagem?: string } | null>(null);
  const [musculoIA, setMusculoIA] = useState<{ m: MuscleKey; n: number } | null>(null);
  const fecharTreino = useCallback(() => setTreinoAberto(null), []);
  const [conquistasAbertas, setConquistasAbertas] = useState(false);
  const [subJogo, setSubJogo] = useState<SubJogo>("missoes");
  const [registroAberto, setRegistroAberto] = useState(false);
  const [checkinAberto, setCheckinAberto] = useState(false);
  const [checkins, setCheckins] = useStored<CheckIn[]>("fitbio:checkins", []);
  const fecharConquistas = useCallback(() => setConquistasAbertas(false), []);

  const [tentativa, setTentativa] = useState(0);
  useEffect(() => {
    setCarregando(true);
    carregarExercicios()
      .then((d) => setExercicios(d))
      .catch(() => setExercicios([])) // sem internet no primeiro acesso: mostra "tentar de novo"
      .finally(() => setCarregando(false));
  }, [tentativa]);
  useEffect(() => {
    const h = window.location.hash.slice(1) as AbaApp;
    if (h === "desafios") { setSubJogo("desafios"); setAbaState("jogo"); }
    else if (abas.some((a) => a.id === h) || h === "exercicios") setAbaState(h);
  }, []);

  // relógio do dia: com o app aberto (PWA em segundo plano) o dia também precisa virar
  const [tickDia, setTickDia] = useState(0);
  useEffect(() => {
    const tocar = () => setTickDia((n) => n + 1);
    const t = setInterval(tocar, 60_000);
    document.addEventListener("visibilitychange", tocar);
    window.addEventListener("focus", tocar);
    return () => {
      clearInterval(t);
      document.removeEventListener("visibilitychange", tocar);
      window.removeEventListener("focus", tocar);
    };
  }, []);

  // Novo dia: zera refeições e água
  useEffect(() => {
    if (diaPronto && dia.data !== hojeStr()) {
      // fecha o dia anterior no histórico (base para o Personal medir a aderência); só conta refeições do cardápio atual
      const total = prefDieta?.refeicoes ?? 5;
      const validas = idsRefeicoes(total);
      const feitas = Math.min(total, dia.feitas.filter((id) => validas.includes(id)).length);
      if (dia.feitas.length || dia.agua) setDietaHist((h) => [...h.filter((d) => d.data !== dia.data), { data: dia.data, feitas, total, agua: dia.agua }].slice(-60));
      setDia(diaVazio());
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [diaPronto, dia.data, setDia, tickDia]);

  useEffect(() => {
    document.documentElement.dataset.tema = tema === "vermelho" ? "vermelho" : "verde";
  }, [tema]);

  const setAba = useCallback((a: AbaApp) => {
    if (a === "desafios") {
      setSubJogo("desafios");
      a = "jogo";
    }
    setAbaState(a);
    history.replaceState(null, "", `#${a}`);
    window.scrollTo({ top: 0 });
  }, []);

  const mapa = useMemo(() => new Map(exercicios.map((e) => [e.id, e])), [exercicios]);
  const detalhe = detalheId ? mapa.get(detalheId) ?? null : null;
  const [agendaSalva, setAgendaSalva] = useStored<AgendaSalva | null>("fitbio:agenda", null);
  const [missoesBrutas, setMissoesBrutas] = useStored<EstadoMissoes>("fitbio:missoes", estadoVazio());
  const [cronoMissao, setCronoMissao] = useStored<CronometroSalvo | null>("fitbio:missoes-crono", null);
  const [intensidadeSalva, setIntensidade] = useStored<Intensidade | null>("fitbio:missoes-intensidade", null);
  const [comoFoi, setComoFoi] = useState<string | null>(null);
  const [inscricoesBrutas, setInscricoesBrutas] = useStored<InscricaoDesafio[]>("fitbio:desafios-prontos", []);
  const inscricoes = useMemo(() => inscricoesValidas(inscricoesBrutas), [inscricoesBrutas]);
  const vivoDesafios = useRef(inscricoes);
  vivoDesafios.current = inscricoes;
  const setInscricoes = useCallback(
    (f: (l: InscricaoDesafio[]) => InscricaoDesafio[]) => {
      const nova = f(vivoDesafios.current);
      vivoDesafios.current = nova;
      setInscricoesBrutas(nova);
    },
    [setInscricoesBrutas]
  );
  const diasParado = useMemo(() => {
    const ult = historico.reduce<string | null>((m, s) => {
      const d = s.fim ?? s.inicio;
      return !m || d > m ? d : m;
    }, null);
    if (!ult) return null;
    return Math.max(0, Math.floor((Date.parse(dataLocalD(new Date()) + "T12:00:00") - Date.parse(dataLocalD(ult) + "T12:00:00")) / 86400000));
  }, [historico]);
  const hojeDesafio = hojeStr();
  const textoDesafios = useMemo(() => desafiosEmTexto(inscricoes, historico, hojeDesafio), [inscricoes, historico, hojeDesafio]);
  const recBase = useMemo(() => (perfil ? recomendar(perfil) : null), [perfil]);
  // plano com os dias que a pessoa escolheu no calendário (ignorado se o plano mudou)
  const rec = useMemo(() => (recBase ? aplicarAgenda(recBase, agendaSalva) : null), [recBase, agendaSalva]);
  const agendaPersonalizada = !!recBase && agendaValida(recBase, agendaSalva);
  const metasBase = useMemo(() => (perfil ? calcularMetas(perfil) : null), [perfil]);
  const metas = useMemo(() => (metasBase ? aplicarAjuste(metasBase, ajuste) : null), [metasBase, ajuste]);
  // o questionário edita a lista de "não como"; ela mora nas restrições (mesma lista do Perfil e da IA)
  const salvarPrefDieta = (p: PreferenciasDieta) => {
    const { naoComo, ...resto } = p;
    setPrefDieta(resto);
    if (naoComo) {
      const r = { ...vivo.current.restricoes, alimentos: naoComo };
      vivo.current.restricoes = r;
      setRestricoes(r);
    }
  };
  const prefEfetiva = useMemo(() => (prefDieta ? { ...prefDieta, naoComo: restricoes.alimentos } : null), [prefDieta, restricoes.alimentos]);
  const progresso = useMemo(() => resumirProgresso(perfil, pesagens, historico, dietaHist), [perfil, pesagens, historico, dietaHist]);
  const proj = useMemo(() => (perfil && metasBase ? projetar(perfil, metasBase) : null), [perfil, metasBase]);

  // Gamificação: XP sempre recalculado a partir dos registros
  const totalRefeicoes = prefDieta?.refeicoes ?? 5;
  const datasAvaliacoes = useMemo(() => avaliacoes.map((a) => ({ data: a.perfil.data })), [avaliacoes]);
  const xp = useMemo(
    () => calcularXP({ historico, dietaHist, dia, totalRefeicoes, pesagens, avaliacoes: datasAvaliacoes, missoes: xpMissoes(estadoValido(missoesBrutas)) }),
    [historico, dietaHist, dia, totalRefeicoes, pesagens, datasAvaliacoes, missoesBrutas]
  );
  const dadosProntos = historicoPronto && dietaHistPronto && diaPronto && pesagensProntas && avaliacoesProntas && prefDietaPronta;
  const liga = useLiga(xp.semana.id, xp.semana.xp, dadosProntos);

  // ---- Desafios com amigos (link ?desafio=CODIGO vindo do WhatsApp) ----
  const desafios = useDesafios(xp, dadosProntos);
  const [desafiosAbertos, setDesafiosAbertos] = useState(false);
  const [convite, setConvite] = useState<string | null>(null);
  useEffect(() => {
    const url = new URL(window.location.href);
    const c = (url.searchParams.get("desafio") || "").toUpperCase();
    if (url.searchParams.has("desafio")) {
      url.searchParams.delete("desafio");
      window.history.replaceState(null, "", url.pathname + url.search + url.hash);
    }
    if (CODIGO_DESAFIO.test(c)) setConvite(c);
  }, []);
  const resumoDesafios = useMemo(() => {
    const ativos = desafios.lista.filter((d) => !d.encerrado);
    const d = ativos[0];
    const eu = d?.membros.find((m) => m.eu);
    return {
      ativos: ativos.length,
      lider: d && eu ? `${d.nome}: você está em ${eu.posicao}º com ${unidade(d.metrica, eu.valor)}` : undefined,
      onAbrir: () => {
        setConquistasAbertas(false);
        setDesafiosAbertos(true);
      }
    };
  }, [desafios.lista]);

  // ---- Card "Hoje", registro rápido e check-in semanal ----
  const cardapioHoje = useMemo(() => (metas ? montarCardapio(metas.kcal, prefDieta ?? undefined) : []), [metas, prefDieta]);
  const metaCopos = metas ? Math.round(metas.agua / 250) : 8;
  const dadosSemana: DadosSemana = useMemo(
    () => ({ historico, dietaHist, dia, totalRefeicoes, pesagens, metaCopos, treinosMeta: perfil?.dias ?? 3 }),
    [historico, dietaHist, dia, totalRefeicoes, pesagens, metaCopos, perfil?.dias]
  );
  const metaSemana = useMemo(() => metaDaSemana(checkins, dadosSemana), [checkins, dadosSemana]);
  const inicioUso = useMemo(() => [perfil?.data, ...avaliacoes.map((a) => a.perfil.data), ...historico.map((h) => h.inicio)].filter(Boolean).sort()[0] ?? null, [perfil?.data, avaliacoes, historico]);
  const checkinPendente = dadosProntos && !!perfil && precisaCheckin(checkins, dadosSemana, inicioUso);
  const resumoCheckin = useMemo(() => (checkinAberto ? resumoSemanaPassada(dadosSemana, checkins) : null), [checkinAberto, dadosSemana, checkins]);
  const hojeBrt = dataLocal(new Date().toISOString());
  const treinoFeitoHoje = historico.some((h) => h.fim && dataLocal(h.inicio) === hojeBrt && h.exercicios.some((e) => e.series.some((x) => x.feita)));
  const diaSemana = ["Dom", "Seg", "Ter", "Qua", "Qui", "Sex", "Sáb"][new Date().getDay()];
  const treinoDoDia = rec?.agenda.find((a) => a.dia === diaSemana)?.rotina ?? null;
  const treinoCard = treinoDoDia ?? rec?.agenda[0]?.rotina ?? null;
  const proximaRefeicao = cardapioHoje.find((r) => !dia.feitas.includes(r.id)) ?? null;

  // ---- Missões do dia + jornada de 66 dias ----
  const missoesSt = useMemo(() => estadoValido(missoesBrutas), [missoesBrutas]);
  const hojeMissao = dataLocalD(new Date());
  const consumo = useMemo(() => consumoHoje(dia, metas, prefEfetiva), [dia, metas, prefEfetiva]);
  const ctxMissoes = useMemo(
    () => ({
      historico,
      aguaOk: dia.agua >= metaCopos,
      proteinaOk: !!(consumo && metas && consumo.proteina >= metas.proteina * 0.95),
      agua: dia.agua,
      metaCopos,
      proteina: consumo?.proteina ?? 0,
      metaProteina: metas ? Math.round(metas.proteina) : undefined,
      treinoPlanoFeito: historico.some((h) => h.fim && dataLocalD(h.fim) === hojeMissao && !h.rotinaId?.startsWith("missao:") && !h.rotinaId?.startsWith("desafio:") && h.exercicios.some((e) => e.series.some((x) => x.feita)))
    }),
    [historico, dia.agua, metaCopos, consumo, metas, hojeMissao]
  );
  const intensidade: Intensidade = ehIntensidade(intensidadeSalva) ? intensidadeSalva : intensidadeDoPerfil(perfil?.nivel);
  const listaMissoes = useMemo(
    () => missoesDoDia(missoesSt, hojeMissao, { treinoNoPlano: !!treinoDoDia, temMetas: !!metas }).map((m) => adaptarMissao(m, intensidade)),
    [missoesSt, hojeMissao, treinoDoDia, metas, intensidade]
  );
  const textoMissoes = useMemo(() => missoesEmTexto(missoesSt, hojeMissao, listaMissoes, ctxMissoes), [missoesSt, hojeMissao, listaMissoes, ctxMissoes]);
  const mudarMissoes = (f: (s: EstadoMissoes) => EstadoMissoes) => setMissoesBrutas((s) => f(estadoValido(s)));

  // ---- Modo personagem (RPG) ----
  const cumpridosJornada = useMemo(() => diasCumpridos(missoesSt, historico, hojeMissao), [missoesSt, historico, hojeMissao]);
  const diaJornadaAtual = diaDaJornada(missoesSt.inicio, hojeMissao);
  const ficha = useMemo(
    () =>
      montarFicha({
        historico,
        missoes: missoesSt,
        dietaHist,
        hoje: hojeMissao,
        hojeDieta: { agua: dia.agua, completa: cardapioHoje.length > 0 && cardapioHoje.every((r) => dia.feitas.includes(r.id)), proteinaOk: ctxMissoes.proteinaOk },
        metaCopos,
        diasCumpridos: cumpridosJornada
      }),
    [historico, missoesSt, dietaHist, hojeMissao, dia.agua, dia.feitas, cardapioHoje, ctxMissoes.proteinaOk, metaCopos, cumpridosJornada]
  );
  const [fichaAberta, setFichaAberta] = useState(false);
  const [rankVisto, setRankVisto, rankVistoPronto] = useStored<string>("fitbio:rpg-rank-visto", "E");
  const rankNovo = rankVistoPronto && missoesSt.inicio && ordemRank(ficha.rank.atual.letra) > ordemRank(rankVisto) ? ficha.rank.atual : null;

  function concluirCheckin(meta: MetaSemana | null, pedirAnalise: boolean) {
    const resumo = resumoSemanaPassada(dadosSemana, checkins);
    const semana = semanaISO(hojeBrt).id;
    setCheckins((l) => [...l.filter((c) => c.semana !== semana), { semana, criado: new Date().toISOString(), resumo, meta }].slice(-26));
    setCheckinAberto(false);
    if (pedirAnalise) {
      setPedidoIA({ texto: textoCheckinParaIA(resumo, meta), n: Date.now() });
      setAba("personal");
    }
  }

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

  /** Ajusta a avaliação atual sem refazer: atualiza o perfil e regera o plano salvo (mesmo id e data) */
  function ajustarAvaliacao(patch: Partial<Perfil>) {
    if (!perfil) return;
    const novo: Perfil = { ...perfil, ...patch };
    setPerfil(novo);
    const m = calcularMetas(novo);
    const nova = criarAvaliacao(novo, m, projetar(novo, m), recomendar(novo), mapa);
    setAvaliacoes((l) => {
      if (!l.length) return [nova];
      const ultima = [...l].sort((a, b) => b.perfil.data.localeCompare(a.perfil.data))[0];
      return l.map((a) => (a.id === ultima.id ? { ...nova, id: a.id } : a));
    });
  }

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

  function replanejar() {
    setPedidoIA({
      texto: "Replaneje meu plano: leia meu progresso real (peso, treinos e dieta), diga em poucas frases o que está acontecendo e AJUSTE agora o que for preciso (metas de calorias/proteína, rotinas e dieta), respeitando minhas restrições.",
      n: Date.now()
    });
    setAba("personal");
  }

  function finalizar() {
    if (!sessao) return;
    const final: Sessao = { ...sessao, fim: new Date().toISOString(), exercicios: sessao.exercicios.filter((e) => e.series.some((s) => s.feita)) };
    setHistorico((h) => [final, ...h]);
    if (sessao.rotinaId?.startsWith("missao:") && final.exercicios.length) setComoFoi(sessao.rotinaNome);
    setSessao(null);
    timer.stop();
    setAba("progresso");
  }

  function addToSessao(exId: string) {
    setSessao((s) => (s ? { ...s, exercicios: [...s.exercicios, novoExercicioSessao(exId, historico)] } : s));
  }

  // Estado sempre atual para a IA (vários passos de ferramentas no mesmo turno)
  const snap = { exercicios, rotinas, favoritos, dia, prefDieta: prefEfetiva, metas, perfil, pesagens, sessao, avaliacaoAtual, historico, restricoes, ajuste, progresso, tema, tomPersonal, ultimoPuxao };
  const vivo = useRef(snap);
  vivo.current = snap;

  const acoesIA: Acoes = {
    estado: () => {
      const v = vivo.current;
      return { exercicios: v.exercicios, rotinas: v.rotinas, favoritos: v.favoritos, dia: v.dia, pref: v.prefDieta, metas: v.metas, perfil: v.perfil, pesagens: v.pesagens, sessaoAtiva: !!v.sessao, restricoes: v.restricoes, ajuste: v.ajuste, progresso: v.progresso, tema: v.tema, tomPersonal: v.tomPersonal, ultimoPuxao: v.ultimoPuxao };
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
    confirmar: (m) => confirm(m),
    excluirRotina: (id) => {
      // confirmação feita pelo app (não depende da IA ter perguntado)
      const r = vivo.current.rotinas.find((x) => x.id === id);
      if (!confirm(`O Personal quer apagar a rotina “${r?.nome ?? "?"}”. Confirma?`)) return false;
      vivo.current.rotinas = vivo.current.rotinas.filter((x) => x.id !== id);
      setRotinas((l) => l.filter((x) => x.id !== id));
      return true;
    },
    iniciarRotina: (id) => iniciar(id ? vivo.current.rotinas.find((r) => r.id === id) ?? null : null),
    definirDieta: (p) => {
      setPrefDieta(p);
      // mantém o que já foi feito hoje nas refeições que continuam no cardápio; as que saíram não contam mais
      const validas = idsRefeicoes(p.refeicoes);
      setDia((d) => ({
        ...d,
        variantes: {},
        feitas: d.feitas.filter((id) => validas.includes(id)),
        personalizadas: Object.fromEntries(Object.entries(d.personalizadas ?? {}).filter(([id]) => validas.includes(id)))
      }));
    },
    marcarRefeicao: (id, feita) => setDia((d) => ({ ...d, feitas: feita ? (d.feitas.includes(id) ? d.feitas : [...d.feitas, id]) : d.feitas.filter((x) => x !== id) })),
    definirRefeicaoDia: (id, r, feita) =>
      setDia((d) => {
        const personalizadas = { ...(d.personalizadas ?? {}) };
        const variantes = { ...d.variantes };
        if (r) {
          personalizadas[id] = r;
          variantes[id] = 0;
        } else {
          delete personalizadas[id];
          delete variantes[id];
        }
        let feitas = d.feitas;
        if (feita === true && !feitas.includes(id)) feitas = [...feitas, id];
        if (feita === false) feitas = feitas.filter((x) => x !== id);
        return { ...d, personalizadas, variantes, feitas };
      }),
    registrarExtra: (x) => setDia((d) => ({ ...d, extras: [...(d.extras ?? []), x] })),
    removerExtra: (id) => setDia((d) => ({ ...d, extras: (d.extras ?? []).filter((x) => x.id !== id) })),
    ajustarAgua: (delta) => setDia((d) => ({ ...d, agua: Math.max(0, d.agua + delta) })),
    registrarPeso: (peso, cintura) => setPesagens((l) => [...l, { data: new Date().toISOString(), peso, cintura }]),
    favoritar: (id, valor) => setFavoritos((f) => (valor ? (f.includes(id) ? f : [...f, id]) : f.filter((x) => x !== id))),
    abrirAvaliacao: () => setAvaliacaoAberta(true),
    abrirPlano: () => {
      if (vivo.current.avaliacaoAtual) setPlanoAberto(vivo.current.avaliacaoAtual);
    },
    definirRestricoes: (r) => {
      vivo.current.restricoes = r;
      setRestricoes(r);
    },
    ajustarMetas: (a) => setAjuste(a),
    atualizarPerfil: (patch) => ajustarAvaliacao(patch),
    entrarDesafio: (id) => {
      const r = entrarNoDesafio(vivoDesafios.current, id);
      if (!r.ok) return r.motivo;
      setInscricoes(() => r.lista);
      return null;
    },
    fazerDiaDesafio: (id) => {
      const d = buscarDesafioPronto(id);
      const insc = vivoDesafios.current.find((i) => i.id === id && i.status === "ativo");
      if (!d || !insc) return "A pessoa não está nesse desafio. Use entrar_desafio antes.";
      const p = progressoDesafio(d, insc, historico);
      if (!p.proximo) return "Esse desafio já terminou: falta só pegar a medalha na aba Desafios.";
      iniciar(rotinaDoDia(d, p.proximo));
      return null;
    },
    definirTema: (t) => setTema(t),
    marcarPuxao: () => {
      const agora = new Date().toISOString();
      vivo.current = { ...vivo.current, ultimoPuxao: agora };
      setUltimoPuxao(agora);
    }
  };

  // "Desfazer" do Personal: foto do que a IA pode mudar, tirada antes de cada resposta
  const pontoIA = {
    salvar: () => {
      const v = vivo.current;
      return structuredClone({ rotinas: v.rotinas, favoritos: v.favoritos, dia: v.dia, prefDieta, perfil: v.perfil, pesagens: v.pesagens, sessao: v.sessao, restricoes: v.restricoes, ajuste: v.ajuste, tema: v.tema });
    },
    restaurar: (f: unknown) => {
      const x = f as ReturnType<typeof pontoIA.salvar>;
      vivo.current = { ...vivo.current, ...x, prefDieta: vivo.current.prefDieta };
      setRotinas(x.rotinas);
      setFavoritos(x.favoritos);
      setDia(x.dia);
      setPrefDieta(x.prefDieta);
      setPerfil(x.perfil);
      setPesagens(x.pesagens);
      setSessao(x.sessao);
      setRestricoes(x.restricoes);
      setAjuste(x.ajuste);
      setTema(x.tema);
    }
  };

  const guiadasHoje = guiadasFeitas(historico);
  const resumoMissoes = { total: listaMissoes.length, feitas: listaMissoes.filter((m) => situacaoDe(m, missoesSt, hojeMissao, ctxMissoes, guiadasHoje) === "feita").length };
  const nodePersonagem = (
    <>{missoesSt.inicio ? (
                    <CardPersonagem
                      ficha={ficha}
                      nivel={xp.nivel}
                      xpPct={xp.xpParaProximo ? (xp.xpNoNivel / xp.xpParaProximo) * 100 : 0}
                      xpFalta={xp.xpParaProximo ? Math.max(0, xp.xpParaProximo - xp.xpNoNivel) : undefined}
                      diaJornada={diaJornadaAtual}
                      nome={liga.local?.apelido}
                      divisao={liga.local && liga.cache ? DIVISOES[liga.cache.divisao] ?? null : null}
                      onAbrir={() => setFichaAberta(true)}
                    />
                  ) : null}</>
  );
  const nodeMissoes = (
    <Missoes
                    st={missoesSt}
                    hoje={hojeMissao}
                    lista={listaMissoes}
                    xpTotal={xp.total}
                    seqDias={ficha.seq.atual}
                    intensidade={intensidade}
                    onIntensidade={setIntensidade}
                    ctx={ctxMissoes}
                    crono={cronoMissao}
                    setCrono={setCronoMissao}
                    onComecarJornada={() => mudarMissoes((s) => comecarJornada(s, hojeMissao))}
                    onGuiado={(m) => {
                      mudarMissoes((s) => (s.inicio ? s : comecarJornada(s, hojeMissao)));
                      iniciar(rotinaDaMissao(m, hojeMissao));
                    }}
                    onHabito={(m) => {
                      if (m.id === "treino-plano") treinoCard && iniciar(treinoCard);
                      else setAba("dieta");
                    }}
                    onConcluirCronometro={(m, seg) => mudarMissoes((s) => marcarCronometro(s, hojeMissao, m.id, seg))}
                    onDesfazerCronometro={(m) => mudarMissoes((s) => desmarcarCronometro(s, hojeMissao, m.id))}
                    onTrocar={(m) => mudarMissoes((s) => trocarMissao(s, hojeMissao, m.id, !!metas))}
                    onPular={(m, v) => mudarMissoes((s) => pularMissao(s, hojeMissao, m.id, v))}
                  />
  );
  return (
    <SexoCorpoContext.Provider value={perfil?.sexo ?? "M"}>
    <div className="min-h-screen pb-[calc(10rem+env(safe-area-inset-bottom))] md:pb-10">
      <header className="sticky top-0 z-30 border-b border-zinc-900 bg-[#09090b]/90 pt-[env(safe-area-inset-top)] backdrop-blur-xl">
        <div className="mx-auto flex h-16 max-w-6xl items-center gap-1.5 px-3 min-[360px]:gap-3 min-[360px]:px-4 md:h-[72px] lg:gap-4">
          <button onClick={() => setAba("inicio")} className="flex shrink-0 items-center gap-2">
            <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-lime-400 text-zinc-950"><Dumbbell className="h-5 w-5" /></span>
            <span className="whitespace-nowrap font-display md:max-lg:hidden text-sm min-[360px]:text-lg font-bold leading-none text-white">Meu <span className="text-lime-400">Personal</span></span>
          </button>
          <nav className="ml-2 hidden min-w-0 gap-0.5 md:flex lg:ml-6 lg:gap-1">
            {abas.map((a) => (
              <button
                key={a.id}
                onClick={() => setAba(a.id)}
                className={cn("flex items-center gap-2 whitespace-nowrap rounded-2xl px-3 py-2 text-sm font-semibold transition lg:px-4", aba === a.id ? (a.id === "jogo" ? "bg-zinc-800 text-amber-300" : "bg-zinc-800 text-lime-300") : a.id === "jogo" ? "text-amber-400/80 hover:text-amber-300" : "text-zinc-400 hover:text-white")}
              >
                <a.icon className="hidden h-4 w-4 shrink-0 lg:block" /> {a.label}
              </button>
            ))}
          </nav>
          <div className="ml-auto flex shrink-0 items-center gap-1.5 min-[360px]:gap-2">
            {!perfil && (
              <button
                onClick={() => setAvaliacaoAberta(true)}
                aria-label="Fazer avaliação"
                className="flex items-center gap-1.5 whitespace-nowrap rounded-2xl border border-lime-400/50 bg-lime-400/10 px-2 py-2 text-[11px] min-[360px]:text-xs font-semibold text-lime-200 min-[360px]:px-3"
              >
                <Sparkles className="h-4 w-4" />
                <span className="hidden min-[400px]:inline min-[420px]:hidden">Avaliar</span>
                <span className="hidden min-[420px]:inline md:hidden xl:inline">Fazer avaliação</span>
              </button>
            )}
            <button
              onClick={() => setAba("perfil")}
              aria-label={perfil ? `Perfil (nível ${perfil.nivel})` : "Perfil"}
              aria-current={aba === "perfil" ? "page" : undefined}
              className={cn(
                "flex items-center gap-2 rounded-full border p-1 transition lg:pr-3",
                aba === "perfil" ? "border-lime-400 bg-lime-400/10" : "border-zinc-800 hover:border-zinc-600"
              )}
            >
              <span className={cn("grid h-8 w-8 place-items-center rounded-full", aba === "perfil" ? "bg-lime-400 text-zinc-950" : "bg-zinc-800 text-lime-400")}>
                <UserRound className="h-[18px] w-[18px]" />
              </span>
              {perfil && <span className="hidden text-xs font-semibold text-zinc-300 lg:inline">{perfil.nivel}</span>}
            </button>
          </div>
        </div>
      </header>

      {sessao && aba !== "treinos" && (
        <button onClick={() => setAba("treinos")} className="sticky top-[calc(4rem+env(safe-area-inset-top))] z-20 flex w-full items-center justify-center gap-2 bg-lime-400 px-4 py-2 text-[13px] font-semibold leading-snug text-zinc-950 [text-wrap:balance] md:top-[calc(72px+env(safe-area-inset-top))]">
          <span className="h-2 w-2 shrink-0 animate-pulse rounded-full bg-zinc-950" />
          Treino em andamento ({fmtDuracao(sessao.inicio)}) — toque para continuar
        </button>
      )}

      <main className="mx-auto max-w-6xl px-4 py-5">
        {carregando ? (
          <div className="flex flex-col items-center justify-center py-32 text-zinc-400">
            <Loader2 className="mb-3 h-8 w-8 animate-spin text-lime-400" />
            Carregando a biblioteca de exercícios…
            <span className="mt-1 text-xs text-zinc-500">Na primeira vez pode levar alguns segundos; depois funciona até sem internet.</span>
          </div>
        ) : exercicios.length === 0 ? (
          <div className="flex flex-col items-center gap-4 py-32 text-center text-zinc-400">
            Não consegui carregar os exercícios. Confira a internet e tente de novo.
            <button onClick={() => setTentativa((n) => n + 1)} className="rounded-full bg-lime-400 px-5 py-2.5 text-sm font-semibold text-zinc-950 hover:bg-lime-300">
              Tentar de novo
            </button>
          </div>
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
                progresso={progresso}
                onReplanejar={replanejar}
                pref={prefDieta}
                cardJogo={
                  <ResumoJogo
                    xp={xp}
                    liga={liga}
                    iniciou={!!missoesSt.inicio}
                    diaJornada={diaJornadaAtual}
                    feitas={resumoMissoes.feitas}
                    total={resumoMissoes.total}
                    onAbrir={(sub) => { setSubJogo(sub); setAba("jogo"); }}
                  />
                }
                cardDesafio={<CardDesafioInicio inscricoes={inscricoes} historico={historico} diasParado={diasParado} irParaDesafios={() => setAba("desafios")} onIniciar={iniciar} />}
                cardHoje={
                  perfil ? (
                    <CardHoje
                      treino={treinoCard ? { nome: treinoCard.nome, minutos: duracaoRotina(treinoCard), deHoje: !!treinoDoDia } : null}
                      treinoFeito={treinoFeitoHoje}
                      onTreino={() => treinoCard && iniciar(treinoCard)}
                      agua={dia.agua}
                      metaCopos={metaCopos}
                      onAgua={() => setDia((d) => ({ ...d, agua: d.agua + 1 }))}
                      refeicao={proximaRefeicao ? (() => { const op = opcaoEscolhida(proximaRefeicao, dia).op ?? proximaRefeicao.opcoes[0]; return { nome: proximaRefeicao.nome, titulo: op?.titulo ?? "", kcal: Math.round(op?.kcal ?? 0) }; })() : null}
                      refeicoesFeitas={cardapioHoje.filter((r) => dia.feitas.includes(r.id)).length}
                      refeicoesTotal={cardapioHoje.length}
                      onMarcarRefeicao={() => proximaRefeicao && setDia((d) => (d.feitas.includes(proximaRefeicao.id) ? d : { ...d, feitas: [...d.feitas, proximaRefeicao.id] }))}
                      onRegistrar={() => setRegistroAberto(true)}
                      meta={metaSemana.checkin?.meta && metaSemana.progresso ? { texto: metaSemana.checkin.meta.texto, ...metaSemana.progresso } : null}
                      checkinPendente={checkinPendente}
                      onCheckin={() => setCheckinAberto(true)}
                    />
                  ) : null
                }
                backupAntigo={historico.length > 0 && (!ultimoBackup || Date.now() - new Date(ultimoBackup).getTime() > 14 * 24 * 3600 * 1000)}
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
                  <SegmentTabs
                    opcoes={[
                      { id: "plano", label: "Rotinas" },
                      { id: "skills", label: "Skills" },
                      { id: "biblioteca", label: "Biblioteca" }
                    ]}
                    valor={subTreino}
                    onChange={(s) => (s === "biblioteca" ? setAba("exercicios") : setSubTreino(s))}
                  />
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
                      rec={rec}
                      agendaPersonalizada={agendaPersonalizada}
                      onMoverTreino={(slot, d) => recBase && setAgendaSalva(moverTreino(recBase, agendaSalva, slot, d))}
                      onRestaurarAgenda={() => setAgendaSalva(null)}
                    />
                  ) : (
                    <Skills mapa={mapa} progresso={skillsProg} setProgresso={setSkillsProg} onOpen={setDetalheId} />
                  )}
                </div>
              ))}

            {aba === "dieta" && <Dieta perfil={perfil} metas={metas} dia={dia} setDia={setDia} onAvaliar={() => setAvaliacaoAberta(true)} pref={prefEfetiva} setPref={salvarPrefDieta} onRegistrar={() => setRegistroAberto(true)} onConversar={(texto) => { setPedidoIA({ texto, n: Date.now() }); setAba("personal"); }} />}

            {aba === "progresso" && (
              <div className="space-y-8">
                <button onClick={() => setConquistasAbertas(true)} className="flex w-full items-center gap-3 rounded-[22px] border border-zinc-800/80 bg-zinc-900/70 p-3.5 text-left transition hover:border-lime-400/50">
                  <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-lime-400/15 text-lime-400"><Trophy className="h-5 w-5" /></span>
                  <span className="min-w-0 flex-1">
                    <span className="block font-display font-bold text-white">Nível e medalhas</span>
                    <span className="block text-xs text-zinc-400">Nível {xp.nivel} · {xp.total.toLocaleString("pt-BR")} XP · {xp.conquistas.filter((c) => c.ganha).length}/{xp.conquistas.length} conquistas</span>
                  </span>
                  <ChevronRight className="h-5 w-5 shrink-0 text-zinc-400" />
                </button>
                {perfil && (
                  <section className="rounded-3xl border border-lime-400/30 bg-lime-400/10 p-4">
                    <p className="text-[11px] font-bold uppercase tracking-wider text-lime-300">Leitura do Personal</p>
                    <p className="mt-1 text-sm text-zinc-200">{progresso.leitura}</p>
                    <div className="mt-3 grid grid-cols-3 gap-2 text-center text-xs">
                      <div className="rounded-2xl bg-zinc-950/60 p-2"><p className="text-base font-black tabular-nums text-white">{progresso.ritmoSemanal === null ? "—" : `${progresso.ritmoSemanal > 0 ? "+" : ""}${progresso.ritmoSemanal.toLocaleString("pt-BR")}`}</p><p className="text-zinc-400">kg/semana</p></div>
                      <div className="rounded-2xl bg-zinc-950/60 p-2"><p className="text-base font-black tabular-nums text-white">{progresso.treinosPorSemana.at(-1)}/{progresso.treinosPlanejados}</p><p className="text-zinc-400">treinos na semana</p></div>
                      <div className="rounded-2xl bg-zinc-950/60 p-2"><p className="text-base font-black tabular-nums text-white">{progresso.aderenciaDieta === null ? "—" : `${progresso.aderenciaDieta}%`}</p><p className="text-zinc-400">dieta seguida</p></div>
                    </div>
                    <button onClick={replanejar} className="mt-3 inline-flex items-center gap-2 rounded-full bg-lime-400 px-4 py-2 text-xs font-bold text-zinc-950 transition hover:bg-lime-300">
                      <Sparkles className="h-3.5 w-3.5" /> Replanejar com a IA
                    </button>
                  </section>
                )}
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
              <PersonalIA contexto={{ perfil, metas, avaliacao: avaliacaoAtual, pref: prefEfetiva, historico, rotinas, exercicios, progresso, restricoes, ajuste, semana: rec?.agenda.map((a) => ({ dia: a.dia, rotina: a.rotina.nome })), semanaPersonalizada: agendaPersonalizada, desafios: `${textoDesafios}\n${textoMissoes}\n${fichaEmTexto(ficha)}`, metaSemana: metaSemana.checkin?.meta && metaSemana.progresso ? `${metaSemana.checkin.meta.texto} (${metaSemana.progresso.atual}/${metaSemana.progresso.alvo} até agora)` : null }} acoes={acoesIA} pedido={pedidoIA} ponto={pontoIA} />
            </div>

            {aba === "jogo" && (
              <Jogo
                sub={subJogo}
                setSub={setSubJogo}
                xp={xp}
                liga={liga}
                diaJornada={missoesSt.inicio ? diaJornadaAtual : null}
                onFicha={() => setFichaAberta(true)}
                personagem={nodePersonagem}
                missoes={nodeMissoes}
                desafios={<DesafiosProntos inscricoes={inscricoes} setInscricoes={setInscricoes} historico={historico} mapa={mapa} onIniciar={iniciar} diasParado={diasParado} />}
              />
            )}
            {aba === "perfil" && (
              <PerfilTela
                perfil={perfil}
                onAjustarPerfil={ajustarAvaliacao}
                metas={metas}
                ajuste={ajuste}
                setAjuste={setAjuste}
                avaliacao={avaliacaoAtual}
                restricoes={restricoes}
                setRestricoes={setRestricoes}
                exercicios={exercicios}
                tema={tema}
                setTema={setTema}
                tomPersonal={tomPersonal}
                setTomPersonal={setTomPersonal}
                onBackup={() => setUltimoBackup(new Date().toISOString())}
                onAvaliar={() => setAvaliacaoAberta(true)}
                onVerPlano={setPlanoAberto}
              />
            )}

            {aba === "exercicios" && (
              <Explorar exercicios={exercicios.filter((e) => !restricoes.exercicios.includes(e.id))} favoritos={favoritos} onToggleFav={toggleFav} onOpen={setDetalheId} nivelPerfil={perfil?.nivel ?? null} musculoExterno={musculoIA} />
            )}
          </>
        )}
        {(aba === "inicio" || aba === "treinos" || aba === "dieta" || aba === "progresso" || aba === "jogo") && (
          <p className="pb-2 pt-8 text-center text-xs text-zinc-500">Desenvolvido por Leandro Muniz</p>
        )}
      </main>

      <nav className="fixed bottom-0 left-0 right-0 z-40 grid grid-cols-5 border-t border-zinc-900 bg-[#09090b]/95 px-1 pb-[env(safe-area-inset-bottom)] backdrop-blur-xl md:hidden">
        {abasMovel.map((a) => (
          <button key={a.id} onClick={() => setAba(a.id)} className={cn("flex min-w-0 flex-col items-center gap-1 pb-2.5 pt-2.5 text-[10px] font-semibold leading-tight tracking-[-0.03em] whitespace-nowrap min-[480px]:text-[11px] transition-colors", aba === a.id ? (a.id === "jogo" ? "text-amber-300" : "text-lime-400") : a.id === "jogo" ? "text-amber-400/70" : "text-zinc-400")}>
            <a.icon className="h-6 w-6" strokeWidth={aba === a.id ? 2.25 : 1.75} />
            {a.label}
          </button>
        ))}
      </nav>

      {aba !== "personal" && !sessao && (
        <button
          onClick={() => setAba("personal")}
          aria-label="Falar com o Personal"
          className="fixed bottom-[calc(5.25rem+env(safe-area-inset-bottom))] right-3 z-40 grid h-12 w-12 place-items-center rounded-full border border-lime-400/60 bg-zinc-900/95 text-lime-300 shadow-[0_8px_24px_-6px_rgba(0,0,0,0.8)] backdrop-blur transition active:scale-95 md:bottom-6 md:right-6"
        >
          <Bot className="h-6 w-6" />
        </button>
      )}

      <TreinoDetalhe
        rotina={treinoAberto}
        mapa={mapa}
        onClose={fecharTreino}
        onIniciar={(r) => { setTreinoAberto(null); iniciar(r); }}
        onOpen={setDetalheId}
      />

      {!sessao && (aba === "treinos" || aba === "exercicios") && <RestTimer />}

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

      <RegistroRefeicao
        open={registroAberto}
        onClose={() => setRegistroAberto(false)}
        refeicoes={cardapioHoje.map((r) => ({ id: r.id, nome: r.nome, feita: dia.feitas.includes(r.id) }))}
        onEnviar={(texto, imagem) => {
          setRegistroAberto(false);
          setPedidoIA({ texto, n: Date.now(), imagem });
          setAba("personal");
        }}
      />
      <FichaPersonagem aberto={fichaAberta} onFechar={() => setFichaAberta(false)} ficha={ficha} nivel={xp.nivel} xpNoNivel={xp.xpNoNivel} xpParaProximo={xp.xpParaProximo} diaJornada={diaJornadaAtual} />
      <ComoFoi
        nome={comoFoi}
        intensidade={intensidade}
        onFechar={() => setComoFoi(null)}
        onResponder={(r) => {
          setIntensidade(ajustarIntensidade(intensidade, r));
          setComoFoi(null);
        }}
      />
      <SubidaDeRank rank={rankNovo} classe={ficha.classe.nome} onFechar={() => setRankVisto(ficha.rank.atual.letra)} />
      <ModalCheckin open={checkinAberto} onClose={() => setCheckinAberto(false)} resumo={resumoCheckin} onConcluir={concluirCheckin} />
      <TelaConquistas open={conquistasAbertas} onClose={fecharConquistas} xp={xp} liga={liga} desafios={resumoDesafios} />
      <TelaDesafios open={desafiosAbertos} onClose={() => setDesafiosAbertos(false)} desafios={desafios} />
      <ConviteDesafio
        codigo={convite}
        desafios={desafios}
        onClose={() => setConvite(null)}
        onEntrou={() => {
          setConvite(null);
          setDesafiosAbertos(true);
        }}
      />
      <ToastXP total={xp.total} nivel={xp.nivel} pronto={dadosProntos} />

      <PlanoSheet avaliacao={planoAberto} onClose={() => setPlanoAberto(null)} />

      <Onboarding open={avaliacaoAberta} perfilAtual={perfil} mapa={mapa} onClose={fecharAvaliacao} onConcluir={concluirAvaliacao} />
    </div>
    </SexoCorpoContext.Provider>
  );
}
