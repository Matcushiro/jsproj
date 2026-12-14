// ===================== КОНСТАНТЫ =====================

// Соответствие номеру: 1 — камень, 2 — ножницы, 3 — бумага
const CHOICES = ['rock', 'scissors', 'paper'];

const CHOICE_NAMES = {
  rock: 'Камень',
  scissors: 'Ножницы',
  paper: 'Бумага'
};

const CHOICE_IMAGES = {
  rock: 'assets/images/rock.png',
  scissors: 'assets/images/scissors.png',
  paper: 'assets/images/paper.png'
};

// Что побеждает что
const BEATS = {
  rock: 'scissors',
  scissors: 'paper',
  paper: 'rock'
};

const ANIMATION_DURATION = 3000; // длительность анимации, мс
const END_MODAL_DELAY = 1500;    // задержка перед окном конца матча, мс
const STORAGE_KEY = 'rps_stats';
const MAX_HISTORY = 50;

// ===================== ЭЛЕМЕНТЫ =====================

const $ = (id) => document.getElementById(id);

const sides = {
  player: {
    fist: $('player-fist'),
    choice: $('player-choice')
  },
  ai: {
    fist: $('ai-fist'),
    choice: $('ai-choice')
  }
};

// ===================== СОСТОЯНИЕ =====================

let game = null;       // текущий матч
let busy = false;      // идёт ли раунд (анимация)
let gameTimer = null;  // таймер анимации/модалки, чтобы его можно было отменить

// ===================== НАВИГАЦИЯ =====================

function showScreen(id) {
  document.querySelectorAll('.screen').forEach(screen => {
    screen.classList.toggle('active', screen.id === id);
  });
}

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

// ===================== НАСТРОЙКИ И СТАРТ МАТЧА =====================

function readNumber(input, min, max) {
  let value = parseInt(input.value, 10);
  if (isNaN(value)) value = min;
  value = Math.min(max, Math.max(min, value));
  input.value = value;
  return value;
}

$('btn-begin').addEventListener('click', () => {
  const targetPoints = readNumber($('target-points'), 1, 20);
  const roundsPerPoint = readNumber($('rounds-per-point'), 1, 9);
  startMatch(targetPoints, roundsPerPoint);
});

function startMatch(targetPoints, roundsPerPoint) {
  game = {
    targetPoints,
    roundsPerPoint,
    playerPoints: 0,
    aiPoints: 0,
    gameNumber: 1,       // номер текущей «игры» (очка)
    gameRounds: 0,       // сыгранных раундов в текущей «игре»
    gameWinsPlayer: 0,   // побед игрока в текущей «игре»
    gameWinsAI: 0        // побед соперника в текущей «игре»
  };

  busy = false;
  $('target-label').textContent = targetPoints;
  resetArena();
  setResult('Сделайте выбор!');
  updateHud();
  setChoicesEnabled(true);
  showScreen('game-screen');
}

// ===================== ИГРОВОЙ ПРОЦЕСС =====================

document.querySelectorAll('.choice-btn').forEach(btn => {
  btn.addEventListener('click', () => playRound(btn.dataset.choice));
});

function playRound(playerChoice) {
  if (busy || !game) return;

  busy = true;
  setChoicesEnabled(false);
  setResult('Бросаем...');
  startAnimation();

  gameTimer = setTimeout(() => {
    stopAnimation();

    const aiChoice = getRandomAiChoice();
    showChoices(playerChoice, aiChoice);

    const outcome = getOutcome(playerChoice, aiChoice);
    const matchOver = applyOutcome(outcome);

    busy = false;

    if (matchOver) {
      endMatch();
    } else {
      setChoicesEnabled(true);
    }
  }, ANIMATION_DURATION);
}

// Случайный выбор соперника: число от 1 до 3
function getRandomAiChoice() {
  const number = Math.floor(Math.random() * 3) + 1;
  return CHOICES[number - 1];
}

// Результат раунда с точки зрения игрока: 'win' | 'lose' | 'draw'
function getOutcome(player, ai) {
  if (player === ai) return 'draw';
  return BEATS[player] === ai ? 'win' : 'lose';
}

// Обновляет счёт и проверяет окончание «игры» и матча.
// Возвращает true, если матч закончен.
function applyOutcome(outcome) {
  const stats = loadStats();
  let message;

  game.gameRounds++;

  if (outcome === 'win') {
    game.gameWinsPlayer++;
    stats.roundsWon++;
    message = 'Вы выиграли раунд!';
  } else if (outcome === 'lose') {
    game.gameWinsAI++;
    stats.roundsLost++;
    message = 'Соперник выиграл раунд!';
  } else {
    stats.roundsDrawn++;
    message = 'Ничья в раунде!';
  }

  saveStats(stats);

  // «Игра» (очко) заканчивается, когда сыграны все раунды и есть лидер
  if (game.gameRounds >= game.roundsPerPoint && game.gameWinsPlayer !== game.gameWinsAI) {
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
  } else if (game.gameRounds >= game.roundsPerPoint) {
    message += ' Ничья по раундам, играем дополнительный раунд!';
  }

  setResult(message);
  updateHud();

  return game.playerPoints >= game.targetPoints || game.aiPoints >= game.targetPoints;
}

// ===================== АНИМАЦИЯ И ОТОБРАЖЕНИЕ =====================

function startAnimation() {
  Object.values(sides).forEach(({ fist, choice }) => {
    choice.classList.add('hidden');
    fist.classList.remove('hidden');
    fist.classList.add('shaking');
  });
}

function stopAnimation() {
  Object.values(sides).forEach(({ fist }) => {
    fist.classList.remove('shaking');
  });
}

function showChoices(playerChoice, aiChoice) {
  sides.player.choice.src = CHOICE_IMAGES[playerChoice];
  sides.player.choice.alt = CHOICE_NAMES[playerChoice];

  sides.ai.choice.src = CHOICE_IMAGES[aiChoice];
  sides.ai.choice.alt = CHOICE_NAMES[aiChoice];

  Object.values(sides).forEach(({ fist, choice }) => {
    fist.classList.add('hidden');
    choice.classList.remove('hidden');
  });
}

function resetArena() {
  Object.values(sides).forEach(({ fist, choice }) => {
    fist.classList.remove('hidden', 'shaking');
    choice.classList.add('hidden');
  });
}

function setResult(text) {
  $('result-text').textContent = text;
}

function setChoicesEnabled(enabled) {
  document.querySelectorAll('.choice-btn').forEach(btn => {
    btn.disabled = !enabled;
  });
}

function updateHud() {
  $('player-points').textContent = game.playerPoints;
  $('ai-points').textContent = game.aiPoints;
  $('game-info').textContent =
    `Игра ${game.gameNumber} · раунд ${game.gameRounds} из ${game.roundsPerPoint} · ` +
    `счёт в игре ${game.gameWinsPlayer}:${game.gameWinsAI}`;
}

// ===================== КОНЕЦ МАТЧА =====================

function endMatch() {
  const playerWon = game.playerPoints > game.aiPoints;
  const finalScore = `${game.playerPoints}:${game.aiPoints}`;

  // Сохраняем матч в статистику
  const stats = loadStats();
  stats.matchesPlayed++;
  if (playerWon) {
    stats.matchesWon++;
  } else {
    stats.matchesLost++;
  }

  stats.history.unshift({
    date: new Date().toLocaleString('ru-RU'),
    result: playerWon ? 'Победа' : 'Поражение',
    score: finalScore,
    target: game.targetPoints
  });
  stats.history = stats.history.slice(0, MAX_HISTORY);
  saveStats(stats);

  setChoicesEnabled(false);

  gameTimer = setTimeout(() => {
    $('end-title').textContent = playerWon ? '🏆 Вы победили!' : '😢 Вы проиграли';
    $('end-text').textContent = `Итоговый счёт: ${finalScore}`;
    $('end-modal').classList.remove('hidden');
  }, END_MODAL_DELAY);
}

$('btn-end-menu').addEventListener('click', () => {
  $('end-modal').classList.add('hidden');
  game = null;
  showScreen('menu-screen');
});

// ===================== ВЫХОД ИЗ МАТЧА =====================

$('btn-exit').addEventListener('click', () => {
  if (!confirm('Выйти в меню? Текущий матч не будет засчитан в статистику.')) return;

  clearTimeout(gameTimer);
  busy = false;
  game = null;
  $('end-modal').classList.add('hidden');
  showScreen('menu-screen');
});

// ===================== СТАТИСТИКА =====================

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
    return { ...defaults, ...JSON.parse(localStorage.getItem(STORAGE_KEY)) };
  } catch (error) {
    return defaults;
  }
}

function saveStats(stats) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(stats));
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

$('btn-clear-stats').addEventListener('click', () => {
  if (confirm('Очистить всю статистику?')) {
    localStorage.removeItem(STORAGE_KEY);
    renderStats();
  }
});