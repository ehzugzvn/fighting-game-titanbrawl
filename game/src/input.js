// Keyboard input for both fighters on one keyboard, plus a tiny input object
// the AI and the staged shots can build by hand. P1: WASD to move, F attack,
// G special, H grab. P2: arrows to move, comma attack, period special, slash
// grab. Holding away from the opponent blocks; holding down blocks low.
export const P1_KEYS = {
  left: ['KeyA'],
  right: ['KeyD'],
  jump: ['KeyW'],
  crouch: ['KeyS'],
  attack: ['KeyF'],
  special: ['KeyG'],
  grab: ['KeyH'],
};

export const P2_KEYS = {
  left: ['ArrowLeft'],
  right: ['ArrowRight'],
  jump: ['ArrowUp'],
  crouch: ['ArrowDown'],
  attack: ['Comma'],
  special: ['Period'],
  grab: ['Slash'],
};

/** An empty input: nothing held, nothing just pressed. */
export function blankInput() {
  return {
    left: false, right: false, jump: false, crouch: false,
    attack: false, special: false, grab: false,
    attackPressed: false, specialPressed: false, grabPressed: false, jumpPressed: false,
  };
}

/** Keyboard state shared by both players. Call attach once, poll each frame. */
export class Keyboard {
  constructor() {
    this.held = new Set();
    this.pressed = new Set();
    this.onKeyDown = (event) => {
      if (event.repeat) return;
      this.held.add(event.code);
      this.pressed.add(event.code);
      if (event.code.startsWith('Arrow') || event.code === 'Space') event.preventDefault();
    };
    this.onKeyUp = (event) => {
      this.held.delete(event.code);
    };
    this.onBlur = () => {
      this.held.clear();
      this.pressed.clear();
    };
  }

  attach() {
    window.addEventListener('keydown', this.onKeyDown);
    window.addEventListener('keyup', this.onKeyUp);
    window.addEventListener('blur', this.onBlur);
  }

  detach() {
    window.removeEventListener('keydown', this.onKeyDown);
    window.removeEventListener('keyup', this.onKeyUp);
    window.removeEventListener('blur', this.onBlur);
  }

  /** Read one player's input from the current key state. */
  read(mapping) {
    const input = blankInput();
    const down = (action) => mapping[action].some((code) => this.held.has(code));
    const hit = (action) => mapping[action].some((code) => this.pressed.has(code));
    input.left = down('left');
    input.right = down('right');
    input.jump = down('jump');
    input.crouch = down('crouch');
    input.attack = down('attack');
    input.special = down('special');
    input.grab = down('grab');
    input.attackPressed = hit('attack');
    input.specialPressed = hit('special');
    input.grabPressed = hit('grab');
    input.jumpPressed = hit('jump');
    return input;
  }

  /** Clear the just-pressed edges; call once per simulation step. */
  endStep() {
    this.pressed.clear();
  }
}
