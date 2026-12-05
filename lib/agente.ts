import type { AbaApp } from "@/components/Inicio";
import { buscarExercicio } from "./exercises";
import { allMuscles, muscleLabels } from "./i18n";
import { buscarDesafioPronto, DESAFIOS_PRONTOS } from "./desafios-prontos";
import { calcularMetas, idsRefeicoes, projetar, montarCardapio, opcaoEscolhida, prefPadrao, type Metas, type PreferenciasDieta } from "./nutricao";
import type { DiaDieta, Exercicio, MuscleKey, Perfil, Pesagem, RefeicaoExtra, RefeicaoPersonalizada, Rotina } from "./types";
import { normalizar, uid } from "./utils";
import { aplicarAjuste, type AjusteMetas, type ResumoProgresso, type Restricoes } from "./progresso";
import { consumoHoje, detectarDesvio, puxaoLiberado, textoChamada, type TomPersonal } from "./feedback";

/**
 * Ferramentas (function calling) que a IA usa para operar o app inteiro.
 * `Acoes` é implementado em app/page.tsx; aqui só ficam as definições e a tradução
 * dos argumentos da IA (nomes em português) para as ações reais.
 */

export interface EstadoApp {
  exercicios: Exercicio[];
  rotinas: Rotina[];
  favoritos: string[];
  dia: DiaDieta;
  pref: PreferenciasDieta | null;
  metas: Metas | null;
  perfil: Perfil | null;
  pesagens: Pesagem[];
  sessaoAtiva: boolean;
  restricoes: Restricoes;
  ajuste: AjusteMetas | null;
  progresso: ResumoProgresso;
  tema: "verde" | "vermelho";
  /** tom das chamadas de atenção ("direto" = verdade na cara) */
  tomPersonal?: TomPersonal;
  /** ISO da última chamada de atenção (no máximo 1 a cada 18 h) */
  ultimoPuxao?: string | null;
}

export interface Acoes {
  estado(): EstadoApp;
  navegar(aba: AbaApp): void;
  filtrarMusculo(m: MuscleKey): void;
  abrirExercicio(id: string): void;
  salvarRotina(r: Rotina): void;
  /** apaga a rotina; o app pede confirmação à pessoa e devolve false se ela recusar */
  excluirRotina(id: string): boolean | void;
  iniciarRotina(id: string | null): void;
  definirDieta(p: PreferenciasDieta): void;
  marcarRefeicao(id: string, feita: boolean): void;
  /** grava (ou apaga, com null) a refeição personalizada de hoje; feita marca/desmarca */
  definirRefeicaoDia(id: string, r: RefeicaoPersonalizada | null, feita?: boolean): void;
  /** registra algo que comeu FORA das refeições do cardápio (soma no dia sem mexer no plano) */
  registrarExtra(x: RefeicaoExtra): void;
  /** apaga um extra de hoje pelo id */
  removerExtra(id: string): void;
  ajustarAgua(delta: number): void;
  registrarPeso(peso: number, cintura?: number): void;
  favoritar(id: string, valor: boolean): void;
  abrirAvaliacao(): void;
  abrirPlano(): void;
  definirRestricoes(r: Restricoes): void;
  ajustarMetas(a: AjusteMetas | null): void;
  atualizarPerfil(patch: Partial<Perfil>): void;
  definirTema(t: "verde" | "vermelho"): void;
  /** grava que o Personal acabou de dar uma chamada de atenção */
  marcarPuxao?(): void;
  /** entra num desafio pronto; devolve o motivo se não deu (null = entrou) */
  entrarDesafio?(id: string): string | null;
  /** abre o treino do próximo dia do desafio; devolve o motivo se não deu (null = abriu) */
  fazerDiaDesafio?(id: string): string | null;
  /** pede confirmação à pessoa para algo sensível; sem implementação = aceito */
  confirmar?(mensagem: string): boolean;
}

export interface ResultadoFerramenta {
  ok: boolean;
  /** texto devolvido à IA */
  resultado: string;
  /** frase curta mostrada ao usuário no chat */
  resumo?: string;
}

const ABAS: AbaApp[] = ["inicio", "treinos", "dieta", "progresso", "desafios", "exercicios", "personal", "perfil"];
const NOME_ABA: Record<string, string> = {
  inicio: "Início",
  treinos: "Treinos",
  dieta: "Dieta",
  progresso: "Progresso",
  exercicios: "Exercícios",
  personal: "Personal",
  perfil: "Perfil"
};
const REFEICOES = ["cafe", "lanche1", "almoco", "lanche2", "jantar"];
const NOME_REFEICAO: Record<string, string> = { cafe: "café da manhã", lanche1: "lanche da manhã", almoco: "almoço", lanche2: "lanche da tarde", jantar: "jantar" };
const EVITA_IDS = ["leite", "gluten", "ovo", "peixe", "frango", "carne", "castanha", "feijao"];
const MUSCULOS_PT = allMuscles.map((m) => `${m}=${muscleLabels[m]}`).join(", ");

// O provedor da IA quebra ("Failed to parse the function call arguments") quando a IA chama uma ferramenta
// com argumentos vazios ({}). Testado em produção: toda ferramenta precisa de pelo menos um campo OBRIGATÓRIO.
const CAMPO_MOTIVO = { motivo: { type: "string", description: "em poucas palavras, por que está chamando" } };
const fn = (name: string, description: string, properties: Record<string, unknown> = {}, required: string[] = []) => {
  // sem nenhum campo obrigatório, a IA pode mandar {} e o provedor recusa: exige um "motivo" curto
  const semObrigatorio = !required.length;
  return {
    type: "function" as const,
    function: {
      name,
      description,
      parameters: { type: "object", properties: semObrigatorio ? { ...properties, ...CAMPO_MOTIVO } : properties, required: semObrigatorio ? ["motivo"] : required }
    }
  };
};

const itemRotina = {
  type: "object",
  properties: {
    exercicio: { type: "string", description: "nome do exercício na biblioteca (em português)" },
    series: { type: "integer" },
    reps: { type: "string", description: 'ex.: "8-12", "30s", "máx"' },
    descanso: { type: "integer", description: "segundos entre séries" }
  },
  required: ["exercicio"]
};

/** teto de proteína de uma refeição planejada pelo agente (porção que dá para comer) */
export const PROTEINA_MAX_REFEICAO = 55;

export const FERRAMENTAS = [
  fn(
    "ver_estado",
    "Lê o estado atual do app: rotinas (com exercícios), favoritos, refeições válidas de hoje e quais foram feitas, água, preferências da dieta, restrições, metas, treino em andamento, últimos pesos e progresso. Use antes de alterar algo que dependa do estado atual (ex.: editar rotina, replanejar).",
    { secao: { type: "string", enum: ["tudo", "dieta", "treinos", "perfil"], description: "parte que mais interessa (o app devolve tudo)" } },
    ["secao"]
  ),
  fn(
    "navegar",
    "Abre uma aba do app. inicio=painel inicial; treinos=rotinas e treino em andamento; dieta=cardápio, refeições e água; progresso=pesos, histórico e gráficos; desafios=desafios prontos de N dias; exercicios=biblioteca de exercícios; personal=este chat; perfil=dados da pessoa e configurações.",
    { aba: { type: "string", enum: ABAS } },
    ["aba"]
  ),
  fn(
    "buscar_exercicios",
    `Procura exercícios na biblioteca por nome/equipamento e/ou músculo. Devolve nomes exatos para usar em salvar_rotina/editar_rotina. Músculos (chave=rótulo): ${MUSCULOS_PT}.`,
    { consulta: { type: "string", description: 'palavras em português, ex.: "supino halter"' }, musculo: { type: "string", enum: allMuscles }, limite: { type: "integer" } }
  ),
  fn("filtrar_exercicios_por_musculo", `Abre a aba Exercícios já filtrada por um músculo. Chaves: ${MUSCULOS_PT}.`, { musculo: { type: "string", enum: allMuscles } }, ["musculo"]),
  fn("abrir_exercicio", "Abre a tela de detalhe (demonstração animada, passo a passo) de um exercício.", { exercicio: { type: "string", description: "nome do exercício" } }, ["exercicio"]),
  fn(
    "salvar_rotina",
    "Cria uma rotina de treino nova ou SUBSTITUI por completo a rotina da pessoa com o mesmo nome. Para mexer só em alguns exercícios de uma rotina existente, prefira editar_rotina.",
    { nome: { type: "string" }, descricao: { type: "string" }, exercicios: { type: "array", items: itemRotina } },
    ["nome", "exercicios"]
  ),
  fn(
    "editar_rotina",
    "Edita uma rotina existente sem reescrevê-la: adiciona exercícios (ou muda séries/reps/descanso de um que já está nela), remove exercícios e/ou renomeia. Se for uma rotina-modelo do app, cria uma cópia da pessoa.",
    {
      rotina: { type: "string", description: "nome atual da rotina" },
      adicionar: { type: "array", items: itemRotina, description: "exercícios a incluir ou atualizar" },
      remover: { type: "array", items: { type: "string" }, description: "nomes de exercícios a tirar" },
      novo_nome: { type: "string" }
    },
    ["rotina"]
  ),
  fn("excluir_rotina", "Apaga uma rotina da pessoa. Só use depois de a pessoa confirmar.", { rotina: { type: "string", description: "nome da rotina" } }, ["rotina"]),
  fn(
    "iniciar_treino",
    "Inicia uma sessão de treino a partir de uma rotina (ou treino livre se omitir) e abre a aba Treinos. Se acabou de criar a rotina, chame DEPOIS de salvar_rotina.",
    { rotina: { type: "string", description: "nome da rotina; omita para treino livre" } }
  ),
  fn(
    "definir_dieta",
    "Responde/ajusta o questionário da dieta e remonta o cardápio. Todos os campos são opcionais: os omitidos mantêm o valor atual. 'evita' só aceita grupos inteiros; para um alimento específico (ex.: queijo, camarão, abacate) use nao_como ou definir_restricoes.",
    {
      tipo: { type: "string", enum: ["onivoro", "vegetariano", "vegano"] },
      evita: { type: "array", items: { type: "string", enum: EVITA_IDS }, description: "grupos inteiros a evitar (substitui a lista atual). leite = TODO laticínio (leite, queijo, iogurte, whey)" },
      nao_como: { type: "array", items: { type: "string" }, description: 'alimentos específicos em texto livre, somados às restrições (ex.: ["queijo"])' },
      refeicoes: { type: "integer", enum: [3, 4, 5] },
      whey: { type: "boolean" }
    }
  ),
  fn(
    "marcar_refeicao",
    "Marca ou desmarca uma refeição de hoje como feita. cafe=café da manhã, lanche1=lanche da manhã, almoco=almoço, lanche2=lanche da tarde, jantar=jantar (com 3 refeições só existem cafe, almoco, jantar; com 4, sem lanche1).",
    { refeicao: { type: "string", enum: REFEICOES }, feita: { type: "boolean" } },
    ["refeicao"]
  ),
  fn(
    "definir_refeicao_do_dia",
    "Monta uma refeição de HOJE que vira a opção escolhida no cardápio. Use para (a) registrar o que a pessoa comeu fora do plano (feita=true, ex.: 'comi pão com salame') e (b) replanejar/ajustar uma refeição (feita=false, ex.: 'ajuste meu almoço' para compensar proteína). Até 6 itens, quantidades caseiras curtas e kcal/proteína estimadas por item. limpar=true volta ao cardápio padrão. COMEU ALGO EM UM HORÁRIO QUE NÃO EXISTE NO CARDÁPIO (ex.: lanche da tarde num plano de 4 refeições, beliscou antes do almoço, sobremesa extra): registre com feita=true usando refeicao='extra' (ou o nome do horário, ex.: lanche2) e 'quando' com o horário em palavras. Isso vira uma REFEIÇÃO EXTRA que soma kcal e proteína no dia SEM mudar o cardápio. NUNCA mude o número de refeições do cardápio (definir_dieta) só para registrar algo que já comeu. Para apagar um extra registrado errado: refeicao='extra', limpar=true e 'quando' com o mesmo horário (sem 'quando' apaga todos os extras de hoje).",
    {
      refeicao: { type: "string", enum: [...REFEICOES, "extra"] },
      quando: { type: "string", description: "só para refeição extra: o horário em palavras, ex.: 'Lanche da tarde', 'Antes do almoço'" },
      titulo: { type: "string", description: "até 40 caracteres, ex.: 'Frango com arroz e salada'" },
      itens: {
        type: "array",
        maxItems: 6,
        items: {
          type: "object",
          properties: { nome: { type: "string" }, qtd: { type: "string", description: "ex.: '120 g', '2 un', '1 fatia'" }, kcal: { type: "integer" }, proteina: { type: "integer", description: "g" } },
          required: ["nome", "qtd", "kcal"]
        }
      },
      feita: { type: "boolean", description: "true = já comeu" },
      limpar: { type: "boolean" }
    },
    ["refeicao"]
  ),
  fn("registrar_agua", "Soma copos de 250 ml de água de hoje (negativo para corrigir). 1 litro = 4 copos; 500 ml = 2 copos.", { copos: { type: "integer" } }, ["copos"]),
  fn("registrar_peso", "Registra uma pesagem de hoje (e cintura opcional).", { peso: { type: "number", description: "kg" }, cintura: { type: "number", description: "cm" } }, ["peso"]),
  fn("favoritar_exercicio", "Favorita ou desfavorita um exercício.", { exercicio: { type: "string" }, favorito: { type: "boolean" } }, ["exercicio"]),
  fn("abrir_avaliacao", "Abre a avaliação física (peso, medidas, testes) para a pessoa preencher e gerar o plano. Necessária antes de dieta/metas/perfil.", {}),
  fn("abrir_plano", "Abre o plano completo da avaliação atual (fases, metas, reavaliações).", {}),
  fn(
    "definir_restricoes",
    "Registra o que a pessoa NÃO come e os exercícios que NÃO pode/quer fazer (alergia, lesão, gosto). Alimentos são TEXTO LIVRE e específicos: grave exatamente o que ela disse (\"queijo\", \"camarão\", \"lactose\"); não generalize para o grupo se ela consome outros itens do grupo. O cardápio e as rotinas passam a respeitar isso. modo 'adicionar' (padrão) soma; 'substituir' troca a lista; 'remover' tira itens.",
    {
      alimentos: { type: "array", items: { type: "string" }, description: 'ex.: ["queijo"] para "não como queijo mas bebo leite"' },
      exercicios: { type: "array", items: { type: "string" }, description: "nomes de exercícios da biblioteca" },
      observacoes: { type: "string", description: "nota livre (lesões, alergias, horários)" },
      modo: { type: "string", enum: ["adicionar", "substituir", "remover"] }
    }
  ),
  fn(
    "ajustar_metas",
    "Replaneja a dieta: soma/subtrai kcal e proteína diárias em relação ao cálculo original (ex.: peso parado → −200 kcal) com um motivo. Zere os dois para voltar ao original.",
    { kcal_delta: { type: "integer", description: "entre −500 e +500" }, proteina_delta: { type: "integer", description: "g, entre −40 e +60" }, motivo: { type: "string" } },
    ["kcal_delta"]
  ),
  fn(
    "atualizar_perfil",
    "Ajusta a AVALIAÇÃO e o PLANO sem refazer a avaliação: peso atual, % de gordura, meta de gordura, PESO ESPERADO (peso-alvo que a pessoa quer; 0 remove), objetivo e dias de treino por semana. Calorias, meta de peso e o plano completo são refeitos na hora.",
    {
      peso: { type: "number" },
      peso_esperado: { type: "number", description: "kg que a pessoa quer atingir (35–250). Ex.: não quer perder peso → peso atual ou mais. 0 = voltar a calcular pela meta de gordura." },
      gordura: { type: "number" },
      meta_gordura: { type: "number" },
      objetivo: { type: "string", enum: ["emagrecer", "condicionamento", "hipertrofia", "forca", "skills", "saude"] },
      dias: { type: "integer", enum: [2, 3, 4, 5, 6] }
    }
  ),
  fn(
    "entrar_desafio",
    "Inscreve a pessoa num desafio pronto da aba Desafios (programa de N dias). Use quando ela topar um desafio.",
    { id: { type: "string", enum: DESAFIOS_PRONTOS.map((d) => d.id) } },
    ["id"]
  ),
  fn(
    "fazer_dia_desafio",
    "Abre o treino do próximo dia de um desafio em que a pessoa já está inscrita.",
    { id: { type: "string", enum: DESAFIOS_PRONTOS.map((d) => d.id) } },
    ["id"]
  ),
  fn("definir_tema", "Troca a cor de destaque do app.", { cor: { type: "string", enum: ["verde", "vermelho"] } }, ["cor"])
];

/* ============ auxiliares ============ */

function melhorExercicio(nome: string, lista: Exercicio[]): Exercicio | null {
  const n = normalizar(nome.trim());
  if (!n) return null;
  const exato = lista.find((e) => e.id === nome || normalizar(e.nome) === n || normalizar(e.nomeOriginal) === n);
  if (exato) return exato;
  const contem = lista.filter((e) => normalizar(e.nome).includes(n) || n.includes(normalizar(e.nome)));
  if (contem.length) return contem.sort((a, b) => a.nome.length - b.nome.length)[0];
  const tokens = lista.filter((e) => buscarExercicio(e, nome));
  return tokens.sort((a, b) => a.nome.length - b.nome.length)[0] ?? null;
}

function melhorRotina(nome: string | undefined, lista: Rotina[]): Rotina | null {
  const n = normalizar((nome ?? "").trim());
  if (!n) return null;
  // prefere a rotina da pessoa à rotina-modelo de mesmo nome
  const ordem = [...lista].sort((a, b) => Number(!!a.modelo) - Number(!!b.modelo));
  return ordem.find((r) => normalizar(r.nome) === n) ?? ordem.find((r) => normalizar(r.nome).includes(n) || n.includes(normalizar(r.nome))) ?? null;
}

const falha = (resultado: string): ResultadoFerramenta => ({ ok: false, resultado });
const num = (v: unknown, padrao: number, min: number, max: number) => {
  const n = Number(v);
  return Math.min(max, Math.max(min, Math.round(Number.isFinite(n) && v !== null && v !== "" ? n : padrao)));
};
/** aceita lista ou texto ("queijo, camarão e amendoim") */
function lista(v: unknown): string[] {
  const bruto = Array.isArray(v) ? v.map((x) => String(x ?? "")) : typeof v === "string" ? v.split(/,|;|\s+e\s+/i) : [];
  return bruto.map((x) => x.trim()).filter(Boolean);
}
/** remove duplicados ignorando acento e maiúsculas, mantendo a primeira grafia */
function unicos(l: string[]): string[] {
  const vistos = new Set<string>();
  return l.filter((x) => {
    const k = normalizar(x);
    if (!k || vistos.has(k)) return false;
    vistos.add(k);
    return true;
  });
}
const bool = (v: unknown, padrao = true) => (v === undefined || v === null ? padrao : v !== false && v !== "false");

/** aceita "almoço", "café da manhã", "lanche da tarde"… além dos ids */
function idRefeicao(v: unknown): string | null {
  const n = normalizar(String(v ?? ""));
  if (REFEICOES.includes(n)) return n;
  if (/cafe/.test(n)) return "cafe";
  if (/almoc/.test(n)) return "almoco";
  if (/jant|ceia/.test(n)) return "jantar";
  if (/lanche.*(manha|1)|colacao/.test(n)) return "lanche1";
  if (/lanche/.test(n)) return "lanche2";
  return null;
}

function montarItens(entrada: unknown, s: EstadoApp, atuais: Rotina["itens"] = []) {
  const itens = [...atuais];
  const faltaram: string[] = [];
  for (const bruto of Array.isArray(entrada) ? entrada.slice(0, 20) : []) {
    const i = (typeof bruto === "string" ? { exercicio: bruto } : bruto ?? {}) as Record<string, unknown>;
    const e = melhorExercicio(String(i.exercicio ?? i.nome ?? ""), s.exercicios);
    if (!e) {
      faltaram.push(String(i.exercicio ?? i.nome ?? "?"));
      continue;
    }
    if (s.restricoes.exercicios.includes(e.id)) {
      faltaram.push(`${e.nome} (restrito pela pessoa)`);
      continue;
    }
    const pos = itens.findIndex((x) => x.exId === e.id);
    const antigo = pos >= 0 ? itens[pos] : undefined;
    const novo = {
      exId: e.id,
      series: num(i.series, antigo?.series ?? 3, 1, 8),
      reps: String(i.reps || antigo?.reps || "8-12").slice(0, 20),
      descanso: num(i.descanso, antigo?.descanso ?? 90, 15, 300)
    };
    if (pos >= 0) itens[pos] = novo;
    else itens.push(novo);
  }
  return { itens, faltaram };
}

/* ============ execução ============ */

/** itens de refeição vindos da IA, já limpos */
function itensDaIA(a: Record<string, unknown>) {
  const brutos = Array.isArray(a.itens) ? a.itens.slice(0, 8) : [];
  return brutos
    .map((x) => (x && typeof x === "object" ? (x as Record<string, unknown>) : {}))
    .map((x) => ({ nome: String(x.nome ?? "").trim().slice(0, 50), qtd: String(x.qtd ?? "").trim().slice(0, 20) || "1 porção", kcal: num(x.kcal, 0, 0, 2000), proteina: num(x.proteina, 0, 0, 200) }))
    .filter((x) => x.nome);
}

const primeiraMaiuscula = (t: string) => (t ? t[0].toUpperCase() + t.slice(1) : t);

/** registra (ou apaga) algo comido fora das refeições do cardápio */
function refeicaoExtra(a: Record<string, unknown>, id: string | null, acoes: Acoes): ResultadoFerramenta {
  const s = acoes.estado();
  const quando = String(a.quando ?? "").trim().slice(0, 40) || (id ? primeiraMaiuscula(NOME_REFEICAO[id]) : "Fora do cardápio");
  const extras = s.dia.extras ?? [];
  if (bool(a.limpar, false)) {
    const alvo = normalizar(String(a.quando ?? "").trim() || (id ? NOME_REFEICAO[id] : ""));
    const apagar = extras.filter((x) => !alvo || normalizar(x.rotulo) === alvo || normalizar(x.titulo).includes(alvo));
    if (!apagar.length) return falha(`Não há refeição extra${alvo ? ` "${quando}"` : ""} hoje. Extras de hoje: ${extras.map((x) => `${x.rotulo}: ${x.titulo}`).join("; ") || "nenhum"}.`);
    for (const x of apagar) acoes.removerExtra(x.id);
    return { ok: true, resultado: `Apaguei ${apagar.length === 1 ? `a refeição extra "${apagar[0].rotulo}: ${apagar[0].titulo}"` : `${apagar.length} refeições extras`} de hoje.${balancoDoDia(acoes)}`, resumo: `Apaguei extra: ${apagar.map((x) => x.rotulo).join(", ")}` };
  }
  if (a.feita === false) return falha("Refeição extra é só para o que a pessoa JÁ comeu. Para planejar, use uma refeição que existe no cardápio de hoje.");
  const itens = itensDaIA(a);
  if (!itens.length) return falha("Informe pelo menos um item com nome, qtd e kcal.");
  const kcal = itens.reduce((t, x) => t + x.kcal, 0);
  const proteina = itens.reduce((t, x) => t + x.proteina, 0);
  const titulo = String(a.titulo ?? "").trim().slice(0, 60) || itens.map((x) => x.nome).slice(0, 3).join(", ");
  const extra: RefeicaoExtra = {
    id: `x${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`,
    rotulo: primeiraMaiuscula(quando),
    hora: new Date().toISOString(),
    titulo,
    itens: itens.map(({ nome, qtd, kcal }) => ({ nome, qtd, kcal })),
    kcal,
    proteina
  };
  acoes.registrarExtra(extra);
  return {
    ok: true,
    resultado: `Registrei como REFEIÇÃO EXTRA (fora do cardápio, que continua igual): "${extra.rotulo}: ${titulo}" (${kcal} kcal, ${proteina} g de proteína). Já soma no total do dia e aparece na aba Dieta em "Fora do cardápio".${balancoDoDia(acoes)}`,
    resumo: `Registrei extra: ${extra.rotulo}`
  };
}

/** depois de registrar uma refeição: total do dia e, se houver desvio e estiver liberado, a chamada de atenção */
function balancoDoDia(acoes: Acoes): string {
  const e = acoes.estado();
  const c = consumoHoje(e.dia, e.metas, e.pref);
  if (!c || !e.metas) return "";
  let txt = ` Total registrado hoje: ~${c.kcal} kcal de ${e.metas.kcal} e ${c.proteina} g de proteína de ${e.metas.proteina} g (${c.feitas} de ${c.total} refeições do cardápio${c.extras ? ` + ${c.extras} ${c.extras === 1 ? "extra" : "extras"} fora do cardápio` : ""}).`;
  const d = detectarDesvio(c, e.metas, new Date().getHours(), e.progresso);
  if (d && puxaoLiberado(e.ultimoPuxao)) {
    txt += " " + textoChamada(d, e.tomPersonal ?? "direto", e.perfil);
    acoes.marcarPuxao?.();
  }
  return txt;
}

export function executarFerramenta(nome: string, a: Record<string, unknown>, acoes: Acoes): ResultadoFerramenta {
  const s = acoes.estado();
  const ex = (v: unknown) => melhorExercicio(String(v ?? ""), s.exercicios);
  const nomeEx = (id: string) => s.exercicios.find((e) => e.id === id)?.nome ?? id;

  switch (nome) {
    case "ver_estado": {
      const cardapio = s.metas ? montarCardapio(s.metas.kcal, s.pref ?? undefined) : [];
      return {
        ok: true,
        resultado: JSON.stringify({
          minhas_rotinas: s.rotinas.filter((r) => !r.modelo).map((r) => ({ nome: r.nome, exercicios: r.itens.map((i) => `${nomeEx(i.exId)} ${i.series}x${i.reps}`) })),
          rotinas_modelo: s.rotinas.filter((r) => r.modelo).map((r) => r.nome),
          favoritos: s.favoritos.map(nomeEx),
          dieta: {
            preferencias: s.pref,
            refeicoes_hoje: cardapio.map((r) => {
              const { op, pers } = opcaoEscolhida(r, s.dia);
              return { id: r.id, nome: r.nome, feita: s.dia.feitas.includes(r.id), escolhida: op ? `${op.titulo} (${op.kcal} kcal, ${op.proteina} g prot.)` : null, personalizada: pers };
            }),
            extras_fora_do_cardapio: (s.dia.extras ?? []).map((x) => `${x.rotulo}: ${x.titulo} (${x.kcal} kcal, ${x.proteina} g prot.)`),
            copos_agua: s.dia.agua,
            meta_agua_copos: s.metas ? Math.round(s.metas.agua / 250) : null
          },
          treino_em_andamento: s.sessaoAtiva,
          avaliacao_feita: !!s.perfil,
          perfil: s.perfil ? { peso: s.perfil.peso, gordura: s.perfil.gordura, meta_gordura: s.perfil.metaGordura, peso_esperado: s.perfil.pesoMeta ?? null, objetivo: s.perfil.objetivo, dias: s.perfil.dias } : null,
          progresso: s.progresso,
          restricoes: { nao_come: s.restricoes.alimentos, nao_faz: s.restricoes.exercicios.map(nomeEx), observacoes: s.restricoes.observacoes },
          ajuste_de_metas: s.ajuste,
          metas_atuais: s.metas ? { kcal: s.metas.kcal, proteina: s.metas.proteina, carbo: s.metas.carbo, gordura: s.metas.gordura } : null,
          tema: s.tema,
          ultimos_pesos: s.pesagens.slice(-4).map((p) => ({ data: p.data.slice(0, 10), kg: p.peso, cintura: p.cintura ?? null }))
        })
      };
    }
    case "navegar": {
      const bruta = normalizar(String(a.aba ?? "")).trim();
      const aba = (({ exercicio: "exercicios", treino: "treinos", configuracoes: "perfil", chat: "personal" } as Record<string, string>)[bruta] ?? bruta) as AbaApp;
      if (!ABAS.includes(aba)) return falha(`Aba inválida. Use: ${ABAS.join(", ")}.`);
      acoes.navegar(aba);
      return { ok: true, resultado: `Aba ${NOME_ABA[aba]} aberta.`, resumo: `Abri ${NOME_ABA[aba]}` };
    }
    case "buscar_exercicios": {
      const m = a.musculo as MuscleKey | undefined;
      if (m && !allMuscles.includes(m)) return falha(`Músculo inválido. Use uma destas chaves: ${MUSCULOS_PT}.`);
      const q = String(a.consulta ?? "");
      const achados = s.exercicios.filter((e) => !s.restricoes.exercicios.includes(e.id) && (!m || e.primarios.includes(m)) && buscarExercicio(e, q));
      // se a frase inteira não casar, tenta palavra por palavra
      const base = achados.length || !q.trim() ? achados : s.exercicios.filter((e) => !s.restricoes.exercicios.includes(e.id) && (!m || e.primarios.includes(m)) && q.split(/\s+/).some((t) => t.length > 2 && buscarExercicio(e, t)));
      const linhas = base.slice(0, num(a.limite, 12, 1, 30)).map((e) => `${e.nome} (${e.modalidade}, ${e.equipamento}, ${e.nivel})`);
      return { ok: true, resultado: linhas.length ? linhas.join("\n") : "Nenhum exercício encontrado. Tente outra palavra (em português) ou só o músculo." };
    }
    case "filtrar_exercicios_por_musculo": {
      const m = a.musculo as MuscleKey;
      if (!allMuscles.includes(m)) return falha(`Músculo inválido. Use uma destas chaves: ${MUSCULOS_PT}.`);
      acoes.filtrarMusculo(m);
      return { ok: true, resultado: `Aba Exercícios aberta filtrando ${muscleLabels[m]}.`, resumo: `Filtrei exercícios de ${muscleLabels[m]}` };
    }
    case "abrir_exercicio": {
      const e = ex(a.exercicio);
      if (!e) return falha(`Não achei "${a.exercicio}". Use buscar_exercicios.`);
      acoes.abrirExercicio(e.id);
      return { ok: true, resultado: `Detalhe de ${e.nome} aberto.`, resumo: `Abri ${e.nome}` };
    }
    case "salvar_rotina": {
      const nomeRotina = String(a.nome ?? "").trim().slice(0, 60);
      if (!nomeRotina || !Array.isArray(a.exercicios) || !a.exercicios.length) return falha("Informe nome e ao menos um exercício.");
      const { itens, faltaram } = montarItens(a.exercicios, s);
      if (!itens.length) return falha(`Nenhum exercício reconhecido (${faltaram.join(", ")}). Use buscar_exercicios.`);
      const atual = s.rotinas.find((r) => !r.modelo && normalizar(r.nome) === normalizar(nomeRotina));
      if (atual && acoes.confirmar?.(`O Personal quer substituir a sua rotina “${atual.nome}” por uma nova versão (${itens.length} exercícios). Confirma?`) === false)
        return falha(`A pessoa NÃO confirmou: a rotina "${atual.nome}" continua como estava. Sugira salvar com outro nome.`);
      acoes.salvarRotina({ id: atual?.id ?? uid(), nome: nomeRotina, descricao: a.descricao ? String(a.descricao).slice(0, 300) : atual?.descricao, itens });
      return {
        ok: true,
        resultado: `Rotina "${nomeRotina}" ${atual ? "atualizada" : "criada"} com ${itens.length} exercícios: ${itens.map((i) => `${nomeEx(i.exId)} ${i.series}x${i.reps}`).join(", ")}.${faltaram.length ? ` Não reconheci: ${faltaram.join(", ")}.` : ""}`,
        resumo: `${atual ? "Atualizei" : "Criei"} a rotina “${nomeRotina}” (${itens.length} exercícios)`
      };
    }
    case "editar_rotina": {
      const r = melhorRotina(String(a.rotina ?? ""), s.rotinas);
      if (!r) return falha(`Rotina "${a.rotina}" não encontrada. Rotinas: ${s.rotinas.map((x) => x.nome).join(", ") || "nenhuma"}.`);
      const remover = lista(a.remover).map((n) => ex(n)?.id).filter(Boolean) as string[];
      const base = r.itens.filter((i) => !remover.includes(i.exId));
      const { itens, faltaram } = montarItens(a.adicionar, s, base);
      if (!itens.length) return falha("A rotina ficaria vazia. Use excluir_rotina se a pessoa quiser apagá-la.");
      const novoNome = String(a.novo_nome ?? "").trim() || (r.modelo ? `${r.nome} (minha)` : r.nome);
      const id = r.modelo ? uid() : r.id;
      acoes.salvarRotina({ id, nome: novoNome, descricao: r.descricao, itens });
      return {
        ok: true,
        resultado: `Rotina "${novoNome}" agora tem: ${itens.map((i) => `${nomeEx(i.exId)} ${i.series}x${i.reps}`).join(", ")}.${r.modelo ? " (cópia da rotina-modelo)" : ""}${faltaram.length ? ` Não reconheci: ${faltaram.join(", ")}.` : ""}`,
        resumo: `Editei a rotina “${novoNome}”`
      };
    }
    case "excluir_rotina": {
      const r = melhorRotina(String(a.rotina ?? ""), s.rotinas.filter((x) => !x.modelo)) ?? melhorRotina(String(a.rotina ?? ""), s.rotinas);
      if (!r) return falha(`Rotina "${a.rotina}" não encontrada.`);
      if (r.modelo) return falha("Rotinas-modelo do app não podem ser apagadas.");
      if (acoes.excluirRotina(r.id) === false) return falha(`A pessoa NÃO confirmou: a rotina "${r.nome}" continua salva. Não tente apagar de novo sem ela pedir.`);
      return { ok: true, resultado: `Rotina "${r.nome}" apagada.`, resumo: `Apaguei a rotina “${r.nome}”` };
    }
    case "iniciar_treino": {
      if (a.rotina) {
        const r = melhorRotina(String(a.rotina), s.rotinas);
        if (!r) return falha(`Rotina "${a.rotina}" não encontrada. Rotinas: ${s.rotinas.map((x) => x.nome).join(", ") || "nenhuma"}. Crie com salvar_rotina antes.`);
        acoes.iniciarRotina(r.id);
        return { ok: true, resultado: `Treino "${r.nome}" iniciado e aba Treinos aberta${s.sessaoAtiva ? " (havia um treino em andamento: o app perguntou à pessoa se quer substituir)" : ""}.`, resumo: `Iniciei o treino “${r.nome}”` };
      }
      acoes.iniciarRotina(null);
      return { ok: true, resultado: "Treino livre iniciado e aba Treinos aberta.", resumo: "Iniciei um treino livre" };
    }
    case "definir_dieta": {
      if (!s.perfil) return falha("A pessoa ainda não fez a avaliação; sem ela não há metas para montar o cardápio. Use abrir_avaliacao.");
      const atual = s.pref ?? prefPadrao;
      const tipoIn = a.tipo === undefined ? atual.tipo : normalizar(String(a.tipo));
      if (!["onivoro", "vegetariano", "vegano"].includes(tipoIn)) return falha("tipo deve ser onivoro, vegetariano ou vegano.");
      const tipo = tipoIn as PreferenciasDieta["tipo"];
      // valores fora do enum em `evita` (ex.: "queijo") viram restrição em texto livre
      const evitaIn = a.evita === undefined ? null : lista(a.evita);
      const evita = evitaIn ? evitaIn.map(normalizar).filter((x) => EVITA_IDS.includes(x)) : atual.evita;
      const livres = [...(evitaIn ?? []).filter((x) => !EVITA_IDS.includes(normalizar(x))), ...lista(a.nao_como)];
      const refeicoes = (a.refeicoes === undefined ? atual.refeicoes : num(a.refeicoes, 5, 3, 5)) as 3 | 4 | 5;
      const whey = a.whey === undefined ? atual.whey : bool(a.whey);
      let naoComo = s.restricoes.alimentos;
      if (livres.length) {
        naoComo = unicos([...s.restricoes.alimentos, ...livres]);
        acoes.definirRestricoes({ ...s.restricoes, alimentos: naoComo });
      }
      acoes.definirDieta({ tipo, evita: [...new Set(evita)], refeicoes, whey, naoComo });
      return {
        ok: true,
        resultado: `Dieta atualizada e cardápio remontado: ${tipo}, ${refeicoes} refeições, evita grupos ${evita.join(", ") || "nenhum"}, não come ${naoComo.join(", ") || "nada"}, whey ${whey ? "sim" : "não"}. Refeições já marcadas hoje continuam valendo (as que saíram do cardápio deixam de contar); trocas de opção voltaram para a primeira.`,
        resumo: "Atualizei a dieta"
      };
    }
    case "marcar_refeicao": {
      const id = idRefeicao(a.refeicao);
      if (!id) return falha(`Refeição inválida. Use: ${REFEICOES.join(", ")}.`);
      if (s.metas) {
        const validas = montarCardapio(s.metas.kcal, s.pref ?? undefined).map((r) => r.id);
        if (!validas.includes(id))
          return falha(`O cardápio atual não tem ${NOME_REFEICAO[id]} (refeições de hoje: ${validas.join(", ")}). Se a pessoa COMEU algo nesse horário, registre como refeição extra: definir_refeicao_do_dia com refeicao='extra', quando='${NOME_REFEICAO[id]}', feita=true e os itens. Não mude o cardápio.`);
      }
      const feita = bool(a.feita);
      acoes.marcarRefeicao(id, feita);
      return { ok: true, resultado: `${NOME_REFEICAO[id]} ${feita ? "marcado como feito" : "desmarcado"}.${feita ? balancoDoDia(acoes) : ""}`, resumo: `${feita ? "Marquei" : "Desmarquei"} ${NOME_REFEICAO[id]}` };
    }
    case "definir_refeicao_do_dia": {
      const pedidoExtra = normalizar(String(a.refeicao ?? "")) === "extra";
      const id = pedidoExtra ? null : idRefeicao(a.refeicao);
      if (!id && !pedidoExtra) return falha(`Refeição inválida. Use: ${REFEICOES.join(", ")} ou extra.`);
      const validas = s.metas ? montarCardapio(s.metas.kcal, s.pref ?? undefined).map((r) => r.id) : REFEICOES;
      // horário que não existe no cardápio (ou pedido explícito): vira refeição EXTRA, que soma no dia sem mexer no plano
      if (pedidoExtra || (id && !validas.includes(id))) return refeicaoExtra(a, id, acoes);
      if (!id) return falha("Refeição inválida.");
      if (bool(a.limpar, false)) {
        acoes.definirRefeicaoDia(id, null);
        return { ok: true, resultado: `${NOME_REFEICAO[id]} voltou ao cardápio padrão.`, resumo: `${NOME_REFEICAO[id]}: cardápio padrão` };
      }
      const brutos = Array.isArray(a.itens) ? a.itens.slice(0, 8) : [];
      const itens = brutos
        .map((x) => (x && typeof x === "object" ? (x as Record<string, unknown>) : {}))
        .map((x) => ({ nome: String(x.nome ?? "").trim().slice(0, 50), qtd: String(x.qtd ?? "").trim().slice(0, 20) || "1 porção", kcal: num(x.kcal, 0, 0, 2000), proteina: num(x.proteina, 0, 0, 200) }))
        .filter((x) => x.nome);
      if (!itens.length) return falha("Informe pelo menos um item com nome, qtd e kcal.");
      const kcal = itens.reduce((t, x) => t + x.kcal, 0);
      const proteina = itens.reduce((t, x) => t + x.proteina, 0);
      const titulo = String(a.titulo ?? "").trim().slice(0, 60) || itens.map((x) => x.nome).slice(0, 3).join(", ");
      const feita = a.feita === undefined ? undefined : bool(a.feita);
      // refeição PLANEJADA (ainda não comida) não pode virar um "tapa-buraco" do dia:
      // proteína demais ou prato muito maior que o previsto viram porções que ninguém come
      if (!feita) {
        const prevista = s.metas ? montarCardapio(s.metas.kcal, s.pref ?? undefined).find((r) => r.id === id)?.opcoes[0]?.kcal ?? 0 : 0;
        if (proteina > PROTEINA_MAX_REFEICAO)
          return falha(`Planejamento recusado: ${proteina} g de proteína numa refeição só (máximo ${PROTEINA_MAX_REFEICAO} g). Não tente compensar o dia inteiro em uma refeição. Monte com porções normais (ex.: 1 filé de frango de ~120–150 g ≈ 35–45 g de proteína) e, se ainda faltar proteína no dia, aceite fechar um pouco abaixo da meta hoje e diga isso com naturalidade, ou sugira um lanche simples (iogurte, ovos, whey se a pessoa usa).`);
        if (prevista && kcal > prevista * 1.5 && kcal - prevista >= 200)
          return falha(`Planejamento recusado: ${kcal} kcal contra ~${prevista} kcal previstas para ${NOME_REFEICAO[id]}. Planeje uma porção perto do previsto; compensar excesso do dia é COMER MENOS depois, nunca uma refeição maior.`);
      }
      acoes.definirRefeicaoDia(id, { titulo, itens: itens.map(({ nome, qtd, kcal }) => ({ nome, qtd, kcal })), kcal, proteina }, feita);
      // refeição muito fora do recomendado: cobra sempre (sem o intervalo de 18 h da bronca do dia)
      let foraDoPlano = "";
      if (feita && s.metas) {
        const prevista = montarCardapio(s.metas.kcal, s.pref ?? undefined).find((r) => r.id === id)?.opcoes[0]?.kcal ?? 0;
        if (prevista && kcal > prevista * 1.6 && kcal - prevista >= 200)
          foraDoPlano = ` REFEIÇÃO FORA DA RECOMENDAÇÃO: ${kcal} kcal contra ~${prevista} kcal previstas para ${NOME_REFEICAO[id]} (${Math.round((kcal / prevista) * 100)}%). Comente isso sem passar a mão na cabeça (regra CHAMADA DE ATENÇÃO), diga como compensar nas próximas refeições, e não repita frases já usadas na conversa.`;
      }
      return {
        ok: true,
        resultado: `${NOME_REFEICAO[id]} de hoje agora é "${titulo}" (${kcal} kcal, ${proteina} g de proteína)${feita ? " e foi marcada como feita" : ""}. Ela aparece na aba Dieta como a opção escolhida.${foraDoPlano}${feita ? balancoDoDia(acoes) : ""}`,
        resumo: `${feita ? "Registrei" : "Planejei"} ${NOME_REFEICAO[id]}: ${titulo}`
      };
    }
    case "registrar_agua": {
      const d = num(a.copos, 1, -20, 20);
      if (!d) return falha("Informe um número de copos diferente de zero.");
      acoes.ajustarAgua(d);
      const total = Math.max(0, s.dia.agua + d);
      return { ok: true, resultado: `Água de hoje: ${total} copos (${(total * 0.25).toLocaleString("pt-BR")} L).`, resumo: `Água: ${d > 0 ? "+" : ""}${d} copo${Math.abs(d) > 1 ? "s" : ""} (total ${total})` };
    }
    case "registrar_peso": {
      const peso = Number(String(a.peso ?? "").replace(",", "."));
      if (!(peso > 20 && peso < 400)) return falha("Peso fora do intervalo plausível (kg).");
      const c = Number(String(a.cintura ?? "").replace(",", "."));
      const cintura = c > 30 && c < 250 ? c : undefined;
      acoes.registrarPeso(peso, cintura);
      return { ok: true, resultado: `Peso ${peso} kg registrado${cintura ? ` (cintura ${cintura} cm)` : ""}.`, resumo: `Registrei ${peso.toLocaleString("pt-BR")} kg` };
    }
    case "favoritar_exercicio": {
      const e = ex(a.exercicio);
      if (!e) return falha(`Não achei "${a.exercicio}". Use buscar_exercicios.`);
      const v = bool(a.favorito);
      acoes.favoritar(e.id, v);
      return { ok: true, resultado: `${e.nome} ${v ? "favoritado" : "removido dos favoritos"}.`, resumo: `${v ? "Favoritei" : "Desfavoritei"} ${e.nome}` };
    }
    case "abrir_avaliacao":
      acoes.abrirAvaliacao();
      return { ok: true, resultado: "Avaliação aberta; a pessoa precisa preencher e concluir.", resumo: "Abri a avaliação" };
    case "abrir_plano":
      if (!s.perfil) return falha("Ainda não há avaliação/plano. Use abrir_avaliacao.");
      acoes.abrirPlano();
      return { ok: true, resultado: "Plano aberto.", resumo: "Abri o plano" };
    case "definir_restricoes": {
      const modo = ["adicionar", "substituir", "remover"].includes(String(a.modo)) ? String(a.modo) : "adicionar";
      // texto livre com limite de tamanho: vira dado no prompt, não pode crescer sem fim
      const alim = lista(a.alimentos).map((x) => x.slice(0, 40)).slice(0, 30);
      const ids: string[] = [];
      const naoAchei: string[] = [];
      for (const n of lista(a.exercicios)) {
        const e = ex(n);
        if (e) ids.push(e.id);
        else naoAchei.push(n);
      }
      const atual = s.restricoes;
      const obsNova = (a.observacoes !== undefined && a.observacoes !== null ? String(a.observacoes) : atual.observacoes).slice(0, 300);
      // exercícios não reconhecidos não se perdem: ficam nas observações
      const obs = naoAchei.length && modo !== "remover" ? [obsNova, `Evitar: ${naoAchei.join(", ")}`].filter(Boolean).join(" · ") : obsNova;
      const novo: Restricoes =
        modo === "substituir"
          ? { alimentos: unicos(alim), exercicios: [...new Set(ids)], observacoes: obs }
          : modo === "remover"
            ? {
                alimentos: atual.alimentos.filter((x) => !alim.some((y) => normalizar(y) === normalizar(x))),
                exercicios: atual.exercicios.filter((x) => !ids.includes(x)),
                observacoes: atual.observacoes
              }
            : { alimentos: unicos([...atual.alimentos, ...alim]), exercicios: [...new Set([...atual.exercicios, ...ids])], observacoes: obs };
      // tirar um alimento da lista (pode ser alergia) só com confirmação da própria pessoa
      const saem = atual.alimentos.filter((x) => !novo.alimentos.some((y) => normalizar(y) === normalizar(x)));
      if (saem.length && acoes.confirmar?.(`O Personal quer tirar das suas restrições: ${saem.join(", ")}. Se for alergia ou intolerância, cancele. Confirma?`) === false)
        return falha(`A pessoa NÃO confirmou: ${saem.join(", ")} continua(m) nas restrições. Não tente remover de novo sem ela pedir.`);
      acoes.definirRestricoes(novo);
      const emRotinas = s.rotinas.filter((r) => !r.modelo && r.itens.some((i) => novo.exercicios.includes(i.exId))).map((r) => r.nome);
      return {
        ok: true,
        resultado: `Restrições salvas. Não come: ${novo.alimentos.join(", ") || "nada"}. Não faz: ${novo.exercicios.map(nomeEx).join(", ") || "nada"}.${naoAchei.length ? ` Exercícios não reconhecidos (guardados nas observações): ${naoAchei.join(", ")}.` : ""} O cardápio já respeita isso.${emRotinas.length ? ` Rotinas com exercício restrito (ajuste com editar_rotina): ${emRotinas.join(", ")}.` : ""}`,
        resumo: modo === "remover" ? "Removi restrições" : `Restrições: ${[...alim, ...ids.map(nomeEx)].join(", ") || "atualizadas"}`
      };
    }
    case "ajustar_metas": {
      if (!s.perfil || !s.metas) return falha("Sem avaliação não há metas para ajustar. Use abrir_avaliacao.");
      const kcal = num(a.kcal_delta, 0, -500, 500);
      const proteina = num(a.proteina_delta, 0, -40, 60);
      if (!kcal && !proteina) {
        acoes.ajustarMetas(null);
        return { ok: true, resultado: "Ajuste removido: metas voltaram ao cálculo original.", resumo: "Voltei as metas ao original" };
      }
      acoes.ajustarMetas({ kcal, proteina, motivo: String(a.motivo ?? "ajuste do Personal").slice(0, 120), data: new Date().toLocaleDateString("sv-SE") });
      return { ok: true, resultado: `Metas ajustadas: ${kcal >= 0 ? "+" : ""}${kcal} kcal e ${proteina >= 0 ? "+" : ""}${proteina} g de proteína por dia. O cardápio foi recalculado.`, resumo: `Ajustei a dieta: ${kcal >= 0 ? "+" : ""}${kcal} kcal/dia` };
    }
    case "atualizar_perfil": {
      if (!s.perfil) return falha("A pessoa ainda não fez a avaliação. Use abrir_avaliacao.");
      const patch: Partial<Perfil> = {};
      if (Number(a.peso) >= 35 && Number(a.peso) <= 250) patch.peso = Number(a.peso);
      if (Number(a.gordura) >= 3 && Number(a.gordura) <= 60) patch.gordura = Number(a.gordura);
      if (Number(a.meta_gordura) >= 3 && Number(a.meta_gordura) <= 45) patch.metaGordura = Number(a.meta_gordura);
      if (["emagrecer", "condicionamento", "hipertrofia", "forca", "skills", "saude"].includes(String(a.objetivo))) patch.objetivo = String(a.objetivo) as Perfil["objetivo"];
      if ([2, 3, 4, 5, 6].includes(Number(a.dias))) patch.dias = Number(a.dias);
      if (a.peso_esperado !== undefined && a.peso_esperado !== null && a.peso_esperado !== "") {
        const pe = Number(a.peso_esperado);
        if (pe === 0) patch.pesoMeta = null;
        else if (pe >= 35 && pe <= 250) patch.pesoMeta = Math.round(pe * 10) / 10;
        else return falha("Peso esperado fora do intervalo (35–250 kg).");
      }
      if (!Object.keys(patch).length) return falha("Nenhum campo válido para atualizar.");
      acoes.atualizarPerfil(patch);
      const novo = { ...s.perfil, ...patch } as Perfil;
      const m = calcularMetas(novo);
      const pr = projetar(novo, m);
      const meta = pr.semanas ? `meta de peso ${pr.pesoMeta} kg em ~${pr.semanas} semanas` : pr.esperado ? `peso esperado ${pr.pesoMeta} kg (manutenção/recomposição)` : "sem meta de peso (recomposição)";
      return {
        ok: true,
        resultado: `Avaliação e plano atualizados (sem refazer a avaliação): ${JSON.stringify(patch)}. Agora: ${m.kcal} kcal, ${m.proteina} g proteína, ${meta}. ${m.estrategia}`,
        resumo: "Atualizei sua avaliação e o plano"
      };
    }
    case "entrar_desafio":
    case "fazer_dia_desafio": {
      const d = buscarDesafioPronto(String(a.id ?? ""));
      if (!d) return falha("Desafio não encontrado. Use um dos ids da lista.");
      const fazer = nome === "fazer_dia_desafio";
      const f = fazer ? acoes.fazerDiaDesafio : acoes.entrarDesafio;
      if (!f) return falha("Esta versão do app não tem desafios.");
      const erro = f.call(acoes, d.id);
      if (erro) return falha(erro);
      return fazer
        ? { ok: true, resultado: `Treino do próximo dia do ${d.nome} aberto na aba Treinos.`, resumo: `Abri o treino do ${d.nome}` }
        : { ok: true, resultado: `Pessoa inscrita no ${d.nome} (${d.dias} dias, ~${d.minutos} min/dia). O dia 1 aparece na aba Desafios e no Início.`, resumo: `Entrei no ${d.nome}` };
    }
    case "definir_tema": {
      const cor = normalizar(String(a.cor ?? "")) === "vermelho" ? "vermelho" : "verde";
      acoes.definirTema(cor);
      return { ok: true, resultado: `Tema ${cor} aplicado.`, resumo: `Tema ${cor}` };
    }
    default:
      return falha(`Ferramenta desconhecida: ${nome}. Use apenas as ferramentas listadas.`);
  }
}

/**
 * Executor de uma conversa do agente: lê sempre as ações mais recentes (closures novas do React)
 * e mantém uma "sombra" do estado que a própria IA alterou, porque o React só re-renderiza depois.
 * Assim, ferramentas encadeadas no mesmo turno (2x água, criar e iniciar rotina, dieta e ver_estado)
 * enxergam o que acabou de ser feito. Erros nunca derrubam o laço: voltam como resultado para a IA.
 */
export function criarExecutor(obterAcoes: () => Acoes) {
  const sombra: Partial<EstadoApp> = {};
  const estado = (): EstadoApp => {
    const e = { ...obterAcoes().estado(), ...sombra };
    if ("perfil" in sombra || "ajuste" in sombra) e.metas = e.perfil ? aplicarAjuste(calcularMetas(e.perfil), e.ajuste) : null;
    return e;
  };
  const acoes: Acoes = {
    estado,
    navegar: (aba) => obterAcoes().navegar(aba),
    filtrarMusculo: (m) => obterAcoes().filtrarMusculo(m),
    abrirExercicio: (id) => obterAcoes().abrirExercicio(id),
    salvarRotina: (r) => {
      const l = estado().rotinas;
      sombra.rotinas = l.some((x) => x.id === r.id) ? l.map((x) => (x.id === r.id ? r : x)) : [...l, r];
      obterAcoes().salvarRotina(r);
    },
    confirmar: (m) => obterAcoes().confirmar?.(m) ?? true,
    entrarDesafio: (id) => (obterAcoes().entrarDesafio ? obterAcoes().entrarDesafio!(id) : "Esta versão do app não tem desafios."),
    fazerDiaDesafio: (id) => (obterAcoes().fazerDiaDesafio ? obterAcoes().fazerDiaDesafio!(id) : "Esta versão do app não tem desafios."),
    excluirRotina: (id) => {
      const ok = obterAcoes().excluirRotina(id);
      if (ok !== false) sombra.rotinas = estado().rotinas.filter((x) => x.id !== id);
      return ok;
    },
    iniciarRotina: (id) => {
      obterAcoes().iniciarRotina(id);
      sombra.sessaoAtiva = true;
    },
    definirDieta: (p) => {
      sombra.pref = p;
      // trocar preferências não apaga o que já foi feito hoje (refeições marcadas, montadas e água)
      const validas = idsRefeicoes(p.refeicoes);
      const d0 = estado().dia;
      sombra.dia = {
        ...d0,
        variantes: {},
        feitas: d0.feitas.filter((id) => validas.includes(id)),
        personalizadas: Object.fromEntries(Object.entries(d0.personalizadas ?? {}).filter(([id]) => validas.includes(id)))
      };
      obterAcoes().definirDieta(p);
    },
    marcarRefeicao: (id, feita) => {
      const d = estado().dia;
      sombra.dia = { ...d, feitas: feita ? (d.feitas.includes(id) ? d.feitas : [...d.feitas, id]) : d.feitas.filter((x) => x !== id) };
      obterAcoes().marcarRefeicao(id, feita);
    },
    definirRefeicaoDia: (id, r, feita) => {
      const d = estado().dia;
      const pers = { ...(d.personalizadas ?? {}) };
      const variantes = { ...d.variantes };
      if (r) {
        pers[id] = r;
        variantes[id] = 0;
      } else {
        delete pers[id];
        delete variantes[id];
      }
      let feitas = d.feitas;
      if (feita === true && !feitas.includes(id)) feitas = [...feitas, id];
      if (feita === false) feitas = feitas.filter((x) => x !== id);
      sombra.dia = { ...d, personalizadas: pers, variantes, feitas };
      obterAcoes().definirRefeicaoDia(id, r, feita);
    },
    registrarExtra: (x) => {
      const d = estado().dia;
      sombra.dia = { ...d, extras: [...(d.extras ?? []), x] };
      obterAcoes().registrarExtra(x);
    },
    removerExtra: (id) => {
      const d = estado().dia;
      sombra.dia = { ...d, extras: (d.extras ?? []).filter((x) => x.id !== id) };
      obterAcoes().removerExtra(id);
    },
    marcarPuxao: () => {
      sombra.ultimoPuxao = new Date().toISOString();
      obterAcoes().marcarPuxao?.();
    },
    ajustarAgua: (delta) => {
      const d = estado().dia;
      sombra.dia = { ...d, agua: Math.max(0, d.agua + delta) };
      obterAcoes().ajustarAgua(delta);
    },
    registrarPeso: (peso, cintura) => {
      sombra.pesagens = [...estado().pesagens, { data: new Date().toISOString(), peso, cintura }];
      obterAcoes().registrarPeso(peso, cintura);
    },
    favoritar: (id, valor) => {
      const f = estado().favoritos;
      sombra.favoritos = valor ? (f.includes(id) ? f : [...f, id]) : f.filter((x) => x !== id);
      obterAcoes().favoritar(id, valor);
    },
    abrirAvaliacao: () => obterAcoes().abrirAvaliacao(),
    abrirPlano: () => obterAcoes().abrirPlano(),
    definirRestricoes: (r) => {
      sombra.restricoes = r;
      obterAcoes().definirRestricoes(r);
    },
    ajustarMetas: (aj) => {
      sombra.ajuste = aj;
      obterAcoes().ajustarMetas(aj);
    },
    atualizarPerfil: (patch) => {
      const p = estado().perfil;
      if (p) sombra.perfil = { ...p, ...patch };
      obterAcoes().atualizarPerfil(patch);
    },
    definirTema: (t) => {
      sombra.tema = t;
      obterAcoes().definirTema(t);
    }
  };
  return (nome: string, args: Record<string, unknown>): ResultadoFerramenta => {
    try {
      return executarFerramenta(nome, args ?? {}, acoes);
    } catch (e) {
      return falha(`Erro interno ao executar ${nome}: ${(e as Error)?.message ?? e}. Tente outro caminho ou avise a pessoa.`);
    }
  };
}
