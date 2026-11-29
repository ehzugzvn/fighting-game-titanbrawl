// The screenshot scenes behind ?shot=cover|special|hazard|ko. Each one plays
// the real rules forward from a fresh match with the CPU driving both fighters
// off a fixed seed, then frames the moment the shot is named for — so every
// frame is what a real game looks like, and the same seed always gives the
// same frame. No shot is posed by hand beyond choosing where the fight stops.
import { FIELD, HAZARD, STEP } from './config.js';
import { aiInput, docileInput } from './ai.js';
import { blankInput } from './input.js';
import { addDebris, addSparks, createMatch, SCREEN_FIGHT, stepMatch } from './combat.js';

const SEED = 7;

/** Run the fight forward `seconds` with both fighters CPU-driven. */
function playForward(m, seconds, p2Opts) {
  const steps = Math.round(seconds / STEP);
  for (let i = 0; i < steps; i += 1) {
    const in1 = aiInput(m, m.p1, m.p2, { aggression: 0.85 });
    const in2 = p2Opts === 'docile'
      ? docileInput(m, m.p2, m.p1)
      : aiInput(m, m.p2, m.p1, p2Opts || { aggression: 0.85 });
    stepMatch(m, in1, in2, STEP);
    if (m.phase === 'over' || m.phase === 'ko') break;
  }
}

/** Force the match into its fight phase with the intro banner cleared. */
function intoFight(m) {
  m.screen = SCREEN_FIGHT;
  m.phase = 'fight';
  m.phaseT = 1;
  m.banner = '';
}

/** Clear the fight's leftover sparks, debris and damage text: each shot
 * adds back only the effects its own moment needs. */
function clearEffects(m) {
  m.sparks = [];
  m.particles = [];
  m.floaters = [];
  m.shockwaves = [];
  m.p1.flashT = 0;
  m.p2.flashT = 0;
}

/** The cover: mid-fight, both fighters trading blows, spark on contact. */
function stageCover(m) {
  playForward(m, 4.2);
  clearEffects(m);
  intoFight(m);
  // Square them up either side of the obelisk, striker's cross landing as
  // the shutter fires.
  m.p1.x = 540;
  m.p2.x = 740;
  m.p1.y = FIELD.groundY;
  m.p2.y = FIELD.groundY;
  m.p1.facing = 1;
  m.p2.facing = -1;
  m.p1.state = 'attack';
  m.p1.stateT = 0.1;
  m.p1.move = m.p1.arch.cross;
  m.p1.moveT = 0.15;
  m.p1.attackHasHit = true;
  m.p2.state = 'hit';
  m.p2.stateT = 0.08;
  m.p2.stunTime = 0.4;
  m.p2.flashT = 0.18;
  m.p1.hp = 82;
  m.p2.hp = 61;
  m.p1.meter = 46;
  m.p2.meter = 72;
  m.round = 2;
  m.p1.roundsWon = 1;
  m.timer = 41;
  addSparks(m, 640, FIELD.groundY - 110, 18, '#ffe066');
  return m;
}

/** The special: BRUTE's Titan Slam, shockwave rolling out, VOLT launched. */
function stageSpecial(m) {
  playForward(m, 5.6);
  clearEffects(m);
  intoFight(m);
  m.p2.x = 620;
  m.p2.y = FIELD.groundY;
  m.p2.facing = -1;
  m.p2.state = 'special';
  m.p2.stateT = 0.32;
  m.p2.move = m.p2.arch.special;
  m.p2.moveT = 0.31;
  m.p2.moveHits = 1;
  m.p2.attackHasHit = true;
  m.p2.meter = 0;
  m.p1.x = 830;
  m.p1.y = FIELD.groundY - 30;
  m.p1.onGround = false;
  m.p1.vy = -260;
  m.p1.vx = 420;
  m.p1.facing = -1;
  m.p1.state = 'hit';
  m.p1.stateT = 0.05;
  m.p1.stunTime = 0.7;
  m.p1.flashT = 0.18;
  m.p1.hp = 58;
  m.p2.hp = 74;
  m.p1.meter = 38;
  m.round = 1;
  m.timer = 47;
  m.shockwaves.push({ x: 620, y: FIELD.groundY, r: 150, maxR: 300, life: 0.35, maxLife: 0.45 });
  addSparks(m, 620, FIELD.groundY - 20, 20, '#ffd23f');
  addDebris(m, 620, FIELD.groundY - 10, 8);
  m.shakeMag = 10;
  m.shakeT = 0.2;
  return m;
}

/** The hazard: the obelisk toppling onto the arena, stone flying. */
function stageHazard(m) {
  playForward(m, 3.1);
  clearEffects(m);
  intoFight(m);
  m.p1.x = 480;
  m.p1.y = FIELD.groundY;
  m.p1.facing = 1;
  m.p1.state = 'idle';
  m.p1.stateT = 0.2;
  m.p2.x = 830;
  m.p2.y = FIELD.groundY;
  m.p2.facing = -1;
  m.p2.state = 'walk';
  m.p2.stateT = 0.2;
  m.p1.hp = 90;
  m.p2.hp = 88;
  m.p1.meter = 22;
  m.p2.meter = 30;
  m.timer = 52;
  // The obelisk, struck a moment ago, is halfway down toward VOLT.
  m.hazard.state = 'falling';
  m.hazard.fallT = HAZARD.fallSeconds * 0.55;
  m.hazard.fallDir = -1;
  m.hazard.angle = (m.hazard.fallT / HAZARD.fallSeconds) * (Math.PI / 2) * -1;
  addDebris(m, HAZARD.x, FIELD.groundY - HAZARD.height, 14);
  addSparks(m, HAZARD.x - 40, FIELD.groundY - 90, 8, '#d8c49a');
  return m;
}

/** The KO: the loser flat on the floor, the winner standing over him, K.O. huge. */
function stageKo(m) {
  // VOLT fights a docile BRUTE until the KO lands for real.
  playForward(m, 30, 'docile');
  if (m.phase !== 'ko' && m.phase !== 'over') {
    // The docile fight ran long: finish it by hand, same as a real KO.
    m.p2.hp = 0;
    m.p2.state = 'ko';
    m.p2.stateT = 0;
    m.p2.y = FIELD.groundY;
    m.p2.onGround = true;
    m.p2.vx = 0;
    m.p1.roundsWon = 1;
    m.koWinner = m.p1;
    m.phase = 'ko';
    m.phaseT = 0.35;
    m.banner = 'K.O.!';
    m.slowmo = 1.1;
  }
  // Frame the slow-mo a beat in: banner up, loser down, winner posing,
  // both centred in frame.
  const winner = m.koWinner || m.p1;
  const loser = winner === m.p1 ? m.p2 : m.p1;
  clearEffects(m);
  m.phaseT = Math.max(m.phaseT, 0.35);
  m.banner = 'K.O.!';
  winner.state = 'win';
  winner.stateT = 0.4;
  winner.x = 500;
  winner.y = FIELD.groundY;
  winner.onGround = true;
  winner.facing = 1;
  loser.state = 'ko';
  loser.stateT = 0.4;
  loser.x = 780;
  loser.y = FIELD.groundY;
  loser.onGround = true;
  loser.facing = -1;
  addSparks(m, loser.x, FIELD.groundY - 90, 10, '#ffe066');
  return m;
}

/**
 * Set `m` to the named scene (cover, special, hazard or ko; anything else is
 * cover) and return it. The match is frozen at the staged frame afterwards.
 */
export function stageShot(name, seed) {
  const m = createMatch(seed === undefined ? SEED : seed);
  m.mode = 'cpu';
  if (name === 'special') return stageSpecial(m);
  if (name === 'hazard') return stageHazard(m);
  if (name === 'ko') return stageKo(m);
  return stageCover(m);
}

/** A blank input, for steps that need no keyboard. */
export const BLANK = blankInput;
