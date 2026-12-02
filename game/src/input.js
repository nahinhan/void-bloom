// Void Bloom: keyboard and mouse input. Keys are tracked by code so the game
// never depends on layout; the mouse aim is kept in arena coordinates.
export class Input {
  constructor(canvas) {
    this.keys = new Set();
    this.mouse = { x: 0, y: 0, down: false };
    this.pressed = new Set();
    this.clicked = false;
    this.canvas = canvas;
    window.addEventListener('keydown', (e) => {
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) e.preventDefault();
      if (!e.repeat) this.pressed.add(e.code);
      this.keys.add(e.code);
    });
    window.addEventListener('keyup', (e) => this.keys.delete(e.code));
    window.addEventListener('blur', () => {
      this.keys.clear();
      this.mouse.down = false;
    });
    canvas.addEventListener('mousemove', (e) => this.updateMouse(e));
    canvas.addEventListener('mousedown', (e) => {
      this.updateMouse(e);
      if (e.button === 0) {
        this.mouse.down = true;
        this.clicked = true;
      }
      if (e.button === 2) this.pressed.add('NovaKey');
    });
    window.addEventListener('mouseup', (e) => {
      if (e.button === 0) this.mouse.down = false;
    });
    canvas.addEventListener('contextmenu', (e) => e.preventDefault());
  }

  updateMouse(e) {
    const r = this.canvas.getBoundingClientRect();
    this.mouse.x = ((e.clientX - r.left) / r.width) * 960;
    this.mouse.y = ((e.clientY - r.top) / r.height) * 600;
  }

  down(...codes) {
    return codes.some((c) => this.keys.has(c));
  }

  // True once for the frame the key went down, then consumed.
  hit(...codes) {
    for (const c of codes) {
      if (this.pressed.has(c)) {
        this.pressed.delete(c);
        return true;
      }
    }
    return false;
  }

  // True once for the frame the primary button went down, then consumed.
  // A quick click is never lost between frames.
  click() {
    if (this.clicked) {
      this.clicked = false;
      return true;
    }
    return false;
  }

  endFrame() {
    this.pressed.clear();
    this.clicked = false;
  }
}
