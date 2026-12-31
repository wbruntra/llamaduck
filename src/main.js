import './style.css';

const maxRoundTime = 2400;
const minRoundTime = 500;
const speedUp = 0.92;

// Every photo in src/img, grouped by the start of its file name.
const files = import.meta.glob('./img/*.jpg', { eager: true, query: '?url', import: 'default' });
const photos = { duck: [], llama: [] };
for (const [path, url] of Object.entries(files)) {
  photos[path.includes('/duck') ? 'duck' : 'llama'].push(url);
}
// Fetch them all up front so rounds don't wait on the network.
Object.values(files).forEach((url) => { new Image().src = url; });

const $ = (selector) => document.querySelector(selector);
const picture = $('#picture');

const decks = { duck: [], llama: [] };
let score = 0;
let best = Number(localStorage.getItem('llamaduck-best')) || 0;
let timeForRound = maxRoundTime;
let timeStart = null; // null until the picture is on screen
let activeAnimal = '';
let round = 0;
let gamePaused = true;

$('#best-display').textContent = best;

// Deal photos like cards, so each one is seen before any repeats.
function draw(animal) {
  const deck = decks[animal];
  if (deck.length === 0) {
    deck.push(...photos[animal]);
    for (let i = deck.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [deck[i], deck[j]] = [deck[j], deck[i]];
    }
  }
  return deck.pop();
}

function startGame() {
  if (!gamePaused) return;
  gamePaused = false;
  score = 0;
  timeForRound = maxRoundTime;
  $('#score-display').textContent = score;
  $('#loser-display').hidden = true;
  $('#splash').hidden = true;
  startRound();
}

async function startRound() {
  const thisRound = ++round;
  timeStart = null;
  activeAnimal = Math.random() > 0.5 ? 'llama' : 'duck';
  picture.src = draw(activeAnimal);
  // Start the clock even if decoding fails, so the game can't get stuck.
  await picture.decode().catch(() => {});
  if (thisRound === round) timeStart = Date.now();
}

function lose(reason) {
  gamePaused = true;
  $('#loser-reason').textContent = `${reason} It was a ${activeAnimal}. Tap START to try again.`;
  $('#loser-display').hidden = false;
}

function choose(choice) {
  if (gamePaused || timeStart === null) return;
  if (choice !== activeAnimal) {
    lose('Wrong!');
    return;
  }
  score++;
  $('#score-display').textContent = score;
  if (score > best) {
    best = score;
    localStorage.setItem('llamaduck-best', best);
    $('#best-display').textContent = best;
  }
  timeForRound = Math.max(minRoundTime, timeForRound * speedUp);
  startRound();
}

function tick() {
  if (gamePaused || timeStart === null) return;
  const left = Math.max(0, 1 - (Date.now() - timeStart) / timeForRound);
  $('#timer-bar').style.width = `${left * 100}%`;
  if (left === 0) lose('Too slow!');
}

$('#start-button').addEventListener('click', startGame);
document.querySelectorAll('.chooser').forEach((button) => {
  // Answer as soon as the finger lands, without waiting for it to lift.
  button.addEventListener('pointerdown', (e) => {
    if (e.button === 0) choose(button.dataset.choice);
  });
  // Keyboard and screen reader presses arrive as clicks with no pointer.
  button.addEventListener('click', (e) => {
    if (e.detail === 0) choose(button.dataset.choice);
  });
});

document.addEventListener('keydown', (e) => {
  // Ignore held-down keys and browser shortcuts such as ctrl+f.
  if (e.repeat || e.ctrlKey || e.metaKey || e.altKey) return;
  const key = e.key.toLowerCase();
  if (key === 'f') choose('duck');
  else if (key === 'j') choose('llama');
  else if (key === 's') startGame();
});

setInterval(tick, 20);
