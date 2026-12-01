// EMBER DRIFT — world.js
// The whole simulation: the comet, the asteroid rings, the star shards, the
// shield, the waves, the scoring and every collision. It knows nothing about
// the canvas or the keyboard; render.js draws it, main.js drives it.

import { CONFIG } from './config.js';
import { createRng, randomRange } from './rng.js';

export function createWorld(seed) {
  const rng = createRng(seed || 1);
  const world = {
    rng,
    time: 0, // seconds since launch
    score: 0,
    lives: CONFIG.startLives,
    wave: 1,
    bestWave: 1,
    bestScore: 0,
    combo: 0,
    comboTimer: 0,
    shielded: false,
    invulnerableUntil: 0,
    shakeUntil: 0,
    shakeStrength: 0,
    waveBannerUntil: 0,
    asteroidTimer: 0.8,
    shardTimer: 0.5,
    shieldTimer: CONFIG.shieldEverySeconds,
    survivalAccumulator: 0,
    asteroids: [],
    shards: [],
    shields: [],
    particles: [],
    popups: [],
    stars: [],
    nebulae: [],
    comet: {
      x: CONFIG.width * 0.3,
      y: CONFIG.height * 0.5,
      vx: 0,
      vy: 0,
      trail: [],
    },
    deathCause: '',
    deadAt: 0,
  };

  // Parallax starfield and nebula blobs, fixed for the run's seed.
  for (let layer = 0; layer < CONFIG.starLayers; layer++) {
    for (let i = 0; i < CONFIG.starsPerLayer; i++) {
      world.stars.push({
        x: rng() * CONFIG.width,
        y: rng() * CONFIG.height,
        layer,
        size: 0.6 + rng() * (1.6 - layer * 0.35),
        twinkle: rng() * Math.PI * 2,
      });
    }
  }
  const nebulaPalette = ['#3b1d6e', '#0e3a5c', '#5c1d3a', '#123f2e', '#4a2a08'];
  for (let i = 0; i < CONFIG.nebulaBlobs; i++) {
    world.nebulae.push({
      x: rng() * CONFIG.width,
      y: rng() * CONFIG.height,
      radius: 180 + rng() * 260,
      color: nebulaPalette[i % nebulaPalette.length],
      alpha: 0.10 + rng() * 0.08,
    });
  }

  return world;
}

// --- spawning ---------------------------------------------------------------

export function spawnAsteroid(world, nearY) {
  const rng = world.rng;
  const radius = randomRange(rng, CONFIG.asteroidMinRadius, CONFIG.asteroidMaxRadius);
  const speed =
    (CONFIG.asteroidBaseSpeed + CONFIG.asteroidSpeedPerWave * (world.wave - 1)) *
    randomRange(rng, 0.85, 1.25);
  const asteroid = {
    x: CONFIG.width + radius + rng() * 120,
    y: nearY !== undefined ? nearY : randomRange(rng, 70, CONFIG.height - 70),
    vx: -speed,
    vy: randomRange(rng, -28, 28),
    radius,
    angle: rng() * Math.PI * 2,
    spin: randomRange(rng, -CONFIG.asteroidSpin, CONFIG.asteroidSpin),
    // Crater pattern, fixed per rock so it keeps its face while it spins.
    craters: [],
    scoredNearMiss: false,
  };
  const craterCount = 2 + Math.floor(rng() * 3);
  for (let i = 0; i < craterCount; i++) {
    asteroid.craters.push({
      dx: randomRange(rng, -0.45, 0.45) * radius,
      dy: randomRange(rng, -0.45, 0.45) * radius,
      r: randomRange(rng, 0.12, 0.28) * radius,
    });
  }
  world.asteroids.push(asteroid);
  return asteroid;
}

export function spawnShard(world, nearAsteroid) {
  const rng = world.rng;
  let x;
  let y;
  if (nearAsteroid) {
    // The risk/reward hook: the shard sits just off the rock's edge.
    const angle = randomRange(rng, 0, Math.PI * 2);
    const distance = nearAsteroid.radius + CONFIG.shardNearDistance * rng();
    x = nearAsteroid.x + Math.cos(angle) * distance;
    y = nearAsteroid.y + Math.sin(angle) * distance;
  } else {
    x = CONFIG.width + 40 + rng() * 160;
    y = randomRange(rng, 70, CONFIG.height - 70);
  }
  world.shards.push({
    x: Math.min(x, CONFIG.width + 60),
    y: Math.max(60, Math.min(CONFIG.height - 60, y)),
    vx: -randomRange(rng, 70, 110),
    radius: CONFIG.shardRadius,
    spin: randomRange(rng, -2, 2),
    angle: rng() * Math.PI * 2,
    born: world.time,
  });
}

export function spawnShield(world) {
  world.shields.push({
    x: CONFIG.width + 40,
    y: randomRange(world.rng, 90, CONFIG.height - 90),
    vx: -95,
    radius: CONFIG.shieldRadius,
    born: world.time,
  });
}

export function spawnExplosion(world, x, y, color, count) {
  for (let i = 0; i < count; i++) {
    const angle = world.rng() * Math.PI * 2;
    const speed = randomRange(world.rng, 60, 340);
    world.particles.push({
      x,
      y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      life: randomRange(world.rng, 0.4, 0.9),
      maxLife: 0.9,
      size: randomRange(world.rng, 2, 6),
      color,
    });
  }
}

export function addPopup(world, x, y, text, color) {
  world.popups.push({ x, y, text, color, born: world.time });
}

// --- scoring ----------------------------------------------------------------

export function awardShard(world, shard) {
  world.combo = world.comboTimer > 0 ? Math.min(world.combo + 1, CONFIG.comboMax) : 1;
  world.comboTimer = CONFIG.comboWindowSeconds;
  const points = CONFIG.shardScore * world.combo;
  world.score += points;
  addPopup(
    world,
    shard.x,
    shard.y - 18,
    world.combo > 1 ? `+${points}  x${world.combo}` : `+${points}`,
    '#ffd76a',
  );
  return points;
}

export function awardNearMiss(world, asteroid) {
  if (asteroid.scoredNearMiss) return 0;
  asteroid.scoredNearMiss = true;
  world.score += CONFIG.nearMissScore;
  addPopup(world, asteroid.x, asteroid.y - asteroid.radius - 10, `NEAR MISS +${CONFIG.nearMissScore}`, '#7fe7ff');
  return CONFIG.nearMissScore;
}

// --- damage -----------------------------------------------------------------

export function hitComet(world, cause) {
  if (world.time < world.invulnerableUntil) return false;
  if (world.shielded) {
    world.shielded = false;
    world.invulnerableUntil = world.time + 1.2;
    spawnExplosion(world, world.comet.x, world.comet.y, '#7fe7ff', 18);
    addPopup(world, world.comet.x, world.comet.y - 30, 'SHIELD DOWN', '#7fe7ff');
    return 'shield';
  }
  world.lives -= 1;
  world.combo = 0;
  world.comboTimer = 0;
  world.invulnerableUntil = world.time + CONFIG.invulnerableSeconds;
  world.shakeUntil = world.time + CONFIG.shakeSeconds;
  world.shakeStrength = 14;
  world.deathCause = cause;
  spawnExplosion(world, world.comet.x, world.comet.y, '#ff9a3d', CONFIG.explosionParticles);
  if (world.lives <= 0) {
    world.deadAt = world.time;
    return 'dead';
  }
  return 'hit';
}

// --- per-frame update --------------------------------------------------------

export function updateWorld(world, dt, steer, audio) {
  world.time += dt;
  const comet = world.comet;

  // Wave from elapsed time: a new wave every waveSeconds, announced loudly.
  const wave = 1 + Math.floor(world.time / CONFIG.waveSeconds);
  if (wave !== world.wave) {
    world.wave = wave;
    world.bestWave = Math.max(world.bestWave, wave);
    world.waveBannerUntil = world.time + CONFIG.waveBannerSeconds;
    if (audio) audio.playWave();
  }

  // Survival trickle: staying alive pays a little, flying pays a lot.
  world.survivalAccumulator += dt;
  if (world.survivalAccumulator >= 0.5) {
    world.survivalAccumulator -= 0.5;
    world.score += Math.round(CONFIG.survivalScorePerSecond / 2);
  }

  // Combo decay.
  if (world.comboTimer > 0) {
    world.comboTimer -= dt;
    if (world.comboTimer <= 0) world.combo = 0;
  }

  // --- comet steering: keys accelerate, pointer chases, both in one frame.
  comet.vx += steer.x * CONFIG.cometAccel * dt;
  comet.vy += steer.y * CONFIG.cometAccel * dt;
  if (steer.pointerX !== null && steer.pointerY !== null) {
    const dx = steer.pointerX - comet.x;
    const dy = steer.pointerY - comet.y;
    const distance = Math.hypot(dx, dy);
    if (distance > 4) {
      const pull = Math.min(1, CONFIG.cometMouseEase * dt);
      comet.vx += (dx / distance) * CONFIG.cometMaxSpeed * pull * 2.2;
      comet.vy += (dy / distance) * CONFIG.cometMaxSpeed * pull * 2.2;
    }
  }
  const drag = Math.max(0, 1 - CONFIG.cometDrag * dt);
  comet.vx *= drag;
  comet.vy *= drag;
  const speed = Math.hypot(comet.vx, comet.vy);
  if (speed > CONFIG.cometMaxSpeed) {
    comet.vx = (comet.vx / speed) * CONFIG.cometMaxSpeed;
    comet.vy = (comet.vy / speed) * CONFIG.cometMaxSpeed;
  }
  comet.x = Math.max(CONFIG.cometRadius, Math.min(CONFIG.width - CONFIG.cometRadius, comet.x + comet.vx * dt));
  comet.y = Math.max(CONFIG.cometRadius + 44, Math.min(CONFIG.height - CONFIG.cometRadius, comet.y + comet.vy * dt));

  // Trail: keep the last positions, newest first.
  comet.trail.unshift({ x: comet.x, y: comet.y });
  if (comet.trail.length > CONFIG.trailLength) comet.trail.length = CONFIG.trailLength;

  // --- spawning.
  world.asteroidTimer -= dt;
  if (world.asteroidTimer <= 0) {
    const interval = Math.max(
      CONFIG.asteroidMinInterval,
      CONFIG.asteroidBaseInterval - CONFIG.asteroidIntervalPerWave * (world.wave - 1),
    );
    world.asteroidTimer = interval * randomRange(world.rng, 0.7, 1.3);
    spawnAsteroid(world);
    // Later waves sometimes throw a pair at once.
    if (world.wave >= 3 && world.rng() < 0.35) spawnAsteroid(world);
    if (world.wave >= 5 && world.rng() < 0.3) spawnAsteroid(world);
  }
  world.shardTimer -= dt;
  if (world.shardTimer <= 0) {
    world.shardTimer = CONFIG.shardBaseInterval * randomRange(world.rng, 0.7, 1.4);
    const nearby = world.asteroids.length > 0 && world.rng() < CONFIG.shardNearAsteroidChance
      ? world.asteroids[Math.floor(world.rng() * world.asteroids.length)]
      : null;
    spawnShard(world, nearby || undefined);
  }
  world.shieldTimer -= dt;
  if (world.shieldTimer <= 0) {
    world.shieldTimer = CONFIG.shieldEverySeconds;
    spawnShield(world);
  }

  // --- asteroids: drift, spin, cull, near-miss, collision.
  const invulnerable = world.time < world.invulnerableUntil;
  for (let i = world.asteroids.length - 1; i >= 0; i--) {
    const rock = world.asteroids[i];
    rock.x += rock.vx * dt;
    rock.y += rock.vy * dt;
    rock.angle += rock.spin * dt;
    if (rock.y < 60 || rock.y > CONFIG.height - 20) rock.vy = -rock.vy;
    if (rock.x < -rock.radius - 40) {
      world.asteroids.splice(i, 1);
      continue;
    }
    const dx = rock.x - comet.x;
    const dy = rock.y - comet.y;
    const distance = Math.hypot(dx, dy);
    // Near miss: it slipped past your nose and you lived.
    if (!rock.scoredNearMiss && rock.x < comet.x - rock.radius && distance < rock.radius + CONFIG.cometRadius + CONFIG.nearMissDistance) {
      if (awardNearMiss(world, rock) && audio) audio.playNearMiss();
    }
    if (!invulnerable && distance < rock.radius + CONFIG.cometRadius - 4) {
      const result = hitComet(world, 'asteroid');
      if (audio) {
        if (result === 'shield') audio.playShield();
        else audio.playHit();
      }
      spawnExplosion(world, rock.x, rock.y, '#b9a58c', 12);
      world.asteroids.splice(i, 1);
      if (result === 'dead') return 'dead';
    }
  }

  // --- shards: drift, collect.
  for (let i = world.shards.length - 1; i >= 0; i--) {
    const shard = world.shards[i];
    shard.x += shard.vx * dt;
    shard.angle += shard.spin * dt;
    if (shard.x < -40) {
      world.shards.splice(i, 1);
      continue;
    }
    const dx = shard.x - comet.x;
    const dy = shard.y - comet.y;
    if (Math.hypot(dx, dy) < shard.radius + CONFIG.cometRadius + 6) {
      awardShard(world, shard);
      if (audio) audio.playShard(world.combo);
      spawnExplosion(world, shard.x, shard.y, '#ffd76a', 8);
      world.shards.splice(i, 1);
    }
  }

  // --- shields: drift, collect.
  for (let i = world.shields.length - 1; i >= 0; i--) {
    const shield = world.shields[i];
    shield.x += shield.vx * dt;
    if (shield.x < -40) {
      world.shields.splice(i, 1);
      continue;
    }
    if (Math.hypot(shield.x - comet.x, shield.y - comet.y) < shield.radius + CONFIG.cometRadius + 6) {
      world.shielded = true;
      addPopup(world, shield.x, shield.y - 20, 'SHIELD UP', '#7fe7ff');
      if (audio) audio.playShield();
      world.shields.splice(i, 1);
    }
  }

  // --- particles and popups age out.
  for (let i = world.particles.length - 1; i >= 0; i--) {
    const p = world.particles[i];
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vx *= 1 - 1.6 * dt;
    p.vy *= 1 - 1.6 * dt;
    p.life -= dt;
    if (p.life <= 0) world.particles.splice(i, 1);
  }
  for (let i = world.popups.length - 1; i >= 0; i--) {
    if (world.time - world.popups[i].born > CONFIG.popupRiseSeconds) world.popups.splice(i, 1);
  }

  world.bestScore = Math.max(world.bestScore, world.score);
  return world.lives > 0 ? 'alive' : 'dead';
}

// --- autopilot (screenshot staging only) ------------------------------------
// Steers the comet toward the nearest SAFE shard while keeping clear of rocks,
// so a staged play scene is a real played-through game, not a posed picture.
// Rule: a rock crossing your lane always outranks a shard, and a shard
// hugging a rock is never worth chasing.
export function autopilotSteer(world) {
  const comet = world.comet;
  const clampY = (y) => Math.max(70, Math.min(CONFIG.height - 30, y));

  // The most threatening rock: close ahead in x and close in y.
  let threat = null;
  let threatUrgency = Infinity;
  for (const rock of world.asteroids) {
    const dx = rock.x - comet.x;
    if (dx < -rock.radius - 20 || dx > 460) continue;
    const clearance = Math.abs(rock.y - comet.y) - rock.radius;
    const urgency = clearance + dx * 0.35;
    if (urgency < threatUrgency) {
      threatUrgency = urgency;
      threat = rock;
    }
  }
  if (threat && Math.abs(threat.y - comet.y) < threat.radius + 100) {
    // Flee vertically away from the rock, and drift left to buy time.
    const away = threat.y >= comet.y ? -1 : 1;
    return directionTo(comet, comet.x - 80, clampY(comet.y + away * 260));
  }

  // Nearest shard that is not hugging a rock.
  let targetX = CONFIG.width * 0.3;
  let targetY = CONFIG.height * 0.5;
  let bestDistance = Infinity;
  for (const shard of world.shards) {
    let safe = true;
    for (const rock of world.asteroids) {
      if (Math.hypot(shard.x - rock.x, shard.y - rock.y) < rock.radius + 48) {
        safe = false;
        break;
      }
    }
    if (!safe) continue;
    const d = Math.hypot(shard.x - comet.x, shard.y - comet.y);
    if (d < bestDistance) {
      bestDistance = d;
      targetX = shard.x;
      targetY = shard.y;
    }
  }
  // Nothing safe to chase: hold a calm spot on the left and wait.
  if (bestDistance === Infinity) {
    targetX = CONFIG.width * 0.3;
    targetY = CONFIG.height * 0.5;
  }
  return directionTo(comet, targetX, clampY(targetY));
}

function directionTo(comet, targetX, targetY) {
  const dx = targetX - comet.x;
  const dy = targetY - comet.y;
  const distance = Math.hypot(dx, dy) || 1;
  return {
    x: dx / distance,
    y: dy / distance,
    pointerX: null,
    pointerY: null,
  };
}
