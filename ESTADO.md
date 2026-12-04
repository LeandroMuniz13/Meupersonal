# Meu Personal — estado do projeto (para continuar em outro chat)

Atualizado em 2026-12-04. Documentação completa: `README.md`. Histórico detalhado: nota "Meu Personal" no Obsidian (Segundo Cérebro).

## Stack e publicação
- Next.js 15 (export estático, `basePath` `/Meupersonal` via `NEXT_PUBLIC_BASE_PATH` no CI), React 19, TypeScript, Tailwind. Dados no `localStorage` (`fitbio:*`), backup manual no Perfil.
- GitHub: https://github.com/LeandroMuniz13/Meupersonal (público, branch main). Site: https://leandromuniz13.github.io/Meupersonal/ (Pages via Actions, ~2 min após o push).
- Último commit: 74b6b43 (04/12) — publicado e testado no ar (site + Worker).

## Servidor (Cloudflare Worker `worker/meu-personal-ia.js`)
- https://meu-personal-ia.leandromuniz.workers.dev — `POST /v1/chat/completions` (IA), `POST /visao` (itens do prato em JSON, para a pessoa conferir) e `POST /liga` (liga e desafios).
- Segredos (só no Worker, nunca em arquivo/chat): `HASHIA_KEY` (HashIA, modelo `claude-sonnet-5-5`) e `GEMINI_KEY` (visão das fotos).
- Sem código de acesso: aceita só o site (Origin), 12 req/min por IP, cota diária por rede /64 (150) e global (1.500); fotos 20/rede/dia e 300 no app (Durable Object `Cota`).
- Foto revisada: `/visao` pede ao Gemini JSON com schema (até 6 itens: nome, qtd, kcal, proteína), o app mostra "Confira o que a IA viu" (editar, porção ½–2×, tirar, adicionar) e só então manda texto "REGISTRO RÁPIDO COM FOTO REVISADA" ao Personal, que grava sem reestimar. ~5 s no ar. Se falhar, dá para mandar a foto direto (caminho antigo).
- Fotos no chat: o Gemini analisa (gemini-3.6-flash → 3.5-flash → flash-latest → lite) e o texto vai à HashIA; a análise volta no header `x-analise-foto` e fica na mensagem. ~6 s no ar.
- Liga única **Cafofo Xp** (desde 04/12): todos no mesmo ranking pelo XP da semana, sem divisões; Durable Object `Liga` com nome `cafofo-xp` (trocar o nome zera a liga). Desafios com amigos no mesmo DO.
- Reset geral de 04/12 (`lib/reset.ts`, script no `<head>`): na 1ª abertura move `fitbio:*` (menos `fitbio:ia`) para `fitbioantigo:*`; Perfil → Meus dados tem "Recuperar dados antigos" / "Apagar dados antigos". Para outro reset: mudar `RESET_ID`.
- Comandos (PowerShell, dentro de `worker\`): `npx.cmd wrangler deploy` · `npx.cmd wrangler secret put NOME` · log: `npx.cmd wrangler tail --format pretty`.

## Funcionalidades principais
- Avaliação completa (14 etapas) ou rápida (7), retomável, com explicação dos dados; plano em fases; metas com piso 1.500/1.200 kcal; menores sempre em manutenção.
- Início com card **Hoje** (check-in semanal, treino do dia, água, próxima refeição, "Comi outra coisa?" por texto/voz/foto, meta da semana) e card de Nível.
- Treinos com **calendário semanal** (`lib/agenda.ts`, `components/Calendario.tsx`): faixa Seg–Dom com hoje, descanso e ✓ dos dias treinados; "Organizar" move/troca treinos de dia (`fitbio:agenda`, no backup; ignorado se o plano mudar). Início, card Hoje e o Personal (bloco "Semana de treino" no contexto, com hoje marcado) usam os dias escolhidos.
- Treinos, biblioteca de ~215 exercícios, treino em andamento com cronômetro; Dieta com questionário e cardápio; Progresso; Perfil ("Jeito do Personal": Sem filtro, padrão, ou Gentil).
- **Personal de IA** (`lib/ia.ts`, `lib/agente.ts`): 21 ferramentas, laço de até 10 passos, Desfazer, confirmação para apagar, escopo só treino/nutrição. Refeição planejada pela IA: no máximo 55 g de proteína e até 1,5× o previsto (recusa o "tapa-buraco" do dia; o que a pessoa já comeu registra como foi). Mensagens dos botões: REGISTRO RÁPIDO, AJUSTE DE QUANTIDADE ("Muito pra mim?" na Dieta) e check-in.
- Gamificação: XP pelos registros, níveis, sequência, 12 conquistas, liga semanal opcional, desafios com amigos por código/link no WhatsApp.

## Testes
- `npx tsx scripts/teste-agente.mts` (81) · `teste-analise-foto.mts` (8) · `teste-novidades.mts` (30) · `teste-auditoria.mts` (13) · `teste-xp.mts` (3.068) · `teste-calculos.mts`.
- Playwright: `novas.py` (44, inclui foto revisada), `cal.py` (27, calendário), `visao2.py` (16, rota /visao).
- Worker local com `wrangler dev` e mocks da HashIA/Gemini; telas com Playwright em 360–390 px.

## Pendências
- Pedir ao amigo o print dos "200 kcal".
- Avaliar: gestação/lactação e atividade do dia a dia na avaliação; Perfil e Progresso no estilo premium; fator de atividade para 0–1 dia; "Trocar" exercício/alimento direto no card; perfis da família.

Desenvolvido por Leandro Muniz.
