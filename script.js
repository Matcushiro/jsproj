const CHOICES = ['rock', 'scissors', 'paper'];

const CHOICE_NAMES = {
  rock: 'Камень',
  scissors: 'Ножницы',
  paper: 'Бумага'
};

const CHOICE_IMAGES = {
  rock: 'images/rock.png',
  scissors: 'images/scissors.png',
  paper: 'images/paper.png'
};

const BEATS = {
  rock: 'scissors',
  scissors: 'paper',
  paper: 'rock'
};

const ANIMATION_DURATION = 3000;
const END_MODAL_DELAY = 1500;
const STORAGE_KEY = 'rps_stats';
const MAX_HISTORY = 50;

function $(id) {
  return document.getElementById(id);
}

function getSides() {
  return {
    player: {
      fist: $('player-fist'),
      choice: $('player-choice')
    },
    ai: {
      fist: $('ai-fist'),
      choice: $('ai-choice')
    }
  };
}

function showScreen(id) {
  document.querySelectorAll('.screen').forEach(screen => {
    screen.classList.toggle('active', screen.id === id);
  });
}

function readNumber(input, min, max) {
  let value = parseInt(input.value, 10);
  if (isNaN(value)) value = min;
  value = Math.min(max, Math.max(min, value));
  input.value = value;
  return value;
}

function setResult(text) {
  $('result-text').textContent = text;
}

function setChoicesEnabled(enabled) {
  document.querySelectorAll('.choice-btn').forEach(btn => {
    btn.disabled = !enabled;
  });
}

function updateHud(game) {
  $('player-points').textContent = game.playerPoints;
  $('ai-points').textContent = game.aiPoints;
  $('game-info').textContent =
    `Игра ${game.gameNumber} · до ${game.roundsPerPoint} побед · раундов сыграно: ${game.gameRounds} · ` +
    `счёт в игре ${game.gameWinsPlayer}:${game.gameWinsAI}`;
}

//Анимация и поле арены

function startAnimation(sides) {
  Object.values(sides).forEach(({ fist, choice }) => {
    choice.classList.add('hidden');
    fist.classList.remove('hidden');
    fist.classList.add('shaking');
  });
}

function stopAnimation(sides) {
  Object.values(sides).forEach(({ fist }) => {
    fist.classList.remove('shaking');
  });
}

function showChoices(sides, playerChoice, aiChoice) {
  sides.player.choice.src = CHOICE_IMAGES[playerChoice];
  sides.player.choice.alt = CHOICE_NAMES[playerChoice];

  sides.ai.choice.src = CHOICE_IMAGES[aiChoice];
  sides.ai.choice.alt = CHOICE_NAMES[aiChoice];

  Object.values(sides).forEach(({ fist, choice }) => {
    fist.classList.add('hidden');
    choice.classList.remove('hidden');
  });
}

function resetArena(sides) {
  Object.values(sides).forEach(({ fist, choice }) => {
    fist.classList.remove('hidden', 'shaking');
    choice.classList.add('hidden');
  });
}

//Игрулька

function createGame(targetPoints, roundsPerPoint) {
  return {
    targetPoints,
    roundsPerPoint,
    playerPoints: 0,
    aiPoints: 0,
    gameNumber: 1,
    gameRounds: 0,
    gameWinsPlayer: 0,
    gameWinsAI: 0,
    roundStats: { won: 0, lost: 0, drawn: 0 }
  };
}

function getRandomAiChoice() {
  return CHOICES[Math.floor(Math.random() * CHOICES.length)];
}

function getOutcome(player, ai) {
  if (player === ai) return 'draw';
  return BEATS[player] === ai ? 'win' : 'lose';
}

//Меняет объект game и возвращает текст сообщения о раунде
function applyOutcome(game, outcome) {
  let message;

  game.gameRounds++;

  if (outcome === 'win') {
    game.gameWinsPlayer++;
    game.roundStats.won++;
    message = 'Вы выиграли раунд!';
  } else if (outcome === 'lose') {
    game.gameWinsAI++;
    game.roundStats.lost++;
    message = 'Соперник выиграл раунд!';
  } else {
    game.roundStats.drawn++;
    message = 'Ничья в раунде!';
  }

  const gameFinished =
    game.gameWinsPlayer === game.roundsPerPoint ||
    game.gameWinsAI === game.roundsPerPoint;

  if (gameFinished) {
    const playerWonGame = game.gameWinsPlayer > game.gameWinsAI;

    if (playerWonGame) {
      game.playerPoints++;
    } else {
      game.aiPoints++;
    }

    message += ` Игра ${game.gameNumber} завершена, очко получает ${playerWonGame ? 'вы' : 'соперник'}.`;

    game.gameNumber++;
    game.gameRounds = 0;
    game.gameWinsPlayer = 0;
    game.gameWinsAI = 0;
  }

  return message;
}

function isMatchOver(game) {
  return game.playerPoints >= game.targetPoints || game.aiPoints >= game.targetPoints;
}

//Статистика

function loadStats() {
  const defaults = {
    matchesPlayed: 0,
    matchesWon: 0,
    matchesLost: 0,
    roundsWon: 0,
    roundsLost: 0,
    roundsDrawn: 0,
    history: []
  };

  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY));
    return { ...defaults, ...(saved || {}) };
  } catch (error) {
    return defaults;
  }
}

function saveStats(stats) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(stats));
}

//Запись завершенного матча в статистику
function recordMatch(game) {
  const playerWon = game.playerPoints > game.aiPoints;
  const finalScore = `${game.playerPoints}:${game.aiPoints}`;

  const stats = loadStats();
  stats.matchesPlayed++;
  if (playerWon) {
    stats.matchesWon++;
  } else {
    stats.matchesLost++;
  }

  stats.roundsWon += game.roundStats.won;
  stats.roundsLost += game.roundStats.lost;
  stats.roundsDrawn += game.roundStats.drawn;

  stats.history.unshift({
    date: new Date().toLocaleString('ru-RU'),
    result: playerWon ? 'Победа' : 'Поражение',
    score: finalScore,
    target: game.targetPoints
  });
  stats.history = stats.history.slice(0, MAX_HISTORY);

  saveStats(stats);

  return playerWon;
}

function renderStats() {
  const stats = loadStats();

  $('st-matches').textContent = stats.matchesPlayed;
  $('st-wins').textContent = stats.matchesWon;
  $('st-losses').textContent = stats.matchesLost;
  $('st-rounds-won').textContent = stats.roundsWon;
  $('st-rounds-lost').textContent = stats.roundsLost;
  $('st-rounds-draw').textContent = stats.roundsDrawn;

  const tbody = $('history-body');
  tbody.innerHTML = '';

  if (stats.history.length === 0) {
    const tr = document.createElement('tr');
    const td = document.createElement('td');
    td.colSpan = 4;
    td.textContent = 'Матчей пока нет';
    tr.appendChild(td);
    tbody.appendChild(tr);
    return;
  }

  stats.history.forEach(item => {
    const tr = document.createElement('tr');
    [item.date, item.result, item.score, item.target].forEach(value => {
      const td = document.createElement('td');
      td.textContent = value;
      tr.appendChild(td);
    });
    tbody.appendChild(tr);
  });
}

function clearStats() {
  localStorage.removeItem(STORAGE_KEY);
}

const sides = getSides();

let game = null;
let busy = false;
let gameTimer = null;

//Навигация

document.querySelectorAll('[data-action]').forEach(btn => {
  btn.addEventListener('click', () => {
    switch (btn.dataset.action) {
      case 'settings':
        showScreen('settings-screen');
        break;
      case 'stats':
        renderStats();
        showScreen('stats-screen');
        break;
      case 'menu':
        showScreen('menu-screen');
        break;
    }
  });
});

//Старт матча

$('btn-begin').addEventListener('click', () => {
  const targetPoints = readNumber($('target-points'), 1, 20);
  const roundsPerPoint = readNumber($('rounds-per-point'), 1, 9);
  startMatch(targetPoints, roundsPerPoint);
});

function startMatch(targetPoints, roundsPerPoint) {
  clearTimeout(gameTimer);

  game = createGame(targetPoints, roundsPerPoint);
  busy = false;

  $('target-label').textContent = targetPoints;
  resetArena(sides);
  setResult('Сделайте выбор!');
  updateHud(game);
  setChoicesEnabled(true);
  showScreen('game-screen');
}

//Раунд

document.querySelectorAll('.choice-btn').forEach(btn => {
  btn.addEventListener('click', () => playRound(btn.dataset.choice));
});

function playRound(playerChoice) {
  if (busy || !game) return;

  busy = true;
  setChoicesEnabled(false);
  setResult('Бросаем...');
  startAnimation(sides);

  gameTimer = setTimeout(() => {
    stopAnimation(sides);

    const aiChoice = getRandomAiChoice();
    showChoices(sides, playerChoice, aiChoice);

    const outcome = getOutcome(playerChoice, aiChoice);
    const message = applyOutcome(game, outcome);

    setResult(message);
    updateHud(game);

    busy = false;

    if (isMatchOver(game)) {
      endMatch();
    } else {
      setChoicesEnabled(true);
    }
  }, ANIMATION_DURATION);
}

//Завершение матча

function endMatch() {
  const playerWon = recordMatch(game);
  const finalScore = `${game.playerPoints}:${game.aiPoints}`;

  setChoicesEnabled(false);

  gameTimer = setTimeout(() => {
    $('end-title').textContent = playerWon ? '🏆 Вы победили!' : '😢 Вы проиграли';
    $('end-text').textContent = `Итоговый счёт: ${finalScore}`;
    $('end-modal').classList.remove('hidden');
  }, END_MODAL_DELAY);
}

function abortMatch() {
  clearTimeout(gameTimer);
  busy = false;
  game = null;
  $('end-modal').classList.add('hidden');
}

$('btn-end-menu').addEventListener('click', () => {
  $('end-modal').classList.add('hidden');
  game = null;
  showScreen('menu-screen');
});

$('btn-exit').addEventListener('click', () => {
  if (!confirm('Выйти в меню? Текущий матч не будет засчитан в статистику.')) return;

  abortMatch();
  showScreen('menu-screen');
});

//Статистика

$('btn-clear-stats').addEventListener('click', () => {
  if (confirm('Очистить всю статистику?')) {
    clearStats();
    renderStats();
  }
});