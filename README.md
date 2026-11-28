# quizzi — party game de perguntas em tempo real

Jogo de perguntas estilo "Perguntados"/"Kahoot" feito com **Node.js + Express + Socket.io** no backend e **HTML, CSS e JavaScript puro** no frontend. Visual **pop, vibrante e tátil** (neo-brutalismo colorido): fundo creme com pontinhos, cards e botões 3D com borda escura e sombra dura que "afundam" ao toque, fontes arredondadas, **logo oficial em SVG** no topo, **8 avatares ilustrados em SVG** (sem emojis de usuário) e confetes no pódio. Primeira entrada com card de perfil e carrossel de avatares arrastável, salvo no navegador; menu com 7 categorias, partidas de **15 rodadas** (12 do tema votado + 3 de **Modo Caos**), pontuação enxuta, votação de temas na sala, fundo que muda conforme o tema, avatares aparecendo na linha do tempo do timer e revelação das respostas **na própria tela da pergunta**, sem modal. Funciona em celular e PC.

O canto inferior direito mostra um badge discreto com a **versão** e o **estado da conexão** (🟢 conectado / 🔴 desconectado). Tanto o servidor quanto o navegador emitem logs padronizados (`[SISTEMA]`, `[SALA]`, `[SOCKET]`) para conferir entradas, saídas, início e fim de partida.

## Jogar online

👉 **https://quiz-multiplayer-ih8x.onrender.com**

Abra no celular ou no PC, crie uma sala e mande o código de 4 letras para seus amigos.

## Como executar

```bash
cd quiz-multiplayer
npm install
npm start
```

Acesse **http://localhost:3000** (o terminal também mostra os IPs da rede local para jogar com outras pessoas na mesma Wi-Fi).

Variável opcional: `PORT=4000 npm start` para trocar a porta.

## Versão (fonte única)

O número de versão fica **apenas em `package.json`**:

```json
"version": "1.0.4"
```

O servidor lê esse valor no boot, publica `window.APP_VERSION` em `/version.js` e o cliente exibe o badge. Para atualizar: mude só esse número (ex.: `1.0.5`), envie ao GitHub e deixe o Render fazer o redeploy. Não existe outra constante para editar.

Para confirmar que o deploy atualizou:

- badge no canto inferior direito mostrando `v1.0.4`;
- `https://quiz-multiplayer-ih8x.onrender.com/health` → `{ "ok": true, "versao": "v1.0.4", "perguntas": 382, ... }`;
- console do servidor no Render: `[SISTEMA] Versão v1.0.4 carregada.`;
- console do navegador (F12): `[SISTEMA] Cliente v1.0.4 carregado.`

Logs usados: `[SISTEMA]` (boot/versão), `[SALA]` (criar/entrar/sair/votar/iniciar/finalizar/nova partida) e `[SOCKET]` (conectar/desconectar/reconectar).

## Como jogar

1. Na primeira visita, aparece o card de perfil: digite o nome e escolha um avatar no carrossel horizontal (arraste para o lado ou use as setas). Os 8 avatares são SVGs locais com fundo colorido próprio: urso de pelúcia com óculos de discoteca, alienígena verde, yeti fofo, cachorro estilizado, gato com fones de ouvido, robô futurista, garota cartoon e garoto cartoon. O botão **Criar perfil e continuar** só libera quando nome e avatar estão preenchidos.
2. Nome e avatar ficam no `localStorage`; nas próximas visitas a tela de perfil é pulada. O botão discreto **Editar perfil** no menu abre o card novamente (com **Voltar ao menu**).
3. No menu, escolha a categoria inicial da partida: 💻 Tecnologia, 🧬 Biologia, 🎮 Jogos, 🚀 Astronomia, ⚽ Esportes, 🎬 Cultura Pop & Cinema ou 🌍 Geografia & Bandeiras. A preferência também é salva no navegador.
4. Clique em **Criar sala** para gerar um código de 4 letras, ou informe um código em **Entrar na sala**.
5. No lobby, todos os jogadores aparecem em tempo real e **todos podem votar no tema** clicando em um dos cards das 7 categorias. O voto pode ser trocado até o início. Vence o mais votado; em empate, vale o voto do anfitrião. O fundo e as cores da sala acompanham o tema escolhido. Somente o anfitrião vê **Iniciar partida**.
6. **Fase 1:** 12 rodadas do tema escolhido, 15 segundos por pergunta. Cada acerto vale **10 pontos fixos**; o Faster leva **+5** (total 15) e o 2º mais rápido entre os acertos leva **+3** (total 13). Os demais acertos ficam nos 10 base. A pontuação é calculada só na revelação, quando se sabe a ordem completa.
7. **Ao responder:** o servidor emite `respostaJogador` para a sala e o avatar do jogador aparece imediatamente na linha do tempo do timer, com o tempo em que respondeu. O evento não informa se a resposta estava certa.
8. **Reta final — Modo Caos:** as 3 últimas rodadas são sempre de **Conhecimentos Gerais**, independentemente do tema votado. Uma faixa na própria tela avisa: **“Modo Caos: Conhecimentos Gerais!”** A pontuação segue a mesma regra das demais rodadas (sem dobro).
9. **Revelação:** ninguém vê se acertou na hora. Quando todos respondem ou o tempo acaba, a correção aparece na mesma tela: os avatares de quem escolheu cada alternativa são colados na borda da opção; o mais rápido recebe o selo **Faster** e o segundo, **Second**. Não existe tela/modal intermediário de resultado.
10. **Som:** tique suave até 5 segundos restantes, tique mais rápido e forte no fim. O botão 🔊/🔇 no topo da partida ativa/desativa e salva a preferência no navegador.
11. **Pódio:** ranking com 1º, 2º e 3º lugar. O anfitrião pode iniciar uma nova partida com **Jogar novamente** (os votos voltam para a categoria padrão, Tecnologia).

## Estrutura

```
quiz-multiplayer/
├── perguntas.json       # 382 perguntas em 13 categorias (7 temas de jogo)
├── server.js            # Express + Socket.io, salas, rodadas e pontuação
├── package.json
├── render.yaml          # configuração de deploy (opcional)
├── .gitignore           # ignora node_modules
└── public/              # precisa ser enviada ao GitHub junto com server.js
    ├── index.html       # logo SVG, perfil/carrossel, menu, lobby, jogo e pódio
    ├── style.css        # identidade visual pop/tátil + layout responsivo
    ├── avatars.js       # 8 avatares ilustrados em SVG
    └── client.js        # interface e eventos Socket.io
```

## Deploy no Render

No GitHub, a pasta **`public/`** precisa existir ao lado de `server.js` (com `index.html`, `style.css` e `client.js`). Se ela não for enviada, o site abre com `Cannot GET /`.

No Render:

- **Root Directory:** `quiz-multiplayer` (se você subiu a pasta pai para o GitHub)
- **Build Command:** `npm install`
- **Start Command:** `npm start`
- **Instance Type:** Free

Para diagnosticar, abra `https://quiz-multiplayer-ih8x.onrender.com/diagnostico`. O JSON mostra a `versao`, `__dirname`, o diretório de arquivos estáticos detectado e se `index.html` foi encontrado. A rota `/health` confirma a versão, as 382 perguntas e os 7 temas públicos carregados.

O `server.js` detecta automaticamente `index.html` dentro de `public/` ou na raiz, então funciona nos dois layouts de repositório.

## Banco de perguntas

382 perguntas em português, no estilo Kahoot/Perguntados (curiosidades, bastidores, fatos bizarros e cultura pop), distribuídas em 13 categorias: História (34), Ciência (24), Games (23), Filmes e Séries (33), Esportes (23), Conhecimentos Gerais (33), Geografia (38), Arte (33), Celebridades (33), Memes (33), Tecnologia (25), Biologia (25) e Astronomia (25). Foram adicionadas 195 perguntas novas (15 por categoria). Os 7 temas públicos usam estas categorias:

- 💻 Tecnologia → Tecnologia
- 🧬 Biologia → Biologia
- 🎮 Jogos → Games
- 🚀 Astronomia → Astronomia
- ⚽ Esportes → Esportes
- 🎬 Cultura Pop & Cinema → Filmes e Séries + Celebridades + Arte + Memes
- 🌍 Geografia & Bandeiras → Geografia

A reta final usa exclusivamente o pool de **Conhecimentos Gerais**. `geral` existe apenas como pool genérico interno e não aparece na votação. O sorteador evita repetir perguntas já usadas na mesma partida enquanto houver perguntas disponíveis na categoria.

Cada objeto possui `categoria`, `pergunta`, `opcoes` (4 alternativas) e `respostaCorreta` (índice de 0 a 3). Edite `perguntas.json` para adicionar ou alterar perguntas; reinicie o servidor após modificações. Para criar um novo tema, adicione a categoria em `perguntas.json`, no mapa `TEMAS` de `server.js` e na lista `TEMAS` de `public/client.js` (com cor em `public/style.css`).

## Linhas para enviar ao GitHub

Rode no terminal, **dentro da pasta `quiz-multiplayer`** (onde está o `.git`):

```bash
cd "C:\Users\Mrl10\Documents\Projeto Padrão\quiz-multiplayer"
git add package.json README.md server.js perguntas.json public/index.html public/style.css public/avatars.js public/client.js
git commit -m "v1.0.4: 15 rodadas, pontuação enxuta e reta final caos"
git push origin main:master
git push --force origin main
```

Se, em outro computador, o repositório estiver na pasta pai (a que contém `quiz-multiplayer/`), use:

```bash
cd "C:\Users\Mrl10\Documents\Projeto Padrão"
git add quiz-multiplayer/package.json quiz-multiplayer/README.md quiz-multiplayer/server.js quiz-multiplayer/perguntas.json quiz-multiplayer/public/index.html quiz-multiplayer/public/style.css quiz-multiplayer/public/avatars.js quiz-multiplayer/public/client.js
git commit -m "v1.0.4: 15 rodadas, pontuação enxuta e reta final caos"
git push origin main:master
git push --force origin main
```

> A branch local se chama `main`, mas o Render acompanha `master`. Por isso o push vai `main:master`, seguido de `--force origin main` para alinhar a branch remota. Não use `git push` sozinho.

Depois do `push`, o Render inicia o deploy automaticamente. Confira o badge `v1.0.4` no site e o `/health`.
