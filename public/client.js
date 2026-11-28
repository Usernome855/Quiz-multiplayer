const socket = io();
const VERSAO = window.APP_VERSION || '?';

console.log(`[SISTEMA] Cliente v${VERSAO} carregado.`);

const AVATARES = (window.QuizziAvatares && window.QuizziAvatares.LISTA) || [];
const IDS_AVATARES = AVATARES.map((avatar) => avatar.id);
const MEDALHAS = ['🥇', '🥈', '🥉'];
const ICONES_CATEGORIA = {
  'História': '🏛️',
  'Ciência': '🔬',
  'Tecnologia': '💻',
  'Biologia': '🧬',
  'Astronomia': '🚀',
  'Games': '🎮',
  'Filmes e Séries': '🎬',
  'Esportes': '⚽',
  'Conhecimentos Gerais': '🌎',
  'Arte': '🎨',
  'Celebridades': '⭐',
  'Geografia': '🌍',
  'Memes': '😂'
};
const TEMAS = [
  { id: 'tecnologia', nome: 'Tecnologia', icone: '💻', cor: '#70d6ff' },
  { id: 'biologia', nome: 'Biologia', icone: '🧬', cor: '#06d6a0' },
  { id: 'jogos', nome: 'Jogos', icone: '🎮', cor: '#ff6b6b' },
  { id: 'astronomia', nome: 'Astronomia', icone: '🚀', cor: '#b083f0' },
  { id: 'esportes', nome: 'Esportes', icone: '⚽', cor: '#ffd166' },
  { id: 'cultura', nome: 'Cultura Pop & Cinema', icone: '🎬', cor: '#ef476f' },
  { id: 'geografia', nome: 'Geografia & Bandeiras', icone: '🌍', cor: '#2ec4b6' }
];
const CORES_CONFETE = ['#ff4d6d', '#3a86ff', '#ffc233', '#2ec4a6', '#a855f7', '#67e8f9', '#ffffff'];

const $ = (id) => document.getElementById(id);

const el = {
  screens: document.querySelectorAll('.screen'),
  profileName: $('profileName'),
  avatarCarousel: $('avatarCarousel'),
  avatarTrack: $('avatarTrack'),
  avatarPrev: $('avatarPrev'),
  avatarNext: $('avatarNext'),
  profileAvatarPreview: $('profileAvatarPreview'),
  profilePreviewName: $('profilePreviewName'),
  profileConfirmBtn: $('profileConfirmBtn'),
  profileBackBtn: $('profileBackBtn'),
  homeAvatar: $('homeAvatar'),
  homeName: $('homeName'),
  editProfileBtn: $('editProfileBtn'),
  homeCategories: $('homeCategories'),
  createBtn: $('createBtn'),
  joinBtn: $('joinBtn'),
  roomCode: $('roomCode'),
  roomCodeDisplay: $('roomCodeDisplay'),
  copyBtn: $('copyBtn'),
  shareBtn: $('shareBtn'),
  lobbyPlayers: $('lobbyPlayers'),
  themeMenu: $('themeMenu'),
  themeStatus: $('themeStatus'),
  themeWatermark: $('themeWatermark'),
  startBtn: $('startBtn'),
  lobbyWaiting: $('lobbyWaiting'),
  leaveLobbyBtn: $('leaveLobbyBtn'),
  phaseLabel: $('phaseLabel'),
  soundBtn: $('soundBtn'),
  timerBox: $('timerBox'),
  timerValue: $('timerValue'),
  timerBar: $('timerBar'),
  timerMarks: $('timerMarks'),
  questionCategory: $('questionCategory'),
  multiplierBadge: $('multiplierBadge'),
  questionText: $('questionText'),
  options: $('options'),
  feedback: $('feedback'),
  gamePlayers: $('gamePlayers'),
  answeredCount: $('answeredCount'),
  revealStrip: $('revealStrip'),
  revealIcon: $('revealIcon'),
  revealEyebrow: $('revealEyebrow'),
  revealTitle: $('revealTitle'),
  revealAnswer: $('revealAnswer'),
  revealFastest: $('revealFastest'),
  phaseBanner: $('phaseBanner'),
  phaseBannerIcon: $('phaseBannerIcon'),
  phaseBannerEyebrow: $('phaseBannerEyebrow'),
  phaseBannerText: $('phaseBannerText'),
  podium: $('podium'),
  fullRanking: $('fullRanking'),
  againBtn: $('againBtn'),
  podiumWaiting: $('podiumWaiting'),
  leavePodiumBtn: $('leavePodiumBtn'),
  toast: $('toast'),
  versionBadge: $('versionBadge'),
  versionText: $('versionText'),
  confettiCanvas: $('confettiCanvas')
};

let nomeJogador = localStorage.getItem('quizNickname') || '';
let avatarEscolhido = localStorage.getItem('quizAvatar') || '';
if (!IDS_AVATARES.includes(avatarEscolhido)) avatarEscolhido = '';
let perfilSalvo = Boolean(nomeJogador.trim() && avatarEscolhido);
let temaEscolhido = localStorage.getItem('quizTema');
if (!TEMAS.some((tema) => tema.id === temaEscolhido)) temaEscolhido = TEMAS[0].id;
let editandoPerfil = false;
let perfilAntesDaEdicao = null;

let estado = null;
let pergunta = null;
let respondeu = false;
let indiceEscolhido = -1;
let revelacaoAtual = null;
let timerId = null;
let duracaoAtual = 15;
let primeiraConexao = true;
let toastTimer = null;
let faseAnterior = null;
let codigoConvidado = codigoDaUrl();
let convidadoResolvido = false;

let somAtivo = localStorage.getItem('quizSom') !== 'off';
let audioCtx = null;
let ultimoTickChave = null;
let tickFinalTocou = false;

/* ---------- Avatares ilustrados ---------- */

function avatarInfo(id) {
  return AVATARES.find((avatar) => avatar.id === id) || AVATARES[0];
}

function criarAvatarGrafico(id, classeExtra = '') {
  const info = avatarInfo(id);
  const span = document.createElement('span');
  span.className = `avatar-graphic${classeExtra ? ` ${classeExtra}` : ''}`;
  span.dataset.avatar = info.id;
  span.style.setProperty('--avatar-cor', info.cor);
  span.setAttribute('role', 'img');
  span.setAttribute('aria-label', info.nome);
  span.title = info.nome;
  span.innerHTML = window.QuizziAvatares.svg(info.id);
  return span;
}

function preencherAvatar(container, id, classeExtra = '') {
  container.innerHTML = '';
  container.appendChild(criarAvatarGrafico(id, classeExtra));
  return container;
}

function mostrarTela(id) {
  el.screens.forEach((tela) => tela.classList.toggle('active', tela.id === id));
  if (id !== 'screen-game') {
    el.revealStrip.classList.add('hidden');
    el.phaseBanner.classList.add('hidden');
  }
  if (id !== 'screen-podium') pararConfetes();
}

function toast(mensagem) {
  el.toast.textContent = mensagem;
  el.toast.classList.remove('hidden');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.toast.classList.add('hidden'), 3200);
}

function atualizarStatusConexao(conectado) {
  el.versionText.textContent = `v${VERSAO}`;
  el.versionBadge.classList.toggle('online', conectado);
  const status = conectado ? 'conectado' : 'desconectado';
  el.versionBadge.title = `quizzi v${VERSAO} · ${status}`;
  el.versionBadge.setAttribute('aria-label', `Versão ${VERSAO}, ${status}`);
}

/* ---------- Perfil: carrossel de avatares ---------- */

function perfilValido() {
  return Boolean(el.profileName.value.trim() && avatarEscolhido);
}

function atualizarPreviewPerfil() {
  preencherAvatar(el.profileAvatarPreview, avatarEscolhido || IDS_AVATARES[0]);
  el.profileAvatarPreview.classList.toggle('is-empty', !avatarEscolhido);
  el.profilePreviewName.textContent = el.profileName.value.trim() || 'Jogador';
}

function atualizarBotaoPerfil() {
  el.profileConfirmBtn.disabled = !perfilValido();
}

function centralizarAvatar(indice) {
  const cartao = el.avatarTrack.children[indice];
  if (!cartao) return;
  const alvo =
    cartao.offsetLeft -
    el.avatarTrack.offsetLeft -
    (el.avatarCarousel.clientWidth - cartao.offsetWidth) / 2;
  el.avatarCarousel.scrollTo({ left: Math.max(0, alvo), behavior: 'smooth' });
}

function selecionarAvatar(id, indice) {
  avatarEscolhido = id;
  [...el.avatarTrack.children].forEach((cartao, posicao) => {
    const selecionado = cartao.dataset.avatar === id;
    cartao.classList.toggle('selected', selecionado);
    cartao.setAttribute('aria-pressed', String(selecionado));
    if (selecionado) centralizarAvatar(posicao);
  });
  atualizarPreviewPerfil();
  atualizarBotaoPerfil();
}

function renderCarrosselAvatares() {
  el.avatarTrack.innerHTML = '';
  AVATARES.forEach((avatar, indice) => {
    const cartao = document.createElement('button');
    cartao.type = 'button';
    cartao.className = 'avatar-card' + (avatar.id === avatarEscolhido ? ' selected' : '');
    cartao.dataset.avatar = avatar.id;
    cartao.style.setProperty('--avatar-cor', avatar.cor);
    cartao.setAttribute('aria-label', `Avatar ${avatar.nome}`);
    cartao.setAttribute('aria-pressed', String(avatar.id === avatarEscolhido));
    cartao.appendChild(criarAvatarGrafico(avatar.id));

    const nome = document.createElement('span');
    nome.className = 'avatar-card-name';
    nome.textContent = avatar.nome;
    cartao.appendChild(nome);

    cartao.addEventListener('click', () => {
      if (arrastouCarrossel) return;
      selecionarAvatar(avatar.id, indice);
    });
    el.avatarTrack.appendChild(cartao);
  });

  const selecionado = Math.max(0, AVATARES.findIndex((avatar) => avatar.id === avatarEscolhido));
  requestAnimationFrame(() => centralizarAvatar(selecionado));
}

let arrastandoCarrossel = false;
let arrastouCarrossel = false;
let inicioArrasteX = 0;
let scrollInicial = 0;

el.avatarCarousel.addEventListener('pointerdown', (evento) => {
  if (evento.pointerType === 'mouse' && evento.button !== 0) return;
  arrastandoCarrossel = true;
  arrastouCarrossel = false;
  inicioArrasteX = evento.clientX;
  scrollInicial = el.avatarCarousel.scrollLeft;
  el.avatarCarousel.classList.add('dragging');
});

el.avatarCarousel.addEventListener('pointermove', (evento) => {
  if (!arrastandoCarrossel) return;
  const delta = evento.clientX - inicioArrasteX;
  if (Math.abs(delta) > 5) {
    arrastouCarrossel = true;
    el.avatarCarousel.scrollLeft = scrollInicial - delta;
  }
});

function finalizarArraste() {
  if (!arrastandoCarrossel) return;
  arrastandoCarrossel = false;
  el.avatarCarousel.classList.remove('dragging');
  if (arrastouCarrossel) setTimeout(() => (arrastouCarrossel = false), 60);
}
el.avatarCarousel.addEventListener('pointerup', finalizarArraste);
el.avatarCarousel.addEventListener('pointercancel', finalizarArraste);
el.avatarCarousel.addEventListener('pointerleave', finalizarArraste);

el.avatarPrev.addEventListener('click', () => {
  const atual = AVATARES.findIndex((avatar) => avatar.id === avatarEscolhido);
  const proximo = (atual <= 0 ? AVATARES.length : atual) - 1;
  selecionarAvatar(AVATARES[proximo].id, proximo);
});

el.avatarNext.addEventListener('click', () => {
  const atual = AVATARES.findIndex((avatar) => avatar.id === avatarEscolhido);
  const proximo = (atual + 1) % AVATARES.length;
  selecionarAvatar(AVATARES[proximo].id, proximo);
});

function abrirPerfil(editando) {
  editandoPerfil = editando;
  if (editando && perfilSalvo) {
    perfilAntesDaEdicao = { nome: nomeJogador, avatar: avatarEscolhido };
  }
  el.profileName.value = nomeJogador;
  el.profileBackBtn.classList.toggle('hidden', !(editando && perfilSalvo));
  renderCarrosselAvatares();
  atualizarPreviewPerfil();
  atualizarBotaoPerfil();
  mostrarTela('screen-profile');
  if (editando || !perfilSalvo) setTimeout(() => el.profileName.focus(), 80);
}

function confirmarPerfil() {
  const nome = el.profileName.value.trim();
  if (!nome) {
    toast('Digite seu nome de jogador.');
    el.profileName.focus();
    return;
  }
  if (!IDS_AVATARES.includes(avatarEscolhido)) {
    toast('Escolha um avatar para continuar.');
    return;
  }

  nomeJogador = nome;
  localStorage.setItem('quizNickname', nome);
  localStorage.setItem('quizAvatar', avatarEscolhido);
  perfilSalvo = true;
  atualizarChipPerfil();

  const mensagem = editandoPerfil ? 'Perfil atualizado! ✨' : 'Perfil salvo! Bora jogar? 🎉';
  editandoPerfil = false;
  perfilAntesDaEdicao = null;

  // Quem veio pelo link só entra DEPOIS de criar/confirmar o perfil.
  if (codigoConvidado && !convidadoResolvido && !estado) {
    toast('Perfil pronto! Entrando na sala... 🎉');
    entrarSalaPorLink(codigoConvidado);
    return;
  }

  mostrarTela('screen-home');
  toast(mensagem);
}

function atualizarChipPerfil() {
  preencherAvatar(el.homeAvatar, avatarEscolhido || IDS_AVATARES[0]);
  el.homeName.textContent = nomeJogador || 'Jogador';
}

el.profileName.addEventListener('input', () => {
  atualizarPreviewPerfil();
  atualizarBotaoPerfil();
});

el.profileName.addEventListener('keydown', (evento) => {
  if (evento.key === 'Enter' && perfilValido()) confirmarPerfil();
});

el.profileConfirmBtn.addEventListener('click', confirmarPerfil);
el.editProfileBtn.addEventListener('click', () => abrirPerfil(true));
el.profileBackBtn.addEventListener('click', () => {
  if (perfilAntesDaEdicao) {
    nomeJogador = perfilAntesDaEdicao.nome;
    avatarEscolhido = perfilAntesDaEdicao.avatar;
    perfilAntesDaEdicao = null;
    atualizarChipPerfil();
  }
  editandoPerfil = false;
  mostrarTela('screen-home');
});

/* ---------- Categorias iniciais ---------- */

function renderCategoriasHome() {
  el.homeCategories.innerHTML = '';
  TEMAS.forEach((tema) => {
    const botao = document.createElement('button');
    botao.type = 'button';
    botao.className = 'home-category' + (tema.id === temaEscolhido ? ' selected' : '');
    botao.dataset.tema = tema.id;
    botao.setAttribute('aria-pressed', String(tema.id === temaEscolhido));

    const icone = document.createElement('span');
    icone.className = 'home-category-icon';
    icone.textContent = tema.icone;
    const nome = document.createElement('span');
    nome.textContent = tema.nome;
    botao.append(icone, nome);

    botao.addEventListener('click', () => {
      temaEscolhido = tema.id;
      localStorage.setItem('quizTema', tema.id);
      aplicarTema(tema.id);
      renderCategoriasHome();
    });
    el.homeCategories.appendChild(botao);
  });
}

/* ---------- Temas ---------- */

function aplicarTema(id) {
  const temaId = id === 'caos' || TEMAS.some((tema) => tema.id === id) ? id : 'geral';
  document.body.dataset.tema = temaId;
}

function temaDaSala() {
  if (estado && estado.fase === 'final') return 'caos';
  if (estado && estado.fase === 'podium') return 'geral';
  return (estado && estado.tema) || 'geral';
}

function renderTemas() {
  el.themeMenu.innerHTML = '';

  const votos = (estado && estado.votos) || {};
  const eu = estado && estado.jogadores.find((jogador) => jogador.id === socket.id);
  const meuVoto = eu && eu.votoTema && TEMAS.some((tema) => tema.id === eu.votoTema)
    ? eu.votoTema
    : TEMAS[0].id;
  const vencedor = temaDaSala();
  const podeVotar = Boolean(estado && estado.fase === 'lobby');

  TEMAS.forEach((tema) => {
    const quantidade = Number(votos[tema.id]) || 0;
    const botao = document.createElement('button');
    botao.type = 'button';
    botao.className = 'theme-card';
    botao.dataset.tema = tema.id;
    botao.disabled = !podeVotar;
    // Cada card carrega sua própria cor/emoji: nada depende do tema global do body.
    botao.style.setProperty('--card-cor', tema.cor);
    botao.style.setProperty('--card-emoji', `"${tema.icone}"`);
    botao.classList.toggle('selected', meuVoto === tema.id);
    botao.classList.toggle('voted', meuVoto === tema.id);
    botao.classList.toggle('winner', vencedor === tema.id && quantidade > 0);
    botao.setAttribute('aria-pressed', String(meuVoto === tema.id));
    botao.setAttribute('aria-label', `Votar no tema ${tema.nome}`);

    const icone = document.createElement('span');
    icone.className = 'theme-emoji';
    icone.textContent = tema.icone;

    const nome = document.createElement('span');
    nome.className = 'theme-nome';
    nome.textContent = tema.nome;

    const contagem = document.createElement('span');
    contagem.className = 'theme-votos';
    contagem.textContent = `${quantidade} voto${quantidade === 1 ? '' : 's'}`;

    botao.append(icone, nome, contagem);
    botao.addEventListener('click', () => {
      if (!podeVotar) return;
      garantirAudio();
      tocarClique();
      console.log(`[SALA] Voto registrado: ${tema.nome}.`);
      socket.emit('votarTema', { tema: tema.id });
    });

    el.themeMenu.appendChild(botao);
  });

  const totalVotos = Object.values(votos).reduce((soma, valor) => soma + (Number(valor) || 0), 0);
  if (vencedor === 'caos') {
    el.themeStatus.textContent = '🔥 Modo Caos · Conhecimentos Gerais · 3 rodadas finais';
  } else {
    const atual = TEMAS.find((tema) => tema.id === vencedor) || TEMAS[TEMAS.length - 1];
    el.themeStatus.textContent = `Tema da partida: ${atual.icone} ${atual.nome} · ${totalVotos} voto${totalVotos === 1 ? '' : 's'}`;
  }
  // O tema global só muda na escolha inicial (home) e no início da partida.
  // Aqui o voto altera apenas o card correspondente.
}

/* ---------- Efeitos sonoros ---------- */

function atualizarBotaoSom() {
  el.soundBtn.textContent = somAtivo ? '🔊' : '🔇';
  el.soundBtn.classList.toggle('muted', !somAtivo);
  el.soundBtn.setAttribute('aria-pressed', String(somAtivo));
  el.soundBtn.setAttribute(
    'aria-label',
    somAtivo ? 'Desativar efeitos sonoros' : 'Ativar efeitos sonoros'
  );
}

function garantirAudio() {
  if (!somAtivo) return;
  const AudioContextClass = window.AudioContext || window.webkitAudioContext;
  if (!AudioContextClass) return;
  if (!audioCtx) audioCtx = new AudioContextClass();
  if (audioCtx.state === 'suspended') audioCtx.resume().catch(() => {});
}

function tocarSom(frequencia, duracao, volume, tipo = 'sine', atraso = 0) {
  if (!somAtivo || !audioCtx || audioCtx.state !== 'running') return;

  const inicio = audioCtx.currentTime + atraso;
  const osc = audioCtx.createOscillator();
  const ganho = audioCtx.createGain();

  osc.type = tipo;
  osc.frequency.setValueAtTime(frequencia, inicio);
  ganho.gain.setValueAtTime(0.0001, inicio);
  ganho.gain.exponentialRampToValueAtTime(Math.max(volume, 0.0002), inicio + 0.008);
  ganho.gain.exponentialRampToValueAtTime(0.0001, inicio + duracao);

  osc.connect(ganho);
  ganho.connect(audioCtx.destination);
  osc.start(inicio);
  osc.stop(inicio + duracao + 0.03);
}

function tocarTick(urgente) {
  if (urgente) {
    tocarSom(1180, 0.055, 0.055, 'triangle');
  } else {
    tocarSom(760, 0.04, 0.016, 'sine');
  }
}

function tocarFimTempo() {
  tocarSom(420, 0.12, 0.05, 'sawtooth');
}

function tocarClique() {
  tocarSom(560, 0.045, 0.025, 'triangle');
}

function tocarAcerto() {
  tocarSom(660, 0.1, 0.05, 'sine', 0);
  tocarSom(880, 0.12, 0.05, 'sine', 0.09);
}

function tocarErro() {
  tocarSom(220, 0.16, 0.045, 'square');
}

/* ---------- Convite por link ---------- */

function codigoDaUrl() {
  const valor = new URLSearchParams(window.location.search).get('sala') || '';
  const codigo = valor.trim().toUpperCase().replace(/[^A-Z]/g, '').slice(0, 4);
  return codigo.length === 4 ? codigo : '';
}

function linkDaSala(codigo) {
  const url = new URL(window.location.href);
  url.search = '';
  url.hash = '';
  url.searchParams.set('sala', codigo);
  return url.toString();
}

function copiarTexto(texto) {
  if (navigator.clipboard && window.isSecureContext) {
    return navigator.clipboard.writeText(texto).then(() => true).catch(() => false);
  }
  const campo = document.createElement('textarea');
  campo.value = texto;
  campo.setAttribute('readonly', '');
  campo.style.position = 'fixed';
  campo.style.opacity = '0';
  document.body.appendChild(campo);
  campo.select();
  let copiado = false;
  try {
    copiado = document.execCommand('copy');
  } catch (_erro) {
    copiado = false;
  }
  campo.remove();
  return Promise.resolve(copiado);
}

function entrarSalaPorLink(codigo) {
  const dados = dadosJogador();
  if (!dados) return;
  convidadoResolvido = true;
  el.roomCode.value = codigo;
  console.log(`[SALA] Convite por link: entrando na sala ${codigo}.`);
  toast(`Entrando na sala ${codigo}... 🎉`);
  enviarAcao('entrarSala', { ...dados, codigo }, entrarNaTelaDeSala, () => {
    if (!estado) mostrarTela('screen-home');
  });
}

/* ---------- Ações da sala ---------- */

function enviarAcao(evento, dados, aoSucesso, aoErro) {
  el.createBtn.disabled = true;
  el.joinBtn.disabled = true;

  socket.timeout(6000).emit(evento, dados, (erro, resposta) => {
    el.createBtn.disabled = false;
    el.joinBtn.disabled = false;

    if (erro) {
      toast('O servidor não respondeu. Tente novamente.');
      if (aoErro) aoErro();
      return;
    }
    if (!resposta || !resposta.ok) {
      toast((resposta && resposta.erro) || 'Não foi possível entrar na sala.');
      if (aoErro) aoErro();
      return;
    }
    if (evento === 'criarSala') console.log(`[SALA] Sala ${resposta.codigo} criada.`);
    if (evento === 'entrarSala') console.log(`[SALA] Entrou na sala ${resposta.codigo}.`);
    aoSucesso(resposta);
  });
}

function dadosJogador() {
  if (!perfilSalvo || !nomeJogador.trim() || !IDS_AVATARES.includes(avatarEscolhido)) {
    toast('Crie seu perfil para entrar na sala.');
    abrirPerfil(false);
    return null;
  }
  return { nome: nomeJogador, avatar: avatarEscolhido, tema: temaEscolhido };
}

function entrarNaTelaDeSala() {
  pergunta = null;
  respondeu = false;
  indiceEscolhido = -1;
  revelacaoAtual = null;
  pararTimer();
  el.revealStrip.classList.add('hidden');
  el.phaseBanner.classList.add('hidden');
  el.timerMarks.innerHTML = '';
  el.feedback.classList.add('hidden');
  mostrarTela('screen-lobby');
}

el.createBtn.addEventListener('click', () => {
  garantirAudio();
  const dados = dadosJogador();
  if (!dados) return;
  enviarAcao('criarSala', dados, entrarNaTelaDeSala);
});

el.joinBtn.addEventListener('click', () => {
  garantirAudio();
  const dados = dadosJogador();
  if (!dados) return;
  const codigo = el.roomCode.value.trim().toUpperCase();
  if (codigo.length !== 4) {
    toast('Digite o código de 4 letras da sala.');
    el.roomCode.focus();
    return;
  }
  enviarAcao('entrarSala', { ...dados, codigo }, entrarNaTelaDeSala);
});

el.soundBtn.addEventListener('click', () => {
  somAtivo = !somAtivo;
  localStorage.setItem('quizSom', somAtivo ? 'on' : 'off');
  if (somAtivo) garantirAudio();
  atualizarBotaoSom();
});

el.roomCode.addEventListener('keydown', (evento) => {
  if (evento.key === 'Enter') el.joinBtn.click();
});

el.roomCode.addEventListener('input', (evento) => {
  evento.target.value = evento.target.value
    .toUpperCase()
    .replace(/[^A-Z]/g, '')
    .slice(0, 4);
});

el.copyBtn.addEventListener('click', async () => {
  const codigo = el.roomCodeDisplay.textContent.trim();
  const copiado = await copiarTexto(codigo);
  toast(copiado ? 'Código copiado! 🎉' : `Código da sala: ${codigo}`);
});

el.shareBtn.addEventListener('click', async () => {
  const codigo = el.roomCodeDisplay.textContent.trim();
  if (!/^[A-Z]{4}$/.test(codigo)) return;

  const link = linkDaSala(codigo);
  const texto = `Venha jogar quizzi comigo! Entre na sala ${codigo}: ${link}`;

  if (navigator.share) {
    try {
      await navigator.share({ title: 'quizzi', text: 'Venha jogar quizzi comigo!', url: link });
      console.log('[SALA] Convite compartilhado.');
      return;
    } catch (erro) {
      if (erro && erro.name === 'AbortError') return;
    }
  }

  const copiado = await copiarTexto(texto);
  toast(copiado ? 'Link copiado! Manda no zap 🎉' : texto);
});

el.startBtn.addEventListener('click', () => {
  garantirAudio();
  socket.emit('iniciarPartida');
});

el.againBtn.addEventListener('click', () => socket.emit('jogarNovamente'));

function sairDaSala() {
  console.log('[SALA] Você saiu da sala.');
  socket.emit('sairSala');
  faseAnterior = null;
  estado = null;
  pergunta = null;
  respondeu = false;
  revelacaoAtual = null;
  pararTimer();
  aplicarTema('geral');
  mostrarTela('screen-home');
}

el.leaveLobbyBtn.addEventListener('click', sairDaSala);
el.leavePodiumBtn.addEventListener('click', sairDaSala);

function renderListaJogadores(container, jogadores, fase) {
  container.innerHTML = '';

  jogadores.forEach((jogador) => {
    const linha = document.createElement('div');
    linha.className = 'player-row' + (jogador.id === socket.id ? ' is-me' : '');

    const avatar = document.createElement('span');
    avatar.className = 'player-avatar';
    preencherAvatar(avatar, jogador.avatar);

    const nome = document.createElement('span');
    nome.className = 'player-name';
    nome.textContent = jogador.nome;
    if (estado && jogador.id === estado.hostId) {
      const badge = document.createElement('span');
      badge.className = 'badge-host';
      badge.textContent = '👑 HOST';
      nome.appendChild(badge);
    }

    const pontos = document.createElement('span');
    pontos.className = 'player-score';
    pontos.textContent = `${jogador.pontos} pts`;

    linha.append(avatar, nome);

    if (fase === 'quiz' || fase === 'final') {
      const resposta = revelacaoAtual && revelacaoAtual.respostas
        ? revelacaoAtual.respostas[jogador.id]
        : null;

      const status = document.createElement('span');
      if (resposta) {
        status.className = resposta.correto ? 'player-check order' : 'player-check wrong';
        status.textContent = `${resposta.correto ? '✓' : '✗'} ${jogador.ordemResposta}º`;
      } else if (jogador.respondido) {
        status.className = 'player-check order';
        status.textContent = `✓ ${jogador.ordemResposta}º`;
      } else if (revelacaoAtual) {
        status.className = 'player-check waiting';
        status.textContent = '⏰';
      } else {
        status.className = 'player-check waiting';
        status.textContent = '···';
      }
      linha.appendChild(status);
    } else if (jogador.id === socket.id) {
      const voce = document.createElement('span');
      voce.className = 'player-check';
      voce.textContent = 'você';
      linha.appendChild(voce);
    }

    linha.appendChild(pontos);
    container.appendChild(linha);
  });
}

/* ---------- Confetes ---------- */

const ctx = el.confettiCanvas.getContext ? el.confettiCanvas.getContext('2d') : null;
let confetes = [];
let confetiFrame = null;
let inicioConfete = 0;

function ajustarCanvas() {
  const escala = Math.min(window.devicePixelRatio || 1, 2);
  el.confettiCanvas.width = Math.floor(window.innerWidth * escala);
  el.confettiCanvas.height = Math.floor(window.innerHeight * escala);
  ctx.setTransform(escala, 0, 0, escala, 0, 0);
}

function criarConfete(x, y, explosao) {
  return {
    x,
    y,
    vx: explosao ? (Math.random() - 0.5) * 16 : (Math.random() - 0.5) * 2.4,
    vy: explosao ? -(9 + Math.random() * 13) : 2 + Math.random() * 3.5,
    gravidade: explosao ? 0.45 : 0.055,
    tamanho: 5 + Math.random() * 8,
    rot: Math.random() * Math.PI * 2,
    vr: (Math.random() - 0.5) * 0.32,
    cor: CORES_CONFETE[Math.floor(Math.random() * CORES_CONFETE.length)],
    forma: Math.random() > 0.45 ? 'retangulo' : 'circulo'
  };
}

function animarConfetes() {
  ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);
  confetes = confetes.filter((c) => c.y < window.innerHeight + 60);

  confetes.forEach((c) => {
    c.vy += c.gravidade;
    c.vx *= 0.995;
    c.x += c.vx;
    c.y += c.vy;
    c.rot += c.vr;

    ctx.save();
    ctx.translate(c.x, c.y);
    ctx.rotate(c.rot);
    ctx.globalAlpha = Math.max(0, Math.min(1, (window.innerHeight + 40 - c.y) / 130));
    ctx.fillStyle = c.cor;

    if (c.forma === 'retangulo') {
      ctx.fillRect(-c.tamanho / 2, -c.tamanho / 3, c.tamanho, c.tamanho * 0.66);
    } else {
      ctx.beginPath();
      ctx.arc(0, 0, c.tamanho / 2, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
  });

  if (confetes.length && Date.now() - inicioConfete < 9000) {
    confetiFrame = requestAnimationFrame(animarConfetes);
  } else {
    pararConfetes();
  }
}

function pararConfetes() {
  if (confetiFrame) cancelAnimationFrame(confetiFrame);
  confetiFrame = null;
  confetes = [];
  if (ctx) ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);
  el.confettiCanvas.classList.remove('visible');
}

function iniciarConfetes() {
  if (!ctx) return;
  pararConfetes();
  ajustarCanvas();

  const largura = window.innerWidth;
  const altura = window.innerHeight;

  for (let i = 0; i < 130; i++) {
    confetes.push(criarConfete(Math.random() * largura, -Math.random() * altura * 0.8, false));
  }
  for (let i = 0; i < 70; i++) {
    confetes.push(criarConfete(largura / 2 + (Math.random() - 0.5) * 150, altura * 0.72, true));
  }

  inicioConfete = Date.now();
  el.confettiCanvas.classList.add('visible');
  animarConfetes();
}

window.addEventListener('resize', () => {
  if (confetiFrame && ctx) ajustarCanvas();
});

/* ---------- Conexão e rodadas ---------- */

socket.on('connect', () => {
  console.log(`[SOCKET] Conectado ao servidor (${socket.id}).`);
  atualizarStatusConexao(true);
  if (primeiraConexao) {
    primeiraConexao = false;
  } else {
    toast('Reconectado ao servidor.');
  }
  if (codigoConvidado && perfilSalvo && !convidadoResolvido && !estado) {
    entrarSalaPorLink(codigoConvidado);
  }
});

socket.on('disconnect', (motivo) => {
  console.warn(`[SOCKET] Desconectado (${motivo || 'motivo desconhecido'}).`);
  atualizarStatusConexao(false);
  toast('Conexão perdida com o servidor.');
});

socket.on('connect_error', (erro) => {
  console.warn('[SOCKET] Falha na conexão:', erro && erro.message ? erro.message : erro);
  atualizarStatusConexao(false);
});

socket.io.on('reconnect_attempt', (tentativa) => {
  console.log(`[SOCKET] Tentando reconectar (${tentativa}).`);
});

socket.on('aviso', (mensagem) => toast(mensagem));

// Chega noinstante em que cada jogador responde (antes da correção).
socket.on('respostaJogador', (dados) => {
  if (!pergunta) return;
  adicionarMarcaNoTimer(dados);
});

socket.on('estadoSala', (novoEstado) => {
  estado = novoEstado;

  if (novoEstado.fase !== faseAnterior) {
    const titulos = {
      lobby: 'Lobby',
      quiz: 'Partida iniciada',
      final: 'Fase final iniciada',
      podium: 'Partida encerrada'
    };
    console.log(`[SALA] ${titulos[novoEstado.fase] || novoEstado.fase} · sala ${novoEstado.codigo}.`);
    faseAnterior = novoEstado.fase;
  }

  el.roomCodeDisplay.textContent = novoEstado.codigo;

  const souHost = novoEstado.hostId === socket.id;
  el.startBtn.classList.toggle('hidden', !(novoEstado.fase === 'lobby' && souHost));
  el.lobbyWaiting.classList.toggle('hidden', !(novoEstado.fase === 'lobby' && !souHost));
  el.againBtn.classList.toggle('hidden', !(novoEstado.fase === 'podium' && souHost));
  el.podiumWaiting.classList.toggle('hidden', !(novoEstado.fase === 'podium' && !souHost));

  const emPergunta = novoEstado.fase === 'quiz' || novoEstado.fase === 'final';
  const respondidos = novoEstado.jogadores.filter((j) => j.respondido).length;
  el.answeredCount.textContent = emPergunta
    ? `${respondidos}/${novoEstado.jogadores.length} responderam`
    : '0/0 responderam';

  renderTemas();
  renderListaJogadores(el.lobbyPlayers, novoEstado.jogadores, novoEstado.fase);
  renderListaJogadores(el.gamePlayers, novoEstado.jogadores, novoEstado.fase);
});

function iniciarTimer(duracao) {
  pararTimer();
  garantirAudio();
  duracaoAtual = duracao;
  const fim = Date.now() + duracao * 1000;

  const atualizar = () => {
    const agora = Date.now();
    const restanteExato = Math.max(0, (fim - agora) / 1000);
    const restante = Math.ceil(restanteExato);
    const proporcao = restante / duracaoAtual;
    const aviso = proporcao <= 0.5 && proporcao > 0.2;
    const perigo = proporcao <= 0.2;

    el.timerValue.textContent = String(restante);
    el.timerBar.style.width = `${proporcao * 100}%`;

    el.timerBar.classList.toggle('warning', aviso);
    el.timerBar.classList.toggle('danger', perigo);
    el.timerBox.classList.toggle('warning', aviso);
    el.timerBox.classList.toggle('danger', perigo);

    const chaveTick =
      restanteExato <= 0
        ? 'fim'
        : restanteExato <= 5
          ? `urgente-${Math.floor(restanteExato * 2)}`
          : `suave-${Math.ceil(restanteExato)}`;

    if (chaveTick !== ultimoTickChave) {
      ultimoTickChave = chaveTick;
      if (restanteExato > 0.12) {
        tocarTick(restanteExato <= 5);
      } else if (!tickFinalTocou) {
        tickFinalTocou = true;
        tocarFimTempo();
      }
    }

    if (restante === 0) pararTimer();
  };

  atualizar();
  timerId = setInterval(atualizar, 100);
}

function pararTimer() {
  if (timerId) clearInterval(timerId);
  timerId = null;
  ultimoTickChave = null;
  tickFinalTocou = false;
}

function adicionarMarcaNoTimer(dados) {
  if (!el.timerMarks) return;
  const jaExiste = Array.from(el.timerMarks.children).some((no) => no.dataset.id === dados.id);
  if (jaExiste) return;

  const marca = document.createElement('span');
  marca.className = 'timer-mark';
  marca.dataset.id = dados.id;

  const duracaoMs = Math.max(1, duracaoAtual * 1000);
  const posicao = Math.max(3, Math.min(97, (Number(dados.tempoMs) / duracaoMs) * 100));
  marca.style.setProperty('--pos', `${posicao}%`);
  marca.style.setProperty('--stack', String(el.timerMarks.children.length % 2));
  marca.title = `${dados.nome} respondeu em ${dados.tempoSegundos}s`;

  const avatar = criarAvatarGrafico(dados.avatar, 'mark-avatar');
  const tempo = document.createElement('span');
  tempo.className = 'mark-time';
  tempo.textContent = `${dados.tempoSegundos}s`;

  marca.append(avatar, tempo);
  el.timerMarks.appendChild(marca);
}

function destacarOpcoes(
  correta,
  escolha,
  acertou,
  respostas = {},
  maisRapido = null,
  segundoMaisRapido = null
) {
  el.options.querySelectorAll('.option').forEach((botao, indice) => {
    botao.disabled = true;
    botao.classList.remove('correct', 'wrong', 'dimmed');

    if (indice === correta) {
      botao.classList.add('correct');
    } else if (indice === escolha && !acertou) {
      botao.classList.add('wrong');
    } else {
      botao.classList.add('dimmed');
    }

    const anterior = botao.querySelector('.answer-meta');
    if (anterior) anterior.remove();

    const meta = document.createElement('span');
    meta.className = 'answer-meta';
    const avatares = document.createElement('span');
    avatares.className = 'answer-avatars';

    Object.values(respostas)
      .filter((resposta) => resposta.indice === indice)
      .sort((a, b) => (a.ordem || 0) - (b.ordem || 0))
      .forEach((resposta, posicao) => {
        const ehMaisRapido = Boolean(maisRapido && maisRapido.id === resposta.id);
        const ehSegundo = Boolean(
          !ehMaisRapido && segundoMaisRapido && segundoMaisRapido.id === resposta.id
        );
        const chip = document.createElement('span');
        chip.className =
          `answer-avatar${ehMaisRapido ? ' is-fastest' : ''}${ehSegundo ? ' is-second' : ''}`;
        chip.style.animationDelay = `${posicao * 55}ms`;
        chip.title = `${resposta.nome} · ${resposta.tempoSegundos ?? '?'}s · +${resposta.pontos ?? 0} pts${
          ehMaisRapido ? ' · Faster' : ehSegundo ? ' · 2º mais rápido' : ''
        }`;
        chip.appendChild(criarAvatarGrafico(resposta.avatar));

        if (ehMaisRapido || ehSegundo) {
          const selo = document.createElement('span');
          selo.className = 'faster-label';
          selo.textContent = ehMaisRapido ? 'Faster' : 'Second';
          chip.appendChild(selo);
        }

        avatares.appendChild(chip);
      });

    meta.appendChild(avatares);
    if (avatares.children.length) botao.appendChild(meta);
  });
}

function responder(indice) {
  if (respondeu || !pergunta) return;
  respondeu = true;
  indiceEscolhido = indice;

  const botao = el.options.querySelector(`[data-index="${indice}"]`);
  if (botao) botao.classList.add('clicked');

  garantirAudio();
  tocarClique();
  socket.emit('responder', { indice });
  el.options.querySelectorAll('.option').forEach((item) => (item.disabled = true));
}

socket.on('pergunta', (dados) => {
  pergunta = dados;
  respondeu = false;
  indiceEscolhido = -1;
  revelacaoAtual = null;
  ultimoTickChave = null;
  tickFinalTocou = false;

  aplicarTema(dados.tema || 'geral');
  mostrarTela('screen-game');
  el.revealStrip.classList.add('hidden');
  el.phaseBanner.classList.add('hidden');
  el.timerMarks.innerHTML = '';
  el.feedback.classList.add('hidden');
  el.feedback.textContent = '';
  el.revealFastest.innerHTML = '';
  el.revealFastest.classList.add('vazio');

  const modoCaos = Boolean(dados.modoCaos || dados.fase === 'final');
  el.phaseLabel.textContent = modoCaos
    ? `🔥 MODO CAOS · RODADA ${dados.numero}/${dados.total}`
    : `🧠 FASE 1 · RODADA ${dados.numero}/${dados.total}`;

  el.questionCategory.innerHTML = '';
  const icone = document.createElement('span');
  icone.className = 'cat-icon';
  icone.textContent = modoCaos ? '🔥' : ICONES_CATEGORIA[dados.categoria] || '🎯';
  const nomeCategoria = document.createElement('span');
  nomeCategoria.textContent = modoCaos ? `MODO CAOS · ${dados.categoria}` : dados.categoria;
  el.questionCategory.append(icone, nomeCategoria);
  el.questionCategory.classList.toggle('final', modoCaos);

  el.multiplierBadge.textContent = modoCaos ? '🔥 CONHECIMENTOS GERAIS' : '10 PTS POR ACERTO';
  el.multiplierBadge.classList.toggle('caos', modoCaos);
  el.multiplierBadge.classList.toggle('dobra', false);

  el.questionText.textContent = dados.texto;

  el.options.innerHTML = '';
  dados.opcoes.forEach((opcao, indice) => {
    const botao = document.createElement('button');
    botao.type = 'button';
    botao.className = 'option';
    botao.dataset.index = String(indice);

    const letra = document.createElement('span');
    letra.className = 'letter';
    letra.textContent = 'ABCD'[indice];

    const texto = document.createElement('span');
    texto.className = 'option-text';
    texto.textContent = opcao;

    botao.append(letra, texto);
    botao.addEventListener('click', () => responder(indice));
    el.options.appendChild(botao);
  });

  iniciarTimer(dados.duracao);
});

socket.on('revelar', (dados) => {
  pararTimer();
  garantirAudio();
  revelacaoAtual = dados;

  const minha = dados.respostas[socket.id];
  const acertou = Boolean(minha && minha.correto);

  destacarOpcoes(
    dados.respostaCorreta,
    indiceEscolhido,
    acertou,
    dados.respostas,
    dados.maisRapido,
    dados.segundoMaisRapido
  );

  if (minha) {
    el.feedback.textContent = acertou
      ? `🎉 Correto! +${minha.pontos} pts${minha.bonus ? ' (com bônus de velocidade)' : ''} · ${minha.ordem}º a responder`
      : `😕 Incorreto! Você foi o ${minha.ordem}º. A resposta era: ${dados.textoCorreta}`;
    el.feedback.className = 'feedback ' + (acertou ? 'ok' : 'fail');
  } else {
    el.feedback.textContent = `⏰ Tempo esgotado! A resposta era: ${dados.textoCorreta}`;
    el.feedback.className = 'feedback fail';
  }
  el.feedback.classList.remove('hidden');

  el.revealIcon.textContent = ICONES_CATEGORIA[pergunta && pergunta.categoria] || '🎯';
  el.revealEyebrow.textContent = dados.motivo === 'todos' ? 'TODOS RESPONDERAM' : 'FIM DO TEMPO';
  el.revealTitle.textContent = 'Resposta correta';
  el.revealAnswer.textContent = dados.textoCorreta;

  el.revealFastest.innerHTML = '';
  if (dados.maisRapido) {
    el.revealFastest.appendChild(criarAvatarGrafico(dados.maisRapido.avatar, 'fast-avatar'));
    const textoMaisRapido = document.createElement('span');
    textoMaisRapido.textContent = `Faster · ${dados.maisRapido.nome} · +${dados.bonusFaster ?? 5} pts`;
    el.revealFastest.appendChild(textoMaisRapido);

    if (dados.segundoMaisRapido) {
      const separador = document.createElement('span');
      separador.className = 'reveal-fastest-sep';
      separador.textContent = '•';
      el.revealFastest.appendChild(separador);
      el.revealFastest.appendChild(
        criarAvatarGrafico(dados.segundoMaisRapido.avatar, 'fast-avatar')
      );
      const textoSegundo = document.createElement('span');
      textoSegundo.textContent = `2º · ${dados.segundoMaisRapido.nome} · +${dados.bonusSegundo ?? 3} pts`;
      el.revealFastest.appendChild(textoSegundo);
    }

    el.revealFastest.classList.remove('vazio');
  } else {
    el.revealFastest.textContent = 'Ninguém acertou dessa vez';
    el.revealFastest.classList.add('vazio');
  }

  el.revealStrip.classList.remove('hidden');

  if (acertou) tocarAcerto();
  else tocarErro();

  if (estado) renderListaJogadores(el.gamePlayers, estado.jogadores, estado.fase);
});

socket.on('faseFinal', (dados = {}) => {
  pararTimer();
  aplicarTema('caos');
  el.revealStrip.classList.add('hidden');
  el.timerMarks.innerHTML = '';
  if (el.phaseBannerIcon) el.phaseBannerIcon.textContent = '🔥';
  if (el.phaseBannerEyebrow) {
    el.phaseBannerEyebrow.textContent =
      dados.inicio && dados.fim ? `RODADAS ${dados.inicio}–${dados.fim}` : 'RETA FINAL';
  }
  if (el.phaseBannerText) {
    el.phaseBannerText.textContent = `Modo Caos: ${dados.categoria || 'Conhecimentos Gerais'}!`;
  }
  el.phaseBanner.classList.remove('hidden');
});

function renderPodium(ranking) {
  el.podium.innerHTML = '';

  [0, 1, 2].forEach((posicao) => {
    const jogador = ranking[posicao];
    const bloco = document.createElement('div');
    bloco.className = `podium-place ${['first', 'second', 'third'][posicao]}`;

    const medalha = document.createElement('span');
    medalha.className = 'medal';
    medalha.textContent = MEDALHAS[posicao];

    if (jogador) {
      const avatar = document.createElement('span');
      avatar.className = 'p-avatar';
      preencherAvatar(avatar, jogador.avatar);

      const nome = document.createElement('span');
      nome.className = 'p-name';
      nome.textContent = jogador.nome;

      const pontos = document.createElement('span');
      pontos.className = 'p-points';
      pontos.textContent = `${jogador.pontos} pts`;

      bloco.append(medalha, avatar, nome, pontos);
    } else {
      const vazio = document.createElement('span');
      vazio.className = 'p-name muted';
      vazio.textContent = '—';
      bloco.append(medalha, vazio);
    }

    el.podium.appendChild(bloco);
  });

  el.fullRanking.innerHTML = '';
  ranking.forEach((jogador, indice) => {
    const linha = document.createElement('div');
    linha.className = 'rank-row' + (jogador.id === socket.id ? ' is-me' : '');
    linha.style.animationDelay = `${indice * 60}ms`;

    const posicao = document.createElement('span');
    posicao.className = 'position';
    posicao.textContent = `${indice + 1}º`;

    const avatar = document.createElement('span');
    avatar.className = 'r-avatar';
    preencherAvatar(avatar, jogador.avatar);

    const nome = document.createElement('span');
    nome.className = 'r-name';
    nome.textContent = jogador.nome + (jogador.id === socket.id ? ' (você)' : '');

    const pontos = document.createElement('span');
    pontos.className = 'r-points';
    pontos.textContent = `${jogador.pontos} pts`;

    linha.append(posicao, avatar, nome, pontos);
    el.fullRanking.appendChild(linha);
  });
}

socket.on('podium', (dados) => {
  pararTimer();
  aplicarTema('geral');
  el.revealStrip.classList.add('hidden');
  el.phaseBanner.classList.add('hidden');
  el.timerMarks.innerHTML = '';
  renderPodium(dados.ranking);
  mostrarTela('screen-podium');
  iniciarConfetes();
});

socket.on('voltarAoLobby', entrarNaTelaDeSala);

renderCategoriasHome();
atualizarChipPerfil();
abrirPerfil(false);
if (perfilSalvo) mostrarTela('screen-home');
atualizarBotaoSom();
atualizarStatusConexao(socket.connected);
aplicarTema(perfilSalvo ? temaEscolhido : 'geral');
