import { musculosDaRotina } from "./musculos";
import type { Metas, Projecao } from "./nutricao";
import { perguntas, type Recomendacao } from "./perfil";
import type { AvaliacaoSalva, Exercicio, FasePlano, MetaPlano, Perfil, PlanoCompleto, Respostas } from "./types";
import { uid } from "./utils";

const DIA_MS = 86400000;
const dataSemana = (inicio: string, semana: number) => new Date(new Date(inicio).getTime() + semana * 7 * DIA_MS).toISOString();
const kg = (v: number) => v.toLocaleString("pt-BR", { maximumFractionDigits: 1 });

const objetivoTexto: Record<string, string> = {
  emagrecer: "Perder gordura e secar",
  condicionamento: "Melhorar o condicionamento",
  hipertrofia: "Ganhar massa muscular",
  forca: "Ficar mais forte",
  skills: "Aprender skills de calistenia",
  saude: "Saúde e qualidade de vida"
};

const testes: { id: keyof Respostas; nome: string }[] = [
  { id: "flexoes", nome: "Flexões" },
  { id: "barras", nome: "Barras fixas" },
  { id: "agachamentos", nome: "Agachamentos" },
  { id: "prancha", nome: "Prancha" }
];

function faixa(id: keyof Respostas, v: number) {
  const op = perguntas.find((p) => p.id === id)?.opcoes ?? [];
  return { atual: op[v]?.label, proxima: op[v + 1]?.label };
}

/** Duração do plano: o prazo da meta de gordura ou um ciclo de 12 semanas, em blocos de 4 */
function duracao(proj: Projecao) {
  const base = proj.semanas > 0 ? proj.semanas : 12;
  return Math.min(52, Math.max(8, Math.ceil(base / 4) * 4));
}

function dividirFases(total: number, iniciante: boolean): [number, number, number, number] {
  const f1 = iniciante ? Math.min(4, Math.floor(total / 3)) : 2;
  const f4 = Math.min(4, Math.max(2, Math.round(total * 0.2)));
  const resto = Math.max(2, total - f1 - f4);
  const f2 = Math.ceil(resto / 2);
  return [f1, f2, resto - f2, f4];
}

export function gerarPlano(p: Perfil, metas: Metas, proj: Projecao, rec: Recomendacao, mapa: Map<string, Exercicio>): PlanoCompleto {
  const semanas = duracao(proj);
  const iniciante = p.nivel === "Iniciante";
  const queima = p.objetivo === "emagrecer" || p.objetivo === "condicionamento";
  const perdeGordura = proj.semanas > 0 && proj.perder > 0;
  const ganhaPeso = proj.semanas > 0 && proj.ganhar > 0;
  const forca = p.objetivo === "forca";
  const hiper = p.objetivo === "hipertrofia";
  const pesoNa = (s: number) =>
    perdeGordura ? Math.max(proj.pesoMeta, p.peso - proj.ritmo * s) : ganhaPeso ? Math.min(proj.pesoMeta, p.peso + proj.ritmo * s) : p.peso;

  /* ---------- Metas gerais ---------- */
  const metasGerais: MetaPlano[] = [];
  if (perdeGordura) {
    metasGerais.push({
      titulo: `Chegar a ${kg(proj.pesoMeta)} kg e ~${proj.gorduraMeta}% de gordura`,
      detalhe: `Perder ~${kg(proj.perder)} kg de gordura a ${kg(proj.ritmo)} kg por semana, mantendo a massa magra (${kg(proj.massaMagra)} kg).`,
      prazo: proj.dataMeta
    });
  } else if (ganhaPeso) {
    metasGerais.push({
      titulo: `Chegar a ${kg(proj.pesoMeta)} kg (peso esperado)`,
      detalhe: `Ganhar ~${kg(proj.ganhar)} kg a até ${kg(proj.ritmo)} kg por semana, com superávit leve para o ganho ser principalmente músculo. Se a cintura subir rápido, reduza 100 a 150 kcal.`,
      prazo: proj.dataMeta
    });
  } else {
    const ganho = iniciante ? "1,5 a 3 kg" : p.nivel === "Intermediário" ? "1 a 1,5 kg" : "0,5 a 1 kg";
    metasGerais.push({
      titulo: hiper ? `Ganhar ${ganho} de músculo` : "Trocar gordura por músculo (recomposição)",
      detalhe: `Manter a gordura em ~${p.gordura}% enquanto o treino constrói músculo. O peso pode mudar pouco: acompanhe medidas e fotos.`,
      prazo: dataSemana(p.data, semanas)
    });
  }
  metasGerais.push({
    titulo: `Treinar ${p.dias}x por semana`,
    detalhe: `${p.dias * semanas} treinos no total. Constância vale mais que intensidade: não falte duas vezes seguidas.`,
    prazo: dataSemana(p.data, semanas)
  });
  metasGerais.push({
    titulo: `${metas.kcal.toLocaleString("pt-BR")} kcal e ${metas.proteina} g de proteína por dia`,
    detalhe: metas.estrategia,
    prazo: null
  });
  // os dois testes físicos mais fracos viram metas de força
  const fracos = [...testes].sort((a, b) => Number(p[a.id]) - Number(p[b.id])).slice(0, 2);
  for (const t of fracos) {
    const f = faixa(t.id, Number(p[t.id]));
    if (!f.proxima) continue;
    metasGerais.push({
      titulo: `${t.nome}: de "${f.atual}" para "${f.proxima}"`,
      detalhe: "Refaça o teste em cada reavaliação para medir o progresso.",
      prazo: dataSemana(p.data, Math.min(semanas, 8))
    });
  }
  if (p.medidas?.cintura && perdeGordura) {
    const reducao = Math.round(proj.perder * 0.8);
    if (reducao >= 2)
      metasGerais.push({
        titulo: `Reduzir ~${reducao} cm de cintura`,
        detalhe: `De ${p.medidas.cintura} cm para cerca de ${p.medidas.cintura - reducao} cm (estimativa de ~0,8 cm por kg de gordura).`,
        prazo: proj.dataMeta
      });
  }
  if (queima)
    metasGerais.push({
      titulo: "8 a 10 mil passos por dia",
      detalhe: "Caminhar é o jeito mais simples de gastar mais sem atrapalhar a recuperação.",
      prazo: null
    });

  /* ---------- Fases ---------- */
  const [f1, f2, f3, f4] = dividirFases(semanas, iniciante);
  const limites = [
    [1, f1],
    [f1 + 1, f1 + f2],
    [f1 + f2 + 1, f1 + f2 + f3],
    [f1 + f2 + f3 + 1, f1 + f2 + f3 + f4]
  ];

  const repsBase = forca ? "5 a 8" : hiper ? "8 a 12" : "10 a 15";
  const passos = (n: number) => (queima ? [`Passos: ${n} mil por dia.`] : []);
  const pesoFim = (s: number) => (perdeGordura || ganhaPeso ? [`Peso esperado no fim da fase: ~${kg(pesoNa(s))} kg.`] : []);
  const dietaBase = `${metas.kcal.toLocaleString("pt-BR")} kcal · ${metas.proteina} g de proteína · ${metas.carbo} g de carboidrato · ${metas.gordura} g de gordura.`;

  const modelosFase: Omit<FasePlano, "semanaIni" | "semanaFim">[] = [
    {
      nome: "Adaptação",
      foco: "Aprender os movimentos, criar o hábito e preparar articulações e tendões.",
      treino: [
        `2 a 3 séries de ${iniciante ? "12 a 15" : repsBase} repetições, parando 3 a 4 repetições antes da falha.`,
        "Descanso de 60 a 90 s. Carga leve, foco total na técnica.",
        "Aquecimento de 5 a 10 min antes de cada treino."
      ],
      dieta: [dietaBase, "Comece organizando as refeições: siga o cardápio e bata a meta de água."],
      metas: [`Fazer todos os ${p.dias} treinos de cada semana.`, ...passos(6), "Registrar o peso 1x por semana, em jejum, no mesmo dia."]
    },
    {
      nome: "Construção",
      foco: "Aumentar o volume de treino e começar a progressão de carga.",
      treino: [
        `3 a 4 séries de ${repsBase} repetições, terminando a 2 repetições da falha.`,
        "Progressão: quando fizer o topo da faixa em todas as séries, suba a carga (2 a 5%) ou passe para a variação mais difícil.",
        `Descanso de ${forca ? "2 a 3 min" : queima ? "45 a 75 s" : "60 a 90 s"}.`
      ],
      dieta: [dietaBase, perdeGordura ? "Se o peso travar por 2 semanas seguidas, corte 100 a 150 kcal (tire carboidrato)." : "Proteína em todas as refeições, distribuída ao longo do dia."],
      metas: [...passos(8), ...pesoFim(f1 + f2), "Bater a meta de proteína em pelo menos 6 dias por semana."]
    },
    {
      nome: "Intensificação",
      foco: forca ? "Cargas mais altas e menos repetições nos exercícios básicos." : "Mais intensidade: séries perto da falha e variações mais difíceis.",
      treino: [
        forca ? "4 a 5 séries de 3 a 6 repetições nos básicos; acessórios em 8 a 12." : `3 a 4 séries de ${repsBase}, a última série até 0 a 1 repetição da falha.`,
        queima ? "Inclua 1 a 2 sessões de intervalado (HIIT) de 15 a 20 min por semana." : "Use variações mais difíceis nas skills e nos exercícios com peso do corpo.",
        "Mantenha a técnica: se a forma quebrar, encerre a série."
      ],
      dieta: [dietaBase, "Carboidrato concentrado antes e depois do treino para render mais."],
      metas: [...passos(perdeGordura ? 10 : 8), ...pesoFim(f1 + f2 + f3), "Superar as marcas das primeiras semanas em carga ou repetições."]
    },
    {
      nome: perdeGordura ? "Reta final e manutenção" : "Consolidação",
      foco: perdeGordura ? "Chegar na meta e aprender a manter o resultado." : "Recuperar (semana leve), testar a evolução e planejar o próximo ciclo.",
      treino: [
        "Primeira semana da fase com metade das séries (semana leve).",
        "Depois volte ao volume normal e refaça os testes de força na reavaliação final.",
        "Anote as cargas atuais: elas são o ponto de partida do próximo ciclo."
      ],
      dieta: perdeGordura
        ? [dietaBase, `Ao bater a meta, suba 100 a 150 kcal por semana até chegar perto de ${metas.gasto.toLocaleString("pt-BR")} kcal (manutenção).`]
        : [dietaBase, "Mantenha a proteína alta; ajuste as calorias conforme a balança e o espelho."],
      metas: [...pesoFim(semanas), "Fazer a reavaliação completa: peso, medidas, foto e testes."]
    }
  ];
  const fases: FasePlano[] = limites
    .map(([a, b], i) => ({ ...modelosFase[i], semanaIni: a, semanaFim: b }))
    .filter((f) => f.semanaFim >= f.semanaIni);

  /* ---------- Semana, reavaliações e hábitos ---------- */
  const semana = rec.agenda.map((a) => ({ dia: a.dia, treino: a.rotina.nome, musculos: musculosDaRotina(a.rotina, mapa).resumo }));
  const reavaliacoes = Array.from({ length: Math.floor(semanas / 4) }, (_, i) => (i + 1) * 4).map((s) => ({ semana: s, data: dataSemana(p.data, s) }));
  const habitos = [
    "Dormir de 7 a 9 horas por noite: o músculo se recupera e a fome fica sob controle.",
    `Beber ${(metas.agua / 1000).toLocaleString("pt-BR")} litros de água por dia.`,
    "Pesar 1x por semana, em jejum, depois do banheiro, sempre no mesmo dia.",
    "Foto de frente, lado e costas a cada 4 semanas, com a mesma luz e roupa.",
    ...(p.medidas?.cintura ? ["Medir a cintura (na altura do umbigo) a cada 4 semanas."] : []),
    "Se faltar um treino, siga para o próximo da semana. Não tente compensar dobrando."
  ];

  const titulo = `${objetivoTexto[p.objetivo] ?? "Plano"} em ${semanas} semanas`;
  const resumo = perdeGordura
    ? `De ${kg(p.peso)} kg e ~${p.gordura}% de gordura para ${kg(proj.pesoMeta)} kg e ~${proj.gorduraMeta}%, treinando ${p.dias}x por semana (nível ${p.nivel.toLowerCase()}).`
    : ganhaPeso
    ? `De ${kg(p.peso)} kg para ${kg(proj.pesoMeta)} kg (peso esperado), treinando ${p.dias}x por semana (nível ${p.nivel.toLowerCase()}) com ${metas.kcal.toLocaleString("pt-BR")} kcal por dia.`
    : `${semanas} semanas treinando ${p.dias}x por semana (nível ${p.nivel.toLowerCase()}), com ${metas.kcal.toLocaleString("pt-BR")} kcal por dia para ${hiper ? "ganhar músculo" : "melhorar a composição corporal"}.`;

  return { titulo, resumo, inicio: p.data, fim: dataSemana(p.data, semanas), semanas, metas: metasGerais, fases, semana, reavaliacoes, habitos };
}

export function criarAvaliacao(p: Perfil, metas: Metas, proj: Projecao, rec: Recomendacao, mapa: Map<string, Exercicio>): AvaliacaoSalva {
  return { id: uid(), perfil: p, kcal: metas.kcal, proteina: metas.proteina, pesoMeta: proj.pesoMeta, plano: gerarPlano(p, metas, proj, rec, mapa) };
}

/** Semana atual do plano (1..semanas) e a fase correspondente */
export function andamento(plano: PlanoCompleto, agora = new Date()) {
  const decorrido = Math.floor((agora.getTime() - new Date(plano.inicio).getTime()) / (7 * DIA_MS)) + 1;
  const semana = Math.min(plano.semanas, Math.max(1, decorrido));
  const fase = plano.fases.find((f) => semana >= f.semanaIni && semana <= f.semanaFim) ?? plano.fases[0];
  const proxima = plano.reavaliacoes.find((r) => r.semana >= decorrido) ?? null;
  return { semana, fase, proxima, concluido: decorrido > plano.semanas, pct: Math.min(100, Math.round((semana / plano.semanas) * 100)) };
}

export const fmtData = (iso: string | null) =>
  iso ? new Date(iso).toLocaleDateString("pt-BR", { day: "2-digit", month: "short", year: "numeric" }).replace(/ de /g, " ") : "";

/** Texto simples do plano, para copiar e guardar onde quiser */
export function planoEmTexto(a: AvaliacaoSalva): string {
  const { perfil: p, plano } = a;
  const l: string[] = [];
  l.push(`MEU PERSONAL — ${plano.titulo.toUpperCase()}`);
  l.push(`Avaliação de ${fmtData(p.data)} · plano de ${fmtData(plano.inicio)} até ${fmtData(plano.fim)}`);
  l.push("", plano.resumo, "");
  l.push(`Dados: ${p.sexo === "M" ? "homem" : "mulher"}, ${p.idade} anos, ${kg(p.peso)} kg, ${p.altura} cm, ~${p.gordura}% de gordura. Nível ${p.nivel} (${p.pontos} pontos).`);
  if (p.medidas) {
    const m = Object.entries(p.medidas).filter(([, v]) => v).map(([k, v]) => `${k} ${v} cm`);
    if (m.length) l.push(`Medidas: ${m.join(", ")}.`);
  }
  l.push("", "METAS");
  for (const m of plano.metas) l.push(`- ${m.titulo}${m.prazo ? ` (até ${fmtData(m.prazo)})` : ""}: ${m.detalhe}`);
  l.push("", "SEMANA DE TREINO");
  for (const s of plano.semana) l.push(`- ${s.dia}: ${s.treino} (${s.musculos})`);
  for (const f of plano.fases) {
    l.push("", `FASE ${f.nome.toUpperCase()}: semanas ${f.semanaIni} a ${f.semanaFim}`, f.foco);
    l.push("Treino:", ...f.treino.map((t) => `- ${t}`));
    l.push("Dieta:", ...f.dieta.map((t) => `- ${t}`));
    l.push("Metas da fase:", ...f.metas.map((t) => `- ${t}`));
  }
  l.push("", "REAVALIAÇÕES", ...plano.reavaliacoes.map((r) => `- Semana ${r.semana}: ${fmtData(r.data)}`));
  l.push("", "HÁBITOS", ...plano.habitos.map((h) => `- ${h}`));
  return l.join("\n");
}
