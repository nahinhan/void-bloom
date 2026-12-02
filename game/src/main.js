// Void Bloom: the game loop and the state machine. Title, playing and game
// over; a click or Enter starts, R restarts instantly, and the loop is
// capped so a tab switch never jumps the world forward.
import { CFG } from './config.js';
import { Input } from './input.js';
import { Sfx } from './audio.js';
import { World } from './world.js';
import { Render } from './render.js';
import { buildShotWorld, shotFromQuery } from './shots.js';

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const sfx = new Sfx();
const input = new Input(canvas);
const render = new Render(canvas);
let world = new World(sfx);
let last = performance.now();
let shotWorld = null;

const shot = shotFromQuery();
if (shot) {
  shotWorld = buildShotWorld(shot);
  if (shotWorld) world = shotWorld;
}

function resize() {
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  canvas.width = CFG.W * dpr;
  canvas.height = CFG.H * dpr;
  canvas.getContext('2d').setTransform(dpr, 0, 0, dpr, 0, 0);
}
window.addEventListener('resize', resize);
resize();

function announce() {
  if (!status) return;
  if (world.state === 'title') status.textContent = 'Void Bloom. Press Enter to start.';
  else if (world.state === 'playing') status.textContent = `Score ${world.score}. Wave ${world.wave}. Lives ${world.lives}.`;
  else status.textContent = `Game over. Final score ${world.score}. Wave ${world.wave}. Press R to play again.`;
}

function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  if (!shotWorld) {
    if (world.state === 'title') {
      if (input.hit('Enter', 'Space') || input.click()) {
        sfx.ensure();
        world.start();
        announce();
      }
    } else if (world.state === 'over') {
      if (input.hit('KeyR', 'Enter', 'Space') || input.click()) {
        sfx.ensure();
        world.start();
        announce();
      }
    } else {
      world.update(dt, input);
    }
  }
  render.draw(world, now / 1000);
  input.endFrame();
  requestAnimationFrame(frame);
}
announce();
requestAnimationFrame(frame);

// Test hook: lets an automated playtest read the live game state.
window.__voidbloom = { world: () => world, input };
