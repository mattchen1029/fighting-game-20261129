// Ember Clash — hit resolution, projectiles, sparks and the demo AI.
// Combat is deliberately small: melee boxes overlap body boxes, and the
// special fires a projectile that travels the whole stage.
import { MATCH, MOVES, STAGE } from './config.js';

export function boxesOverlap(a, b) {
  return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
}

export class Projectile {
  constructor(x, y, dir, owner, color) {
    this.x = x;
    this.y = y;
    this.dir = dir;
    this.owner = owner;
    this.color = color;
    this.speed = 7;
    this.radius = 16;
    this.dead = false;
    this.trail = [];
  }

  update() {
    this.trail.push({ x: this.x, y: this.y });
    if (this.trail.length > 8) this.trail.shift();
    this.x += this.dir * this.speed;
    if (this.x < STAGE.leftWall - 20 || this.x > STAGE.rightWall + 20) this.dead = true;
  }

  box() {
    return { x: this.x - this.radius, y: this.y - this.radius, w: this.radius * 2, h: this.radius * 2 };
  }
}

export class Spark {
  constructor(x, y, color, big) {
    this.x = x;
    this.y = y;
    this.vx = (Math.random() - 0.5) * (big ? 9 : 6);
    this.vy = (Math.random() - 0.7) * (big ? 8 : 5);
    this.life = big ? 16 : 10;
    this.maxLife = this.life;
    this.color = color;
    this.size = big ? 5 : 3;
  }

  update() {
    this.x += this.vx;
    this.y += this.vy;
    this.vy += 0.35;
    this.life--;
  }
}

export class DamageNumber {
  constructor(x, y, text, color) {
    this.x = x;
    this.y = y;
    this.text = text;
    this.color = color;
    this.life = 34;
  }

  update() {
    this.y -= 1.1;
    this.life--;
  }
}

// Resolve one frame of combat between the two fighters. Returns an event
// list the main loop turns into hit-stop, shake, sound and particles.
export function resolveCombat(a, b, projectiles, events) {
  for (const attacker of [a, b]) {
    const defender = attacker === a ? b : a;
    const box = attacker.attackBox();
    if (box && !attacker.attackLanded && boxesOverlap(box, defender.bodyBox())) {
      const move = MOVES[attacker.moveKey];
      attacker.attackLanded = true;
      const result = defender.takeHit(move, attacker);
      const hx = defender.x - (attacker.facingRight ? defender.width / 2 : -defender.width / 2);
      const hy = defender.y - defender.height * 0.62;
      events.push({
        type: 'hit',
        x: hx, y: hy,
        damage: result.damage,
        blocked: result.blocked,
        hitstop: move.hitstop,
        big: attacker.moveKey !== 'punch',
        color: attacker.def.specialColor,
      });
      if (attacker.moveKey === 'special') {
        // The special's melee swing also launches the projectile.
      }
    }
    // A special launches its projectile the moment the swing comes out,
    // whether or not the swing itself connects.
    if (attacker.state === 'attack' && attacker.moveKey === 'special'
      && !attacker.specialFired && attacker.moveFrame >= MOVES.special.startup) {
      attacker.specialFired = true;
      const dir = attacker.facingRight ? 1 : -1;
      projectiles.push(new Projectile(
        attacker.frontEdge() + dir * 24,
        attacker.y - attacker.height * 0.62,
        dir, attacker, attacker.def.specialColor,
      ));
      events.push({ type: 'special', x: attacker.x, y: attacker.y - 60 });
    }
  }

  for (const p of projectiles) {
    p.update();
    if (p.dead) continue;
    const target = p.owner === a ? b : a;
    if (target.state !== 'ko' && boxesOverlap(p.box(), target.bodyBox())) {
      const fakeMove = { damage: MOVES.special.damage, pushback: MOVES.special.pushback };
      const result = target.takeHit(fakeMove, p.owner);
      p.dead = true;
      events.push({
        type: 'hit',
        x: target.x, y: target.y - target.height * 0.6,
        damage: result.damage, blocked: result.blocked,
        hitstop: 7, big: true, color: p.color,
      });
    }
  }
}

// A simple demo AI so the game can play itself for screenshots and for a
// one-player taster: approach, strike in range, block sometimes, jump to
// close distance, and fire the special the moment the meter is full.
export function aiIntent(fighter, opponent, rng) {
  const ai = fighter.ai;
  ai.thinkIn--;
  if (ai.thinkIn <= 0) {
    ai.thinkIn = 9 + Math.floor(rng() * 14);
    const dist = Math.abs(opponent.x - fighter.x);
    const roll = rng();
    if (fighter.meter >= MATCH.specialCost && dist > 130 && roll < 0.85) ai.plan = 'special';
    else if (dist > 92) ai.plan = roll < 0.72 ? 'approach' : (roll < 0.86 ? 'jump-in' : 'retreat');
    else if (dist > 62) ai.plan = roll < 0.55 ? 'kick' : 'approach';
    else ai.plan = roll < 0.4 ? 'punch' : (roll < 0.6 ? 'kick' : (roll < 0.78 ? 'block' : 'retreat'));
    ai.planFor = ai.thinkIn;
  }
  const toward = opponent.x > fighter.x;
  const intent = { left: false, right: false, jump: false, block: false, punch: false, kick: false, special: false };
  switch (ai.plan) {
    case 'approach':
      intent[toward ? 'right' : 'left'] = true;
      break;
    case 'retreat':
      intent[toward ? 'left' : 'right'] = true;
      break;
    case 'jump-in':
      intent[toward ? 'right' : 'left'] = true;
      if (fighter.onGround) intent.jump = true;
      break;
    case 'punch': intent.punch = true; break;
    case 'kick': intent.kick = true; break;
    case 'block': intent.block = true; break;
    case 'special': intent.special = true; break;
    default: break;
  }
  return intent;
}
