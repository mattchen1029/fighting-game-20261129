// Ember Clash — keyboard and mouse input. Two players share one keyboard:
// P1 on WASD + F/G/H, P2 on the arrows + J/K/L. Keys are tracked as held
// state plus a one-frame "pressed" edge so attacks fire exactly once.
export const P1_KEYS = {
  left: 'KeyA',
  right: 'KeyD',
  jump: 'KeyW',
  block: 'KeyS',
  punch: 'KeyF',
  kick: 'KeyG',
  special: 'KeyH',
};

export const P2_KEYS = {
  left: 'ArrowLeft',
  right: 'ArrowRight',
  jump: 'ArrowUp',
  block: 'ArrowDown',
  punch: 'KeyJ',
  kick: 'KeyK',
  special: 'KeyL',
};

export class Input {
  constructor() {
    this.held = new Set();
    this.pressed = new Set();
    this.mouse = { x: 0, y: 0, clicked: false };
    this._onKeyDown = (e) => {
      if (e.repeat) return;
      this.held.add(e.code);
      this.pressed.add(e.code);
      // Keep arrows and space from scrolling the page while fighting.
      if (e.code.startsWith('Arrow') || e.code === 'Space') e.preventDefault();
    };
    this._onKeyUp = (e) => this.held.delete(e.code);
    this._onMouseMove = (e) => {
      const rect = e.target.getBoundingClientRect();
      this.mouse.x = (e.clientX - rect.left) * (960 / rect.width);
      this.mouse.y = (e.clientY - rect.top) * (540 / rect.height);
    };
    this._onMouseDown = (e) => {
      this._onMouseMove(e);
      this.mouse.clicked = true;
    };
    window.addEventListener('keydown', this._onKeyDown);
    window.addEventListener('keyup', this._onKeyUp);
  }

  attachCanvas(canvas) {
    canvas.addEventListener('mousemove', this._onMouseMove);
    canvas.addEventListener('mousedown', this._onMouseDown);
  }

  isHeld(code) { return this.held.has(code); }
  wasPressed(code) { return this.pressed.has(code); }

  // Read one player's keys into a plain intent object for this frame.
  readPlayer(keys) {
    return {
      left: this.held.has(keys.left),
      right: this.held.has(keys.right),
      jump: this.pressed.has(keys.jump),
      block: this.held.has(keys.block),
      punch: this.pressed.has(keys.punch),
      kick: this.pressed.has(keys.kick),
      special: this.pressed.has(keys.special),
    };
  }

  consumeMouseClick() {
    const clicked = this.mouse.clicked;
    this.mouse.clicked = false;
    return clicked;
  }

  // Call once per frame, after the game has read the inputs.
  endFrame() {
    this.pressed.clear();
  }
}
