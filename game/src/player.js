// The Wayfarer: a small, responsive body that collides with the block grid and
// treats "down" as a direction, not a fact. Two jumps, a coyote window and a
// jump buffer keep it forgiving; the gravity direction turns with the sky.
import { PLAYER } from './config.js';

const EPS = 1e-4;

export function createPlayer() {
  const body = {
    x: 0, y: 0, w: PLAYER.width, h: PLAYER.height,
    vx: 0, vy: 0, onGround: false, jumpsLeft: 2, coyote: 0, buffer: 0,
    facing: 1, walk: 0, mining: false, iFrames: 0, hurt: 0, landed: 0,
  };

  function spawn(x, y) {
    body.x = x - body.w / 2;
    body.y = y - body.h;
    body.vx = 0;
    body.vy = 0;
    body.onGround = false;
    body.jumpsLeft = PLAYER.jumps;
    body.coyote = 0;
    body.buffer = 0;
  }

  function boxHits(world, x, y) {
    const x0 = Math.floor(x + EPS);
    const x1 = Math.floor(x + body.w - EPS);
    const y0 = Math.floor(y + EPS);
    const y1 = Math.floor(y + body.h - EPS);
    for (let cy = y0; cy <= y1; cy += 1) {
      for (let cx = x0; cx <= x1; cx += 1) {
        if (world.solid(cx, cy)) return true;
      }
    }
    return false;
  }

  /** Move on one axis and stop against the first solid block. */
  function moveAxis(world, dx, dy) {
    if (dx !== 0) {
      let nx = body.x + dx;
      if (!boxHits(world, nx, body.y)) {
        body.x = nx;
      } else {
        // Creep to the contact point in small steps so the body never sticks.
        const steps = Math.ceil(Math.abs(dx) / 0.08);
        for (let i = 0; i < steps; i += 1) {
          const nx2 = body.x + dx / steps;
          if (boxHits(world, nx2, body.y)) break;
          body.x = nx2;
        }
        body.vx = 0;
      }
    }
    if (dy !== 0) {
      let ny = body.y + dy;
      if (!boxHits(world, body.x, ny)) {
        body.y = ny;
      } else {
        const steps = Math.ceil(Math.abs(dy) / 0.08);
        for (let i = 0; i < steps; i += 1) {
          const ny2 = body.y + dy / steps;
          if (boxHits(world, body.x, ny2)) break;
          body.y = ny2;
        }
        if (dy > 0) {
          body.y = Math.ceil(body.y + body.h) - body.h - 0.001;
          if (boxHits(world, body.x, body.y)) body.y = Math.floor(body.y + body.h) - body.h - 0.001;
        } else {
          body.y = Math.floor(body.y + 0.001) + 0.001;
          if (boxHits(world, body.x, body.y)) body.y = Math.ceil(body.y) + 0.001;
        }
        body.vy = 0;
      }
    }
  }

  /**
   * Advance the body. `input` is { move, jump, down }; `dir` is gravity's sign.
   * Returns true when a jump left the ground (for puffs and sound).
   */
  function update(dt, world, input, dir) {
    const move = Math.max(-1, Math.min(1, input.move));
    body.iFrames = Math.max(0, body.iFrames - dt);
    body.hurt = Math.max(0, body.hurt - dt);
    body.landed = Math.max(0, body.landed - dt);

    const target = move * PLAYER.speed;
    const accel = PLAYER.accel * (body.onGround ? 1 : 0.65);
    if (body.vx < target) body.vx = Math.min(target, body.vx + accel * dt);
    else if (body.vx > target) body.vx = Math.max(target, body.vx - accel * dt);
    if (move !== 0 && Math.abs(body.vx) > 0.2) body.facing = Math.sign(body.vx);

    // Gravity, in world space, pointing the way the realms currently fall.
    body.vy += dir * PLAYER.gravity * dt;
    if (dir > 0) body.vy = Math.min(body.vy, PLAYER.maxFall);
    else body.vy = Math.max(body.vy, -PLAYER.maxFall);
    if (input.down && body.onGround) body.vy += dir * 22 * dt;

    // Jump buffer and coyote time.
    if (body.coyote > 0) body.coyote -= dt;
    if (input.jump) body.buffer = PLAYER.buffer;
    else body.buffer = Math.max(0, body.buffer - dt);

    let jumped = false;
    if (body.buffer > 0) {
      const canGround = body.onGround || body.coyote > 0;
      if (canGround) {
        body.vy = -dir * PLAYER.jump;
        body.onGround = false;
        body.coyote = 0;
        body.buffer = 0;
        body.jumpsLeft = PLAYER.jumps - 1;
        jumped = true;
      } else if (body.jumpsLeft > 0) {
        body.vy = -dir * PLAYER.jump * 0.92;
        body.jumpsLeft -= 1;
        body.buffer = 0;
        jumped = true;
      }
    }

    const wasAir = !body.onGround;
    moveAxis(world, body.vx * dt, 0);
    moveAxis(world, 0, body.vy * dt);

    // Grounded when a solid block sits just past the feet, in gravity's direction.
    const footY = dir > 0 ? body.y + body.h + 0.06 : body.y - 0.06;
    const footX = [body.x + 0.08, body.x + body.w - 0.08];
    let ground = false;
    for (const fx of footX) if (world.solid(Math.floor(fx), Math.floor(footY))) ground = true;
    if (ground && dir * body.vy >= 0) {
      body.onGround = true;
      body.coyote = PLAYER.coyote;
      body.jumpsLeft = PLAYER.jumps;
      if (wasAir && Math.abs(body.vy) > 6) body.landed = 0.18;
      if (ground) body.vy = 0;
    } else {
      body.onGround = false;
    }
    if (body.onGround) body.coyote = PLAYER.coyote;

    if (body.onGround && Math.abs(body.vx) > 0.3) body.walk += dt * (6 + Math.abs(body.vx));
    else body.walk += dt * 1.5;

    return jumped;
  }

  /** True when a tile cell lies inside the body (used to forbid placing into yourself). */
  function overlaps(cx, cy) {
    return cx + 1 > body.x + 0.02 && cx < body.x + body.w - 0.02 &&
      cy + 1 > body.y + 0.02 && cy < body.y + body.h - 0.02;
  }

  return { body, spawn, update, overlaps, boxHits };
}
