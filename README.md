# Meu Personal — Musculação e Calistenia

App de treino (PWA) com **876 exercícios** do dataset aberto [yuhonas/free-exercise-db](https://github.com/yuhonas/free-exercise-db) (domínio público), com imagens de execução, mapa muscular e registro de treinos. Tudo em português e funcionando offline depois do primeiro acesso.

## O que tem

| Aba | Recursos |
| --- | --- |
| **Exercícios** | Busca em português (“supino”, “barra fixa”, “glúteo”…), filtro tocando no músculo do corpo, modalidade (Musculação / Calistenia / Mobilidade / Cardio), nível, equipamento e favoritos |
| **Detalhe** | Animação início→fim, câmera lenta, mapa muscular (principais × auxiliares), passo a passo com tradução para PT, dicas de ouro, erros comuns, exercícios mais fáceis/difíceis, vídeo do YouTube salvo por exercício |
| **Treinos** | 6 modelos prontos (Calistenia iniciante/intermediário, Push/Pull/Legs, Core), criar e editar rotinas, treino livre, registro de carga × reps por série, “última vez” de cada exercício, descanso automático com bip/vibração |
| **Skills** | Escadas de progressão: Muscle-up, Flexão com um braço, Paralelas, Parada de mão, Pistol squat, L-sit, Front lever |
| **Progresso** | Treinos, semanas seguidas, séries, horas, mapa de calor dos músculos (7 dias), músculos esquecidos, treinos por semana, recordes pessoais e histórico |

Os dados ficam no `localStorage` do navegador (cada aparelho tem o seu).

## Como rodar

```powershell
npm install
npm run dev
```

Abra http://localhost:3000

### Acessar pelo celular (mesma rede Wi-Fi)

```powershell
npm run dev:celular
```

Descubra o IP do PC com `ipconfig` (ex.: 192.168.0.10) e abra `http://192.168.0.10:3000` no celular. Se não abrir, libere a porta 3000 no Firewall do Windows.

### Publicar de graça (acesso de qualquer lugar + instalar como app)

O projeto gera um site estático (`npm run build` → pasta `out/`).

- **Vercel**: importe o repositório em vercel.com → Deploy. Pronto.
- **Netlify**: arraste a pasta `out/` em app.netlify.com/drop.
- **GitHub Pages** (jeito automático, já configurado): suba esta pasta como um repositório no GitHub (branch `main`), vá em **Settings → Pages → Source: GitHub Actions**. A cada `git push` o workflow `.github/workflows/pages.yml` compila e publica em `https://SEU-USUARIO.github.io/NOME-DO-REPO/`. O `basePath` é definido sozinho a partir do nome do repositório.

Depois de publicado, no celular use “Adicionar à tela inicial” para instalar como app.

## Personal com IA (HashIA) — orquestra o app inteiro

A aba **Personal** é um chat com uma IA que age como personal trainer e **opera o app por function calling**: navega entre abas, filtra exercícios por músculo, cria/edita/apaga rotinas, inicia treino, responde o questionário da dieta, marca refeições, registra água e peso, favorita exercícios e abre avaliação/plano.

O navegador não consegue chamar a API da HashIA direto (CORS fechado) e a chave `hsk_` nunca fica no app. Mesmo padrão do Nômade Bilíngue: um **Cloudflare Worker** guarda a chave como segredo.

1. `cd worker` e `npx wrangler login`
2. `npx wrangler deploy` (cria `https://meu-personal-ia.<sua-conta>.workers.dev`)
3. `npx wrangler secret put HASHIA_KEY` (cole a chave `hsk_`)
4. `npx wrangler secret put APP_CODE` (um código que você inventa)
5. No app: aba Personal → engrenagem → digite o código de acesso. Se o endereço do Worker for outro, ajuste `WORKER_PADRAO` em `lib/ia.ts` (ou preencha "Endereço do servidor").

Para testar no PC sem Cloudflare: `$env:HASHIA_KEY="hsk_..."; $env:APP_CODE="meu-codigo"; npm run ia-proxy` (sobe o mesmo Worker em http://localhost:8787).

O Worker só aceita origens do GitHub Pages do dono e localhost (lista `ORIGENS` em `worker/meu-personal-ia.js`), só o endpoint de chat e limita o tamanho.

## Atualizar a base de exercícios

```powershell
npm run update-data
```

## Estrutura

```
app/            página e layout (Next.js App Router, export estático)
components/     Explorar, ExerciseDetail, Player, BodyMap, Treinos, SessaoAtiva, Skills, Progresso, RestTimer
lib/            dados (exercises, i18n, planos, skills), biomecânica, timer, tradução, localStorage
public/data/    exercises.json (cópia local do dataset)
public/sw.js    service worker (offline)
```

## Publicar como artifact (claude.ai)

`node scripts/build-artifact.mjs` baixa fotos e imagens para `public/media/`, compila com caminhos relativos e gera `out/` pronta para publicar (a pasta `_next` vira `nx`, porque o artifact reserva nomes com `_`). Depois do build, reinicie o `npm run dev`.

## Créditos

- Ilustrações de exercícios: Exercise data by [RepDB](https://repdb.co) — usadas apenas dentro do app (sem redistribuir o dataset).

- Exercícios e imagens: [free-exercise-db](https://github.com/yuhonas/free-exercise-db).
- Fotos editoriais: [Unsplash](https://unsplash.com) (licença Unsplash).

## Integração, perfil e replanejamento

- **Perfil**: dados da avaliação, cor do app (verde ou vermelho), metas do dia, restrições (alimentos que não come, exercícios que não faz, observações) e backup (exportar/importar/apagar).
- **Restrições**: o cardápio e a Biblioteca respeitam o que você marcou; o Personal também (diga no chat "não como camarão" e ele registra).
- **Replanejamento**: o app calcula o ritmo do peso, treinos por semana e aderência à dieta. O botão "Replanejar com a IA" (Início e Progresso) faz o Personal ajustar calorias/proteína, rotinas e dieta (ferramentas `ajustar_metas`, `salvar_rotina`, `definir_dieta`). O ajuste aparece no Perfil e pode ser desfeito.
