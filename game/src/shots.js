// Screenshot scenes behind ?shot=cover|cast|catch|shop. Each stages the
// real rules (a genuine fight against the legend, a charged cast, a landed
// arwana, the stall with a full purse) so the frame is what playing looks
// like, and the same seed always gives the same frame. The cover is the
// densest action moment — never a title screen.

import { STEP } from './config.js';
import { ACT } from './input.js';
import { MODE } from './world.js';

function run(world, seconds, input) {
  const steps = Math.round(seconds / STEP);
  for (let i = 0; i < steps; i++) world.step(STEP, input);
}
const idle = { held: false, direction: 0, actions: 0 };

export function stageShot(name, world) {
  const state = world.state;
  world.debug.startDay();
  state.dayLeft = 196;
  state.coins = 342;
  state.earned = 512;
  state.catches = 7;
  state.casts = 9;
  for (const [id, weight] of [['sepat', 0.22], ['tawes', 0.7], ['nila', 1.1], ['lele', 2.4], ['gabus', 1.8], ['mas', 1.6], ['gurame', 2.2]]) {
    world.debug.recordCatch(id, weight);
  }

  if (name === 'cast') {
    // Mid-charge, power high, aiming at the deep channel.
    world.step(STEP, { held: true, direction: 1, actions: ACT.press });
    run(world, 0.92, { held: true, direction: 1, actions: 0 });
    state.message = '';
    state.messageT = 0;
    return;
  }
  if (name === 'catch') {
    world.debug.forceBite('arwana', 2);
    world.step(STEP, { held: false, direction: 0, actions: ACT.press }); // perfect hook
    // Reel in bursts the way a player does until it lands.
    for (let i = 0; i < 60 * 40 && state.mode === MODE.fight; i++) {
      const fight = state.fight;
      const held = fight.tension < 58 && fight.jumping <= 0;
      world.step(STEP, { held, direction: 0, actions: 0 });
    }
    state.message = 'Arwana Silver!';
    state.messageT = 2;
    return;
  }
  if (name === 'shop') {
    world.debug.setCoins(486);
    world.debug.setTiers({ rod: 1, line: 1, bait: 0, lantern: 1 });
    world.debug.openShop();
    return;
  }
  // cover (default): the legend leaps at the end of a straining line.
  state.combo = 3;
  state.bestCombo = 3;
  world.debug.setTiers({ rod: 1, line: 1, bait: 1, lantern: 2 });
  world.debug.forceBite('legenda', 2);
  world.step(STEP, { held: false, direction: 0, actions: ACT.press }); // perfect hook
  for (let i = 0; i < 60 * 30 && state.mode === MODE.fight; i++) {
    const fight = state.fight;
    if (fight.distance < 34 && fight.t > 3) break;
    const held = fight.tension < 64 && fight.jumping <= 0;
    world.step(STEP, { held, direction: 0, actions: 0 });
  }
  if (state.fight) {
    state.fight.jumping = 0.5; // mid-leap for the cover frame
    state.fight.tension = 71;
    state.fight.fishY = 392;
    state.fight.fishX = 742;
  }
  state.message = 'THE GOLDEN LEGEND!';
  state.messageT = 3;
  void idle;
}
