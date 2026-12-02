// Void Bloom: the things that move. Plain objects, no classes for the
// swarm, so spawning a wave is cheap and the world stays easy to reset.
import { CFG } from './config.js';

export function makePlayer() {
  return {
    x: CFG.W / 2,
    y: CFG.H / 2,
    vx: 0,
    vy: 0,
    angle: -Math.PI / 2,
    radius: CFG.playerRadius,
    fireCd: 0,
    invuln: 0,
    alive: true,
  };
}

export function makeEnemy(kind, x, y, rng) {
  const k = CFG.kinds[kind];
  return {
    kind,
    x,
    y,
    vx: 0,
    vy: 0,
    hp: k.hp,
    maxHp: k.hp,
    radius: k.radius,
    score: k.score,
    embers: k.embers,
    color: k.color,
    sides: k.sides,
    rot: rng() * Math.PI * 2,
    spin: (rng() - 0.5) * 2.2,
    t: rng() * 10,
    shootCd: 1.2 + rng() * 1.5,
  };
}

export function makeBullet(x, y, angle) {
  return {
    x,
    y,
    vx: Math.cos(angle) * CFG.bulletSpeed,
    vy: Math.sin(angle) * CFG.bulletSpeed,
    life: CFG.bulletLife,
    radius: CFG.bulletRadius,
  };
}

export function makeOrb(x, y, angle, speed) {
  return { x, y, vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed, life: 4, radius: 6 };
}

export function makeEmber(x, y, rng) {
  const a = rng() * Math.PI * 2;
  const s = 30 + rng() * 70;
  return { x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, life: 9, radius: 6, t: rng() * 10 };
}

export function makeParticle(x, y, color, rng, n = 10, speed = 220) {
  const out = [];
  for (let i = 0; i < n; i++) {
    const a = rng() * Math.PI * 2;
    const s = speed * (0.3 + rng() * 0.9);
    out.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, life: 0.4 + rng() * 0.4, max: 0.8, color, radius: 1.5 + rng() * 2.5 });
  }
  return out;
}

export function makeFloatText(x, y, text, color) {
  return { x, y, text, color, life: 0.9 };
}

// A deterministic RNG (mulberry32) for screenshot states and wave layouts.
export function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
