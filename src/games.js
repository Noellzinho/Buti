// Jogos e estado por conversa (um Map por jogo, chave = id do chat).
// Nenhum banco de dados: tudo fica na memória e some quando o bot reinicia.
const { QUESTIONS } = require('./quiz');
const { FLAGS } = require('./flags');
const { ANAGRAMA_WORDS } = require('./anagrama');

const MENU_TEXT = `🤖 *Bot de utilidades — menu*

*Jogos*
!velha bot — jogo da velha contra mim
!velha 2 — jogo da velha para 2 pessoas no mesmo chat
!velha 1-9 — faz uma jogada (ex: !velha 5)
!velha sair — encerra a partida
!forca — forca em português (!forca a para chutar uma letra)
!quiz — quiz de perguntas (responda A, B, C ou D)
!adivinha — adivinhe o número de 1 a 100
!ppt pedra — pedra, papel ou tesoura contra mim
!adedonha — adedonha: eu sorteio a letra, você manda as respostas
!bandeira — acerte o país pela bandeira
!anagrama — descubra a palavra embaralhada

Digite !menu ou !ajuda para ver isso de novo.`;

function createGameState() {
  return {
    velha: new Map(),
    forca: new Map(),
    adivinha: new Map(),
    quiz: new Map(),
    adedonha: new Map(),
    bandeira: new Map(),
    anagrama: new Map()
  };
}

function normalize(text) {
  return (text || '')
    .normalize('NFD').replace(/[̀-ͯ]/g, '')
    .toLowerCase().trim();
}

function pick(arr) {
  return arr[Math.floor(Math.random() * arr.length)];
}

function shuffle(arr) {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

// ---------------------------------------------------------------- velha
const WIN_LINES = [
  [0, 1, 2], [3, 4, 5], [6, 7, 8],
  [0, 3, 6], [1, 4, 7], [2, 5, 8],
  [0, 4, 8], [2, 4, 6]
];

function renderVelha(board) {
  const c = board.map((v, i) => (v === null ? String(i + 1) : v));
  return `${c[0]} | ${c[1]} | ${c[2]}\n---------\n${c[3]} | ${c[4]} | ${c[5]}\n---------\n${c[6]} | ${c[7]} | ${c[8]}`;
}

function velhaWinner(board) {
  for (const [a, b, c] of WIN_LINES) {
    if (board[a] && board[a] === board[b] && board[a] === board[c]) return board[a];
  }
  return null;
}

function botVelhaMove(board) {
  const empty = board.map((v, i) => (v === null ? i : -1)).filter((i) => i >= 0);
  // 1) Ganhar, se der. 2) Bloquear o jogador. 3) Centro, canto, resto.
  for (const mark of ['O', 'X']) {
    for (const i of empty) {
      board[i] = mark;
      const win = velhaWinner(board) === mark;
      board[i] = null;
      if (win) return i;
    }
  }
  if (board[4] === null) return 4;
  const corners = [0, 2, 6, 8].filter((i) => board[i] === null);
  if (corners.length) return pick(corners);
  return pick(empty);
}

function handleVelha(state, jid, sender, arg) {
  const a = normalize(arg);
  if (a === 'sair') {
    state.velha.delete(jid);
    return 'Partida de velha encerrada. Digite !velha bot ou !velha 2 para começar outra.';
  }
  if (a === 'bot' || a === '2' || a === 'dois') {
    const mode = a === 'bot' ? 'bot' : '2p';
    state.velha.set(jid, {
      board: Array(9).fill(null),
      mode,
      turn: 'X',
      players: { X: sender, O: mode === 'bot' ? 'bot' : null }
    });
    const intro = mode === 'bot'
      ? 'Você é o X e começa. Jogue com !velha 1 a !velha 9.'
      : 'Jogo para 2 pessoas! O primeiro jogador é o X. Jogue com !velha 1 a !velha 9.\nO segundo jogador que jogar vira o O.';
    return `⭕❌ *Jogo da velha*\n\n${renderVelha(Array(9).fill(null))}\n\n${intro}`;
  }
  const game = state.velha.get(jid);
  if (!game) return 'Não tem partida rolando. Comece com !velha bot (contra mim) ou !velha 2 (2 pessoas).';
  const pos = parseInt(a, 10);
  if (!pos || pos < 1 || pos > 9) return 'Jogada inválida. Use !velha e um número de 1 a 9. Ex: !velha 5';
  const idx = pos - 1;
  if (game.board[idx] !== null) return 'Essa casa já está ocupada. Escolha outra.';
  if (game.mode === '2p') {
    if (!game.players.O && sender !== game.players.X) game.players.O = sender;
    const mark = game.turn;
    if (mark === 'X' && sender !== game.players.X) return 'Agora é a vez do O. Espere sua vez.';
    if (mark === 'O' && game.players.O && sender !== game.players.O) return 'Agora é a vez do X. Espere sua vez.';
    game.board[idx] = mark;
  } else {
    if (game.turn !== 'X') return 'Calma, ainda é a minha vez.';
    game.board[idx] = 'X';
  }
  let winner = velhaWinner(game.board);
  if (winner || !game.board.includes(null)) {
    const boardText = renderVelha(game.board);
    state.velha.delete(jid);
    if (winner) {
      const who = game.mode === 'bot' ? (winner === 'X' ? 'Você ganhou! 🎉' : 'Eu ganhei! 😎') : `O jogador ${winner} ganhou! 🎉`;
      return `${boardText}\n\n${who}`;
    }
    return `${boardText}\n\nDeu velha! Empate. 🤝`;
  }
  if (game.mode === 'bot') {
    const botIdx = botVelhaMove(game.board);
    game.board[botIdx] = 'O';
    winner = velhaWinner(game.board);
    const boardText = renderVelha(game.board);
    if (winner || !game.board.includes(null)) {
      state.velha.delete(jid);
      if (winner) return `${boardText}\n\nEu ganhei! 😎\nDigite !velha bot para revanche.`;
      return `${boardText}\n\nDeu velha! Empate. 🤝`;
    }
    return `${boardText}\n\nSua vez! Jogue com !velha 1 a !velha 9.`;
  }
  game.turn = game.turn === 'X' ? 'O' : 'X';
  return `${renderVelha(game.board)}\n\nVez do ${game.turn}.`;
}

// ---------------------------------------------------------------- forca
const FORCA_WORDS = [
  { word: 'banana', hint: 'fruta amarela' },
  { word: 'futebol', hint: 'esporte com bola' },
  { word: 'guitarra', hint: 'instrumento musical' },
  { word: 'praia', hint: 'lugar com mar e areia' },
  { word: 'cachorro', hint: 'animal de estimação' },
  { word: 'computador', hint: 'máquina para trabalhar e jogar' },
  { word: 'chocolate', hint: 'doce feito de cacau' },
  { word: 'avião', hint: 'meio de transporte que voa' },
  { word: 'biblioteca', hint: 'lugar cheio de livros' },
  { word: 'telescópio', hint: 'serve para ver as estrelas' },
  { word: 'montanha', hint: 'lugar alto, com pico' },
  { word: 'elefante', hint: 'animal grande, com tromba' },
  { word: 'pizza', hint: 'comida redonda, com queijo' },
  { word: 'violão', hint: 'instrumento de cordas' },
  { word: 'cinema', hint: 'lugar para ver filmes' },
  { word: 'geladeira', hint: 'eletrodoméstico que esfria' },
  { word: 'bicicleta', hint: 'tem duas rodas e pedais' },
  { word: 'escola', hint: 'lugar onde se aprende' },
  { word: 'telefone', hint: 'serve para ligar' },
  { word: 'janela', hint: 'abertura na parede, com vidro' },
  { word: 'manga', hint: 'história em quadrinhos japonesa' },
  { word: 'anime', hint: 'desenho animado japonês' },
  { word: 'espada', hint: 'arma com lâmina' },
  { word: 'dragao', hint: 'criatura que cospe fogo' },
  { word: 'castelo', hint: 'morada de reis' },
  { word: 'tesouro', hint: 'riqueza escondida' },
  { word: 'pirata', hint: 'navega e caça tesouro' },
  { word: 'mago', hint: 'faz mágica' },
  { word: 'floresta', hint: 'lugar cheio de árvores' },
  { word: 'oceano', hint: 'mar muito grande' },
  { word: 'vulcao', hint: 'montanha que solta lava' },
  { word: 'arcoiris', hint: 'aparece no céu depois da chuva' },
  { word: 'abelha', hint: 'inseto que faz mel' },
  { word: 'borboleta', hint: 'inseto com asas coloridas' },
  { word: 'girassol', hint: 'flor que segue o sol' },
  { word: 'relampago', hint: 'luz no céu na tempestade' },
  { word: 'trovao', hint: 'barulho da tempestade' },
  { word: 'foguete', hint: 'vai para o espaço' },
  { word: 'astronauta', hint: 'viaja pelo espaço' },
  { word: 'planeta', hint: 'a Terra é um deles' },
  { word: 'lua', hint: 'satélite da Terra' },
  { word: 'estrela', hint: 'brilha no céu à noite' },
  { word: 'cometa', hint: 'bola de gelo que cruza o céu' },
  { word: 'dinossauro', hint: 'animal gigante extinto' },
  { word: 'abacaxi', hint: 'fruta com coroa' },
  { word: 'melancia', hint: 'fruta grande e verde por fora' },
  { word: 'morango', hint: 'fruta vermelha pequena' },
  { word: 'laranja', hint: 'fruta que faz suco' },
  { word: 'cenoura', hint: 'legume laranja que coelho come' },
  { word: 'batata', hint: 'legume que vira batata frita' },
  { word: 'arroz', hint: 'grão branco do almoço' },
  { word: 'feijao', hint: 'grão que vai com arroz' },
  { word: 'gato', hint: 'animal que mia' },
  { word: 'leao', hint: 'rei da selva' },
  { word: 'tigre', hint: 'felino listrado' },
  { word: 'zebra', hint: 'animal branco e preto' },
  { word: 'girafa', hint: 'animal de pescoço comprido' },
  { word: 'macaco', hint: 'animal que vive em árvore' },
  { word: 'cobra', hint: 'réptil sem pernas' },
  { word: 'tubarao', hint: 'peixe grande com dentes' },
  { word: 'baleia', hint: 'maior animal do mar' },
  { word: 'polvo', hint: 'animal marinho com oito braços' },
  { word: 'martelo', hint: 'ferramenta para pregar' },
  { word: 'chave', hint: 'abre portas' },
  { word: 'porta', hint: 'serve para entrar e sair' },
  { word: 'cadeira', hint: 'móvel para sentar' },
  { word: 'mesa', hint: 'móvel para comer' },
  { word: 'cama', hint: 'móvel para dormir' },
  { word: 'espelho', hint: 'reflete a imagem' },
  { word: 'relogio', hint: 'mostra as horas' },
  { word: 'livro', hint: 'cheio de histórias' },
  { word: 'caneta', hint: 'serve para escrever' },
  { word: 'lapis', hint: 'serve para desenhar e escrever' },
  { word: 'mochila', hint: 'carrega o material da escola' },
  { word: 'sapato', hint: 'calçado para os pés' },
  { word: 'camisa', hint: 'roupa de cima' },
  { word: 'chapeu', hint: 'acessório para a cabeça' },
  { word: 'oculos', hint: 'ajuda a enxergar' },
  { word: 'anel', hint: 'joia que vai no dedo' },
  { word: 'brinco', hint: 'joia que vai na orelha' },
];

const FORCA_DRAW = [
  '  +---+\n  |   |\n      |\n      |\n      |\n      |',
  '  +---+\n  |   |\n  O   |\n      |\n      |\n      |',
  '  +---+\n  |   |\n  O   |\n  |   |\n      |\n      |',
  '  +---+\n  |   |\n  O   |\n /|   |\n      |\n      |',
  '  +---+\n  |   |\n  O   |\n /|\\  |\n      |\n      |',
  '  +---+\n  |   |\n  O   |\n /|\\  |\n /    |\n      |',
  '  +---+\n  |   |\n  O   |\n /|\\  |\n / \\  |\n      |'
];

function renderForca(game) {
  const shown = [...game.word].map((ch) => (game.guessed.has(ch) ? ch : '_')).join(' ');
  return `${FORCA_DRAW[game.errors]}\n\nPalavra: ${shown}\nDica: ${game.hint}\nLetras tentadas: ${[...game.guessed].join(', ') || 'nenhuma'}\nErros: ${game.errors} de ${game.maxErrors}`;
}

function handleForca(state, jid, arg) {
  const a = normalize(arg);
  if (a === 'sair') {
    state.forca.delete(jid);
    return 'Jogo da forca encerrado.';
  }
  if (!state.forca.has(jid)) {
    if (!a) {
      const chosen = pick(FORCA_WORDS);
      state.forca.set(jid, { word: normalize(chosen.word), hint: chosen.hint, guessed: new Set(), errors: 0, maxErrors: 6 });
      return `🪢 *Forca*\n\n${renderForca(state.forca.get(jid))}\n\nChute uma letra com !forca e a letra. Ex: !forca a`;
    }
    return 'Não tem forca rolando. Digite !forca para começar.';
  }
  const game = state.forca.get(jid);
  if (!a) return renderForca(game);
  // Chute da palavra inteira
  if (a.length > 1) {
    if (a === game.word) {
      state.forca.delete(jid);
      return `🎉 Acertou! A palavra era *${game.word}*.\nDigite !forca para jogar de novo.`;
    }
    game.errors += 1;
  } else {
    if (game.guessed.has(a)) return `Você já tentou a letra "${a}".\n\n${renderForca(game)}`;
    game.guessed.add(a);
    if (!game.word.includes(a)) game.errors += 1;
  }
  const solved = [...game.word].every((ch) => game.guessed.has(ch));
  if (solved) {
    state.forca.delete(jid);
    return `🎉 Parabéns! Você acertou a palavra: *${game.word}*.\nDigite !forca para jogar de novo.`;
  }
  if (game.errors >= game.maxErrors) {
    state.forca.delete(jid);
    return `${FORCA_DRAW[game.errors]}\n\nFim de jogo! A palavra era *${game.word}*.\nDigite !forca para tentar de novo.`;
  }
  return renderForca(game);
}

// ---------------------------------------------------------------- quiz
function quizQuestionText(game) {
  const q = QUESTIONS[game.current];
  const letters = ['A', 'B', 'C', 'D'];
  const options = q.options.map((o, i) => `${letters[i]}) ${o}`).join('\n');
  return `❓ *Quiz* (${game.total + 1}ª pergunta — ${q.category})\n\n${q.q}\n\n${options}\n\nResponda com A, B, C ou D.\n!quiz sair para encerrar.`;
}

function handleQuiz(state, jid, arg) {
  const a = normalize(arg);
  if (a === 'sair') {
    const game = state.quiz.get(jid);
    state.quiz.delete(jid);
    return game ? `Quiz encerrado. Placar: ${game.score} acerto(s) em ${game.total} pergunta(s).` : 'Não tinha quiz rolando.';
  }
  if (a === 'placar') {
    const game = state.quiz.get(jid);
    return game ? `Placar do quiz: ${game.score} acerto(s) em ${game.total} pergunta(s).` : 'Não tem quiz rolando. Digite !quiz para começar.';
  }
  if (!state.quiz.has(jid)) {
    const order = shuffle(QUESTIONS.map((_, i) => i));
    const game = { order, pos: 0, current: order[0], score: 0, total: 0 };
    state.quiz.set(jid, game);
    return quizQuestionText(game);
  }
  const game = state.quiz.get(jid);
  const letter = a.toUpperCase();
  if (!['A', 'B', 'C', 'D'].includes(letter)) return quizQuestionText(game);
  const q = QUESTIONS[game.current];
  game.total += 1;
  const correct = letter === q.answer;
  if (correct) game.score += 1;
  const feedback = correct
    ? '✅ Acertou!'
    : `❌ Errou. A certa era ${q.answer}) ${q.options['ABCD'.indexOf(q.answer)]}.`;
  game.pos += 1;
  if (game.pos >= game.order.length) {
    const score = game.score;
    const total = game.total;
    state.quiz.delete(jid);
    return `${feedback}\n\n🏁 Fim do quiz! Placar final: ${score} de ${total}.\nDigite !quiz para jogar de novo.`;
  }
  game.current = game.order[game.pos];
  return `${feedback} (Placar: ${game.score}/${game.total})\n\n${quizQuestionText(game)}`;
}

// ---------------------------------------------------------------- adivinha
function handleAdivinha(state, jid, arg) {
  const a = normalize(arg);
  if (a === 'sair') {
    state.adivinha.delete(jid);
    return 'Jogo do adivinha encerrado.';
  }
  if (!state.adivinha.has(jid)) {
    state.adivinha.set(jid, { target: Math.floor(Math.random() * 100) + 1, attempts: 0 });
    return '🔢 *Adivinha o número*\n\nPensei num número de 1 a 100. Chute com !adivinha e o número. Ex: !adivinha 42\n!adivinha sair para encerrar.';
  }
  const game = state.adivinha.get(jid);
  const n = parseInt(a, 10);
  if (!n || n < 1 || n > 100) return 'Chute um número de 1 a 100. Ex: !adivinha 42';
  game.attempts += 1;
  if (n === game.target) {
    state.adivinha.delete(jid);
    return `🎉 Acertou! O número era ${game.target}.\nVocê conseguiu em ${game.attempts} tentativa(s).\nDigite !adivinha para jogar de novo.`;
  }
  return n < game.target
    ? `O número é MAIOR que ${n}. Tentativa ${game.attempts}. Tenta de novo!`
    : `O número é MENOR que ${n}. Tentativa ${game.attempts}. Tenta de novo!`;
}

// ---------------------------------------------------------------- ppt
function handlePPT(arg) {
  const a = normalize(arg);
  const choices = { pedra: '🪨 Pedra', papel: '📄 Papel', tesoura: '✂️ Tesoura' };
  if (!choices[a]) return 'Escolha pedra, papel ou tesoura. Ex: !ppt pedra';
  const bot = pick(Object.keys(choices));
  let result;
  if (a === bot) result = 'Empate! 🤝';
  else if ((a === 'pedra' && bot === 'tesoura') || (a === 'papel' && bot === 'pedra') || (a === 'tesoura' && bot === 'papel')) result = 'Você ganhou! 🎉';
  else result = 'Eu ganhei! 😎';
  return `Você: ${choices[a]}\nEu: ${choices[bot]}\n\n${result}`;
}

// ---------------------------------------------------------------- adedonha
const ADEDONHA_CATEGORIES = ['Nome', 'Cidade', 'Animal', 'Objeto', 'Comida'];
const ADEDONHA_LETTERS = 'ABCDEFGHIJLMNOPRSTUV'.split('');

function handleAdedonha(state, jid, rawText) {
  const a = normalize(rawText);
  if (a === 'sair') {
    state.adedonha.delete(jid);
    return 'Adedonha encerrada.';
  }
  if (!state.adedonha.has(jid)) {
    const letter = pick(ADEDONHA_LETTERS);
    state.adedonha.set(jid, { letter });
    return `🛑 *Adedonha*\n\nLetra sorteada: *${letter}*\nCategorias: ${ADEDONHA_CATEGORIES.join(', ')}\n\nMande suas respostas em UMA mensagem, separadas por vírgula, nessa ordem — uma para cada categoria, todas começando com a letra ${letter}.`;
  }
  const game = state.adedonha.get(jid);
  const answers = rawText.split(/[,\n]/).map((s) => s.trim()).filter(Boolean);
  if (answers.length < 2) return 'Mande as respostas separadas por vírgula, uma para cada categoria. Ex: Ana, Aracaju, Arara, Abacaxi, Arroz';
  let score = 0;
  const lines = ADEDONHA_CATEGORIES.map((cat, i) => {
    const ans = answers[i] || '';
    const ok = ans && normalize(ans)[0] === normalize(game.letter)[0];
    if (ok) score += 10;
    return `${ok ? '✅' : '❌'} ${cat}: ${ans || '(sem resposta)'}`;
  });
  state.adedonha.delete(jid);
  return `*Adedonha — letra ${game.letter}*\n\n${lines.join('\n')}\n\nPontuação: *${score} de 50*.\nDigite !adedonha para sortear outra letra.`;
}

// ---------------------------------------------------------------- bandeira
function bandeiraQuestionText(game) {
  return `🏳️ *Acerte a bandeira*\n\n${game.current.emoji}\n\nDe qual país é essa bandeira? Responda com o nome do país.\nPlacar: ${game.score} acerto(s) em ${game.total} rodada(s).\n!bandeira sair para encerrar.`;
}

function handleBandeira(state, jid, arg) {
  const a = normalize(arg);
  if (a === 'sair') {
    const game = state.bandeira.get(jid);
    state.bandeira.delete(jid);
    return game ? `Bandeira encerrada. Placar: ${game.score} acerto(s) em ${game.total} rodada(s).` : 'Não tinha jogo de bandeira rolando.';
  }
  if (a === 'placar') {
    const game = state.bandeira.get(jid);
    return game ? `Placar da bandeira: ${game.score} acerto(s) em ${game.total} rodada(s).` : 'Não tem jogo de bandeira rolando. Digite !bandeira para começar.';
  }
  if (!state.bandeira.has(jid)) {
    const game = { current: pick(FLAGS), score: 0, total: 0 };
    state.bandeira.set(jid, game);
    return bandeiraQuestionText(game);
  }
  const game = state.bandeira.get(jid);
  if (!a) return bandeiraQuestionText(game);
  const guess = normalize(arg);
  const names = [game.current.country, ...game.current.aliases].map(normalize);
  game.total += 1;
  if (names.includes(guess)) {
    game.score += 1;
    game.current = pick(FLAGS);
    return `✅ Acertou! 🎉\n\n${bandeiraQuestionText(game)}`;
  }
  const correct = game.current.country;
  game.current = pick(FLAGS);
  return `❌ Errou. Era *${correct}*.\n\n${bandeiraQuestionText(game)}`;
}

// ---------------------------------------------------------------- anagrama
function scrambleWord(word) {
  // Embaralha as letras garantindo que o resultado seja diferente
  // da palavra original (palavras com letras repetidas podem
  // embaralhar para a mesma forma, então tenta de novo).
  const letters = [...word];
  for (let attempt = 0; attempt < 20; attempt++) {
    const shuffled = shuffle(letters).join('');
    if (shuffled !== word) return shuffled;
  }
  // Último recurso: inverte a palavra (só não funciona se for palíndromo).
  const reversed = [...word].reverse().join('');
  return reversed !== word ? reversed : word.slice(1) + word[0];
}

function anagramaQuestionText(game) {
  return `🔀 *Anagrama*\n\nPalavra embaralhada: *${game.scrambled}*\nDica: ${game.hint}\n\nDescubra a palavra certa e mande ela aqui.\nTentativas: ${game.attempts}\n!anagrama sair para encerrar.`;
}

function handleAnagrama(state, jid, arg) {
  const a = normalize(arg);
  if (a === 'sair') {
    const game = state.anagrama.get(jid);
    state.anagrama.delete(jid);
    return game ? `Anagrama encerrado. A palavra era *${game.word}*.` : 'Não tinha anagrama rolando.';
  }
  if (!state.anagrama.has(jid)) {
    const chosen = pick(ANAGRAMA_WORDS);
    const word = normalize(chosen.word);
    const game = { word, hint: chosen.hint, scrambled: scrambleWord(word), attempts: 0 };
    state.anagrama.set(jid, game);
    return anagramaQuestionText(game);
  }
  const game = state.anagrama.get(jid);
  if (!a) return anagramaQuestionText(game);
  game.attempts += 1;
  if (a === game.word) {
    state.anagrama.delete(jid);
    return `🎉 Acertou! A palavra era *${game.word}*.\nVocê conseguiu em ${game.attempts} tentativa(s).\nDigite !anagrama para jogar de novo.`;
  }
  return `❌ Errou. Tenta de novo!\n\n${anagramaQuestionText(game)}`;
}

// ------------------------------------------------- mensagens sem comando
// Quando um jogo já está rolando, a pessoa pode responder sem o "!"
// (ex: só a letra no quiz, só o número no adivinha).
function handlePlainText(state, jid, text) {
  const t = (text || '').trim();
  if (!t) return null;
  // Respostas curtas primeiro: uma letra só é resposta de quiz/forca,
  // nunca palpite de bandeira (país tem mais de uma letra).
  if (state.quiz.has(jid) && /^[A-Da-d]$/.test(t)) return handleQuiz(state, jid, t);
  if (state.adivinha.has(jid) && /^\d+$/.test(t)) return handleAdivinha(state, jid, t);
  if (state.forca.has(jid) && /^[A-Za-zÀ-ú]$/.test(t)) return handleForca(state, jid, t);
  if (state.bandeira.has(jid) && t.length > 1) return handleBandeira(state, jid, t);
  if (state.adedonha.has(jid) && t.includes(',')) return handleAdedonha(state, jid, t);
  // Anagrama por último: a resposta é uma palavra (>1 letra, sem vírgula),
  // igual à da bandeira. Como a bandeira já foi checada acima, um
  // palpite só cai aqui se não houver bandeira rolando no chat.
  if (state.anagrama.has(jid) && t.length > 1 && !t.includes(',')) return handleAnagrama(state, jid, t);
  return null;
}

module.exports = {
  MENU_TEXT,
  createGameState,
  handleVelha,
  handleForca,
  handleQuiz,
  handleAdivinha,
  handlePPT,
  handleAdedonha,
  handleBandeira,
  handleAnagrama,
  handlePlainText,
  normalize
};
