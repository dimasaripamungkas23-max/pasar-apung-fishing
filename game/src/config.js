// Pasar Apung — every tuning number, species and upgrade in one place.
// The playfield is a fixed 1280x800 logical canvas; the renderer scales it
// to the window, so no rule below depends on the screen size.

export const FIELD = { width: 1280, height: 800, waterY: 470 };
export const STEP = 1 / 60;

/** One market day: four minutes from first light to the boats going home. */
export const DAY_SECONDS = 240;
/** Coins that make the day a triumph (the day still ends on the clock). */
export const DAY_GOAL_COINS = 900;

export const CAST = {
  minPower: 12,
  chargeRate: 95, // power points per second while held
  nearX: 520, // bobber landing band, left edge
  farX: 1180, // bobber landing band, right edge
  flightTime: 0.85,
};

export const FIGHT = {
  startDistance: 62, // metres of line out when the hook sets (0 = in the boat)
  reelSpeed: 12.5, // metres per second at rod tier 0
  tensionRise: 38, // per second while reeling against a pulling fish
  tensionFall: 46, // per second while the line is eased
  snapAt: 100,
  escapeSlackSeconds: 2.2, // total slack time a surging fish needs to throw the hook
};

/**
 * Thirteen Nusantara river species. `zone` is where they bite (0 near bank,
 * 1 mid-river, 2 deep channel); `pattern` is how they fight:
 * steady (even pull), darter (sideways bursts), sinker (dives, heavy),
 * jumper (leaps — ease the line or the tension spikes), sleeper (still,
 * then one huge surge), royal (all of it, faster).
 */
export const SPECIES = [
  { id: 'sepat',   name: 'Ikan Sepat',      latin: 'Trichogaster trichopterus', zone: 0, rarity: 0, weight: [0.05, 0.3],  value: 8,   strength: 0.45, pattern: 'steady',  shape: 'flat',    body: '#7fb6c9', belly: '#dceef2', fin: '#4a86a0', marks: 'stripes' },
  { id: 'tawes',   name: 'Ikan Tawes',      latin: 'Barbonymus gonionotus',     zone: 0, rarity: 0, weight: [0.2, 0.9],   value: 14,  strength: 0.6,  pattern: 'steady',  shape: 'round',   body: '#c9d4c5', belly: '#f2f4e8', fin: '#8fa583', marks: 'scales' },
  { id: 'nila',    name: 'Ikan Nila',       latin: 'Oreochromis niloticus',     zone: 0, rarity: 0, weight: [0.3, 1.4],   value: 18,  strength: 0.7,  pattern: 'darter',  shape: 'round',   body: '#8d9bb5', belly: '#d7dde8', fin: '#5d6c8a', marks: 'stripes' },
  { id: 'lele',    name: 'Lele Dumbo',      latin: 'Clarias gariepinus',        zone: 0, rarity: 1, weight: [0.8, 3.2],   value: 30,  strength: 0.95, pattern: 'sleeper', shape: 'catfish', body: '#5b5f6e', belly: '#a8abb5', fin: '#3d404c', marks: 'none' },
  { id: 'gabus',   name: 'Ikan Gabus',      latin: 'Channa striata',            zone: 1, rarity: 1, weight: [0.6, 2.6],   value: 38,  strength: 1.05, pattern: 'darter',  shape: 'long',    body: '#6e7f5e', belly: '#cfd6bd', fin: '#48563c', marks: 'blotches' },
  { id: 'mas',     name: 'Ikan Mas',        latin: 'Cyprinus carpio',           zone: 1, rarity: 1, weight: [0.5, 2.2],   value: 42,  strength: 0.9,  pattern: 'jumper',  shape: 'round',   body: '#e0a458', belly: '#f7ddae', fin: '#b97c33', marks: 'scales' },
  { id: 'gurame',  name: 'Ikan Gurame',     latin: 'Osphronemus goramy',        zone: 1, rarity: 1, weight: [0.7, 3.0],   value: 55,  strength: 1.0,  pattern: 'sinker',  shape: 'flat',    body: '#9a8a6d', belly: '#e3d8bf', fin: '#6f6249', marks: 'stripes' },
  { id: 'patin',   name: 'Ikan Patin',      latin: 'Pangasianodon hypophthalmus', zone: 1, rarity: 2, weight: [1.2, 5.0], value: 70,  strength: 1.2,  pattern: 'sinker',  shape: 'catfish', body: '#aebfd0', belly: '#eef3f7', fin: '#7d93a8', marks: 'none' },
  { id: 'baung',   name: 'Ikan Baung',      latin: 'Hemibagrus nemurus',        zone: 2, rarity: 2, weight: [1.0, 4.4],   value: 70,  strength: 1.3,  pattern: 'sleeper', shape: 'catfish', body: '#7a6a55', belly: '#cbbc9e', fin: '#55483a', marks: 'blotches' },
  { id: 'belida',  name: 'Ikan Belida',     latin: 'Chitala lopis',             zone: 2, rarity: 2, weight: [0.9, 3.6],   value: 86, strength: 1.25, pattern: 'jumper',  shape: 'flat',    body: '#b9c4c9', belly: '#f0f4f4', fin: '#84969e', marks: 'spots' },
  { id: 'arwana',  name: 'Arwana Silver',   latin: 'Osteoglossum bicirrhosum',  zone: 2, rarity: 3, weight: [1.5, 5.5],   value: 145, strength: 1.5,  pattern: 'jumper',  shape: 'long',    body: '#cfd8dc', belly: '#ffffff', fin: '#93a7ae', marks: 'scales' },
  { id: 'toman',   name: 'Ikan Toman',      latin: 'Channa micropeltes',        zone: 2, rarity: 3, weight: [2.5, 8.0],   value: 175, strength: 1.7,  pattern: 'darter',  shape: 'long',    body: '#4e6e7e', belly: '#c7d8de', fin: '#d96f4e', marks: 'blotches' },
  { id: 'legenda', name: 'Arwana Emas Kapuas', latin: 'Scleropages formosus',   zone: 2, rarity: 4, weight: [3.0, 7.0],   value: 500, strength: 1.9,  pattern: 'royal',   shape: 'long',    body: '#e8b93e', belly: '#ffe9a8', fin: '#c08a1e', marks: 'scales' },
];

export const RARITY_NAMES = ['Common', 'Uncommon', 'Rare', 'Epic', 'LEGEND'];
export const RARITY_COLORS = ['#b8c4c9', '#7fd08a', '#5ab0e8', '#c07fe8', '#ffd23e'];

/** Four stall upgrades, three tiers each. Costs are in coins. */
export const UPGRADES = [
  { id: 'rod',     name: 'Bamboo Rod',    icon: 'rod',     blurb: 'Reel faster, tire fish sooner', costs: [60, 140, 300] },
  { id: 'line',    name: 'Silk Line',     icon: 'line',    blurb: 'Line holds far more tension',   costs: [50, 120, 260] },
  { id: 'bait',    name: 'River Bait',    icon: 'bait',    blurb: 'Rarer fish come to the hook',   costs: [70, 160, 340] },
  { id: 'lantern', name: 'Boat Lantern',  icon: 'lantern', blurb: 'Bites come fast; legends notice', costs: [80, 180, 380] },
];

export const PALETTE = {
  ink: '#17242e',
  paper: '#fff6e3',
  gold: '#ffd23e',
  coral: '#ff7a59',
  teal: '#1d7a7a',
  deepTeal: '#0e4d5c',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';
export const BEST_KEY = 'pasar-apung.best';
