# quizzi — party game de perguntas em tempo real

Jogo de perguntas estilo "Perguntados"/"Kahoot" feito com **Node.js + Express + Socket.io** no backend e **HTML, CSS e JavaScript puro** no frontend. Visual vibrante sobre fundo escuro, temas com emojis, botões coloridos animados, barra de tempo que muda de cor e confetes no pódio. Funciona em celular e PC.

## Como executar

```bash
cd quiz-multiplayer
npm install
npm start
```

Acesse **http://localhost:3000** (o terminal também mostra os IPs da rede local para jogar com outras pessoas na mesma Wi-Fi).

Variável opcional: `PORT=4000 npm start` para trocar a porta.

## Como jogar

1. Digite um apelido e escolha um avatar genérico (🦊 🐼 🐸 🦁 🐯 🐻 🐵 🐙 🐨 🦄 🐲 🤖).
2. Clique em **Criar sala** para gerar um código de 4 letras, ou informe um código em **Entrar na sala**.
3. No lobby, todos os jogadores aparecem em tempo real. Somente o anfitrião vê **Iniciar partida**.
4. **Fase 1:** 5 rodadas, um tema sorteado por rodada, 15 segundos por pergunta. Acierto = 100 pontos + 10 pontos por segundo restante.
5. **Final:** 3 perguntas exclusivas de Conhecimentos Gerais valendo o dobro (200 pontos + 20 por segundo restante).
6. **Pódio:** ranking com 1º, 2º e 3º lugar. O anfitrião pode iniciar uma nova partida com **Jogar novamente**.

## Estrutura

```
quiz-multiplayer/
├── perguntas.json       # 50 perguntas verificadas em 6 categorias
├── server.js            # Express + Socket.io, salas, rodadas e pontuação
├── package.json
├── render.yaml          # configuração de deploy (opcional)
├── .gitignore           # ignora node_modules
└── public/              # precisa ser enviada ao GitHub junto com server.js
    ├── index.html       # telas: início, lobby, jogo e pódio
    ├── style.css        # layout responsivo
    └── client.js        # interface e eventos Socket.io
```

## Deploy no Render

No GitHub, a pasta **`public/`** precisa existir ao lado de `server.js` (com `index.html`, `style.css` e `client.js`). Se ela não for enviada, o site abre com `Cannot GET /`.

No Render:

- **Root Directory:** `quiz-multiplayer` (se você subiu a pasta pai para o GitHub)
- **Build Command:** `npm install`
- **Start Command:** `npm start`
- **Instance Type:** Free

Para diagnosticar, abra `https://SEU-LINK.onrender.com/diagnostico`. O JSON mostra `__dirname`, o diretório de arquivos estáticos detectado e se `index.html` foi encontrado. A rota `/health` confirma que as 50 perguntas carregaram.

O `server.js` detecta automaticamente `index.html` dentro de `public/` ou na raiz, então funciona nos dois layouts de repositório.

## Banco de perguntas

50 perguntas factuais em português, distribuídas em: História (9), Ciência (9), Games (8), Filmes e Séries (8), Esportes (8) e Conhecimentos Gerais (8). Cada objeto possui `categoria`, `pergunta`, `opcoes` (4 alternativas) e `respostaCorreta` (índice de 0 a 3). Edite `perguntas.json` para adicionar ou alterar perguntas; reinicie o servidor após modificações.
