import type { AbaApp } from "@/components/Inicio";
import { buscarExercicio } from "./exercises";
import { allMuscles, muscleLabels } from "./i18n";
import { montarCardapio, type Metas, type PreferenciasDieta } from "./nutricao";
import type { DiaDieta, Exercicio, MuscleKey, Perfil, Pesagem, Rotina } from "./types";
import { normalizar, uid } from "./utils";
import type { AjusteMetas, ResumoProgresso, Restricoes } from "./progresso";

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
  definirRestricoes(r: Restricoes): void;
  ajustarMetas(a: AjusteMetas | null): void;
  atualizarPerfil(patch: Partial<Perfil>): void;
  definirTema(t: "verde" | "vermelho"): void;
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
  fn("abrir_plano", "Abre o plano completo da avaliação atual (fases, metas, reavaliações).", {}),
  fn(
    "definir_restricoes",
    "Registra alimentos e exercícios que a pessoa NÃO come/NÃO pode ou quer fazer (alergia, lesão, gosto). O cardápio e as rotinas passam a respeitar isso. modo 'adicionar' (padrão) soma à lista; 'substituir' troca a lista; 'remover' tira itens.",
    {
      alimentos: { type: "array", items: { type: "string" }, description: 'termos de alimentos, ex.: "camarão", "amendoim", "frango"' },
      exercicios: { type: "array", items: { type: "string" }, description: "nomes de exercícios da biblioteca" },
      observacoes: { type: "string", description: "nota livre (lesões, alergias, horários)" },
      modo: { type: "string", enum: ["adicionar", "substituir", "remover"] }
    }
  ),
  fn(
    "ajustar_metas",
    "Replaneja a dieta: soma/subtrai kcal e proteína diárias (ex.: peso parado → −200 kcal) com um motivo. Zere os dois para voltar ao cálculo original. Use após ler o progresso em ver_estado.",
    { kcal_delta: { type: "integer", description: "entre −500 e +500" }, proteina_delta: { type: "integer", description: "g, entre −40 e +60" }, motivo: { type: "string" } },
    ["kcal_delta", "motivo"]
  ),
  fn(
    "atualizar_perfil",
    "Atualiza dados do perfil (peso atual, % de gordura, meta de gordura, objetivo, dias de treino por semana). As metas de calorias são recalculadas.",
    {
      peso: { type: "number" },
      gordura: { type: "number" },
      meta_gordura: { type: "number" },
      objetivo: { type: "string", enum: ["emagrecer", "hipertrofia", "forca", "skills", "saude"] },
      dias: { type: "integer", enum: [2, 3, 4, 5, 6] }
    }
  ),
  fn("definir_tema", "Troca a cor de destaque do app.", { cor: { type: "string", enum: ["verde", "vermelho"] } }, ["cor"])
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
          progresso: s.progresso,
          restricoes: s.restricoes,
          ajuste_de_metas: s.ajuste,
          metas_atuais: s.metas ? { kcal: s.metas.kcal, proteina: s.metas.proteina, carbo: s.metas.carbo, gordura: s.metas.gordura } : null,
          tema: s.tema,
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
        .filter((e) => !s.restricoes.exercicios.includes(e.id) && (!m || e.primarios.includes(m)) && buscarExercicio(e, q))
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
        if (s.restricoes.exercicios.includes(e.id)) {
          faltaram.push(`${e.nome} (restrito pela pessoa)`);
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
      acoes.definirDieta({ tipo, evita, refeicoes, whey: a.whey !== false, naoComo: s.restricoes.alimentos });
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
    case "definir_restricoes": {
      const modo = String(a.modo ?? "adicionar");
      const alim = (Array.isArray(a.alimentos) ? a.alimentos : []).map((x) => String(x).trim()).filter(Boolean);
      const nomesEx = Array.isArray(a.exercicios) ? a.exercicios : [];
      const ids: string[] = [];
      const naoAchei: string[] = [];
      for (const n of nomesEx) {
        const e = ex(n);
        if (e) ids.push(e.id);
        else naoAchei.push(String(n));
      }
      const atual = s.restricoes;
      const uniq = (l: string[]) => [...new Set(l)];
      const novo: Restricoes =
        modo === "substituir"
          ? { alimentos: uniq(alim), exercicios: uniq(ids), observacoes: a.observacoes !== undefined ? String(a.observacoes) : atual.observacoes }
          : modo === "remover"
            ? {
                alimentos: atual.alimentos.filter((x) => !alim.some((y) => normalizar(y) === normalizar(x))),
                exercicios: atual.exercicios.filter((x) => !ids.includes(x)),
                observacoes: atual.observacoes
              }
            : { alimentos: uniq([...atual.alimentos, ...alim]), exercicios: uniq([...atual.exercicios, ...ids]), observacoes: a.observacoes !== undefined ? String(a.observacoes) : atual.observacoes };
      acoes.definirRestricoes(novo);
      const nomes = novo.exercicios.map((id) => s.exercicios.find((e) => e.id === id)?.nome ?? id);
      return {
        ok: true,
        resultado: `Restrições atualizadas. Não come: ${novo.alimentos.join(", ") || "nada"}. Não faz: ${nomes.join(", ") || "nada"}.${naoAchei.length ? ` Não reconheci: ${naoAchei.join(", ")}.` : ""} O cardápio já respeita isso; revise rotinas que usem exercícios restritos.`,
        resumo: "Atualizei as restrições"
      };
    }
    case "ajustar_metas": {
      if (!s.perfil || !s.metas) return falha("Sem avaliação não há metas para ajustar. Use abrir_avaliacao.");
      const kcal = num(a.kcal_delta, 0, -500, 500);
      const proteina = Math.min(60, Math.max(-40, Math.round(Number(a.proteina_delta) || 0)));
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
      if (Number(a.peso) > 20 && Number(a.peso) < 400) patch.peso = Number(a.peso);
      if (Number(a.gordura) >= 3 && Number(a.gordura) <= 60) patch.gordura = Number(a.gordura);
      if (Number(a.meta_gordura) >= 3 && Number(a.meta_gordura) <= 45) patch.metaGordura = Number(a.meta_gordura);
      if (["emagrecer", "hipertrofia", "forca", "skills", "saude"].includes(String(a.objetivo))) patch.objetivo = String(a.objetivo);
      if ([2, 3, 4, 5, 6].includes(Number(a.dias))) patch.dias = Number(a.dias);
      if (!Object.keys(patch).length) return falha("Nenhum campo válido para atualizar.");
      acoes.atualizarPerfil(patch);
      return { ok: true, resultado: `Perfil atualizado: ${JSON.stringify(patch)}. Metas recalculadas.`, resumo: "Atualizei seu perfil" };
    }
    case "definir_tema":
      acoes.definirTema(a.cor === "vermelho" ? "vermelho" : "verde");
      return { ok: true, resultado: `Tema ${a.cor === "vermelho" ? "vermelho" : "verde"} aplicado.`, resumo: `Tema ${a.cor === "vermelho" ? "vermelho" : "verde"}` };
    default:
      return falha(`Ferramenta desconhecida: ${nome}.`);
  }
}
