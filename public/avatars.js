/* =========================================================
   quizzi — avatares ilustrados (SVG inline, sem emojis)
   Conjunto fixo de 8 personagens.
   ========================================================= */

(function () {
  const svg = (conteudo) =>
    `<svg viewBox="0 0 64 64" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" focusable="false">${conteudo}</svg>`;

  const LISTA = [
    {
      id: 'urso-disco',
      nome: 'Urso de pelúcia com óculos de discoteca',
      cor: '#FFD166',
      desenho: `
        <circle cx="15" cy="16" r="9" fill="#B9784B" stroke="#1A1A2E" stroke-width="2.5"/>
        <circle cx="49" cy="16" r="9" fill="#B9784B" stroke="#1A1A2E" stroke-width="2.5"/>
        <circle cx="15" cy="16" r="4.2" fill="#F2C49B"/>
        <circle cx="49" cy="16" r="4.2" fill="#F2C49B"/>
        <circle cx="32" cy="34" r="22" fill="#B9784B" stroke="#1A1A2E" stroke-width="2.5"/>
        <circle cx="20" cy="33" r="2" fill="#1A1A2E"/>
        <circle cx="44" cy="33" r="2" fill="#1A1A2E"/>
        <ellipse cx="32" cy="43" rx="12" ry="9" fill="#F2C49B" stroke="#1A1A2E" stroke-width="2.5"/>
        <ellipse cx="32" cy="39" rx="4" ry="3" fill="#1A1A2E"/>
        <path d="M27 45 Q32 49 37 45" fill="none" stroke="#1A1A2E" stroke-width="2.2" stroke-linecap="round"/>
        <rect x="9" y="26" width="19" height="14" rx="5" fill="#70D6FF" stroke="#1A1A2E" stroke-width="2.5"/>
        <rect x="36" y="26" width="19" height="14" rx="5" fill="#FF6B6B" stroke="#1A1A2E" stroke-width="2.5"/>
        <path d="M28 33 H36" fill="none" stroke="#1A1A2E" stroke-width="2.5" stroke-linecap="round"/>
        <circle cx="14" cy="30" r="2.2" fill="#FFFFFF" opacity="0.85"/>
        <circle cx="41" cy="30" r="2.2" fill="#FFFFFF" opacity="0.85"/>
      `
    },
    {
      id: 'alien',
      nome: 'Alienígena verde',
      cor: '#06D6A0',
      desenho: `
        <path d="M32 12 V5" fill="none" stroke="#1A1A2E" stroke-width="2.5" stroke-linecap="round"/>
        <circle cx="32" cy="5" r="3.6" fill="#FFD166" stroke="#1A1A2E" stroke-width="2.5"/>
        <ellipse cx="32" cy="34" rx="20" ry="24" fill="#8CE99A" stroke="#1A1A2E" stroke-width="2.5"/>
        <ellipse cx="23" cy="32" rx="6" ry="9" fill="#1A1A2E" transform="rotate(-12 23 32)"/>
        <ellipse cx="41" cy="32" rx="6" ry="9" fill="#1A1A2E" transform="rotate(12 41 32)"/>
        <circle cx="25" cy="29" r="2" fill="#FFFFFF"/>
        <circle cx="39" cy="29" r="2" fill="#FFFFFF"/>
        <path d="M27 45 Q32 49 37 45" fill="none" stroke="#1A1A2E" stroke-width="2.2" stroke-linecap="round"/>
        <circle cx="14" cy="42" r="3" fill="#70D6FF" opacity="0.7"/>
        <circle cx="50" cy="42" r="3" fill="#70D6FF" opacity="0.7"/>
      `
    },
    {
      id: 'yeti',
      nome: 'Yeti fofo, o pé-grande das neves',
      cor: '#70D6FF',
      desenho: `
        <path d="M18 16 L13 8 M46 16 L51 8 M15 45 L8 50 M49 45 L56 50" fill="none" stroke="#1A1A2E" stroke-width="2.5" stroke-linecap="round"/>
        <path d="M14 40 C10 26 17 12 32 12 C47 12 54 26 50 40 C48 50 40 55 32 55 C24 55 16 50 14 40 Z" fill="#F2F7FF" stroke="#1A1A2E" stroke-width="2.5"/>
        <path d="M20 20 L16 16 M44 20 L48 16 M19 37 L13 36 M45 37 L51 36" fill="none" stroke="#B9D5EA" stroke-width="2.2" stroke-linecap="round"/>
        <path d="M32 18 V26 M28 22 H36" fill="none" stroke="#70D6FF" stroke-width="2.4" stroke-linecap="round"/>
        <circle cx="24" cy="33" r="4.2" fill="#70D6FF" stroke="#1A1A2E" stroke-width="2"/>
        <circle cx="40" cy="33" r="4.2" fill="#70D6FF" stroke="#1A1A2E" stroke-width="2"/>
        <circle cx="25" cy="32" r="1.6" fill="#1A1A2E"/>
        <circle cx="39" cy="32" r="1.6" fill="#1A1A2E"/>
        <path d="M26 44 Q32 49 38 44" fill="none" stroke="#1A1A2E" stroke-width="2.2" stroke-linecap="round"/>
      `
    },
    {
      id: 'cachorro',
      nome: 'Cachorro estilizado',
      cor: '#FFB3A7',
      desenho: `
        <ellipse cx="13" cy="31" rx="7" ry="13" fill="#B9784B" stroke="#1A1A2E" stroke-width="2.5" transform="rotate(-18 13 31)"/>
        <ellipse cx="51" cy="31" rx="7" ry="13" fill="#B9784B" stroke="#1A1A2E" stroke-width="2.5" transform="rotate(18 51 31)"/>
        <ellipse cx="32" cy="36" rx="21" ry="20" fill="#E8A85C" stroke="#1A1A2E" stroke-width="2.5"/>
        <circle cx="24" cy="31" r="2.3" fill="#1A1A2E"/>
        <circle cx="40" cy="31" r="2.3" fill="#1A1A2E"/>
        <ellipse cx="32" cy="43" rx="11" ry="8" fill="#F6D8B8" stroke="#1A1A2E" stroke-width="2.2"/>
        <ellipse cx="32" cy="39" rx="3.6" ry="2.8" fill="#1A1A2E"/>
        <path d="M28 45 Q32 48 36 45" fill="none" stroke="#1A1A2E" stroke-width="2" stroke-linecap="round"/>
        <path d="M29 47 Q32 55 35 47 Z" fill="#EF476F"/>
      `
    },
    {
      id: 'gato',
      nome: 'Gato com fones de ouvido',
      cor: '#FFD166',
      desenho: `
        <path d="M12 25 L14 8 L26 18 Z" fill="#FFB3A7" stroke="#1A1A2E" stroke-width="2.5" stroke-linejoin="round"/>
        <path d="M52 25 L50 8 L38 18 Z" fill="#FFB3A7" stroke="#1A1A2E" stroke-width="2.5" stroke-linejoin="round"/>
        <ellipse cx="32" cy="35" rx="21" ry="20" fill="#FFC9B9" stroke="#1A1A2E" stroke-width="2.5"/>
        <circle cx="24" cy="33" r="2.4" fill="#1A1A2E"/>
        <circle cx="40" cy="33" r="2.4" fill="#1A1A2E"/>
        <path d="M29 41 L35 41 L32 44 Z" fill="#EF476F"/>
        <path d="M30 46 Q32 49 34 46" fill="none" stroke="#1A1A2E" stroke-width="2" stroke-linecap="round"/>
        <path d="M18 42 H7 M18 46 H9 M46 42 H57 M46 46 H55" fill="none" stroke="#1A1A2E" stroke-width="1.8" stroke-linecap="round"/>
        <path d="M11 34 Q32 4 53 34" fill="none" stroke="#1A1A2E" stroke-width="4" stroke-linecap="round"/>
        <rect x="7" y="31" width="10" height="15" rx="4" fill="#70D6FF" stroke="#1A1A2E" stroke-width="2.5"/>
        <rect x="47" y="31" width="10" height="15" rx="4" fill="#70D6FF" stroke="#1A1A2E" stroke-width="2.5"/>
        <circle cx="12" cy="38" r="2" fill="#FFFFFF"/>
        <circle cx="52" cy="38" r="2" fill="#FFFFFF"/>
      `
    },
    {
      id: 'robo',
      nome: 'Robô futurista',
      cor: '#6BCBFF',
      desenho: `
        <path d="M32 16 V9" fill="none" stroke="#1A1A2E" stroke-width="2.5" stroke-linecap="round"/>
        <circle cx="32" cy="7" r="3.6" fill="#FF6B6B" stroke="#1A1A2E" stroke-width="2.5"/>
        <path d="M13 31 H7 M51 31 H57" fill="none" stroke="#1A1A2E" stroke-width="2.5" stroke-linecap="round"/>
        <rect x="12" y="16" width="40" height="37" rx="10" fill="#70D6FF" stroke="#1A1A2E" stroke-width="2.5"/>
        <rect x="18" y="25" width="28" height="14" rx="7" fill="#1A1A2E"/>
        <rect x="21" y="28" width="22" height="8" rx="4" fill="#06D6A0"/>
        <circle cx="27" cy="32" r="2" fill="#FFFFFF" opacity="0.9"/>
        <circle cx="37" cy="32" r="2" fill="#FFFFFF" opacity="0.9"/>
        <rect x="23" y="43" width="18" height="5" rx="2.5" fill="#1A1A2E"/>
        <path d="M26 45.5 H38" stroke="#FFD166" stroke-width="1.5" stroke-linecap="round"/>
        <circle cx="15" cy="44" r="2" fill="#FFD166"/>
        <circle cx="49" cy="44" r="2" fill="#FFD166"/>
      `
    },
    {
      id: 'garota',
      nome: 'Garota cartoon',
      cor: '#EF476F',
      desenho: `
        <path d="M13 42 C9 23 18 10 32 10 C46 10 55 23 51 42 L48 56 H16 Z" fill="#6C4AB6" stroke="#1A1A2E" stroke-width="2.5" stroke-linejoin="round"/>
        <ellipse cx="32" cy="35" rx="17" ry="19" fill="#F1C27D" stroke="#1A1A2E" stroke-width="2.5"/>
        <path d="M15 29 C16 15 25 10 32 10 C42 10 50 18 49 30 C43 23 37 21 32 21 C25 21 19 24 15 29 Z" fill="#6C4AB6"/>
        <circle cx="26" cy="35" r="2.2" fill="#1A1A2E"/>
        <circle cx="38" cy="35" r="2.2" fill="#1A1A2E"/>
        <path d="M28 43 Q32 47 36 43" fill="none" stroke="#1A1A2E" stroke-width="2.2" stroke-linecap="round"/>
        <circle cx="21" cy="40" r="3" fill="#EF476F" opacity="0.55"/>
        <circle cx="43" cy="40" r="3" fill="#EF476F" opacity="0.55"/>
        <path d="M47 17 L55 12 L54 22 Z" fill="#FFD166" stroke="#1A1A2E" stroke-width="2" stroke-linejoin="round"/>
      `
    },
    {
      id: 'garoto',
      nome: 'Garoto cartoon',
      cor: '#FF6B6B',
      desenho: `
        <path d="M11 25 Q32 6 53 25 Z" fill="#EF476F" stroke="#1A1A2E" stroke-width="2.5" stroke-linejoin="round"/>
        <path d="M11 25 H39" fill="none" stroke="#1A1A2E" stroke-width="3" stroke-linecap="round"/>
        <ellipse cx="32" cy="36" rx="17" ry="19" fill="#E8B98C" stroke="#1A1A2E" stroke-width="2.5"/>
        <path d="M16 29 C18 17 25 13 32 13 C40 13 47 18 48 29 C42 24 37 22 32 22 C26 22 20 24 16 29 Z" fill="#2B2B3C"/>
        <circle cx="26" cy="35" r="2.2" fill="#1A1A2E"/>
        <circle cx="38" cy="35" r="2.2" fill="#1A1A2E"/>
        <path d="M28 43 Q32 47 36 43" fill="none" stroke="#1A1A2E" stroke-width="2.2" stroke-linecap="round"/>
        <path d="M24 51 Q32 56 40 51" fill="none" stroke="#1A1A2E" stroke-width="2" stroke-linecap="round"/>
      `
    }
  ];

  const POR_ID = Object.fromEntries(LISTA.map((item) => [item.id, item]));
  const IDS = LISTA.map((item) => item.id);

  function nome(id) {
    return (POR_ID[id] && POR_ID[id].nome) || 'Jogador';
  }

  function cor(id) {
    return (POR_ID[id] && POR_ID[id].cor) || '#FFD166';
  }

  function svgDe(id) {
    const item = POR_ID[id] || LISTA[0];
    return svg(item.desenho);
  }

  window.QuizziAvatares = { LISTA, IDS, nome, cor, svg: svgDe };
})();
