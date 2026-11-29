// The rules of a run. A Wayfarer crosses the Shattered Realms to light three Sky
// Locks and reforge the core at the Skyforge. Every so often the realms invert:
// gravity turns over, the sky follows it, and the underside becomes the floor.
import {
  AETHER, AIR, ASH, BLOCKS, CORE, EMBER, GLASS, HEARTS, HOTBAR, INVERSION, PLAYER,
  RUNE, SKY,
} from './config.js';
import { createWorld } from './world.js';
import { createPlayer } from './player.js';
import { createParticles } from './particles.js';
import { createCamera, follow, screenToWorld } from './camera.js';
import { sfx } from './audio.js';

export const MODE_TITLE = 'title';
export const MODE_PLAY = 'play';
export const MODE_PAUSED = 'paused';
export const MODE_WON = 'won';
export const MODE_LOST = 'lost';

const DROP_INTO = { [ASH]: null, [GLASS]: 'frost' };

export function createGame(seed) {
  const world = createWorld(seed);
  const player = createPlayer();
  const particles = createParticles();
  const camera = createCamera();

  const run = {
    mode: MODE_TITLE,
    time: 0,
    hearts: HEARTS,
    shards: 0,
    carried: { 1: 18, 2: 6, 3: 0, 4: 0 },
    slot: 0,
    mined: 0,
    placed: 0,
    deaths: 0,
    falls: 0,
    aetherMined: 0,
    maxHearts: HEARTS,
    overlayTime: 0,
    phase: 'calm',
    phaseT: INVERSION.firstCalm,
    angle: 0,
    dir: 1,
    calmTotal: INVERSION.calm,
    flash: 0,
    message: { text: '', life: 0, kind: 'info' },
    islandName: 'Mossfall Reach',
    islandFade: 3,
    prompt: null,
    target: null,
    spawn: { x: 0, y: 0 },
    locksLit: 0,
    digging: 0,
    placeCd: 0,
    digClock: 0,
    ending: 0,
    parsedLocks: [],
  };

  let progress = { x: -1, y: -1, t: 0 };
  let shownIsland = '';

  function say(text, kind = 'info', life = 2.6) {
    run.message = { text, life, kind };
  }

  function allLocksLit() {
    return world.locks.every((lock) => lock.lit);
  }

  function reset() {
    world.generate();
    const start = world.shrines.find((s) => s.island === 'mossfall') ?? world.shrines[0];
    run.spawn = { x: start.x, y: start.y };
    player.spawn(start.x, start.y);
    Object.assign(run, {
      time: 0, hearts: HEARTS, shards: 0, slot: 0, mined: 0, placed: 0, deaths: 0, falls: 0, aetherMined: 0,
      phase: 'calm', phaseT: INVERSION.firstCalm, angle: 0, dir: 1,
      calmTotal: INVERSION.calm, flash: 0, locksLit: 0, digging: 0, placeCd: 0,
      ending: 0, overlayTime: 0, islandName: 'Mossfall Reach', islandFade: 3,
    });
    run.carried = { 1: 18, 2: 6, 3: 0, 4: 0 };
    run.message = { text: 'Light the three Sky Locks', life: 3.4, kind: 'info' };
    progress = { x: -1, y: -1, t: 0 };
    particles.clear();
    camera.x = start.x;
    camera.y = start.y;
    camera.angle = 0;
    camera.shake = 0;
    shownIsland = 'Mossfall Reach';
    follow(camera, player.body, world, 1, 1000);
  }

  /** Begin the run from the title screen. */
  function begin() {
    reset();
    run.mode = MODE_PLAY;
  }

  function setPhase(phase) {
    run.phase = phase;
    if (phase === 'warn') {
      run.phaseT = INVERSION.warn;
      sfx.warn();
      say('The sky is turning', 'warn', 2.2);
    } else if (phase === 'turned') {
      run.phaseT = INVERSION.flipped;
      run.dir = -1;
      run.flash = 0.8;
      camera.shake = 0.9;
      sfx.turn();
      say('INVERSION — the realms fall upward', 'warn', 3);
      particles.burst(player.body.x + player.body.w / 2, player.body.y + player.body.h / 2, 30, {
        color: ['#8ffff0', '#ffe4b0', '#d34f9a'], speed: 5, life: 1.2, glow: true, size: 2,
      });
    } else if (phase === 'calm') {
      run.dir = 1;
      run.phaseT = run.calmTotal;
      run.flash = 0.55;
      camera.shake = 0.7;
      sfx.turn();
      say('The sky settles', 'info', 2);
    }
  }

  function damage(amount, text) {
    const b = player.body;
    if (b.iFrames > 0 || run.mode !== MODE_PLAY) return;
    run.hearts = Math.max(0, run.hearts - amount);
    b.iFrames = 1.3;
    b.hurt = 0.45;
    camera.shake = 0.55;
    run.flash = 0.5;
    sfx.hurt();
    say(text, 'bad', 2);
    particles.burst(b.x + b.w / 2, b.y + b.h / 2, 12, { color: ['#ff8a6a', '#ffd27a'], speed: 4, life: 0.7 });
    if (run.hearts <= 0) lose();
  }

  function lose() {
    if (run.mode !== MODE_PLAY) return;
    run.mode = MODE_LOST;
    run.ending = 0;
    run.deaths += 1;
    sfx.lose();
  }

  function respawn() {
    const b = player.body;
    player.spawn(run.spawn.x, run.spawn.y);
    b.iFrames = 2;
    b.vx = 0;
    b.vy = 0;
    camera.x = run.spawn.x;
    camera.y = run.spawn.y;
    run.flash = 0.7;
    say('The Void takes a lantern — back to the last shrine', 'bad', 2.8);
    particles.burst(run.spawn.x, run.spawn.y - 1, 22, { color: ['#8ffff0', '#ffe4b0'], speed: 4, life: 1, glow: true });
  }

  function ventActive(vent) {
    const cycle = (run.time + vent.offset) % vent.period;
    return cycle < 1.05;
  }

  function hazards() {
    const b = player.body;
    if (b.y > world.height + 6 || b.y < -14) {
      const before = run.hearts;
      damage(1, 'Lost to the Void');
      if (run.mode === MODE_PLAY && run.hearts < before) {
        run.falls += 1;
        respawn();
      }
      return;
    }
    for (const vent of world.vents) {
      if (!ventActive(vent)) continue;
      const nearX = b.x + b.w > vent.x - 0.9 && b.x < vent.x + 0.9;
      const nearY = b.y + b.h > vent.y - 5.2 && b.y < vent.y + 0.6;
      if (nearX && nearY) damage(1, 'Scorched by an ember vent');
    }
  }

  /** The cell the cursor points at, and whether the Wayfarer can reach it. */
  function aim(mouse) {
    if (!mouse) return null;
    const p = screenToWorld(camera, mouse.x, mouse.y);
    const cx = Math.floor(p.x);
    const cy = Math.floor(p.y);
    const b = player.body;
    const dist = Math.hypot(cx + 0.5 - (b.x + b.w / 2), cy + 0.5 - (b.y + b.h / 2));
    return { x: cx, y: cy, reach: dist <= PLAYER.reach };
  }

  function drops(id, x = 0, y = 0) {
    if (id === AETHER) {
      run.shards += 1;
      run.aetherMined = (run.aetherMined ?? 0) + 1;
      sfx.shard();
      return;
    }
    if (id === EMBER) {
      // Emberstone breaks into warm dust: no build stock, but it lights the way.
      particles.burst(x, y, 6, { color: ['#ff9a4f', '#ffe4b0', '#e07a3a'], speed: 3.2, life: 0.6, glow: true, size: 2 });
      return;
    }
    if (id === GLASS) {
      run.carried[4] = (run.carried[4] ?? 0) + 1;
      return;
    }
    if (BLOCKS[id].drop !== null && BLOCKS[id].drop !== undefined) {
      const key = BLOCKS[id].drop;
      if (key in run.carried) run.carried[key] += 1;
    }
    void DROP_INTO;
  }

  function mine(dt, cell) {
    const b = player.body;
    if (!cell || !cell.reach) {
      progress = { x: -1, y: -1, t: 0 };
      b.mining = false;
      return;
    }
    const id = world.get(cell.x, cell.y);
    const def = BLOCKS[id];
    if (id === AIR || def.hardness === Infinity) {
      b.mining = false;
      progress = { x: -1, y: -1, t: 0 };
      return;
    }
    if (progress.x !== cell.x || progress.y !== cell.y) progress = { x: cell.x, y: cell.y, t: 0 };
    b.mining = true;
    progress.t += dt;
    run.digging = progress.t / Math.max(0.001, def.hardness);
    run.digClock -= dt;
    if (run.digClock <= 0) {
      run.digClock = 0.09;
      sfx.dig(id);
      particles.burst(cell.x + 0.5, cell.y + 0.5, 2, {
        color: [def.face, def.dark, def.top], speed: 2.4, life: 0.45, size: 2, grav: 0.5,
      });
    }
    if (progress.t >= def.hardness) {
      const broke = world.breakAt(cell.x, cell.y);
      if (broke !== AIR) {
        run.mined += 1;
        drops(broke, cell.x + 0.5, cell.y + 0.5);
        particles.burst(cell.x + 0.5, cell.y + 0.5, 8, {
          color: [def.face, def.top, def.dark], speed: 4, life: 0.7, size: 2.6, grav: 0.7,
        });
        sfx.breakBlock(id);
        if (broke === AETHER) {
          say('Aetherite +1', 'good', 1.6);
          particles.burst(cell.x + 0.5, cell.y + 0.5, 10, { color: ['#8ffff0', '#b6fff0'], speed: 3.4, life: 1, glow: true });
        }
      }
      progress = { x: -1, y: -1, t: 0 };
      run.digging = 0;
      b.mining = false;
    }
  }

  function place(cell) {
    const b = player.body;
    const slotId = HOTBAR[run.slot];
    if (!cell || !cell.reach || !slotId) return false;
    if (run.carried[slotId] <= 0) {
      sfx.denied();
      say('No blocks of that kind', 'bad', 1.4);
      return false;
    }
    if (world.get(cell.x, cell.y) !== AIR) return false;
    if (player.overlaps(cell.x, cell.y)) return false;
    if (!world.inside(cell.x, cell.y)) return false;
    if (!world.place(cell.x, cell.y, slotId)) return false;
    run.carried[slotId] -= 1;
    run.placed += 1;
    sfx.place();
    const def = BLOCKS[slotId];
    particles.burst(cell.x + 0.5, cell.y + 0.5, 5, { color: [def.face, def.top], speed: 2.2, life: 0.4, size: 2 });
    return true;
  }

  function nearestLock() {
    const b = player.body;
    let best = null;
    let bestD = 3.4;
    for (const lock of world.locks) {
      const d = Math.hypot(lock.x - (b.x + b.w / 2), lock.y - (b.y + b.h / 2));
      if (d < bestD) { best = lock; bestD = d; }
    }
    return best;
  }

  function nearestShrine() {
    const b = player.body;
    let best = null;
    let bestD = 2.8;
    for (const shrine of world.shrines) {
      const d = Math.hypot(shrine.x - (b.x + b.w / 2), shrine.y - (b.y + b.h / 2));
      if (d < bestD) { best = shrine; bestD = d; }
    }
    return best;
  }

  function atCore() {
    const core = world.core;
    if (!core) return false;
    const b = player.body;
    return Math.hypot(core.x - (b.x + b.w / 2), core.y - (b.y + b.h / 2)) < 4.2;
  }

  function interact() {
    if (run.mode !== MODE_PLAY) return;
    const lock = nearestLock();
    if (lock) {
      if (lock.lit) { say(`${lock.title} is already singing`, 'info', 1.8); return; }
      if (run.shards < lock.need) {
        sfx.denied();
        say(`The lock wants ${lock.need} aetherite — you carry ${run.shards}`, 'bad', 2.2);
        return;
      }
      run.shards -= lock.need;
      lock.lit = true;
      lock.glow = 1;
      run.locksLit += 1;
      run.calmTotal = INVERSION.calm + run.locksLit * INVERSION.calmPerLock;
      if (run.phase === 'calm') run.phaseT = Math.max(run.phaseT, run.calmTotal);
      sfx.lock();
      camera.shake = 0.35;
      run.flash = 0.45;
      particles.burst(lock.x, lock.y - 3, 40, {
        color: ['#8ffff0', '#ffe4b0', '#d34f9a'], speed: 6, life: 1.4, glow: true, size: 2.4,
      });
      say(`${lock.title} lit — the sky calms for longer (${run.locksLit}/3)`, 'good', 3.2);
      if (allLocksLit()) {
        world.core.open = true;
        say('All locks lit. The Forge Core is open — climb the great updraft.', 'good', 4.4);
      }
      return;
    }
    const shrine = nearestShrine();
    if (shrine) {
      if (!shrine.lit) {
        shrine.lit = true;
        sfx.shrine();
        particles.burst(shrine.x, shrine.y - 1.2, 18, { color: ['#ffe4b0', '#8ffff0'], speed: 2.6, life: 1.1, glow: true });
      }
      run.spawn = { x: shrine.x, y: shrine.y };
      say(`${shrine.title} waypoint set`, 'good', 2.2);
      return;
    }
    if (atCore()) {
      if (!allLocksLit()) {
        sfx.denied();
        say(`The core is sealed — light the Sky Locks (${run.locksLit}/3)`, 'bad', 2.4);
        return;
      }
      win();
    }
  }

  function win() {
    if (run.mode !== MODE_PLAY) return;
    run.mode = MODE_WON;
    run.ending = 0;
    sfx.win();
    particles.burst(world.core.x, world.core.y - 3, 80, {
      color: ['#ffe4b0', '#8ffff0', '#d34f9a', '#b6fff0'], speed: 8, life: 2, glow: true, size: 3,
    });
    camera.shake = 0.8;
  }

  /** True while the camera should be turning: a short easing toward the target angle. */
  function turnCamera(dt) {
    const target = run.phase === 'turned' ? Math.PI : 0;
    const k = 1 - Math.exp(-4.2 * dt);
    run.angle += (target - run.angle) * k;
    if (Math.abs(target - run.angle) < 0.002) run.angle = target;
    camera.angle = run.angle;
  }

  function promptFor() {
    if (run.mode !== MODE_PLAY) return null;
    const lock = nearestLock();
    if (lock) {
      if (lock.lit) return { key: 'E', text: `${lock.title} is lit` };
      return { key: 'E', text: `Light ${lock.title} — 3 aetherite (${run.shards}/3)` };
    }
    const shrine = nearestShrine();
    if (shrine) return { key: 'E', text: shrine.lit ? 'Set waypoint here' : 'Light this waypoint' };
    if (atCore()) return { key: 'E', text: allLocksLit() ? 'Reforge the core' : `Core sealed (${run.locksLit}/3 locks)` };
    return null;
  }

  /** One fixed step of play. */
  function step(dt, controls) {
    if (run.mode !== MODE_PLAY) return;
    run.time += dt;
    run.ending = Math.min(1, run.ending + dt * 0.6);
    run.flash = Math.max(0, run.flash - dt * 2.4);
    run.placeCd = Math.max(0, run.placeCd - dt);
    run.message.life = Math.max(0, run.message.life - dt);
    run.islandFade = Math.max(0, run.islandFade - dt);

    // The inversion clock.
    run.phaseT -= dt;
    if (run.phaseT <= 0) {
      if (run.phase === 'calm') setPhase('warn');
      else if (run.phase === 'warn') setPhase('turned');
      else setPhase('calm');
    }
    turnCamera(dt);

    world.settle(dt, run.dir);
    const jumped = player.update(dt, world, controls, run.dir);
    if (jumped) sfx.jump();
    if (player.body.landed > 0.17) {
      particles.burst(player.body.x + player.body.w / 2, player.body.y + player.body.h, 8, {
        color: ['#c9d6dc', '#7fd48a', '#e8f0ff'], speed: 2.6, life: 0.5, size: 2.2, grav: 0.5,
        angle: -Math.PI / 2, spread: 1.6,
      });
    }
    if (run.phase === 'turned' && Math.random() < 0.35) {
      particles.burst(player.body.x + player.body.w / 2 + (Math.random() - 0.5) * 3,
        player.body.y + player.body.h / 2, 1, {
        color: ['#8ffff0', '#ffe4b0'], speed: 1.6, life: 0.6, size: 1.4, glow: true,
        angle: run.dir > 0 ? -Math.PI / 2 : Math.PI / 2, spread: 0.6,
      });
    }
    if (controls.slot >= 0 && controls.slot < HOTBAR.length) run.slot = controls.slot;
    if (controls.interact) interact();

    run.target = aim(controls.mouse);
    if (run.target && !world.inside(run.target.x, run.target.y)) run.target = null;
    if (controls.dig) {
      mine(dt, run.target);
    } else {
      progress = { x: -1, y: -1, t: 0 };
      run.digging = Math.max(0, run.digging - dt * 4);
      player.body.mining = false;
    }
    if (controls.place && run.placeCd <= 0) {
      if (place(run.target)) run.placeCd = 0.12;
      else run.placeCd = 0.03;
    }

    hazards();
    particles.update(dt, run.dir);
    follow(camera, player.body, world, dt);
    run.prompt = promptFor();

    const here = world.islandAt(player.body.x + player.body.w / 2, player.body.y + player.body.h / 2);
    if (here && here.name !== shownIsland) {
      shownIsland = here.name;
      run.islandName = here.name;
      run.islandFade = 3;
    }

    // The updraft under the Skyforge: a way up, and a strong one.
    const b = player.body;
    const up = world.updraft;
    if (Math.abs(b.x + b.w / 2 - up.x) < up.halfWidth && b.y + b.h > up.y0 && b.y < up.y1) {
      b.vy -= up.force * dt;
      b.vy = Math.max(b.vy, -18);
      if (Math.random() < 0.3) {
        particles.burst(b.x + b.w / 2 + (Math.random() - 0.5) * 2, b.y + b.h, 1, {
          color: ['#8ffff0', '#c8fff6'], speed: 2, life: 0.7, glow: true, angle: -Math.PI / 2, spread: 0.4, size: 1.6,
        });
      }
    }
  }

  reset();
  return {
    world, player, particles, camera, run,
    reset, begin, step, interact, damage, respawn, aim, allLocksLit, ventActive, promptFor,
    setPhase, getMode: () => run.mode,
    sky: SKY,
  };
}
