"use client";

/** Reduz a foto para no máximo 720 px e JPEG ~70% (cerca de 60–100 KB) para caber no armazenamento do navegador. */
export async function comprimirFoto(arquivo: File, max = 720, qualidade = 0.72): Promise<string> {
  const url = URL.createObjectURL(arquivo);
  try {
    const img = await new Promise<HTMLImageElement>((ok, erro) => {
      const i = new Image();
      i.onload = () => ok(i);
      i.onerror = () => erro(new Error("Não foi possível ler a imagem"));
      i.src = url;
    });
    const escala = Math.min(1, max / Math.max(img.width, img.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(img.width * escala);
    canvas.height = Math.round(img.height * escala);
    canvas.getContext("2d")!.drawImage(img, 0, 0, canvas.width, canvas.height);
    return canvas.toDataURL("image/jpeg", qualidade);
  } finally {
    URL.revokeObjectURL(url);
  }
}

/** Tamanho aproximado (em MB) de uma lista de fotos em data URL */
export function tamanhoMb(imgs: string[]) {
  return imgs.reduce((s, i) => s + i.length, 0) / (1024 * 1024);
}

export const LIMITE_FOTOS_MB = 3.5;
