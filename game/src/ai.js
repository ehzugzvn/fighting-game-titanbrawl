// The CPU opponent: it walks into range, blocks sometimes, strikes when it
// can reach, grabs up close and fires its special the moment its meter fills.
// `opts` tunes it: aggression 0 never attacks (a sitting target for the KO
// shot), 1 is a full fight. All decisions come from the match's seeded RNG,
// so a staged fight replays identically every time.
import { blankInput } from './input.js';
import { isActionable, isAttacking } from './fighter.js';

/**
 * One step of CPU input for `me` against `foe`.
 * @param {object} m the match (for its seeded rng)
 * @param {object} opts { aggression: 0..1, reaction: seconds between decisions }
 */
export function aiInput(m, me, foe, opts) {
  const rng = m.rng;
  const aggression = opts && opts.aggression !== undefined ? opts.aggression : 0.8;
  const input = blankInput();
  if (me.state === 'ko' || me.state === 'win') return input;
  if (!isActionable(me) || isAttacking(me)) return input;

  const dist = Math.abs(foe.x - me.x);
  const toward = foe.x > me.x;
  const foeAttacking = isAttacking(foe) && foe.moveT < foe.move.startup + foe.move.active;

  // Decide fresh only every few steps, so the CPU looks deliberate, not twitchy.
  if (me.aiClock === undefined) me.aiClock = 0;
  if (me.aiThink === undefined) me.aiThink = 0;
  me.aiClock -= 1 / 60;
  if (me.aiClock <= 0) {
    me.aiClock = 0.12 + rng() * 0.15;
    me.aiThink = rng();
  }
  const think = me.aiThink;

  // A special the moment the meter is full: the flashiest thing the CPU does.
  if (me.meter >= 100 && rng() < 0.5) {
    input.specialPressed = true;
    input.special = true;
    return input;
  }

  // Block a threatening attack some of the time, more often when hurt.
  const blockChance = me.hp < 35 ? 0.45 : 0.25;
  if (foeAttacking && dist < 260 && think < blockChance) {
    if (toward) input.left = true; else input.right = true;
    return input;
  }

  // Close the distance.
  const reach = me.arch.jab.range + 40;
  if (dist > reach) {
    if (toward) input.right = true; else input.left = true;
    // A hop over a low hazard crash, or a dash-in now and then.
    if (think > 0.92 && me.onGround && rng() < 0.3) {
      input.jumpPressed = true;
      input.jump = true;
    }
    return input;
  }

  // In range: strike, grab up close, or back off briefly after a whiff.
  if (aggression <= 0) return input;
  if (dist < me.arch.grabRange + 30 && think > 0.72 && rng() < aggression) {
    input.grabPressed = true;
    input.grab = true;
    return input;
  }
  if (think < 0.75 * aggression) {
    input.attackPressed = true;
    input.attack = true;
    return input;
  }
  if (think > 0.9 && me.onGround) {
    if (toward) input.left = true; else input.right = true;
  }
  return input;
}

/** A CPU that only walks toward the foe and never attacks: a docile target. */
export function docileInput(m, me, foe) {
  const input = blankInput();
  const dist = Math.abs(foe.x - me.x);
  if (dist > 120) {
    if (foe.x > me.x) input.right = true; else input.left = true;
  }
  return input;
}
