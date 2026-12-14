// Pasar Apung rules and state — no drawing, no browser. One market day on a
// Nusantara river: charge a cast into a depth zone, wait for the bite, hook
// on time, then fight the fish's own pattern (hold to reel, ease when it
// surges or leaps), sell the catch, upgrade at the stall, fill the log of
// thirteen species, and be rich before the boats go home.
//
// step(dt, input) advances one fixed step. input = { held, direction,
// actions } using the ACT flags from input.js. It returns EV_* flags so the
// caller can play sound without the world knowing about audio.

import { CAST, DAY_GOAL_COINS, DAY_SECONDS, FIELD, FIGHT, SPECIES, UPGRADES } from './config.js';
import { ACT } from './input.js';
import { pickWeighted } from './random.js';

export const EV = {
  cast: 1, splash: 2, nibble: 4, bite: 8, hook: 16, perfect: 32,
  caught: 64, snap: 128, escape: 256, coin: 512, buy: 1024, denied: 2048,
  dayEnd: 4096, reel: 8192, strain: 16384, jump: 32768,
};

export const MODE = {
  title: 'title', aim: 'aim', charging: 'charging', flying: 'flying',
  waiting: 'waiting', bite: 'bite', fight: 'fight', caught: 'caught',
  shop: 'shop', log: 'log', dayend: 'dayend',
};

const ROD_TIP = { x: 408, y: 318 }; // where the line leaves the rod, logical px

export function createWorld(random) {
  const state = {};
  let events = 0;

  function reset() {
    state.mode = MODE.title;
    state.time = 0; // seconds into the day (runs once play starts)
    state.dayLeft = DAY_SECONDS;
    state.coins = 0;
    state.earned = 0;
    state.casts = 0;
    state.catches = 0;
    state.escapes = 0;
    state.combo = 0; // consecutive perfect hooks
    state.bestCombo = 0;
    state.power = 0;
    state.powerDir = 1;
    state.aim = 0; // -1 near bank .. 1 deep channel, nudged with arrows
    state.bobber = { x: ROD_TIP.x, y: ROD_TIP.y, vx: 0, vy: 0, zone: 1, dip: 0 };
    state.wait = null; // { species, nibbleAt, biteAt, phase }
    state.fight = null; // see startFight
    state.lastCatch = null; // { species, weight, value, isNew, perfect }
    state.message = '';
    state.messageT = 0;
    state.tiers = { rod: 0, line: 0, bait: 0, lantern: 0 };
    state.log = SPECIES.map(() => ({ count: 0, best: 0 }));
    state.shadows = []; // ambient fish silhouettes under the surface
    for (let i = 0; i < 9; i++) {
      state.shadows.push({
        x: 480 + random() * 760, y: FIELD.waterY + 40 + random() * 230,
        vx: (random() < 0.5 ? -1 : 1) * (14 + random() * 30),
        size: 16 + random() * 42, phase: random() * Math.PI * 2,
      });
    }
    state.ripples = [];
    state.splashes = [];
    state.floaters = []; // rising "+42" coin text
    state.paused = false;
    state.returnMode = MODE.aim; // where shop/log return to
    state.shopNote = '';
  }
  reset();

  const tier = (id) => state.tiers[id];
  const reelSpeed = () => FIGHT.reelSpeed * (1 + 0.28 * tier('rod'));
  const tensionCap = () => FIGHT.snapAt * (1 + 0.3 * tier('line'));

  function say(text, seconds = 2.4) { state.message = text; state.messageT = seconds; }

  function ripple(x, y, big = false) {
    state.ripples.push({ x, y, r: big ? 10 : 4, max: big ? 90 : 44, a: 0.55 });
    if (state.ripples.length > 40) state.ripples.shift();
  }
  function splash(x, y, count = 16, power = 1) {
    for (let i = 0; i < count; i++) {
      state.splashes.push({
        x, y, vx: (random() - 0.5) * 190 * power,
        vy: -(90 + random() * 210) * power, life: 0.45 + random() * 0.4,
      });
    }
    if (state.splashes.length > 260) state.splashes.splice(0, state.splashes.length - 260);
  }
  function floater(x, y, text, color = '#ffd23e') {
    state.floaters.push({ x, y, text, color, life: 1.5 });
  }

  /** Which species takes the bait in this zone, given bait/lantern/combo. */
  function rollSpecies(zone) {
    const baitBoost = 1 + 0.9 * tier('bait');
    const entries = [];
    for (const species of SPECIES) {
      if (species.zone !== zone) continue;
      let weight = [100, 42, 16, 5, 0][species.rarity];
      if (species.rarity >= 2) weight *= baitBoost;
      if (species.rarity === 4) {
        // The legend only circles a lantern boat on a hot streak.
        weight = state.combo >= 2 || tier('lantern') >= 2 ? 0.9 * baitBoost : 0;
      }
      if (weight > 0) entries.push([species, weight]);
    }
    return pickWeighted(random, entries);
  }

  function beginCast() {
    const power = Math.max(CAST.minPower, state.power);
    const t = power / 100;
    const targetX = CAST.nearX + (CAST.farX - CAST.nearX) * Math.min(1, Math.max(0, t + state.aim * 0.08));
    const zone = targetX < 740 ? 0 : targetX < 980 ? 1 : 2;
    state.bobber.zone = zone;
    state.bobber.fromX = ROD_TIP.x;
    state.bobber.fromY = ROD_TIP.y;
    state.bobber.toX = targetX;
    state.bobber.toY = FIELD.waterY + 6 + zone * 16;
    state.bobber.flight = 0;
    state.mode = MODE.flying;
    state.casts += 1;
    events |= EV.cast;
  }

  function landBobber() {
    const b = state.bobber;
    b.x = b.toX; b.y = b.toY;
    ripple(b.x, b.y, true);
    splash(b.x, b.y, 14, 0.8);
    events |= EV.splash;
    const species = rollSpecies(b.zone);
    const lanternCut = 1 - 0.18 * tier('lantern');
    const biteIn = (1.6 + random() * 3.4) * lanternCut;
    state.wait = {
      species, t: 0, biteAt: biteIn,
      nibbles: [biteIn * 0.45, biteIn * 0.75].filter(() => random() < 0.8),
      approachFrom: b.x + (random() < 0.5 ? -260 : 260),
    };
    state.mode = MODE.waiting;
    say(['Near bank — sepat & tawes water', 'Mid-river — gabus country', 'Deep channel — something big moves'][b.zone], 1.8);
  }

  function startFight(perfect) {
    const species = state.wait.species;
    const [lo, hi] = species.weight;
    const weight = lo + (hi - lo) * Math.pow(random(), 1.4);
    state.fight = {
      species, weight, perfect,
      distance: FIGHT.startDistance * (0.8 + species.strength * 0.3),
      tension: 18, slack: 0, stamina: 1, t: 0,
      pull: 0, // current pull force 0..~2, drives tension and the rod bend
      phase: random() * Math.PI * 2,
      jumping: 0, jumpAt: 2.2 + random() * 2.4,
      fishX: state.bobber.x, fishY: FIELD.waterY + 90,
      warned: false,
    };
    state.mode = MODE.fight;
    events |= EV.hook | (perfect ? EV.perfect : 0);
    splash(state.bobber.x, FIELD.waterY + 8, 26, 1.2);
    say(perfect ? 'PERFECT HOOK!' : 'Hooked!', 1.4);
  }

  function loseFish(kind) {
    state.escapes += 1;
    state.combo = 0;
    events |= kind === 'snap' ? EV.snap : EV.escape;
    say(kind === 'snap' ? 'The line snapped!' : 'It threw the hook…', 2.6);
    splash(state.fight.fishX, FIELD.waterY + 6, 22, 1.1);
    state.fight = null;
    state.mode = MODE.aim;
    state.power = 0;
  }

  function landFish() {
    const fight = state.fight;
    const species = fight.species;
    const index = SPECIES.indexOf(species);
    const entry = state.log[index];
    const isNew = entry.count === 0;
    entry.count += 1;
    entry.best = Math.max(entry.best, fight.weight);
    const sizeBonus = 0.7 + 0.6 * ((fight.weight - species.weight[0]) / Math.max(0.01, species.weight[1] - species.weight[0]));
    const comboBonus = 1 + 0.1 * Math.min(5, state.combo);
    const value = Math.round(species.value * sizeBonus * comboBonus);
    state.lastCatch = { species, weight: fight.weight, value, isNew, perfect: fight.perfect };
    state.catches += 1;
    state.fight = null;
    state.mode = MODE.caught;
    events |= EV.caught;
    splash(430, FIELD.waterY + 4, 34, 1.4);
    ripple(430, FIELD.waterY + 8, true);
  }

  function sellCatch() {
    if (!state.lastCatch) return;
    state.coins += state.lastCatch.value;
    state.earned += state.lastCatch.value;
    floater(430, FIELD.waterY - 130, `+${state.lastCatch.value}`, '#ffd23e');
    events |= EV.coin;
    state.lastCatch = null;
    state.mode = MODE.aim;
    state.power = 0;
  }

  function buy(index) {
    const upgrade = UPGRADES[index];
    if (!upgrade) return;
    const current = tier(upgrade.id);
    if (current >= 3) { state.shopNote = `${upgrade.name} is already the best on the river.`; events |= EV.denied; return; }
    const cost = upgrade.costs[current];
    if (state.coins < cost) { state.shopNote = `Need ${cost} coins for ${upgrade.name} — sell more fish!`; events |= EV.denied; return; }
    state.coins -= cost;
    state.tiers[upgrade.id] = current + 1;
    state.shopNote = `${upgrade.name} upgraded to tier ${current + 1}!`;
    events |= EV.buy;
  }

  /** Fight pull by species pattern: returns force 0..~2.2 at time t. */
  function pullForce(fight) {
    const s = fight.species.strength;
    const t = fight.t;
    switch (fight.species.pattern) {
      case 'steady': return s * (0.75 + 0.35 * Math.sin(t * 1.7 + fight.phase));
      case 'darter': {
        const burst = Math.max(0, Math.sin(t * 1.15 + fight.phase)) ** 3;
        return s * (0.35 + 1.5 * burst);
      }
      case 'sinker': return s * (1.0 + 0.3 * Math.sin(t * 0.9 + fight.phase));
      case 'jumper': return s * (0.65 + 0.4 * Math.sin(t * 2.3 + fight.phase));
      case 'sleeper': {
        const cycle = (t + fight.phase) % 4.6;
        return cycle < 3.2 ? s * 0.22 : s * 1.85;
      }
      case 'royal': {
        const burst = Math.max(0, Math.sin(t * 1.5 + fight.phase)) ** 2;
        return s * (0.55 + 1.25 * burst + 0.25 * Math.sin(t * 3.1));
      }
      default: return s;
    }
  }

  function stepFight(dt, input) {
    const fight = state.fight;
    fight.t += dt;
    fight.pull = pullForce(fight);
    const cap = tensionCap();

    // Leaping fish: ease off or the line takes the whole landing.
    if ((fight.species.pattern === 'jumper' || fight.species.pattern === 'royal') && fight.jumping <= 0) {
      fight.jumpAt -= dt;
      if (fight.jumpAt <= 0) {
        fight.jumping = 0.85;
        fight.jumpAt = 2.6 + random() * 2.6;
        events |= EV.jump;
        splash(fight.fishX, FIELD.waterY + 4, 20, 1.15);
      }
    }
    if (fight.jumping > 0) fight.jumping -= dt;

    if (input.held) {
      const gain = reelSpeed() * (1.15 - fight.stamina * 0.45);
      fight.distance -= gain * dt;
      fight.stamina = Math.max(0, fight.stamina - dt * 0.052 * (1 + 0.2 * tier('rod')));
      let rise = FIGHT.tensionRise * fight.pull;
      if (fight.jumping > 0) rise *= 2.6;
      fight.tension += rise * dt;
      fight.slack = Math.max(0, fight.slack - dt * 1.6);
      if ((state.time * 9 | 0) !== ((state.time - dt) * 9 | 0)) events |= EV.reel;
      if (fight.tension > cap * 0.78 && !fight.warned) { fight.warned = true; events |= EV.strain; }
    } else {
      fight.tension -= FIGHT.tensionFall * dt;
      fight.distance += fight.pull * 3.4 * dt; // it takes line back
      fight.stamina = Math.min(1, fight.stamina + dt * 0.02);
      if (fight.pull > 0.95 && fight.jumping <= 0) fight.slack += dt;
      else fight.slack = Math.max(0, fight.slack - dt * 0.8);
      fight.warned = fight.tension > cap * 0.6;
    }
    fight.tension = Math.max(0, fight.tension);
    fight.distance = Math.min(95, fight.distance);

    // The fish swims where the line points: nearer boat as distance falls.
    const targetX = 452 + fight.distance * 7.4;
    fight.fishX += (targetX - fight.fishX) * Math.min(1, dt * 3.2);
    const depth = fight.species.pattern === 'sinker' ? 150 : 86;
    fight.fishY = FIELD.waterY + depth + Math.sin(fight.t * 2.1 + fight.phase) * 26
      - (fight.jumping > 0 ? Math.sin((0.85 - fight.jumping) / 0.85 * Math.PI) * 150 : 0);
    if (random() < dt * 6) ripple(fight.fishX, FIELD.waterY + 6);

    if (fight.tension >= cap) return loseFish('snap');
    if (fight.slack >= FIGHT.escapeSlackSeconds) return loseFish('escape');
    if (fight.distance <= 0) return landFish();
  }

  function stepAmbient(dt) {
    for (const shadow of state.shadows) {
      shadow.x += shadow.vx * dt;
      shadow.phase += dt * 3;
      if (shadow.x < 450) shadow.vx = Math.abs(shadow.vx);
      if (shadow.x > 1240) shadow.vx = -Math.abs(shadow.vx);
    }
    for (let i = state.ripples.length - 1; i >= 0; i--) {
      const r = state.ripples[i];
      r.r += dt * 55;
      r.a = 0.55 * (1 - r.r / r.max);
      if (r.r >= r.max) state.ripples.splice(i, 1);
    }
    for (let i = state.splashes.length - 1; i >= 0; i--) {
      const p = state.splashes[i];
      p.life -= dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += 760 * dt;
      if (p.life <= 0 || p.y > FIELD.waterY + 26) state.splashes.splice(i, 1);
    }
    for (let i = state.floaters.length - 1; i >= 0; i--) {
      const f = state.floaters[i];
      f.life -= dt;
      f.y -= dt * 44;
      if (f.life <= 0) state.floaters.splice(i, 1);
    }
    if (state.messageT > 0) state.messageT -= dt;
  }

  function step(dt, input) {
    events = 0;
    const actions = input.actions || 0;

    if (actions & ACT.restart) { const mode = MODE.title; reset(); state.mode = mode; return events; }
    if (actions & ACT.pause && state.mode !== MODE.title && state.mode !== MODE.dayend) {
      if (state.mode === MODE.shop || state.mode === MODE.log) state.mode = state.returnMode;
      else state.paused = !state.paused;
    }
    stepAmbient(dt);
    if (state.paused) return events;

    // Shop / log can be opened from calm moments; the day clock waits there.
    if ((actions & ACT.shop) && [MODE.aim, MODE.caught].includes(state.mode)) {
      if (state.mode === MODE.caught) sellCatch();
      state.returnMode = MODE.aim;
      state.mode = MODE.shop;
      state.shopNote = 'Selamat datang! Fresh gear, honest prices.';
      return events;
    }
    if ((actions & ACT.log) && [MODE.aim, MODE.caught, MODE.title].includes(state.mode)) {
      state.returnMode = state.mode === MODE.title ? MODE.title : MODE.aim;
      if (state.mode === MODE.caught) sellCatch();
      state.mode = MODE.log;
      return events;
    }
    if (state.mode === MODE.shop) {
      if (actions & ACT.buy1) buy(0);
      if (actions & ACT.buy2) buy(1);
      if (actions & ACT.buy3) buy(2);
      if (actions & ACT.buy4) buy(3);
      if (actions & (ACT.press | ACT.shop)) state.mode = MODE.aim;
      return events;
    }
    if (state.mode === MODE.log) {
      if (actions & (ACT.press | ACT.log)) state.mode = state.returnMode;
      return events;
    }

    if (state.mode === MODE.title) {
      if (actions & ACT.press) { state.mode = MODE.aim; say('Hold SPACE to charge your cast!', 3); }
      return events;
    }
    if (state.mode === MODE.dayend) {
      if (actions & ACT.press) { reset(); state.mode = MODE.aim; }
      return events;
    }

    // The day clock runs while you fish (not in shop/log/title).
    state.time += dt;
    state.dayLeft -= dt;
    if (state.dayLeft <= 0) {
      state.dayLeft = 0;
      if (state.mode === MODE.caught) sellCatch();
      state.mode = MODE.dayend;
      state.fight = null;
      events |= EV.dayEnd;
      return events;
    }

    switch (state.mode) {
      case MODE.aim: {
        state.aim = Math.max(-1, Math.min(1, state.aim + input.direction * dt * 1.6));
        if (actions & ACT.press) { state.mode = MODE.charging; state.power = 0; state.powerDir = 1; }
        break;
      }
      case MODE.charging: {
        state.power += state.powerDir * CAST.chargeRate * dt;
        if (state.power >= 100) { state.power = 100; state.powerDir = -1; }
        if (state.power <= 0) { state.power = 0; state.powerDir = 1; }
        if (actions & ACT.release) beginCast();
        break;
      }
      case MODE.flying: {
        const b = state.bobber;
        b.flight += dt / CAST.flightTime;
        const t = Math.min(1, b.flight);
        b.x = b.fromX + (b.toX - b.fromX) * t;
        b.y = b.fromY + (b.toY - b.fromY) * t - Math.sin(t * Math.PI) * 190;
        if (t >= 1) landBobber();
        break;
      }
      case MODE.waiting: {
        const wait = state.wait;
        wait.t += dt;
        state.bobber.dip = Math.max(0, state.bobber.dip - dt * 2);
        while (wait.nibbles.length && wait.t >= wait.nibbles[0]) {
          wait.nibbles.shift();
          state.bobber.dip = 1;
          ripple(state.bobber.x, state.bobber.y);
          events |= EV.nibble;
        }
        if (actions & ACT.press) {
          // Struck at shadows: the fish bolts, the cast is wasted.
          say('Too soon — it bolted!', 2);
          splash(state.bobber.x, FIELD.waterY + 6, 12, 0.8);
          state.combo = 0;
          state.mode = MODE.aim;
          state.power = 0;
          break;
        }
        if (wait.t >= wait.biteAt) {
          state.mode = MODE.bite;
          state.biteT = 0;
          state.bobber.dip = 1.6;
          splash(state.bobber.x, FIELD.waterY + 6, 18, 1);
          events |= EV.bite;
        }
        break;
      }
      case MODE.bite: {
        state.biteT += dt;
        if (actions & ACT.press) {
          const perfect = state.biteT <= 0.28;
          if (perfect) {
            state.combo += 1;
            state.bestCombo = Math.max(state.bestCombo, state.combo);
          } else state.combo = 0;
          startFight(perfect);
        } else if (state.biteT > 0.95) {
          say('It stole the bait…', 2.2);
          state.combo = 0;
          state.mode = MODE.aim;
          state.power = 0;
        }
        break;
      }
      case MODE.fight:
        stepFight(dt, input);
        break;
      case MODE.caught:
        if (actions & ACT.press) sellCatch();
        break;
      default:
        break;
    }
    return events;
  }

  return {
    state,
    step,
    reset,
    rodTip: ROD_TIP,
    tensionCap,
    /** Screenshot staging helpers — they drive the real rules, just faster. */
    debug: {
      startDay() { state.mode = MODE.aim; },
      forceBite(speciesId, zone = 2) {
        const species = SPECIES.find((s) => s.id === speciesId) || SPECIES[0];
        state.bobber.x = zone === 2 ? 1080 : zone === 1 ? 860 : 620;
        state.bobber.y = FIELD.waterY + 6 + zone * 16;
        state.bobber.zone = zone;
        state.wait = { species, t: 0, biteAt: 0, nibbles: [], approachFrom: state.bobber.x - 200 };
        state.mode = MODE.bite;
        state.biteT = 0.1;
      },
      setCoins(n) { state.coins = n; state.earned = Math.max(state.earned, n); },
      setTiers(t) { Object.assign(state.tiers, t); },
      recordCatch(speciesId, weight) {
        const index = SPECIES.findIndex((s) => s.id === speciesId);
        if (index >= 0) { state.log[index].count += 1; state.log[index].best = Math.max(state.log[index].best, weight); }
      },
      openShop() { state.mode = MODE.shop; state.shopNote = 'Selamat datang! Fresh gear, honest prices.'; },
      openLog() { state.returnMode = MODE.aim; state.mode = MODE.log; },
    },
    summary() {
      const caughtSpecies = state.log.filter((e) => e.count > 0).length;
      return {
        mode: state.mode, coins: state.coins, earned: state.earned,
        catches: state.catches, casts: state.casts, escapes: state.escapes,
        combo: state.combo, speciesLogged: caughtSpecies,
        dayLeft: Math.round(state.dayLeft),
        goal: DAY_GOAL_COINS,
        fight: state.fight ? {
          species: state.fight.species.id,
          distance: Math.round(state.fight.distance),
          tension: Math.round(state.fight.tension),
          jumping: state.fight.jumping > 0,
        } : null,
        lastCatch: state.lastCatch ? state.lastCatch.species.id : null,
      };
    },
  };
}
