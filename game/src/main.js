// EMBER DRIFT — main.js
// The entrypoint: canvas setup, the game-state machine (start / playing /
// paused / game over), the frame loop, and the wiring between input, world,
// audio and render. Screenshot mode (?shot=...) stages a state and renders
// one frozen frame instead of running the loop.

import { CONFIG } from './config.js';
import { createAudio } from './audio.js';
import { createInput } from './input.js';
import { renderGameOver, renderPaused, renderStartScreen, renderWorld } from './render.js';
import { parseShotParams, stageShot } from './shots.js';
import { createWorld, updateWorld } from './world.js';

const canvas = document.getElementById('game');
const statusLine = document.getElementById('status');
canvas.width = CONFIG.width;
canvas.height = CONFIG.height;
const ctx = canvas.getContext('2d');

const audio = createAudio();
const input = createInput(canvas);
const { shot, seed } = parseShotParams(window.location.search);

// A fresh seed every real game; staged shots use the requested one.
const world = createWorld(shot ? seed : (Date.now() % 2147483647));

let state = 'start';
let lastTime = performance.now();
let frozenFrame = false;
let lastAnnouncement = '';

if (shot) {
  state = stageShot(world, shot, seed);
  frozenFrame = true;
  renderFrame();
} else {
  requestAnimationFrame(frame);
}

function renderFrame() {
  if (state === 'start') renderStartScreen(ctx, world);
  else if (state === 'gameover') renderGameOver(ctx, world);
  else if (state === 'paused') renderPaused(ctx, world);
  else renderWorld(ctx, world);
  announceStatus();
}

function frame(now) {
  const dt = Math.min(0.05, (now - lastTime) / 1000);
  lastTime = now;
  const actions = input.consumeActions();

  if (actions.mute) {
    const muted = audio.toggleMute();
    announce(`sound ${muted ? 'off' : 'on'}`);
  }

  if (state === 'start') {
    if (actions.start) {
      audio.unlock();
      state = 'playing';
    }
  } else if (state === 'playing') {
    if (actions.pause) {
      state = 'paused';
    } else {
      audio.unlock();
      const steer = input.steerVector();
      steer.pointerX = input.pointerDown ? input.pointerX : null;
      steer.pointerY = input.pointerDown ? input.pointerY : null;
      const result = updateWorld(world, dt, steer, audio);
      if (result === 'dead') {
        state = 'gameover';
        audio.playGameOver();
      }
    }
  } else if (state === 'paused') {
    if (actions.pause || actions.start) state = 'playing';
  } else if (state === 'gameover') {
    if (actions.restart || actions.start) restartGame();
  }

  renderFrame();
  if (!frozenFrame) requestAnimationFrame(frame);
}

function restartGame() {
  const fresh = createWorld(Date.now() % 2147483647);
  // Keep the session best score across restarts.
  fresh.bestScore = Math.max(world.bestScore, world.score);
  Object.assign(world, fresh);
  world.bestScore = fresh.bestScore;
  state = 'playing';
  audio.unlock();
}

// Screen-reader status line: announced, never shown.
function announce(text) {
  if (text === lastAnnouncement) return;
  lastAnnouncement = text;
  statusLine.textContent = text;
}

function announceStatus() {
  if (state === 'start') announce('Ember Drift. Press space or click to launch.');
  else if (state === 'playing') announce(`Score ${world.score}. Wave ${world.wave}. Lives ${world.lives}.`);
  else if (state === 'paused') announce('Paused. Press P to keep flying.');
  else if (state === 'gameover') announce(`Game over. Final score ${world.score}. Best wave ${world.bestWave}. Press R to fly again.`);
}
