"use client";

import { comprimirFoto } from "@/lib/fotos";
import { calcularMetas, projetar } from "@/lib/nutricao";
import { calcularNivel, descricaoNivel, gorduraPorMedidas, perguntas, PONTOS_MAX, recomendar } from "@/lib/perfil";
import { gerarPlano } from "@/lib/plano";
import type { Exercicio, Medidas, Perfil, Respostas } from "@/lib/types";
import { cn } from "@/lib/utils";
import { ArrowLeft, Camera, Check, Flame, Lightbulb, Sparkles, TrendingDown } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { PlanoView } from "./PlanoView";
import { Button, Modal } from "./ui";

interface Props {
  open: boolean;
  perfilAtual: Perfil | null;
  mapa: Map<string, Exercicio>;
  onClose: () => void;
  onConcluir: (p: Perfil, aplicarSkills: boolean, foto: string | null) => void;
}

const corNivel = {
  Iniciante: "from-lime-400 to-emerald-500",
  Intermediário: "from-lime-300 to-amber-400",
  Avançado: "from-amber-400 to-orange-500"
};

const n = perguntas.length;
const PASSO_DADOS = 0;
const PASSO_MEDIDAS = 1;
const PRIMEIRA_PERGUNTA = 2;
const PASSO_FOTO = n + PRIMEIRA_PERGUNTA;
const PASSO_RESULTADO = PASSO_FOTO + 1;

/** Avaliação rápida: só o essencial para calorias, plano e segurança; o resto assume "iniciante" */
const RAPIDAS = new Set(["objetivo", "gordura", "metaGordura", "local", "dias", "lesoes"]);
const PADRAO_RAPIDA: Partial<Respostas> = { experiencia: 0, flexoes: 1, barras: 0, agachamentos: 1, prancha: 1 };
const RASCUNHO = "fitbio:avaliacao-rascunho";
interface Rascunho { passo: number; resp: Partial<Respostas>; rapida: boolean }
const lerRascunho = (): Rascunho | null => {
  try {
    const r = JSON.parse(localStorage.getItem(RASCUNHO) ?? "null") as Rascunho | null;
    return r && r.passo > 0 ? r : null;
  } catch {
    return null;
  }
};
const apagarRascunho = () => {
  try {
    localStorage.removeItem(RASCUNHO);
  } catch {
    // sem armazenamento: nada a apagar
  }
};

const camposMedidas: { id: keyof Medidas; label: string; dica: string; so?: "F" }[] = [
  { id: "cintura", label: "Cintura", dica: "Na altura do umbigo, barriga relaxada" },
  { id: "pescoco", label: "Pescoço", dica: "Logo abaixo do pomo de adão" },
  { id: "quadril", label: "Quadril", dica: "Na parte mais larga do bumbum", so: "F" },
  { id: "peito", label: "Peito", dica: "Na linha dos mamilos" },
  { id: "braco", label: "Braço", dica: "Bíceps contraído, parte mais larga" },
  { id: "coxa", label: "Coxa", dica: "Parte mais larga, em pé" }
];

export function Onboarding({ open, perfilAtual, mapa, onClose, onConcluir }: Props) {
  const [passo, setPasso] = useState(-1);
  const [resp, setResp] = useState<Partial<Respostas>>({ lesoes: [] });
  const [foto, setFoto] = useState<string | null>(null);
  const [erroFoto, setErroFoto] = useState("");
  const [aplicarSkills, setAplicarSkills] = useState(true);
  const [rapida, setRapida] = useState(false);
  const [rascunho, setRascunho] = useState<Rascunho | null>(null);
  const inputFoto = useRef<HTMLInputElement>(null);

  // etapas que esta avaliação percorre (a rápida pula medidas, testes e foto)
  const sequencia = useMemo(() => {
    const todas = Array.from({ length: PASSO_RESULTADO }, (_, i) => i);
    if (!rapida) return todas;
    return todas.filter((i) => i === PASSO_DADOS || (i >= PRIMEIRA_PERGUNTA && i < PASSO_FOTO && RAPIDAS.has(perguntas[i - PRIMEIRA_PERGUNTA].id)));
  }, [rapida]);
  const proximo = (p: number) => sequencia.find((i) => i > p) ?? PASSO_RESULTADO;
  const anterior = (p: number) => [...sequencia].reverse().find((i) => i < p) ?? -1;

  // salva o andamento para continuar depois (dados ficam só no aparelho)
  useEffect(() => {
    if (!open || passo < 0) return;
    try {
      if (passo < PASSO_RESULTADO) localStorage.setItem(RASCUNHO, JSON.stringify({ passo, resp, rapida }));
    } catch {
      // sem armazenamento: segue sem rascunho
    }
  }, [open, passo, resp, rapida]);

  useEffect(() => {
    if (!open) return;
    setPasso(-1);
    setFoto(null);
    setErroFoto("");
    setAplicarSkills(true);
    setRapida(false);
    setRascunho(lerRascunho());
    // reaproveita os dados do corpo da avaliação anterior
    setResp(
      perfilAtual
        ? { sexo: perfilAtual.sexo, idade: perfilAtual.idade, peso: perfilAtual.peso, altura: perfilAtual.altura, lesoes: [] }
        : { lesoes: [] }
    );
  }, [open, perfilAtual]);

  const pergunta = passo >= PRIMEIRA_PERGUNTA && passo < PASSO_FOTO ? perguntas[passo - PRIMEIRA_PERGUNTA] : null;
  const gorduraMedida = gorduraPorMedidas(resp);
  const opcoes = pergunta ? (pergunta.opcoesPor ? pergunta.opcoesPor(resp) : pergunta.opcoes) : [];

  const perfil = useMemo<Perfil | null>(() => {
    if (passo < PASSO_RESULTADO) return null;
    const r = resp as Respostas;
    return { ...r, ...calcularNivel(r), data: new Date().toISOString() };
  }, [passo, resp]);
  const rec = useMemo(() => (perfil ? recomendar(perfil) : null), [perfil]);
  const metas = useMemo(() => (perfil ? calcularMetas(perfil) : null), [perfil]);
  const proj = useMemo(() => (perfil && metas ? projetar(perfil, metas) : null), [perfil, metas]);
  const plano = useMemo(() => (perfil && metas && proj && rec ? gerarPlano(perfil, metas, proj, rec, mapa) : null), [perfil, metas, proj, rec, mapa]);

  function setMedida(id: keyof Medidas, valor: string) {
    const v = Number(valor.replace(",", "."));
    const medidas = { ...resp.medidas, [id]: v > 0 && v < 300 ? v : undefined };
    setResp({ ...resp, medidas });
  }

  const dadosOk =
    (resp.sexo === "M" || resp.sexo === "F") &&
    (resp.idade ?? 0) >= 14 && (resp.idade ?? 0) <= 90 &&
    (resp.peso ?? 0) >= 35 && (resp.peso ?? 0) <= 250 &&
    (resp.altura ?? 0) >= 130 && (resp.altura ?? 0) <= 220;

  function escolher(valor: string | number) {
    if (!pergunta) return;
    if (pergunta.multi) {
      const atual = (resp.lesoes ?? []).filter((l) => l !== "nenhuma");
      const v = String(valor);
      const novo = v === "nenhuma" ? ["nenhuma"] : atual.includes(v) ? atual.filter((l) => l !== v) : [...atual, v];
      setResp({ ...resp, lesoes: novo });
      return;
    }
    const novo: Partial<Respostas> = { ...resp, [pergunta.id]: valor };
    // se mudou a gordura atual, a meta antiga pode não valer mais
    if (pergunta.id === "gordura") delete novo.metaGordura;
    setResp(novo);
    window.setTimeout(() => setPasso((p) => proximo(p)), 180);
  }

  async function escolherFoto(arquivo?: File) {
    if (!arquivo) return;
    setErroFoto("");
    try {
      setFoto(await comprimirFoto(arquivo));
    } catch {
      setErroFoto("Não consegui abrir essa imagem. Tente outra foto (JPG ou PNG).");
    }
  }

  const selecionado = (valor: string | number) =>
    pergunta?.multi ? (resp.lesoes ?? []).includes(String(valor)) : pergunta ? resp[pergunta.id] === valor : false;

  const inp =
    "h-12 w-full rounded-2xl border border-zinc-800 bg-zinc-950 px-4 text-lg font-bold tabular-nums text-white outline-none focus:ring-4 focus:ring-lime-400/30";

  return (
    <Modal open={open} onClose={onClose} title={passo < PASSO_RESULTADO ? "Avaliação inicial" : "Seu resultado"}>
      <div className="p-5">
        {passo >= 0 && passo < PASSO_RESULTADO && (
          <div className="mb-5">
            <div className="mb-2 flex items-center justify-between text-xs text-zinc-400">
              <button onClick={() => setPasso((p) => anterior(p))} className="flex items-center gap-1 hover:text-zinc-300">
                <ArrowLeft className="h-3.5 w-3.5" /> Voltar
              </button>
              <span className="tabular-nums">
                {rapida ? "Rápida · " : ""}{sequencia.indexOf(passo) + 1} de {sequencia.length}
              </span>
            </div>
            <div className="h-1.5 overflow-hidden rounded-full bg-zinc-800">
              <div className="h-full rounded-full bg-lime-400 transition-all" style={{ width: `${((sequencia.indexOf(passo) + 1) / sequencia.length) * 100}%` }} />
            </div>
          </div>
        )}

        {passo === -1 && (
          <div className="py-4 text-center">
            <div className="mx-auto mb-4 grid h-16 w-16 place-items-center rounded-3xl bg-lime-400/15 text-lime-300">
              <Sparkles className="h-8 w-8" />
            </div>
            <h2 className="text-2xl font-black text-white">Vamos montar o seu plano</h2>
            <p className="mx-auto mt-2 max-w-sm text-sm text-zinc-400">
              Perguntas rápidas sobre seu corpo, objetivo, rotina e alguns testes de força. Com isso o Meu Personal calcula seu nível,
              suas calorias, seu treino da semana e quanto tempo você leva para chegar no resultado.
            </p>
            <p className="mt-3 text-xs text-zinc-400">
              Completa: {PASSO_RESULTADO} etapas curtas, quase todas de um toque (uns 3 minutos; fita métrica ajuda, mas é opcional). Rápida: 7 etapas, cerca de 1 minuto,
              e dá para completar depois. O andamento fica salvo se você sair no meio.
            </p>
            <div className="mt-6 flex flex-col gap-2">
              {rascunho && (
                <Button
                  size="lg"
                  onClick={() => {
                    setResp(rascunho.resp);
                    setRapida(rascunho.rapida);
                    setPasso(Math.min(rascunho.passo, PASSO_FOTO));
                  }}
                >
                  Continuar de onde parei
                </Button>
              )}
              <Button size="lg" variant={rascunho ? "secondary" : undefined} onClick={() => { setRapida(false); setPasso(PASSO_DADOS); }}>
                {rascunho ? "Começar de novo (completa)" : "Começar avaliação completa"}
              </Button>
              <Button
                size="lg"
                variant="secondary"
                onClick={() => {
                  setRapida(true);
                  setAplicarSkills(false);
                  setResp((r) => ({ ...PADRAO_RAPIDA, ...r }));
                  setPasso(PASSO_DADOS);
                }}
              >
                Avaliação rápida (1 min)
              </Button>
              <Button variant="ghost" onClick={onClose}>{perfilAtual ? "Cancelar" : "Pular por enquanto"}</Button>
            </div>
          </div>
        )}

        {passo === PASSO_DADOS && (
          <div className="animate-fade-in space-y-4">
            <div>
              <h2 className="text-xl font-black text-white">Seus dados</h2>
              <p className="mt-1 text-sm text-zinc-400">Usados para calcular suas calorias e a projeção. Ficam só no seu aparelho.</p>
            </div>
            <p className="-mb-1 text-xs text-zinc-400">
              Sexo biológico: as fórmulas de gasto de energia usam valores diferentes para corpos masculinos e femininos. Se nenhuma opção
              representa você, escolha a mais próxima do seu corpo; dá para ajustar as metas depois com o Personal.
            </p>
            <div className="grid grid-cols-2 gap-2">
              {(["M", "F"] as const).map((s) => (
                <button
                  key={s}
                  onClick={() => setResp({ ...resp, sexo: s })}
                  className={cn(
                    "rounded-2xl border p-4 font-bold transition",
                    resp.sexo === s ? "border-lime-400 bg-lime-400/15 text-white" : "border-zinc-800 bg-zinc-900/60 text-zinc-300"
                  )}
                >
                  {s === "M" ? "Homem" : "Mulher"}
                </button>
              ))}
            </div>
            <div className="grid grid-cols-3 gap-2 text-xs font-semibold text-zinc-400">
              <label htmlFor="ob-idade">Idade<input id="ob-idade" type="number" inputMode="numeric" value={resp.idade ?? ""} onChange={(e) => setResp({ ...resp, idade: Number(e.target.value) || undefined })} className={`${inp} mt-1`} placeholder="30" /></label>
              <label htmlFor="ob-peso">Peso (kg)<input id="ob-peso" type="number" inputMode="decimal" step={0.1} value={resp.peso ?? ""} onChange={(e) => setResp({ ...resp, peso: Number(e.target.value) || undefined })} className={`${inp} mt-1`} placeholder="80" /></label>
              <label htmlFor="ob-altura">Altura (cm)<input id="ob-altura" type="number" inputMode="numeric" value={resp.altura ?? ""} onChange={(e) => setResp({ ...resp, altura: Number(e.target.value) || undefined })} className={`${inp} mt-1`} placeholder="175" /></label>
            </div>
            <p className="text-xs text-zinc-400">
              Idade, peso e altura entram na fórmula das calorias (Mifflin-St Jeor). Menores de 18 anos recebem só manutenção, sem dieta para perder ou ganhar peso.
            </p>
            <Button size="lg" className="w-full" disabled={!dadosOk} onClick={() => setPasso(proximo(PASSO_DADOS))}>Continuar</Button>
          </div>
        )}

        {passo === PASSO_MEDIDAS && (
          <div className="animate-fade-in space-y-4">
            <div>
              <h2 className="text-xl font-black text-white">Medidas com fita métrica</h2>
              <p className="mt-1 text-sm text-zinc-400">
                Opcional, mas deixa a avaliação bem mais precisa. Com cintura e pescoço{resp.sexo === "F" ? " e quadril" : ""} o app calcula seu % de
                gordura. As outras medidas servem para comparar nas reavaliações.
              </p>
            </div>
            <div className="grid grid-cols-2 gap-2">
              {camposMedidas
                .filter((c) => !c.so || c.so === resp.sexo)
                .map((c) => (
                  <label key={c.id} htmlFor={`ob-${c.id}`} className="text-xs font-semibold text-zinc-400">
                    {c.label} (cm)
                    <input
                      id={`ob-${c.id}`}
                      type="number"
                      inputMode="decimal"
                      step={0.5}
                      value={resp.medidas?.[c.id] ?? ""}
                      onChange={(e) => setMedida(c.id, e.target.value)}
                      className={`${inp} mt-1`}
                    />
                    <span className="mt-0.5 block text-[11px] font-normal text-zinc-400">{c.dica}</span>
                  </label>
                ))}
            </div>
            {gorduraMedida !== null && (
              <p className="rounded-2xl border border-lime-400/40 bg-lime-400/10 p-3 text-sm text-lime-100">
                Pelas suas medidas: <b>~{gorduraMedida}% de gordura</b>. Esse valor aparece como primeira opção na próxima pergunta sobre o corpo.
              </p>
            )}
            <Button size="lg" className="w-full" onClick={() => setPasso(PRIMEIRA_PERGUNTA)}>
              {Object.values(resp.medidas ?? {}).some(Boolean) ? "Continuar" : "Pular medidas"}
            </Button>
          </div>
        )}

        {pergunta && (
          <div key={pergunta.id} className="animate-fade-in">
            <h2 className="text-xl font-black text-white">{pergunta.titulo}</h2>
            {pergunta.ajuda && <p className="mt-1 text-sm text-zinc-400">{pergunta.ajuda}</p>}
            <div className="mt-4 space-y-2">
              {opcoes.map((o) => {
                const sel = selecionado(o.valor);
                return (
                  <button
                    key={String(o.valor) + o.label}
                    onClick={() => escolher(o.valor)}
                    className={cn(
                      "flex w-full items-center gap-3 rounded-2xl border p-4 text-left transition",
                      sel ? "border-lime-400 bg-lime-400/15" : "border-zinc-800 bg-zinc-900/60 hover:border-zinc-600"
                    )}
                  >
                    <span className="min-w-0 flex-1">
                      <span className="block font-semibold text-zinc-100">{o.label}</span>
                      {o.desc && <span className="block text-xs text-zinc-400">{o.desc}</span>}
                    </span>
                    <span className={cn("grid h-6 w-6 shrink-0 place-items-center border", pergunta.multi ? "rounded-md" : "rounded-full", sel ? "border-lime-400 bg-lime-400 text-zinc-950" : "border-zinc-700")}>
                      {sel && <Check className="h-4 w-4" />}
                    </span>
                  </button>
                );
              })}
            </div>
            {pergunta.multi && (
              <Button size="lg" className="mt-4 w-full" disabled={!resp.lesoes?.length} onClick={() => setPasso(proximo(passo))}>
                Continuar
              </Button>
            )}
          </div>
        )}

        {passo === PASSO_FOTO && (
          <div className="animate-fade-in space-y-4">
            <div>
              <h2 className="text-xl font-black text-white">Foto do “antes”</h2>
              <p className="mt-1 text-sm text-zinc-400">
                Tire uma foto de frente, corpo inteiro, com roupa de treino e boa luz. Repita a cada 2–4 semanas na mesma pose para
                comparar lado a lado na aba Progresso.
              </p>
            </div>
            <input ref={inputFoto} type="file" accept="image/*" className="hidden" onChange={(e) => escolherFoto(e.target.files?.[0])} />
            {foto ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={foto} alt="Sua foto de antes" className="mx-auto max-h-80 rounded-3xl border border-zinc-800 object-contain" />
            ) : (
              <button onClick={() => inputFoto.current?.click()} className="flex w-full flex-col items-center gap-2 rounded-3xl border-2 border-dashed border-zinc-700 p-8 text-zinc-400 hover:border-lime-400 hover:text-lime-300">
                <Camera className="h-10 w-10" />
                <span className="font-bold">Tirar ou enviar foto</span>
                <span className="text-xs text-zinc-400">A foto fica só no seu aparelho</span>
              </button>
            )}
            {erroFoto && <p className="text-sm text-red-300">{erroFoto}</p>}
            <div className="flex gap-2">
              {foto && <Button variant="secondary" onClick={() => inputFoto.current?.click()}>Trocar</Button>}
              <Button size="lg" className="flex-1" onClick={() => setPasso(PASSO_RESULTADO)}>
                {foto ? "Ver meu resultado" : "Pular e ver resultado"}
              </Button>
            </div>
          </div>
        )}

        {perfil && rec && metas && proj && (
          <div className="animate-fade-in space-y-5">
            {rapida && (
              <p className="rounded-2xl border border-amber-400/40 bg-amber-400/10 p-3 text-sm text-amber-100">
                Avaliação rápida: experiência e testes de força foram considerados de iniciante. Quando quiser um plano mais fino, faça a
                avaliação completa em Treinos → Refazer avaliação.
              </p>
            )}
            <div className={cn("rounded-3xl bg-gradient-to-br p-5 text-zinc-950", corNivel[perfil.nivel])}>
              <p className="text-xs font-bold uppercase tracking-widest text-zinc-900/70">Seu nível</p>
              <p className="text-3xl font-black">{perfil.nivel}</p>
              <div className="mt-3 h-2 overflow-hidden rounded-full bg-black/20">
                <div className="h-full rounded-full bg-zinc-950" style={{ width: `${(perfil.pontos / PONTOS_MAX) * 100}%` }} />
              </div>
              <p className="mt-1 text-xs text-zinc-900/70">{perfil.pontos.toLocaleString("pt-BR")} de {PONTOS_MAX.toLocaleString("pt-BR")} pontos</p>
              <p className="mt-3 text-sm font-medium">{descricaoNivel[perfil.nivel]}</p>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div className="rounded-2xl border border-zinc-800 bg-zinc-900/60 p-3">
                <Flame className="mb-1 h-4 w-4 text-lime-300" />
                <p className="text-xl font-black tabular-nums text-white">{metas.kcal.toLocaleString("pt-BR")} kcal</p>
                <p className="text-xs text-zinc-400">por dia · {metas.proteina} g de proteína</p>
              </div>
              <div className="rounded-2xl border border-zinc-800 bg-zinc-900/60 p-3">
                <TrendingDown className="mb-1 h-4 w-4 text-lime-300" />
                {proj.semanas ? (
                  <>
                    <p className="text-xl font-black tabular-nums text-white">~{proj.semanas} semanas</p>
                    <p className="text-xs text-zinc-400">até {proj.pesoMeta.toLocaleString("pt-BR")} kg e ~{perfil.metaGordura}% de gordura</p>
                  </>
                ) : (
                  <>
                    <p className="text-xl font-black text-white">Recomposição</p>
                    <p className="text-xs text-zinc-400">foco em ganhar músculo e condicionamento</p>
                  </>
                )}
              </div>
            </div>
            {proj.semanas > 0 && (
              <p className="rounded-2xl bg-zinc-900/60 p-3 text-xs text-zinc-400">
                Ritmo estimado de {proj.ritmo.toLocaleString("pt-BR")} kg por semana ({proj.perder.toLocaleString("pt-BR")} kg de gordura no total). É uma estimativa: o
                resultado real depende de seguir a dieta e os treinos, e o app ajusta conforme você registra seu peso.
              </p>
            )}

            {plano && <PlanoView plano={plano} mostrarAndamento={false} />}

            {rec.dicas.length > 0 && (
              <section>
                <h3 className="mb-2 flex items-center gap-2 font-bold text-zinc-100">
                  <Lightbulb className="h-4 w-4 text-amber-400" /> Recomendações
                </h3>
                <ul className="space-y-1.5 text-sm text-zinc-300">
                  {rec.dicas.map((d) => (
                    <li key={d} className="flex gap-2">
                      <Check className="mt-1 h-3.5 w-3.5 shrink-0 text-lime-400" />
                      {d}
                    </li>
                  ))}
                </ul>
              </section>
            )}

            {!rapida && <label htmlFor="aplicar-skills" className="flex cursor-pointer items-start gap-3 rounded-2xl border border-zinc-800 bg-zinc-900/60 p-3">
              <input id="aplicar-skills" type="checkbox" checked={aplicarSkills} onChange={(e) => setAplicarSkills(e.target.checked)} className="mt-1 h-4 w-4 accent-lime-400" />
              <span className="text-sm text-zinc-300">Marcar nas Skills de calistenia os passos que você já domina, com base nos seus testes.</span>
            </label>}

            <div className="flex gap-2">
              <Button variant="ghost" onClick={() => setPasso(anterior(PASSO_RESULTADO))}>
                <ArrowLeft className="h-4 w-4" /> Voltar
              </Button>
              <Button size="lg" className="flex-1" onClick={() => { apagarRascunho(); onConcluir(perfil, aplicarSkills, foto); }}>
                Salvar avaliação e começar
              </Button>
            </div>
          </div>
        )}
      </div>
    </Modal>
  );
}
