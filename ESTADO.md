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

## Visual das referências (feito em 2026-12-03)
- Treino em andamento: cronômetro circular (descanso ou tempo de treino), botão "Concluir série", exercício atual e checklist (`components/SessaoAtiva.tsx`).
- Biblioteca de treinos com filtros Força/Calistenia/Mobilidade/Cardio (`Treinos.tsx`); detalhe do exercício em abas Como fazer / Músculos / Dicas.
- Avaliação não abre mais sozinha cobrindo a Home; lembrete de backup a cada 14 dias.

## Ideias para continuar
- Teste de conversa real da IA no site (usuário digita o APP_CODE em Personal → engrenagem).
- Testar IA real após deploy do Worker; revisar `ORIGENS` do Worker (já inclui leandromuniz13.github.io).
- Auto-mode/permissões: criar repositório via API foi bloqueado; usuário criou manualmente.

## 2026-12-03 (tarde) — conexão automática, escopo, orquestração, visual
- IA conecta sem código (Worker: só Origin do site, 20 req/min por IP, modelo fixo claude-sonnet-5-5). Para voltar a exigir código: `wrangler secret put APP_CODE`.
- Escopo fixo (Worker + prompt): só personal trainer, nutricionista e nutrólogo (apenas dicas). Fora disso recusa em 1 frase.
- Orquestração reforçada (lib/agente.ts `criarExecutor`, lib/ia.ts parser/higienizar/detector de laço, ferramenta `editar_rotina`). Teste: `npx tsx scripts/teste-agente.mts` (39 verificações).
- Dieta: campo de texto livre em "o que não come" → restricoes.alimentos ("queijo" não bloqueia leite/iogurte; "lactose" bloqueia laticínios).
- Visual: escala tipográfica, safe-area do iPhone, nav inferior legível, FAB do cronômetro sem cobrir conteúdo, crédito no rodapé do Perfil.


## Peso esperado e IA editando a avaliação (2026-12-05)
- `Perfil.pesoMeta` (opcional): peso esperado. `pesoEsperado()`/`projetar()` em lib/nutricao.ts usam ele como alvo; ganho = superávit com ritmo 0,1–0,25 kg/sem; `Projecao.ganhar` e `gorduraMeta`.
- `calcularMetas`: hipertrofia com peso esperado acima do atual → +10% (+5% se gordura muito alta); esperado ≤ atual sem querer perder → sem déficit.
- lib/plano.ts: meta "Chegar a X kg (peso esperado)" quando é ganho.
- `atualizar_perfil` aceita `peso_esperado` (0 remove) e devolve kcal/meta novas; em app/page.tsx `ajustarAvaliacao` regera a avaliação atual (mesmo id e data).
- Prompt: regra "AVALIAÇÃO E PLANO SÃO EDITÁVEIS" (nunca dizer que não consegue nem mandar refazer).
- Perfil: card "Peso esperado" (Salvar/Remover).
- Testes: teste-agente seção 10 (90/90); Playwright /tmp/aud-fix/pw/peso.py (11/11).

## Aba Desafios (2026-12-05)
- lib/desafios-prontos.ts: catálogo de 8 desafios (ids estáveis, dias com progressão e dias leves; `rotinaDoDia` → Rotina com id `desafio:<id>:<dia>`). Teste: scripts/teste-desafios.mts.
- lib/desafios-progresso.ts: inscrições em `fitbio:desafios-prontos` ({id, inicio, desde?, status}); progresso derivado do histórico (treinos finalizados com séries feitas), atraso, adiantado (no máx. 1 dia à frente), sequência, limite de 3 ativos; `desafiosEmTexto` para o prompt. Teste: scripts/teste-desafios-progresso.mts.
- Visual (2026-12-05): capas = fotos reais do Unsplash (chaves `desafio_*` em `lib/fotosApp.ts`, tingidas com `mix-blend-color` na cor do desafio; crédito "Fotos: Unsplash" no fim da aba), `ACENTO`/`capaDe`, componentes `Capa` (degradê de reserva), `Miniatura` e `Anel`. Perfil virou avatar no cabeçalho (`aria-label` começa com "Perfil"); a barra de baixo tem 6 abas.
- components/DesafiosProntos.tsx: aba (catálogo com filtros, detalhe com os dias, meus desafios, medalhas) e `CardDesafioInicio`.
- Personal: ferramentas `entrar_desafio` e `fazer_dia_desafio` (também na lista do Worker; teste-agente seção 11 confere), regra DESAFIOS e bloco "## Desafios prontos" no contexto.
- Barra de baixo com 7 abas (texto 9px abaixo de 360px).
- Playwright: /tmp/aud-fix/pw/desafios_prontos.py.
