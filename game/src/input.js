// Keyboard for both fighters, plus mouse and touch to start.
// Player 1: A/D move, W jump, F punch, G kick, S block.
// Player 2: arrows move and jump, K punch, L kick, Down block.
// Space or Enter confirms, P pauses, M mutes, R rematches.
import { STEP } from './config.js';

export const ACTION_CONFIRM = 1;
export const ACTION_PAUSE = 2;
export const ACTION_RESTART = 4;
export const ACTION_MUTE = 8;

const KEYS = {
  KeyA: ['p1', 'left'],
  KeyD: ['p1', 'right'],
  KeyW: ['p1', 'jump'],
  KeyF: ['p1', 'punch'],
  KeyG: ['p1', 'kick'],
  KeyS: ['p1', 'block'],
  ArrowLeft: ['p2', 'left'],
  ArrowRight: ['p2', 'right'],
  ArrowUp: ['p2', 'jump'],
  KeyK: ['p2', 'punch'],
  KeyL: ['p2', 'kick'],
  ArrowDown: ['p2', 'block'],
};

function emptyPlayer() {
  return { left: false, right: false, jump: false, punch: false, kick: false, block: false };
}

export function createInput(canvas) {
  const held = { p1: emptyPlayer(), p2: emptyPlayer() };
  const pressed = { p1: emptyPlayer(), p2: emptyPlayer() };
  let actions = 0;

  function onKey(event, down) {
    const mapped = KEYS[event.code];
    if (mapped) {
      event.preventDefault();
      const [player, action] = mapped;
      if (down && !held[player][action]) pressed[player][action] = true;
      held[player][action] = down;
      return;
    }
    if (!down) return;
    if (event.code === 'Space' || event.code === 'Enter') {
      event.preventDefault();
      actions |= ACTION_CONFIRM;
    } else if (event.code === 'KeyP') {
      actions |= ACTION_PAUSE;
    } else if (event.code === 'KeyR') {
      actions |= ACTION_RESTART;
    } else if (event.code === 'KeyM') {
      actions |= ACTION_MUTE;
    }
  }

  window.addEventListener('keydown', (e) => onKey(e, true));
  window.addEventListener('keyup', (e) => onKey(e, false));
  canvas.addEventListener('pointerdown', () => { actions |= ACTION_CONFIRM; });

  // One frame's worth of held + just-pressed inputs. Punch, kick and jump
  // fire on the press; movement and block follow the held key.
  function takeInputs() {
    const out = {};
    for (const player of ['p1', 'p2']) {
      out[player] = {
        left: held[player].left,
        right: held[player].right,
        jump: pressed[player].jump,
        punch: pressed[player].punch,
        kick: pressed[player].kick,
        block: held[player].block,
      };
      pressed[player] = emptyPlayer();
    }
    return out;
  }

  function takeActions() {
    const value = actions;
    actions = 0;
    return value;
  }

  return { takeInputs, takeActions };
}
