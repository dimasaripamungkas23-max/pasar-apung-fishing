// Keyboard + pointer input for Pasar Apung.
// Held state (reel / charge) is polled; one-shot presses are queued as bit
// flags and taken once by the loop, so a press between frames is never lost.

export const ACT = {
  press: 1,      // Space / Enter / pointer down — context action begins
  release: 2,    // Space / pointer up — cast, or ease the line
  shop: 4,       // S
  log: 8,        // L
  pause: 16,     // P / Escape
  restart: 32,   // R
  mute: 64,      // M
  full: 128,     // F
  buy1: 256, buy2: 512, buy3: 1024, buy4: 2048,
};

const KEYMAP = {
  KeyS: ACT.shop, KeyL: ACT.log, KeyP: ACT.pause, Escape: ACT.pause,
  KeyR: ACT.restart, KeyM: ACT.mute, KeyF: ACT.full,
  Digit1: ACT.buy1, Digit2: ACT.buy2, Digit3: ACT.buy3, Digit4: ACT.buy4,
};

export function createInput(target) {
  let held = false;
  let left = false;
  let right = false;
  let actions = 0;
  let pointerX = 0;
  let pointerY = 0;

  const press = () => { if (!held) { held = true; actions |= ACT.press; } };
  const release = () => { if (held) { held = false; actions |= ACT.release; } };

  window.addEventListener('keydown', (event) => {
    if (event.code === 'Space' || event.code === 'Enter') {
      if (!event.repeat) press();
    } else if (event.code === 'ArrowLeft' || event.code === 'KeyA') left = true;
    else if (event.code === 'ArrowRight' || event.code === 'KeyD') right = true;
    else if (KEYMAP[event.code]) {
      if (!event.repeat) actions |= KEYMAP[event.code];
    } else return;
    event.preventDefault();
  });
  window.addEventListener('keyup', (event) => {
    if (event.code === 'Space' || event.code === 'Enter') release();
    else if (event.code === 'ArrowLeft' || event.code === 'KeyA') left = false;
    else if (event.code === 'ArrowRight' || event.code === 'KeyD') right = false;
  });
  target.addEventListener('pointerdown', (event) => { pointerX = event.clientX; pointerY = event.clientY; press(); });
  window.addEventListener('pointerup', release);
  window.addEventListener('pointermove', (event) => { pointerX = event.clientX; pointerY = event.clientY; });
  window.addEventListener('blur', () => { left = false; right = false; release(); });

  return {
    held: () => held,
    direction: () => (right ? 1 : 0) - (left ? 1 : 0),
    pointer: () => ({ x: pointerX, y: pointerY }),
    takeActions() { const taken = actions; actions = 0; return taken; },
    /** Test/shot staging: drive the same queue the real keys drive. */
    inject(flags, isHeld) {
      actions |= flags;
      if (isHeld !== undefined) held = isHeld;
    },
  };
}
