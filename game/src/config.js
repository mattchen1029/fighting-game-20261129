// Ember Clash — shared tuning: stage size, round rules and every move's
// reach, damage and timing. Distinct reach and recovery per move is what
// makes the match-up learnable, so each move is tuned on its own row.
export const STAGE = {
  width: 960,
  height: 540,
  groundY: 452,
  leftWall: 36,
  rightWall: 924,
};

export const MATCH = {
  roundTimeSeconds: 60,
  roundsToWin: 2,
  maxHealth: 100,
  maxMeter: 100,
  meterPerHitDealt: 9,
  meterPerHitTaken: 5,
  specialCost: 50,
  walkSpeed: 3.4,
  jumpVelocity: -13.5,
  gravity: 0.8,
};

// Frames are 1/60s ticks. startup = frames before the hit lands,
// active = frames the hitbox is live, recovery = frames before you can act.
export const MOVES = {
  punch: { name: 'Punch', range: 52, damage: 5, startup: 4, active: 3, recovery: 9, hitstop: 4, pushback: 4, height: 96 },
  kick: { name: 'Kick', range: 78, damage: 9, startup: 9, active: 4, recovery: 16, hitstop: 6, pushback: 8, height: 88 },
  sweep: { name: 'Sweep', range: 66, damage: 7, startup: 12, active: 4, recovery: 20, hitstop: 5, pushback: 6, height: 60 },
  special: { name: 'Ember Slash', range: 0, damage: 13, startup: 14, active: 1, recovery: 22, hitstop: 8, pushback: 10, height: 96 },
};

// Two original fighters: same move set, different bodies and tempos.
// Kaze is quick and light (faster walk, weaker kick); Rook is heavy and
// long-limbed (slower walk, longer reach, harder hits).
export const FIGHTERS = {
  kaze: {
    id: 'kaze',
    name: 'KAZE',
    title: 'the Swift Gale',
    color: '#35b6ff',
    dark: '#0e5f8f',
    accent: '#bfe9ff',
    walkSpeed: 3.9,
    jumpVelocity: -14.2,
    height: 118,
    width: 46,
    reachBonus: 0,
    damageBonus: 0,
    specialColor: '#7fe3ff',
    specialName: 'Gale Slash',
  },
  rook: {
    id: 'rook',
    name: 'ROOK',
    title: 'the Ember Brawler',
    color: '#ff7a2f',
    dark: '#8f2f0e',
    accent: '#ffd9b0',
    walkSpeed: 3.0,
    jumpVelocity: -12.8,
    height: 128,
    width: 58,
    reachBonus: 10,
    damageBonus: 2,
    specialColor: '#ffb347',
    specialName: 'Ember Blast',
  },
};
