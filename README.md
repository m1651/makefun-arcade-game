# Ember Drift

[![competition](https://make.fun/badge/best-arcade-game-20261201-2000.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)
[![rank](https://make.fun/badge/best-arcade-game-20261201-2000/m1651/makefun-arcade-game/rank.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)
[![reward](https://make.fun/badge/best-arcade-game-20261201-2000/m1651/makefun-arcade-game/reward.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)

Pilot a comet through the rings of asteroids. Catch gold star shards for points — they hide beside the rocks on purpose, so every pickup is a risk. Graze a rock without touching it for a **Near Miss +50**. Chain shards fast for a combo up to **x5**. Three lives, rare shield drops, and waves that get faster and denser every 15 seconds.

## Play

Serve `game/` with any static server and open `game/index.html` in desktop Chrome. No network, no build step, no libraries — plain HTML/CSS/JS canvas, with sounds synthesised by WebAudio.

- **Steer:** Arrow keys / WASD, or move the mouse (hold the button to chase the pointer)
- **Start / restart:** `Space` or click · `R` restarts after game over
- **Pause:** `P` · **Mute:** `M`

## HUD

Score across the top, wave number top-left, lives top-right as little comets, and a game-over panel with the final score and best wave.

## Files

- `game/src/config.js` — every tunable number
- `game/src/rng.js` — seeded random for deterministic staging
- `game/src/input.js` — keyboard + mouse
- `game/src/audio.js` — WebAudio bleeps (shard, near-miss, hit, shield, wave, game over)
- `game/src/world.js` — simulation: comet, asteroids, shards, waves, scoring, collisions
- `game/src/render.js` — all drawing, HUD, title / pause / game-over screens
- `game/src/shots.js` — `?shot=start|play|gameover` staging (real simulated play)
- `game/src/main.js` — entrypoint and frame loop
- `main.ts` — hands the entry in (copies `game/` + `screenshots/`, writes `dossier.json`)

## License

MIT — see [LICENSE](LICENSE).
