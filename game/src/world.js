// Ember Clash rules: two fighters on one arena floor. Each fighter walks,
// jumps, punches, kicks and blocks. A punch or kick that lands during its
// active window hurts the other fighter and knocks them back; a blocked hit
// hurts far less and does not knock back. A fighter at 0 health is knocked
// out; the first to win two rounds takes the match. The round clock runs
// out after ROUND_TIME seconds and the healthier fighter takes the round.
import { FIELD, FIGHTER, KO_PAUSE, KICK, PUNCH, ROUNDS_TO_WIN, ROUND_TIME } from './config.js';

export const EVENT_HIT = 1;
export const EVENT_KO = 2;
export const EVENT_ROUND = 4;
export const EVENT_MATCH = 8;

const START_X = [360, 1280 - 360 - FIGHTER.width];

function makeFighter(index, name) {
  return {
    index,
    name,
    x: START_X[index],
    y: FIELD.groundY - FIGHTER.height,
    vx: 0,
    vy: 0,
    width: FIGHTER.width,
    height: FIGHTER.height,
    facing: index === 0 ? 1 : -1,
    hp: FIGHTER.maxHp,
    wins: 0,
    onGround: true,
    blocking: false,
    state: 'idle',
    stateT: 0,
    attack: null,
    attackHit: false,
    cooldown: 0,
    hitstun: 0,
    ko: false,
  };
}

export function createWorld(random) {
  const state = {
    fighters: [makeFighter(0, 'Ember'), makeFighter(1, 'Frost')],
    round: 1,
    timeLeft: ROUND_TIME,
    phase: 'fight',
    phaseT: 0,
    winner: null,
    matchWinner: null,
    sparks: [],
    random,
  };

  function resetRound() {
    for (const f of state.fighters) {
      const fresh = makeFighter(f.index, f.name);
      fresh.wins = f.wins;
      Object.assign(f, fresh);
    }
    state.timeLeft = ROUND_TIME;
    state.phase = 'fight';
    state.phaseT = 0;
    state.winner = null;
    state.sparks = [];
  }

  function reset() {
    state.fighters[0].wins = 0;
    state.fighters[1].wins = 0;
    state.round = 1;
    state.matchWinner = null;
    resetRound();
  }

  function startAttack(f, kind) {
    const spec = kind === 'kick' ? KICK : PUNCH;
    f.attack = { kind, t: 0, duration: spec.duration };
    f.attackHit = false;
    f.state = kind;
    f.stateT = 0;
  }

  function landHit(attacker, defender, spec) {
    const blocked = defender.blocking && defender.onGround && !defender.ko;
    const damage = blocked ? spec.blockedDamage : spec.damage;
    defender.hp = Math.max(0, defender.hp - damage);
    if (!blocked) {
      defender.vx = spec.knockback * attacker.facing;
      defender.hitstun = spec.hitstun;
      defender.state = 'hit';
      defender.stateT = 0;
    }
    for (let i = 0; i < 8; i += 1) {
      state.sparks.push({
        x: defender.x + defender.width / 2 + (state.random() - 0.5) * 40,
        y: defender.y + 30 + (state.random() - 0.5) * 40,
        vx: (state.random() - 0.5) * 360,
        vy: -state.random() * 240,
        life: 0.35,
        max: 0.35,
      });
    }
    return defender.hp <= 0;
  }

  function tryHit(attacker, defender, dt) {
    const a = attacker.attack;
    if (!a || attacker.attackHit) return false;
    const spec = a.kind === 'kick' ? KICK : PUNCH;
    if (a.t < spec.activeFrom || a.t > spec.activeTo) return false;
    const reach = attacker.facing === 1
      ? attacker.x + attacker.width + spec.reach
      : attacker.x - spec.reach;
    const inRange = attacker.facing === 1
      ? defender.x < reach && defender.x + defender.width > attacker.x
      : defender.x + defender.width > reach && defender.x < attacker.x + attacker.width;
    const overlapY = attacker.y < defender.y + defender.height && attacker.y + attacker.height > defender.y;
    if (!inRange || !overlapY) return false;
    attacker.attackHit = true;
    return landHit(attacker, defender, spec);
  }

  function stepFighter(f, foe, input, dt) {
    f.cooldown = Math.max(0, f.cooldown - dt);
    f.hitstun = Math.max(0, f.hitstun - dt);
    f.stateT += dt;
    if (f.attack) {
      f.attack.t += dt;
      if (f.attack.t >= f.attack.duration) {
        const spec = f.attack.kind === 'kick' ? KICK : PUNCH;
        f.cooldown = spec.cooldown;
        f.attack = null;
        f.state = 'idle';
        f.stateT = 0;
      }
    }
    const stunned = f.hitstun > 0 || f.ko;
    f.blocking = !stunned && !f.attack && input.block && f.onGround;
    if (!stunned && !f.attack) {
      const dir = (input.right ? 1 : 0) - (input.left ? 1 : 0);
      f.vx = f.blocking ? 0 : dir * FIGHTER.walkSpeed;
      if (dir !== 0) f.facing = dir;
      if (input.jump && f.onGround) {
        f.vy = -FIGHTER.jumpSpeed;
        f.onGround = false;
      }
      if (input.punch && f.cooldown <= 0) startAttack(f, 'punch');
      else if (input.kick && f.cooldown <= 0) startAttack(f, 'kick');
    }
    if (f.attack) f.vx = 0;
    f.vy += FIGHTER.gravity * dt;
    f.x += f.vx * dt;
    f.y += f.vy * dt;
    if (f.x < 24) { f.x = 24; f.vx = Math.max(0, f.vx); }
    if (f.x + f.width > FIELD.width - 24) { f.x = FIELD.width - 24 - f.width; f.vx = Math.min(0, f.vx); }
    if (f.y + f.height >= FIELD.groundY) {
      f.y = FIELD.groundY - f.height;
      f.vy = 0;
      f.onGround = true;
    } else {
      f.onGround = false;
    }
    if (!f.attack && !stunned) {
      f.state = f.blocking ? 'block' : !f.onGround ? 'jump' : f.vx !== 0 ? 'walk' : 'idle';
    }
    // Face each other, and never pass through each other.
    f.facing = foe.x + foe.width / 2 >= f.x + f.width / 2 ? 1 : -1;
    if (f.index === 0) {
      const overlap = f.x + f.width - foe.x;
      if (overlap > 0 && f.y < foe.y + foe.height && foe.y < f.y + f.height) {
        f.x -= overlap / 2;
        foe.x += overlap / 2;
      }
    }
  }

  function endRound(winnerIndex) {
    const winner = state.fighters[winnerIndex];
    const loser = state.fighters[1 - winnerIndex];
    winner.wins += 1;
    loser.ko = true;
    loser.state = 'ko';
    state.winner = winner;
    state.phase = 'ko';
    state.phaseT = 0;
    if (winner.wins >= ROUNDS_TO_WIN) {
      state.matchWinner = winner;
      return EVENT_KO | EVENT_ROUND | EVENT_MATCH;
    }
    return EVENT_KO | EVENT_ROUND;
  }

  function step(dt, input1, input2, demo) {
    state.phaseT += dt;
    for (const s of state.sparks) {
      s.life -= dt;
      s.x += s.vx * dt;
      s.y += s.vy * dt;
      s.vy += 900 * dt;
    }
    state.sparks = state.sparks.filter((s) => s.life > 0);
    if (demo) {
      // Title screen: the fighters idle and sway; nothing can hurt them.
      for (const f of state.fighters) f.stateT += dt;
      return 0;
    }
    if (state.phase === 'ko') {
      if (state.phaseT >= KO_PAUSE) {
        if (state.winner && state.winner.wins >= ROUNDS_TO_WIN) {
          state.matchWinner = state.winner;
          state.phase = 'match';
          state.phaseT = 0;
          return EVENT_MATCH;
        } else {
          state.round += 1;
          resetRound();
        }
      }
      return 0;
    }
    if (state.phase === 'match') return 0;
    state.timeLeft -= dt;
    const [a, b] = state.fighters;
    stepFighter(a, b, input1, dt);
    stepFighter(b, a, input2, dt);
    let events = 0;
    if (tryHit(a, b, dt)) events |= EVENT_HIT;
    if (tryHit(b, a, dt)) events |= EVENT_HIT;
    if (a.hp <= 0 && b.hp <= 0) events |= endRound(a.hp === b.hp ? 0 : a.hp > b.hp ? 0 : 1);
    else if (a.hp <= 0) events |= endRound(1);
    else if (b.hp <= 0) events |= endRound(0);
    else if (state.timeLeft <= 0) {
      state.timeLeft = 0;
      events |= endRound(a.hp === b.hp ? 0 : a.hp > b.hp ? 0 : 1);
    }
    return events;
  }

  return { state, step, reset, resetRound };
}
