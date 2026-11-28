import { BISCUITS } from './biscuits.js';
import { createRound, Game } from './game.js';

const $ = selector => document.querySelector(selector);
const game = new Game();
let pairCount = 6;
let round;
let wrongTimer;
let persistentBest = readBest();
let lastFocus;

function readBest() {
  try {
    const value = Number(localStorage.getItem('mad-biscuit:best'));
    return Number.isSafeInteger(value) && value >= 0 ? value : 0;
  } catch { return 0; }
}
function updateStats() {
  $('#score').value = String(game.score);
  $('#streak').value = String(game.streak);
  const newBest = Math.max(persistentBest, game.best);
  if (newBest > persistentBest) {
    persistentBest = newBest;
    try { localStorage.setItem('mad-biscuit:best', String(newBest)); } catch { /* Play still works without storage. */ }
  }
  $('#best').value = String(newBest);
  $('#progress-label').textContent = `${game.matched.size} / ${pairCount} matched`;
  $('#progress-fill').style.width = `${game.matched.size / pairCount * 100}%`;
}
function feedback(message, tone = '') {
  $('#feedback').textContent = message;
  $('#feedback').dataset.tone = tone;
}
function buttonFor(item, side, index) {
  const button = document.createElement('button');
  button.className = `biscuit-button ${side === 'picture' ? 'picture-button' : 'name-button'}`;
  button.dataset.id = item.id;
  button.dataset.side = side;
  button.setAttribute('aria-pressed', 'false');
  if (side === 'picture') {
    button.setAttribute('aria-label', `Biscuit picture ${index + 1}`);
    const img = document.createElement('img');
    img.src = item.image;
    img.alt = '';
    img.width = 512;
    img.height = 512;
    img.draggable = false;
    img.decoding = 'async';
    img.addEventListener('error', () => {
      button.disabled = true;
      button.setAttribute('aria-label', 'Picture unavailable');
      feedback('A picture didn’t load. Check your connection, then start over.', 'wrong');
    }, { once: true });
    button.append(img);
  } else {
    const name = document.createElement('span');
    name.textContent = item.name;
    button.append(name);
  }
  const indicator = document.createElement('span');
  indicator.className = 'button-indicator';
  indicator.setAttribute('aria-hidden', 'true');
  button.append(indicator);
  return button;
}
function newRound() {
  clearTimeout(wrongTimer);
  const previous = round?.names.map(item => item.id) || [];
  round = createRound(BISCUITS, pairCount, previous);
  game.beginRound(round);
  $('#board').style.setProperty('--pairs', pairCount);
  $('#name-row').replaceChildren(...round.names.map((item, index) => buttonFor(item, 'name', index)));
  $('#picture-row').replaceChildren(...round.pictures.map((item, index) => buttonFor(item, 'picture', index)));
  $('#round-label').textContent = `TIN ${game.roundNumber}`;
  $('#next-round').hidden = true;
  feedback('Pick a name and its biscuit. Either side first.');
  updateStats();
}
function syncSelection() {
  for (const button of $('#board').querySelectorAll('button')) {
    const selected = game.selection?.side === button.dataset.side && game.selection.id === button.dataset.id;
    button.classList.toggle('is-selected', Boolean(selected));
    button.setAttribute('aria-pressed', String(Boolean(selected)));
    if (!button.classList.contains('is-matched')) button.querySelector('.button-indicator').textContent = selected ? '•' : '';
  }
}
function pairButton(side, id) { return $('#board').querySelector(`[data-side="${side}"][data-id="${id}"]`); }
function handlePick(event) {
  const button = event.target.closest('.biscuit-button');
  if (!button || button.disabled) return;
  const result = game.select(button.dataset.side, button.dataset.id);
  if (result.type === 'ignored') return;
  syncSelection();
  if (result.type === 'selection') {
    feedback(game.selection ? `Now pick ${game.selection.side === 'name' ? 'the matching biscuit' : 'its name'}.` : 'Pick a name and its biscuit. Either side first.');
    return;
  }
  if (result.type === 'wrong') {
    const buttons = [result.first, result.second].map(({ side, id }) => pairButton(side, id));
    buttons.forEach(element => { element.classList.add('is-wrong'); element.querySelector('.button-indicator').textContent = '×'; });
    feedback('Not quite. Streak reset — have another go.', 'wrong');
    updateStats();
    wrongTimer = setTimeout(() => {
      buttons.forEach(element => { element.classList.remove('is-wrong'); element.querySelector('.button-indicator').textContent = ''; });
      game.unlock();
    }, 650);
    return;
  }
  const item = BISCUITS.find(item => item.id === result.id);
  for (const side of ['name', 'picture']) {
    const matched = pairButton(side, result.id);
    matched.classList.add('is-matched');
    matched.disabled = true;
    matched.querySelector('.button-indicator').textContent = '✓';
    matched.dataset.reveal = item.name;
    matched.setAttribute('aria-label', `${item.name}, matched`);
  }
  updateStats();
  if (result.complete) {
    feedback(`Tin cleared! ${pairCount} lovely matches. Fancy another?`, 'correct');
    $('#next-round').hidden = false;
    $('#next-round').focus({ preventScroll: true });
  } else {
    feedback(`${item.name}. Spot on!${game.streak >= 3 ? ` ${game.streak} in a row.` : ''}`, 'correct');
    // Retain a usable keyboard position after disabling the matched button.
    $(`#${button.dataset.side === 'name' ? 'name' : 'picture'}-row button:not(:disabled)`)?.focus({ preventScroll: true });
  }
}
function start() {
  clearTimeout(wrongTimer);
  Object.assign(game, new Game());
  round = undefined;
  $('#welcome').hidden = true;
  $('#play').hidden = false;
  document.body.classList.add('is-playing');
  newRound();
  $('#name-row button').focus({ preventScroll: true });
  window.scrollTo({ top: 0, behavior: 'instant' });
}
function home() {
  clearTimeout(wrongTimer);
  $('#play').hidden = true;
  $('#welcome').hidden = false;
  document.body.classList.remove('is-playing');
  $('#start').focus({ preventScroll: true });
  window.scrollTo({ top: 0, behavior: 'instant' });
}
$('#tin-size').textContent = BISCUITS.length;
for (const option of document.querySelectorAll('[data-count]')) {
  option.addEventListener('click', () => {
    pairCount = Number(option.dataset.count);
    document.querySelectorAll('[data-count]').forEach(button => button.setAttribute('aria-pressed', String(button === option)));
  });
}
$('#board').addEventListener('click', handlePick);
$('#start').addEventListener('click', start);
for (const id of ['#home', '#game-home']) $(id).addEventListener('click', home);
$('#restart').addEventListener('click', home);
$('#next-round').addEventListener('click', () => { newRound(); $('#name-row button').focus({ preventScroll: true }); });
const help = $('#help-dialog');
for (const id of ['#how-to', '#game-help']) $(id).addEventListener('click', () => { lastFocus = document.activeElement; help.showModal(); });
for (const id of ['#close-help', '#got-it']) $(id).addEventListener('click', () => help.close());
help.addEventListener('close', () => lastFocus?.focus({ preventScroll: true }));
help.addEventListener('click', event => {
  const rect = help.getBoundingClientRect();
  if (event.target === help && (event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom)) help.close();
});
