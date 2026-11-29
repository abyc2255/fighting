// Ember Clash: every tuning number and colour in one place.
// The playfield is a fixed 1280x720 logical area; the renderer scales it
// to the window, so no rule below depends on the screen size.

export const FIELD = { width: 1280, height: 720, groundY: 640 };

/** The simulation's fixed step, in seconds: 60 updates a second. */
export const STEP = 1 / 60;

/** Seconds on the round clock; the higher-health fighter wins on time. */
export const ROUND_TIME = 60;

/** Rounds needed to take the match. */
export const ROUNDS_TO_WIN = 2;

export const FIGHTER = {
  width: 64,
  height: 112,
  walkSpeed: 320,
  jumpSpeed: 780,
  gravity: 2200,
  maxHp: 100,
};

export const PUNCH = {
  duration: 0.22,
  activeFrom: 0.07,
  activeTo: 0.16,
  reach: 84,
  damage: 6,
  blockedDamage: 2,
  knockback: 260,
  hitstun: 0.22,
  cooldown: 0.1,
};

export const KICK = {
  duration: 0.38,
  activeFrom: 0.13,
  activeTo: 0.28,
  reach: 102,
  damage: 11,
  blockedDamage: 3,
  knockback: 430,
  hitstun: 0.38,
  cooldown: 0.18,
};

/** Seconds a fighter stays down after a KO before the round resets. */
export const KO_PAUSE = 2.6;

export const PALETTE = {
  skyTop: '#1a1030',
  skyMid: '#3b1f4d',
  skyLow: '#7a3b2e',
  floor: '#241a2e',
  floorLine: '#4a2f45',
  crowd: '#171022',
  ember: '#e8722a',
  emberDark: '#a84a12',
  frost: '#4aa3e8',
  frostDark: '#2a6db0',
  skin: '#f2c9a0',
  panel: '#1c1426',
  text: '#f5efe6',
  muted: '#b8a8c4',
  hpFull: '#7ac74f',
  hpLow: '#e5534b',
  gold: '#f2c94c',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';

/** Where the match-win count is kept between visits (this browser only). */
export const BEST_KEY = 'ember-clash.matches-won';
