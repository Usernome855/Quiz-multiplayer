# quizzi — party game de perguntas em tempo real

Jogo de perguntas estilo "Perguntados"/"Kahoot" feito com **Node.js + Express + Socket.io** no backend e **HTML, CSS e JavaScript puro** no frontend. Visual **pop, vibrante e tátil** (neo-brutalismo colorido): fundo creme com pontinhos, cards e botões 3D com borda escura e sombra dura que "afundam" ao toque, fontes arredondadas, **8 avatares ilustrados em SVG** (sem emojis de usuário) e confetes no pódio. Menu de temas votado pela sala, fundo que muda conforme o tema, avatares aparecendo na linha do tempo do timer e revelação das respostas **na própria tela da pergunta**, sem modal. Funciona em celular e PC.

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
"version": "1.0.2"
```

O servidor lê esse valor no boot, publica `window.APP_VERSION` em `/version.js` e o cliente exibe o badge. Para atualizar: mude só esse número (ex.: `1.0.3`), envie ao GitHub e deixe o Render fazer o redeploy. Não existe outra constante para editar.

Para confirmar que o deploy atualizou:

- badge no canto inferior direito mostrando `v1.0.2`;
- `https://quiz-multiplayer-ih8x.onrender.com/health` → `{ "ok": true, "versao": "v1.0.2", "perguntas": 152, ... }`;
- console do servidor no Render: `[SISTEMA] Versão v1.0.2 carregada.`;
- console do navegador (F12): `[SISTEMA] Cliente v1.0.2 carregado.`

Logs usados: `[SISTEMA]` (boot/versão), `[SALA]` (criar/entrar/sair/votar/iniciar/finalizar/nova partida) e `[SOCKET]` (conectar/desconectar/reconectar).

## Como jogar

1. Digite um apelido e escolha um dos 8 avatares ilustrados: urso de pelúcia com óculos de disco, alien, yeti, cachorro, gato, robô, garota ou garoto. São SVGs locais, sem depender de emojis ou imagens externas.
2. Clique em **Criar sala** para gerar um código de 4 letras, ou informe um código em **Entrar na sala**.
3. No lobby, todos os jogadores aparecem em tempo real e **todos podem votar no tema** clicando em um dos cards: 🎬 Filmes, 🎨 Arte, ⭐ Celebridades, 🏛️ História, 🌍 Geografia, 😂 Memes ou 🎯 Geral. O voto pode ser trocado até o início. Vence o mais votado; em empate, vale o voto do anfitrião. O fundo e as cores da sala acompanham o tema escolhido. Somente o anfitrião vê **Iniciar partida**.
4. **Fase 1:** 5 perguntas do tema escolhido (`Geral` mistura todas as categorias), 15 segundos por pergunta. Acerto = 100 pontos + 10 pontos por segundo restante.
5. **Ao responder:** o servidor emite `respostaJogador` para a sala e o avatar do jogador aparece imediatamente na linha do tempo do timer, com o tempo em que respondeu. O evento não informa se a resposta estava certa.
6. **Final:** 3 perguntas gerais valendo o dobro (200 pontos + 20 por segundo restante), sem repetir as perguntas da fase 1. O aviso da fase final é um faixa dentro da própria tela, sem modal.
7. **Revelação:** ninguém vê se acertou na hora. Quando todos respondem ou o tempo acaba, a correção aparece na mesma tela: os avatares de quem escolheu cada alternativa são colados na borda da opção, com borda amarela vibrante; o mais rápido recebe o selo **Faster** abaixo do avatar. Não existe mais tela/modal intermediário de resultado.
8. **Som:** tique suave até 5 segundos restantes, tique mais rápido e forte no fim. O botão 🔊/🔇 no topo da partida ativa/desativa e salva a preferência no navegador.
9. **Pódio:** ranking com 1º, 2º e 3º lugar. O anfitrião pode iniciar uma nova partida com **Jogar novamente** (os votos voltam para `Geral`).

## Estrutura

```
quiz-multiplayer/
├── perguntas.json       # 152 perguntas em 10 categorias (7 temas de jogo)
├── server.js            # Express + Socket.io, salas, rodadas e pontuação
├── package.json
├── render.yaml          # configuração de deploy (opcional)
├── .gitignore           # ignora node_modules
└── public/              # precisa ser enviada ao GitHub junto com server.js
    ├── index.html       # telas: início, lobby, jogo e pódio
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

Para diagnosticar, abra `https://quiz-multiplayer-ih8x.onrender.com/diagnostico`. O JSON mostra a `versao`, `__dirname`, o diretório de arquivos estáticos detectado e se `index.html` foi encontrado. A rota `/health` confirma a versão, as 152 perguntas e os 7 temas carregados.

O `server.js` detecta automaticamente `index.html` dentro de `public/` ou na raiz, então funciona nos dois layouts de repositório.

## Banco de perguntas

152 perguntas em português, no estilo Kahoot/Perguntados (curiosidades, bastidores, fatos bizarros e cultura pop), distribuídas em: História (19), Ciência (9), Games (8), Filmes e Séries (18), Esportes (8), Conhecimentos Gerais (18), Geografia (18), Arte (18), Celebridades (18) e Memes (18). Foram 70 perguntas novas: exatamente 10 para cada um dos 7 temas. Os temas do lobby usam essas categorias:

- 🎬 Filmes → Filmes e Séries
- 🎨 Arte → Arte
- ⭐ Celebridades → Celebridades
- 🏛️ História → História
- 🌍 Geografia → Geografia
- 😂 Memes → Memes
- 🎯 Geral → todas as categorias misturadas

Cada objeto possui `categoria`, `pergunta`, `opcoes` (4 alternativas) e `respostaCorreta` (índice de 0 a 3). Edite `perguntas.json` para adicionar ou alterar perguntas; reinicie o servidor após modificações. Para criar um novo tema, adicione a categoria em `perguntas.json`, no mapa `TEMAS` de `server.js` e na lista `TEMAS` de `public/client.js` (com cor em `public/style.css`).

## Linhas para enviar ao GitHub

Rode no terminal, **dentro da pasta `quiz-multiplayer`** (onde está o `.git`):

```bash
cd "C:\Users\Mrl10\Documents\Projeto Padrão\quiz-multiplayer"
git add package.json README.md public/index.html public/style.css public/avatars.js public/client.js
git commit -m "v1.0.2: avatares SVG e respostas reveladas na mesma tela"
git push origin main:master
git push --force origin main
```

Se, em outro computador, o repositório estiver na pasta pai (a que contém `quiz-multiplayer/`), use:

```bash
cd "C:\Users\Mrl10\Documents\Projeto Padrão"
git add quiz-multiplayer/package.json quiz-multiplayer/README.md quiz-multiplayer/public/index.html quiz-multiplayer/public/style.css quiz-multiplayer/public/avatars.js quiz-multiplayer/public/client.js
git commit -m "v1.0.2: avatares SVG e respostas reveladas na mesma tela"
git push origin main:master
git push --force origin main
```

> A branch local se chama `main`, mas o Render acompanha `master`. Por isso o push vai `main:master`, seguido de `--force origin main` para alinhar a branch remota. Não use `git push` sozinho.

Depois do `push`, o Render inicia o deploy automaticamente. Confira o badge `v1.0.2` no site e o `/health`.
