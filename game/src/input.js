// EMBER DRIFT — input.js
// Keyboard + mouse, unified into one steering state. The comet answers in the
// same frame: keys set acceleration, the pointer sets a chase target, and the
// world reads both every tick. No input is ever buffered or queued.

export function createInput(canvas) {
  const input = {
    keys: new Set(),
    pointerX: null,
    pointerY: null,
    pointerDown: false,
    // One-shot actions the main loop consumes each frame.
    pressedStart: false,
    pressedRestart: false,
    pressedPause: false,
    pressedMute: false,
  };

  const KEY_ACTIONS = {
    ' ': 'start',
    Enter: 'start',
    r: 'restart',
    R: 'restart',
    p: 'pause',
    P: 'pause',
    m: 'mute',
    M: 'mute',
  };

  function canvasPoint(clientX, clientY) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((clientX - rect.left) / rect.width) * canvas.width,
      y: ((clientY - rect.top) / rect.height) * canvas.height,
    };
  }

  window.addEventListener('keydown', (event) => {
    if ([' ', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(event.key)) {
      event.preventDefault();
    }
    const action = KEY_ACTIONS[event.key];
    if (action === 'start' && !event.repeat) input.pressedStart = true;
    if (action === 'restart' && !event.repeat) input.pressedRestart = true;
    if (action === 'pause' && !event.repeat) input.pressedPause = true;
    if (action === 'mute' && !event.repeat) input.pressedMute = true;
    input.keys.add(event.key.toLowerCase());
  });
  window.addEventListener('keyup', (event) => {
    input.keys.delete(event.key.toLowerCase());
  });
  window.addEventListener('blur', () => {
    input.keys.clear();
    input.pointerDown = false;
  });

  canvas.addEventListener('pointermove', (event) => {
    const point = canvasPoint(event.clientX, event.clientY);
    input.pointerX = point.x;
    input.pointerY = point.y;
  });
  canvas.addEventListener('pointerdown', (event) => {
    const point = canvasPoint(event.clientX, event.clientY);
    input.pointerX = point.x;
    input.pointerY = point.y;
    input.pointerDown = true;
    input.pressedStart = true;
  });
  canvas.addEventListener('pointerup', () => {
    input.pointerDown = false;
  });

  // Steering vector from the held keys, normalised to length 1.
  input.steerVector = function steerVector() {
    let x = 0;
    let y = 0;
    if (input.keys.has('arrowleft') || input.keys.has('a')) x -= 1;
    if (input.keys.has('arrowright') || input.keys.has('d')) x += 1;
    if (input.keys.has('arrowup') || input.keys.has('w')) y -= 1;
    if (input.keys.has('arrowdown') || input.keys.has('s')) y += 1;
    if (x !== 0 && y !== 0) {
      const inv = 1 / Math.hypot(x, y);
      x *= inv;
      y *= inv;
    }
    return { x, y };
  };

  // Clear the one-shot flags after the main loop has read them.
  input.consumeActions = function consumeActions() {
    const actions = {
      start: input.pressedStart,
      restart: input.pressedRestart,
      pause: input.pressedPause,
      mute: input.pressedMute,
    };
    input.pressedStart = false;
    input.pressedRestart = false;
    input.pressedPause = false;
    input.pressedMute = false;
    return actions;
  };

  return input;
}
