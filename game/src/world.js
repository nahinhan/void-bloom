// Void Bloom: the world. Owns the player, the swarm, the score, the combo,
// the nova meter and the waves, and answers one question a frame: what
// happened when everything moved.
import { CFG } from './config.js';
import { makeBullet, makeEmber, makeEnemy, makeFloatText, makeOrb, makeParticle, makePlayer, mulberry32 } from './entities.js';

export class World {
  constructor(sfx) {
    this.sfx = sfx;
    this.rng = Math.random;
    this.reset();
  }

  reset() {
    this.player = makePlayer();
    this.enemies = [];
    this.bullets = [];
    this.orbs = [];
    this.embers = [];
    this.particles = [];
    this.floats = [];
    this.score = 0;
    this.lives = CFG.startLives;
    this.wave = 0;
    this.combo = 0;
    this.comboT = 0;
    this.nova = 0;
    this.kills = 0;
    this.state = 'title';
    this.waveState = 'idle';
    this.waveT = 0;
    this.spawnQueue = [];
    this.spawnT = 0;
    this.shake = 0;
    this.flash = 0;
    this.novaRing = null;
    this.best = 0;
    try {
      this.best = Number(localStorage.getItem('voidbloom.best') || 0);
    } catch {
      this.best = 0;
    }
  }

  start() {
    this.reset();
    this.state = 'playing';
    this.nextWave();
  }

  nextWave() {
    this.wave++;
    const table = CFG.waves[Math.min(this.wave - 1, CFG.waves.length - 1)];
    const list = [];
    for (const [kind, n] of Object.entries(table)) {
      const count = n + Math.floor((this.wave - 1) / CFG.waves.length) * 2;
      for (let i = 0; i < count; i++) list.push(kind);
    }
    // Shuffle the spawn order so waves never feel identical.
    for (let i = list.length - 1; i > 0; i--) {
      const j = Math.floor(this.rng() * (i + 1));
      [list[i], list[j]] = [list[j], list[i]];
    }
    this.spawnQueue = list;
    this.spawnT = 0;
    this.waveState = 'spawning';
    this.sfx.wave();
  }

  spawnOne() {
    const kind = this.spawnQueue.shift();
    if (!kind) return;
    const m = 30;
    const side = Math.floor(this.rng() * 4);
    let x, y;
    if (side === 0) { x = m + this.rng() * (CFG.W - 2 * m); y = m; }
    else if (side === 1) { x = m + this.rng() * (CFG.W - 2 * m); y = CFG.H - m; }
    else if (side === 2) { x = m; y = m + this.rng() * (CFG.H - 2 * m); }
    else { x = CFG.W - m; y = m + this.rng() * (CFG.H - 2 * m); }
    this.enemies.push(makeEnemy(kind, x, y, this.rng));
  }

  fireNova() {
    if (this.state !== 'playing' || this.nova < CFG.novaNeed) return;
    this.nova = 0;
    this.flash = 0.55;
    this.shake = 14;
    this.novaRing = { x: this.player.x, y: this.player.y, r: 10 };
    this.sfx.nova();
    for (const e of this.enemies) this.killEnemy(e, false);
    this.enemies = [];
    this.orbs = [];
    this.particles.push(...makeParticle(this.player.x, this.player.y, CFG.nova, this.rng, 40, 420));
  }

  killEnemy(e, byBullet = true) {
    const mult = Math.max(1, this.combo);
    const pts = e.score * mult;
    this.score += pts;
    this.kills++;
    this.combo = Math.min(CFG.comboMax, this.combo + 1);
    this.comboT = CFG.comboWindow;
    this.floats.push(makeFloatText(e.x, e.y, `+${pts}`, mult > 1 ? '#ffe66d' : '#eaf6ff'));
    this.particles.push(...makeParticle(e.x, e.y, e.color, this.rng, 12, 240));
    for (let i = 0; i < e.embers; i++) this.embers.push(makeEmber(e.x, e.y, this.rng));
    if (byBullet) this.sfx.boom();
  }

  hurtPlayer() {
    if (this.player.invuln > 0 || this.state !== 'playing') return;
    this.lives--;
    this.combo = 0;
    this.shake = 16;
    this.flash = 0.3;
    this.sfx.hurt();
    this.particles.push(...makeParticle(this.player.x, this.player.y, CFG.player, this.rng, 26, 340));
    if (this.lives <= 0) {
      this.state = 'over';
      this.player.alive = false;
      this.sfx.over();
      if (this.score > this.best) {
        this.best = this.score;
        try {
          localStorage.setItem('voidbloom.best', String(this.best));
        } catch {
          /* storage unavailable: best score is session-only */
        }
      }
    } else {
      this.player.invuln = CFG.invulnTime;
    }
  }

  update(dt, input) {
    if (this.state !== 'playing') return;
    const p = this.player;

    // Movement: accelerate toward the held keys, drag when none are held.
    let ax = 0;
    let ay = 0;
    if (input.down('KeyA', 'ArrowLeft')) ax -= 1;
    if (input.down('KeyD', 'ArrowRight')) ax += 1;
    if (input.down('KeyW', 'ArrowUp')) ay -= 1;
    if (input.down('KeyS', 'ArrowDown')) ay += 1;
    if (ax !== 0 || ay !== 0) {
      const len = Math.hypot(ax, ay);
      p.vx += (ax / len) * CFG.playerAccel * dt;
      p.vy += (ay / len) * CFG.playerAccel * dt;
    }
    const drag = Math.exp(-CFG.playerDrag * dt);
    p.vx *= drag;
    p.vy *= drag;
    const sp = Math.hypot(p.vx, p.vy);
    if (sp > CFG.playerMaxSpeed) {
      p.vx = (p.vx / sp) * CFG.playerMaxSpeed;
      p.vy = (p.vy / sp) * CFG.playerMaxSpeed;
    }
    p.x = Math.max(p.radius, Math.min(CFG.W - p.radius, p.x + p.vx * dt));
    p.y = Math.max(p.radius, Math.min(CFG.H - p.radius, p.y + p.vy * dt));
    p.angle = Math.atan2(input.mouse.y - p.y, input.mouse.x - p.x);
    if (p.invuln > 0) p.invuln -= dt;

    // Firing: hold mouse or Space, toward the aim.
    p.fireCd -= dt;
    if ((input.mouse.down || input.down('Space')) && p.fireCd <= 0) {
      p.fireCd = CFG.fireInterval;
      const nx = Math.cos(p.angle);
      const ny = Math.sin(p.angle);
      this.bullets.push(makeBullet(p.x + nx * (p.radius + 6), p.y + ny * (p.radius + 6), p.angle));
      this.sfx.shoot();
    }
    if (input.hit('KeyE', 'NovaKey')) this.fireNova();

    // Waves: spawn the queue, then wait for the arena to clear.
    if (this.waveState === 'spawning') {
      this.spawnT -= dt;
      if (this.spawnT <= 0 && this.spawnQueue.length > 0) {
        this.spawnOne();
        this.spawnT = 0.55;
      }
      if (this.spawnQueue.length === 0) this.waveState = 'fighting';
    } else if (this.waveState === 'fighting' && this.enemies.length === 0) {
      this.waveState = 'break';
      this.waveT = CFG.waveBreak;
    } else if (this.waveState === 'break') {
      this.waveT -= dt;
      if (this.waveT <= 0) this.nextWave();
    }

    this.updateEnemies(dt);
    this.updateBullets(dt);
    this.updateOrbs(dt);
    this.updateEmbers(dt);
    this.updateParticles(dt);

    if (this.comboT > 0) {
      this.comboT -= dt;
      if (this.comboT <= 0) this.combo = 0;
    }
    if (this.shake > 0) this.shake = Math.max(0, this.shake - dt * 40);
    if (this.flash > 0) this.flash = Math.max(0, this.flash - dt * 1.6);
    if (this.novaRing) {
      this.novaRing.r += dt * 900;
      if (this.novaRing.r > CFG.novaRadius) this.novaRing = null;
    }
    for (const f of this.floats) {
      f.y -= dt * 34;
      f.life -= dt;
    }
    this.floats = this.floats.filter((f) => f.life > 0);
  }

  updateEnemies(dt) {
    const p = this.player;
    for (const e of this.enemies) {
      e.t += dt;
      e.rot += e.spin * dt;
      const dx = p.x - e.x;
      const dy = p.y - e.y;
      const d = Math.hypot(dx, dy) || 1;
      const k = CFG.kinds[e.kind];
      const speed = k.speed * (1 + (this.wave - 1) * 0.04);
      if (e.kind === 'dart') {
        // Darts lunge: drift, then burst toward the player.
        const lunge = Math.sin(e.t * 1.4) > 0.55 ? 2.1 : 0.55;
        e.vx = (dx / d) * speed * lunge;
        e.vy = (dy / d) * speed * lunge;
      } else if (e.kind === 'hex') {
        // Hexes weave side to side as they close in.
        const px = -dy / d;
        const py = dx / d;
        const weave = Math.sin(e.t * 2.2) * 60;
        e.vx = (dx / d) * speed + px * weave;
        e.vy = (dy / d) * speed + py * weave;
      } else if (e.kind === 'spitter') {
        // Spitters keep their distance and fire slow orbs.
        const want = 260;
        const toward = d > want ? 1 : -0.7;
        e.vx = (dx / d) * speed * toward;
        e.vy = (dy / d) * speed * toward;
        e.shootCd -= dt;
        if (e.shootCd <= 0 && d < 520) {
          e.shootCd = 2.4;
          this.orbs.push(makeOrb(e.x, e.y, Math.atan2(dy, dx), 150));
        }
      } else {
        e.vx = (dx / d) * speed;
        e.vy = (dy / d) * speed;
      }
      e.x += e.vx * dt;
      e.y += e.vy * dt;
      // Touching the player costs a life.
      if (p.invuln <= 0 && Math.hypot(p.x - e.x, p.y - e.y) < p.radius + e.radius - 2) {
        this.hurtPlayer();
        // Knock the enemy back so one touch is one hit.
        e.x -= (dx / d) * 26;
        e.y -= (dy / d) * 26;
      }
    }
  }

  updateBullets(dt) {
    const p = this.player;
    for (const b of this.bullets) {
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      b.life -= dt;
    }
    this.bullets = this.bullets.filter((b) => b.life > 0 && b.x > -20 && b.x < CFG.W + 20 && b.y > -20 && b.y < CFG.H + 20);
    for (const b of this.bullets) {
      for (const e of this.enemies) {
        if (Math.hypot(b.x - e.x, b.y - e.y) < b.radius + e.radius) {
          b.life = 0;
          e.hp--;
          this.particles.push(...makeParticle(b.x, b.y, '#ffe66d', this.rng, 4, 160));
          if (e.hp <= 0) this.killEnemy(e);
          break;
        }
      }
    }
    this.bullets = this.bullets.filter((b) => b.life > 0);
    this.enemies = this.enemies.filter((e) => e.hp > 0);
  }

  updateOrbs(dt) {
    const p = this.player;
    for (const o of this.orbs) {
      o.x += o.vx * dt;
      o.y += o.vy * dt;
      o.life -= dt;
      if (p.invuln <= 0 && Math.hypot(p.x - o.x, p.y - o.y) < p.radius + o.radius - 2) {
        o.life = 0;
        this.hurtPlayer();
      }
    }
    this.orbs = this.orbs.filter((o) => o.life > 0 && o.x > -20 && o.x < CFG.W + 20 && o.y > -20 && o.y < CFG.H + 20);
  }

  updateEmbers(dt) {
    const p = this.player;
    for (const e of this.embers) {
      e.t += dt;
      const dx = p.x - e.x;
      const dy = p.y - e.y;
      const d = Math.hypot(dx, dy) || 1;
      if (d < 130) {
        // Magnet: embers drift toward the player when close.
        e.vx += (dx / d) * 900 * dt;
        e.vy += (dy / d) * 900 * dt;
      } else {
        e.vx *= Math.exp(-1.5 * dt);
        e.vy *= Math.exp(-1.5 * dt);
      }
      e.x += e.vx * dt;
      e.y += e.vy * dt;
      e.life -= dt;
      if (d < p.radius + 10) {
        e.life = 0;
        this.nova = Math.min(CFG.novaNeed, this.nova + 12);
        this.score += 10;
        this.sfx.pickup();
      }
    }
    this.embers = this.embers.filter((e) => e.life > 0);
  }

  updateParticles(dt) {
    for (const pt of this.particles) {
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
      pt.vx *= Math.exp(-2 * dt);
      pt.vy *= Math.exp(-2 * dt);
      pt.life -= dt;
    }
    this.particles = this.particles.filter((pt) => pt.life > 0);
  }

  // Build a fixed, lively scene for a screenshot: same seed, same picture.
  static shotScene(shot) {
    const w = new World({ wave() {}, shoot() {}, boom() {}, pickup() {}, nova() {}, hurt() {}, over() {} });
    w.rng = mulberry32(1337);
    if (shot === 'start') {
      w.state = 'title';
      return w;
    }
    w.state = 'playing';
    w.wave = shot === 'end' ? 5 : 3;
    w.score = shot === 'end' ? 2480 : 1250;
    w.best = 2480;
    w.lives = shot === 'end' ? 0 : 2;
    w.combo = 4;
    w.comboT = 2;
    w.nova = shot === 'nova' ? CFG.novaNeed : 64;
    if (shot === 'end') {
      w.state = 'over';
      w.player.alive = false;
      w.kills = 47;
      return w;
    }
    const kinds = ['shard', 'hex', 'dart', 'spitter', 'shard', 'hex'];
    for (let i = 0; i < 9; i++) {
      const kind = kinds[i % kinds.length];
      const e = makeEnemy(kind, 120 + w.rng() * 720, 90 + w.rng() * 380, w.rng);
      w.enemies.push(e);
    }
    for (let i = 0; i < 6; i++) {
      w.bullets.push(makeBullet(480 + Math.cos(i * 1.1) * 90, 300 + Math.sin(i * 1.1) * 70, i * 1.1));
    }
    for (let i = 0; i < 5; i++) w.embers.push(makeEmber(300 + w.rng() * 360, 200 + w.rng() * 200, w.rng));
    w.particles.push(...makeParticle(600, 220, '#ff5d8f', w.rng, 14, 260));
    w.particles.push(...makeParticle(320, 380, '#ffb020', w.rng, 12, 220));
    if (shot === 'nova') {
      w.flash = 0.5;
      w.novaRing = { x: 480, y: 300, r: 260 };
      w.nova = 0;
    }
    return w;
  }
}
