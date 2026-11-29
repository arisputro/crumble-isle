// The scenes behind ?shot=. Each one builds a real state from the seed and then
// places the camera; nothing is drawn by hand or added after the fact.
import { AETHER, MOSS, STONE, TILE, VIEW } from './config.js';
import { MODE_PLAY, MODE_TITLE, MODE_WON } from './game.js';

function island(game, id) {
  return game.world.islands.find((i) => i.id === id);
}

function crown(world, x, from) {
  for (let y = Math.floor(from); y < world.height; y += 1) if (world.solid(x, y)) return y;
  return Math.floor(from);
}

/** Put the camera on a point without letting the follow code move it. */
function lookAt(game, x, y) {
  game.camera.x = x;
  game.camera.y = y;
  game.camera.shake = 0;
}

function settlePlayer(game, x, feetY) {
  game.player.spawn(x, feetY);
  game.player.body.onGround = true;
  game.player.body.vx = 0;
  game.player.body.vy = 0;
}

function stageTitle(game) {
  game.reset();
  game.run.mode = MODE_TITLE;
  game.run.time = 6;
  game.run.islandFade = 0;
  lookAt(game, 60, 74);
}

function stagePlay(game) {
  game.reset();
  game.run.mode = MODE_PLAY;
  game.run.time = 74;
  game.run.shards = 2;
  game.run.locksLit = 1;
  game.run.carried[1] = 11;
  game.run.carried[2] = 4;
  game.run.mined = 37;
  game.run.placed = 18;
  game.run.islandName = 'Mossfall Reach';
  game.run.islandFade = 0.9;

  const moss = island(game, 'mossfall');
  const world = game.world;
  const edge = moss.cx + moss.rx - 3;
  const y = crown(world, edge, moss.topY - 6);
  // A real bridge, laid with the blocks a Wayfarer would carry.
  for (let i = 1; i <= 9; i += 1) {
    if (world.get(edge + i, y) === 0) world.set(edge + i, y, i % 4 === 0 ? STONE : MOSS);
  }
  // A short pillar and a dug-out pocket: built and broken ground.
  world.set(edge + 3, y - 1, STONE);
  world.set(edge + 3, y - 2, STONE);
  world.breakAt(edge + 7, y - 1);
  world.set(edge + 6, y - 1, AETHER);
  world.set(edge + 6, y - 2, AETHER);
  const lock = world.locks.find((l) => l.island === 'emberdrift');
  if (lock) lock.lit = true;
  if (world.core) world.core.open = false;

  settlePlayer(game, edge + 5.5, y);
  game.player.body.facing = 1;
  game.player.body.mining = true;
  game.player.body.walk = 2.2;
  game.run.target = { x: edge + 7, y: y - 1, reach: true };
  game.run.digging = 0.55;
  game.run.message = { text: 'Aetherite +1 — the locks are waking', life: 2.4, kind: 'good' };
  game.run.prompt = { key: 'E', text: 'Light Ember Lock — 3 aetherite (2/3)' };
  lookAt(game, edge + 4.5, y - 3.4);
}

function stageInverted(game) {
  game.reset();
  game.run.mode = MODE_PLAY;
  game.run.time = 168;
  game.run.phase = 'turned';
  game.run.phaseT = 7.4;
  game.run.dir = -1;
  game.run.angle = Math.PI;
  game.camera.angle = Math.PI;
  game.run.shards = 1;
  game.run.locksLit = 2;
  game.run.carried[1] = 6;
  game.run.carried[3] = 9;
  game.run.mined = 142;
  game.run.placed = 61;
  game.run.islandName = 'Glasswind Terrace';
  game.run.islandFade = 0;
  game.run.message = { text: 'INVERSION — the realms fall upward', life: 3, kind: 'warn' };

  const world = game.world;
  for (const lock of world.locks) lock.lit = lock.island !== 'frostvault';
  const glass = island(game, 'glasswind');
  const x = glass.cx - 4;
  let bottom = glass.cy;
  for (let y = glass.cy + 2; y < glass.cy + 18; y += 1) {
    if (world.solid(x, y)) bottom = y;
  }
  // A ledge of basalt hung under the shelf: the build the inversion asks for.
  for (let i = -3; i <= 3; i += 1) {
    if (!world.solid(x + i, bottom + 1)) world.set(x + i, bottom + 1, i === 0 ? AETHER : 3);
  }
  world.set(x + 4, bottom, AETHER);
  world.set(x + 4, bottom + 1, AETHER);
  world.set(x - 5, bottom, AETHER);
  settlePlayer(game, x + 0.5, bottom + 1);
  game.player.body.onGround = true;
  game.player.body.facing = 1;
  game.player.body.mining = true;
  game.player.body.walk = 1.4;
  game.run.target = { x: x + 4, y: bottom + 1, reach: true };
  game.run.digging = 0.5;
  lookAt(game, x + 1, bottom - 3.6);
  game.particles.burst(x + 1, bottom - 1, 26, {
    color: ['#8ffff0', '#ffe4b0', '#d34f9a'], speed: 3, life: 1.4, glow: true, size: 2,
  });
  void VIEW;
}

function stageVictory(game) {
  game.reset();
  const world = game.world;
  for (const lock of world.locks) { lock.lit = true; lock.glow = 1; }
  if (world.core) world.core.open = true;
  game.run.mode = MODE_WON;
  game.run.overlayTime = 1.6;
  game.run.time = 512;
  game.run.mined = 214;
  game.run.placed = 96;
  game.run.locksLit = 3;
  game.run.shards = 6;
  game.run.falls = 2;
  game.run.islandName = 'The Skyforge';
  game.run.islandFade = 0;
  game.run.message = { text: '', life: 0, kind: 'info' };
  const forge = island(game, 'skyforge');
  settlePlayer(game, forge.cx - 2.5, crown(world, forge.cx - 3, forge.topY - 6));
  game.player.body.facing = 1;
  lookAt(game, forge.cx - 1, forge.cy - 6);
  game.particles.burst(world.core.x, world.core.y - 4, 60, {
    color: ['#ffe4b0', '#8ffff0', '#d34f9a'], speed: 6, life: 2, glow: true, size: 3,
  });
}

export function stageShot(name, game) {
  if (name === 'play') stagePlay(game);
  else if (name === 'inverted') stageInverted(game);
  else if (name === 'victory') stageVictory(game);
  else stageTitle(game);
  void TILE;
}
