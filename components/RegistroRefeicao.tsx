"use client";

/**
 * Registro rápido de refeição: a pessoa escreve, dita (microfone do navegador) ou tira foto,
 * escolhe a refeição e o Personal lança no cardápio de hoje com as calorias estimadas.
 * Desenvolvido por Leandro Muniz.
 */
import { comprimirFoto } from "@/lib/fotos";
import { cn } from "@/lib/utils";
import { Camera, Loader2, Mic, MicOff, Send, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Modal } from "./ui";

export interface RefeicaoOpcao {
  id: string;
  nome: string;
  feita: boolean;
}

/** refeição mais provável pelo horário, entre as que ainda não foram feitas */
export function refeicaoPeloHorario(refeicoes: RefeicaoOpcao[], hora = new Date().getHours()): string | undefined {
  const ordem = hora < 10 ? ["cafe", "lanche1", "almoco"] : hora < 12 ? ["lanche1", "almoco", "cafe"] : hora < 15 ? ["almoco", "lanche2", "lanche1"] : hora < 18 ? ["lanche2", "jantar", "almoco"] : ["jantar", "lanche2"];
  const existe = (id: string) => refeicoes.some((r) => r.id === id);
  return ordem.find((id) => existe(id) && !refeicoes.find((r) => r.id === id)!.feita) ?? ordem.find(existe) ?? refeicoes.find((r) => !r.feita)?.id ?? refeicoes[0]?.id;
}

/** texto que vai para o Personal (regras de estimativa ficam no prompt do sistema: REGISTRO RÁPIDO) */
export function textoRegistro(refeicao: RefeicaoOpcao | undefined, descricao: string, comFoto: boolean): string {
  const qual = refeicao ? `${refeicao.nome} (${refeicao.id})` : "a refeição deste horário";
  const oque = descricao.trim() ? `“${descricao.trim().slice(0, 600)}”` : "o que aparece na foto";
  return `REGISTRO RÁPIDO${comFoto ? " COM FOTO" : ""}: comi agora no ${qual}: ${oque}. Registre como feita no cardápio de hoje e me diga em 1 ou 2 frases as calorias, a proteína e quanto falta no dia.`;
}

type Reconhecedor = {
  lang: string;
  interimResults: boolean;
  continuous: boolean;
  start(): void;
  stop(): void;
  onresult: ((e: { resultIndex: number; results: ArrayLike<ArrayLike<{ transcript: string }> & { isFinal: boolean }> }) => void) | null;
  onend: (() => void) | null;
  onerror: ((e: { error: string }) => void) | null;
};

function criarReconhecedor(): Reconhecedor | null {
  if (typeof window === "undefined") return null;
  const W = window as unknown as { SpeechRecognition?: new () => Reconhecedor; webkitSpeechRecognition?: new () => Reconhecedor };
  const C = W.SpeechRecognition ?? W.webkitSpeechRecognition;
  return C ? new C() : null;
}

export function RegistroRefeicao({
  open,
  onClose,
  refeicoes,
  onEnviar
}: {
  open: boolean;
  onClose: () => void;
  refeicoes: RefeicaoOpcao[];
  onEnviar: (texto: string, imagem?: string) => void;
}) {
  const [qual, setQual] = useState<string | undefined>();
  const [texto, setTexto] = useState("");
  const [parcial, setParcial] = useState("");
  const [foto, setFoto] = useState<string | null>(null);
  const [reduzindo, setReduzindo] = useState(false);
  const [ouvindo, setOuvindo] = useState(false);
  const [aviso, setAviso] = useState<string | null>(null);
  const [temVoz, setTemVoz] = useState(false);
  const rec = useRef<Reconhecedor | null>(null);
  const arquivo = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!open) return;
    setQual(refeicaoPeloHorario(refeicoes));
    setTexto("");
    setParcial("");
    setFoto(null);
    setAviso(null);
    setTemVoz(!!criarReconhecedor());
    return () => rec.current?.stop();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  function microfone() {
    if (ouvindo) {
      rec.current?.stop();
      return;
    }
    const r = criarReconhecedor();
    if (!r) return setAviso("Seu navegador não tem ditado aqui. Use o microfone do teclado do celular.");
    r.lang = "pt-BR";
    r.interimResults = true;
    r.continuous = false;
    r.onresult = (e) => {
      let final = "";
      let temp = "";
      for (let i = e.resultIndex; i < e.results.length; i++) {
        const t = e.results[i][0].transcript;
        if (e.results[i].isFinal) final += t;
        else temp += t;
      }
      if (final) setTexto((v) => (v ? v.trimEnd() + " " : "") + final.trim());
      setParcial(temp);
    };
    r.onerror = (e) => setAviso(e.error === "not-allowed" ? "Permita o microfone para ditar (ou use o do teclado)." : "Não entendi. Tente de novo ou escreva.");
    r.onend = () => {
      setOuvindo(false);
      setParcial("");
    };
    rec.current = r;
    setAviso(null);
    setOuvindo(true);
    r.start();
  }

  async function escolherFoto(f: File | undefined) {
    if (!f) return;
    setReduzindo(true);
    try {
      // 768 px é suficiente para reconhecer o prato e mantém o pedido leve
      setFoto(await comprimirFoto(f, 768, 0.7));
    } catch {
      setAviso("Não consegui ler essa foto. Tente outra.");
    } finally {
      setReduzindo(false);
      if (arquivo.current) arquivo.current.value = "";
    }
  }

  const pode = (texto.trim().length >= 2 || !!foto) && !reduzindo;
  const refeicao = refeicoes.find((r) => r.id === qual);

  return (
    <Modal open={open} onClose={onClose} title="Registrar o que comi">
      <div className="space-y-4 p-4 pb-[calc(1rem+env(safe-area-inset-bottom))]">
        <div>
          <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-zinc-400">Qual refeição</p>
          <div className="flex flex-wrap gap-2" role="radiogroup" aria-label="Qual refeição">
            {refeicoes.map((r) => (
              <button
                key={r.id}
                role="radio"
                aria-checked={qual === r.id}
                onClick={() => setQual(r.id)}
                className={cn(
                  "min-h-11 rounded-full border px-4 text-sm font-semibold transition",
                  qual === r.id ? "border-lime-400 bg-lime-400 text-zinc-950" : "border-zinc-800 bg-zinc-900 text-zinc-300 hover:border-zinc-700"
                )}
              >
                {r.nome}
                {r.feita ? " ✓" : ""}
              </button>
            ))}
          </div>
        </div>

        <div>
          <label htmlFor="registro-texto" className="mb-2 block text-xs font-semibold uppercase tracking-wider text-zinc-400">
            O que você comeu
          </label>
          <div className="relative">
            <textarea
              id="registro-texto"
              value={texto + (parcial ? (texto ? " " : "") + parcial : "")}
              onChange={(e) => setTexto(e.target.value)}
              rows={3}
              maxLength={600}
              placeholder="Ex.: arroz, feijão, bife acebolado e salada"
              className="w-full resize-none rounded-2xl border border-zinc-800 bg-zinc-950 p-3 pr-14 text-sm text-zinc-100 outline-none placeholder:text-zinc-500 focus:ring-4 focus:ring-lime-400/30"
            />
            {temVoz && (
              <button
                type="button"
                onClick={microfone}
                aria-label={ouvindo ? "Parar de ouvir" : "Ditar o que comi"}
                aria-pressed={ouvindo}
                className={cn(
                  "absolute bottom-2 right-2 grid h-11 w-11 place-items-center rounded-full transition",
                  ouvindo ? "animate-pulse bg-red-500 text-white" : "bg-lime-400 text-zinc-950 hover:bg-lime-300"
                )}
              >
                {ouvindo ? <MicOff className="h-5 w-5" /> : <Mic className="h-5 w-5" />}
              </button>
            )}
          </div>
          <p className="mt-1.5 text-xs text-zinc-400">{ouvindo ? "Ouvindo… fale o que comeu." : "Diga as quantidades se souber (ex.: 2 conchas de feijão). O Personal estima o resto."}</p>
        </div>

        <div>
          <input ref={arquivo} type="file" accept="image/*" capture="environment" className="hidden" onChange={(e) => void escolherFoto(e.target.files?.[0])} />
          {foto ? (
            <div className="relative overflow-hidden rounded-2xl border border-zinc-800">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={foto} alt="Foto da refeição" className="max-h-56 w-full object-cover" />
              <button onClick={() => setFoto(null)} aria-label="Tirar a foto" className="absolute right-2 top-2 grid h-11 w-11 place-items-center rounded-full bg-black/70 text-white">
                <X className="h-5 w-5" />
              </button>
            </div>
          ) : (
            <button
              onClick={() => arquivo.current?.click()}
              className="flex min-h-12 w-full items-center justify-center gap-2 rounded-2xl border border-dashed border-zinc-700 text-sm font-semibold text-zinc-300 transition hover:border-lime-400/60"
            >
              {reduzindo ? <Loader2 className="h-4 w-4 animate-spin" /> : <Camera className="h-4 w-4 text-lime-400" />}
              {reduzindo ? "Preparando a foto…" : "Adicionar foto (opcional)"}
            </button>
          )}
          {foto && <p className="mt-1.5 text-xs text-zinc-400">Foto engana nas porções e no óleo: se puder, escreva também o que tem no prato.</p>}
        </div>

        {aviso && <p className="rounded-xl bg-amber-400/10 px-3 py-2 text-xs text-amber-300">{aviso}</p>}

        <button
          disabled={!pode}
          onClick={() => {
            rec.current?.stop();
            onEnviar(textoRegistro(refeicao, texto, !!foto), foto ?? undefined);
          }}
          className="flex min-h-12 w-full items-center justify-center gap-2 rounded-full bg-lime-400 font-bold text-zinc-950 transition hover:bg-lime-300 disabled:opacity-40"
        >
          <Send className="h-4 w-4" /> Registrar com o Personal
        </button>
      </div>
    </Modal>
  );
}
