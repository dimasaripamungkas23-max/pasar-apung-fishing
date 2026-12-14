// Pasar Apung renderer: dawn over a floating market, drawn entirely with
// canvas paths — sky that warms as the day runs, stilt houses, lantern
// boats, reflections, a chibi fisher in a wooden boat, thirteen procedural
// fish, and the stall/log panels. Drawing only; the world decides.

import { DAY_GOAL_COINS, DAY_SECONDS, FIELD, FONT, PALETTE, RARITY_COLORS, RARITY_NAMES, SPECIES, UPGRADES } from './config.js';
import { MODE } from './world.js';

const W = FIELD.width;
const H = FIELD.height;
const WATER = FIELD.waterY;

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function text(ctx, str, x, y, size, color = PALETTE.paper, align = 'left', weight = 700) {
  ctx.font = `${weight} ${size}px ${FONT}`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillStyle = color;
  ctx.fillText(str, x, y);
}

function lerp(a, b, t) { return a + (b - a) * t; }
function mixColor(c1, c2, t) {
  const p = (c) => [parseInt(c.slice(1, 3), 16), parseInt(c.slice(3, 5), 16), parseInt(c.slice(5, 7), 16)];
  const a = p(c1); const b = p(c2);
  return `rgb(${a.map((v, i) => Math.round(lerp(v, b[i], t))).join(',')})`;
}

/** One procedural fish. size = body length in px; dir = 1 faces right. */
export function drawFish(ctx, species, x, y, size, dir = 1, angle = 0, alpha = 1, wiggle = 0) {
  const len = size;
  const tall = species.shape === 'flat' ? 0.62 : species.shape === 'round' ? 0.52
    : species.shape === 'catfish' ? 0.34 : 0.36;
  const hgt = len * tall;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.scale(dir, 1);
  ctx.globalAlpha = alpha;
  const wag = Math.sin(wiggle) * len * 0.06;

  // Tail fin
  ctx.fillStyle = species.fin;
  ctx.beginPath();
  ctx.moveTo(-len * 0.42, 0);
  ctx.quadraticCurveTo(-len * 0.72, -hgt * 0.75 + wag, -len * 0.66, wag);
  ctx.quadraticCurveTo(-len * 0.72, hgt * 0.75 + wag, -len * 0.42, 0);
  ctx.fill();
  // Dorsal fin
  ctx.beginPath();
  ctx.moveTo(-len * 0.25, -hgt * 0.42);
  ctx.quadraticCurveTo(0, -hgt * 0.95, len * 0.22, -hgt * 0.4);
  ctx.quadraticCurveTo(0, -hgt * 0.55, -len * 0.25, -hgt * 0.42);
  ctx.fill();

  // Body
  const grad = ctx.createLinearGradient(0, -hgt / 2, 0, hgt / 2);
  grad.addColorStop(0, species.body);
  grad.addColorStop(0.55, species.body);
  grad.addColorStop(1, species.belly);
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.moveTo(-len * 0.46, 0);
  ctx.bezierCurveTo(-len * 0.3, -hgt * 0.58, len * 0.18, -hgt * 0.56, len * 0.44, -hgt * 0.1);
  ctx.quadraticCurveTo(len * 0.52, 0, len * 0.44, hgt * 0.14);
  ctx.bezierCurveTo(len * 0.15, hgt * 0.58, -len * 0.3, hgt * 0.56, -len * 0.46, 0);
  ctx.fill();

  // Markings, clipped to the body
  ctx.save();
  ctx.clip();
  ctx.globalAlpha = alpha * 0.5;
  ctx.fillStyle = species.fin;
  if (species.marks === 'stripes') {
    for (let i = 0; i < 5; i++) {
      ctx.save();
      ctx.translate(-len * 0.3 + i * len * 0.16, 0);
      ctx.rotate(0.35);
      ctx.fillRect(-len * 0.03, -hgt * 0.6, len * 0.055, hgt * 1.2);
      ctx.restore();
    }
  } else if (species.marks === 'spots') {
    for (let i = 0; i < 7; i++) {
      ctx.beginPath();
      ctx.arc(-len * 0.32 + (i % 4) * len * 0.2, (i < 4 ? -1 : 1) * hgt * 0.22, len * 0.045, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (species.marks === 'blotches') {
    for (let i = 0; i < 4; i++) {
      ctx.beginPath();
      ctx.ellipse(-len * 0.28 + i * len * 0.2, (i % 2 ? 1 : -1) * hgt * 0.16, len * 0.11, hgt * 0.3, 0.4, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (species.marks === 'scales') {
    ctx.strokeStyle = species.fin;
    ctx.lineWidth = Math.max(1, len * 0.012);
    for (let row = -1; row <= 1; row++) {
      for (let i = 0; i < 6; i++) {
        ctx.beginPath();
        ctx.arc(-len * 0.34 + i * len * 0.14 + (row % 2) * len * 0.07, row * hgt * 0.3, len * 0.075, 0.2, Math.PI - 0.2);
        ctx.stroke();
      }
    }
  }
  ctx.restore();
  ctx.globalAlpha = alpha;

  // Pectoral fin
  ctx.fillStyle = species.fin;
  ctx.beginPath();
  ctx.moveTo(len * 0.08, hgt * 0.12);
  ctx.quadraticCurveTo(-len * 0.08, hgt * 0.55 + wag * 0.4, len * 0.2, hgt * 0.34);
  ctx.fill();
  // Gill curve
  ctx.strokeStyle = 'rgba(23,36,46,0.35)';
  ctx.lineWidth = Math.max(1.2, len * 0.016);
  ctx.beginPath();
  ctx.arc(len * 0.24, 0, hgt * 0.42, -1.1, 1.1);
  ctx.stroke();
  // Catfish whiskers
  if (species.shape === 'catfish') {
    ctx.strokeStyle = species.fin;
    ctx.lineWidth = Math.max(1.2, len * 0.018);
    for (const s of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(len * 0.46, s * hgt * 0.1);
      ctx.quadraticCurveTo(len * 0.72, s * hgt * 0.34, len * 0.66, s * hgt * 0.62);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(len * 0.44, s * hgt * 0.22);
      ctx.quadraticCurveTo(len * 0.62, s * hgt * 0.55, len * 0.5, s * hgt * 0.8);
      ctx.stroke();
    }
  }
  // Eye + mouth
  ctx.fillStyle = '#fff';
  ctx.beginPath(); ctx.arc(len * 0.36, -hgt * 0.14, len * 0.055, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = PALETTE.ink;
  ctx.beginPath(); ctx.arc(len * 0.375, -hgt * 0.14, len * 0.032, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.beginPath(); ctx.arc(len * 0.385, -hgt * 0.17, len * 0.012, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = 'rgba(23,36,46,0.55)';
  ctx.lineWidth = Math.max(1.2, len * 0.016);
  ctx.beginPath();
  ctx.arc(len * 0.47, hgt * 0.08, len * 0.045, 0.4, 2.4);
  ctx.stroke();
  ctx.restore();
}

function drawSky(ctx, state, t) {
  const dayT = 1 - state.dayLeft / DAY_SECONDS; // 0 dawn -> 1 late morning
  const top = mixColor('#2c4a6e', '#4a90c4', dayT);
  const mid = mixColor('#e88a5a', '#a8d4e8', dayT);
  const low = mixColor('#ffd9a0', '#eaf6f2', dayT);
  const grad = ctx.createLinearGradient(0, 0, 0, WATER);
  grad.addColorStop(0, top);
  grad.addColorStop(0.55, mid);
  grad.addColorStop(1, low);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, W, WATER + 2);

  // Sun climbing
  const sunX = lerp(980, 1080, dayT);
  const sunY = lerp(WATER - 66, 118, dayT);
  const glow = ctx.createRadialGradient(sunX, sunY, 8, sunX, sunY, 190);
  glow.addColorStop(0, 'rgba(255,214,120,0.85)');
  glow.addColorStop(1, 'rgba(255,214,120,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(sunX - 200, sunY - 200, 400, 400);
  ctx.fillStyle = '#ffe3a1';
  ctx.beginPath(); ctx.arc(sunX, sunY, 40, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#fff3cf';
  ctx.beginPath(); ctx.arc(sunX, sunY, 31, 0, Math.PI * 2); ctx.fill();

  // Clouds drifting
  ctx.fillStyle = 'rgba(255,244,226,0.75)';
  for (let i = 0; i < 6; i++) {
    const cx = ((i * 263 + t * (6 + i * 2)) % (W + 260)) - 130;
    const cy = 56 + (i % 3) * 52;
    const s = 0.7 + (i % 3) * 0.35;
    ctx.beginPath();
    ctx.ellipse(cx, cy, 74 * s, 20 * s, 0, 0, Math.PI * 2);
    ctx.ellipse(cx + 44 * s, cy + 6, 52 * s, 16 * s, 0, 0, Math.PI * 2);
    ctx.ellipse(cx - 48 * s, cy + 8, 46 * s, 14 * s, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  // Birds
  ctx.strokeStyle = 'rgba(23,36,46,0.65)';
  ctx.lineWidth = 2.4;
  for (let i = 0; i < 5; i++) {
    const bx = ((i * 331 + t * 26) % (W + 160)) - 80;
    const by = 92 + (i % 3) * 38 + Math.sin(t * 2 + i) * 5;
    const flap = Math.sin(t * 7 + i * 1.7) * 6;
    ctx.beginPath();
    ctx.moveTo(bx - 13, by + flap);
    ctx.quadraticCurveTo(bx - 4, by - 5, bx, by);
    ctx.quadraticCurveTo(bx + 4, by - 5, bx + 13, by + flap);
    ctx.stroke();
  }
  // Far mountains + treeline
  ctx.fillStyle = mixColor('#4a5d7e', '#6d93ad', dayT);
  ctx.beginPath();
  ctx.moveTo(0, WATER);
  ctx.lineTo(0, 330); ctx.lineTo(190, 238); ctx.lineTo(360, 322); ctx.lineTo(540, 252);
  ctx.lineTo(760, 336); ctx.lineTo(960, 266); ctx.lineTo(1140, 340); ctx.lineTo(W, 300);
  ctx.lineTo(W, WATER);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = mixColor('#2e5d4f', '#3f7d63', dayT);
  ctx.beginPath();
  ctx.moveTo(0, WATER);
  for (let x = 0; x <= W; x += 64) ctx.lineTo(x, WATER - 34 - 22 * Math.abs(Math.sin(x * 0.011)));
  ctx.lineTo(W, WATER);
  ctx.closePath(); ctx.fill();
}

function drawHouse(ctx, x, y, s, wall, roof) {
  ctx.fillStyle = 'rgba(60,40,26,0.9)';
  ctx.fillRect(x - 4 * s, y, 8 * s, 54 * s);
  ctx.fillRect(x + 52 * s, y, 8 * s, 54 * s);
  ctx.fillStyle = wall;
  ctx.fillRect(x - 14 * s, y - 52 * s, 92 * s, 54 * s);
  ctx.fillStyle = 'rgba(255,214,130,0.95)';
  ctx.fillRect(x + 2 * s, y - 38 * s, 18 * s, 22 * s);
  ctx.fillRect(x + 40 * s, y - 38 * s, 18 * s, 22 * s);
  ctx.fillStyle = roof;
  ctx.beginPath();
  ctx.moveTo(x - 26 * s, y - 50 * s);
  ctx.lineTo(x + 32 * s, y - 96 * s);
  ctx.lineTo(x + 90 * s, y - 50 * s);
  ctx.closePath(); ctx.fill();
}

function drawMarketBoat(ctx, x, y, s, t, hue) {
  const bob = Math.sin(t * 1.3 + x) * 3;
  ctx.save();
  ctx.translate(x, y + bob);
  ctx.scale(s, s);
  // hull
  ctx.fillStyle = '#6b4630';
  ctx.beginPath();
  ctx.moveTo(-86, 0); ctx.lineTo(86, 0); ctx.lineTo(58, 26); ctx.lineTo(-58, 26);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#8a5f40';
  ctx.fillRect(-86, -6, 172, 8);
  // canopy
  ctx.strokeStyle = '#5a3d28';
  ctx.lineWidth = 5;
  ctx.beginPath(); ctx.moveTo(-52, -4); ctx.lineTo(-52, -58); ctx.moveTo(52, -4); ctx.lineTo(52, -58); ctx.stroke();
  ctx.fillStyle = hue;
  ctx.beginPath();
  ctx.moveTo(-72, -56); ctx.quadraticCurveTo(0, -92, 72, -56); ctx.quadraticCurveTo(0, -70, -72, -56);
  ctx.fill();
  // produce piles
  const cols = ['#e85447', '#f2a03d', '#7fbf4d', '#ffd23e', '#c95d9e'];
  for (let i = 0; i < 5; i++) {
    ctx.fillStyle = cols[i];
    ctx.beginPath();
    ctx.arc(-48 + i * 24, -12, 13, Math.PI, 0);
    ctx.fill();
  }
  // seller silhouette + lantern
  ctx.fillStyle = '#3a2c22';
  ctx.beginPath(); ctx.arc(66, -34, 10, 0, Math.PI * 2); ctx.fill();
  ctx.fillRect(58, -26, 16, 24);
  ctx.fillStyle = '#d9b06a';
  ctx.beginPath();
  ctx.moveTo(48, -44); ctx.lineTo(84, -44); ctx.lineTo(66, -58); ctx.closePath(); ctx.fill();
  const flicker = 0.75 + 0.25 * Math.sin(t * 9 + x);
  ctx.fillStyle = `rgba(255,190,80,${0.9 * flicker})`;
  ctx.beginPath(); ctx.arc(-66, -40, 7, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

function drawWater(ctx, state, t) {
  const grad = ctx.createLinearGradient(0, WATER, 0, H);
  grad.addColorStop(0, '#2e8b9a');
  grad.addColorStop(0.25, '#1d6e80');
  grad.addColorStop(1, '#0c3d4e');
  ctx.fillStyle = grad;
  ctx.fillRect(0, WATER, W, H - WATER);

  // Sun glitter path
  ctx.fillStyle = 'rgba(255,220,150,0.35)';
  for (let i = 0; i < 26; i++) {
    const y = WATER + 12 + i * 12;
    const wob = Math.sin(t * 2.4 + i * 1.9) * (10 + i * 1.6);
    const w = 26 + i * 4.5;
    ctx.globalAlpha = 0.32 - i * 0.009;
    ctx.fillRect(1010 + wob - w / 2, y, w, 3.4);
  }
  ctx.globalAlpha = 1;

  // Wave lines
  ctx.strokeStyle = 'rgba(190,235,240,0.28)';
  ctx.lineWidth = 2;
  for (let row = 0; row < 7; row++) {
    const y = WATER + 26 + row * 44;
    ctx.beginPath();
    for (let x = 0; x <= W; x += 32) {
      const yy = y + Math.sin(x * 0.02 + t * 1.8 + row * 1.7) * 3;
      if (x === 0) ctx.moveTo(x, yy); else ctx.lineTo(x, yy);
    }
    ctx.stroke();
  }

  // Zone markers (where the cast can land)
  if ([MODE.aim, MODE.charging].includes(state.mode)) {
    const zones = [[520, 740, 'NEAR'], [740, 980, 'MID-RIVER'], [980, 1180, 'DEEP']];
    zones.forEach(([x1, x2, label], i) => {
      ctx.fillStyle = `rgba(255,210,62,${0.05 + i * 0.035})`;
      ctx.fillRect(x1, WATER + 4, x2 - x1, 54);
      text(ctx, label, (x1 + x2) / 2, WATER + 24, 15, 'rgba(255,246,227,0.75)', 'center', 800);
    });
  }

  // Ambient fish shadows
  for (const s of state.shadows) {
    ctx.save();
    ctx.globalAlpha = 0.3;
    ctx.fillStyle = '#0a2e3d';
    ctx.translate(s.x, s.y + Math.sin(s.phase) * 4);
    ctx.scale(s.vx > 0 ? 1 : -1, 1);
    ctx.beginPath();
    ctx.ellipse(0, 0, s.size, s.size * 0.32, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(-s.size * 0.9, 0);
    ctx.lineTo(-s.size * 1.35, -s.size * 0.4 + Math.sin(s.phase * 2) * 4);
    ctx.lineTo(-s.size * 1.35, s.size * 0.4 + Math.sin(s.phase * 2) * 4);
    ctx.closePath(); ctx.fill();
    ctx.restore();
  }

  // Lily pads + lotus
  const pads = [[560, 668, 34], [640, 706, 26], [1130, 690, 38], [1040, 736, 28], [820, 748, 32]];
  for (const [x, y, r] of pads) {
    ctx.fillStyle = '#2f7d4f';
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.arc(x, y, r, 0.5 + Math.sin(t + x) * 0.05, Math.PI * 2 - 0.5);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.14)';
    ctx.beginPath(); ctx.arc(x - r * 0.3, y - r * 0.3, r * 0.45, 0, Math.PI * 2); ctx.fill();
  }
  ctx.fillStyle = '#f2a7c3';
  for (const [x, y] of [[566, 656], [1136, 678]]) {
    for (let i = -1; i <= 1; i++) {
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(i * 0.55);
      ctx.beginPath();
      ctx.ellipse(0, -11, 7, 13, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    ctx.fillStyle = '#ffd23e';
    ctx.beginPath(); ctx.arc(x, y - 4, 4.5, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#f2a7c3';
  }
}

function drawPlayerBoat(ctx, state, t) {
  const bob = Math.sin(t * 1.6) * 3.5;
  const fight = state.fight;
  const lean = fight ? Math.min(0.16, fight.pull * 0.07) : 0;
  ctx.save();
  ctx.translate(0, bob);

  // Reflection smear
  ctx.fillStyle = 'rgba(20,50,60,0.35)';
  ctx.beginPath();
  ctx.ellipse(272, WATER + 52, 215, 17, 0, 0, Math.PI * 2);
  ctx.fill();

  // Hull
  const hull = ctx.createLinearGradient(0, WATER - 58, 0, WATER + 44);
  hull.addColorStop(0, '#9a6a42');
  hull.addColorStop(1, '#5f3d26');
  ctx.fillStyle = hull;
  ctx.beginPath();
  ctx.moveTo(58, WATER - 52);
  ctx.quadraticCurveTo(70, WATER + 30, 168, WATER + 40);
  ctx.lineTo(392, WATER + 40);
  ctx.quadraticCurveTo(468, WATER + 26, 492, WATER - 60);
  ctx.quadraticCurveTo(300, WATER - 30, 58, WATER - 52);
  ctx.fill();
  ctx.strokeStyle = 'rgba(46,28,16,0.65)';
  ctx.lineWidth = 3;
  for (let i = 0; i < 3; i++) {
    ctx.beginPath();
    ctx.moveTo(84 + i * 8, WATER - 26 + i * 20);
    ctx.quadraticCurveTo(280, WATER - 8 + i * 18, 470 - i * 14, WATER - 34 + i * 18);
    ctx.stroke();
  }
  ctx.fillStyle = '#c98d54';
  ctx.beginPath();
  ctx.moveTo(58, WATER - 52);
  ctx.quadraticCurveTo(300, WATER - 30, 492, WATER - 60);
  ctx.lineTo(486, WATER - 44);
  ctx.quadraticCurveTo(300, WATER - 16, 66, WATER - 38);
  ctx.closePath(); ctx.fill();
  // Painted bow stripe + eye (traditional boat eye for luck)
  ctx.fillStyle = '#1d7a7a';
  ctx.beginPath();
  ctx.moveTo(430, WATER - 48); ctx.lineTo(492, WATER - 60); ctx.lineTo(474, WATER - 18); ctx.lineTo(436, WATER - 16);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#fff6e3';
  ctx.beginPath(); ctx.ellipse(462, WATER - 38, 13, 8, -0.2, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = PALETTE.ink;
  ctx.beginPath(); ctx.arc(464, WATER - 38, 4.4, 0, Math.PI * 2); ctx.fill();

  // Basket + lantern + spare bait bucket
  ctx.fillStyle = '#b98a52';
  ctx.beginPath();
  ctx.moveTo(128, WATER - 44); ctx.lineTo(196, WATER - 44); ctx.lineTo(186, WATER - 4); ctx.lineTo(138, WATER - 4);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(90,60,30,0.7)';
  ctx.lineWidth = 2.4;
  for (let i = 0; i < 4; i++) {
    ctx.beginPath();
    ctx.moveTo(132, WATER - 34 + i * 9);
    ctx.lineTo(192, WATER - 34 + i * 9);
    ctx.stroke();
  }
  if (state.lastCatch || state.catches > 0) {
    drawFish(ctx, SPECIES[1], 162, WATER - 50, 56, 1, -0.25, 1, t * 6);
  }
  const lanternTier = state.tiers.lantern;
  ctx.strokeStyle = '#4a3421';
  ctx.lineWidth = 4;
  ctx.beginPath(); ctx.moveTo(96, WATER - 40); ctx.lineTo(96, WATER - 118); ctx.stroke();
  const glowR = 26 + lanternTier * 22;
  const glow = ctx.createRadialGradient(96, WATER - 128, 2, 96, WATER - 128, glowR + 26);
  glow.addColorStop(0, 'rgba(255,196,86,0.75)');
  glow.addColorStop(1, 'rgba(255,196,86,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(96 - glowR - 30, WATER - 128 - glowR - 30, (glowR + 30) * 2, (glowR + 30) * 2);
  ctx.fillStyle = '#e85447';
  rr(ctx, 84, WATER - 146, 24, 34, 9); ctx.fill();
  ctx.fillStyle = '#ffd98a';
  rr(ctx, 89, WATER - 140, 14, 22, 6); ctx.fill();

  // Fisher (chibi): legs, shirt, head, caping hat, arms to the rod
  const fx = 318;
  const fy = WATER - 44;
  ctx.save();
  ctx.translate(fx, fy);
  ctx.rotate(lean);
  ctx.fillStyle = '#33566e'; // trousers, seated
  ctx.beginPath();
  ctx.moveTo(-26, 2); ctx.lineTo(30, 2); ctx.lineTo(52, -14); ctx.lineTo(20, -30); ctx.lineTo(-18, -28);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#f2b13d'; // shirt
  rr(ctx, -27, -92, 56, 68, 17); ctx.fill();
  ctx.fillStyle = '#d9932c';
  rr(ctx, -27, -44, 56, 12, 6); ctx.fill();
  ctx.fillStyle = '#f6c48a'; // head
  ctx.beginPath(); ctx.arc(2, -116, 30, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#2b2118'; // hair fringe
  ctx.beginPath(); ctx.arc(2, -124, 30, Math.PI * 1.02, Math.PI * 1.98); ctx.fill();
  // caping (conical hat)
  ctx.fillStyle = '#e3c07a';
  ctx.beginPath();
  ctx.moveTo(-52, -128); ctx.lineTo(56, -128); ctx.lineTo(2, -166);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(150,110,50,0.8)';
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(-52, -128); ctx.lineTo(56, -128); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(2, -166); ctx.lineTo(-26, -128); ctx.moveTo(2, -166); ctx.lineTo(30, -128); ctx.stroke();
  // face
  ctx.fillStyle = PALETTE.ink;
  const blink = Math.sin(t * 0.9) > 0.985;
  if (blink) {
    ctx.fillRect(8, -117, 11, 2.6);
  } else {
    ctx.beginPath(); ctx.arc(14, -116, 3.6, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.beginPath(); ctx.arc(15.4, -117.4, 1.3, 0, Math.PI * 2); ctx.fill();
  }
  ctx.strokeStyle = PALETTE.ink;
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  if (state.mode === MODE.caught) ctx.arc(16, -102, 8, 0.15, Math.PI - 0.4);
  else if (fight && fight.tension > 62) { ctx.moveTo(10, -101); ctx.lineTo(24, -104); }
  else ctx.arc(15, -104, 7, 0.3, Math.PI - 0.7);
  ctx.stroke();
  ctx.fillStyle = 'rgba(240,130,110,0.55)';
  ctx.beginPath(); ctx.arc(24, -106, 6, 0, Math.PI * 2); ctx.fill();
  // arms reaching to rod grip
  ctx.strokeStyle = '#f6c48a';
  ctx.lineCap = 'round';
  ctx.lineWidth = 15;
  ctx.beginPath(); ctx.moveTo(18, -78); ctx.lineTo(58, -64); ctx.stroke();
  ctx.lineWidth = 13;
  ctx.beginPath(); ctx.moveTo(12, -62); ctx.lineTo(44, -48); ctx.stroke();
  ctx.restore();

  // Rod: bends with tension / charge
  const gripX = fx + 52;
  const gripY = fy - 62;
  let tipX = 408;
  let tipY = 318;
  let bend = 0;
  if (state.mode === MODE.charging) bend = state.power * 0.5;
  if (fight) bend = 14 + fight.tension * 0.75 + fight.pull * 9;
  if (state.mode === MODE.bite) bend = 34;
  tipX += bend * 0.32;
  tipY += bend * 0.55;
  ctx.strokeStyle = '#7a5230';
  ctx.lineWidth = 6;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(gripX - 26, gripY + 20);
  ctx.quadraticCurveTo(gripX + 44, gripY - 66 + bend * 0.24, tipX, tipY);
  ctx.stroke();
  ctx.strokeStyle = '#a97a48';
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.moveTo(gripX - 26, gripY + 20);
  ctx.quadraticCurveTo(gripX + 44, gripY - 66 + bend * 0.24, tipX, tipY);
  ctx.stroke();
  // reel
  ctx.fillStyle = '#c94f42';
  ctx.beginPath(); ctx.arc(gripX + 8, gripY + 8, 11, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#f2d492';
  ctx.beginPath(); ctx.arc(gripX + 8, gripY + 8, 5, 0, Math.PI * 2); ctx.fill();

  ctx.restore();
  return { tipX, tipY: tipY + bob };
}

function drawLineAndFish(ctx, state, t, tip) {
  const b = state.bobber;
  const fight = state.fight;
  ctx.lineCap = 'round';
  if ([MODE.flying, MODE.waiting, MODE.bite].includes(state.mode)) {
    ctx.strokeStyle = 'rgba(255,250,235,0.85)';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(tip.tipX, tip.tipY);
    const sag = state.mode === MODE.flying ? 8 : 46;
    ctx.quadraticCurveTo((tip.tipX + b.x) / 2, Math.max(tip.tipY, b.y) + sag * 0.4, b.x, b.y);
    ctx.stroke();
    // bobber
    const dipY = b.dip * 9 + Math.sin(t * 3.2) * 2.4;
    ctx.fillStyle = '#e85447';
    ctx.beginPath(); ctx.arc(b.x, b.y + dipY, 9, Math.PI, 0); ctx.fill();
    ctx.fillStyle = '#fff6e3';
    ctx.beginPath(); ctx.arc(b.x, b.y + dipY, 9, 0, Math.PI); ctx.fill();
    ctx.fillStyle = '#ffd23e';
    ctx.fillRect(b.x - 2, b.y + dipY - 17, 4, 9);
    if (state.mode === MODE.bite) {
      const pulse = 1 + Math.sin(t * 16) * 0.16;
      ctx.save();
      ctx.translate(b.x + 26, b.y - 52);
      ctx.scale(pulse, pulse);
      ctx.fillStyle = PALETTE.coral;
      ctx.beginPath(); ctx.arc(0, 0, 21, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#fff';
      text(ctx, '!', 0, 1, 30, '#fff', 'center', 900);
      ctx.restore();
    }
    if (state.mode === MODE.waiting && state.wait) {
      // The interested fish circling in
      const wait = state.wait;
      const k = Math.min(1, wait.t / Math.max(0.1, wait.biteAt));
      const fx = lerp(wait.approachFrom, b.x, k * k) + Math.sin(t * 2.2) * 14;
      drawFish(ctx, wait.species, fx, WATER + 74 + Math.sin(t * 1.8) * 10, 92, fx < b.x ? 1 : -1, 0, 0.5, t * 9);
    }
  }
  if (fight) {
    const fx = fight.fishX;
    const fy = fight.fishY;
    const size = 92 + fight.species.strength * 62;
    const dir = fight.jumping > 0 ? -1 : (Math.sin(fight.t * 1.4) > 0 ? -1 : 1);
    const angle = fight.jumping > 0 ? -0.7 + (0.85 - fight.jumping) * 1.5 : Math.sin(fight.t * 2.4) * 0.16;
    if (fy > WATER + 16) {
      drawFish(ctx, fight.species, fx, fy, size, dir, angle, 0.88, t * 13);
    } else {
      drawFish(ctx, fight.species, fx, fy, size, dir, angle, 1, t * 16);
    }
    ctx.strokeStyle = fight.tension > 70 ? 'rgba(255,122,89,0.95)' : 'rgba(255,250,235,0.9)';
    ctx.lineWidth = fight.tension > 70 ? 2.6 : 1.9;
    ctx.beginPath();
    ctx.moveTo(tip.tipX, tip.tipY);
    const sag = Math.max(0, 30 - fight.tension * 0.4);
    ctx.quadraticCurveTo((tip.tipX + fx) / 2, Math.min(fy, WATER) - 30 + sag, fx + dir * size * 0.46, fy - 4);
    ctx.stroke();
    if (fight.jumping > 0) {
      ctx.save();
      ctx.translate(fx, Math.max(150, fy - 92));
      ctx.fillStyle = PALETTE.coral;
      rr(ctx, -128, -24, 256, 46, 14); ctx.fill();
      text(ctx, 'IT LEAPS — EASE OFF!', 0, 0, 19, '#fff', 'center', 900);
      ctx.restore();
    }
  }
  // Ripples, splashes, floaters
  for (const r of state.ripples) {
    ctx.strokeStyle = `rgba(210,245,250,${Math.max(0, r.a)})`;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.ellipse(r.x, r.y, r.r, r.r * 0.3, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.fillStyle = 'rgba(230,250,252,0.92)';
  for (const p of state.splashes) {
    ctx.beginPath();
    ctx.arc(p.x, p.y, 3.2, 0, Math.PI * 2);
    ctx.fill();
  }
  for (const f of state.floaters) {
    ctx.globalAlpha = Math.min(1, f.life);
    text(ctx, f.text, f.x, f.y, 34, f.color, 'center', 900);
    ctx.globalAlpha = 1;
  }
}

function meter(ctx, x, y, w, h, frac, color, label, dangerFrom = 0.78) {
  ctx.fillStyle = 'rgba(10,32,42,0.72)';
  rr(ctx, x - 8, y - 26, w + 16, h + 40, 12); ctx.fill();
  text(ctx, label, x, y - 12, 15, PALETTE.paper, 'left', 800);
  ctx.fillStyle = 'rgba(255,246,227,0.2)';
  rr(ctx, x, y, w, h, h / 2); ctx.fill();
  const f = Math.max(0, Math.min(1, frac));
  ctx.fillStyle = f >= dangerFrom ? PALETTE.coral : color;
  if (f > 0.01) { rr(ctx, x, y, Math.max(h, w * f), h, h / 2); ctx.fill(); }
  ctx.fillStyle = 'rgba(255,122,89,0.85)';
  ctx.fillRect(x + w * dangerFrom, y - 3, 3, h + 6);
}

function drawHud(ctx, state, t) {
  // Top bar
  ctx.fillStyle = 'rgba(10,32,42,0.66)';
  rr(ctx, 18, 16, W - 36, 58, 16); ctx.fill();
  // coin
  ctx.fillStyle = '#ffd23e';
  ctx.beginPath(); ctx.arc(52, 45, 17, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#e8a91e';
  ctx.beginPath(); ctx.arc(52, 45, 12.5, 0, Math.PI * 2); ctx.fill();
  text(ctx, 'Rp', 52, 46, 14, '#7a5200', 'center', 900);
  text(ctx, `${state.coins}`, 80, 45, 30, PALETTE.paper, 'left', 900);
  text(ctx, `goal ${DAY_GOAL_COINS}`, 80 + String(state.coins).length * 19 + 14, 48, 16, 'rgba(255,246,227,0.7)', 'left', 700);

  const logged = state.log.filter((e) => e.count > 0).length;
  text(ctx, `🐟 ${state.catches} caught · ${logged}/13 species`, 330, 45, 20, PALETTE.paper, 'left', 800);
  if (state.combo >= 2) {
    const pulse = 1 + Math.sin(t * 8) * 0.05;
    ctx.save();
    ctx.translate(700, 45);
    ctx.scale(pulse, pulse);
    text(ctx, `🔥 PERFECT x${state.combo}`, 0, 0, 21, PALETTE.gold, 'center', 900);
    ctx.restore();
  }
  // Day clock
  const mins = Math.floor(state.dayLeft / 60);
  const secs = Math.floor(state.dayLeft % 60);
  const clockColor = state.dayLeft < 30 ? PALETTE.coral : PALETTE.paper;
  text(ctx, `☀ ${mins}:${String(secs).padStart(2, '0')}`, W - 196, 45, 27, clockColor, 'right', 900);
  ctx.fillStyle = 'rgba(255,246,227,0.2)';
  rr(ctx, W - 182, 36, 140, 16, 8); ctx.fill();
  ctx.fillStyle = state.dayLeft < 30 ? PALETTE.coral : PALETTE.gold;
  const frac = state.dayLeft / DAY_SECONDS;
  if (frac > 0.01) { rr(ctx, W - 182, 36, Math.max(16, 140 * frac), 16, 8); ctx.fill(); }

  // Message toast
  if (state.messageT > 0 && state.message) {
    ctx.globalAlpha = Math.min(1, state.messageT);
    ctx.font = `900 30px ${FONT}`;
    const w = ctx.measureText(state.message).width + 52;
    ctx.fillStyle = 'rgba(10,32,42,0.78)';
    rr(ctx, W / 2 - w / 2, 92, w, 52, 16); ctx.fill();
    text(ctx, state.message, W / 2, 119, 30, PALETTE.gold, 'center', 900);
    ctx.globalAlpha = 1;
  }

  // Bottom hint bar
  const hints = {
    [MODE.title]: 'SPACE / CLICK — start the day · L — fish log · M — mute · F — fullscreen',
    [MODE.aim]: 'HOLD SPACE — charge cast · ←/→ — nudge aim · S — stall shop · L — log',
    [MODE.charging]: 'RELEASE — cast!  Farther = bigger, rarer fish',
    [MODE.flying]: '…',
    [MODE.waiting]: 'Wait for the bobber to plunge… striking early scares it off',
    [MODE.bite]: 'NOW! SPACE / CLICK — set the hook!',
    [MODE.fight]: 'HOLD — reel in · RELEASE — ease the line when it surges or leaps',
    [MODE.caught]: 'SPACE — sell it · S — shop · L — log',
    [MODE.shop]: '1–4 — buy upgrade · SPACE / ESC — back to fishing',
    [MODE.log]: 'SPACE / ESC — back',
    [MODE.dayend]: 'SPACE — fish another day',
  };
  ctx.fillStyle = 'rgba(10,32,42,0.66)';
  rr(ctx, W / 2 - 430, H - 52, 860, 40, 14); ctx.fill();
  text(ctx, hints[state.mode] || '', W / 2, H - 31, 19, PALETTE.paper, 'center', 800);

  if (state.mode === MODE.charging || state.mode === MODE.aim) {
    meter(ctx, 470, 168, 340, 22, state.power / 100, '#5ad08a', 'CAST POWER', 2);
    text(ctx, 'NEAR', 470, 208, 14, 'rgba(255,246,227,0.8)', 'left', 800);
    text(ctx, 'DEEP →', 810, 208, 14, PALETTE.gold, 'right', 800);
  }
  if (state.mode === MODE.fight && state.fight) {
    const fight = state.fight;
    meter(ctx, 470, 182, 340, 20, fight.tension / 100, '#5ab0e8', 'LINE TENSION — ease off in the red!');
    meter(ctx, 470, 238, 340, 16, 1 - fight.distance / 95, '#5ad08a', `REELING IN — ${Math.max(0, fight.distance).toFixed(0)} m of line out`, 2);
    if (fight.slack > 0.7) {
      text(ctx, '⚠ TOO MUCH SLACK — it will throw the hook!', W / 2, 292, 21, PALETTE.coral, 'center', 900);
    }
  }
  if (state.paused) {
    ctx.fillStyle = 'rgba(8,24,32,0.55)';
    ctx.fillRect(0, 0, W, H);
    text(ctx, 'PAUSED', W / 2, H / 2 - 16, 54, PALETTE.paper, 'center', 900);
    text(ctx, 'P / ESC — resume', W / 2, H / 2 + 34, 22, PALETTE.paper, 'center', 700);
  }
}

function panel(ctx, x, y, w, h) {
  ctx.fillStyle = 'rgba(9,34,44,0.92)';
  rr(ctx, x, y, w, h, 24); ctx.fill();
  ctx.strokeStyle = 'rgba(255,210,62,0.75)';
  ctx.lineWidth = 3;
  rr(ctx, x, y, w, h, 24); ctx.stroke();
}

function drawTitle(ctx, state, t) {
  ctx.fillStyle = 'rgba(8,26,36,0.34)';
  ctx.fillRect(0, 0, W, H);
  panel(ctx, 300, 96, 680, 430);
  text(ctx, 'PASAR APUNG', W / 2, 168, 72, PALETTE.gold, 'center', 900);
  text(ctx, 'Night Market Fishing', W / 2, 220, 34, PALETTE.paper, 'center', 800);
  text(ctx, 'Dawn on the river. One boat, one rod, thirteen species —', W / 2, 272, 21, 'rgba(255,246,227,0.92)', 'center', 600);
  text(ctx, 'and the golden Arwana of the Kapuas somewhere in the deep.', W / 2, 300, 21, 'rgba(255,246,227,0.92)', 'center', 600);
  const rows = [
    ['🎣  HOLD + RELEASE', 'charge and cast — farther reaches rarer fish'],
    ['❗  PRESS ON THE BITE', 'fast hands = PERFECT hook + combo bonus'],
    ['🌀  HOLD / EASE', 'reel against its pattern; ease when it leaps'],
    ['🛶  SELL + UPGRADE', 'rod, line, bait and lantern at the stall (S)'],
  ];
  rows.forEach(([a, b], i) => {
    text(ctx, a, 372, 352 + i * 40, 20, PALETTE.gold, 'left', 900);
    text(ctx, b, 372 + 252, 352 + i * 40, 19, PALETTE.paper, 'left', 600);
  });
  const pulse = 1 + Math.sin(t * 4.4) * 0.035;
  ctx.save();
  ctx.translate(W / 2, 548);
  ctx.scale(pulse, pulse);
  ctx.fillStyle = PALETTE.coral;
  rr(ctx, -190, -30, 380, 60, 18); ctx.fill();
  text(ctx, '▶  START FISHING', 0, 1, 27, '#fff', 'center', 900);
  ctx.restore();
  text(ctx, `Earn ${DAY_GOAL_COINS} coins before the boats go home · best day is saved`, W / 2, 606, 18, 'rgba(255,246,227,0.85)', 'center', 700);
}

function drawCaught(ctx, state, t) {
  const c = state.lastCatch;
  if (!c) return;
  const species = c.species;
  panel(ctx, 742, 118, 452, 392);
  text(ctx, c.perfect ? 'PERFECT CATCH!' : 'CAUGHT!', 968, 158, 30, PALETTE.gold, 'center', 900);
  // water tank backdrop for the fish
  const grad = ctx.createLinearGradient(0, 190, 0, 330);
  grad.addColorStop(0, '#2e8b9a');
  grad.addColorStop(1, '#0e4d5c');
  ctx.fillStyle = grad;
  rr(ctx, 772, 188, 392, 148, 16); ctx.fill();
  const size = 190 + species.strength * 70;
  drawFish(ctx, species, 968, 262 + Math.sin(t * 2.6) * 6, size, 1, Math.sin(t * 2.6) * 0.06, 1, t * 10);
  text(ctx, species.name, 968, 366, 36, PALETTE.paper, 'center', 900);
  text(ctx, species.latin, 968, 398, 18, 'rgba(255,246,227,0.72)', 'center', 600);
  ctx.fillStyle = RARITY_COLORS[species.rarity];
  rr(ctx, 888, 416, 160, 34, 17); ctx.fill();
  text(ctx, RARITY_NAMES[species.rarity], 968, 434, 19, PALETTE.ink, 'center', 900);
  if (c.isNew) {
    ctx.save();
    ctx.translate(1112, 214);
    ctx.rotate(0.24);
    ctx.fillStyle = PALETTE.coral;
    rr(ctx, -62, -21, 124, 42, 12); ctx.fill();
    text(ctx, 'NEW!', 0, 1, 25, '#fff', 'center', 900);
    ctx.restore();
  }
  text(ctx, `${c.weight.toFixed(2)} kg`, 852, 478, 27, PALETTE.paper, 'center', 900);
  text(ctx, `sells for ${c.value} coins`, 1064, 478, 24, PALETTE.gold, 'center', 900);
}

function drawShop(ctx, state, t) {
  ctx.fillStyle = 'rgba(8,26,36,0.45)';
  ctx.fillRect(0, 0, W, H);
  panel(ctx, 190, 104, 900, 540);
  text(ctx, '🛶  STALL OF BU SARI — GEAR & BAIT', W / 2, 152, 34, PALETTE.gold, 'center', 900);
  text(ctx, `You have ${state.coins} coins · press 1–4 to buy`, W / 2, 190, 21, PALETTE.paper, 'center', 700);
  UPGRADES.forEach((upgrade, i) => {
    const x = 232 + (i % 2) * 436;
    const y = 222 + Math.floor(i / 2) * 196;
    const tierNow = state.tiers[upgrade.id];
    const maxed = tierNow >= 3;
    const cost = maxed ? null : upgrade.costs[tierNow];
    const afford = !maxed && state.coins >= cost;
    ctx.fillStyle = afford ? 'rgba(29,122,122,0.85)' : 'rgba(255,246,227,0.1)';
    rr(ctx, x, y, 404, 172, 18); ctx.fill();
    ctx.strokeStyle = afford ? PALETTE.gold : 'rgba(255,246,227,0.3)';
    ctx.lineWidth = 2.6;
    rr(ctx, x, y, 404, 172, 18); ctx.stroke();
    text(ctx, `${i + 1}`, x + 34, y + 40, 34, PALETTE.gold, 'center', 900);
    text(ctx, upgrade.name, x + 66, y + 40, 28, PALETTE.paper, 'left', 900);
    text(ctx, upgrade.blurb, x + 66, y + 76, 18, 'rgba(255,246,227,0.85)', 'left', 600);
    for (let p = 0; p < 3; p++) {
      ctx.fillStyle = p < tierNow ? PALETTE.gold : 'rgba(255,246,227,0.25)';
      ctx.beginPath();
      ctx.arc(x + 78 + p * 34, y + 118, 11, 0, Math.PI * 2);
      ctx.fill();
    }
    text(ctx, maxed ? 'BEST ON THE RIVER' : `${cost} coins`,
      x + 380, y + 118, 24, maxed ? '#7fd08a' : afford ? PALETTE.gold : PALETTE.coral, 'right', 900);
  });
  text(ctx, state.shopNote || '', W / 2, 618, 21, PALETTE.paper, 'center', 800);
}

function drawLog(ctx, state) {
  ctx.fillStyle = 'rgba(8,26,36,0.5)';
  ctx.fillRect(0, 0, W, H);
  panel(ctx, 110, 78, 1060, 614);
  const logged = state.log.filter((e) => e.count > 0).length;
  text(ctx, `📖  RIVER LOG — ${logged}/13 SPECIES`, W / 2, 124, 34, PALETTE.gold, 'center', 900);
  SPECIES.forEach((species, i) => {
    const col = i % 5;
    const row = Math.floor(i / 5);
    const x = 142 + col * 204;
    const y = 156 + row * 172;
    const entry = state.log[i];
    const known = entry.count > 0;
    ctx.fillStyle = known ? 'rgba(29,122,122,0.75)' : 'rgba(255,246,227,0.07)';
    rr(ctx, x, y, 188, 154, 16); ctx.fill();
    if (known) {
      drawFish(ctx, species, x + 94, y + 52, 128, 1, 0, 1, 2);
      text(ctx, species.name, x + 94, y + 102, 17, PALETTE.paper, 'center', 900);
      text(ctx, `x${entry.count} · best ${entry.best.toFixed(2)} kg`, x + 94, y + 128, 15, 'rgba(255,246,227,0.85)', 'center', 700);
      ctx.fillStyle = RARITY_COLORS[species.rarity];
      ctx.beginPath(); ctx.arc(x + 168, y + 20, 8, 0, Math.PI * 2); ctx.fill();
    } else {
      ctx.fillStyle = 'rgba(10,32,42,0.8)';
      ctx.beginPath();
      ctx.ellipse(x + 94, y + 52, 52, 18, 0, 0, Math.PI * 2);
      ctx.fill();
      text(ctx, '???', x + 94, y + 102, 20, 'rgba(255,246,227,0.55)', 'center', 900);
      text(ctx, ['near bank', 'mid-river', 'deep channel'][species.zone], x + 94, y + 128, 15, 'rgba(255,246,227,0.55)', 'center', 700);
    }
  });
  text(ctx, 'The golden legend circles only a lantern boat on a perfect-hook streak…', W / 2, 668, 18, 'rgba(255,246,227,0.8)', 'center', 700);
}

function drawDayEnd(ctx, state, best) {
  ctx.fillStyle = 'rgba(8,26,36,0.5)';
  ctx.fillRect(0, 0, W, H);
  panel(ctx, 330, 120, 620, 500);
  const won = state.earned >= DAY_GOAL_COINS;
  const logged = state.log.filter((e) => e.count > 0).length;
  text(ctx, won ? '🌅  A GOLDEN DAY!' : '🌇  THE BOATS GO HOME', W / 2, 184, 42, PALETTE.gold, 'center', 900);
  text(ctx, won ? 'Bu Sari buys your whole basket and then some.'
    : `The market packs up. ${DAY_GOAL_COINS} coins was the dream — tomorrow, then.`,
  W / 2, 232, 20, PALETTE.paper, 'center', 700);
  const rows = [
    ['Coins earned', `${state.earned}`],
    ['Fish caught', `${state.catches} of ${state.casts} casts`],
    ['Species logged', `${logged} / 13`],
    ['Best perfect streak', `x${state.bestCombo}`],
    ['Got away', `${state.escapes}`],
    ['Best day ever', `${Math.max(best, state.earned)} coins`],
  ];
  rows.forEach(([a, b], i) => {
    text(ctx, a, 430, 292 + i * 46, 23, 'rgba(255,246,227,0.85)', 'left', 700);
    text(ctx, b, 850, 292 + i * 46, 25, PALETTE.paper, 'right', 900);
  });
  ctx.fillStyle = PALETTE.coral;
  rr(ctx, W / 2 - 180, 548, 360, 56, 16); ctx.fill();
  text(ctx, '▶  FISH ANOTHER DAY', W / 2, 577, 25, '#fff', 'center', 900);
}

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  let viewW = W;
  let viewH = H;
  function resize() {
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    viewW = window.innerWidth;
    viewH = window.innerHeight;
    canvas.width = Math.round(viewW * dpr);
    canvas.height = Math.round(viewH * dpr);
    canvas.style.width = `${viewW}px`;
    canvas.style.height = `${viewH}px`;
  }
  window.addEventListener('resize', resize);
  resize();

  function draw(world, best = 0) {
    const state = world.state;
    const t = performance.now() / 1000;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const scale = Math.min(viewW / W, viewH / H);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.fillStyle = '#0e2a33';
    ctx.fillRect(0, 0, viewW, viewH);
    ctx.translate((viewW - W * scale) / 2, (viewH - H * scale) / 2);
    ctx.scale(scale, scale);
    ctx.beginPath();
    ctx.rect(0, 0, W, H);
    ctx.clip();

    drawSky(ctx, state, t);
    drawHouse(ctx, 40, WATER - 26, 0.95, '#c9a06a', '#7a4a34');
    drawHouse(ctx, 1090, WATER - 20, 0.8, '#b98d5f', '#6e4230');
    drawHouse(ctx, 930, WATER - 34, 0.62, '#d4af77', '#84543a');
    drawMarketBoat(ctx, 700, WATER - 30, 0.85, t, '#c94f42');
    drawMarketBoat(ctx, 1020, WATER - 18, 0.68, t + 2, '#1d7a7a');
    drawMarketBoat(ctx, 545, WATER - 12, 0.6, t + 4, '#e8a13d');
    drawWater(ctx, state, t);
    const tip = drawPlayerBoat(ctx, state, t);
    drawLineAndFish(ctx, state, t, tip);

    // Foreground reeds
    ctx.strokeStyle = 'rgba(24,74,52,0.9)';
    ctx.lineCap = 'round';
    for (let i = 0; i < 16; i++) {
      const x = 12 + i * 26 + (i % 3) * 7;
      const sway = Math.sin(t * 1.4 + i) * 7;
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(x, H);
      ctx.quadraticCurveTo(x + sway * 0.4, H - 90, x + sway, H - 150 - (i % 4) * 26);
      ctx.stroke();
    }
    for (let i = 0; i < 10; i++) {
      const x = W - 14 - i * 24;
      const sway = Math.sin(t * 1.3 + i * 2) * 6;
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(x, H);
      ctx.quadraticCurveTo(x + sway * 0.4, H - 70, x + sway, H - 120 - (i % 3) * 24);
      ctx.stroke();
    }

    drawHud(ctx, state, t);
    if (state.mode === MODE.title) drawTitle(ctx, state, t);
    if (state.mode === MODE.caught) drawCaught(ctx, state, t);
    if (state.mode === MODE.shop) drawShop(ctx, state, t);
    if (state.mode === MODE.log) drawLog(ctx, state);
    if (state.mode === MODE.dayend) drawDayEnd(ctx, state, best);
  }

  return { draw, resize };
}
