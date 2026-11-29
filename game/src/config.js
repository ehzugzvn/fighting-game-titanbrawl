// Titan Brawl — every tuning number and colour in one place.
// The arena is a fixed 1280x720 logical stage; the renderer scales it to the
// window, so no rule below depends on the screen size.
export const FIELD = { width: 1280, height: 720, groundY: 612 };

/** Fixed simulation step, in seconds: 60 updates a second, any display rate. */
export const STEP = 1 / 60;

export const ROUND_TIME = 60;
export const ROUNDS_TO_WIN = 2;
export const GRAVITY = 2600;

export const PALETTE = {
  skyTop: '#2b1a4d',
  skyMid: '#7a2d5e',
  skyLow: '#e2703a',
  sun: '#ffd166',
  sunGlow: '#ff9e4f',
  column: '#8a6f4d',
  columnDark: '#6b543a',
  crowd: '#241a33',
  floor: '#4a3226',
  floorLine: '#6b4a33',
  floorGlow: '#c98a4b',
  panel: '#171226',
  text: '#fff3e0',
  muted: '#c9b8a3',
  hpFull: '#ffd23f',
  hpLow: '#ff4d3d',
  meter: '#19c2ff',
  meterFull: '#7dff5e',
  spark: '#ffe066',
};

export const FONT = '"Trebuchet MS", "Segoe UI", system-ui, sans-serif';

/**
 * The two archetypes. A striker is fast, light and short-reaching; a grappler
 * is slow, heavy, long-recovering and hits like a falling pillar. Every move
 * is tuned by the same four numbers so the match-up is readable: startup,
 * active and recovery frames (in seconds), reach in pixels, and damage.
 */
export const ARCHETYPES = {
  striker: {
    key: 'striker',
    name: 'VOLT',
    title: 'The Lightning Striker',
    body: '#19c2ff',
    trim: '#ffd23f',
    dark: '#0b5f8a',
    skin: '#f2c094',
    width: 58,
    height: 148,
    walkSpeed: 330,
    jumpVel: 980,
    hp: 100,
    jab: { name: 'jab', startup: 0.08, active: 0.06, recovery: 0.12, range: 78, damage: 5, knock: 120, hitstun: 0.28, chip: 1, meter: 8 },
    cross: { name: 'cross', startup: 0.14, active: 0.07, recovery: 0.2, range: 104, damage: 9, knock: 220, hitstun: 0.38, chip: 2, meter: 12 },
    special: { name: 'Volt Rush', startup: 0.16, active: 0.55, recovery: 0.3, range: 96, damage: 6, knock: 160, hitstun: 0.3, chip: 0, meter: 0, hits: 3, cost: 100 },
    grabRange: 72,
    grabDamage: 10,
  },
  grappler: {
    key: 'grappler',
    name: 'BRUTE',
    title: 'The Mountain Grappler',
    body: '#ff5a3c',
    trim: '#ffb03a',
    dark: '#7a2413',
    skin: '#d89a6a',
    width: 84,
    height: 176,
    walkSpeed: 205,
    jumpVel: 820,
    hp: 100,
    jab: { name: 'heavy swing', startup: 0.22, active: 0.09, recovery: 0.34, range: 118, damage: 13, knock: 340, hitstun: 0.5, chip: 3, meter: 14 },
    cross: { name: 'overhead smash', startup: 0.34, active: 0.1, recovery: 0.44, range: 128, damage: 18, knock: 480, hitstun: 0.62, chip: 4, meter: 18 },
    special: { name: 'Titan Slam', startup: 0.3, active: 0.4, recovery: 0.5, range: 300, damage: 24, knock: 620, hitstun: 0.7, chip: 0, meter: 0, hits: 1, cost: 100 },
    grabRange: 96,
    grabDamage: 16,
    armor: true,
  },
};

/** The stage hazard: a stone obelisk standing mid-arena. */
export const HAZARD = {
  x: 640,
  width: 52,
  height: 210,
  hp: 30,
  fallSeconds: 0.55,
  impactDamage: 14,
  impactRadius: 230,
};

/** How long each announcement banner stays on screen, in seconds. */
export const BANNER = { round: 1.1, fight: 0.7, ko: 2.2, winner: 3.2 };
