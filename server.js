const path = require('path');
const fs = require('fs');
const os = require('os');
const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const perguntas = require('./perguntas.json');

const app = express();
const server = http.createServer(app);
const io = new Server(server);

const PORT = Number(process.env.PORT) || 3000;
const TEMPO_PERGUNTA = 15;
const TEMPO_REVELACAO = 3200;
const MAX_JOGADORES = 12;
const CATEGORIAS_FASE_1 = ['História', 'Ciência', 'Games', 'Filmes e Séries', 'Esportes'];

// Alguns deploys enviam index.html na raiz do repo, outros dentro de public/.
// Detecta o layout para que a rota "/" funcione nos dois casos.
const CANDIDATOS_PUBLIC = [
  path.join(__dirname, 'public'),
  path.join(process.cwd(), 'public'),
  __dirname,
  process.cwd()
];
const PUBLIC_DIR =
  CANDIDATOS_PUBLIC.find((diretorio) => fs.existsSync(path.join(diretorio, 'index.html'))) ||
  path.join(__dirname, 'public');
const INDEX_FILE = path.join(PUBLIC_DIR, 'index.html');

app.use(express.static(PUBLIC_DIR, { index: false }));
app.get('/', (_req, res) => {
  if (fs.existsSync(INDEX_FILE)) {
    res.sendFile(INDEX_FILE);
    return;
  }
  res.status(500).type('html').send(`
    <h1>index.html não encontrado</h1>
    <p>O Express procurou em: <code>${PUBLIC_DIR}</code></p>
    <p>No GitHub, a pasta <code>public</code> com <code>index.html</code>, <code>style.css</code>
    e <code>client.js</code> precisa estar ao lado de <code>server.js</code>, na raiz do serviço.</p>
    <p>Acesse <a href="/diagnostico">/diagnostico</a> para ver os caminhos.</p>
  `);
});
app.get('/health', (_req, res) => res.json({ ok: true, perguntas: perguntas.length }));
app.get('/diagnostico', (_req, res) =>
  res.json({
    __dirname,
    cwd: process.cwd(),
    publicDir: PUBLIC_DIR,
    indexExiste: fs.existsSync(INDEX_FILE),
    arquivos: fs.existsSync(PUBLIC_DIR) ? fs.readdirSync(PUBLIC_DIR) : [],
    porta: PORT,
    node: process.version
  })
);

/** @type {Map<string, object>} */
const salas = new Map();

function gerarCodigo() {
  const letras = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
  let codigo;
  do {
    codigo = Array.from({ length: 4 }, () => letras[Math.floor(Math.random() * letras.length)]).join('');
  } while (salas.has(codigo));
  return codigo;
}

function sortear(lista) {
  return lista[Math.floor(Math.random() * lista.length)];
}

function embaralhar(lista) {
  const copia = [...lista];
  for (let i = copia.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copia[i], copia[j]] = [copia[j], copia[i]];
  }
  return copia;
}

function limparTimers(sala) {
  sala.timers.forEach(clearTimeout);
  sala.timers = [];
}

function agendar(sala, fn, ms) {
  const timer = setTimeout(() => {
    sala.timers = sala.timers.filter((t) => t !== timer);
    fn();
  }, ms);
  sala.timers.push(timer);
  return timer;
}

function ranking(sala) {
  return [...sala.jogadores.values()].sort(
    (a, b) => b.pontos - a.pontos || a.nome.localeCompare(b.nome, 'pt-BR')
  );
}

function enviarEstado(sala) {
  const lista = sala.fase === 'lobby' ? [...sala.jogadores.values()] : ranking(sala);
  io.to(sala.codigo).emit('estadoSala', {
    codigo: sala.codigo,
    fase: sala.fase,
    hostId: sala.hostId,
    jogadores: lista.map((j) => ({
      id: j.id,
      nome: j.nome,
      avatar: j.avatar,
      pontos: j.pontos,
      respondido: j.respondido,
      ordemResposta: j.ordemResposta || 0,
      ultimaGanha: j.ultimaGanha
    }))
  });
}

function criarSala(codigo, socket, dados) {
  const sala = {
    codigo,
    hostId: socket.id,
    fase: 'lobby',
    jogadores: new Map(),
    fila: [],
    indice: 0,
    perguntaAtual: null,
    respostas: new Map(),
    revelando: false,
    timers: [],
    inicioDaPergunta: 0,
    fimDaPergunta: 0
  };
  sala.jogadores.set(socket.id, {
    id: socket.id,
    nome: dados.nome,
    avatar: dados.avatar,
    pontos: 0,
    respondido: false,
    ordemResposta: 0,
    ultimaGanha: 0
  });
  salas.set(codigo, sala);
  socket.join(codigo);
  socket.data.codigoSala = codigo;
  return sala;
}

function normalizarDados(dados) {
  const raw = dados && typeof dados === 'object' ? dados : {};
  const nome = String(raw.nome ?? '').trim().slice(0, 16) || 'Jogador';
  const avatar = String(raw.avatar ?? '🙂').slice(0, 8) || '🙂';
  return { nome, avatar };
}

function mountedFase1() {
  return embaralhar(CATEGORIAS_FASE_1).map((categoria) =>
    sortear(perguntas.filter((p) => p.categoria === categoria))
  );
}

function enviarPergunta(sala) {
  limparTimers(sala);
  sala.revelando = false;
  sala.respostas = new Map();
  sala.jogadores.forEach((j) => {
    j.respondido = false;
    j.ordemResposta = 0;
    j.ultimaGanha = 0;
  });

  const pergunta = sala.fila[sala.indice];
  sala.perguntaAtual = pergunta;
  sala.inicioDaPergunta = Date.now();

  io.to(sala.codigo).emit('pergunta', {
    numero: sala.indice + 1,
    total: sala.fila.length,
    categoria: pergunta.categoria,
    texto: pergunta.pergunta,
    opcoes: pergunta.opcoes,
    duracao: TEMPO_PERGUNTA,
    fase: sala.fase,
    multiplicador: sala.fase === 'final' ? 2 : 1
  });

  sala.fimDaPergunta = sala.inicioDaPergunta + TEMPO_PERGUNTA * 1000;
  agendar(sala, () => revelarResposta(sala), TEMPO_PERGUNTA * 1000);
  enviarEstado(sala);
}

function revelarResposta(sala) {
  if (sala.revelando || !sala.perguntaAtual) return;
  sala.revelando = true;
  limparTimers(sala);

  const respostaCorreta = sala.perguntaAtual.respostaCorreta;
  const respostas = Object.fromEntries(sala.respostas);

  const acertos = [...sala.respostas.entries()]
    .filter(([, resposta]) => resposta.correto)
    .sort((a, b) => a[1].tempoMs - b[1].tempoMs);
  const primeiro = acertos[0];
  const maisRapido = primeiro
    ? {
        id: primeiro[0],
        nome: primeiro[1].nome,
        avatar: primeiro[1].avatar,
        indice: primeiro[1].indice,
        tempoMs: primeiro[1].tempoMs,
        tempoSegundos: Number((primeiro[1].tempoMs / 1000).toFixed(1))
      }
    : null;
  const motivo = respostas && Object.keys(respostas).length >= sala.jogadores.size ? 'todos' : 'tempo';

  io.to(sala.codigo).emit('revelar', {
    respostaCorreta,
    textoCorreta: sala.perguntaAtual.opcoes[respostaCorreta],
    respostas,
    maisRapido,
    motivo,
    totalJogadores: sala.jogadores.size,
    ranking: ranking(sala).map((j) => ({
      id: j.id,
      nome: j.nome,
      avatar: j.avatar,
      pontos: j.pontos,
      ultimaGanha: j.ultimaGanha
    }))
  });
  enviarEstado(sala);

  agendar(sala, () => {
    sala.indice += 1;
    if (sala.indice < sala.fila.length) {
      enviarPergunta(sala);
    } else if (sala.fase === 'quiz') {
      iniciarFinal(sala);
    } else {
      finalizar(sala);
    }
  }, TEMPO_REVELACAO);
}

function agendarRevelacaoSeTodosResponderam(sala) {
  if (!['quiz', 'final'].includes(sala.fase)) return;
  if (sala.revelando || !sala.perguntaAtual || sala.jogadores.size === 0) return;
  if (sala.respostas.size >= sala.jogadores.size) {
    limparTimers(sala);
    agendar(sala, () => revelarResposta(sala), 700);
  }
}

function iniciarFinal(sala) {
  sala.fase = 'final';
  sala.fila = embaralhar(
    perguntas.filter((p) => p.categoria === 'Conhecimentos Gerais')
  ).slice(0, 3);
  sala.indice = 0;
  sala.perguntaAtual = null;
  sala.respostas = new Map();
  sala.revelando = false;
  sala.jogadores.forEach((j) => {
    j.respondido = false;
    j.ordemResposta = 0;
    j.ultimaGanha = 0;
  });
  limparTimers(sala);

  io.to(sala.codigo).emit('faseFinal', { total: sala.fila.length });
  enviarEstado(sala);
  agendar(sala, () => enviarPergunta(sala), 2600);
}

function finalizar(sala) {
  sala.fase = 'podium';
  sala.perguntaAtual = null;
  sala.revelando = false;
  limparTimers(sala);
  io.to(sala.codigo).emit('podium', {
    ranking: ranking(sala).map((j) => ({
      id: j.id,
      nome: j.nome,
      avatar: j.avatar,
      pontos: j.pontos
    })),
    hostId: sala.hostId
  });
  enviarEstado(sala);
}

function removerJogador(socket, sala) {
  sala.jogadores.delete(socket.id);
  sala.respostas.delete(socket.id);
  socket.leave(sala.codigo);
  socket.data.codigoSala = null;

  if (sala.hostId === socket.id) {
    const proximo = sala.jogadores.values().next().value;
    if (proximo) {
      sala.hostId = proximo.id;
      io.to(sala.codigo).emit('aviso', `${proximo.nome} agora é o anfitrião.`);
    }
  }

  if (sala.jogadores.size === 0) {
    limparTimers(sala);
    salas.delete(sala.codigo);
    console.log(`Sala ${sala.codigo} encerrada (vazia).`);
    return;
  }

  agendarRevelacaoSeTodosResponderam(sala);
  enviarEstado(sala);
}

function sairDaSalaAtual(socket) {
  const codigo = socket.data.codigoSala;
  if (!codigo) return;
  const sala = salas.get(codigo);
  if (sala) removerJogador(socket, sala);
  socket.data.codigoSala = null;
}

io.on('connection', (socket) => {
  console.log(`Conectado: ${socket.id}`);

  socket.on('criarSala', (dados, ack) => {
    sairDaSalaAtual(socket);
    const jogador = normalizarDados(dados);
    const codigo = gerarCodigo();
    const sala = criarSala(codigo, socket, jogador);
    console.log(`Sala criada: ${codigo} por ${jogador.nome}`);
    ack?.({ ok: true, codigo });
    enviarEstado(sala);
  });

  socket.on('entrarSala', (dados, ack) => {
    const codigo = String(dados?.codigo ?? '').trim().toUpperCase();
    const sala = salas.get(codigo);
    if (!sala) {
      ack?.({ ok: false, erro: 'Sala não encontrada. Confira o código de 4 letras.' });
      return;
    }
    if (sala.fase !== 'lobby') {
      ack?.({ ok: false, erro: 'Essa partida já começou. Aguarde a próxima.' });
      return;
    }
    if (sala.jogadores.size >= MAX_JOGADORES) {
      ack?.({ ok: false, erro: 'A sala está cheia (máximo de 12 jogadores).' });
      return;
    }

    sairDaSalaAtual(socket);
    const jogador = normalizarDados(dados);
    sala.jogadores.set(socket.id, {
      id: socket.id,
      nome: jogador.nome,
      avatar: jogador.avatar,
      pontos: 0,
      respondido: false,
      ordemResposta: 0,
      ultimaGanha: 0
    });
    socket.join(codigo);
    socket.data.codigoSala = codigo;
    console.log(`${jogador.nome} entrou na sala ${codigo}`);
    ack?.({ ok: true, codigo });
    enviarEstado(sala);
  });

  socket.on('iniciarPartida', () => {
    const sala = salas.get(socket.data.codigoSala);
    if (!sala || sala.fase !== 'lobby' || sala.hostId !== socket.id) return;
    sala.fase = 'quiz';
    sala.fila = mountedFase1();
    sala.indice = 0;
    sala.perguntaAtual = null;
    sala.respostas = new Map();
    sala.revelando = false;
    limparTimers(sala);
    console.log(`Partida iniciada na sala ${sala.codigo}`);
    enviarPergunta(sala);
  });

  socket.on('responder', (dados) => {
    const sala = salas.get(socket.data.codigoSala);
    if (!sala || !['quiz', 'final'].includes(sala.fase)) return;
    if (!sala.jogadores.has(socket.id)) return;

    const jogador = sala.jogadores.get(socket.id);
    if (jogador.respondido || !sala.perguntaAtual || sala.revelando) return;

    const indice = Number(dados?.indice);
    if (!Number.isInteger(indice) || indice < 0 || indice > 3) return;

    const agora = Date.now();
    const restante = Math.max(0, Math.ceil((sala.fimDaPergunta - agora) / 1000));
    const multiplicador = sala.fase === 'final' ? 2 : 1;
    const correto = indice === sala.perguntaAtual.respostaCorreta;
    const pontos = correto ? (100 + restante * 10) * multiplicador : 0;
    const ordem = sala.respostas.size + 1;

    jogador.respondido = true;
    jogador.ordemResposta = ordem;
    jogador.ultimaGanha = pontos;
    jogador.pontos += pontos;
    sala.respostas.set(socket.id, {
      id: socket.id,
      nome: jogador.nome,
      avatar: jogador.avatar,
      indice,
      correto,
      pontos,
      ordem,
      tempoMs: Math.max(0, agora - sala.inicioDaPergunta)
    });

    // Nenhum feedback individual: a correção aparece para todos no evento "revelar".
    enviarEstado(sala);
    agendarRevelacaoSeTodosResponderam(sala);
  });

  socket.on('jogarNovamente', () => {
    const sala = salas.get(socket.data.codigoSala);
    if (!sala || sala.fase !== 'podium' || sala.hostId !== socket.id) return;
    limparTimers(sala);
    sala.fase = 'lobby';
    sala.fila = [];
    sala.indice = 0;
    sala.perguntaAtual = null;
    sala.respostas = new Map();
    sala.revelando = false;
    sala.jogadores.forEach((j) => {
      j.pontos = 0;
      j.respondido = false;
      j.ordemResposta = 0;
      j.ultimaGanha = 0;
    });
    io.to(sala.codigo).emit('voltarAoLobby');
    enviarEstado(sala);
  });

  socket.on('sairSala', () => sairDaSalaAtual(socket));

  socket.on('disconnect', () => {
    console.log(`Desconectado: ${socket.id}`);
    sairDaSalaAtual(socket);
  });
});

server.listen(PORT, '0.0.0.0', () => {
  const ips = Object.values(os.networkInterfaces())
    .flat()
    .filter((i) => i && i.family === 'IPv4' && !i.internal)
    .map((i) => i.address);

  console.log('\n  🎯 quizzi — servidor rodando');
  console.log(`  Local:      http://localhost:${PORT}`);
  ips.forEach((ip) => console.log(`  Rede local: http://${ip}:${PORT}`));
  console.log(`  Banco:      ${perguntas.length} perguntas carregadas`);
  console.log(`  Arquivos:   ${PUBLIC_DIR} (index.html: ${fs.existsSync(INDEX_FILE) ? 'OK' : 'FALTANDO'})`);
  console.log('  Pressione Ctrl+C para encerrar.\n');
});
