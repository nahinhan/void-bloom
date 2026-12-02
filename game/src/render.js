// Void Bloom: everything the player sees. The HUD (score on top, lives in a
// corner, wave number, nova meter) is drawn on the canvas so it is part of
// every screenshot, exactly as the player sees it.
import { CFG } from './config.js';

export class Render {
  constructor(canvas) {
    this.c = canvas;
    this.ctx = canvas.getContext('2d');
    this.stars = [];
    let s = 1234567;
    const rnd = () => {
      s = (s * 1664525 + 1013904223) >>> 0;
      return s / 4294967296;
    };
    for (let i = 0; i < 90; i++) {
      this.stars.push({ x: rnd() * CFG.W, y: rnd() * CFG.H, r: 0.5 + rnd() * 1.4, tw: rnd() * Math.PI * 2 });
    }
  }

  draw(world, time) {
    const { ctx } = this;
    const { W, H } = CFG;
    ctx.save();
    if (world.shake > 0) {
      ctx.translate((Math.random() - 0.5) * world.shake, (Math.random() - 0.5) * world.shake);
    }
    ctx.fillStyle = CFG.bg;
    ctx.fillRect(-20, -20, W + 40, H + 40);
    this.drawStars(time);
    this.drawGrid();
    if (world.state === 'title') {
      this.drawTitle(world);
    } else {
      this.drawEmbers(world);
      this.drawOrbs(world);
      this.drawEnemies(world);
      this.drawBullets(world);
      this.drawPlayer(world, time);
      this.drawParticles(world);
      this.drawFloats(world);
      if (world.novaRing) this.drawNovaRing(world);
      this.drawHud(world);
      if (world.waveState === 'break' && world.state === 'playing') this.drawWaveBanner(world);
      if (world.state === 'over') this.drawGameOver(world);
    }
    if (world.flash > 0) {
      ctx.fillStyle = `rgba(184, 246, 255, ${world.flash * 0.55})`;
      ctx.fillRect(-20, -20, W + 40, H + 40);
    }
    ctx.restore();
  }

  drawStars(time) {
    const { ctx } = this;
    for (const s of this.stars) {
      const a = 0.25 + 0.35 * (0.5 + 0.5 * Math.sin(time * 1.5 + s.tw));
      ctx.globalAlpha = a;
      ctx.fillStyle = '#bcd6ff';
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  drawGrid() {
    const { ctx } = this;
    ctx.strokeStyle = CFG.grid;
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (let x = 60; x < CFG.W; x += 60) {
      ctx.moveTo(x, 0);
      ctx.lineTo(x, CFG.H);
    }
    for (let y = 60; y < CFG.H; y += 60) {
      ctx.moveTo(0, y);
      ctx.lineTo(CFG.W, y);
    }
    ctx.stroke();
  }

  poly(x, y, r, sides, rot) {
    const { ctx } = this;
    ctx.beginPath();
    for (let i = 0; i < sides; i++) {
      const a = rot + (i / sides) * Math.PI * 2;
      const px = x + Math.cos(a) * r;
      const py = y + Math.sin(a) * r;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
  }

  drawPlayer(world, time) {
    const { ctx } = this;
    const p = world.player;
    if (!p.alive) return;
    if (p.invuln > 0 && Math.floor(time * 12) % 2 === 0) return;
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.rotate(p.angle);
    ctx.shadowColor = CFG.player;
    ctx.shadowBlur = 16;
    ctx.fillStyle = CFG.player;
    ctx.beginPath();
    ctx.moveTo(18, 0);
    ctx.lineTo(-11, -11);
    ctx.lineTo(-5, 0);
    ctx.lineTo(-11, 11);
    ctx.closePath();
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.fillStyle = '#0b1020';
    ctx.beginPath();
    ctx.arc(2, 0, 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  drawEnemies(world) {
    const { ctx } = this;
    for (const e of world.enemies) {
      ctx.save();
      ctx.translate(e.x, e.y);
      ctx.shadowColor = e.color;
      ctx.shadowBlur = 12;
      ctx.fillStyle = e.color;
      this.poly(0, 0, e.radius, e.sides, e.rot);
      ctx.fill();
      ctx.shadowBlur = 0;
      ctx.fillStyle = 'rgba(7, 10, 24, 0.85)';
      this.poly(0, 0, e.radius * 0.45, e.sides, e.rot + 0.5);
      ctx.fill();
      ctx.restore();
      if (e.maxHp > 1) {
        ctx.fillStyle = 'rgba(234, 246, 255, 0.25)';
        ctx.fillRect(e.x - 14, e.y - e.radius - 9, 28, 3);
        ctx.fillStyle = e.color;
        ctx.fillRect(e.x - 14, e.y - e.radius - 9, 28 * (e.hp / e.maxHp), 3);
      }
    }
  }

  drawBullets(world) {
    const { ctx } = this;
    ctx.save();
    ctx.shadowColor = CFG.bullet;
    ctx.shadowBlur = 8;
    ctx.fillStyle = CFG.bullet;
    for (const b of world.bullets) {
      ctx.beginPath();
      ctx.arc(b.x, b.y, b.radius, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  drawOrbs(world) {
    const { ctx } = this;
    ctx.save();
    ctx.shadowColor = '#ff7a7a';
    ctx.shadowBlur = 10;
    ctx.fillStyle = '#ff7a7a';
    for (const o of world.orbs) {
      ctx.beginPath();
      ctx.arc(o.x, o.y, o.radius, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  drawEmbers(world, time = 0) {
    const { ctx } = this;
    ctx.save();
    ctx.shadowColor = CFG.ember;
    ctx.shadowBlur = 10;
    for (const e of world.embers) {
      const pulse = 0.75 + 0.25 * Math.sin(e.t * 5);
      ctx.globalAlpha = Math.min(1, e.life) * pulse;
      ctx.fillStyle = CFG.ember;
      ctx.save();
      ctx.translate(e.x, e.y);
      ctx.rotate(e.t * 2);
      ctx.fillRect(-4, -4, 8, 8);
      ctx.restore();
    }
    ctx.restore();
    ctx.globalAlpha = 1;
  }

  drawParticles(world) {
    const { ctx } = this;
    for (const pt of world.particles) {
      ctx.globalAlpha = Math.max(0, pt.life / pt.max);
      ctx.fillStyle = pt.color;
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, pt.radius, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  drawFloats(world) {
    const { ctx } = this;
    ctx.font = 'bold 15px system-ui, sans-serif';
    ctx.textAlign = 'center';
    for (const f of world.floats) {
      ctx.globalAlpha = Math.min(1, f.life * 2);
      ctx.fillStyle = f.color;
      ctx.fillText(f.text, f.x, f.y);
    }
    ctx.globalAlpha = 1;
  }

  drawNovaRing(world) {
    const { ctx } = this;
    const r = world.novaRing;
    ctx.save();
    ctx.strokeStyle = CFG.nova;
    ctx.globalAlpha = Math.max(0, 1 - r.r / CFG.novaRadius);
    ctx.lineWidth = 5;
    ctx.shadowColor = CFG.nova;
    ctx.shadowBlur = 24;
    ctx.beginPath();
    ctx.arc(r.x, r.y, r.r, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  drawHud(world) {
    const { ctx } = this;
    const { W } = CFG;
    ctx.textBaseline = 'alphabetic';
    // Score, top centre, biggest text on the screen.
    ctx.textAlign = 'center';
    ctx.font = 'bold 34px system-ui, sans-serif';
    ctx.fillStyle = CFG.text;
    ctx.shadowColor = 'rgba(125, 249, 255, 0.6)';
    ctx.shadowBlur = 10;
    ctx.fillText(String(world.score).padStart(6, '0'), W / 2, 44);
    ctx.shadowBlur = 0;
    // Combo under the score when the chain is alive.
    if (world.combo > 1) {
      ctx.font = 'bold 16px system-ui, sans-serif';
      ctx.fillStyle = '#ffe66d';
      ctx.fillText(`COMBO x${world.combo}`, W / 2, 68);
    }
    // Lives, top left, as little ships.
    ctx.textAlign = 'left';
    ctx.font = 'bold 13px system-ui, sans-serif';
    ctx.fillStyle = CFG.dim;
    ctx.fillText('LIVES', 20, 30);
    for (let i = 0; i < world.lives; i++) {
      const x = 26 + i * 26;
      const y = 48;
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(-Math.PI / 2);
      ctx.fillStyle = CFG.player;
      ctx.beginPath();
      ctx.moveTo(10, 0);
      ctx.lineTo(-6, -6);
      ctx.lineTo(-3, 0);
      ctx.lineTo(-6, 6);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }
    // Wave, top right.
    ctx.textAlign = 'right';
    ctx.font = 'bold 13px system-ui, sans-serif';
    ctx.fillStyle = CFG.dim;
    ctx.fillText('WAVE', W - 20, 30);
    ctx.font = 'bold 26px system-ui, sans-serif';
    ctx.fillStyle = CFG.text;
    ctx.fillText(String(world.wave), W - 20, 58);
    // Nova meter, bottom centre.
    const bw = 220;
    const bx = W / 2 - bw / 2;
    const by = CFG.H - 26;
    ctx.textAlign = 'center';
    ctx.font = 'bold 12px system-ui, sans-serif';
    ctx.fillStyle = world.nova >= CFG.novaNeed ? CFG.nova : CFG.dim;
    ctx.fillText(world.nova >= CFG.novaNeed ? 'NOVA READY — press E' : 'NOVA', W / 2, by - 6);
    ctx.fillStyle = 'rgba(234, 246, 255, 0.18)';
    ctx.fillRect(bx, by, bw, 8);
    ctx.fillStyle = world.nova >= CFG.novaNeed ? CFG.nova : '#3ae0c8';
    ctx.shadowColor = '#3ae0c8';
    ctx.shadowBlur = 8;
    ctx.fillRect(bx, by, bw * (world.nova / CFG.novaNeed), 8);
    ctx.shadowBlur = 0;
  }

  drawWaveBanner(world) {
    const { ctx } = this;
    ctx.textAlign = 'center';
    ctx.font = 'bold 30px system-ui, sans-serif';
    ctx.fillStyle = CFG.text;
    ctx.shadowColor = 'rgba(125, 249, 255, 0.7)';
    ctx.shadowBlur = 14;
    ctx.fillText(`WAVE ${world.wave + 1}`, CFG.W / 2, CFG.H / 2 - 40);
    ctx.shadowBlur = 0;
    ctx.font = '16px system-ui, sans-serif';
    ctx.fillStyle = CFG.dim;
    ctx.fillText('get ready', CFG.W / 2, CFG.H / 2 - 12);
  }

  drawTitle(world) {
    const { ctx } = this;
    const { W, H } = CFG;
    ctx.textAlign = 'center';
    // Glow ring behind the title.
    ctx.save();
    ctx.strokeStyle = 'rgba(125, 249, 255, 0.35)';
    ctx.lineWidth = 2;
    ctx.shadowColor = CFG.player;
    ctx.shadowBlur = 30;
    ctx.beginPath();
    ctx.arc(W / 2, 218, 92, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
    ctx.save();
    ctx.translate(W / 2, 218);
    ctx.rotate(-Math.PI / 2);
    ctx.fillStyle = CFG.player;
    ctx.shadowColor = CFG.player;
    ctx.shadowBlur = 18;
    ctx.beginPath();
    ctx.moveTo(34, 0);
    ctx.lineTo(-20, -20);
    ctx.lineTo(-10, 0);
    ctx.lineTo(-20, 20);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
    ctx.font = 'bold 64px system-ui, sans-serif';
    ctx.fillStyle = CFG.text;
    ctx.shadowColor = 'rgba(125, 249, 255, 0.7)';
    ctx.shadowBlur = 22;
    ctx.fillText('VOID BLOOM', W / 2, 330);
    ctx.shadowBlur = 0;
    ctx.font = '18px system-ui, sans-serif';
    ctx.fillStyle = CFG.dim;
    ctx.fillText('a neon arena shooter — bloom, or be broken', W / 2, 362);
    ctx.font = 'bold 20px system-ui, sans-serif';
    ctx.fillStyle = '#ffe66d';
    ctx.fillText('CLICK or press ENTER to start', W / 2, 420);
    ctx.font = '15px system-ui, sans-serif';
    ctx.fillStyle = CFG.dim;
    ctx.fillText('WASD / arrows to fly  •  mouse to aim  •  click or Space to shoot', W / 2, 452);
    ctx.fillText('collect embers to charge NOVA — press E to clear the arena', W / 2, 476);
    if (world.best > 0) {
      ctx.font = 'bold 15px system-ui, sans-serif';
      ctx.fillStyle = CFG.text;
      ctx.fillText(`BEST  ${world.best}`, W / 2, 516);
    }
  }

  drawGameOver(world) {
    const { ctx } = this;
    const { W, H } = CFG;
    ctx.fillStyle = 'rgba(7, 10, 24, 0.72)';
    ctx.fillRect(0, 0, W, H);
    ctx.textAlign = 'center';
    ctx.font = 'bold 52px system-ui, sans-serif';
    ctx.fillStyle = '#ff5d8f';
    ctx.shadowColor = '#ff5d8f';
    ctx.shadowBlur = 20;
    ctx.fillText('GAME OVER', W / 2, 210);
    ctx.shadowBlur = 0;
    ctx.font = 'bold 15px system-ui, sans-serif';
    ctx.fillStyle = CFG.dim;
    ctx.fillText('FINAL SCORE', W / 2, 258);
    ctx.font = 'bold 56px system-ui, sans-serif';
    ctx.fillStyle = CFG.text;
    ctx.fillText(String(world.score), W / 2, 322);
    ctx.font = '18px system-ui, sans-serif';
    ctx.fillStyle = CFG.dim;
    ctx.fillText(`reached WAVE ${world.wave}  •  ${world.kills} blooms burst`, W / 2, 360);
    if (world.score >= world.best && world.score > 0) {
      ctx.font = 'bold 18px system-ui, sans-serif';
      ctx.fillStyle = '#ffe66d';
      ctx.fillText('NEW BEST!', W / 2, 396);
    } else {
      ctx.font = '16px system-ui, sans-serif';
      ctx.fillStyle = CFG.dim;
      ctx.fillText(`BEST  ${world.best}`, W / 2, 396);
    }
    ctx.font = 'bold 20px system-ui, sans-serif';
    ctx.fillStyle = '#ffe66d';
    ctx.fillText('press R or click to play again', W / 2, 452);
  }
}
