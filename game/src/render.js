// EMBER DRIFT — render.js
// Everything the eye sees: the space backdrop, the comet and its fire trail,
// the cratered rocks, the glowing shards, the particles, and the HUD — score
// across the top, lives in the top-right corner, wave at top-left — plus the
// title, pause and game-over screens. It only reads the world; it never
// changes it.

import { CONFIG } from './config.js';

const FONT = '"Trebuchet MS", "Segoe UI", Verdana, sans-serif';

function drawStar(ctx, x, y, radius, color, angle) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.fillStyle = color;
  ctx.beginPath();
  for (let i = 0; i < 8; i++) {
    const r = i % 2 === 0 ? radius : radius * 0.38;
    const a = (i / 8) * Math.PI * 2;
    if (i === 0) ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
    else ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
  }
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawBackground(ctx, world) {
  const gradient = ctx.createLinearGradient(0, 0, 0, CONFIG.height);
  gradient.addColorStop(0, '#0a0620');
  gradient.addColorStop(0.55, '#120a33');
  gradient.addColorStop(1, '#05030f');
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, CONFIG.width, CONFIG.height);

  for (const blob of world.nebulae) {
    const glow = ctx.createRadialGradient(blob.x, blob.y, 0, blob.x, blob.y, blob.radius);
    glow.addColorStop(0, blob.color);
    glow.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.globalAlpha = blob.alpha;
    ctx.fillStyle = glow;
    ctx.fillRect(blob.x - blob.radius, blob.y - blob.radius, blob.radius * 2, blob.radius * 2);
    ctx.globalAlpha = 1;
  }

  for (const star of world.stars) {
    const drift = world.time * (2 + star.layer * 6);
    const x = ((star.x - drift) % CONFIG.width + CONFIG.width) % CONFIG.width;
    const twinkle = 0.55 + 0.45 * Math.sin(world.time * 2 + star.twinkle);
    ctx.globalAlpha = twinkle * (0.5 + star.layer * 0.22);
    ctx.fillStyle = star.layer === 2 ? '#cfe4ff' : '#ffffff';
    ctx.beginPath();
    ctx.arc(x, star.y, star.size, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function drawAsteroid(ctx, rock) {
  ctx.save();
  ctx.translate(rock.x, rock.y);
  ctx.rotate(rock.angle);
  const r = rock.radius;
  ctx.fillStyle = '#6b5a48';
  ctx.strokeStyle = '#8d7a64';
  ctx.lineWidth = 2;
  ctx.beginPath();
  const points = 9;
  for (let i = 0; i < points; i++) {
    const a = (i / points) * Math.PI * 2;
    const wobble = 1 + 0.16 * Math.sin(i * 2.7 + r);
    const px = Math.cos(a) * r * wobble;
    const py = Math.sin(a) * r * wobble;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  for (const crater of rock.craters) {
    ctx.beginPath();
    ctx.arc(crater.dx, crater.dy, crater.r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawComet(ctx, world) {
  const comet = world.comet;
  const invulnerable = world.time < world.invulnerableUntil;
  // Blink while invulnerable so the player can see the safe window.
  if (invulnerable && Math.floor(world.time * 10) % 2 === 0) return;

  // Fire trail: fading orange circles along the stored path.
  for (let i = comet.trail.length - 1; i >= 0; i--) {
    const point = comet.trail[i];
    const fade = 1 - i / comet.trail.length;
    ctx.globalAlpha = fade * 0.55;
    ctx.fillStyle = i % 3 === 0 ? '#ffb347' : '#ff5e1f';
    ctx.beginPath();
    ctx.arc(point.x, point.y, 4 + fade * 10, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  // Shield ring.
  if (world.shielded) {
    ctx.strokeStyle = 'rgba(127,231,255,0.9)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(comet.x, comet.y, CONFIG.cometRadius + 10, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Head: a bright ember core with a white-hot centre.
  const glow = ctx.createRadialGradient(comet.x, comet.y, 0, comet.x, comet.y, CONFIG.cometRadius + 14);
  glow.addColorStop(0, 'rgba(255,220,120,0.95)');
  glow.addColorStop(0.45, 'rgba(255,140,40,0.75)');
  glow.addColorStop(1, 'rgba(255,60,10,0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(comet.x, comet.y, CONFIG.cometRadius + 14, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#fff3c4';
  ctx.beginPath();
  ctx.arc(comet.x, comet.y, CONFIG.cometRadius * 0.62, 0, Math.PI * 2);
  ctx.fill();
}

function drawShard(ctx, shard, time) {
  const pulse = 1 + 0.12 * Math.sin(time * 5 + shard.born);
  const glow = ctx.createRadialGradient(shard.x, shard.y, 0, shard.x, shard.y, shard.radius * 2.4);
  glow.addColorStop(0, 'rgba(255,215,106,0.85)');
  glow.addColorStop(1, 'rgba(255,215,106,0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(shard.x, shard.y, shard.radius * 2.4, 0, Math.PI * 2);
  ctx.fill();
  drawStar(ctx, shard.x, shard.y, shard.radius * pulse, '#ffd76a', shard.angle);
}

function drawShieldPickup(ctx, shield, time) {
  const bob = Math.sin(time * 3 + shield.born) * 4;
  ctx.strokeStyle = '#7fe7ff';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(shield.x, shield.y + bob, shield.radius, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = '#7fe7ff';
  ctx.font = `bold ${shield.radius}px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('S', shield.x, shield.y + bob + 1);
}

function drawParticles(ctx, world) {
  for (const p of world.particles) {
    ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function drawPopups(ctx, world) {
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = `bold 22px ${FONT}`;
  for (const popup of world.popups) {
    const age = world.time - popup.born;
    const rise = age * 46;
    ctx.globalAlpha = Math.max(0, 1 - age / CONFIG.popupRiseSeconds);
    ctx.fillStyle = popup.color;
    ctx.fillText(popup.text, popup.x, popup.y - rise);
  }
  ctx.globalAlpha = 1;
}

// --- HUD: score across the top, wave top-left, lives top-right -------------

function drawHud(ctx, world, showBanner = true) {
  ctx.fillStyle = 'rgba(5,3,15,0.55)';
  ctx.fillRect(0, 0, CONFIG.width, 56);

  ctx.textBaseline = 'middle';

  // Wave, top-left.
  ctx.textAlign = 'left';
  ctx.fillStyle = '#7fe7ff';
  ctx.font = `bold 24px ${FONT}`;
  ctx.fillText(`WAVE ${world.wave}`, 20, 30);

  // Score, centred across the top, big and unmissable.
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd76a';
  ctx.font = `bold 34px ${FONT}`;
  ctx.fillText(`SCORE  ${world.score.toLocaleString('en-US')}`, CONFIG.width / 2, 30);

  // Combo, tucked under the score while it lives.
  if (world.combo > 1) {
    ctx.fillStyle = '#ff9a3d';
    ctx.font = `bold 18px ${FONT}`;
    ctx.fillText(`COMBO x${world.combo}`, CONFIG.width / 2, 52);
  }

  // Lives, top-right corner, as little comets.
  ctx.textAlign = 'right';
  ctx.fillStyle = '#ffffff';
  ctx.font = `bold 20px ${FONT}`;
  ctx.fillText('LIVES', CONFIG.width - 150, 30);
  for (let i = 0; i < CONFIG.startLives; i++) {
    const x = CONFIG.width - 128 + i * 34;
    const y = 30;
    if (i < world.lives) {
      ctx.fillStyle = '#ff9a3d';
      ctx.beginPath();
      ctx.arc(x, y, 9, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#fff3c4';
      ctx.beginPath();
      ctx.arc(x, y, 5, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.strokeStyle = 'rgba(255,255,255,0.35)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(x, y, 9, 0, Math.PI * 2);
      ctx.stroke();
    }
  }

  // Shield indicator under the lives.
  if (world.shielded) {
    ctx.textAlign = 'right';
    ctx.fillStyle = '#7fe7ff';
    ctx.font = `bold 16px ${FONT}`;
    ctx.fillText('SHIELD READY', CONFIG.width - 20, 52);
  }

  // Wave banner across the middle when a wave begins.
  if (showBanner && world.time < world.waveBannerUntil && world.wave > 1) {
    const fade = Math.min(1, (world.waveBannerUntil - world.time) / 0.6);
    ctx.globalAlpha = fade;
    ctx.textAlign = 'center';
    ctx.fillStyle = '#7fe7ff';
    ctx.font = `bold 64px ${FONT}`;
    ctx.fillText(`WAVE ${world.wave}`, CONFIG.width / 2, CONFIG.height / 2 - 60);
    ctx.fillStyle = '#ffffff';
    ctx.font = `bold 24px ${FONT}`;
    ctx.fillText('faster rocks — richer shards', CONFIG.width / 2, CONFIG.height / 2 - 8);
    ctx.globalAlpha = 1;
  }
}

function drawPanel(ctx, title, lines, accent) {
  const panelWidth = 620;
  const panelHeight = 120 + lines.length * 44;
  const x = (CONFIG.width - panelWidth) / 2;
  const y = (CONFIG.height - panelHeight) / 2 - 20;
  ctx.fillStyle = 'rgba(5,3,15,0.82)';
  ctx.strokeStyle = accent;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.roundRect(x, y, panelWidth, panelHeight, 18);
  ctx.fill();
  ctx.stroke();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = accent;
  ctx.font = `bold 52px ${FONT}`;
  ctx.fillText(title, CONFIG.width / 2, y + 62);
  ctx.fillStyle = '#ffffff';
  ctx.font = `bold 26px ${FONT}`;
  lines.forEach((line, i) => {
    ctx.fillText(line, CONFIG.width / 2, y + 122 + i * 44);
  });
}

export function renderStartScreen(ctx, world) {
  drawBackground(ctx, world);
  drawHud(ctx, world);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#ff9a3d';
  ctx.font = `bold 96px ${FONT}`;
  ctx.fillText('EMBER DRIFT', CONFIG.width / 2, 220);
  ctx.fillStyle = '#ffd76a';
  ctx.font = `bold 30px ${FONT}`;
  ctx.fillText('pilot a comet through the asteroid rings', CONFIG.width / 2, 292);
  ctx.fillStyle = '#ffffff';
  ctx.font = `24px ${FONT}`;
  ctx.fillText('ARROWS / WASD or MOUSE — steer the comet', CONFIG.width / 2, 400);
  ctx.fillText('catch GOLD SHARDS for points — they hide beside the rocks', CONFIG.width / 2, 440);
  ctx.fillText('graze a rock without touching it: NEAR MISS +50', CONFIG.width / 2, 480);
  ctx.fillText('chain shards fast for a COMBO up to x5 — 3 lives, shield drops help', CONFIG.width / 2, 520);
  ctx.fillStyle = '#7fe7ff';
  ctx.font = `bold 32px ${FONT}`;
  ctx.fillText('press SPACE or CLICK to launch', CONFIG.width / 2, 620);
  ctx.fillStyle = 'rgba(255,255,255,0.65)';
  ctx.font = `20px ${FONT}`;
  ctx.fillText('P pause   ·   M mute   ·   R restart', CONFIG.width / 2, 668);
}

export function renderGameOver(ctx, world) {
  drawBackground(ctx, world);
  for (const rock of world.asteroids) drawAsteroid(ctx, rock);
  drawParticles(ctx, world);
  drawHud(ctx, world, false);
  drawPanel(ctx, 'GAME OVER', [
    `FINAL SCORE  ${world.score.toLocaleString('en-US')}`,
    `BEST WAVE  ${world.bestWave}`,
    world.deathCause === 'asteroid' ? 'the rocks got you — fly wider next time' : 'the drift ends here',
    'press R or CLICK to fly again',
  ], '#ff5e5e');
}

export function renderPaused(ctx, world) {
  renderWorld(ctx, world);
  ctx.fillStyle = 'rgba(5,3,15,0.6)';
  ctx.fillRect(0, 0, CONFIG.width, CONFIG.height);
  drawPanel(ctx, 'PAUSED', ['press P to keep flying'], '#7fe7ff');
}

export function renderWorld(ctx, world) {
  ctx.save();
  if (world.time < world.shakeUntil) {
    const strength = world.shakeStrength * ((world.shakeUntil - world.time) / CONFIG.shakeSeconds);
    ctx.translate((Math.random() - 0.5) * strength, (Math.random() - 0.5) * strength);
  }
  drawBackground(ctx, world);
  for (const shield of world.shields) drawShieldPickup(ctx, shield, world.time);
  for (const shard of world.shards) drawShard(ctx, shard, world.time);
  for (const rock of world.asteroids) drawAsteroid(ctx, rock);
  drawComet(ctx, world);
  drawParticles(ctx, world);
  drawPopups(ctx, world);
  ctx.restore();
  drawHud(ctx, world);
}
