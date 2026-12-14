import { ANIMATION_DURATION, END_MODAL_DELAY } from './constants.js';
import {
  $,
  getSides,
  createGame,
  showScreen,
  readNumber,
  setResult,
  setChoicesEnabled,
  updateHud,
  startAnimation,
  stopAnimation,
  showChoices,
  resetArena,
  getRandomAiChoice,
  getOutcome,
  applyOutcome,
  isMatchOver,
  recordMatch,
  renderStats,
  clearStats
} from './functions.js';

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