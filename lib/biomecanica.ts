import type { Exercicio } from "./types";

export function gerarDicas(ex: Exercicio): string[] {
  const dicas = new Set<string>();
  const p = ex.primarios;

  if (ex.modalidade === "mobilidade") {
    dicas.add("Entre na posição devagar e respire fundo: o alongamento deve ser desconfortável, nunca dolorido.");
    dicas.add("Segure de 20 a 45 segundos por lado, relaxando um pouco mais a cada expiração.");
    return Array.from(dicas);
  }

  if (ex.mecanica === "Composto") {
    dicas.add("Estabilidade antes de carga: tronco firme, escápulas controladas e amplitude segura.");
  }
  if (ex.mecanica === "Isolado") {
    dicas.add("Mantenha o músculo-alvo sob tensão contínua, sem usar impulso do corpo.");
  }
  dicas.add("Controle a descida (2–3 s): a fase excêntrica gera muito estímulo e protege as articulações.");

  if (p.includes("chest")) dicas.add("Escápulas retraídas e deprimidas; não deixe os ombros projetarem à frente no final.");
  if (p.includes("lats") || p.includes("middle back"))
    dicas.add("Inicie o movimento pelas escápulas e pense em levar os cotovelos em direção ao quadril.");
  if (p.includes("quadriceps") || p.includes("glutes"))
    dicas.add("Joelhos acompanham a ponta dos pés; distribua o peso no pé inteiro.");
  if (p.includes("hamstrings") || p.includes("lower back"))
    dicas.add("Coluna neutra: o movimento vem do quadril (dobradiça), não da lombar.");
  if (p.includes("abdominals")) dicas.add("Leve retroversão da pelve e expire na contração para proteger a lombar.");
  if (p.includes("shoulders")) dicas.add("Não encolha os ombros em direção às orelhas; pescoço relaxado.");
  if (p.includes("biceps") || p.includes("triceps")) dicas.add("Cotovelos fixos: só o antebraço se move.");
  if (ex.modalidade === "calistenia")
    dicas.add("Domine a técnica em repetições limpas antes de avançar para a próxima progressão.");

  return Array.from(dicas).slice(0, 5);
}

export function gerarErros(ex: Exercicio): string[] {
  const erros = new Set<string>();
  const p = ex.primarios;

  if (ex.modalidade === "mobilidade") {
    erros.add("Dar “trancos” para ganhar amplitude (alongamento balístico sem preparo).");
    erros.add("Prender a respiração durante a posição.");
    return Array.from(erros);
  }

  erros.add("Executar rápido demais e perder o controle na volta.");
  erros.add("Aumentar a carga antes de dominar amplitude, estabilidade e respiração.");
  if (ex.mecanica === "Composto") erros.add("Compensar com lombar, pescoço ou balanço quando a fadiga aparece.");
  if (p.includes("chest")) erros.add("Abrir demais os cotovelos (90°) e sobrecarregar o ombro.");
  if (p.includes("lats")) erros.add("Puxar só com os bíceps, sem deprimir as escápulas.");
  if (p.includes("quadriceps") || p.includes("glutes")) erros.add("Deixar os joelhos caírem para dentro na subida.");
  if (p.includes("abdominals")) erros.add("Puxar o pescoço com as mãos ou arquear a lombar.");
  if (p.includes("hamstrings")) erros.add("Arredondar as costas para alcançar mais amplitude.");

  return Array.from(erros).slice(0, 5);
}

export function encontrarVariacoes(ex: Exercicio, todos: Exercicio[]) {
  const primarios = new Set(ex.primarios);
  const relacionados = todos
    .filter((item) => item.id !== ex.id && item.modalidade !== "mobilidade")
    .filter((item) => item.primarios.some((m) => primarios.has(m)))
    // prioriza mesma modalidade e exercícios com nome traduzido (mais comuns)
    .sort(
      (a, b) =>
        Number(b.modalidade === ex.modalidade) - Number(a.modalidade === ex.modalidade) ||
        Number(b.traduzido) - Number(a.traduzido)
    );

  return {
    regressoes: relacionados.filter((i) => i.nivelIdx < ex.nivelIdx).slice(0, 4),
    similares: relacionados.filter((i) => i.nivelIdx === ex.nivelIdx).slice(0, 4),
    progressoes: relacionados.filter((i) => i.nivelIdx > ex.nivelIdx).slice(0, 4)
  };
}
