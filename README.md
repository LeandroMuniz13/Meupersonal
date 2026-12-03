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

## Personal com IA (HashIA)

A aba **Personal** é um chat com uma IA que age como personal trainer e conhece seu perfil, plano, dieta e treinos. Ela usa a API do HashIA (formato OpenAI, só em stream): `https://api.ia.hashtagtreinamentos.com/v1`.

1. Gere sua chave em **ia.hashtagtreinamentos.com → Configurações → Chaves de API** (começa com `hsk_`).
2. A API não libera CORS para navegadores, então o app fala com um **proxy mínimo** que só repassa o pedido:
   - **No PC:** `npm run ia-proxy` (fica em `http://localhost:8787`, que já é o endereço padrão do app).
   - **No GitHub Pages / celular:** publique `worker/hashia-proxy.js` num Cloudflare Worker gratuito (dash.cloudflare.com → Workers → Create → cole o arquivo → Deploy). Opcional: defina a variável `ORIGEM_PERMITIDA` = `https://SEU-USUARIO.github.io` para só o seu site poder usar.
3. Na aba Personal, toque na engrenagem e cole a **chave** e o **endereço do proxy**. Tudo fica no `localStorage` do aparelho: a chave nunca vai para o repositório.

Cada pergunta desconta do saldo do HashIA. O modelo padrão é o `hashia-eficiente`; troque por Claude Sonnet/Opus nas configurações se quiser respostas mais fortes.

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
