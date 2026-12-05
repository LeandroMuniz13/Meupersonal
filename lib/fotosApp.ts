import { musculosDaRotina } from "./musculos";
import type { Exercicio, Rotina } from "./types";
import { BASE_PATH, MIDIA_LOCAL } from "./utils";

/**
 * Fotos editoriais do app (Unsplash — licença Unsplash: uso gratuito, inclusive comercial).
 * A URL base é guardada sem parâmetros; `fotoApp` pede o tamanho certo ao CDN.
 */
const FOTOS: Record<string, string> = {
  hero_inicio: "https://images.unsplash.com/photo-1595078475328-1ab05d0a6a0e",
  onboarding: "https://images.unsplash.com/photo-1605296867724-fa87a8ef53fd",
  banner_passos: "https://images.unsplash.com/photo-1569407615722-7bf9d5fccc2d",
  treino_push: "https://images.unsplash.com/photo-1690731033723-ad718c6e585a",
  treino_pull: "https://images.unsplash.com/photo-1634225251578-d5f6ffced78a",
  treino_legs: "https://images.unsplash.com/photo-1793393443886-f6e6f29d28fa",
  treino_fullbody: "https://images.unsplash.com/photo-1704223523449-ca3925f89dcc",
  treino_calistenia: "https://images.unsplash.com/photo-1758521959675-5874879f3977",
  treino_circuito: "https://images.unsplash.com/photo-1757911943473-d655859cefb7",
  treino_core: "https://images.unsplash.com/photo-1765302741884-e846c7a178df",
  treino_mobilidade: "https://images.unsplash.com/photo-1552196527-bffef41ef674",
  dieta_hero: "https://images.unsplash.com/photo-1761315600943-d8a5bb0c499f",
  cafe_ovos_pao: "https://images.unsplash.com/photo-1525351484163-7529414344d8",
  cafe_iogurte_aveia: "https://images.unsplash.com/photo-1763825613390-287a9db0803d",
  lanche_fruta_castanhas: "https://images.unsplash.com/photo-1772461286783-ff70dd48c7fb",
  lanche_queijo_fruta: "https://images.unsplash.com/photo-1570917333569-eb1ad88fd4c1",
  almoco_prato_brasileiro: "https://images.unsplash.com/photo-1762631383556-7fa1365898b7",
  almoco_carne_batata_doce: "https://images.unsplash.com/photo-1585903211716-c5633c87554d",
  lanche_iogurte_proteico: "https://images.unsplash.com/photo-1558017487-06bf9f82613a",
  lanche_sanduiche: "https://images.unsplash.com/photo-1539252554453-80ab65ce3586",
  jantar_peixe_legumes: "https://images.unsplash.com/photo-1519708227418-c8fd9a32b7a2",
  jantar_omelete_arroz: "https://images.unsplash.com/photo-1510693206972-df098062cb71",
  // Pratos avulsos: usados quando o Personal monta uma refeição ou a pessoa registra o que comeu
  prato_pizza: "https://images.unsplash.com/photo-1565299624946-b28f40a0ae38",
  prato_hamburguer: "https://images.unsplash.com/photo-1568901346375-23c9450c58cd",
  prato_lasanha: "https://images.unsplash.com/photo-1709429790175-b02bb1b19207",
  prato_massa: "https://images.unsplash.com/photo-1622973536968-3ead9e780960",
  prato_sushi: "https://images.unsplash.com/photo-1579871494447-9811cf80d66c",
  prato_acai: "https://images.unsplash.com/photo-1627308594190-a057cd4bfac8",
  prato_frango: "https://images.unsplash.com/photo-1598515214211-89d3c73ae83b",
  prato_salada: "https://images.unsplash.com/photo-1512621776951-a57141f2eefd",
  prato_sopa: "https://images.unsplash.com/photo-1476718406336-bb5a9690ee2a",
  prato_carne: "https://images.unsplash.com/photo-1600891964092-4316c288032e",
  prato_salmao: "https://images.unsplash.com/photo-1771384552858-feb0574f958d",
  prato_tofu: "https://images.unsplash.com/photo-1596352670192-5a95e357df7b",
  prato_frutas: "https://images.unsplash.com/photo-1519996529931-28324d5a630e",
  prato_aveia: "https://images.unsplash.com/photo-1571748982800-fa51082c2224",
  prato_whey: "https://images.unsplash.com/photo-1693996045300-521e9d08cabc",
  prato_wrap: "https://images.unsplash.com/photo-1646530208887-8a791bff4701",
  prato_panqueca: "https://images.unsplash.com/photo-1528207776546-365bb710ee93",
  prato_doce: "https://images.unsplash.com/photo-1517427294546-5aa121f68e8a",
  prato_banana: "https://images.unsplash.com/photo-1571771894821-ce9b6c11b08e",
  prato_cafe: "https://images.unsplash.com/photo-1610632380989-680fe40816c6",
  prato_ovo: "https://images.unsplash.com/photo-1610328466269-1f36faad83c1",
  // Capas da aba Desafios (pessoas fazendo o exercício principal de cada desafio)
  desafio_hero: "https://images.unsplash.com/photo-1760084081757-6f918c08403b",
  desafio_seca_barriga_20: "https://images.unsplash.com/photo-1571019613531-fbeaeb790845",
  desafio_braco_de_aco_21: "https://images.unsplash.com/photo-1581009146145-b5ef050c2e1e",
  desafio_gluteo_perna_28: "https://images.unsplash.com/photo-1571019613914-85f342c6a11e",
  desafio_prancha_30: "https://images.unsplash.com/photo-1767611097425-87ceea79a3f0",
  desafio_flexao_do_zero_30: "https://images.unsplash.com/photo-1598971457999-ca4ef48a9a71",
  desafio_cardio_casa_14: "https://images.unsplash.com/photo-1514994667787-b48ca37155f0",
  desafio_volta_ao_jogo_7: "https://images.unsplash.com/photo-1758520704946-74b96f67ded3",
  desafio_agachamento_100_21: "https://images.unsplash.com/photo-1541600383005-565c949cf777",
  // Modo personagem (RPG) e missões: fotos escuras de cinema, tratadas com a cor do app
  rpg_hero: "https://images.unsplash.com/photo-1750432899498-2b85cd437228",
  rpg_cap1: "https://images.unsplash.com/photo-1712955685153-1b9c8edd071f",
  rpg_cap2: "https://images.unsplash.com/photo-1607702713064-0143212236ae",
  rpg_cap3: "https://images.unsplash.com/photo-1499838542682-657cae71ab8e",
  rpg_cap4: "https://images.unsplash.com/photo-1764183121912-2cac5a86a9f8",
  rpg_rankup: "https://images.unsplash.com/photo-1777461788029-54db5f3971c2",
  rpg_forca: "https://images.unsplash.com/photo-1611672585731-fa10603fb9e0",
  rpg_resistencia: "https://images.unsplash.com/photo-1502224562085-639556652f33",
  rpg_vitalidade: "https://images.unsplash.com/photo-1534799907264-46bee7464ef3",
  rpg_disciplina: "https://images.unsplash.com/photo-1516490180331-c4490d1ab5e5",
  missao_corrida: "https://images.unsplash.com/photo-1594882645126-14020914d58d",
  missao_cardio: "https://images.unsplash.com/photo-1613048286755-37d7800b04ea",
  missao_7min: "https://images.unsplash.com/photo-1614367674345-f414b2be3e5b",
  missao_flexao: "https://images.unsplash.com/photo-1731341400836-baaa5535b8d5",
  missao_mobilidade: "https://images.unsplash.com/photo-1615260478820-ddc3a5051ff2",
};

export const CREDITO_FOTOS = "Fotos: Unsplash";

export function fotoApp(chave: string, largura = 800): string | undefined {
  const u = FOTOS[chave];
  if (!u) return undefined;
  if (MIDIA_LOCAL) return `${BASE_PATH}/media/fotos/${chave}.jpg`;
  return `${u}?w=${largura}&q=70&auto=format&fit=crop`;
}

const porModelo: Record<string, string> = {
  "modelo-push": "treino_push",
  "modelo-pull": "treino_pull",
  "modelo-legs": "treino_legs",
  "modelo-fullbody": "treino_fullbody",
  "modelo-cali-iniciante": "treino_calistenia",
  "modelo-cali-intermediario": "treino_calistenia",
  "modelo-cali-avancado": "treino_calistenia",
  "modelo-circuito": "treino_circuito",
  "modelo-core": "treino_core"
};

/** Foto de capa de um treino: pelo modelo ou pelos músculos dominantes */
export function fotoTreino(r: Rotina, mapa: Map<string, Exercicio>, largura = 900): string | undefined {
  let chave = porModelo[r.id];
  if (!chave) {
    const exs = r.itens.map((i) => mapa.get(i.exId)).filter(Boolean) as Exercicio[];
    const g = musculosDaRotina(r, mapa).gruposAtivos;
    if (exs.length && exs.every((e) => e.modalidade === "mobilidade")) chave = "treino_mobilidade";
    else if (g.length >= 6) chave = "treino_fullbody";
    else if (g[0] === "pernas" || g[0] === "gluteos") chave = "treino_legs";
    else if (g[0] === "costas" || g[0] === "biceps") chave = "treino_pull";
    else if (g[0] === "peito" || g[0] === "ombros" || g[0] === "triceps") chave = "treino_push";
    else if (g[0] === "abdomen") chave = "treino_core";
    else chave = "treino_fullbody";
  }
  return fotoApp(chave, largura);
}

const porRefeicao: Record<string, [string, string]> = {
  cafe: ["cafe_ovos_pao", "cafe_iogurte_aveia"],
  lanche1: ["lanche_fruta_castanhas", "lanche_queijo_fruta"],
  almoco: ["almoco_prato_brasileiro", "almoco_carne_batata_doce"],
  lanche2: ["lanche_iogurte_proteico", "lanche_sanduiche"],
  jantar: ["jantar_peixe_legumes", "jantar_omelete_arroz"]
};

export function fotoRefeicao(refeicaoId: string, opcao: number, largura = 300): string | undefined {
  const c = porRefeicao[refeicaoId]?.[opcao];
  return c ? fotoApp(c, largura) : undefined;
}

const norm = (t: string) => t.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");

/**
 * Regras na ordem de prioridade: o prato principal vem antes do acompanhamento
 * (ex.: "Tapioca com banana" é tapioca, "Fruta e castanhas" é castanhas, "Ovos e pão" é café com ovos).
 */
const REGRAS: [RegExp, string][] = [
  [/pao de queijo/, ""], // sem foto fiel: melhor o ícone que um sanduíche
  [/pizza/, "prato_pizza"],
  [/hamburg|burger|\bx-/, "prato_hamburguer"],
  [/lasanha/, "prato_lasanha"],
  [/sushi|temaki|sashimi|japones|poke/, "prato_sushi"],
  [/macarr|espaguete|massa|talharim|nhoque|penne|parafuso|miojo/, "prato_massa"],
  [/acai/, "prato_acai"],
  [/sopa|caldo|creme de/, "prato_sopa"],
  [/salmao/, "prato_salmao"],
  [/peixe|tilapia|atum|merluza|sardinha|pescada/, "jantar_peixe_legumes"],
  [/omelete|omelet/, "jantar_omelete_arroz"],
  [/frango|peito de|galinha|sobrecoxa/, "prato_frango"],
  [/(carne|bife|patinho|alcatra|file mignon|picanha|churrasco|costela|maminha).*batata|batata.*(carne|bife|patinho)/, "almoco_carne_batata_doce"],
  [/carne|bife|patinho|alcatra|file mignon|picanha|churrasco|costela|maminha|acem|linguica|calabresa/, "prato_carne"],
  [/feijoada|arroz.*feijao|feijao.*arroz|prato brasileiro|prato feito|\bpf\b|marmita/, "almoco_prato_brasileiro"],
  [/tofu/, "prato_tofu"],
  [/tapioca|crepioca|wrap|burrito|rap10|tortilha/, "prato_wrap"],
  [/panqueca/, "prato_panqueca"],
  [/ovo.*pao|pao.*ovo/, "cafe_ovos_pao"],
  [/sanduiche|\bpao\b|torrada|misto|bauru/, "lanche_sanduiche"],
  [/iogurte.*(aveia|granola)|(aveia|granola).*iogurte/, "cafe_iogurte_aveia"],
  [/iogurte|coalhada|kefir/, "lanche_iogurte_proteico"],
  [/aveia|mingau|granola|cereal/, "prato_aveia"],
  [/whey|shake|vitamina|proteina em po/, "prato_whey"],
  [/ovo/, "prato_ovo"],
  [/salada|legumes|verduras/, "prato_salada"],
  [/bolo|chocolate|doce|brigadeiro|sorvete|pudim|biscoito|bolacha/, "prato_doce"],
  [/queijo|requeijao|ricota/, "lanche_queijo_fruta"],
  [/castanha|amendoim|nozes|amendoa|mix de/, "lanche_fruta_castanhas"],
  [/banana/, "prato_banana"],
  [/fruta|maca|mamao|morango|uva|melao|melancia|abacaxi|manga|laranja|pera|kiwi/, "prato_frutas"],
  [/cafe|cappuccino|expresso/, "prato_cafe"],
];

/** Chave da foto que mostra o prato descrito, ou undefined se nenhum alimento for reconhecido. */
export function chaveFotoPrato(titulo: string, itens: string[] = []): string | undefined {
  for (const texto of [titulo, itens.join(" ")]) {
    const t = norm(texto);
    if (!t.trim()) continue;
    const r = REGRAS.find(([re]) => re.test(t));
    if (r) return r[1] || undefined;
  }
  return undefined;
}

/** Foto de uma opção de refeição pelo que ela contém. Sem alimento reconhecido, não mostra foto (melhor que mostrar o prato errado). */
export function fotoPrato(titulo: string, itens: string[] = [], largura = 400): string | undefined {
  const c = chaveFotoPrato(titulo, itens);
  return c ? fotoApp(c, largura) : undefined;
}
