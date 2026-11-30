// Ember Clash — one fighter: physics, pose state machine and the moves.
// A fighter is always in exactly one state: idle, walk, jump, block,
// attack (with a move key and a frame counter), hit (stagger), ko, win.
import { MATCH, MOVES, STAGE } from './config.js';

export class Fighter {
  constructor(def, x, facingRight) {
    this.def = def;
    this.x = x;
    this.y = STAGE.groundY;
    this.vx = 0;
    this.vy = 0;
    this.facingRight = facingRight;
    this.health = MATCH.maxHealth;
    this.meter = 0;
    this.state = 'idle';
    this.moveKey = null;
    this.moveFrame = 0;
    this.hitFrame = 0;
    this.roundsWon = 0;
    this.walkCycle = 0;
    this.attackLanded = false;
    this.isAI = false;
    this.ai = { thinkIn: 0, plan: 'approach', planFor: 0 };
  }

  get width() { return this.def.width; }
  get height() { return this.def.height; }
  get onGround() { return this.y >= STAGE.groundY; }
  get busy() { return this.state === 'attack' || this.state === 'hit' || this.state === 'ko'; }

  // Front edge of the body, used for spacing and for measuring reach.
  frontEdge() {
    return this.facingRight ? this.x + this.width / 2 : this.x - this.width / 2;
  }

  reset(x, facingRight) {
    this.x = x;
    this.y = STAGE.groundY;
    this.vx = 0;
    this.vy = 0;
    this.facingRight = facingRight;
    this.health = MATCH.maxHealth;
    this.meter = 0;
    this.state = 'idle';
    this.moveKey = null;
    this.moveFrame = 0;
    this.hitFrame = 0;
    this.attackLanded = false;
  }

  startAttack(moveKey) {
    if (this.busy || this.state === 'win') return false;
    if (moveKey === 'special' && this.meter < MATCH.specialCost) return false;
    if (moveKey === 'special') this.meter -= MATCH.specialCost;
    this.state = 'attack';
    this.moveKey = moveKey;
    this.moveFrame = 0;
    this.attackLanded = false;
    this.specialFired = false;
    this.vx = 0;
    return true;
  }

  takeHit(move, attacker) {
    if (this.state === 'ko') return;
    const blocking = this.state === 'block' && this.onGround;
    const damage = blocking ? 1 : move.damage + attacker.def.damageBonus;
    this.health = Math.max(0, this.health - damage);
    this.meter = Math.min(MATCH.maxMeter, this.meter + MATCH.meterPerHitTaken);
    attacker.meter = Math.min(MATCH.maxMeter, attacker.meter + MATCH.meterPerHitDealt);
    const dir = attacker.facingRight ? 1 : -1;
    if (this.health <= 0) {
      this.state = 'ko';
      this.vx = dir * 3;
      this.vy = -6;
    } else if (blocking) {
      this.state = 'hit';
      this.hitFrame = 0;
      this.vx = dir * 1.2;
    } else {
      this.state = 'hit';
      this.hitFrame = 0;
      this.vx = dir * (move.pushback * 0.55);
      this.vy = 0;
    }
    return { damage, blocked: blocking };
  }

  // One tick of movement, gravity and state timers. `intent` comes from a
  // keyboard (input.readPlayer) or from the demo AI in combat.js.
  update(intent, opponent) {
    // Face the opponent whenever free to act.
    if (this.state !== 'ko') this.facingRight = opponent.x > this.x;

    if (this.state === 'ko') {
      this.vy += MATCH.gravity;
      this.y += this.vy;
      this.x += this.vx;
      if (this.y >= STAGE.groundY) { this.y = STAGE.groundY; this.vy = 0; this.vx = 0; }
      this.clampToStage();
      return;
    }

    // A round winner holds their victory pose.
    if (this.state === 'win') return;

    if (this.state === 'hit') {
      this.hitFrame++;
      this.x += this.vx;
      this.vx *= 0.82;
      if (this.hitFrame >= 12) {
        this.state = 'idle';
        this.vx = 0;
      }
      this.clampToStage();
      return;
    }

    if (this.state === 'attack') {
      this.moveFrame++;
      const move = MOVES[this.moveKey];
      const total = move.startup + move.active + move.recovery;
      // A kick lunges a little as it comes out.
      if (this.moveKey === 'kick' && this.moveFrame >= move.startup && this.moveFrame < move.startup + move.active) {
        this.x += (this.facingRight ? 1 : -1) * 2.2;
      }
      // Attacks work in the air too, so gravity still applies mid-swing.
      this.vy += MATCH.gravity;
      this.y += this.vy;
      if (this.y >= STAGE.groundY) { this.y = STAGE.groundY; this.vy = 0; }
      if (this.moveFrame >= total) {
        this.state = 'idle';
        this.moveKey = null;
        this.moveFrame = 0;
      }
      this.clampToStage();
      return;
    }

    // Free to act: walk, jump, block or start a move.
    if (intent.block && this.onGround) {
      this.state = 'block';
      this.vx = 0;
    } else if (intent.jump && this.onGround) {
      this.vy = this.def.jumpVelocity;
      this.y += this.vy;
      this.state = 'jump';
    } else if (intent.left || intent.right) {
      const dir = intent.left ? -1 : 1;
      // Walking backwards while facing the foe is a retreat; forwards closes in.
      this.x += dir * this.def.walkSpeed;
      this.state = 'walk';
      this.walkCycle += 1;
    } else {
      this.state = this.onGround ? 'idle' : 'jump';
    }

    if (intent.punch) this.startAttack('punch');
    else if (intent.kick) this.startAttack('kick');
    else if (intent.special) this.startAttack('special');

    // Gravity and landing.
    this.vy += MATCH.gravity;
    this.y += this.vy;
    if (this.y >= STAGE.groundY) {
      this.y = STAGE.groundY;
      this.vy = 0;
      if (this.state === 'jump') this.state = 'idle';
    }
    this.clampToStage();
  }

  clampToStage() {
    const half = this.width / 2;
    this.x = Math.max(STAGE.leftWall + half, Math.min(STAGE.rightWall - half, this.x));
  }

  // The live hitbox of the current attack, or null when no hit is active.
  attackBox() {
    if (this.state !== 'attack' || !this.moveKey) return null;
    const move = MOVES[this.moveKey];
    if (this.moveFrame < move.startup || this.moveFrame >= move.startup + move.active) return null;
    const reach = move.range + this.def.reachBonus;
    const dir = this.facingRight ? 1 : -1;
    const x0 = this.frontEdge();
    return {
      x: dir > 0 ? x0 : x0 - reach,
      y: this.y - move.height,
      w: reach,
      h: move.height,
    };
  }

  bodyBox() {
    const crouch = this.state === 'block' ? 0.82 : 1;
    return {
      x: this.x - this.width / 2,
      y: this.y - this.height * crouch,
      w: this.width,
      h: this.height * crouch,
    };
  }
}
