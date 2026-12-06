"use client";

import { apagarDadosLocais } from "@/lib/reset";
import { validarBackup } from "@/components/PerfilTela";

/** Tela de erro: se um dado salvo (ou um backup importado) travar o app, dá para tentar de novo, restaurar um backup bom ou apagar os dados. */
export default function Erro({ reset }: { error: Error; reset: () => void }) {
  function restaurar(f: File | undefined) {
    if (!f) return;
    f.text().then((t) => {
      try {
        const validos = validarBackup(JSON.parse(t));
        if (!validos) return alert("Este arquivo não parece um backup do Meu Personal.");
        apagarDadosLocais();
        for (const [k, v] of Object.entries(validos)) localStorage.setItem(k, v);
        location.reload();
      } catch {
        alert("Arquivo de backup inválido.");
      }
    });
  }
  const botao = "w-full rounded-2xl px-4 py-3 text-sm font-bold";
  return (
    <main className="mx-auto flex min-h-screen max-w-md flex-col justify-center gap-3 p-6 text-center">
      <h1 className="text-xl font-black text-white">Algo travou o app</h1>
      <p className="text-sm text-zinc-400">Isso costuma acontecer com um dado salvo que ficou corrompido. Escolha uma opção:</p>
      <button onClick={reset} className={`${botao} bg-lime-400 text-zinc-950`}>Tentar de novo</button>
      <label className={`${botao} cursor-pointer border border-zinc-700 text-zinc-200`}>
        Restaurar um backup
        <input type="file" accept="application/json" className="hidden" onChange={(e) => restaurar(e.target.files?.[0])} />
      </label>
      <button
        onClick={() => {
          if (confirm("Apagar os dados deste aparelho e recomeçar? Não dá para desfazer.")) {
            apagarDadosLocais();
            location.reload();
          }
        }}
        className={`${botao} border border-red-500/50 text-red-300`}
      >
        Apagar dados e recomeçar
      </button>
    </main>
  );
}
