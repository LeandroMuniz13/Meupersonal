import type { AbaApp } from "@/components/Inicio";
import { buscarExercicio } from "./exercises";
import { allMuscles, muscleLabels } from "./i18n";
import { montarCardapio, type Metas, type PreferenciasDieta } from "./nutricao";
import type { DiaDieta, Exercicio, MuscleKey, Perfil, Pesagem, Rotina } from "./types";
import { normalizar, uid } from "./utils";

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
}

export interface Acoes {
  estado(): EstadoApp;
  navegar(aba: AbaApp): void;
  filtrarMusculo(m: MuscleKey): void;
  abrirExercicio(id: string): void;
  salvarRotina(r: Rotina): void;
  excluirRotina(id: string): void;
  iniciarRotina(id: string | null): void;
  definirDieta(p: PreferenciasDieta): void;
  marcarRefeicao(id: string, feita: boolean): void;
  ajustarAgua(delta: number): void;
  registrarPeso(peso: number, cintura?: number): void;
  favoritar(id: string, valor: boolean): void;
  abrirAvaliacao(): void;
  abrirPlano(): void;
}

export interface ResultadoFerramenta {
  ok: boolean;
  /** texto devolvido à IA */
  resultado: string;
  /** frase curta mostrada ao usuário no chat */
  resumo?: string;
}

const ABAS: AbaApp[] = ["inicio", "treinos", "dieta", "progresso", "exercicios", "personal"];
const fn = (name: string, description: string, properties: Record<string, unknown> = {}, required: string[] = []) => ({
  type: "function" as const,
  function: { name, description, parameters: { type: "object", properties, required } }
});

export const FERRAMENTAS = [
  fn("ver_estado", "Resumo atual do app: rotinas (com nomes), favoritos, refeições e água do dia, preferências da dieta, treino em andamento e últimos pesos. Use antes de alterar algo ou depois de várias mudanças.", {}),
  fn("navegar", "Abre uma aba do app para o usuário.", { aba: { type: "string", enum: ABAS } }, ["aba"]),
  fn(
    "buscar_exercicios",
    "Procura exercícios da biblioteca por nome/equipamento e/ou músculo. Devolve nomes exatos para usar em salvar_rotina.",
    { consulta: { type: "string" }, musculo: { type: "string", enum: allMuscles }, limite: { type: "integer" } }
  ),
  fn("filtrar_exercicios_por_musculo", "Abre a aba Exercícios já filtrada pelo músculo.", { musculo: { type: "string", enum: allMuscles } }, ["musculo"]),
  fn("abrir_exercicio", "Abre a tela de detalhe (demonstração animada, passo a passo) de um exercício.", { exercicio: { type: "string", description: "nome do exercício" } }, ["exercicio"]),
  fn(
    "salvar_rotina",
    "Cria uma rotina de treino ou substitui uma existente com o mesmo nome. Use nomes de exercícios da biblioteca.",
    {
      nome: { type: "string" },
      descricao: { type: "string" },
      exercicios: {
        type: "array",
        items: {
          type: "object",
          properties: {
            exercicio: { type: "string" },
            series: { type: "integer" },
            reps: { type: "string", description: 'ex.: "8-12", "30s", "máx"' },
            descanso: { type: "integer", description: "segundos entre séries" }
          },
          required: ["exercicio", "series", "reps"]
        }
      }
    },
    ["nome", "exercicios"]
  ),
  fn("excluir_rotina", "Apaga uma rotina do usuário. Só use depois de o usuário confirmar.", { rotina: { type: "string", description: "nome da rotina" } }, ["rotina"]),
  fn("iniciar_treino", "Inicia uma sessão de treino a partir de uma rotina (ou treino livre se omitir) e abre a aba Treinos.", { rotina: { type: "string", description: "nome da rotina; omita para treino livre" } }),
  fn(
    "definir_dieta",
    "Responde o questionário da dieta e remonta o cardápio.",
    {
      tipo: { type: "string", enum: ["onivoro", "vegetariano", "vegano"] },
      evita: { type: "array", items: { type: "string", enum: ["leite", "gluten", "ovo", "peixe", "frango", "carne", "castanha", "feijao"] } },
      refeicoes: { type: "integer", enum: [3, 4, 5] },
      whey: { type: "boolean" }
    },
    ["tipo", "refeicoes"]
  ),
  fn("marcar_refeicao", "Marca ou desmarca uma refeição de hoje como feita.", { refeicao: { type: "string", enum: ["cafe", "lanche1", "almoco", "lanche2", "jantar"] }, feita: { type: "boolean" } }, ["refeicao", "feita"]),
  fn("registrar_agua", "Soma (ou subtrai, se negativo) copos de 250 ml de água de hoje.", { copos: { type: "integer" } }, ["copos"]),
  fn("registrar_peso", "Registra uma pesagem de hoje (e cintura opcional).", { peso: { type: "number", description: "kg" }, cintura: { type: "number", description: "cm" } }, ["peso"]),
  fn("favoritar_exercicio", "Favorita ou desfavorita um exercício.", { exercicio: { type: "string" }, favorito: { type: "boolean" } }, ["exercicio", "favorito"]),
  fn("abrir_avaliacao", "Abre a avaliação completa (peso, medidas, testes) para o usuário preencher e gerar o plano.", {}),
  fn("abrir_plano", "Abre o plano completo da avaliação atual (fases, metas, reavaliações).", {})
];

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
  return lista.find((r) => normalizar(r.nome) === n) ?? lista.find((r) => normalizar(r.nome).includes(n) || n.includes(normalizar(r.nome))) ?? null;
}

const falha = (resultado: string): ResultadoFerramenta => ({ ok: false, resultado });
const num = (v: unknown, padrao: number, min: number, max: number) => Math.min(max, Math.max(min, Math.round(Number(v) || padrao)));

export function executarFerramenta(nome: string, a: Record<string, unknown>, acoes: Acoes): ResultadoFerramenta {
  const s = acoes.estado();
  const ex = (v: unknown) => melhorExercicio(String(v ?? ""), s.exercicios);

  switch (nome) {
    case "ver_estado": {
      const refs = s.metas ? montarCardapio(s.metas.kcal, s.pref ?? undefined).map((r) => `${r.id}${s.dia.feitas.includes(r.id) ? " (feita)" : ""}`) : [];
      const minhas = s.rotinas.filter((r) => !r.modelo);
      return {
        ok: true,
        resultado: JSON.stringify({
          rotinas: s.rotinas.map((r) => ({ nome: r.nome, modelo: !!r.modelo, itens: r.itens.length })),
          minhas_rotinas: minhas.length,
          favoritos: s.favoritos.map((id) => s.exercicios.find((e) => e.id === id)?.nome ?? id),
          dieta: { preferencias: s.pref, refeicoes_hoje: refs, copos_agua: s.dia.agua, meta_agua_copos: s.metas ? Math.round(s.metas.agua / 250) : null },
          treino_em_andamento: s.sessaoAtiva,
          avaliacao_feita: !!s.perfil,
          ultimos_pesos: s.pesagens.slice(-4).map((p) => ({ data: p.data.slice(0, 10), kg: p.peso, cintura: p.cintura ?? null }))
        })
      };
    }
    case "navegar": {
      const aba = String(a.aba) as AbaApp;
      if (!ABAS.includes(aba)) return falha(`Aba inválida. Use: ${ABAS.join(", ")}.`);
      acoes.navegar(aba);
      return { ok: true, resultado: `Aba ${aba} aberta.`, resumo: `Abri a aba ${aba}` };
    }
    case "buscar_exercicios": {
      const m = a.musculo as MuscleKey | undefined;
      const q = String(a.consulta ?? "");
      const lista = s.exercicios
        .filter((e) => (!m || e.primarios.includes(m)) && buscarExercicio(e, q))
        .slice(0, num(a.limite, 12, 1, 30))
        .map((e) => `${e.nome} (${e.modalidade}, ${e.equipamento}, ${e.nivel})`);
      return { ok: true, resultado: lista.length ? lista.join("\n") : "Nenhum exercício encontrado. Tente outra palavra." };
    }
    case "filtrar_exercicios_por_musculo": {
      const m = a.musculo as MuscleKey;
      if (!allMuscles.includes(m)) return falha(`Músculo inválido. Use: ${allMuscles.join(", ")}.`);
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
      const nomeRotina = String(a.nome ?? "").trim();
      const itensIn = Array.isArray(a.exercicios) ? (a.exercicios as Record<string, unknown>[]) : [];
      if (!nomeRotina || !itensIn.length) return falha("Informe nome e ao menos um exercício.");
      const itens: Rotina["itens"] = [];
      const faltaram: string[] = [];
      for (const i of itensIn) {
        const e = ex(i.exercicio);
        if (!e) {
          faltaram.push(String(i.exercicio));
          continue;
        }
        if (itens.some((x) => x.exId === e.id)) continue;
        itens.push({ exId: e.id, series: num(i.series, 3, 1, 8), reps: String(i.reps || "8-12"), descanso: num(i.descanso, 90, 15, 300) });
      }
      if (!itens.length) return falha(`Nenhum exercício reconhecido (${faltaram.join(", ")}). Use buscar_exercicios.`);
      const atual = s.rotinas.find((r) => !r.modelo && normalizar(r.nome) === normalizar(nomeRotina));
      acoes.salvarRotina({ id: atual?.id ?? uid(), nome: nomeRotina, descricao: a.descricao ? String(a.descricao) : atual?.descricao, itens });
      return {
        ok: true,
        resultado: `Rotina "${nomeRotina}" ${atual ? "atualizada" : "criada"} com ${itens.length} exercícios.${faltaram.length ? ` Não reconheci: ${faltaram.join(", ")}.` : ""}`,
        resumo: `${atual ? "Atualizei" : "Criei"} a rotina “${nomeRotina}” (${itens.length} exercícios)`
      };
    }
    case "excluir_rotina": {
      const r = melhorRotina(String(a.rotina), s.rotinas);
      if (!r) return falha(`Rotina "${a.rotina}" não encontrada.`);
      if (r.modelo) return falha("Rotinas-modelo do app não podem ser apagadas.");
      acoes.excluirRotina(r.id);
      return { ok: true, resultado: `Rotina "${r.nome}" apagada.`, resumo: `Apaguei a rotina “${r.nome}”` };
    }
    case "iniciar_treino": {
      if (a.rotina) {
        const r = melhorRotina(String(a.rotina), s.rotinas);
        if (!r) return falha(`Rotina "${a.rotina}" não encontrada. Use ver_estado para ver os nomes.`);
        acoes.iniciarRotina(r.id);
        return { ok: true, resultado: `Treino "${r.nome}" iniciado (se já havia um em andamento, o app pergunta ao usuário se quer substituir).`, resumo: `Iniciei o treino “${r.nome}”` };
      }
      acoes.iniciarRotina(null);
      return { ok: true, resultado: "Treino livre iniciado.", resumo: "Iniciei um treino livre" };
    }
    case "definir_dieta": {
      const tipo = a.tipo as PreferenciasDieta["tipo"];
      if (!["onivoro", "vegetariano", "vegano"].includes(tipo)) return falha("tipo deve ser onivoro, vegetariano ou vegano.");
      if (!s.perfil) return falha("O usuário ainda não fez a avaliação; sem ela não há metas para montar o cardápio. Use abrir_avaliacao.");
      const evita = (Array.isArray(a.evita) ? a.evita : []).map(String);
      const refeicoes = num(a.refeicoes, 5, 3, 5) as 3 | 4 | 5;
      acoes.definirDieta({ tipo, evita, refeicoes, whey: a.whey !== false });
      return { ok: true, resultado: `Dieta atualizada: ${tipo}, ${refeicoes} refeições, evita ${evita.join(", ") || "nada"}, whey ${a.whey !== false ? "sim" : "não"}.`, resumo: "Atualizei as preferências da dieta" };
    }
    case "marcar_refeicao": {
      acoes.marcarRefeicao(String(a.refeicao), a.feita !== false);
      return { ok: true, resultado: `Refeição ${a.refeicao} ${a.feita !== false ? "marcada" : "desmarcada"}.`, resumo: `${a.feita !== false ? "Marquei" : "Desmarquei"} ${a.refeicao}` };
    }
    case "registrar_agua": {
      const d = num(a.copos, 1, -20, 20);
      acoes.ajustarAgua(d);
      const total = Math.max(0, s.dia.agua + d);
      return { ok: true, resultado: `Água de hoje: ${total} copos (${(total * 0.25).toLocaleString("pt-BR")} L).`, resumo: `Água: ${d > 0 ? "+" : ""}${d} copo(s)` };
    }
    case "registrar_peso": {
      const peso = Number(a.peso);
      if (!(peso > 20 && peso < 400)) return falha("Peso fora do intervalo plausível (kg).");
      const cintura = a.cintura ? Number(a.cintura) : undefined;
      acoes.registrarPeso(peso, cintura);
      return { ok: true, resultado: `Peso ${peso} kg registrado${cintura ? ` (cintura ${cintura} cm)` : ""}.`, resumo: `Registrei ${peso.toLocaleString("pt-BR")} kg` };
    }
    case "favoritar_exercicio": {
      const e = ex(a.exercicio);
      if (!e) return falha(`Não achei "${a.exercicio}".`);
      acoes.favoritar(e.id, a.favorito !== false);
      return { ok: true, resultado: `${e.nome} ${a.favorito !== false ? "favoritado" : "removido dos favoritos"}.`, resumo: `${a.favorito !== false ? "Favoritei" : "Desfavoritei"} ${e.nome}` };
    }
    case "abrir_avaliacao":
      acoes.abrirAvaliacao();
      return { ok: true, resultado: "Avaliação aberta; o usuário precisa preencher e concluir.", resumo: "Abri a avaliação" };
    case "abrir_plano":
      if (!s.perfil) return falha("Ainda não há avaliação/plano. Use abrir_avaliacao.");
      acoes.abrirPlano();
      return { ok: true, resultado: "Plano aberto.", resumo: "Abri o plano" };
    default:
      return falha(`Ferramenta desconhecida: ${nome}.`);
  }
}
