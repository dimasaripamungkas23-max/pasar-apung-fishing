// Pasar Apung boot + loop. Fixed 1/60 steps, input flags in, events out to
// the synth. ?seed=N fixes the river; ?shot=cover|cast|catch|shop stages a
// screenshot scene and sets window.__shotReady. window.render_game_to_text
// and window.advanceTime expose the game to automated playtests.

import { BEST_KEY, STEP } from './config.js';
import { createAudio } from './audio.js';
import { ACT, createInput } from './input.js';
import { createRandom } from './random.js';
import { createRenderer } from './render.js';
import { stageShot } from './shots.js';
import { createWorld, EV, MODE } from './world.js';

const params = new URLSearchParams(location.search);
const seed = Number(params.get('seed') || (Date.now() % 100000));
const shot = params.get('shot');

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const world = createWorld(createRandom(seed));
const renderer = createRenderer(canvas);
const input = createInput(canvas);
const audio = createAudio();

let best = 0;
try { best = Number(localStorage.getItem(BEST_KEY) || 0) || 0; } catch { best = 0; }

function playEvents(events) {
  if (!events) return;
  if (events & EV.cast) audio.cast();
  if (events & EV.splash) audio.splash();
  if (events & EV.nibble) audio.nibble();
  if (events & EV.bite) audio.bite();
  if (events & EV.hook) audio.hook(Boolean(events & EV.perfect));
  if (events & EV.jump) audio.splash(true);
  if (events & EV.reel) audio.reelClick();
  if (events & EV.strain) audio.strain();
  if (events & EV.snap) audio.snap();
  if (events & EV.escape) audio.escape();
  if (events & EV.caught) audio.catchFish(world.state.lastCatch?.species.rarity || 0);
  if (events & EV.coin) audio.coin();
  if (events & EV.buy) audio.buy();
  if (events & EV.denied) audio.denied();
  if (events & EV.dayEnd) {
    audio.dayEnd(world.state.earned >= 900);
    if (world.state.earned > best) {
      best = world.state.earned;
      try { localStorage.setItem(BEST_KEY, String(best)); } catch { /* private mode */ }
    }
  }
}

let lastMode = '';
function announce() {
  const mode = world.state.mode;
  if (mode === lastMode) return;
  lastMode = mode;
  const lines = {
    [MODE.title]: 'Pasar Apung. Press space to start fishing.',
    [MODE.aim]: 'Hold space to charge your cast.',
    [MODE.bite]: 'A fish is biting. Press now!',
    [MODE.fight]: 'Fish on. Hold to reel, release to ease the line.',
    [MODE.caught]: world.state.lastCatch
      ? `Caught ${world.state.lastCatch.species.name}, sells for ${world.state.lastCatch.value} coins.`
      : 'Caught a fish.',
    [MODE.dayend]: `Day over. Earned ${world.state.earned} coins.`,
  };
  if (lines[mode]) status.textContent = lines[mode];
}

window.render_game_to_text = () => JSON.stringify({
  game: 'Pasar Apung: Night Market Fishing',
  coordinates: 'canvas 1280x800, origin top-left, boat at left, deep channel at right',
  ...world.summary(),
  best,
});

window.advanceTime = (ms) => {
  const steps = Math.max(1, Math.round(ms / (1000 / 60)));
  for (let i = 0; i < steps; i++) {
    playEvents(world.step(STEP, { held: input.held(), direction: input.direction(), actions: input.takeActions() }));
  }
  renderer.draw(world, best);
  announce();
};

if (shot) {
  stageShot(shot, world);
  renderer.draw(world, best);
  requestAnimationFrame(() => {
    renderer.draw(world, best);
    window.__shotReady = true;
  });
} else {
  let last = performance.now();
  let accumulator = 0;
  const frame = (now) => {
    requestAnimationFrame(frame);
    let dt = (now - last) / 1000;
    last = now;
    if (dt > 0.25) dt = 0.25;
    accumulator += dt;
    let actions = input.takeActions();
    if (actions & ACT.press) audio.unlock();
    if (actions & ACT.mute) audio.toggleMute();
    if (actions & ACT.full) {
      if (document.fullscreenElement) document.exitFullscreen();
      else document.documentElement.requestFullscreen?.();
    }
    actions &= ~(ACT.mute | ACT.full);
    let first = true;
    while (accumulator >= STEP) {
      accumulator -= STEP;
      playEvents(world.step(STEP, {
        held: input.held(),
        direction: input.direction(),
        actions: first ? actions : 0,
      }));
      first = false;
    }
    renderer.draw(world, best);
    announce();
  };
  requestAnimationFrame(frame);
}
