// The camera and the transform between the screen and the world. The sky turns
// the world over, so this is a rotation, not a flip: 180 degrees at full inversion.
import { TILE, VIEW } from './config.js';

export function createCamera() {
  return { x: 0, y: 0, angle: 0, shake: 0 };
}

/** The zoom that keeps the screen covered while the world is mid-turn. */
export function turnZoom(angle) {
  return 1 + 0.42 * Math.sin(angle);
}

/** World tile coordinates -> screen pixels. */
export function worldToScreen(camera, wx, wy) {
  const zoom = turnZoom(camera.angle);
  const dx = (wx - camera.x) * TILE;
  const dy = (wy - camera.y) * TILE;
  const cos = Math.cos(camera.angle);
  const sin = Math.sin(camera.angle);
  return {
    x: VIEW.width / 2 + (dx * cos - dy * sin) * zoom,
    y: VIEW.height / 2 + (dx * sin + dy * cos) * zoom,
  };
}

/** Screen pixels -> world tile coordinates. */
export function screenToWorld(camera, px, py) {
  const zoom = turnZoom(camera.angle);
  const dx = (px - VIEW.width / 2) / zoom;
  const dy = (py - VIEW.height / 2) / zoom;
  const cos = Math.cos(camera.angle);
  const sin = Math.sin(camera.angle);
  return {
    x: camera.x + (dx * cos + dy * sin) / TILE,
    y: camera.y + (-dx * sin + dy * cos) / TILE,
  };
}

/** Keep the camera on the player, easing, and never past the world's edge. */
export function follow(camera, player, world, dt, rate = 7) {
  const targetX = player.x + player.w / 2;
  const targetY = player.y + player.h / 2;
  const k = 1 - Math.exp(-rate * dt);
  camera.x += (targetX - camera.x) * k;
  camera.y += (targetY - camera.y) * k;
  const halfW = (VIEW.width / TILE) * 0.5;
  const halfH = (VIEW.height / TILE) * 0.5;
  camera.x = Math.max(halfW, Math.min(world.width - halfW, camera.x));
  camera.y = Math.max(halfH, Math.min(world.height - halfH, camera.y));
  if (camera.shake > 0) camera.shake = Math.max(0, camera.shake - dt * 2.4);
}
