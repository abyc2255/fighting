// Ember Clash drawing: one canvas, a fixed 1280x720 logical field scaled to
// the window. Health bars and round pips up top, the arena and its crowd
// behind, the two fighters drawn as bold flat shapes with a punch or kick
// limb extended while they attack, and a KO banner over the loser.
import { FIELD, FIGHTER, FONT, PALETTE } from './config.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_OVER = 'over';

function bar(ctx, x, y, w, h, frac, flip) {
  ctx.fillStyle = '#241a2e';
  ctx.fillRect(x, y, w, h);
  const fillW = Math.max(0, w * frac);
  ctx.fillStyle = frac > 0.5 ? PALETTE.hpFull : frac > 0.25 ? PALETTE.gold : PALETTE.hpLow;
  if (flip) ctx.fillRect(x + w - fillW, y, fillW, h);
  else ctx.fillRect(x, y, fillW, h);
  ctx.strokeStyle = '#f5efe6';
  ctx.lineWidth = 2;
  ctx.strokeRect(x, y, w, h);
}

function drawFighter(ctx, f, color, dark, time, dx) {
  const x = f.x + (dx || 0);
  const y = f.y;
  const w = f.width;
  const h = f.height;
  const facing = f.facing;
  const down = f.ko;
  const bob = f.state === 'walk' ? Math.sin(time * 14 + f.index * 2) * 3 : 0;
  ctx.save();
  if (down) {
    ctx.translate(x + w / 2, FIELD.groundY);
    ctx.rotate(facing * Math.PI * 0.48);
    ctx.translate(-w / 2, -h);
  } else {
    ctx.translate(x, y + bob);
  }
  // Shadow.
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  ctx.beginPath();
  ctx.ellipse(w / 2, h - bob + 6, 34, 7, 0, 0, Math.PI * 2);
  ctx.fill();
  // Legs.
  ctx.fillStyle = dark;
  const legSwing = f.state === 'walk' ? Math.sin(time * 14) * 10 : 0;
  ctx.fillRect(10 + legSwing, h - 34, 14, 34);
  ctx.fillRect(w - 24 - legSwing, h - 34, 14, 34);
  // Body.
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.roundRect(6, 34, w - 12, 62, 12);
  ctx.fill();
  // Belt.
  ctx.fillStyle = PALETTE.gold;
  ctx.fillRect(6, 82, w - 12, 8);
  // Head.
  ctx.fillStyle = PALETTE.skin;
  ctx.beginPath();
  ctx.arc(w / 2, 20, 17, 0, Math.PI * 2);
  ctx.fill();
  // Headband, trailing behind the facing direction.
  ctx.fillStyle = color;
  ctx.fillRect(w / 2 - 17, 6, 34, 7);
  ctx.fillRect(facing === 1 ? w / 2 - 34 : w / 2, 8, 18, 5);
  // Eyes.
  ctx.fillStyle = '#1c1426';
  ctx.fillRect(w / 2 + (facing === 1 ? 2 : -10), 16, 6, 6);
  // Arms: guard up, or the attack limb extended.
  ctx.strokeStyle = color;
  ctx.lineWidth = 11;
  ctx.lineCap = 'round';
  const guardY = f.state === 'block' ? 52 : 58;
  if (f.attack) {
    const spec = f.attack.kind === 'kick';
    const reach = spec ? 58 : 46;
    const ay = spec ? 76 : 56;
    ctx.beginPath();
    ctx.moveTo(w / 2 + facing * 10, ay);
    ctx.lineTo(w / 2 + facing * (10 + reach), ay);
    ctx.stroke();
    ctx.fillStyle = PALETTE.skin;
    ctx.beginPath();
    ctx.arc(w / 2 + facing * (10 + reach), ay, 8, 0, Math.PI * 2);
    ctx.fill();
    // Rear arm stays in guard.
    ctx.beginPath();
    ctx.moveTo(w / 2 - facing * 12, 60);
    ctx.lineTo(w / 2 - facing * 26, 44);
    ctx.stroke();
  } else {
    ctx.beginPath();
    ctx.moveTo(w / 2 + facing * 8, guardY);
    ctx.lineTo(w / 2 + facing * 26, guardY - 14);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(w / 2 - facing * 8, guardY);
    ctx.lineTo(w / 2 - facing * 26, guardY - 10);
    ctx.stroke();
    if (f.state === 'block') {
      ctx.fillStyle = 'rgba(242,201,76,0.35)';
      ctx.beginPath();
      ctx.roundRect(facing === 1 ? w - 6 : -14, 30, 20, 70, 8);
      ctx.fill();
    }
  }
  // Hit flash.
  if (f.state === 'hit') {
    ctx.fillStyle = 'rgba(255,255,255,0.45)';
    ctx.beginPath();
    ctx.roundRect(0, 0, w, h, 12);
    ctx.fill();
  }
  ctx.restore();
}

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');

  function fit() {
    const scale = Math.min(window.innerWidth / FIELD.width, window.innerHeight / FIELD.height);
    canvas.width = Math.round(FIELD.width * scale);
    canvas.height = Math.round(FIELD.height * scale);
    ctx.setTransform(scale, 0, 0, scale, 0, 0);
  }

  function drawBackground(time) {
    const sky = ctx.createLinearGradient(0, 0, 0, FIELD.height);
    sky.addColorStop(0, PALETTE.skyTop);
    sky.addColorStop(0.55, PALETTE.skyMid);
    sky.addColorStop(1, PALETTE.skyLow);
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    // Lanterns.
    for (let i = 0; i < 7; i += 1) {
      const lx = 90 + i * 180;
      const flicker = 0.75 + Math.sin(time * 2 + i * 1.7) * 0.15;
      ctx.fillStyle = `rgba(242,201,76,${flicker})`;
      ctx.beginPath();
      ctx.arc(lx, 96, 10, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = 'rgba(242,201,76,0.4)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(lx, 60);
      ctx.lineTo(lx, 86);
      ctx.stroke();
    }
    // Crowd silhouettes.
    ctx.fillStyle = PALETTE.crowd;
    for (let i = 0; i < 26; i += 1) {
      const cx = 30 + i * 48;
      const ch = 34 + ((i * 37) % 26);
      ctx.beginPath();
      ctx.arc(cx, FIELD.groundY - ch + 18, 13, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillRect(cx - 14, FIELD.groundY - ch + 26, 28, ch);
    }
    // Floor.
    ctx.fillStyle = PALETTE.floor;
    ctx.fillRect(0, FIELD.groundY, FIELD.width, FIELD.height - FIELD.groundY);
    ctx.fillStyle = PALETTE.floorLine;
    ctx.fillRect(0, FIELD.groundY, FIELD.width, 6);
    ctx.fillStyle = PALETTE.gold;
    ctx.fillRect(FIELD.width / 2 - 3, FIELD.groundY, 6, FIELD.height - FIELD.groundY);
  }

  function drawHud(state) {
    const [a, b] = state.fighters;
    ctx.font = `bold 26px ${FONT}`;
    ctx.textAlign = 'left';
    ctx.fillStyle = PALETTE.text;
    ctx.fillText('EMBER', 48, 52);
    ctx.fillText('P1', 48, 84);
    ctx.textAlign = 'right';
    ctx.fillText('FROST', FIELD.width - 48, 52);
    ctx.fillText('P2', FIELD.width - 48, 84);
    bar(ctx, 160, 34, 420, 26, a.hp / FIGHTER.maxHp, false);
    bar(ctx, FIELD.width - 580, 34, 420, 26, b.hp / FIGHTER.maxHp, true);
    // Round pips.
    for (let i = 0; i < 2; i += 1) {
      ctx.fillStyle = i < a.wins ? PALETTE.gold : '#4a2f45';
      ctx.beginPath();
      ctx.arc(170 + i * 26, 78, 9, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = i < b.wins ? PALETTE.gold : '#4a2f45';
      ctx.beginPath();
      ctx.arc(FIELD.width - 170 - i * 26, 78, 9, 0, Math.PI * 2);
      ctx.fill();
    }
    // Round clock.
    ctx.textAlign = 'center';
    ctx.font = `bold 44px ${FONT}`;
    ctx.fillStyle = PALETTE.text;
    ctx.fillText(String(Math.max(0, Math.ceil(state.timeLeft))), FIELD.width / 2, 66);
    ctx.font = `bold 20px ${FONT}`;
    ctx.fillStyle = PALETTE.muted;
    ctx.fillText(`ROUND ${state.round}`, FIELD.width / 2, 96);
  }

  function drawSparks(state) {
    for (const s of state.sparks) {
      ctx.fillStyle = `rgba(242,201,76,${Math.max(0, s.life / s.max)})`;
      ctx.beginPath();
      ctx.arc(s.x, s.y, 5, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function drawBanner(lines, sub) {
    ctx.fillStyle = 'rgba(20,12,30,0.55)';
    ctx.fillRect(0, 220, FIELD.width, 240);
    ctx.textAlign = 'center';
    ctx.fillStyle = PALETTE.gold;
    ctx.font = `bold 92px ${FONT}`;
    ctx.fillText(lines, FIELD.width / 2, 330);
    if (sub) {
      ctx.fillStyle = PALETTE.text;
      ctx.font = `28px ${FONT}`;
      ctx.fillText(sub, FIELD.width / 2, 400);
    }
  }

  function draw(state, screen, best) {
    fit();
    const time = performance.now() / 1000;
    drawBackground(time);
    const [a, b] = state.fighters;
    // On the title screen the fighters stand at the far edges so the
    // control lines in the middle stay readable.
    const edge = screen === SCREEN_TITLE ? 180 : 0;
    drawFighter(ctx, a, PALETTE.ember, PALETTE.emberDark, time, -edge);
    drawFighter(ctx, b, PALETTE.frost, PALETTE.frostDark, time, edge);
    drawSparks(state);
    if (screen !== SCREEN_TITLE) drawHud(state);
    if (screen === SCREEN_TITLE) {
      drawBanner('EMBER CLASH', 'Two fighters. One ring. First to two rounds.');
      ctx.textAlign = 'center';
      ctx.fillStyle = PALETTE.text;
      ctx.font = `24px ${FONT}`;
      ctx.fillText('P1  A/D move · W jump · F punch · G kick · S block', FIELD.width / 2, 500);
      ctx.fillText('P2  ←/→ move · ↑ jump · K punch · L kick · ↓ block', FIELD.width / 2, 536);
      ctx.fillStyle = PALETTE.muted;
      ctx.fillText('Press Space or click to fight · P pause · M mute', FIELD.width / 2, 580);
    } else if (screen === SCREEN_PAUSED) {
      drawBanner('PAUSED', 'Press P or Space to keep fighting.');
    } else if (state.phase === 'ko' && screen === SCREEN_PLAY) {
      drawBanner('K.O.!', state.winner ? `${state.winner.name} takes round ${state.round}.` : '');
    } else if (screen === SCREEN_OVER) {
      // The end screenshot stages a single KO round, so the round winner
      // stands in when no match winner exists yet.
      const winner = state.matchWinner || state.winner;
      drawBanner(winner ? `${winner.name.toUpperCase()} WINS!` : 'DRAW', winner ? `Matches won: ${best} · Press R for a rematch.` : 'Press R for a rematch.');
    }
  }

  return { draw };
}
