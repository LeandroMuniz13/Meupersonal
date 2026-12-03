# Meu Personal — estado do projeto (para continuar em outro chat)

Atualizado em 2026-12-03. App Next.js 15 (export estático), React 19, TS, Tailwind. Dados em localStorage (`fitbio:*`).

## Repositório e publicação
- GitHub: https://github.com/LeandroMuniz13/Meupersonal (público, branch main).
- Site (GitHub Pages via Actions, `.github/workflows/pages.yml`): https://leandromuniz13.github.io/Meupersonal/
- Pages ATIVO (Source: GitHub Actions) e no ar desde 2026-12-03. Fontes via @fontsource (build não depende do Google Fonts).

## IA (Personal)
- Worker Cloudflare em `worker/meu-personal-ia.js` (chave `hsk_` só como segredo `HASHIA_KEY`; código de acesso `APP_CODE`; app envia header `x-app-code`).
- Deploy (PowerShell, usar `npx.cmd`): na pasta `worker/`: `npx.cmd wrangler login`, `deploy`, `secret put HASHIA_KEY`, `secret put APP_CODE`.
- Endereço padrão no app: `WORKER_PADRAO` em `lib/ia.ts` (`https://meu-personal-ia.leandromuniz.workers.dev`); ajustar se o deploy gerar outro.
- Local: `$env:HASHIA_KEY="hsk_..."; $env:APP_CODE="x"; npm run ia-proxy` (localhost:8787).
- A IA orquestra o app por function calling (`lib/agente.ts`): navegar, filtrar músculo, buscar/abrir exercício, rotinas, iniciar treino, dieta, refeições, água, peso, favoritar, avaliação/plano, restrições, ajustar metas, atualizar perfil, tema. Laço em `lib/ia.ts` (`rodarAgente`).
- Worker publicado em 2026-12-03 (https://meu-personal-ia.leandromuniz.workers.dev), segredos HASHIA_KEY e APP_CODE definidos. Endpoint: POST /v1/chat/completions; CORS e código validados (401 com código errado). Falta: teste de conversa real no app com o código.

## Funcionalidades recentes
- Aba Perfil (`components/PerfilTela.tsx`): cor verde/vermelha (variáveis CSS, `data-tema`), metas, ajuste do Personal, restrições (alimentos/exercícios/observações), backup.
- Replanejamento: `lib/progresso.ts` (ritmo do peso, treinos/semana, aderência da dieta, leitura); botão "Replanejar com a IA" no Início e no Progresso.
- Questionário da dieta, mapa do corpo como filtro, 215 exercícios, ilustrações RepDB.

## Ideias para continuar
- Ajustar visual restante às referências (telas de treino em andamento/timer circular, cards de treino com fotos).
- Testar IA real após deploy do Worker; revisar `ORIGENS` do Worker (já inclui leandromuniz13.github.io).
- Auto-mode/permissões: criar repositório via API foi bloqueado; usuário criou manualmente.
