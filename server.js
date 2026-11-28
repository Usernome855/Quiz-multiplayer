const path = require('path');
const fs = require('fs');
const os = require('os');
const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const perguntas = require('./perguntas.json');
const { version: VERSAO } = require('./package.json');

console.log(`[SISTEMA] Versão v${VERSAO} carregada.`);

const app = express();
const server = http.createServer(app);
const io = new Server(server);

const PORT = Number(process.env.PORT) || 3000;
const TEMPO_PERGUNTA = 15;
const TEMPO_REVELACAO = 3200;
const MAX_JOGADORES = 12;

// Rodadas: 12 do tema escolhido + 3 de "Modo Caos" (Conhecimentos Gerais).
const RODADAS_TEMATICAS = 12;
const RODADAS_CAOS = 3;
const TOTAL_RODADAS = RODADAS_TEMATICAS + RODADAS_CAOS;
const CATEGORIA_CAOS = 'Conhecimentos Gerais';

// Pontuação enxuta: 10 por acerto, +5 para o Faster e +3 para o 2º mais rápido.
const PONTOS_BASE = 10;
const BONUS_FASTER = 5;
const BONUS_SEGUNDO = 3;

const TEMA_PADRAO = 'tecnologia';
const POOL_CAOS = perguntas.filter((p) => p.categoria === CATEGORIA_CAOS);
// categorias: null = usa todas as perguntas (pool genérico, não usado na votação).
const TEMAS = {
  tecnologia: { nome: 'Tecnologia', categorias: ['Tecnologia'] },
  biologia: { nome: 'Biologia', categorias: ['Biologia'] },
  jogos: { nome: 'Jogos', categorias: ['Games'] },
  astronomia: { nome: 'Astronomia', categorias: ['Astronomia'] },
  esportes: { nome: 'Esportes', categorias: ['Esportes'] },
  cultura: {
    nome: 'Cultura Pop & Cinema',
    categorias: ['Filmes e Séries', 'Celebridades', 'Arte', 'Memes']
  },
  geografia: { nome: 'Geografia & Bandeiras', categorias: ['Geografia'] },
  geral: { nome: 'Geral', categorias: null }
};
const IDS_TEMAS = Object.keys(TEMAS);
// Avatares ilustrados (IDs compartilhados com public/avatars.js).
const IDS_AVATARES = ['urso-disco', 'alien', 'yeti', 'cachorro', 'gato', 'robo', 'garota', 'garoto'];
const AVATAR_PADRAO = IDS_AVATARES[0];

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

// Fonte única da versão: altere apenas package.json e o cliente acompanha automaticamente.
app.get('/version.js', (_req, res) => {
  res
    .type('application/javascript')
    .set('Cache-Control', 'no-store')
    .send(`window.APP_VERSION = ${JSON.stringify(VERSAO)};`);
});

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
app.get('/health', (_req, res) =>
  res.json({
    ok: true,
    versao: `v${VERSAO}`,
    perguntas: perguntas.length,
    temas: IDS_TEMAS.filter((id) => id !== 'geral')
  })
);
app.get('/diagnostico', (_req, res) =>
  res.json({
    versao: `v${VERSAO}`,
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

function novoJogador(socket, dados) {
  return {
    id: socket.id,
    nome: dados.nome,
    avatar: dados.avatar,
    pontos: 0,
    respondido: false,
    ordemResposta: 0,
    ultimaGanha: 0,
    votoTema: dados.tema || TEMA_PADRAO
  };
}

function contarVotos(sala) {
  const votos = {};
  IDS_TEMAS.forEach((id) => (votos[id] = 0));
  sala.jogadores.forEach((j) => {
    if (TEMAS[j.votoTema]) votos[j.votoTema] += 1;
  });
  return votos;
}

function definirTema(sala, votos = contarVotos(sala)) {
  const host = sala.jogadores.get(sala.hostId);
  const preferenciaHost = host && TEMAS[host.votoTema] ? host.votoTema : TEMA_PADRAO;

  return [...IDS_TEMAS].sort(
    (a, b) =>
      votos[b] - votos[a] ||
      Number(b === preferenciaHost) - Number(a === preferenciaHost) ||
      IDS_TEMAS.indexOf(a) - IDS_TEMAS.indexOf(b)
  )[0];
}

function enviarEstado(sala) {
  const lista = sala.fase === 'lobby' ? [...sala.jogadores.values()] : ranking(sala);
  const votos = contarVotos(sala);

  io.to(sala.codigo).emit('estadoSala', {
    codigo: sala.codigo,
    fase: sala.fase,
    hostId: sala.hostId,
    tema: definirTema(sala, votos),
    votos,
    jogadores: lista.map((j) => ({
      id: j.id,
      nome: j.nome,
      avatar: j.avatar,
      pontos: j.pontos,
      respondido: j.respondido,
      ordemResposta: j.ordemResposta || 0,
      ultimaGanha: j.ultimaGanha,
      votoTema: j.votoTema || TEMA_PADRAO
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
    fimDaPergunta: 0,
    tema: TEMA_PADRAO,
    temaDaPartida: TEMA_PADRAO,
    usadas: new Set()
  };
  sala.jogadores.set(socket.id, novoJogador(socket, dados));
  salas.set(codigo, sala);
  socket.join(codigo);
  socket.data.codigoSala = codigo;
  return sala;
}

function normalizarDados(dados) {
  const raw = dados && typeof dados === 'object' ? dados : {};
  const nome = String(raw.nome ?? '').trim().slice(0, 16) || 'Jogador';
  const avatar = IDS_AVATARES.includes(String(raw.avatar)) ? String(raw.avatar) : AVATAR_PADRAO;
  const tema = TEMAS[String(raw.tema)] && String(raw.tema) !== 'geral' ? String(raw.tema) : TEMA_PADRAO;
  return { nome, avatar, tema };
}

function poolDoTema(tema) {
  const config = TEMAS[tema] || TEMAS[TEMA_PADRAO];
  return config.categorias
    ? perguntas.filter((p) => config.categorias.includes(p.categoria))
    : perguntas;
}

function sortearUnico(pool, sala) {
  const disponiveis = pool.filter((p) => !sala.usadas.has(perguntas.indexOf(p)));
  const escolhida = sortear(disponiveis.length ? disponiveis : pool);
  sala.usadas.add(perguntas.indexOf(escolhida));
  return escolhida;
}

function mountedFase1(sala) {
  const pool = poolDoTema(sala.temaDaPartida);
  return Array.from({ length: RODADAS_TEMATICAS }, () => sortearUnico(pool, sala));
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

  const modoCaos = sala.fase === 'final';
  io.to(sala.codigo).emit('pergunta', {
    numero: modoCaos ? RODADAS_TEMATICAS + sala.indice + 1 : sala.indice + 1,
    total: TOTAL_RODADAS,
    categoria: modoCaos ? CATEGORIA_CAOS : pergunta.categoria,
    texto: pergunta.pergunta,
    opcoes: pergunta.opcoes,
    duracao: TEMPO_PERGUNTA,
    fase: sala.fase,
    tema: modoCaos ? 'caos' : sala.temaDaPartida || TEMA_PADRAO,
    modoCaos,
    pontosBase: PONTOS_BASE,
    bonusFaster: BONUS_FASTER,
    bonusSegundo: BONUS_SEGUNDO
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
  // A pontuação é definida aqui, quando todos já responderam ou o tempo acabou.
  // 10 pts por acerto; Faster leva +5; 2º mais rápido leva +3.
  const pontosPorId = new Map();
  acertos.forEach(([id], posicao) => {
    const ganho =
      posicao === 0
        ? PONTOS_BASE + BONUS_FASTER
        : posicao === 1
          ? PONTOS_BASE + BONUS_SEGUNDO
          : PONTOS_BASE;
    pontosPorId.set(id, ganho);
  });

  sala.respostas.forEach((resposta, id) => {
    const ganho = pontosPorId.get(id) || 0;
    resposta.pontos = ganho;
    resposta.bonus = Math.max(0, ganho - PONTOS_BASE);
    const jogador = sala.jogadores.get(id);
    if (jogador) {
      jogador.pontos += ganho;
      jogador.ultimaGanha = ganho;
    }
  });

  const resumoRapido = ([id, resposta]) => ({
    id,
    nome: resposta.nome,
    avatar: resposta.avatar,
    indice: resposta.indice,
    tempoMs: resposta.tempoMs,
    tempoSegundos: Number((resposta.tempoMs / 1000).toFixed(1))
  });
  const maisRapido = acertos[0] ? resumoRapido(acertos[0]) : null;
  const segundoMaisRapido = acertos[1] ? resumoRapido(acertos[1]) : null;
  const motivo = respostas && Object.keys(respostas).length >= sala.jogadores.size ? 'todos' : 'tempo';

  io.to(sala.codigo).emit('revelar', {
    respostaCorreta,
    textoCorreta: sala.perguntaAtual.opcoes[respostaCorreta],
    respostas,
    maisRapido,
    segundoMaisRapido,
    pontosBase: PONTOS_BASE,
    bonusFaster: BONUS_FASTER,
    bonusSegundo: BONUS_SEGUNDO,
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
  // Reta final obrigatória: só Conhecimentos Gerais, independente do tema votado.
  sala.fila = Array.from({ length: RODADAS_CAOS }, () => sortearUnico(POOL_CAOS, sala));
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

  console.log(`[SALA] Fase final iniciada em ${sala.codigo}.`);
  io.to(sala.codigo).emit('faseFinal', {
    total: RODADAS_CAOS,
    inicio: RODADAS_TEMATICAS + 1,
    fim: TOTAL_RODADAS,
    categoria: CATEGORIA_CAOS
  });
  enviarEstado(sala);
  agendar(sala, () => enviarPergunta(sala), 2600);
}

function finalizar(sala) {
  sala.fase = 'podium';
  sala.perguntaAtual = null;
  sala.revelando = false;
  limparTimers(sala);
  console.log(`[SALA] Partida encerrada em ${sala.codigo}. Vencedor: ${ranking(sala)[0]?.nome || '—'}.`);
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
  const jogador = sala.jogadores.get(socket.id);
  sala.jogadores.delete(socket.id);
  sala.respostas.delete(socket.id);
  socket.leave(sala.codigo);
  socket.data.codigoSala = null;

  if (jogador) console.log(`[SALA] ${jogador.nome} saiu de ${sala.codigo}.`);

  if (sala.hostId === socket.id) {
    const proximo = sala.jogadores.values().next().value;
    if (proximo) {
      sala.hostId = proximo.id;
      console.log(`[SALA] ${proximo.nome} agora é o anfitrião de ${sala.codigo}.`);
      io.to(sala.codigo).emit('aviso', `${proximo.nome} agora é o anfitrião.`);
    }
  }

  if (sala.jogadores.size === 0) {
    limparTimers(sala);
    salas.delete(sala.codigo);
    console.log(`[SALA] Sala ${sala.codigo} encerrada (vazia).`);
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
  console.log(`[SOCKET] Conectado: ${socket.id}`);

  socket.on('criarSala', (dados, ack) => {
    sairDaSalaAtual(socket);
    const jogador = normalizarDados(dados);
    const codigo = gerarCodigo();
    const sala = criarSala(codigo, socket, jogador);
    console.log(`[SALA] Sala ${codigo} criada por ${jogador.nome}.`);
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
    sala.jogadores.set(socket.id, novoJogador(socket, jogador));
    socket.join(codigo);
    socket.data.codigoSala = codigo;
    console.log(`[SALA] ${jogador.nome} entrou em ${codigo}.`);
    ack?.({ ok: true, codigo });
    enviarEstado(sala);
  });

  socket.on('votarTema', (dados) => {
    const sala = salas.get(socket.data.codigoSala);
    if (!sala || sala.fase !== 'lobby' || !sala.jogadores.has(socket.id)) return;

    const tema = String(dados?.tema ?? '');
    if (!TEMAS[tema] || tema === 'geral') return;

    sala.jogadores.get(socket.id).votoTema = tema;
    console.log(`[SALA] ${sala.jogadores.get(socket.id).nome} votou em ${TEMAS[tema].nome} · sala ${sala.codigo}.`);
    enviarEstado(sala);
  });

  socket.on('iniciarPartida', () => {
    const sala = salas.get(socket.data.codigoSala);
    if (!sala || sala.fase !== 'lobby' || sala.hostId !== socket.id) return;
    sala.fase = 'quiz';
    sala.tema = definirTema(sala);
    sala.temaDaPartida = sala.tema;
    sala.usadas = new Set();
    sala.fila = mountedFase1(sala);
    sala.indice = 0;
    sala.perguntaAtual = null;
    sala.respostas = new Map();
    sala.revelando = false;
    limparTimers(sala);
    console.log(
      `[SALA] Partida iniciada em ${sala.codigo} · tema: ${TEMAS[sala.tema].nome} · ${sala.jogadores.size} jogador(es).`
    );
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
    const correto = indice === sala.perguntaAtual.respostaCorreta;
    const ordem = sala.respostas.size + 1;
    const tempoMs = Math.max(0, agora - sala.inicioDaPergunta);
    const tempoSegundos = Number((tempoMs / 1000).toFixed(1));

    // Pontos e bônus são calculados na revelação, quando se sabe quem foi
    // o Faster e o 2º mais rápido entre os acertos.
    jogador.respondido = true;
    jogador.ordemResposta = ordem;
    sala.respostas.set(socket.id, {
      id: socket.id,
      nome: jogador.nome,
      avatar: jogador.avatar,
      indice,
      correto,
      pontos: 0,
      bonus: 0,
      ordem,
      tempoMs,
      tempoSegundos
    });

    // Sinaliza ao vivo quem já respondeu, sem revelar se acertou.
    // O cliente usa isso para posicionar o avatar na linha do tempo do timer.
    io.to(sala.codigo).emit('respostaJogador', {
      id: socket.id,
      nome: jogador.nome,
      avatar: jogador.avatar,
      indice,
      ordem,
      tempoMs,
      tempoSegundos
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
    sala.tema = TEMA_PADRAO;
    sala.temaDaPartida = TEMA_PADRAO;
    sala.usadas = new Set();
    sala.jogadores.forEach((j) => {
      j.pontos = 0;
      j.respondido = false;
      j.ordemResposta = 0;
      j.ultimaGanha = 0;
      j.votoTema = TEMA_PADRAO;
    });
    console.log(`[SALA] Nova partida preparada em ${sala.codigo}.`);
    io.to(sala.codigo).emit('voltarAoLobby');
    enviarEstado(sala);
  });

  socket.on('sairSala', () => sairDaSalaAtual(socket));

  socket.on('disconnect', () => {
    console.log(`[SOCKET] Desconectado: ${socket.id}`);
    sairDaSalaAtual(socket);
  });
});

server.listen(PORT, '0.0.0.0', () => {
  const ips = Object.values(os.networkInterfaces())
    .flat()
    .filter((i) => i && i.family === 'IPv4' && !i.internal)
    .map((i) => i.address);

  console.log(`[SISTEMA] Servidor ouvindo na porta ${PORT}.`);
  console.log('\n  🎯 quizzi — servidor rodando');
  console.log(`  Versão:     v${VERSAO}`);
  console.log(`  Local:      http://localhost:${PORT}`);
  ips.forEach((ip) => console.log(`  Rede local: http://${ip}:${PORT}`));
  console.log(`  Banco:      ${perguntas.length} perguntas carregadas`);
  console.log(`  Arquivos:   ${PUBLIC_DIR} (index.html: ${fs.existsSync(INDEX_FILE) ? 'OK' : 'FALTANDO'})`);
  console.log('  Pressione Ctrl+C para encerrar.\n');
});
