// One fighter: body, archetype, state machine and move set. This file owns
// how a fighter moves and what its attacks are; combat.js owns what happens
// when those attacks land.
import { ARCHETYPES, FIELD, GRAVITY } from './config.js';

/** The states a fighter can be in. */
export const ST_IDLE = 'idle';
export const ST_WALK = 'walk';
export const ST_JUMP = 'jump';
export const ST_CROUCH = 'crouch';
export const ST_BLOCK = 'block';
export const ST_ATTACK = 'attack';
export const ST_SPECIAL = 'special';
export const ST_GRAB = 'grab';
export const ST_HIT = 'hit';
export const ST_BLOCKSTUN = 'blockstun';
export const ST_GRABBED = 'grabbed';
export const ST_KO = 'ko';
export const ST_WIN = 'win';

/** A fresh fighter standing on the arena floor, facing the given direction. */
export function createFighter(archKey, x, facing) {
  const arch = ARCHETYPES[archKey];
  return {
    archKey,
    arch,
    name: arch.name,
    x,
    y: FIELD.groundY,
    vx: 0,
    vy: 0,
    facing,
    width: arch.width,
    height: arch.height,
    hp: arch.hp,
    maxHp: arch.hp,
    meter: 0,
    roundsWon: 0,
    state: ST_IDLE,
    stateT: 0,
    move: null,
    moveT: 0,
    moveHits: 0,
    attackHasHit: false,
    onGround: true,
    blocking: false,
    crouching: false,
    flashT: 0,
    walkPhase: 0,
    dashT: 0,
    armor: false,
  };
}

/** Is the fighter free to take a new action this step? */
export function isActionable(f) {
  return f.state === ST_IDLE || f.state === ST_WALK || f.state === ST_CROUCH || f.state === ST_BLOCK || f.state === ST_JUMP;
}

/** Is the fighter in the middle of an attack or special? */
export function isAttacking(f) {
  return (f.state === ST_ATTACK || f.state === ST_SPECIAL) && f.move !== null;
}

/** Start a normal move (jab or cross). Returns false when it cannot start. */
export function startMove(f, move) {
  if (!isActionable(f)) return false;
  f.state = ST_ATTACK;
  f.stateT = 0;
  f.move = move;
  f.moveT = 0;
  f.moveHits = 0;
  f.attackHasHit = false;
  f.vx = 0;
  return true;
}

/** Start the archetype special; costs the full meter. Returns false when it cannot start. */
export function startSpecial(f) {
  if (!isActionable(f) || f.meter < f.arch.special.cost) return false;
  f.meter -= f.arch.special.cost;
  f.state = ST_SPECIAL;
  f.stateT = 0;
  f.move = f.arch.special;
  f.moveT = 0;
  f.moveHits = 0;
  f.attackHasHit = false;
  f.vx = 0;
  return true;
}

/** Start a grab attempt: a short lunge that catches a close opponent. */
export function startGrab(f) {
  if (!isActionable(f) || !f.onGround) return false;
  f.state = ST_GRAB;
  f.stateT = 0;
  f.move = null;
  f.moveT = 0;
  f.vx = f.facing * 260;
  return true;
}

/** The body box the fighter occupies right now (crouching halves it). */
export function hurtBox(f) {
  const h = f.state === ST_CROUCH || f.state === ST_BLOCK ? f.height * 0.62 : f.height;
  return { x: f.x - f.width / 2, y: f.y - h, w: f.width, h };
}

/** The attack box while a move is in its active window, else null. */
export function attackBox(f) {
  if (!isAttacking(f) || !f.move) return null;
  const m = f.move;
  if (f.moveT < m.startup || f.moveT > m.startup + m.active) return null;
  const reach = f.state === ST_SPECIAL && f.archKey === 'grappler' ? m.range : m.range;
  const front = f.facing > 0 ? f.x + f.width / 2 - 6 : f.x - f.width / 2 + 6 - reach;
  const top = f.y - f.height * 0.72;
  return { x: front, y: top, w: reach, h: f.height * 0.42 };
}

/** True when the fighter is holding away from the opponent while grounded. */
export function wantsBlock(f, input, foe) {
  if (!f.onGround) return false;
  const away = foe.x > f.x ? input.left : input.right;
  return away || (input.crouch && away);
}
// Movement and physics for one fighter: walk, dash, jump, crouch, block and
// the timers that carry a fighter out of each state. Hit resolution lives in
// combat.js; this file only moves bodies around.

/** Advance one fighter one fixed step from its input. */
export function updateFighter(f, input, foe, dt) {
  f.stateT += dt;
  if (f.move) f.moveT += dt;
  if (f.flashT > 0) f.flashT -= dt;
  if (f.dashT > 0) f.dashT -= dt;

  // Timed states end on their own clock.
  if (f.state === ST_HIT || f.state === ST_BLOCKSTUN || f.state === ST_GRABBED) {
    if (f.state === ST_GRABBED && f.stateT > 0.55) { f.state = ST_IDLE; f.stateT = 0; }
    else if (f.state !== ST_GRABBED && f.stateT > (f.stunTime || 0.3)) { f.state = ST_IDLE; f.stateT = 0; }
  }
  if (f.state === ST_KO || f.state === ST_WIN) {
    // A knocked-out body still falls to the floor; a winner just stands.
    if (f.state === ST_KO) {
      f.vy += GRAVITY * dt;
      f.x += f.vx * dt;
      f.y += f.vy * dt;
      if (f.y >= FIELD.groundY) {
        f.y = FIELD.groundY;
        f.vy = 0;
        f.vx = 0;
        f.onGround = true;
      }
    }
    return;
  }

  // An attack or special ends when its whole window (startup + active +
  // recovery) has played out.
  if ((f.state === ST_ATTACK || f.state === ST_SPECIAL) && f.move) {
    const total = f.move.startup + f.move.active + f.move.recovery;
    if (f.state === ST_SPECIAL && f.archKey === 'striker') {
      // Volt Rush carries the striker forward while it is active.
      if (f.moveT >= f.move.startup && f.moveT <= f.move.startup + f.move.active) f.vx = f.facing * 620;
      else f.vx = 0;
    }
    if (f.moveT >= total) {
      f.state = ST_IDLE;
      f.stateT = 0;
      f.move = null;
    }
  }

  // A grab lunges briefly, then recovers.
  if (f.state === ST_GRAB) {
    if (f.stateT > 0.34) {
      f.state = ST_IDLE;
      f.stateT = 0;
      f.vx = 0;
    }
  }

  // New actions only from an actionable state.
  if (isActionable(f)) {
    const awayHeld = foe.x > f.x ? input.left : input.right;
    const towardHeld = foe.x > f.x ? input.right : input.left;
    f.blocking = f.onGround && awayHeld && !input.crouch;
    f.crouching = input.crouch && f.onGround;

    if (input.grabPressed) {
      startGrab(f);
    } else if (input.specialPressed) {
      startSpecial(f);
    } else if (input.attackPressed) {
      // Crouching or close: jab. Standing at range: cross. Jump: air jab.
      const close = Math.abs(foe.x - f.x) < 150;
      startMove(f, !f.onGround || close ? f.arch.jab : f.arch.cross);
    } else if (input.jumpPressed && f.onGround) {
      f.vy = -f.arch.jumpVel;
      f.onGround = false;
      f.state = ST_JUMP;
      f.stateT = 0;
    } else if (f.onGround) {
      if (f.blocking) {
        f.state = ST_BLOCK;
        f.vx = 0;
      } else if (f.crouching) {
        f.state = ST_CROUCH;
        f.vx = 0;
      } else if (towardHeld || awayHeld) {
        f.state = ST_WALK;
        const dir = towardHeld ? (foe.x > f.x ? 1 : -1) : (foe.x > f.x ? -1 : 1);
        f.vx = dir * f.arch.walkSpeed;
        f.walkPhase += dt * 11;
      } else {
        f.state = ST_IDLE;
        f.vx = 0;
      }
    }
  }

  // The grappler's heavy swing carries armour through its startup: a jab
  // will not stop it once it is winding up.
  f.armor = f.arch.armor === true && f.state === ST_ATTACK && f.move === f.arch.jab && f.moveT < f.move.startup;

  // Gravity and the floor.
  if (!f.onGround) {
    f.vy += GRAVITY * dt;
    if (f.state !== ST_JUMP && f.state !== ST_ATTACK) f.state = ST_JUMP;
  }
  f.x += f.vx * dt;
  f.y += f.vy * dt;
  if (f.y >= FIELD.groundY) {
    f.y = FIELD.groundY;
    f.vy = 0;
    if (!f.onGround && f.state === ST_JUMP) { f.state = ST_IDLE; f.stateT = 0; }
    f.onGround = true;
  }

  // Stay inside the arena and never pass through the opponent.
  const half = f.width / 2;
  f.x = Math.max(half + 8, Math.min(FIELD.width - half - 8, f.x));
  const gap = (f.width + foe.width) / 2 - 4;
  if (Math.abs(f.x - foe.x) < gap && Math.abs(f.y - foe.y) < 120) {
    f.x = foe.x + (f.x < foe.x ? -gap : gap);
    f.x = Math.max(half + 8, Math.min(FIELD.width - half - 8, f.x));
  }

  // Face the opponent whenever free to turn.
  if (isActionable(f) || f.state === ST_BLOCK) {
    f.facing = foe.x >= f.x ? 1 : -1;
  }
}

/** Put a fighter down: KO state, launched backwards, flat on the floor. */
export function knockOut(f, dir) {
  f.state = ST_KO;
  f.stateT = 0;
  f.hp = 0;
  f.vx = dir * 260;
  f.vy = -260;
  f.onGround = false;
  f.move = null;
}

/** Put a fighter in its win pose after the match ends. */
export function winPose(f) {
  f.state = ST_WIN;
  f.stateT = 0;
  f.vx = 0;
  f.move = null;
}
