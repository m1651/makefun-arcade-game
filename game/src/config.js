// EMBER DRIFT — config.js
// Every tunable number for the game lives here, in one place, so balancing
// the arcade feel never means hunting through the other modules.

export const CONFIG = {
  // Logical playfield. The canvas scales to the window; all game math uses these.
  width: 1280,
  height: 800,

  // The comet (player).
  cometRadius: 16,
  cometAccel: 2600, // px/s^2 while a key is held
  cometMaxSpeed: 560, // px/s
  cometDrag: 3.2, // per-second velocity damping
  cometMouseEase: 10, // how fast the comet chases the pointer
  trailLength: 26, // glow points in the comet's tail

  // Lives and damage.
  startLives: 3,
  invulnerableSeconds: 2.0, // blinking safe time after a hit
  shakeSeconds: 0.35,

  // Asteroids.
  asteroidMinRadius: 14,
  asteroidMaxRadius: 46,
  asteroidBaseSpeed: 110, // px/s at wave 1
  asteroidSpeedPerWave: 16,
  asteroidBaseInterval: 1.35, // seconds between spawns at wave 1
  asteroidIntervalPerWave: 0.07, // spawn interval shrink per wave
  asteroidMinInterval: 0.42,
  asteroidSpin: 1.6, // max radians/s

  // Star shards (the risk/reward pickups).
  shardRadius: 11,
  shardBaseInterval: 1.5,
  shardNearAsteroidChance: 0.62, // shards spawn close to a rock on purpose
  shardNearDistance: 110, // px from the rock they tempt you toward
  shardScore: 25,

  // Scoring.
  survivalScorePerSecond: 2,
  nearMissScore: 50,
  nearMissDistance: 30, // extra px past the rock's edge that still counts
  comboWindowSeconds: 2.0, // collect again inside this to raise the combo
  comboMax: 5,

  // Waves.
  waveSeconds: 15, // a wave lasts this long before the next one
  waveBannerSeconds: 2.2,

  // Shield pickup (rare, absorbs one hit).
  shieldEverySeconds: 45,
  shieldRadius: 15,

  // Cosmetics.
  starLayers: 3,
  starsPerLayer: 46,
  nebulaBlobs: 7,
  explosionParticles: 34,
  popupRiseSeconds: 1.1,
};
