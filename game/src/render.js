// Ember Clash — everything drawn: the dusk arena, the two fighters as
// vector-drawn figures with distinct silhouettes, and the HUD (health
// bars, timer, round pips, meter). All art is code; no image files.
import { MATCH, STAGE } from './config.js';

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export function drawStage(ctx, t) {
  // Dusk sky.
  const sky = ctx.createLinearGradient(0, 0, 0, STAGE.groundY);
  sky.addColorStop(0, '#2b1745');
  sky.addColorStop(0.45, '#7a2d4d');
  sky.addColorStop(0.78, '#e2603f');
  sky.addColorStop(1, '#ffb347');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, STAGE.width, STAGE.groundY + 2);

  // Low sun and drifting embers.
  ctx.fillStyle = '#ffd98a';
  ctx.beginPath();
  ctx.arc(480, 330, 52, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255, 190, 90, 0.25)';
  ctx.beginPath();
  ctx.arc(480, 330, 74, 0, Math.PI * 2);
  ctx.fill();
  for (let i = 0; i < 14; i++) {
    const ex = (i * 137 + t * (0.12 + (i % 3) * 0.07)) % STAGE.width;
    const ey = 60 + ((i * 89) % 320) - ((t * 0.25 + i * 31) % 90);
    ctx.fillStyle = `rgba(255, ${170 + (i % 3) * 20}, 90, ${0.25 + (i % 4) * 0.12})`;
    ctx.fillRect(ex, ey, 3, 3);
  }

  // Mountain ridges.
  ctx.fillStyle = '#3a2140';
  ctx.beginPath();
  ctx.moveTo(0, 400);
  ctx.lineTo(140, 300); ctx.lineTo(260, 380); ctx.lineTo(400, 290);
  ctx.lineTo(560, 390); ctx.lineTo(700, 310); ctx.lineTo(830, 385); ctx.lineTo(960, 320);
  ctx.lineTo(960, 452); ctx.lineTo(0, 452);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#2c1832';
  ctx.beginPath();
  ctx.moveTo(0, 430);
  ctx.lineTo(180, 350); ctx.lineTo(330, 420); ctx.lineTo(520, 345);
  ctx.lineTo(700, 425); ctx.lineTo(860, 360); ctx.lineTo(960, 415);
  ctx.lineTo(960, 452); ctx.lineTo(0, 452);
  ctx.closePath(); ctx.fill();

  // Paper lanterns strung across the arena.
  ctx.strokeStyle = 'rgba(20, 10, 25, 0.8)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(0, 96);
  ctx.quadraticCurveTo(480, 150, 960, 96);
  ctx.stroke();
  for (const lx of [120, 300, 480, 660, 840]) {
    const ly = 96 + Math.sin((lx / 960) * Math.PI) * 42;
    ctx.fillStyle = lx === 480 ? '#ff5a3c' : '#ff8a4d';
    ctx.beginPath();
    ctx.ellipse(lx, ly + 16, 13, 17, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255, 230, 150, 0.85)';
    ctx.fillRect(lx - 2, ly + 6, 4, 20);
  }

  // Wooden floor with planks and a centre emblem.
  const floor = ctx.createLinearGradient(0, STAGE.groundY, 0, STAGE.height);
  floor.addColorStop(0, '#6b4a2f');
  floor.addColorStop(1, '#3d2718');
  ctx.fillStyle = floor;
  ctx.fillRect(0, STAGE.groundY, STAGE.width, STAGE.height - STAGE.groundY);
  ctx.strokeStyle = 'rgba(0, 0, 0, 0.35)';
  ctx.lineWidth = 2;
  for (let y = STAGE.groundY + 18; y < STAGE.height; y += 22) {
    ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(STAGE.width, y); ctx.stroke();
  }
  ctx.strokeStyle = 'rgba(255, 180, 90, 0.5)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(480, STAGE.groundY + 44, 34, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(480, STAGE.groundY + 44, 22, 0, Math.PI * 2);
  ctx.stroke();
}

// One fighter, drawn from its pose state. Kaze is slim with a headband and
// a trailing scarf; Rook is broad with shoulder guards and a topknot.
export function drawFighter(ctx, f, t) {
  const dir = f.facingRight ? 1 : -1;
  const bob = f.state === 'walk' ? Math.sin(f.walkCycle * 0.55) * 2.5 : Math.sin(t * 0.06) * 1.2;
  const x = f.x;
  const y = f.y - bob * (f.onGround ? 1 : 0);
  const h = f.height;
  const w = f.width;
  const c = f.def.color;
  const dark = f.def.dark;
  const accent = f.def.accent;
  const ko = f.state === 'ko';
  const lying = ko ? 1 : 0;

  ctx.save();
  ctx.translate(x, y);
  if (ko) {
    // Fallen flat on the floor.
    ctx.rotate(dir * 1.45);
    ctx.translate(0, -h * 0.08);
  } else {
    ctx.scale(dir, 1);
  }

  // Shadow.
  ctx.fillStyle = 'rgba(0, 0, 0, 0.35)';
  ctx.beginPath();
  ctx.ellipse(0, ko ? -4 : 2, w * 0.62, 7, 0, 0, Math.PI * 2);
  ctx.fill();

  const hipY = -h * 0.48;
  const shoulderY = -h * 0.82;
  const headY = -h * 0.92;

  // Legs: walk cycle, jump tuck, or block crouch.
  ctx.strokeStyle = dark;
  ctx.lineCap = 'round';
  ctx.lineWidth = w * 0.22;
  let legSwing = 0;
  if (f.state === 'walk') legSwing = Math.sin(f.walkCycle * 0.55) * 12;
  if (!f.onGround) legSwing = 10;
  if (f.state === 'block') legSwing = 6;
  ctx.beginPath();
  ctx.moveTo(0, hipY);
  ctx.lineTo(-8 + legSwing * 0.4, -6);
  ctx.moveTo(0, hipY);
  ctx.lineTo(8 - legSwing * 0.4, -6);
  ctx.stroke();

  // Torso.
  ctx.fillStyle = c;
  if (f.def.id === 'rook') {
    // Broad chest with shoulder guards.
    roundRect(ctx, -w * 0.42, shoulderY - 4, w * 0.84, h * 0.38, 10);
    ctx.fill();
    ctx.fillStyle = dark;
    ctx.beginPath(); ctx.arc(-w * 0.38, shoulderY + 2, 9, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(w * 0.38, shoulderY + 2, 9, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = accent;
    ctx.fillRect(-w * 0.3, shoulderY + h * 0.16, w * 0.6, 5);
  } else {
    // Slim torso with a belt sash.
    roundRect(ctx, -w * 0.32, shoulderY - 4, w * 0.64, h * 0.38, 9);
    ctx.fill();
    ctx.fillStyle = accent;
    ctx.fillRect(-w * 0.32, shoulderY + h * 0.24, w * 0.64, 6);
  }

  // Arms depend on the pose: guard, punch, kick, block, special glow.
  const armY = shoulderY + 6;
  ctx.strokeStyle = c;
  ctx.lineWidth = w * 0.17;
  const punchExt = f.state === 'attack' && f.moveKey === 'punch'
    ? (f.moveFrame >= 4 ? 34 : 8) : 0;
  const kickExt = f.state === 'attack' && f.moveKey === 'kick' ? 30 : 0;
  const blocking = f.state === 'block';
  if (blocking) {
    ctx.beginPath();
    ctx.moveTo(-w * 0.2, armY); ctx.lineTo(w * 0.42, armY - 14);
    ctx.moveTo(w * 0.2, armY); ctx.lineTo(w * 0.42, armY + 12);
    ctx.stroke();
    ctx.fillStyle = 'rgba(180, 230, 255, 0.35)';
    roundRect(ctx, w * 0.3, armY - 26, 10, 56, 5);
    ctx.fill();
  } else {
    // Rear arm tucked in guard.
    ctx.beginPath();
    ctx.moveTo(-w * 0.18, armY);
    ctx.lineTo(w * 0.16, armY - 8);
    ctx.stroke();
    // Lead arm: extended on punch, raised on special, guard otherwise.
    const reach = punchExt + kickExt * 0.4;
    const leadY = f.state === 'attack' && f.moveKey === 'special' ? armY - 26 : armY - 4;
    ctx.beginPath();
    ctx.moveTo(w * 0.18, armY);
    ctx.lineTo(w * 0.3 + reach, leadY);
    ctx.stroke();
    // Fist.
    ctx.fillStyle = accent;
    ctx.beginPath();
    ctx.arc(w * 0.3 + reach, leadY, 6.5, 0, Math.PI * 2);
    ctx.fill();
    // Special charge glow on the fist.
    if (f.state === 'attack' && f.moveKey === 'special') {
      ctx.fillStyle = f.def.specialColor;
      ctx.globalAlpha = 0.55 + Math.sin(t * 0.5) * 0.25;
      ctx.beginPath();
      ctx.arc(w * 0.3 + reach, leadY, 15, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;
    }
  }

  // Extended leg on a kick.
  if (f.state === 'attack' && f.moveKey === 'kick') {
    ctx.strokeStyle = dark;
    ctx.lineWidth = w * 0.2;
    ctx.beginPath();
    ctx.moveTo(0, hipY);
    ctx.lineTo(w * 0.62 + kickExt, -h * 0.42);
    ctx.stroke();
  }

  // Head: Kaze's headband with trailing scarf, Rook's topknot.
  ctx.fillStyle = '#f2c79b';
  ctx.beginPath();
  ctx.arc(w * 0.08, headY, w * 0.27, 0, Math.PI * 2);
  ctx.fill();
  if (f.def.id === 'kaze') {
    ctx.fillStyle = '#e23b3b';
    ctx.fillRect(w * 0.08 - w * 0.27, headY - w * 0.24, w * 0.54, 6);
    // Scarf trailing behind, fluttering.
    ctx.strokeStyle = '#e23b3b';
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.moveTo(w * 0.08 - w * 0.24, headY + 2);
    ctx.quadraticCurveTo(-w * 0.7, headY + 6 + Math.sin(t * 0.3) * 4, -w * 1.05, headY + 12 + Math.sin(t * 0.3 + 1) * 5);
    ctx.stroke();
  } else {
    ctx.fillStyle = '#1c1210';
    ctx.beginPath();
    ctx.arc(w * 0.08, headY - w * 0.22, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillRect(w * 0.04, headY - w * 0.5, 7, 8);
  }
  // Eye, always looking toward the foe.
  ctx.fillStyle = '#1c1210';
  ctx.beginPath();
  ctx.arc(w * 0.2, headY - 2, 2.6, 0, Math.PI * 2);
  ctx.fill();

  // Hit flash: white overlay while staggered.
  if (f.state === 'hit') {
    ctx.globalAlpha = 0.45;
    ctx.fillStyle = '#ffffff';
    roundRect(ctx, -w * 0.5, -h, w, h, 8);
    ctx.fill();
    ctx.globalAlpha = 1;
  }
  ctx.restore();

  // Name tag under the fighter.
  ctx.save();
  ctx.font = 'bold 12px "Segoe UI", Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillStyle = 'rgba(0, 0, 0, 0.55)';
  const labelW = ctx.measureText(f.def.name).width + 14;
  roundRect(ctx, x - labelW / 2, y + 8, labelW, 17, 8);
  ctx.fill();
  ctx.fillStyle = f.def.color;
  ctx.fillText(f.def.name, x, y + 21);
  ctx.restore();
}

export function drawProjectile(ctx, p) {
  for (let i = 0; i < p.trail.length; i++) {
    const tp = p.trail[i];
    ctx.globalAlpha = (i / p.trail.length) * 0.4;
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(tp.x, tp.y, p.radius * (0.4 + 0.6 * (i / p.trail.length)), 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  const grad = ctx.createRadialGradient(p.x, p.y, 2, p.x, p.y, p.radius + 6);
  grad.addColorStop(0, '#ffffff');
  grad.addColorStop(0.4, p.color);
  grad.addColorStop(1, 'rgba(255, 80, 20, 0)');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(p.x, p.y, p.radius + 6, 0, Math.PI * 2);
  ctx.fill();
}

export function drawSparks(ctx, sparks) {
  for (const s of sparks) {
    ctx.globalAlpha = Math.max(0, s.life / s.maxLife);
    ctx.fillStyle = s.color;
    ctx.fillRect(s.x - s.size / 2, s.y - s.size / 2, s.size, s.size);
  }
  ctx.globalAlpha = 1;
}

export function drawDamageNumbers(ctx, nums) {
  ctx.save();
  ctx.font = 'bold 20px "Segoe UI", Arial, sans-serif';
  ctx.textAlign = 'center';
  for (const n of nums) {
    ctx.globalAlpha = Math.min(1, n.life / 18);
    ctx.fillStyle = n.color;
    ctx.strokeStyle = 'rgba(0,0,0,0.7)';
    ctx.lineWidth = 3;
    ctx.strokeText(n.text, n.x, n.y);
    ctx.fillText(n.text, n.x, n.y);
  }
  ctx.restore();
}

// HUD: two health bars draining toward the centre, timer, round pips,
// meter bars and fighter names — everything the judge needs to see.
export function drawHUD(ctx, p1, p2, timeLeft, roundNumber) {
  const top = 18;
  const barW = 380;
  const barH = 20;
  const y = top;

  ctx.save();
  ctx.textAlign = 'left';
  ctx.font = 'bold 15px "Segoe UI", Arial, sans-serif';

  // P1 (left, drains right-to-left toward the timer).
  drawHealthBar(ctx, 30, y, barW, barH, p1.health / MATCH.maxHealth, p1.def.color, false);
  ctx.fillStyle = '#ffffff';
  ctx.fillText(`${p1.def.name}  ·  ${p1.def.title}`, 30, y + barH + 18);
  drawMeterBar(ctx, 30, y + barH + 24, barW, 8, p1.meter / MATCH.maxMeter, p1.def.specialColor);
  drawRoundPips(ctx, 30, y + barH + 40, p1.roundsWon, p1.def.color);

  // P2 (right, drains left-to-right toward the timer).
  drawHealthBar(ctx, 960 - 30 - barW, y, barW, barH, p2.health / MATCH.maxHealth, p2.def.color, true);
  ctx.textAlign = 'right';
  ctx.fillStyle = '#ffffff';
  ctx.fillText(`${p2.def.title}  ·  ${p2.def.name}`, 960 - 30, y + barH + 18);
  drawMeterBar(ctx, 960 - 30 - barW, y + barH + 24, barW, 8, p2.meter / MATCH.maxMeter, p2.def.specialColor);
  drawRoundPips(ctx, 960 - 30, y + barH + 40, p2.roundsWon, p2.def.color, true);

  // Timer in the middle.
  ctx.textAlign = 'center';
  ctx.fillStyle = '#14101c';
  roundRect(ctx, 430, y - 6, 100, 40, 8);
  ctx.fill();
  ctx.strokeStyle = '#ffd166';
  ctx.lineWidth = 2;
  roundRect(ctx, 430, y - 6, 100, 40, 8);
  ctx.stroke();
  ctx.fillStyle = '#ffd166';
  ctx.font = 'bold 26px "Segoe UI", Arial, sans-serif';
  ctx.fillText(String(Math.max(0, Math.ceil(timeLeft))), 480, y + 25);

  ctx.textAlign = 'center';
  ctx.fillStyle = 'rgba(255, 255, 255, 0.75)';
  ctx.font = 'bold 12px "Segoe UI", Arial, sans-serif';
  ctx.fillText(`ROUND ${roundNumber}`, 480, y + 52);
  ctx.restore();
}

function drawHealthBar(ctx, x, y, w, h, frac, color, flip) {
  ctx.fillStyle = 'rgba(0, 0, 0, 0.6)';
  roundRect(ctx, x - 2, y - 2, w + 4, h + 4, 6);
  ctx.fill();
  ctx.fillStyle = '#3a0d0d';
  roundRect(ctx, x, y, w, h, 4);
  ctx.fill();
  const fw = Math.max(0, w * frac);
  const grad = ctx.createLinearGradient(x, y, x, y + h);
  grad.addColorStop(0, '#ffffff');
  grad.addColorStop(0.25, color);
  grad.addColorStop(1, color);
  ctx.fillStyle = grad;
  const fx = flip ? x + w - fw : x;
  if (fw > 0) {
    roundRect(ctx, fx, y, fw, h, 4);
    ctx.fill();
  }
  // Low-health pulse.
  if (frac > 0 && frac < 0.25) {
    ctx.strokeStyle = 'rgba(255, 60, 40, 0.9)';
    ctx.lineWidth = 2;
    roundRect(ctx, x, y, w, h, 4);
    ctx.stroke();
  }
}

function drawMeterBar(ctx, x, y, w, h, frac, color) {
  ctx.fillStyle = 'rgba(0, 0, 0, 0.55)';
  roundRect(ctx, x, y, w, h, 4);
  ctx.fill();
  ctx.fillStyle = color;
  if (frac > 0) {
    roundRect(ctx, x, y, Math.max(6, w * frac), h, 4);
    ctx.fill();
  }
  if (frac >= 1) {
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 10px "Segoe UI", Arial, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('SPECIAL READY', x + 4, y + h - 1);
  }
}

function drawRoundPips(ctx, x, y, won, color, alignRight) {
  for (let i = 0; i < MATCH.roundsToWin; i++) {
    const px = alignRight ? x - i * 22 - 10 : x + i * 22;
    ctx.beginPath();
    ctx.arc(px, y + 6, 7, 0, Math.PI * 2);
    ctx.fillStyle = i < won ? color : 'rgba(255, 255, 255, 0.22)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.5)';
    ctx.lineWidth = 1.5;
    ctx.stroke();
  }
}

export function drawBanner(ctx, lines, subline) {
  ctx.save();
  ctx.textAlign = 'center';
  ctx.fillStyle = 'rgba(10, 6, 16, 0.55)';
  ctx.fillRect(0, 170, 960, 150);
  ctx.fillStyle = '#ffd166';
  ctx.font = 'bold 64px "Segoe UI", Arial, sans-serif';
  ctx.shadowColor = 'rgba(0, 0, 0, 0.6)';
  ctx.shadowBlur = 18;
  ctx.fillText(lines, 480, 240);
  ctx.shadowBlur = 0;
  if (subline) {
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 20px "Segoe UI", Arial, sans-serif';
    ctx.fillText(subline, 480, 282);
  }
  ctx.restore();
}
