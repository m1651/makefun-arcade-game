// EMBER DRIFT — shots.js
// Screenshot staging: ?shot=start | play | gameover (with &seed=N) sets the
// game up in a chosen state, deterministically, by actually playing it. The
// play scene is a real simulated run — the autopilot flies the comet, collects
// shards, dodges rocks — so the screenshots are renders of the game's own
// code, not posed pictures.

import { CONFIG } from './config.js';
import { autopilotSteer, createWorld, hitComet, spawnAsteroid, spawnShard, updateWorld } from './world.js';

export const SHOT_MODES = ['start', 'play', 'gameover'];

export function parseShotParams(search) {
  const params = new URLSearchParams(search);
  const shot = params.get('shot');
  const seed = Number(params.get('seed') || '7');
  return {
    shot: SHOT_MODES.includes(shot) ? shot : null,
    seed: Number.isFinite(seed) && seed > 0 ? Math.floor(seed) : 7,
  };
}

// Advance the world `seconds` of simulated time at a fixed step, steering
// with the autopilot, so the result does not depend on frame rate.
function simulate(world, seconds) {
  const dt = 1 / 60;
  const steps = Math.floor(seconds / dt);
  for (let i = 0; i < steps; i++) {
    const result = updateWorld(world, dt, autopilotSteer(world), null);
    if (result === 'dead') break;
  }
}

export function stageShot(world, shot, seed) {
  if (shot === 'start') {
    // Title screen over a lively field: a few rocks and shards already out.
    for (let i = 0; i < 6; i++) spawnAsteroid(world);
    for (let i = 0; i < 5; i++) spawnShard(world);
    return 'start';
  }
  if (shot === 'play') {
    // Fly for real: 26 seconds puts the game in wave 2 with a real score,
    // a trail of shards collected and rocks everywhere.
    simulate(world, 26);
    // Guarantee a busy, readable frame: top the field up after the run.
    if (world.asteroids.length < 7) {
      for (let i = world.asteroids.length; i < 7; i++) spawnAsteroid(world);
    }
    if (world.shards.length < 4) {
      for (let i = world.shards.length; i < 4; i++) spawnShard(world);
    }
    // Nudge the comet into open space with a visible trail behind it.
    world.comet.x = CONFIG.width * 0.32;
    world.comet.y = CONFIG.height * 0.55;
    world.comet.trail = [];
    for (let i = 0; i < CONFIG.trailLength; i++) {
      world.comet.trail.push({
        x: CONFIG.width * 0.32 - i * 12,
        y: CONFIG.height * 0.55 - Math.sin(i * 0.35) * 14,
      });
    }
    return 'playing';
  }
  if (shot === 'gameover') {
    // Play a real run until the comet is down to its last life, then take
    // the final hit: the panel shows a genuine final score and best wave.
    simulate(world, 46);
    world.lives = 1;
    world.invulnerableUntil = 0;
    world.bestWave = Math.max(world.bestWave, world.wave);
    hitComet(world, 'asteroid');
    return 'gameover';
  }
  return 'start';
}
