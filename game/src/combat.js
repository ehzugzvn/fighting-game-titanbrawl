// The match: two fighters, a hazard, particles, the round clock and the KO.
// This file owns what happens when attacks land — damage, block, grab, meter
// and the falling obelisk — and steps the whole match forward one fixed step.
import { BANNER, FIELD, HAZARD, ROUNDS_TO_WIN, ROUND_TIME } from './config.js';
import { attackBox, createFighter, hurtBox, knockOut, ST_BLOCK, ST_BLOCKSTUN, ST_GRAB, ST_GRABBED, ST_HIT, ST_KO, ST_SPECIAL, updateFighter, winPose } from './fighter.js';
import { createRandom, range } from './random.js';

export const SCREEN_FIGHT = 'fight';
export const SCREEN_TITLE = 'title';
export const SCREEN_OVER = 'over';

function boxesOverlap(a, b) {
  return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
}

/** A fresh match: striker on the left, grappler on the right, obelisk mid-arena. */
export function createMatch(seed) {
  const rng = createRandom(seed);
  return {
    rng,
    seed,
    screen: SCREEN_TITLE,
    mode: 'cpu',
    p1: createFighter('striker', 380, 1),
    p2: createFighter('grappler', 900, -1),
    hazard: { hp: HAZARD.hp, state: 'standing', fallT: 0, fallDir: 1, angle: 0, respawnT: 0 },
    particles: [],
    sparks: [],
    shockwaves: [],
    floaters: [],
    round: 1,
    timer: ROUND_TIME,
    phase: 'intro',
    phaseT: 0,
    banner: '',
    hitstop: 0,
    slowmo: 0,
    shakeT: 0,
    shakeMag: 0,
    koWinner: null,
    matchWinner: null,
    time: 0,
  };
}

/** Reset the fighters and the hazard for a new round, keeping the score. */
export function resetRound(m) {
  const w1 = m.p1.roundsWon;
  const w2 = m.p2.roundsWon;
  m.p1 = createFighter('striker', 380, 1);
  m.p2 = createFighter('grappler', 900, -1);
  m.p1.roundsWon = w1;
  m.p2.roundsWon = w2;
  m.hazard = { hp: HAZARD.hp, state: 'standing', fallT: 0, fallDir: 1, angle: 0, respawnT: 0 };
  m.timer = ROUND_TIME;
  m.phase = 'intro';
  m.phaseT = 0;
  m.banner = `ROUND ${m.round}`;
  m.hitstop = 0;
  m.slowmo = 0;
  m.koWinner = null;
}

/** A burst of sparks at a point: the visible proof a hit landed. */
export function addSparks(m, x, y, count, color) {
  for (let i = 0; i < count; i += 1) {
    const a = m.rng() * Math.PI * 2;
    const sp = range(m.rng, 120, 520);
    m.sparks.push({
      x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 80,
      life: range(m.rng, 0.12, 0.3), maxLife: 0.3, size: range(m.rng, 3, 9), color: color || '#ffe066',
    });
  }
}

/** Stone debris from the falling obelisk. */
export function addDebris(m, x, y, count) {
  for (let i = 0; i < count; i += 1) {
    m.particles.push({
      x: x + range(m.rng, -30, 30), y: y + range(m.rng, -120, 0),
      vx: range(m.rng, -260, 260), vy: range(m.rng, -420, -40),
      life: range(m.rng, 0.5, 1.1), maxLife: 1.1, size: range(m.rng, 6, 16),
      color: ['#8a6f4d', '#6b543a', '#a8895f'][Math.floor(m.rng() * 3)],
      rot: range(m.rng, 0, Math.PI), vr: range(m.rng, -9, 9), shape: 'rock',
    });
  }
}

/** Floating damage text that drifts up and fades. */
export function addFloater(m, x, y, text, color) {
  m.floaters.push({ x, y, text, color: color || '#fff3e0', life: 0.9, maxLife: 0.9 });
}

function shake(m, mag, seconds) {
  m.shakeT = Math.max(m.shakeT, seconds);
  m.shakeMag = Math.max(m.shakeMag, mag);
}

/** Damage a fighter: blocked hits chip, clean hits stun and launch. */
export function damageFighter(m, target, amount, knock, hitstun, blocked, dir) {
  if (target.state === ST_KO) return;
  if (blocked) {
    target.hp = Math.max(1, target.hp - Math.max(1, Math.round(amount * 0.12)));
    target.state = ST_BLOCKSTUN;
    target.stateT = 0;
    target.stunTime = 0.22;
    target.vx = dir * 140;
    target.meter = Math.min(100, target.meter + 4);
    addSparks(m, target.x + dir * -target.width / 2, target.y - target.height * 0.6, 5, '#9fd8ff');
    return;
  }
  if (target.armor) {
    addFloater(m, target.x, target.y - target.height - 18, 'ARMOR', '#ffb03a');
    return;
  }
  target.hp -= amount;
  target.flashT = 0.18;
  target.meter = Math.min(100, target.meter + 6);
  target.state = ST_HIT;
  target.stateT = 0;
  target.stunTime = hitstun;
  target.vx = dir * knock;
  target.move = null;
  addSparks(m, target.x - dir * target.width / 2, target.y - target.height * 0.62, 12, '#ffe066');
  addFloater(m, target.x, target.y - target.height - 14, `-${amount}`, '#ffd23f');
  if (target.hp <= 0) {
    target.hp = 0;
    knockOut(target, dir);
    onKnockout(m, target);
  }
}

/** A KO freezes the moment: slow motion, then the round is decided. */
function onKnockout(m, loser) {
  const winner = loser === m.p1 ? m.p2 : m.p1;
  m.koWinner = winner;
  m.phase = 'ko';
  m.phaseT = 0;
  m.banner = 'K.O.!';
  m.slowmo = 1.5;
  m.hitstop = 0;
  shake(m, 16, 0.5);
  addSparks(m, loser.x, loser.y - 90, 26, '#ffe066');
  addDebris(m, loser.x, loser.y - 60, 10);
  winner.roundsWon += 1;
}

/** Resolve one attacker's active hitbox against the defender and the hazard. */
function resolveAttack(m, attacker, defender) {
  const box = attackBox(attacker);
  if (!box || attacker.attackHasHit && attacker.moveHits >= (attacker.move.hits || 1)) return;
  const multi = attacker.move.hits || 1;

  // The Titan Slam is a shockwave: it hits a grounded foe anywhere in range.
  if (attacker.state === ST_SPECIAL && attacker.archKey === 'grappler') {
    if (attacker.moveT >= attacker.move.startup && attacker.moveHits < 1) {
      const dist = Math.abs(defender.x - attacker.x);
      if (dist < attacker.move.range && defender.onGround && defender.state !== ST_KO) {
        attacker.moveHits = 1;
        attacker.attackHasHit = true;
        const blocked = defender.blocking || defender.state === ST_BLOCK;
        damageFighter(m, defender, attacker.move.damage, attacker.move.knock, attacker.move.hitstun, blocked, defender.x > attacker.x ? 1 : -1);
        m.shockwaves.push({ x: attacker.x, y: FIELD.groundY, r: 20, maxR: attacker.move.range, life: 0.45, maxLife: 0.45 });
        shake(m, 14, 0.4);
        m.hitstop = 0.1;
      }
    }
    return;
  }

  // A normal strike: one hit per move, or one hit per rush pass.
  if (attacker.state === ST_SPECIAL && attacker.archKey === 'striker') {
    if (attacker.moveHits < multi && boxesOverlap(box, hurtBox(defender))) {
      attacker.moveHits += 1;
      const blocked = defender.blocking || defender.state === ST_BLOCK;
      damageFighter(m, defender, attacker.move.damage, attacker.move.knock, attacker.move.hitstun, blocked, attacker.facing);
      attacker.meter = Math.min(100, attacker.meter + attacker.move.meter);
      m.hitstop = 0.05;
      shake(m, 6, 0.15);
      if (attacker.moveHits >= multi) attacker.attackHasHit = true;
    }
    return;
  }

  if (!attacker.attackHasHit && boxesOverlap(box, hurtBox(defender))) {
    attacker.attackHasHit = true;
    const blocked = defender.blocking || defender.state === ST_BLOCK;
    damageFighter(m, defender, attacker.move.damage, attacker.move.knock, attacker.move.hitstun, blocked, attacker.facing);
    attacker.meter = Math.min(100, attacker.meter + attacker.move.meter);
    m.hitstop = attacker.move.damage >= 13 ? 0.11 : 0.06;
    shake(m, attacker.move.damage >= 13 ? 10 : 5, 0.2);
  }

  // Strikes can also smash the obelisk.
  if (!attacker.attackHasHit && m.hazard.state === 'standing') {
    const hb = { x: HAZARD.x - HAZARD.width / 2, y: FIELD.groundY - HAZARD.height, w: HAZARD.width, h: HAZARD.height };
    if (boxesOverlap(box, hb)) {
      attacker.attackHasHit = true;
      hitHazard(m, attacker.move.damage, attacker.facing);
      addSparks(m, HAZARD.x, FIELD.groundY - HAZARD.height * 0.6, 8, '#d8c49a');
      m.hitstop = 0.05;
    }
  }
}

/** A grab catches a close, unblocked opponent and throws them. */
function resolveGrab(m, attacker, defender) {
  if (attacker.state !== ST_GRAB || attacker.stateT > 0.16 || attacker.attackHasHit) return;
  const dist = Math.abs(defender.x - attacker.x);
  if (dist < attacker.arch.grabRange + defender.width / 2 && defender.onGround && defender.state !== ST_KO) {
    if (defender.blocking || defender.state === ST_BLOCK) {
      addFloater(m, defender.x, defender.y - defender.height - 14, 'BLOCKED', '#9fd8ff');
      attacker.attackHasHit = true;
      return;
    }
    attacker.attackHasHit = true;
    defender.state = ST_GRABBED;
    defender.stateT = 0;
    defender.hp = Math.max(0, defender.hp - attacker.arch.grabDamage);
    defender.flashT = 0.2;
    addFloater(m, defender.x, defender.y - defender.height - 14, `GRAB -${attacker.arch.grabDamage}`, '#ff9e4f');
    addSparks(m, defender.x, defender.y - defender.height * 0.5, 10, '#ff9e4f');
    shake(m, 8, 0.25);
    m.hitstop = 0.08;
    if (defender.hp <= 0) {
      defender.hp = 0;
      knockOut(defender, attacker.facing);
      onKnockout(m, defender);
    } else {
      defender.vx = attacker.facing * 420;
    }
  }
}

/** Damage the obelisk; at zero it topples toward the side it was hit from. */
export function hitHazard(m, damage, dir) {
  if (m.hazard.state !== 'standing') return;
  m.hazard.hp -= damage;
  if (m.hazard.hp <= 0) {
    m.hazard.state = 'falling';
    m.hazard.fallT = 0;
    m.hazard.fallDir = dir;
    addDebris(m, HAZARD.x, FIELD.groundY - HAZARD.height, 8);
  }
}

/** Advance the obelisk: fall, crash, hurt anyone under it, then lie there. */
function updateHazard(m, dt) {
  const hz = m.hazard;
  if (hz.state === 'falling') {
    hz.fallT += dt;
    hz.angle = (hz.fallT / HAZARD.fallSeconds) * (Math.PI / 2) * hz.fallDir;
    if (hz.fallT >= HAZARD.fallSeconds) {
      hz.state = 'fallen';
      hz.angle = (Math.PI / 2) * hz.fallDir;
      const impactX = HAZARD.x + hz.fallDir * HAZARD.height * 0.85;
      addDebris(m, impactX, FIELD.groundY, 22);
      addSparks(m, impactX, FIELD.groundY - 30, 14, '#d8c49a');
      shake(m, 12, 0.35);
      m.hitstop = 0.09;
      for (const f of [m.p1, m.p2]) {
        if (f.state !== ST_KO && Math.abs(f.x - impactX) < HAZARD.impactRadius && f.onGround) {
          damageFighter(m, f, HAZARD.impactDamage, 380, 0.55, false, f.x > impactX ? 1 : -1);
          addFloater(m, f.x, f.y - f.height - 14, 'HAZARD!', '#ff9e4f');
        }
      }
    }
  }
}

/** Advance particles, sparks, shockwaves and floating text one step. */
function updateEffects(m, dt) {
  const stepList = (list, fn) => {
    for (let i = list.length - 1; i >= 0; i -= 1) {
      if (!fn(list[i], dt)) list.splice(i, 1);
    }
  };
  stepList(m.sparks, (s) => {
    s.life -= dt;
    s.x += s.vx * dt;
    s.y += s.vy * dt;
    s.vy += 900 * dt;
    return s.life > 0;
  });
  stepList(m.particles, (p) => {
    p.life -= dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vy += 1500 * dt;
    p.rot += p.vr * dt;
    if (p.y > FIELD.groundY) { p.y = FIELD.groundY; p.vy = 0; p.vx *= 0.8; }
    return p.life > 0;
  });
  stepList(m.shockwaves, (w) => {
    w.life -= dt;
    w.r += (w.maxR - w.r) * dt * 14;
    return w.life > 0;
  });
  stepList(m.floaters, (fl) => {
    fl.life -= dt;
    fl.y -= 42 * dt;
    return fl.life > 0;
  });
  if (m.shakeT > 0) m.shakeT -= dt;
  if (m.shakeT <= 0) m.shakeMag = 0;
}

/** One fixed step of the match from both players' inputs. */
export function stepMatch(m, in1, in2, dt) {
  m.time += dt;

  if (m.phase === 'intro') {
    m.phaseT += dt;
    if (m.phaseT > BANNER.round) {
      m.phase = 'fight';
      m.phaseT = 0;
      m.banner = 'FIGHT!';
    }
    updateEffects(m, dt);
    return;
  }

  if (m.phase === 'ko') {
    m.phaseT += dt;
    if (m.slowmo > 0) m.slowmo -= dt;
    const scale = m.slowmo > 0 ? 0.25 : 1;
    updateFighter(m.p1, blank, m.p2, dt * scale);
    updateFighter(m.p2, blank, m.p1, dt * scale);
    updateEffects(m, dt * scale);
    if (m.phaseT > BANNER.ko) {
      endRound(m);
    }
    return;
  }

  if (m.phase === 'over') {
    m.phaseT += dt;
    updateEffects(m, dt);
    return;
  }

  // Fight phase: hitstop freezes the world briefly after a heavy hit.
  if (m.hitstop > 0) {
    m.hitstop -= dt;
    updateEffects(m, dt);
    return;
  }

  m.timer -= dt;
  if (m.timer <= 0) {
    m.timer = 0;
    const winner = m.p1.hp === m.p2.hp ? null : (m.p1.hp > m.p2.hp ? m.p1 : m.p2);
    if (winner === null) {
      // A draw replays the round with the score unchanged.
      m.round += 1;
      resetRound(m);
    } else {
      const loser = winner === m.p1 ? m.p2 : m.p1;
      loser.hp = 0;
      knockOut(loser, winner.facing);
      onKnockout(m, loser);
    }
    return;
  }

  updateFighter(m.p1, in1, m.p2, dt);
  updateFighter(m.p2, in2, m.p1, dt);
  resolveAttack(m, m.p1, m.p2);
  resolveAttack(m, m.p2, m.p1);
  resolveGrab(m, m.p1, m.p2);
  resolveGrab(m, m.p2, m.p1);
  updateHazard(m, dt);
  updateEffects(m, dt);
}

/** After a KO: next round, or the match is over and the winner poses. */
function endRound(m) {
  if (m.koWinner && m.koWinner.roundsWon >= ROUNDS_TO_WIN) {
    m.phase = 'over';
    m.phaseT = 0;
    m.matchWinner = m.koWinner;
    m.banner = `${m.koWinner.name} WINS!`;
    winPose(m.koWinner);
    return;
  }
  m.round += 1;
  resetRound(m);
}

/** A blank input, shared so the KO slow-mo step needs no keyboard. */
const blank = {
  left: false, right: false, jump: false, crouch: false,
  attack: false, special: false, grab: false,
  attackPressed: false, specialPressed: false, grabPressed: false, jumpPressed: false,
};
