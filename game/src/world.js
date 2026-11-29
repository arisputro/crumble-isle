// The Shattered Realms: five floating islands grown from a seed, their ores and
// ruins, the great updraft, and the one rule of matter here — cinderash falls.
import {
  AIR, ASH, AETHER, BASALT, BLOCKS, CORE, DEBRIS, EMBER, FROST, GLASS, ISLANDS, LOCKS,
  MOSS, RUNE, SHRINES, STONE, UPDRAFT, WORLD,
} from './config.js';
import { createRandom, hash2 } from './random.js';

const IDX = (x, y) => y * WORLD.width + x;

/** Grow one island as a ragged ellipse: a cap, a body and a tapered underside. */
function growIsland(world, random, spec, seed) {
  const { cx, cy, rx, ry, cap, body } = spec;
  const top = new Map();
  for (let dx = -rx; dx <= rx; dx += 1) {
    const t = Math.sqrt(Math.max(0, 1 - (dx / rx) ** 2));
    if (t < 0.18 && random() < 0.65) continue;
    const ragged = (hash2(seed, cx + dx, 3) - 0.5) * 2.4;
    const topY = Math.round(cy - ry * t + ragged * (0.4 + 0.6 * t));
    const depth = Math.round((ry * 1.25 + 2 + hash2(seed, cx + dx, 9) * 3.5) * t + ragged);
    top.set(cx + dx, topY);
    for (let y = topY; y <= topY + depth; y += 1) {
      if (!world.inside(cx + dx, y)) continue;
      let id = body;
      const d = y - topY;
      if (d === 0) id = cap;
      else if (d <= 2 && cap !== GLASS) id = cap === ASH ? ASH : cap === FROST ? FROST : cap;
      else if (d >= depth - 1) id = body === FROST ? BASALT : body;
      if (id === GLASS && d === 0 && hash2(seed, cx + dx, 21) < 0.25) id = STONE;
      world.set(cx + dx, y, id);
    }
    // Hanging spines under the shelf, a little wider than the body.
    if (hash2(seed, cx + dx, 31) < 0.32 && t > 0.3) {
      const len = 1 + Math.floor(hash2(seed, cx + dx, 41) * 3);
      for (let k = 1; k <= len; k += 1) {
        const y = topY + depth + k;
        if (world.get(cx + dx, y) === AIR) world.set(cx + dx, y, body === FROST ? FROST : STONE);
      }
    }
  }
  return top;
}

/** Drop a vein of `id` into solid body cells around (x, y). */
function vein(world, random, x, y, id, size) {
  let cx = x;
  let cy = y;
  for (let i = 0; i < size; i += 1) {
    if (world.inside(cx, cy) && world.get(cx, cy) !== AIR && world.get(cx, cy) !== RUNE) world.set(cx, cy, id);
    cx += Math.round(random() * 2 - 1);
    cy += Math.round(random() * 2 - 1);
  }
}

/** The first solid cell in a column at or below `from` — an island's surface. */
function crown(world, x, from) {
  for (let y = Math.max(0, Math.floor(from)); y < WORLD.height; y += 1) if (world.solid(x, y)) return y;
  return Math.floor(from);
}

export function createWorld(randomSeed) {
  const seed = randomSeed >>> 0;
  const random = createRandom(seed);
  const tiles = new Uint8Array(WORLD.width * WORLD.height);
  const loose = new Set();
  const top = new Map();
  let islands = [];
  let locks = [];
  let shrines = [];
  let vents = [];
  let core = null;

  const world = {
    width: WORLD.width,
    height: WORLD.height,
    tiles,
    loose,
    seed,
    islands,
    locks,
    shrines,
    vents,
    core,
    updraft: { ...UPDRAFT },

    inside(x, y) {
      return x >= 0 && x < WORLD.width && y >= 0 && y < WORLD.height;
    },
    get(x, y) {
      return this.inside(x, y) ? tiles[IDX(x, y)] : AIR;
    },
    set(x, y, id) {
      if (!this.inside(x, y)) return;
      tiles[IDX(x, y)] = id;
      if (BLOCKS[id].loose) loose.add(IDX(x, y));
      else loose.delete(IDX(x, y));
    },
    solid(x, y) {
      return BLOCKS[this.get(x, y)].solid;
    },
    solidAt(px, py) {
      return this.solid(Math.floor(px), Math.floor(py));
    },
    /** Break a cell; returns the block id it held (AIR when it broke nothing). */
    breakAt(x, y) {
      const id = this.get(x, y);
      if (id === AIR) return AIR;
      this.set(x, y, AIR);
      return id;
    },
    place(x, y, id) {
      if (!this.inside(x, y) || this.get(x, y) !== AIR) return false;
      this.set(x, y, id);
      return true;
    },
    /** The top of the island under a column, or null in the Void. */
    surface(x) {
      return top.has(x) ? top.get(x) : null;
    },
    /** The island whose shelf contains a point, for place names. */
    islandAt(x, y) {
      for (const island of this.islands) {
        if (Math.abs(x - island.cx) <= island.rx + 2 && y >= island.topY - 8 && y <= island.bottomY + 6) return island;
      }
      return null;
    },

    generate() {
      tiles.fill(AIR);
      loose.clear();
      top.clear();
      islands = ISLANDS.map((spec) => ({ ...spec, topY: spec.cy - spec.ry, bottomY: spec.cy + spec.ry * 2 }));
      this.islands = islands;
      const byId = {};
      for (const spec of islands) {
        const columns = growIsland(this, random, spec, seed);
        let minY = Infinity;
        let maxY = -Infinity;
        for (const [x, y] of columns) {
          top.set(x, y);
          minY = Math.min(minY, y);
          maxY = Math.max(maxY, y);
        }
        spec.topY = Number.isFinite(minY) ? minY : spec.cy;
        spec.bottomY = Number.isFinite(maxY) ? maxY + 4 : spec.cy;
        byId[spec.id] = spec;
      }

      // Drifting shelves between the islands.
      for (const spec of DEBRIS) {
        growIsland(this, random, { ...spec, body: BASALT, cap: MOSS }, seed + 77);
      }

      // Ores: aetherite pockets, emberstone in the burning shelf.
      for (const spec of islands) {
        for (let i = 0; i < spec.aether; i += 1) {
          const x = spec.cx + Math.floor((random() * 2 - 1) * spec.rx * 0.75);
          const y = spec.topY + 3 + Math.floor(random() * Math.max(2, spec.bottomY - spec.topY - 4));
          vein(this, random, x, y, AETHER, 3 + Math.floor(random() * 3));
        }
        for (let i = 0; i < spec.ember; i += 1) {
          const x = spec.cx + Math.floor((random() * 2 - 1) * spec.rx * 0.7);
          const y = spec.topY + 2 + Math.floor(random() * Math.max(2, spec.bottomY - spec.topY - 3));
          vein(this, random, x, y, EMBER, 2 + Math.floor(random() * 3));
        }
      }

      // Aetherite on the undersides: the reason to fall upward when the sky turns.
      for (const spec of islands) {
        if (spec.id === 'skyforge') continue;
        for (let i = 0; i < 4; i += 1) {
          const x = spec.cx + Math.floor((random() * 2 - 1) * spec.rx * 0.62);
          const y = spec.bottomY;
          if (this.inside(x, y) && this.get(x, y) !== AIR) this.set(x, y, AETHER);
          if (this.inside(x, y + 1) && this.get(x, y + 1) === AIR) this.set(x, y + 1, AIR);
        }
      }

      // The skyforge's rune circle and core.
      const forge = byId.skyforge;
      const forgeY = crown(this, forge.cx, forge.topY - 8);
      for (let dx = -4; dx <= 4; dx += 1) {
        if (Math.abs(dx) <= 4) this.set(forge.cx + dx, forgeY, RUNE);
        if (Math.abs(dx) <= 2) this.set(forge.cx + dx, forgeY - 1, RUNE);
      }
      core = {
        x: forge.cx + 0.5, y: forgeY - 1, island: 'skyforge',
        open: false, lit: false, title: 'The Forge Core', pulse: 0,
      };
      this.core = core;

      // Sky locks: a rune arch on each of three islands.
      locks = [];
      for (const def of LOCKS) {
        const island = byId[def.island];
        const x = Math.max(2, Math.min(WORLD.width - 3, island.cx + def.offset));
        const y = crown(this, x, island.topY - 8);
        for (let dx = -1; dx <= 1; dx += 1) {
          this.set(x + dx, y, RUNE);
          if (dx !== 0) this.set(x + dx, y - 1, RUNE);
        }
        for (let dx = -1; dx <= 1; dx += 1) {
          for (let dy = 2; dy <= 4; dy += 1) this.set(x + dx, y - dy, AIR);
        }
        locks.push({
          id: def.island, title: def.title, x: x + 0.5, y: y - 1, groundY: y,
          island: def.island, lit: false, glow: 0, need: 3,
        });
      }
      this.locks = locks;

      // Wayfarer shrines: lantern posts that mark a return point.
      shrines = [];
      for (const def of SHRINES) {
        const island = byId[def.island];
        const x = Math.max(2, Math.min(WORLD.width - 2, island.cx + def.offset));
        const y = crown(this, x, island.topY - 8);
        this.set(x, y, RUNE);
        shrines.push({ x: x + 0.5, y, island: def.island, lit: def.island === 'mossfall', title: nameOf(island) });
      }
      this.shrines = shrines;

      // Ember vents: a hazard with a rhythm you can read.
      vents = [
        { x: byId.emberdrift.cx - 11.5, y: byId.emberdrift.cy - 1, period: 3.4, offset: 0.4 },
        { x: byId.emberdrift.cx + 2.5, y: byId.emberdrift.cy - 1, period: 4.1, offset: 2.2 },
        { x: byId.emberdrift.cx + 12.5, y: byId.emberdrift.cy - 1, period: 3.7, offset: 1.3 },
      ];
      this.vents = vents;
      void vents;
      void core;
    },
  };

  function nameOf(island) {
    return island ? island.name : 'The Void';
  }

  world.generate();
  // Ash caps are already loose; keep the set in sync with the generated map.
  const syncLoose = () => {
    loose.clear();
    for (let i = 0; i < tiles.length; i += 1) if (BLOCKS[tiles[i]].loose) loose.add(i);
  };
  syncLoose();

  /**
   * Let loose blocks fall the way gravity points, one tile per `every` seconds.
   * `dir` is 1 for down, -1 for up. Returns how many moved.
   */
  let settleClock = 0;
  world.settle = function settle(dt, dir, every = 0.16) {
    settleClock += dt;
    if (settleClock < every) return 0;
    settleClock %= every;
    let moved = 0;
    const list = [...loose];
    for (const index of list) {
      if (!loose.has(index)) continue;
      const x = index % WORLD.width;
      const y = Math.floor(index / WORLD.width);
      if (!this.inside(x, y)) { loose.delete(index); continue; }
      if (tiles[index] !== ASH) { loose.delete(index); continue; }
      const ty = y + dir;
      if (this.inside(x, ty) && this.get(x, ty) === AIR) {
        this.set(x, y, AIR);
        this.set(x, ty, ASH);
        moved += 1;
      }
    }
    return moved;
  };

  return world;
}
