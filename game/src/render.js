// SKYFORGE's painter. A dusk sky with a broken moon, five islands of hand-tuned
// block shading, glows for everything alive, and a world that turns over when
// gravity does. Everything is drawn from the game's own data — no images.
import {
  AETHER, AIR, ASH, BLOCKS, EMBER, GLASS, HOTBAR, MOSS, RUNE, SKY, TILE, VIEW,
} from './config.js';
import { screenToWorld, turnZoom, worldToScreen } from './camera.js';
import { hash2 } from './random.js';

const TAU = Math.PI * 2;
const shadeCache = new Map();

function hexToRgb(hex) {
  const n = Number.parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function rgbToHex(r, g, b) {
  return `rgb(${Math.round(r)},${Math.round(g)},${Math.round(b)})`;
}

/** Lighten (amt > 0) or darken a hex colour by a fraction. */
function shade(hex, amt) {
  const key = `${hex}|${amt.toFixed(2)}`;
  const hit = shadeCache.get(key);
  if (hit) return hit;
  const [r, g, b] = hexToRgb(hex);
  const out = amt >= 0
    ? rgbToHex(r + (255 - r) * amt, g + (255 - g) * amt, b + (255 - b) * amt)
    : rgbToHex(r * (1 + amt), g * (1 + amt), b * (1 + amt));
  shadeCache.set(key, out);
  return out;
}

function mix(a, b, t) {
  const A = hexToRgb(a);
  const B = hexToRgb(b);
  return rgbToHex(A[0] + (B[0] - A[0]) * t, A[1] + (B[1] - A[1]) * t, A[2] + (B[2] - A[2]) * t);
}

const STARS = Array.from({ length: 120 }, (_, i) => ({
  x: hash2(11, i, 1) * VIEW.width,
  y: hash2(11, i, 2) * VIEW.height * 0.72,
  r: 0.5 + hash2(11, i, 3) * 1.5,
  tw: hash2(11, i, 4) * TAU,
}));

const FAR_ISLES = [
  { x: -420, y: 250, w: 210, h: 34, p: 0.25 },
  { x: 150, y: 130, w: 130, h: 22, p: 0.18 },
  { x: 760, y: 210, w: 250, h: 40, p: 0.3 },
  { x: 1180, y: 110, w: 160, h: 26, p: 0.2 },
  { x: 1620, y: 300, w: 300, h: 46, p: 0.34 },
  { x: 2050, y: 170, w: 180, h: 30, p: 0.22 },
  { x: -900, y: 420, w: 260, h: 42, p: 0.12 },
];

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d', { alpha: false });
  ctx.imageSmoothingEnabled = false;

  /** How far the world has turned over, 0 calm to 1 inverted. */
  function turnAmount(game) {
    return Math.min(1, Math.max(0, game.run.angle / Math.PI));
  }

  function skyPalette(t) {
    return {
      top: mix(SKY.calm.top, SKY.turned.top, t),
      upper: mix(SKY.calm.upper, SKY.turned.upper, t),
      mid: mix(SKY.calm.mid, SKY.turned.mid, t),
      low: mix(SKY.calm.low, SKY.turned.low, t),
      horizon: mix(SKY.calm.horizon, SKY.turned.horizon, t),
      mote: mix(SKY.calm.mote, SKY.turned.mote, t),
    };
  }

  function drawSky(game, time) {
    const t = turnAmount(game);
    const pal = skyPalette(t);
    const g = ctx.createLinearGradient(0, 0, 0, VIEW.height);
    g.addColorStop(0, pal.top);
    g.addColorStop(0.42, pal.upper);
    g.addColorStop(0.72, pal.mid);
    g.addColorStop(0.92, pal.low);
    g.addColorStop(1, pal.horizon);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);

    // Stars dim as the sky turns warm.
    for (const star of STARS) {
      const tw = 0.45 + 0.55 * Math.abs(Math.sin(time * 0.9 + star.tw));
      ctx.globalAlpha = tw * (0.5 - t * 0.18);
      ctx.fillStyle = t > 0.5 ? pal.mote : '#e8f0ff';
      ctx.fillRect(star.x, star.y, star.r, star.r);
    }
    ctx.globalAlpha = 1;

    // The broken moon: two halves with a crack of light.
    const moonX = 1012;
    const moonY = 168 + t * 240;
    const halo = ctx.createRadialGradient(moonX, moonY, 20, moonX, moonY, 210);
    halo.addColorStop(0, t > 0.5 ? 'rgba(211,79,154,0.30)' : 'rgba(255,214,160,0.22)');
    halo.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = halo;
    ctx.fillRect(moonX - 220, moonY - 220, 440, 440);
    ctx.save();
    ctx.translate(moonX, moonY);
    ctx.fillStyle = t > 0.5 ? '#2b6b68' : '#e9d7bd';
    ctx.beginPath();
    ctx.arc(0, 0, 54, Math.PI * 0.12, Math.PI * 0.92);
    ctx.arc(0, 0, 54, Math.PI * 1.08, Math.PI * 1.88);
    ctx.fill();
    ctx.strokeStyle = t > 0.5 ? 'rgba(143,255,240,0.55)' : 'rgba(255,219,166,0.5)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-8, -52);
    ctx.lineTo(4, -22);
    ctx.lineTo(-6, 2);
    ctx.lineTo(6, 30);
    ctx.lineTo(-2, 52);
    ctx.stroke();
    ctx.fillStyle = 'rgba(0,0,0,0.14)';
    for (const [cx, cy, r] of [[-24, -18, 9], [20, 16, 12], [-14, 26, 6], [26, -26, 5]]) {
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, TAU);
      ctx.fill();
    }
    ctx.restore();

    // Auroral ribbons hang in the sky while the realms are inverted.
    if (t > 0.05) {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      for (let i = 0; i < 3; i += 1) {
        const y0 = 70 + i * 62 + Math.sin(time * 0.4 + i) * 14;
        const grad = ctx.createLinearGradient(0, y0 - 40, 0, y0 + 60);
        grad.addColorStop(0, `rgba(143,255,240,${0.10 * t})`);
        grad.addColorStop(0.5, `rgba(211,79,154,${0.13 * t})`);
        grad.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.moveTo(-100, y0);
        for (let x = -100; x <= VIEW.width + 100; x += 40) {
          ctx.lineTo(x, y0 + Math.sin(x * 0.006 + time * 0.5 + i * 1.7) * 34 + Math.sin(x * 0.013 - time * 0.3) * 14);
        }
        ctx.lineTo(VIEW.width + 100, y0 + 120);
        ctx.lineTo(-100, y0 + 120);
        ctx.closePath();
        ctx.fill();
      }
      ctx.restore();
    }
    return pal;
  }

  function drawFarIsles(game, time, pal) {
    const cam = game.camera;
    for (const isle of FAR_ISLES) {
      const drift = Math.sin(time * 0.12 + isle.x) * 10;
      const px = ((isle.x - cam.x * TILE * isle.p) % 2600 + 2600) % 2600 - 700;
      const py = isle.y - cam.y * TILE * isle.p * 0.35 + drift;
      ctx.save();
      ctx.globalAlpha = 0.5 + isle.p;
      const grad = ctx.createLinearGradient(0, py, 0, py + isle.h + 40);
      grad.addColorStop(0, mix(pal.mid, '#0a0e1c', 0.25));
      grad.addColorStop(0.6, mix(pal.upper, '#080b16', 0.35));
      grad.addColorStop(1, 'rgba(8,11,22,0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(px - isle.w / 2, py);
      ctx.lineTo(px + isle.w / 2, py);
      ctx.lineTo(px + isle.w * 0.2, py + isle.h);
      ctx.lineTo(px + isle.w * 0.05, py + isle.h * 1.9);
      ctx.lineTo(px - isle.w * 0.14, py + isle.h * 1.2);
      ctx.lineTo(px - isle.w * 0.3, py + isle.h * 0.8);
      ctx.closePath();
      ctx.fill();
      ctx.globalAlpha = 0.10;
      ctx.fillStyle = pal.mote;
      ctx.fillRect(px - isle.w * 0.42, py, isle.w * 0.84, 2);
      ctx.restore();
    }
  }

  function drawClouds(time, t) {
    ctx.save();
    ctx.globalAlpha = 0.17;
    for (let i = 0; i < 5; i += 1) {
      const y = 120 + i * 92 + Math.sin(time * 0.1 + i * 2) * 8;
      const x = ((time * (6 + i * 2) + i * 340) % (VIEW.width + 500)) - 250;
      const g = ctx.createLinearGradient(x, y, x, y + 30);
      g.addColorStop(0, t > 0.5 ? '#9efff1' : '#ffe6c4');
      g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.ellipse(x, y, 120 + i * 24, 14 + i * 2, 0, 0, TAU);
      ctx.ellipse(x + 90, y + 6, 80 + i * 18, 10 + i, 0, 0, TAU);
      ctx.fill();
    }
    ctx.restore();
  }

  function drawDust(time, pal) {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 46; i += 1) {
      const x = (hash2(5, i, 1) * VIEW.width + Math.sin(time * 0.22 + i) * 40 + time * 5) % VIEW.width;
      const y = (hash2(5, i, 2) * VIEW.height + Math.cos(time * 0.17 + i * 1.3) * 26) % VIEW.height;
      const a = 0.15 + 0.35 * Math.abs(Math.sin(time * 0.7 + i * 2));
      ctx.globalAlpha = a;
      ctx.fillStyle = pal.mote;
      ctx.fillRect(x, y, 2, 2);
    }
    ctx.restore();
  }

  function applyWorldTransform(game) {
    const cam = game.camera;
    const zoom = turnZoom(cam.angle);
    const sx = (Math.random() - 0.5) * cam.shake * 16;
    const sy = (Math.random() - 0.5) * cam.shake * 16;
    ctx.translate(VIEW.width / 2 + sx, VIEW.height / 2 + sy);
    ctx.rotate(cam.angle);
    ctx.scale(zoom, zoom);
    ctx.translate(-cam.x * TILE, -cam.y * TILE);
  }

  /** The tile rectangle visible after rotation, in tile coordinates. */
  function visibleTiles(game) {
    const corners = [
      screenToWorld(game.camera, -20, -20), screenToWorld(game.camera, VIEW.width + 20, -20),
      screenToWorld(game.camera, VIEW.width + 20, VIEW.height + 20), screenToWorld(game.camera, -20, VIEW.height + 20),
    ];
    let x0 = Infinity; let y0 = Infinity; let x1 = -Infinity; let y1 = -Infinity;
    for (const c of corners) {
      x0 = Math.min(x0, c.x); x1 = Math.max(x1, c.x);
      y0 = Math.min(y0, c.y); y1 = Math.max(y1, c.y);
    }
    return {
      x0: Math.max(0, Math.floor(x0) - 1), x1: Math.min(game.world.width - 1, Math.ceil(x1) + 1),
      y0: Math.max(0, Math.floor(y0) - 1), y1: Math.min(game.world.height - 1, Math.ceil(y1) + 1),
    };
  }

  function blockColor(id, x, y, seed) {
    const def = BLOCKS[id];
    const n = hash2(seed, x, y);
    const base = def.face;
    // Broad strata first, then a little per-block grain, so stone reads as rock.
    const strata = hash2(seed, x >> 1, y >> 1);
    let c = shade(base, (strata - 0.5) * 0.22 + (n - 0.5) * 0.06);
    if (id === MOSS) c = mix(c, def.top, hash2(seed, x + 9, y >> 1) * 0.3);
    if (id === ASH) c = mix(c, '#b39c8a', hash2(seed, x >> 1, y + 4) * 0.32);
    if (id === GLASS) c = mix(c, def.top, 0.18);
    return c;
  }

  function drawTile(game, id, x, y) {
    const px = x * TILE;
    const py = y * TILE;
    const { seed } = game.world;
    const def = BLOCKS[id];
    const above = game.world.get(x, y - 1);
    const below = game.world.get(x, y + 1);
    const left = game.world.get(x - 1, y);
    const right = game.world.get(x + 1, y);

    if (id === GLASS) {
      ctx.globalAlpha = 0.85;
      ctx.fillStyle = blockColor(id, x, y, seed);
      ctx.fillRect(px, py, TILE, TILE);
      ctx.globalAlpha = 1;
      ctx.fillStyle = 'rgba(220,255,250,0.45)';
      ctx.fillRect(px + 3, py + 3, TILE * 0.4, 2);
      ctx.fillRect(px + 3, py + 5, 2, TILE * 0.35);
    } else {
      ctx.fillStyle = blockColor(id, x, y, seed);
      ctx.fillRect(px, py, TILE, TILE);
    }

    // Grain: two flecks per block, stable per cell.
    const gx = hash2(seed, x, y + 3);
    if (gx > 0.42) {
      ctx.fillStyle = shade(def.grain, -0.08);
      ctx.globalAlpha = 0.34;
      ctx.fillRect(px + 4 + gx * 9, py + 7 + gx * 8, 3, 3);
      ctx.fillRect(px + TILE - 9 - gx * 6, py + TILE - 10 - gx * 5, 2, 2);
      ctx.globalAlpha = 1;
    }

    // Lit top, shaded underside, dark seams against air.
    if (above === AIR) {
      ctx.fillStyle = shade(def.top, 0.12);
      ctx.fillRect(px, py, TILE, id === MOSS ? 6 : 3);
      if (id === MOSS) {
        ctx.fillStyle = '#8bef9b';
        const blades = 2 + Math.floor(hash2(seed, x, y + 8) * 3);
        for (let i = 0; i < blades; i += 1) {
          const bx = px + 3 + hash2(seed, x * 5 + i, y) * (TILE - 6);
          const bh = 2 + hash2(seed, x, y * 3 + i) * 6;
          ctx.fillRect(bx, py - bh, 1.6, bh);
        }
      }
      // Moonlight catches every rim.
      ctx.fillStyle = 'rgba(220,240,255,0.12)';
      ctx.fillRect(px, py, TILE, 1);
      if (id === RUNE) {
        ctx.fillStyle = '#a99ce0';
        ctx.fillRect(px + 4, py - 2, TILE - 8, 1.6);
      }
    }
    if (below === AIR) {
      ctx.fillStyle = shade(def.dark, -0.1);
      ctx.fillRect(px, py + TILE - 4, TILE, 4);
      // Hanging roots on moss shelves.
      if (id === MOSS) {
        ctx.fillStyle = 'rgba(58,110,80,0.75)';
        const roots = Math.floor(hash2(seed, x, y + 12) * 3);
        for (let i = 0; i < roots; i += 1) {
          const rx = px + 4 + i * 7 + hash2(seed, x + i, y) * 4;
          ctx.fillRect(rx, py + TILE, 1.4, 4 + hash2(seed, x, y + i) * 10);
        }
      }
    }
    if (left === AIR) {
      ctx.fillStyle = 'rgba(0,0,0,0.22)';
      ctx.fillRect(px, py, 2, TILE);
    }
    if (right === AIR) {
      ctx.fillStyle = 'rgba(0,0,0,0.22)';
      ctx.fillRect(px + TILE - 2, py, 2, TILE);
    }

    if (id === AETHER) {
      ctx.fillStyle = '#b6fff0';
      const cxm = px + TILE / 2;
      const cym = py + TILE / 2;
      ctx.beginPath();
      ctx.moveTo(cxm, cym - 9);
      ctx.lineTo(cxm + 7, cym);
      ctx.lineTo(cxm, cym + 9);
      ctx.lineTo(cxm - 7, cym);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = 'rgba(143,255,240,0.35)';
      ctx.beginPath();
      ctx.arc(cxm, cym, 12, 0, TAU);
      ctx.fill();
    }
    if (id === EMBER) {
      const pulse = 0.5 + 0.5 * Math.sin(game.run.time * 3 + x);
      ctx.fillStyle = `rgba(255,170,90,${0.5 + pulse * 0.4})`;
      ctx.fillRect(px + 6, py + 8, TILE - 12, 3);
      ctx.fillRect(px + 10, py + 14, TILE - 20, 2);
    }
    if (id === RUNE) {
      ctx.strokeStyle = 'rgba(169,156,224,0.7)';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.arc(px + TILE / 2, py + TILE / 2, 7, 0, TAU);
      ctx.moveTo(px + TILE / 2, py + 6);
      ctx.lineTo(px + TILE / 2, py + TILE - 6);
      ctx.stroke();
    }
  }

  function drawTiles(game) {
    const view = visibleTiles(game);
    const world = game.world;
    // A soft bed of shadow beneath each island shelf, before the blocks.
    for (let x = view.x0; x <= view.x1; x += 1) {
      for (let y = view.y0; y <= view.y1; y += 1) {
        if (world.get(x, y) === AIR) continue;
        if (world.get(x, y + 1) !== AIR) continue;
        ctx.fillStyle = 'rgba(4,6,14,0.30)';
        ctx.fillRect(x * TILE, (y + 1) * TILE, TILE * 1.5, TILE * 1.6);
      }
    }
    for (let y = view.y0; y <= view.y1; y += 1) {
      for (let x = view.x0; x <= view.x1; x += 1) {
        const id = world.get(x, y);
        if (id !== AIR) drawTile(game, id, x, y);
      }
    }
  }

  function drawGlows(game) {
    const view = visibleTiles(game);
    const world = game.world;
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (let y = view.y0; y <= view.y1; y += 1) {
      for (let x = view.x0; x <= view.x1; x += 1) {
        const id = world.get(x, y);
        if (id !== AETHER && id !== EMBER) continue;
        const exposed = world.get(x - 1, y) === AIR || world.get(x + 1, y) === AIR ||
          world.get(x, y - 1) === AIR || world.get(x, y + 1) === AIR;
        if (!exposed) continue;
        const px = x * TILE + TILE / 2;
        const py = y * TILE + TILE / 2;
        const pulse = 0.7 + 0.3 * Math.sin(game.run.time * 2 + x * 0.7 + y);
        const radius = id === AETHER ? 62 : 48;
        const g = ctx.createRadialGradient(px, py, 0, px, py, radius);
        g.addColorStop(0, id === AETHER ? `rgba(94,240,216,${0.16 * pulse})` : `rgba(255,140,70,${0.15 * pulse})`);
        g.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = g;
        ctx.fillRect(px - radius, py - radius, radius * 2, radius * 2);
      }
    }
    ctx.restore();
  }

  function drawUpdraft(game, time) {
    const up = game.world.updraft;
    const w = up.halfWidth * 2 * TILE;
    const x = up.x * TILE - w / 2;
    const y0 = up.y0 * TILE;
    const y1 = up.y1 * TILE;
    ctx.save();
    const g = ctx.createLinearGradient(0, y1, 0, y0);
    g.addColorStop(0, 'rgba(143,255,240,0.02)');
    g.addColorStop(0.5, 'rgba(143,255,240,0.10)');
    g.addColorStop(1, 'rgba(143,255,240,0.20)');
    ctx.fillStyle = g;
    ctx.fillRect(x, y0, w, y1 - y0);
    ctx.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 16; i += 1) {
      const t = ((time * 0.35 + i / 16) % 1);
      const yy = y1 - (y1 - y0) * t;
      const xx = up.x * TILE + Math.sin(time * 2 + i * 2.3) * w * 0.32;
      ctx.globalAlpha = 0.35 * Math.sin(t * Math.PI);
      ctx.fillStyle = '#8ffff0';
      ctx.fillRect(xx, yy, 2, 16 + (i % 4) * 8);
    }
    ctx.restore();
  }

  function drawLock(game, lock, time) {
    const px = lock.x * TILE;
    const py = lock.y * TILE;
    const lit = lock.lit;
    ctx.save();
    ctx.translate(px, py);
    // Arch legs and ring.
    ctx.fillStyle = lit ? '#7c6fb8' : '#4b4272';
    ctx.fillRect(-TILE * 1.6, -TILE * 3.6, TILE * 0.5, TILE * 3.6);
    ctx.fillRect(TILE * 1.1, -TILE * 3.6, TILE * 0.5, TILE * 3.6);
    ctx.fillRect(-TILE * 1.6, -TILE * 4.0, TILE * 3.2, TILE * 0.5);
    const glow = lit ? 1 : 0.25 + 0.15 * Math.sin(time * 1.6);
    ctx.strokeStyle = lit ? `rgba(143,255,240,${0.7 + 0.3 * Math.sin(time * 2)})` : 'rgba(120,100,180,0.55)';
    ctx.lineWidth = lit ? 3 : 2;
    ctx.beginPath();
    ctx.arc(0, -TILE * 1.9, TILE * 0.95, 0, TAU);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, -TILE * 2.85);
    ctx.lineTo(0, -TILE * 0.95);
    ctx.stroke();
    // Three sockets for the aetherite.
    for (let i = 0; i < 3; i += 1) {
      const a = time * 0.6 + (i / 3) * TAU;
      const sx = Math.cos(a) * TILE * 0.95;
      const sy = -TILE * 1.9 + Math.sin(a) * TILE * 0.95;
      ctx.fillStyle = lit ? '#b6fff0' : '#2b2646';
      ctx.beginPath();
      ctx.arc(sx, sy, TILE * 0.17, 0, TAU);
      ctx.fill();
    }
    if (lit) {
      ctx.globalCompositeOperation = 'lighter';
      const rad = TILE * 4.2;
      const g = ctx.createRadialGradient(0, -TILE * 2, 0, 0, -TILE * 2, rad);
      g.addColorStop(0, `rgba(143,255,240,${0.20 * glow})`);
      g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = g;
      ctx.fillRect(-rad, -TILE * 2 - rad, rad * 2, rad * 2);
      // A beam into the sky, always up in the world.
      const beam = ctx.createLinearGradient(0, -TILE * 3, 0, -TILE * 60);
      beam.addColorStop(0, 'rgba(143,255,240,0.35)');
      beam.addColorStop(1, 'rgba(143,255,240,0)');
      ctx.fillStyle = beam;
      ctx.fillRect(-TILE * 0.42, -TILE * 60, TILE * 0.84, TILE * 57);
    }
    ctx.restore();
  }

  function drawShrine(game, shrine, time) {
    const px = shrine.x * TILE;
    const py = shrine.y * TILE;
    ctx.save();
    ctx.translate(px, py);
    ctx.fillStyle = '#2f2a45';
    ctx.fillRect(-2, -TILE * 2.1, 4, TILE * 2.1);
    ctx.fillStyle = shrine.lit ? '#ffe4b0' : '#6d6478';
    ctx.beginPath();
    ctx.arc(0, -TILE * 2.4, TILE * 0.42, 0, TAU);
    ctx.fill();
    ctx.strokeStyle = shrine.lit ? 'rgba(255,214,150,0.7)' : 'rgba(150,140,170,0.4)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(0, -TILE * 2.4, TILE * 0.62, 0, TAU);
    ctx.stroke();
    if (shrine.lit) {
      ctx.globalCompositeOperation = 'lighter';
      const g = ctx.createRadialGradient(0, -TILE * 2.4, 0, 0, -TILE * 2.4, TILE * 3.4);
      const pulse = 0.8 + 0.2 * Math.sin(time * 3);
      g.addColorStop(0, `rgba(255,214,150,${0.22 * pulse})`);
      g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = g;
      ctx.fillRect(-TILE * 4, -TILE * 6.4, TILE * 8, TILE * 8);
    }
    ctx.restore();
  }

  function drawCore(game, time) {
    const core = game.world.core;
    if (!core) return;
    const px = core.x * TILE;
    const py = core.y * TILE;
    const open = core.open;
    ctx.save();
    ctx.translate(px, py);
    // Monolith.
    ctx.fillStyle = open ? '#8f6a35' : '#4a3d2a';
    ctx.beginPath();
    ctx.moveTo(-TILE * 1.7, 0);
    ctx.lineTo(-TILE * 0.9, -TILE * 5.6);
    ctx.lineTo(0, -TILE * 6.4);
    ctx.lineTo(TILE * 0.9, -TILE * 5.6);
    ctx.lineTo(TILE * 1.7, 0);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = open ? 'rgba(255,228,161,0.9)' : 'rgba(120,100,70,0.6)';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.globalCompositeOperation = 'lighter';
    const rad = open ? TILE * 5 : TILE * 2.6;
    const pulse = open ? 0.75 + 0.25 * Math.sin(time * 2.4) : 0.25;
    const g = ctx.createRadialGradient(0, -TILE * 3.4, 0, 0, -TILE * 3.4, rad);
    g.addColorStop(0, `rgba(255,214,122,${0.24 * pulse})`);
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.fillRect(-rad, -TILE * 3.4 - rad, rad * 2, rad * 2);
    ctx.strokeStyle = open ? `rgba(255,228,161,${0.8 * pulse})` : 'rgba(150,120,70,0.4)';
    ctx.lineWidth = 2;
    for (let i = 0; i < 2; i += 1) {
      const r = TILE * (2.1 + i * 0.6) + Math.sin(time * 1.3 + i) * 2;
      ctx.beginPath();
      ctx.arc(0, -TILE * 3.4, r, time * (0.3 + i * 0.2), time * (0.3 + i * 0.2) + Math.PI * 1.5);
      ctx.stroke();
    }
    // Floating shards.
    for (let i = 0; i < 5; i += 1) {
      const a = time * 0.5 + (i / 5) * TAU;
      const rr = TILE * 2.8;
      ctx.fillStyle = open ? 'rgba(255,228,161,0.9)' : 'rgba(150,120,70,0.5)';
      ctx.save();
      ctx.translate(Math.cos(a) * rr, -TILE * 3.4 + Math.sin(a) * rr * 0.55);
      ctx.rotate(a);
      ctx.fillRect(-3, -6, 6, 12);
      ctx.restore();
    }
    ctx.restore();
  }

  function drawVents(game, time) {
    for (const vent of game.world.vents) {
      const active = game.ventActive(vent);
      const cycle = (game.run.time + vent.offset) % vent.period;
      const charge = Math.min(1, Math.max(0, (cycle - (vent.period - 1.2)) / 1.2));
      const px = vent.x * TILE;
      const py = vent.y * TILE;
      ctx.save();
      ctx.fillStyle = '#1d1a24';
      ctx.beginPath();
      ctx.ellipse(px, py, TILE * 0.9, TILE * 0.3, 0, 0, TAU);
      ctx.fill();
      ctx.fillStyle = active ? '#ffb066' : `rgba(255,120,60,${0.25 + charge * 0.55})`;
      ctx.beginPath();
      ctx.ellipse(px, py - 2, TILE * 0.55, TILE * 0.18, 0, 0, TAU);
      ctx.fill();
      if (active) {
        const h = TILE * 4.6;
        const g = ctx.createLinearGradient(0, py, 0, py - h);
        g.addColorStop(0, 'rgba(255,210,120,0.85)');
        g.addColorStop(0.5, 'rgba(255,120,60,0.45)');
        g.addColorStop(1, 'rgba(255,80,40,0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.moveTo(px - TILE * 0.5, py);
        ctx.quadraticCurveTo(px - TILE * 0.2, py - h * 0.6, px, py - h);
        ctx.quadraticCurveTo(px + TILE * 0.2, py - h * 0.6, px + TILE * 0.5, py);
        ctx.closePath();
        ctx.fill();
      }
      ctx.restore();
      void time;
    }
  }

  function drawPlayer(game, time) {
    const b = game.player.body;
    const dir = game.run.dir;
    const footX = (b.x + b.w / 2) * TILE;
    const footY = (dir > 0 ? b.y + b.h : b.y) * TILE;
    const h = b.h * TILE;
    const w = b.w * TILE;
    const walking = b.onGround && Math.abs(b.vx) > 0.5;
    const swing = walking ? Math.sin(b.walk * 1.6) : Math.sin(time * 1.8) * 0.15;
    const mineSwing = b.mining ? Math.sin(time * 18) * 0.9 - 0.5 : 0;

    // Drop shadow under the feet, so the Wayfarer reads against any block.
    ctx.save();
    ctx.globalAlpha = 0.34;
    ctx.fillStyle = '#0a0d18';
    ctx.beginPath();
    ctx.ellipse(footX, footY + (dir > 0 ? 2 : -2), w * 0.85, 3, 0, 0, TAU);
    ctx.fill();
    ctx.restore();

    ctx.save();
    ctx.translate(footX, footY);
    ctx.scale(1, dir);
    if (b.hurt > 0) ctx.globalAlpha = 0.55 + 0.45 * Math.abs(Math.sin(time * 30));

    // Scarf tails.
    ctx.fillStyle = '#c9586f';
    const flap = Math.sin(time * 5 + b.walk) * 3;
    ctx.beginPath();
    ctx.moveTo(-w * 0.2, -h * 0.72);
    ctx.quadraticCurveTo(-w * 1.1 - Math.abs(b.vx) * 2, -h * 0.66 + flap, -w * 1.5 - Math.abs(b.vx) * 3, -h * 0.5 + flap * 1.6);
    ctx.lineTo(-w * 1.2, -h * 0.44 + flap);
    ctx.quadraticCurveTo(-w * 0.6, -h * 0.56, -w * 0.2, -h * 0.6);
    ctx.fill();

    // Legs.
    ctx.strokeStyle = '#2b3a4a';
    ctx.lineWidth = 4;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-w * 0.12, -h * 0.34);
    ctx.lineTo(-w * 0.12 + swing * 4, 0);
    ctx.moveTo(w * 0.12, -h * 0.34);
    ctx.lineTo(w * 0.12 - swing * 4, 0);
    ctx.stroke();

    // Cloak.
    const cloak = ctx.createLinearGradient(0, -h, 0, -h * 0.3);
    cloak.addColorStop(0, '#4aa3a8');
    cloak.addColorStop(0.6, '#2c6b78');
    cloak.addColorStop(1, '#1e4a57');
    ctx.fillStyle = cloak;
    ctx.beginPath();
    ctx.moveTo(-w * 0.5, -h * 0.34);
    ctx.quadraticCurveTo(-w * 0.62, -h * 0.78, -w * 0.3, -h * 0.9);
    ctx.lineTo(w * 0.3, -h * 0.9);
    ctx.quadraticCurveTo(w * 0.62, -h * 0.78, w * 0.5, -h * 0.34);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = 'rgba(143,255,240,0.45)';
    ctx.lineWidth = 1.2;
    ctx.stroke();

    // Hood and face.
    ctx.fillStyle = '#245564';
    ctx.beginPath();
    ctx.arc(0, -h * 0.8, w * 0.38, 0, TAU);
    ctx.fill();
    ctx.fillStyle = '#f2d6b4';
    ctx.beginPath();
    ctx.arc(w * 0.05, -h * 0.78, w * 0.24, 0, TAU);
    ctx.fill();
    ctx.fillStyle = '#1b2a33';
    ctx.fillRect(w * 0.02, -h * 0.8, 2.4, 2.4);
    ctx.fillRect(w * 0.16, -h * 0.8, 2.4, 2.4);

    // Lantern: always a small warm light at the belt.
    const lx = w * 0.55;
    const ly = -h * 0.52;
    const lg = ctx.createRadialGradient(lx, ly, 0, lx, ly, 34);
    lg.addColorStop(0, 'rgba(255,214,150,0.55)');
    lg.addColorStop(1, 'rgba(255,214,150,0)');
    ctx.globalCompositeOperation = 'lighter';
    ctx.fillStyle = lg;
    ctx.fillRect(lx - 34, ly - 34, 68, 68);
    ctx.globalCompositeOperation = 'source-over';
    ctx.fillStyle = '#ffe4b0';
    ctx.beginPath();
    ctx.arc(lx, ly, 3.4, 0, TAU);
    ctx.fill();
    ctx.strokeStyle = '#6b5334';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.arc(lx, ly, 5.5, 0, TAU);
    ctx.stroke();

    // Pickaxe, sweeping while mining.
    ctx.save();
    ctx.translate(w * 0.34, -h * 0.58);
    ctx.rotate(-0.7 + mineSwing);
    ctx.strokeStyle = '#a98a5c';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(0, -h * 0.42);
    ctx.stroke();
    ctx.fillStyle = '#c9d6dc';
    ctx.beginPath();
    ctx.moveTo(-6, -h * 0.42);
    ctx.quadraticCurveTo(0, -h * 0.5, 10, -h * 0.4);
    ctx.lineTo(8, -h * 0.36);
    ctx.quadraticCurveTo(0, -h * 0.42, -4, -h * 0.38);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
    ctx.restore();
  }

  function drawParticles(game) {
    ctx.save();
    for (const p of game.particles.items) {
      const alpha = Math.max(0, Math.min(1, p.life / p.max));
      ctx.globalAlpha = alpha;
      if (p.glow) ctx.globalCompositeOperation = 'lighter';
      else ctx.globalCompositeOperation = 'source-over';
      ctx.fillStyle = p.color;
      const s = p.size;
      ctx.fillRect(p.x * TILE - s / 2, p.y * TILE - s / 2, s, s);
    }
    ctx.restore();
  }

  function drawCracks(game) {
    const cell = game.run.target;
    const amount = game.run.digging;
    if (!cell || amount <= 0.05) return;
    const px = cell.x * TILE;
    const py = cell.y * TILE;
    const stage = Math.min(6, Math.floor(amount * 7));
    ctx.save();
    ctx.strokeStyle = 'rgba(10,12,20,0.75)';
    ctx.lineWidth = 1.6;
    const lines = [
      [[0.5, 0.05], [0.44, 0.4]], [[0.44, 0.4], [0.55, 0.6]], [[0.55, 0.6], [0.48, 0.92]],
      [[0.2, 0.3], [0.5, 0.5]], [[0.5, 0.5], [0.82, 0.36]], [[0.5, 0.5], [0.5, 0.86]],
    ];
    for (let i = 0; i < stage; i += 1) {
      const [a, b] = lines[i % lines.length];
      ctx.beginPath();
      ctx.moveTo(px + a[0] * TILE, py + a[1] * TILE);
      ctx.lineTo(px + b[0] * TILE, py + b[1] * TILE);
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawTarget(game, mouse) {
    const cell = game.run.target;
    if (!cell) return;
    const px = cell.x * TILE;
    const py = cell.y * TILE;
    ctx.save();
    ctx.lineWidth = 2;
    ctx.strokeStyle = cell.reach ? 'rgba(255,228,176,0.85)' : 'rgba(255,255,255,0.18)';
    ctx.strokeRect(px + 1, py + 1, TILE - 2, TILE - 2);
    if (cell.reach) {
      ctx.strokeStyle = 'rgba(255,228,176,0.25)';
      ctx.lineWidth = 5;
      ctx.strokeRect(px + 1, py + 1, TILE - 2, TILE - 2);
      // Mining ring: shows how much of the block's hardness is gone.
      const progress = game.run.digging;
      if (progress > 0.01) {
        const cx = px + TILE / 2;
        const cy = py + TILE / 2;
        const r = TILE * 0.36;
        ctx.strokeStyle = 'rgba(255,228,176,0.7)';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(cx, cy, r, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * Math.min(1, progress));
        ctx.stroke();
      }
      // Placement ghost: a translucent copy of the selected block.
      const id = game.world.get(cell.x, cell.y);
      if (id === AIR && !game.player.overlaps(cell.x, cell.y)) {
        const slotId = HOTBAR[game.run.slot];
        if (slotId && (game.run.carried[slotId] ?? 0) > 0) {
          const def = BLOCKS[slotId];
          ctx.globalAlpha = 0.42 + 0.12 * Math.sin(game.run.time * 4);
          ctx.fillStyle = def.face;
          ctx.fillRect(px + 2, py + 2, TILE - 4, TILE - 4);
          ctx.fillStyle = def.top;
          ctx.fillRect(px + 2, py + 2, TILE - 4, 3);
          ctx.globalAlpha = 1;
        }
      }
    }
    ctx.restore();
    void mouse;
  }

  function draw(game, mouse, time) {
    const t = turnAmount(game);
    const pal = drawSky(game, time);
    drawClouds(time, t);
    drawDust(time, pal);

    ctx.save();
    applyWorldTransform(game);
    drawFarIsles(game, time, pal);
    drawUpdraft(game, time);
    drawTiles(game);
    drawGlows(game);
    drawVents(game, time);
    for (const lock of game.world.locks) drawLock(game, lock, time);
    for (const shrine of game.world.shrines) drawShrine(game, shrine, time);
    drawCore(game, time);
    drawCracks(game);
    drawTarget(game, mouse);
    drawParticles(game);
    drawPlayer(game, time);
    ctx.restore();

    // Screen-space shading: a light from the moon and a vignette.
    const vg = ctx.createRadialGradient(VIEW.width / 2, VIEW.height * 0.45, VIEW.height * 0.35, VIEW.width / 2, VIEW.height * 0.5, VIEW.height * 0.95);
    vg.addColorStop(0, 'rgba(0,0,0,0)');
    vg.addColorStop(1, 'rgba(3,5,12,0.55)');
    ctx.fillStyle = vg;
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
    if (game.run.flash > 0.01) {
      const f = game.run.flash;
      ctx.fillStyle = t > 0.5 ? `rgba(143,255,240,${f * 0.22})` : `rgba(255,228,176,${f * 0.18})`;
      ctx.fillRect(0, 0, VIEW.width, VIEW.height);
    }
    if (game.player.body.hurt > 0) {
      ctx.fillStyle = `rgba(190,40,50,${game.player.body.hurt * 0.22})`;
      ctx.fillRect(0, 0, VIEW.width, VIEW.height);
    }
    return { pal };
  }

  return { draw, ctx, worldToScreen, screenToWorld };
}
