// Ember Clash — the game itself: screens, rounds, the 60fps loop, hit-stop,
// screen shake, KO slow motion and the demo mode the screenshots use.
// Two original fighters, Kaze and Rook, fight best-of-3 rounds on one
// screen; first to 2 round wins takes the match.
import { FIGHTERS, MATCH, MOVES, STAGE } from './config.js';
import { Input, P1_KEYS, P2_KEYS } from './input.js';
import { Fighter } from './fighter.js';
import { DamageNumber, Projectile, Spark, aiIntent, boxesOverlap, resolveCombat } from './combat.js';
import { drawBanner, drawDamageNumbers, drawFighter, drawHUD, drawProjectile, drawSparks, drawStage } from './render.js';
import { SoundBank } from './audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const input = new Input();
input.attachCanvas(canvas);
const sounds = new SoundBank();

// ?demo=fight  — both fighters AI-controlled, match starts at once.
// ?demo=special — same, but both meters start half full so a special flies early.
// ?demo=ko — P2 starts at 6 HP so the round ends in a KO within seconds.
const params = new URLSearchParams(location.search);
const demoMode = params.get('demo');
const DEMO = demoMode === 'fight' || demoMode === 'special' || demoMode === 'ko';

// A fixed-seed random source for the demo AI so screenshot runs are
// repeatable; real play uses Math.random.
let seed = 20261130;
function demoRng() {
  seed = (seed * 1664525 + 1013904223) >>> 0;
  return seed / 4294967296;
}
const rng = DEMO ? demoRng : Math.random;

const p1 = new Fighter(FIGHTERS.kaze, 300, true);
const p2 = new Fighter(FIGHTERS.rook, 660, false);
if (DEMO) {
  p1.isAI = true;
  p2.isAI = true;
}

let screen = 'title'; // title | intro | fight | roundEnd | matchEnd
let roundNumber = 1;
let timeLeft = MATCH.roundTimeSeconds;
let frame = 0;
let introFrames = 0;
let roundEndFrames = 0;
let matchWinner = null;
let roundWinner = null;
let hitstop = 0;
let shake = 0;
let koSlowmo = 0;
let projectiles = [];
let sparks = [];
let damageNumbers = [];
let bannerText = '';
let bannerSub = '';
let bannerFrames = 0;

function startRound() {
  p1.reset(300, true);
  p2.reset(660, false);
  if (demoMode === 'ko') p2.health = 6;
  if (demoMode === 'special') { p1.meter = 50; p2.meter = 50; }
  timeLeft = MATCH.roundTimeSeconds;
  projectiles = [];
  sparks = [];
  damageNumbers = [];
  hitstop = 0;
  shake = 0;
  koSlowmo = 0;
  roundWinner = null;
  screen = 'intro';
  introFrames = 0;
  bannerText = `ROUND ${roundNumber}`;
  bannerSub = 'First to 2 rounds wins the match';
  bannerFrames = 90;
  sounds.round();
}

function startMatch() {
  p1.roundsWon = 0;
  p2.roundsWon = 0;
  roundNumber = 1;
  matchWinner = null;
  startRound();
}

function endRound(winner, loser) {
  roundWinner = winner;
  winner.roundsWon++;
  winner.state = 'win';
  loser.state = loser.health <= 0 ? 'ko' : loser.state;
  screen = 'roundEnd';
  roundEndFrames = 0;
  bannerText = loser.health <= 0 ? 'K.O.!' : 'TIME UP!';
  bannerSub = `${winner.def.name} takes Round ${roundNumber}`;
  bannerFrames = 150;
  shake = 10;
  sounds.ko();
  if (winner.roundsWon >= MATCH.roundsToWin) {
    matchWinner = winner;
  }
}

function updateFight() {
  frame++;
  if (hitstop > 0) {
    hitstop--;
    return;
  }
  const slow = koSlowmo > 0;
  if (slow) koSlowmo--;

  // Timer ticks once a second of fight time.
  if (frame % 60 === 0) timeLeft = Math.max(0, timeLeft - 1);

  const intent1 = p1.isAI ? aiIntent(p1, p2, rng) : input.readPlayer(P1_KEYS);
  const intent2 = p2.isAI ? aiIntent(p2, p1, rng) : input.readPlayer(P2_KEYS);
  p1.update(intent1, p2);
  p2.update(intent2, p1);

  // Fighters cannot pass through each other.
  const minGap = (p1.width + p2.width) / 2 - 4;
  const gap = p2.x - p1.x;
  if (Math.abs(gap) < minGap && p1.onGround && p2.onGround) {
    const push = (minGap - Math.abs(gap)) / 2;
    const dir = gap >= 0 ? 1 : -1;
    p1.x -= dir * push;
    p2.x += dir * push;
    p1.clampToStage();
    p2.clampToStage();
  }

  // Resolve hits and projectiles.
  const events = [];
  resolveCombat(p1, p2, projectiles, events);
  projectiles = projectiles.filter((p) => !p.dead);
  for (const ev of events) {
    if (ev.type === 'hit') {
      hitstop = ev.hitstop;
      shake = ev.big ? 7 : 4;
      for (let i = 0; i < (ev.big ? 14 : 8); i++) sparks.push(new Spark(ev.x, ev.y, ev.big ? '#ffd166' : '#ffffff', ev.big));
      damageNumbers.push(new DamageNumber(ev.x, ev.y - 18, `-${ev.damage}${ev.blocked ? ' BLOCK' : ''}`, ev.blocked ? '#9fd8ff' : '#ffd166'));
      if (ev.blocked) sounds.block();
      else if (ev.big) sounds.kick();
      else sounds.punch();
    } else if (ev.type === 'special') {
      sounds.special();
    }
  }

  for (const s of sparks) s.update();
  sparks = sparks.filter((s) => s.life > 0);
  for (const n of damageNumbers) n.update();
  damageNumbers = damageNumbers.filter((n) => n.life > 0);

  // Round ends on KO or on the timer.
  if (screen === 'fight') {
    if (p1.health <= 0 || p2.health <= 0) {
      koSlowmo = 50;
      const winner = p1.health > 0 ? p1 : p2;
      const loser = winner === p1 ? p2 : p1;
      endRound(winner, loser);
    } else if (timeLeft <= 0) {
      const winner = p1.health === p2.health ? (p1.meter >= p2.meter ? p1 : p2) : (p1.health > p2.health ? p1 : p2);
      const loser = winner === p1 ? p2 : p1;
      endRound(winner, loser);
    }
  }
}

function update() {
  if (screen === 'title') {
    if (input.wasPressed('Enter') || (input.consumeMouseClick() && inStartButton())) {
      sounds.unlock();
      startMatch();
    }
  } else if (screen === 'intro') {
    introFrames++;
    if (introFrames === 1) sounds.round();
    if (introFrames > 110) {
      screen = 'fight';
      bannerText = 'FIGHT!';
      bannerFrames = 40;
    }
  } else if (screen === 'fight') {
    updateFight();
  } else if (screen === 'roundEnd') {
    roundEndFrames++;
    // Let the KO pose settle, then move on.
    if (roundEndFrames > 170) {
      if (matchWinner) {
        screen = 'matchEnd';
      } else {
        roundNumber++;
        startRound();
      }
    }
  } else if (screen === 'matchEnd') {
    if (input.wasPressed('KeyR') || (input.consumeMouseClick() && inStartButton())) {
      startMatch();
    }
  }
  if (input.wasPressed('KeyM')) sounds.toggleMute();
  if (input.wasPressed('KeyR') && (screen === 'fight' || screen === 'roundEnd')) startMatch();
  input.endFrame();
}

function inStartButton() {
  const m = input.mouse;
  return m.x >= 360 && m.x <= 600 && m.y >= 380 && m.y <= 436;
}

function drawTitle() {
  drawStage(ctx, frame);
  // Idle fighters facing off behind the title.
  const ghost1 = new Fighter(FIGHTERS.kaze, 300, true);
  const ghost2 = new Fighter(FIGHTERS.rook, 660, false);
  drawFighter(ctx, ghost1, frame);
  drawFighter(ctx, ghost2, frame);
  ctx.save();
  ctx.textAlign = 'center';
  ctx.fillStyle = 'rgba(10, 6, 16, 0.45)';
  ctx.fillRect(0, 60, 960, 190);
  ctx.fillStyle = '#ffd166';
  ctx.font = 'bold 72px "Segoe UI", Arial, sans-serif';
  ctx.shadowColor = 'rgba(0,0,0,0.7)';
  ctx.shadowBlur = 20;
  ctx.fillText('EMBER CLASH', 480, 150);
  ctx.shadowBlur = 0;
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 22px "Segoe UI", Arial, sans-serif';
  ctx.fillText('A two-player fighting game — best of 3 rounds', 480, 192);
  ctx.font = '16px "Segoe UI", Arial, sans-serif';
  ctx.fillStyle = '#d9c8ee';
  ctx.fillText('P1  A/D move · W jump · S block · F punch · G kick · H ember slash', 480, 224);
  ctx.fillText('P2  ←/→ move · ↑ jump · ↓ block · J punch · K kick · L ember blast', 480, 248);
  // Start button (mouse or Enter).
  const hover = input.mouse.x >= 360 && input.mouse.x <= 600 && input.mouse.y >= 380 && input.mouse.y <= 436;
  ctx.fillStyle = hover ? '#ffcf5e' : '#ffb347';
  ctx.beginPath();
  ctx.roundRect(360, 380, 240, 56, 10);
  ctx.fill();
  ctx.fillStyle = '#241505';
  ctx.font = 'bold 24px "Segoe UI", Arial, sans-serif';
  ctx.fillText('START FIGHT', 480, 417);
  ctx.fillStyle = '#ffffff';
  ctx.font = '15px "Segoe UI", Arial, sans-serif';
  ctx.fillText('or press Enter — R rematches · M mutes', 480, 462);
  ctx.restore();
}

function draw() {
  ctx.save();
  if (shake > 0) {
    ctx.translate((Math.random() - 0.5) * shake, (Math.random() - 0.5) * shake);
    shake *= 0.86;
    if (shake < 0.4) shake = 0;
  }
  drawStage(ctx, frame);
  if (screen === 'title') {
    drawTitle();
    ctx.restore();
    return;
  }
  for (const p of projectiles) drawProjectile(ctx, p);
  drawFighter(ctx, p1, frame);
  drawFighter(ctx, p2, frame);
  drawSparks(ctx, sparks);
  drawDamageNumbers(ctx, damageNumbers);
  drawHUD(ctx, p1, p2, timeLeft, roundNumber);

  if (bannerFrames > 0 && screen !== 'matchEnd') {
    drawBanner(ctx, bannerText, bannerSub);
    bannerFrames--;
  }
  if (screen === 'matchEnd' && matchWinner) {
    ctx.save();
    ctx.fillStyle = 'rgba(10, 6, 16, 0.55)';
    ctx.fillRect(0, 130, 960, 220);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffd166';
    ctx.font = 'bold 58px "Segoe UI", Arial, sans-serif';
    ctx.fillText(`${matchWinner.def.name} WINS!`, 480, 210);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 20px "Segoe UI", Arial, sans-serif';
    ctx.fillText(`${matchWinner.def.name} takes the match ${matchWinner.roundsWon} – ${matchWinner === p1 ? p2.roundsWon : p1.roundsWon}`, 480, 252);
    ctx.font = '16px "Segoe UI", Arial, sans-serif';
    ctx.fillStyle = '#d9c8ee';
    ctx.fillText('Press R or click below for a rematch', 480, 288);
    const hover = input.mouse.x >= 360 && input.mouse.x <= 600 && input.mouse.y >= 380 && input.mouse.y <= 436;
    ctx.fillStyle = hover ? '#ffcf5e' : '#ffb347';
    ctx.beginPath();
    ctx.roundRect(380, 380, 200, 50, 10);
    ctx.fill();
    ctx.fillStyle = '#241505';
    ctx.font = 'bold 22px "Segoe UI", Arial, sans-serif';
    ctx.fillText('REMATCH', 480, 414);
    ctx.restore();
  }
  ctx.restore();
}

function loop() {
  update();
  draw();
  // Exposed for automated play-testing only: current match state.
  window.__emberState = {
    screen, round: roundNumber,
    p1hp: Math.round(p1.health), p2hp: Math.round(p2.health),
    p1meter: Math.round(p1.meter), p2meter: Math.round(p2.meter),
    timeLeft, projectiles: projectiles.length,
  };
  requestAnimationFrame(loop);
}

// In demo mode the match starts on its own (the title screen is skipped),
// so the screenshots show a live fight, with the round banner and the
// demo's starting meter / health already applied by startRound().
if (DEMO) startRound();

requestAnimationFrame(loop);
