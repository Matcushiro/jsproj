export const CHOICES = ['rock', 'scissors', 'paper'];

export const CHOICE_NAMES = {
  rock: 'Камень',
  scissors: 'Ножницы',
  paper: 'Бумага'
};

export const CHOICE_IMAGES = {
  rock: 'images/rock.png',
  scissors: 'images/scissors.png',
  paper: 'images/paper.png'
};

export const BEATS = {
  rock: 'scissors',
  scissors: 'paper',
  paper: 'rock'
};

export const ANIMATION_DURATION = 3000;
export const END_MODAL_DELAY = 1500;
export const STORAGE_KEY = 'rps_stats';
export const MAX_HISTORY = 50;