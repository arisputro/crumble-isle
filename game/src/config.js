// SKYFORGE — every tuning number and every block in one place.
// Tiles are the unit of length, seconds the unit of time. The world is a side-on
// slice of the Shattered Realms: five floating islands over an open Void.

/** Fixed simulation step, in seconds. */
export const STEP = 1 / 60;
/** The drawing surface; scaled to the window by CSS. */
export const VIEW = { width: 1280, height: 720 };
/** One tile on screen, in pixels. */
export const TILE = 28;
/** The world, in tiles. */
export const WORLD = { width: 240, height: 150 };

export const AIR = 0;
export const MOSS = 1;
export const STONE = 2;
export const BASALT = 3;
export const FROST = 4;
export const ASH = 5;
export const GLASS = 6;
export const AETHER = 7;
export const EMBER = 8;
export const RUNE = 9;
export const CORE = 10;

/**
 * Each block: name, palette (face, top light, bottom shadow, grain), hardness in
 * seconds, whether it is solid, whether it falls with gravity, whether it glows,
 * and what the player carries away when it breaks (null: nothing).
 */
export const BLOCKS = [
  { name: 'Air', face: null, top: null, dark: null, grain: null, hardness: 0, solid: false, loose: false, glow: 0, drop: null },
  { name: 'Mosscap', face: '#4fa86b', top: '#93e9a2', dark: '#2a6b47', grain: '#63c37f', hardness: 0.22, solid: true, loose: false, glow: 0, drop: MOSS },
  { name: 'Deepstone', face: '#5f6b85', top: '#8b98b4', dark: '#39415a', grain: '#6f7c99', hardness: 0.5, solid: true, loose: false, glow: 0, drop: STONE },
  { name: 'Basalt', face: '#3f4659', top: '#5d6780', dark: '#272c3a', grain: '#4c556c', hardness: 0.8, solid: true, loose: false, glow: 0, drop: BASALT },
  { name: 'Frostquarz', face: '#b4d9ea', top: '#f2fcff', dark: '#7cadc7', grain: '#d6eef9', hardness: 0.55, solid: true, loose: false, glow: 0.12, drop: FROST },
  { name: 'Cinderash', face: '#8a7568', top: '#b39c8a', dark: '#5d4e46', grain: '#9c8577', hardness: 0.18, solid: true, loose: true, glow: 0, drop: null },
  { name: 'Windglass', face: '#8fd6cf', top: '#dcfff8', dark: '#559f99', grain: '#aeeae2', hardness: 0.32, solid: true, loose: false, glow: 0.08, drop: FROST },
  { name: 'Aetherite', face: '#37d9c0', top: '#b6fff0', dark: '#157f78', grain: '#5ef0d8', hardness: 0.85, solid: true, loose: false, glow: 0.85, drop: null },
  { name: 'Emberstone', face: '#e07a3a', top: '#ffc177', dark: '#9e3f1c', grain: '#ff9a4f', hardness: 1.0, solid: true, loose: false, glow: 0.7, drop: null },
  { name: 'Runestone', face: '#6a5ca8', top: '#a293e0', dark: '#3d3466', grain: '#7f70bd', hardness: Infinity, solid: true, loose: false, glow: 0.25, drop: null },
  { name: 'Forgecore', face: '#c99a49', top: '#ffe4a1', dark: '#7a541f', grain: '#f0bf63', hardness: Infinity, solid: true, loose: false, glow: 1, drop: null },
];

/** Placeable blocks, in hotbar order (keys 1 to 4). */
export const HOTBAR = [MOSS, STONE, BASALT, FROST];

/** The player's body: width and height in tiles, and how it moves. */
export const PLAYER = {
  width: 0.66,
  height: 1.86,
  speed: 7.2,
  accel: 48,
  jump: 15.2,
  jumps: 2,
  gravity: 40,
  maxFall: 24,
  reach: 5.4,
  coyote: 0.09,
  buffer: 0.12,
};

/** The inversion cycle: calm, a spoken warning, then the sky turns over. */
export const INVERSION = {
  firstCalm: 20,
  calm: 26,
  warn: 4.5,
  flipped: 11,
  turn: 0.9,
  /** Each lit Sky Lock buys the realms this much more calm. */
  calmPerLock: 6,
};

/** Hearts carried; a fall into the Void or a burn costs one. */
export const HEARTS = 3;

export const BEST_KEY = 'skyforge-best';

export const TITLE = {
  name: 'SKYFORGE',
  tagline: 'THE SHATTERED REALMS',
  pitch: 'Mine the floating ruins. Ride the inversion. Reforge the sky.',
};

/** Sky palettes: calm dusk above, and the inverted aurora below. */
export const SKY = {
  calm: { top: '#05070f', upper: '#111a33', mid: '#26325a', low: '#5d4a6b', horizon: '#c9785c', mote: '#ffe4b0' },
  turned: { top: '#04101a', upper: '#062a33', mid: '#0a4a4f', low: '#1d7a6d', horizon: '#d34f9a', mote: '#8ffff0' },
};

export const ISLANDS = [
  { id: 'mossfall', name: 'Mossfall Reach', cx: 36, cy: 88, rx: 20, ry: 5.5, body: STONE, cap: MOSS, aether: 4, ember: 0 },
  { id: 'emberdrift', name: 'Emberdrift Shelf', cx: 94, cy: 82, rx: 16, ry: 5, body: BASALT, cap: ASH, aether: 4, ember: 7 },
  { id: 'glasswind', name: 'Glasswind Terrace', cx: 150, cy: 96, rx: 15, ry: 4.5, body: STONE, cap: GLASS, aether: 3, ember: 0 },
  { id: 'frostvault', name: 'Frostvault Crown', cx: 200, cy: 76, rx: 16, ry: 5, body: FROST, cap: FROST, aether: 4, ember: 0 },
  { id: 'skyforge', name: 'The Skyforge', cx: 150, cy: 30, rx: 13, ry: 4.2, body: BASALT, cap: RUNE, aether: 0, ember: 0 },
];

/** Small drifting shelves that make the first crossing readable. */
export const DEBRIS = [
  { cx: 60, cy: 85, rx: 4, ry: 1.6 },
  { cx: 73, cy: 82, rx: 3, ry: 1.3 },
  { cx: 112, cy: 88, rx: 4, ry: 1.5 },
  { cx: 126, cy: 92, rx: 3, ry: 1.2 },
  { cx: 166, cy: 91, rx: 3, ry: 1.3 },
  { cx: 178, cy: 85, rx: 4, ry: 1.5 },
  { cx: 190, cy: 79, rx: 3, ry: 1.2 },
  { cx: 214, cy: 88, rx: 4, ry: 1.6 },
];

/** Points of interest placed on the islands by world.js. */
export const LOCKS = [
  { island: 'emberdrift', offset: -6, title: 'Ember Lock' },
  { island: 'glasswind', offset: 5, title: 'Gale Lock' },
  { island: 'frostvault', offset: -5, title: 'Rime Lock' },
];

export const SHRINES = [
  { island: 'mossfall', offset: -13 },
  { island: 'emberdrift', offset: 9 },
  { island: 'glasswind', offset: -9 },
  { island: 'frostvault', offset: 8 },
];

/** The great updraft under the Skyforge: a way up, once you find it. */
export const UPDRAFT = { x: 150, y0: 34, y1: 98, halfWidth: 3.2, force: 78 };
