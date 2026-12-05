/**
 * Leitura da foto da refeição em modo revisão: o servidor (Gemini) devolve a lista de itens,
 * a pessoa confere/corrige e só então o Personal registra. Desenvolvido por Leandro Muniz.
 */
import { configPadrao, urlProxy, type ConfigIA } from "./ia";

export interface ItemFoto {
  nome: string;
  qtd: string;
  kcal: number;
  proteina: number;
  /** multiplicador da porção escolhido na revisão (1 = como a IA estimou) */
  porcao?: number;
}

export type ResultadoFoto = { ok: true; naoComida: boolean; prato: string; itens: ItemFoto[] } | { ok: false; motivo: string };

function cfgSalva(): ConfigIA {
  try {
    const v = JSON.parse(localStorage.getItem("fitbio:ia") || "null");
    return v && typeof v === "object" ? { ...configPadrao, ...v } : configPadrao;
  } catch {
    return configPadrao;
  }
}

export async function analisarFoto(imagem: string, texto: string, sinal?: AbortSignal): Promise<ResultadoFoto> {
  let r: Response;
  try {
    r = await fetch(`${urlProxy(cfgSalva())}/visao`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ imagem, texto: texto.slice(0, 600) }),
      signal: sinal ?? AbortSignal.timeout(60000)
    });
  } catch {
    return { ok: false, motivo: "Sem conexão com o servidor agora." };
  }
  const j = await r.json().catch(() => null);
  if (!r.ok) return { ok: false, motivo: j?.error?.message ?? `Erro ${r.status}.` };
  if (!j?.ok) return { ok: false, motivo: "Não consegui ler essa foto agora." };
  const itens: ItemFoto[] = (Array.isArray(j.itens) ? j.itens : []).map((i: ItemFoto) => ({ nome: String(i.nome), qtd: String(i.qtd ?? ""), kcal: Number(i.kcal) || 0, proteina: Number(i.proteina) || 0, porcao: 1 }));
  return { ok: true, naoComida: !!j.nao_comida, prato: String(j.prato ?? ""), itens };
}

/** valores de um item já com a porção escolhida */
export function valoresItem(i: ItemFoto) {
  const p = i.porcao ?? 1;
  return { kcal: Math.round(i.kcal * p), proteina: Math.round(i.proteina * p) };
}

export const fracao = (p: number) => ({ 0.5: "½", 0.75: "¾", 1: "1", 1.25: "1¼", 1.5: "1½", 2: "2" })[p as 0.5] ?? String(p);

/** mensagem para o Personal com os itens que a pessoa conferiu (ele registra exatamente estes valores) */
export function textoRegistroRevisado(refeicao: { id: string; nome: string } | undefined, prato: string, itens: ItemFoto[], obs: string): string {
  const qual = refeicao?.id === "extra" ? `um LANCHE EXTRA, fora das refeições do cardápio (refeicao 'extra', quando 'Lanche extra das ${new Date().getHours()}h')` : refeicao ? `no ${refeicao.nome} (${refeicao.id})` : "no horário desta refeição";
  const linhas = itens.map((i) => {
    const v = valoresItem(i);
    const p = i.porcao ?? 1;
    const valores = i.kcal > 0 ? `${v.kcal} kcal, ${v.proteina} g prot.` : "estime kcal e proteína";
    return `${i.nome} — ${i.qtd || "porção"}${p !== 1 ? ` × ${fracao(p)}` : ""}: ${valores}`;
  });
  const tot = itens.reduce((a, i) => { const v = valoresItem(i); return { k: a.k + v.kcal, p: a.p + v.proteina }; }, { k: 0, p: 0 });
  return `REGISTRO RÁPIDO COM FOTO REVISADA: comi agora ${qual}${prato ? ` ("${prato.slice(0, 40)}")` : ""}. Itens conferidos por mim: ${linhas.join("; ")}. Total dos itens com valor: ${tot.k} kcal e ${tot.p} g de proteína.${obs.trim() ? ` Obs.: “${obs.trim().slice(0, 300)}”.` : ""} Registre exatamente estes itens e valores como feita e me diga em 1 ou 2 frases quanto falta no dia.`;
}
