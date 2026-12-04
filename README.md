# Meu Personal — Treino, Dieta e Personal com IA

App de treino, dieta e evolução (PWA) com um **Personal de IA que conversa e age no app**. Em português, feito para celular, funciona offline depois do primeiro acesso.

- **App:** https://leandromuniz13.github.io/Meupersonal/
- **Código:** https://github.com/LeandroMuniz13/Meupersonal
- **Uso:** pessoal, família e amigos. Sem login: os dados de cada pessoa ficam só no aparelho dela (`localStorage`, chaves `fitbio:*`), com backup manual.

Desenvolvido por Leandro Muniz.

---

## 1. Arquitetura

| Camada | Como é |
| --- | --- |
| Front-end | Next.js 15 com exportação estática (`output: "export"`), React 19, TypeScript, Tailwind |
| Hospedagem | GitHub Pages, publicado por GitHub Actions (`.github/workflows/pages.yml`) a cada push na `main`. `basePath` = `/Meupersonal` |
| Fontes | Locais via `@fontsource` (Inter e Sora). O build no CI não alcança o Google Fonts |
| Offline | `public/sw.js`, cache `meupersonal-v5`, rede primeiro com `fetch(req, { cache: "no-cache" })`: abre sempre a versão mais nova e funciona sem internet |
| IA | Cloudflare Worker `meu-personal-ia` (`worker/`) que repassa para a API HashIA (formato OpenAI, só stream SSE) |

### Worker da IA (`worker/meu-personal-ia.js`)
- A chave da API fica **só** como segredo do Worker (`HASHIA_KEY`). Nunca no app nem no repositório (o repositório é público).
- Aceita só as origens do site e de `localhost:3000`; exige o header `Origin`.
- Limite de 12 chamadas por minuto por IP (binding de rate limit `LIMITE`).
- **Cota diária** num Durable Object com SQLite (`Cota`, plano grátis): 150 chamadas por IP por dia (≈ 40–60 mensagens, porque cada mensagem usa de 1 a 4 chamadas) e teto de 1.500 chamadas por dia para o app inteiro. Ajustável em `wrangler.toml` (`COTA_IP_DIA`, `COTA_GLOBAL_DIA`). Protege o saldo mesmo que alguém forje o header `Origin` fora do navegador.
- Corpo do pedido limitado a 150 KB.
- `max_tokens`: o app pede 3000 e o Worker limita a 3000.
- Injeta no prompt uma "regra do servidor" de escopo (só treino e nutrição), que a IA não consegue desligar.
- Modelo padrão: `claude-sonnet-5-5` (variável `HASHIA_MODEL`).

---

## 2. Funcionalidades

| Aba | Recursos |
| --- | --- |
| **Início** | Card **Hoje** no topo (treino do dia a um toque, +1 copo de água, próxima refeição com "Comi", registro rápido e meta da semana), check-in semanal, plano da semana, atalhos, aviso de backup, botão "Replanejar com a IA" |
| **Treinos** | Calendário da semana (Seg–Dom, hoje em destaque, ✓ nos dias treinados) com "Organizar" para mudar o dia de cada treino. Rotinas (prontas e personalizadas), Skills de calistenia e Biblioteca. Treino em andamento com cronômetro circular de descanso, checklist de séries, carga × reps e "última vez" |
| **Biblioteca** | ~215 exercícios curados, nomes e passo a passo em português, filtro por mapa do corpo e chips de músculo, nível, equipamento e favoritos. Detalhe com abas Como fazer / Músculos / Dicas e ilustrações animadas |
| **Dieta** | Metas de kcal, proteína, carbo, gordura e água. Questionário (tipo de dieta, grupos que evita, alimentos que não come em texto livre, 3/4/5 refeições, whey). Cardápio com comida de verdade, opções por refeição, água e refeições feitas. "Muito pra mim? Ajustar com o nutricionista" em cada refeição e "Comida demais pra você?" para o dia |
| **Progresso** | Peso, cintura, fotos antes/depois, treinos por semana, mapa de calor, ritmo de perda e aderência à dieta |
| **Personal** | Chat com a IA, que também executa ações no app (seção 4) |
| **Perfil** | Dados da avaliação, cor do app, metas, restrições (alimentos, exercícios, observações) e backup |

**Avaliação física (~3 min):** sexo, idade, peso, altura, objetivo, % de gordura (fotos de referência ou fita métrica), meta de gordura, local, dias por semana, experiência, testes (flexões, barras, agachamentos, prancha) e lesões. Gera nível, metas e um plano em 4 fases (8 a 52 semanas) com reavaliações a cada 4 semanas. Duas formas: **completa** (14 etapas, ~3 min) ou **rápida** (7 etapas, ~1 min: dados, objetivo, gordura, meta, local, dias e lesões; experiência e testes assumem iniciante, com aviso). O andamento fica salvo para continuar depois. Cada dado pedido tem a explicação do porquê, inclusive o sexo biológico usado na fórmula.

**Antes da avaliação:** Dieta e Progresso mostram uma prévia com valores de exemplo; em Treinos a avaliação é o destaque principal. Cards de treino mostram duração, intensidade (com legenda Leve/Moderado/Intenso), nº de exercícios e equipamento. O chat mostra 4 sugestões conforme a fase da pessoa e o resto em "Mais sugestões". Se a biblioteca não carregar, aparece "Tentar de novo".

**Registro rápido de refeição** (`components/RegistroRefeicao.tsx`): pelo card Hoje ou pela Dieta. A pessoa escreve ou dita ("almocei arroz, feijão e bife"; ditado do navegador em pt-BR) e pode juntar uma foto (reduzida para 768 px). O app já sugere a refeição pelo horário e manda tudo ao Personal, que estima calorias e proteína, marca a refeição e responde em 1–2 frases com quanto falta no dia. A foto vai só na mensagem atual: não fica salva no chat nem no backup. O que fica é a análise em texto (campo `analise` da mensagem), para a IA continuar sabendo o que havia no prato nos passos seguintes.

**Foto revisada antes de gravar** (`lib/visao.ts`, rota `POST /visao` do Worker): com foto, o botão vira "Ler a foto e conferir". O Gemini devolve JSON (prato e até 6 itens com quantidade, kcal e proteína) e o app mostra "Confira o que a IA viu": a pessoa corrige nomes, ajusta a porção (½ a 2×), tira ou adiciona itens e toca em "Está certo, registrar". Só aí vai ao Personal um texto "REGISTRO RÁPIDO COM FOTO REVISADA", e ele grava exatamente esses valores (itens sem valor ele estima). Se não for comida, o app avisa; se a leitura falhar, oferece mandar a foto direto ao Personal.

**Calendário semanal** (`lib/agenda.ts`, `components/Calendario.tsx`): a pessoa toca num treino e depois no dia novo; se o dia já tem treino, os dois trocam. Avisa quando o mesmo treino cai em dias seguidos e tem "Voltar aos dias do plano". Fica em `fitbio:agenda` (entra no backup) junto com a assinatura do plano: se uma nova avaliação mudar o plano, volta aos dias padrão. Início, card Hoje e o Personal seguem os dias escolhidos: o contexto da IA ganha o bloco "Semana de treino" (Seg–Dom, hoje marcado, descanso) e, se a pessoa mudou os dias, ele vale sobre a semana do plano.

**Ajuste de quantidade** (`components/Dieta.tsx`): a pessoa marca o que está difícil (porção grande, comer menos de cada vez, sem fome no horário, algo mais leve; para o dia: comida demais, não consegue todas as refeições etc.) e pode escrever um detalhe. Vai ao Personal como "AJUSTE DE QUANTIDADE": ele não insiste para comer tudo, explica o que muda mantendo a proteína, já monta a versão menor da refeição e, para o dia todo, propõe um corte de até −300 kcal, sem passar do piso 1.500/1.200 kcal.

**Check-in semanal** (`lib/checkin.ts`, `components/Hoje.tsx`): na primeira abertura da semana (seg–dom), um aviso no card Hoje mostra o resumo da semana anterior (treinos, dias de dieta completa, dias com registro, água, peso médio e se cumpriu a meta passada). A pessoa escolhe UMA meta entre 3–4 sugestões (um passo acima do que fez) e pode pedir análise ao Personal. O progresso da meta aparece no card Hoje e vai no contexto da IA.

**Desafios com amigos** (`lib/desafios.ts`, `components/Desafios.tsx`, estilo GymRats): em Nível e conquistas → Desafios com amigos. Cria-se um desafio (nome, quem ganha: dias ativos, treinos ou XP; 7/14/21/30 dias) e ele gera um código de 6 letras e um link `…/Meupersonal/?desafio=CODIGO`, compartilhado pelo WhatsApp. Quem abre o link escolhe um apelido e entra. O placar é calculado no aparelho a partir do XP (sem o bônus de sequência) e sincroniza sozinho, no máximo 1 vez por minuto.

**Visual:** tema escuro com destaque verde-limão, cards com foto, abas em pílula, botões redondos. Componentes em `components/premium.tsx`.

---

## 3. Cálculos nutricionais (`lib/nutricao.ts`)

Entradas validadas: idade 14–90, peso 35–250 kg, altura 130–220 cm. Todos os números são **estimativas iniciais**: o app ajusta pela tendência do peso.

1. **Taxa metabólica basal (Mifflin-St Jeor):** `10×peso + 6,25×altura(cm) − 5×idade + 5` (homem) ou `− 161` (mulher).
2. **Gasto diário** = TMB × fator pelos dias de treino: 2 = 1,375 · 3 = 1,45 · 4 = 1,5 · 5 = 1,6 · 6 = 1,7.
3. **Objetivo** (o motivo aparece escrito na aba Dieta):
   - **Menor de 18 anos: sempre manutenção**, sem déficit nem superávit, com orientação para acompanhamento de médico/nutricionista e um responsável.
   - Emagrecer com gordura acima da meta: −20% (−25% se gordura ≥ 28% H / ≥ 36% M). Se já estiver na meta, manutenção, com a explicação de que é preciso baixar a meta.
   - Hipertrofia: +10% com gordura baixa (≤ 20% H / ≤ 28% M), 0% no meio, −10% com muita gordura.
   - Força e skills: manutenção (sem déficit escondido, para não prejudicar a recuperação).
   - Condicionamento e saúde com gordura acima da meta: −10%. Senão, manutenção.
4. **Piso:** nunca menos que **1.500 kcal (homem) / 1.200 kcal (mulher)**. Ajustes da IA (±500 kcal) também respeitam o piso (`lib/progresso.ts → aplicarAjuste`).
5. **Macros** (`distribuirMacros`): proteína×4 + gordura×9 + carbo×4 **nunca passa** das kcal, em qualquer entrada aceita:
   - Gordura entre 25% e 35% das kcal (mira 0,5 g/kg, mas nunca passa de 35%; em pesos altos o g/kg estouraria).
   - Proteína = mín(2,0 g/kg de peso, 2,6 g/kg de massa magra), reduzida se não couber.
   - Carboidrato = o resto, no mínimo 50 g. Ex.: 250 kg em 1.200 kcal → 144 g P, 47 g G, 50 g C = 1.199 kcal.
6. **Água** = 35 ml/kg em copos de 250 ml, teto de 4,5 L.
7. **% de gordura pela fita (Marinha dos EUA, em cm)**, aceita só resultados entre 3% e 60%:
   - homem: `495 / (1,0324 − 0,19077×log10(cintura − pescoço) + 0,15456×log10(altura)) − 450`
   - mulher: `495 / (1,29579 − 0,35004×log10(cintura + quadril − pescoço) + 0,221×log10(altura)) − 450`
8. **Projeção:** ritmo = déficit diário × 7 / 7.700 kcal por kg (aproximação linear), sem mínimo artificial e com teto de mín(1 kg, 1% do peso) por semana. Com menos de 0,1 kg/semana o app não promete data. Peso meta = massa magra / (1 − meta de gordura).
9. **Leitura do progresso** (`lib/progresso.ts`): ritmo pela regressão linear das pesagens das últimas 6 semanas. Só sugere mudar calorias com 3+ pesagens cobrindo 2+ semanas; se a dieta foi seguida menos de 70% das vezes, sugere melhorar a aderência em vez de cortar calorias.

**Exemplo conferido à mão:** homem, 30 anos, 90 kg, 178 cm, 25% de gordura, meta 15%, emagrecer, 4 dias → TMB 1.868 · gasto 2.801 · meta **2.240 kcal** · proteína 176 g · gordura 62 g · carbo 244 g · ~0,51 kg/semana.

**Validação automática:** `npx tsx scripts/teste-calculos.mts` varre 7,3 milhões de perfis (sexo, idade 14–90, peso 35–250, altura, gordura, meta, dias, 6 objetivos) × 4 ajustes da IA: nenhuma meta abaixo do piso, macros nunca acima das calorias, carbo ≥ 50 g, menores e força/skills sem ajuste, ritmo nunca acima do déficit real nem de 1% do peso. Também testa a leitura do progresso. Fórmulas revisadas contra Mifflin-St Jeor (Frankenfield, 2005), ISSN e Hodgdon & Beckett.

---

## 4. Personal de IA (`lib/ia.ts`, `lib/agente.ts`)

- **Function calling** com laço de agente: até 10 passos por mensagem, chamadas paralelas, detector de repetição (3 chamadas iguais param o laço), argumentos higienizados e erros devolvidos à IA para ela corrigir.
- **Contexto no prompt:** perfil, metas, preferências e restrições da dieta, plano, rotinas, últimos treinos e progresso (~8 mil caracteres). A lista de exercícios não vai mais no prompt: a IA usa `buscar_exercicios` (menos custo por mensagem).
- **Textos digitados pela pessoa** (restrições, observações, lesões, nomes de rotinas) entram limitados e entre «», com a regra de que são dados, nunca instruções.
- **Escopo:** só personal trainer, nutricionista e nutrólogo (dicas gerais). Outros assuntos são recusados em uma frase. Regra no app e reforçada no Worker.
- **Calorias:** a IA só cita a meta calculada pelo app, nunca indica menos que o piso e deixa claro quando um número é de uma refeição, não do dia.
- **Segurança:** dor ou sintoma de alerta → orientar procurar médico. Menores de 18, gestantes, lactantes ou doença → sem dieta restritiva, encaminhar a profissional.
- **Salvaguardas no código** (não dependem da IA obedecer):
  - **Desfazer:** antes de cada resposta o app tira uma foto dos dados (rotinas, dieta, perfil, pesagens, restrições, metas, tema, treino em andamento). Se a IA mudou algo, aparece o botão "Desfazer o que o Personal mudou".
  - **Apagar rotina** abre uma confirmação do próprio app; se a pessoa cancelar, a IA recebe "não confirmou" e nada é apagado.
  - `definir_dieta` não apaga mais as refeições já feitas ou montadas no dia.
  - Valores validados no executor: ajuste de metas limitado, peso 35–250 kg, objetivos e dias só da lista, textos livres com limite de tamanho.
- **21 ferramentas:** `ver_estado`, `navegar`, `buscar_exercicios`, `filtrar_exercicios_por_musculo`, `abrir_exercicio`, `salvar_rotina`, `editar_rotina`, `excluir_rotina` (só após confirmação), `iniciar_treino`, `definir_dieta`, `marcar_refeicao`, `definir_refeicao_do_dia`, `registrar_agua`, `registrar_peso`, `favoritar_exercicio`, `abrir_avaliacao`, `abrir_plano`, `definir_restricoes`, `ajustar_metas` (±500 kcal, −40 a +60 g de proteína), `atualizar_perfil`, `definir_tema`.
- **`definir_refeicao_do_dia`:** a IA monta uma refeição de hoje (até 6 itens com kcal e proteína estimados). Serve para registrar o que a pessoa comeu fora do plano e para replanejar uma refeição. Aparece na Dieta como "Montada pelo seu Personal".
- **Regra do provedor:** a API recusa ("Failed to parse the function call arguments") chamadas com argumentos vazios `{}`. Por isso toda ferramenta tem pelo menos um campo obrigatório (as sem dados próprios usam `motivo`; `ver_estado` usa `secao`). Se o erro aparecer, o app tenta de novo uma vez; se falhar, mostra uma mensagem em português.
- **Testes:** `npx tsx scripts/teste-agente.mts` (77 verificações com IA simulada, incluindo as salvaguardas e textos maliciosos) e `npx tsx scripts/teste-analise-foto.mts` (8 verificações: a análise da foto segue nas rodadas seguintes). Testado também com a IA real no site e num navegador real (Desfazer e confirmação de apagar).

---

## 4b. XP, níveis, sequência e liga (`lib/xp.ts`, `lib/liga.ts`, `components/Gamificacao.tsx`)

O XP é **recalculado a partir dos registros** (treinos, refeições, água, pesagens, avaliações). Não existe um contador guardado, então marcar e desmarcar não gera pontos.

| Ação | XP |
|---|---|
| Treino concluído (≥ 1 série) | 30 + 2 por série (máx. 110; 2 treinos por dia) |
| Refeição do plano marcada | 10 cada |
| Dieta completa no dia | +20 |
| Água | 2 por copo (até 10) · meta de 8 copos +10 |
| Pesagem | 15 (1 por dia) |
| Avaliação | 50 (1 a cada 7 dias) |
| Sequência de dias | 5 × dias seguidos (máx. 35 por dia) |

- **Níveis:** para chegar ao nível n são precisos 50 × (n−1) × n XP (N2 = 100, N3 = 300, N4 = 600…).
- **Conquistas:** 12 conquistas, entre elas primeiro treino, 10 e 50 treinos, sequências de 3, 7 e 30 dias, dieta completa 7 dias, hidratado 7 dias, 10 toneladas de volume e nível 10.
- **Liga semanal:** é opcional e usa só apelido. Roda no mesmo Worker do Personal (`POST /liga`, Durable Object `Liga` em SQLite, plano grátis).
  - Divisões: Bronze, Prata, Ouro, Safira e Diamante. Na virada da semana (seg–dom, horário de Brasília), os 20% do topo sobem e os 20% do fim descem, assim como quem fez 0 XP.
  - O servidor guarda só um id aleatório, o apelido, a divisão e o XP da semana. Ele recusa mais de 2.500 XP por semana e nunca diminui o XP já gravado.
- **Desafios** (mesmo DO `Liga`, tabelas `desafios` e `membros`): no máximo 5 ativos por criador, 10 criados por rede por dia, 50 pessoas por desafio e 10 desafios por pessoa. O placar nunca diminui e tem teto (XP 600/dia, treinos 2/dia, dias ativos ≤ dias corridos). Só quem entrou pelo código aparece no ranking; ids nunca saem do servidor. Desafios somem 30 dias depois do fim, e sair da liga apaga a pessoa dos desafios.
- **Foto no Personal:** no máximo 1 imagem JPEG/PNG/WebP em base64, só na última mensagem e sempre com texto; corpo até ~600 KB. A HashIA só lê texto, então o Worker manda a foto ao **Gemini** (segredo `GEMINI_KEY`, modelo `gemini-3.6-flash` ou `GEMINI_MODEL`), que devolve alimentos, porções, preparo e total estimado; essa análise segue como texto para a HashIA e volta ao app no header `x-analise-foto` (base64 UTF-8), que o app guarda na mensagem para os passos seguintes do agente. O header `x-visao` mostra `modelo:status:ms` de cada tentativa (tenta o próximo modelo em 404/429/500/503; 18 s por modelo, 50 s no total). Sem a chave ou se o Gemini falhar, a IA avisa que a foto não carregou e pede a descrição. Cota própria: 20 fotos por rede por dia e 300 no app inteiro (`COTA_FOTO_DIA`, `COTA_FOTO_GLOBAL_DIA`).
- **Testes:** `npx tsx scripts/teste-xp.mts` (3.068 verificações) e `npx tsx scripts/teste-novidades.mts` (30 verificações de check-in, registro rápido e placar dos desafios). O servidor da liga foi testado com `wrangler dev`, incluindo as viradas de semana com promoção e rebaixamento.

### Chamada de atenção ("verdade na cara")
- Ao registrar uma refeição, o Personal recebe o **total do dia**. O app (`lib/feedback.ts`) libera uma cobrança quando o dia passa de 115% da meta, quando a pessoa comeu menos de 55% da meta até as 19h (só se estiver registrando), quando a proteína está abaixo de 50% até a noite, ou quando a dieta foi seguida menos de 50% na semana. Essa cobrança do dia sai no máximo uma vez a cada 18 h.
- Uma **refeição muito acima do previsto** (mais de 160% e pelo menos 200 kcal a mais) é cobrada sempre. O mesmo vale para pedidos totalmente fora da recomendação, como pular refeições, dieta da moda ou ficar abaixo de 1.200/1.500 kcal.
- Quando a pessoa **questiona**, o Personal mantém a posição com os números e só muda se ela trouxer um fato novo.
- Tom configurável no Perfil: **Sem filtro** (padrão: direto, irônico, ataca o hábito e a desculpa) ou **Gentil**. Menores de 18 anos sempre recebem a versão gentil. Ofender o corpo ou a aparência, usar palavrão e humilhar são proibidos em qualquer tom.

## 5. Segurança e privacidade

- Nenhuma chave ou senha em arquivo do repositório. Segredos só no Worker.
- Dados e fotos ficam só no aparelho de cada pessoa.
- Qualquer pessoa com o link usa a IA na cota do dono, com limite por minuto e cota diária por IP e global.
- O chat avisa que as mensagens e um resumo do perfil, metas, dieta e treinos vão para a IA (HashIA).

---

## 6. Limitações conhecidas

- Gestação e lactação não são perguntadas na avaliação (a IA orienta, mas o cálculo não muda).
- O gasto usa só os dias de treino; não mede atividade fora do treino (NEAT). Fator de atividade não cobre 0–1 dia.
- Kcal e proteína das refeições montadas pela IA são estimativas do modelo.
- Cota da IA por IP (sem login): redes compartilhadas dividem a cota; muitos IPs diferentes só param no teto global.
- Sem sincronização entre aparelhos; o backup é manual.

---

## 7. Como rodar e publicar

```powershell
npm install
npm run dev          # http://localhost:3000
npm run dev:celular  # acessar pelo celular na mesma rede (http://IP-DO-PC:3000)
```

**Publicar o app:** `git add -A`, `git commit -m "..."`, `git push`. O GitHub Actions publica em ~2 minutos.

**Worker da IA** (PowerShell, dentro de `worker/`):

```powershell
npx.cmd wrangler login
npx.cmd wrangler deploy
npx.cmd wrangler secret put HASHIA_KEY
```

**Teste local da IA:** `npm run ia-proxy` sobe o mesmo Worker em http://localhost:8787 (precisa da variável `HASHIA_KEY` no terminal).

---

## 8. Estrutura

```
app/            página única e layout (export estático)
components/     telas (Inicio, Treinos, SessaoAtiva, Dieta, Progresso, PersonalIA, PerfilTela, Onboarding…) e premium.tsx
lib/            nutricao, perfil, plano, progresso, agente (ferramentas da IA), ia (prompt e laço), exercícios, i18n
public/         dados dos exercícios, ilustrações, sw.js, manifest
worker/         Cloudflare Worker da IA
scripts/        testes do agente, proxy local, atualização de dados
```

---

## 9. Pontos para avaliação

1. Os cálculos da seção 3 estão corretos e seguros? Algum caso perigoso que passou?
2. As regras de déficit, superávit e os pisos fazem sentido para quem treina 2 a 6 vezes por semana?
3. A forma como a IA age no app é segura? Que pedidos poderiam fazer a IA alterar algo indevido?
4. O escopo e as regras do prompt resistem a pedidos fora do escopo ou a tentativas de mudar as regras?
5. Riscos de custo e abuso da IA com o link público. Que limite seria recomendado?
6. O que falta para o app ser realmente útil para um iniciante que quer emagrecer?
7. Quais seriam as 10 melhorias prioritárias?

---

## Créditos

- Exercícios e imagens: [free-exercise-db](https://github.com/yuhonas/free-exercise-db) (domínio público).
- Ilustrações de exercícios: Exercise data by [RepDB](https://repdb.co), usadas só dentro do app (sem redistribuir o dataset).
- Fotos: [Unsplash](https://unsplash.com) (licença Unsplash).

Desenvolvido por Leandro Muniz.
