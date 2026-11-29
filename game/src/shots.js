// The screenshot scenes behind ?shot=start|play|end. Each one plays the real
// rules forward from a fresh world for a fixed number of steps, steered by a
// scripted autopilot, so the frame is what a short game really looks like
// and the same seed always gives the same frame.
import { STEP } from './config.js';
import { EVENT_KO } from './world.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

const START_SECONDS = 4;
const PLAY_SECONDS = 7;
const END_LIMIT_SECONDS = 120;

const IDLE = { left: false, right: false, jump: false, punch: false, kick: false, block: false };

function withInput(overrides) {
  return { ...IDLE, ...overrides };
}

// Play scene: Ember walks in and punches, Frost walks in and kicks, so the
// frame catches a punch landing mid-fight. Both close the gap first: a
// knocked-back fighter slides out of reach, so the pilot walks back in.
function closeGap(attacker, defender) {
  const gap = defender.x - (attacker.x + attacker.width);
  return gap > 60;
}

function playPilot(t, world) {
  const [a, b] = world.state.fighters;
  const p1 = closeGap(a, b) ? withInput({ right: true }) : withInput({ punch: t % 1 < 0.4 });
  const p2 = closeGap(b, a) ? withInput({ left: true }) : withInput({ kick: t % 1.2 < 0.5 });
  return [p1, p2];
}

// End scene: Ember keeps closing in and attacking while Frost mostly blocks
// late, so Ember knocks Frost out and the KO banner shows.
function endPilot(t, world) {
  const [a, b] = world.state.fighters;
  const p1 = closeGap(a, b) ? withInput({ right: true }) : withInput({ punch: t % 0.9 < 0.45, kick: t % 0.9 >= 0.6 });
  const p2 = withInput({ block: t % 1.4 < 0.5, left: t % 1.4 >= 0.5 && t % 1.4 < 0.9 });
  return [p1, p2];
}

/**
 * Set `world` to the named scene (start, play or end; any other name is start)
 * and return the screen to draw over it.
 */
export function stageShot(name, world) {
  world.reset();
  if (name !== 'play' && name !== 'end') {
    for (let index = 0; index < START_SECONDS / STEP; index += 1) world.step(STEP, IDLE, IDLE, true);
    return { screen: SCREEN_TITLE };
  }
  const pilot = name === 'end' ? endPilot : playPilot;
  const limit = name === 'end' ? END_LIMIT_SECONDS : PLAY_SECONDS;
  let ko = false;
  for (let index = 0; index < limit / STEP; index += 1) {
    const t = index * STEP;
    const [p1, p2] = pilot(t, world);
    const events = world.step(STEP, p1, p2, false);
    if (events & EVENT_KO) { ko = true; break; }
  }
  if (name === 'end' && !ko) {
    // The scripted fight should have ended by now; force the KO frame by
    // letting Ember walk in and land free hits until Frost falls.
    for (let index = 0; index < 600 / STEP; index += 1) {
      const [a, b] = world.state.fighters;
      const p1 = closeGap(a, b) ? withInput({ right: true }) : withInput({ punch: true });
      const events = world.step(STEP, p1, IDLE, false);
      if (events & EVENT_KO) break;
    }
  }
  return { screen: name === 'end' ? SCREEN_OVER : SCREEN_PLAY };
}
