/**
 * Reset geral do app (04/12/2026: recomeço com a liga única "Cafofo Xp").
 * Roda num <script> no <head>, antes do React ler o localStorage: na primeira abertura depois do
 * deploy, move todos os dados "fitbio:*" (menos a configuração da IA) para "fitbioantigo:*".
 * Mover chave por chave (em vez de copiar tudo) não estoura o limite do navegador com fotos.
 * O Perfil mostra "Recuperar dados de antes do reset" enquanto a cópia existir.
 * Desenvolvido por Leandro Muniz.
 */
export const RESET_ID = "2026-12-04-cafofo";
export const PREFIXO_ANTIGO = "fitbioantigo:";
export const CHAVE_RESET = "fitbio-reset";
/** não entra no reset: conexão com a IA */
export const MANTER = ["fitbio:ia"];

/** código do <script> do <head> (sem dependências; ES5) */
export const SCRIPT_RESET = `try{var R=${JSON.stringify(RESET_ID)},P=${JSON.stringify(PREFIXO_ANTIGO)},M=${JSON.stringify(MANTER)};if(localStorage.getItem(${JSON.stringify(CHAVE_RESET)})!==R){var ks=[];for(var i=0;i<localStorage.length;i++){var k=localStorage.key(i);if(k&&k.indexOf("fitbio:")===0&&M.indexOf(k)<0)ks.push(k)}if(ks.length){for(var j=0;j<localStorage.length;j++){var o=localStorage.key(j);if(o&&o.indexOf(P)===0){localStorage.removeItem(o);j--}}ks.forEach(function(k){var v=localStorage.getItem(k);try{localStorage.setItem(P+k.slice(7),v)}catch(e){}localStorage.removeItem(k)});localStorage.setItem(P+"data",JSON.stringify(new Date().toISOString()))}localStorage.setItem(${JSON.stringify(CHAVE_RESET)},R)}}catch(e){}`;

/** há dados de antes do reset guardados neste aparelho? devolve a data do reset */
export function dataCopiaAntiga(): string | null {
  try {
    const v = localStorage.getItem(PREFIXO_ANTIGO + "data");
    return v ? String(JSON.parse(v)) : null;
  } catch {
    return null;
  }
}

/** volta os dados de antes do reset (substitui os atuais, menos a configuração da IA) */
export function recuperarCopiaAntiga(): number {
  const antigas = Object.keys(localStorage).filter((k) => k.startsWith(PREFIXO_ANTIGO) && k !== PREFIXO_ANTIGO + "data");
  if (!antigas.length) return 0;
  Object.keys(localStorage)
    .filter((k) => k.startsWith("fitbio:") && !MANTER.includes(k))
    .forEach((k) => localStorage.removeItem(k));
  for (const k of antigas) {
    const v = localStorage.getItem(k);
    localStorage.removeItem(k);
    if (v !== null) localStorage.setItem("fitbio:" + k.slice(PREFIXO_ANTIGO.length), v);
  }
  localStorage.removeItem(PREFIXO_ANTIGO + "data");
  return antigas.length;
}

/** apaga a cópia de antes do reset */
export function apagarCopiaAntiga() {
  Object.keys(localStorage)
    .filter((k) => k.startsWith(PREFIXO_ANTIGO))
    .forEach((k) => localStorage.removeItem(k));
}

/** "Apagar tudo": apaga os dados do app e a cópia de antes do reset; mantém a conexão com a IA e a participação na liga e nos desafios */
export const MANTER_AO_APAGAR = ["fitbio:ia", "fitbio:liga", "fitbio:liga-cache", "fitbio:desafios-eu", "fitbio:desafios-cache"];
export function apagarDadosLocais() {
  Object.keys(localStorage)
    .filter((k) => (k.startsWith("fitbio:") && !MANTER_AO_APAGAR.includes(k)) || k.startsWith(PREFIXO_ANTIGO))
    .forEach((k) => localStorage.removeItem(k));
}
