// Titan Brawl — the entry point. Wires the keyboard, the fixed-step loop and
// the canvas to the match, and freezes a staged ?shot= frame for screenshots.
import { FIELD, STEP } from './config.js';
import { createMatch, SCREEN_FIGHT, SCREEN_TITLE, stepMatch } from './combat.js';
import { aiInput } from './ai.js';
import { Keyboard, P1_KEYS, P2_KEYS } from './input.js';
import { drawMatch } from './render.js';
import { stageShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusEl = document.getElementById('status');

const params = new URLSearchParams(window.location.search);
const shotName = params.get('shot');
const seedParam = Number(params.get('seed'));
const seed = Number.isFinite(seedParam) ? seedParam : (Date.now() % 2147483647);

/** Fit the fixed 1280x720 stage to the window without stretching it. */
function fitCanvas() {
  const scale = Math.min(window.innerWidth / FIELD.width, window.innerHeight / FIELD.height);
  canvas.width = FIELD.width;
  canvas.height = FIELD.height;
  canvas.style.width = `${Math.floor(FIELD.width * scale)}px`;
  canvas.style.height = `${Math.floor(FIELD.height * scale)}px`;
}
window.addEventListener('resize', fitCanvas);
fitCanvas();

function announce(text) {
  if (statusEl) statusEl.textContent = text;
}

if (shotName) {
  // Screenshot mode: stage the named scene once and hold the frame still.
  const match = stageShot(shotName, seed);
  match.screen = SCREEN_FIGHT;
  drawMatch(ctx, match);
  announce(`Titan Brawl screenshot: ${shotName}`);
} else {
  const keyboard = new Keyboard();
  keyboard.attach();
  const match = createMatch(seed);
  let last = performance.now();
  let acc = 0;
  let enterHeld = false;
  let cHeld = false;

  function frame(now) {
    const elapsed = Math.min(0.1, (now - last) / 1000);
    last = now;
    acc += elapsed;
    let steps = 0;
    while (acc >= STEP && steps < 5) {
      acc -= STEP;
      steps += 1;
      stepFrame();
      keyboard.endStep();
    }
    if (steps === 5) acc = 0;
    // The title screen idles the clock so its crowd keeps bobbing.
    if (match.screen === SCREEN_TITLE) match.time += elapsed;
    drawMatch(ctx, match);
    requestAnimationFrame(frame);
  }

  function stepFrame() {
    // Held or just-pressed: a quick tap must still register between steps.
    const enter = keyboard.held.has('Enter') || keyboard.pressed.has('Enter');
    const c = keyboard.held.has('KeyC') || keyboard.pressed.has('KeyC');
    if (match.screen === SCREEN_TITLE) {
      if (enter && !enterHeld) {
        match.screen = SCREEN_FIGHT;
        match.mode = 'versus';
        match.phase = 'intro';
        match.phaseT = 0;
        match.banner = 'ROUND 1';
        announce('Titan Brawl: two players. Round 1.');
      } else if (c && !cHeld) {
        match.screen = SCREEN_FIGHT;
        match.mode = 'cpu';
        match.phase = 'intro';
        match.phaseT = 0;
        match.banner = 'ROUND 1';
        announce('Titan Brawl: you against the CPU. Round 1.');
      }
      enterHeld = enter;
      cHeld = c;
      return;
    }
    if (match.phase === 'over') {
      if (enter && !enterHeld) {
        const fresh = createMatch(Date.now() % 2147483647);
        fresh.screen = SCREEN_FIGHT;
        fresh.mode = match.mode;
        fresh.phase = 'intro';
        fresh.phaseT = 0;
        fresh.banner = 'ROUND 1';
        Object.assign(match, fresh);
        announce('Titan Brawl: rematch. Round 1.');
      }
      enterHeld = enter;
      cHeld = c;
      return;
    }
    enterHeld = enter;
    cHeld = c;
    const in1 = keyboard.read(P1_KEYS);
    const in2 = match.mode === 'cpu'
      ? aiInput(match, match.p2, match.p1, { aggression: 0.8 })
      : keyboard.read(P2_KEYS);
    stepMatch(match, in1, in2, STEP);
    if (match.phase === 'ko') announce('K.O.!');
  }

  announce('Titan Brawl: two-player fighting. Press Enter for two players, C for CPU.');
  requestAnimationFrame(frame);
}
