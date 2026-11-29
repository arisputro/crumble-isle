// Dust, sparks, aether motes and updraft streaks. A fixed pool, drawn in world
// space so it turns with the camera; glows use additive blending.
const MAX = 720;

export function createParticles() {
  const items = [];
  const pool = [];

  function spawn(p) {
    const item = pool.pop() ?? { x: 0, y: 0, vx: 0, vy: 0, life: 0, max: 0, size: 1, color: '#fff', grav: 0, drag: 1, glow: false };
    Object.assign(item, p);
    item.max = p.life;
    items.push(item);
    if (items.length > MAX) {
      const dead = items.shift();
      if (dead) pool.push(dead);
    }
  }

  /** A burst of `count` particles at a world point. */
  function burst(x, y, count, opts = {}) {
    for (let i = 0; i < count; i += 1) {
      const angle = opts.angle ?? Math.random() * Math.PI * 2;
      const spread = opts.spread ?? Math.PI * 2;
      const speed = (opts.speed ?? 3) * (0.35 + Math.random() * 0.85);
      const a = angle + (Math.random() - 0.5) * spread;
      spawn({
        x: x + (Math.random() - 0.5) * (opts.jitter ?? 0.4),
        y: y + (Math.random() - 0.5) * (opts.jitter ?? 0.4),
        vx: Math.cos(a) * speed,
        vy: Math.sin(a) * speed,
        life: (opts.life ?? 0.6) * (0.6 + Math.random() * 0.7),
        size: (opts.size ?? 2.4) * (0.6 + Math.random() * 0.9),
        color: Array.isArray(opts.color) ? opts.color[Math.floor(Math.random() * opts.color.length)] : (opts.color ?? '#ffe4b0'),
        grav: opts.grav ?? 0,
        drag: opts.drag ?? 0.94,
        glow: opts.glow ?? false,
      });
    }
  }

  function update(dt, dir) {
    for (let i = items.length - 1; i >= 0; i -= 1) {
      const p = items[i];
      p.life -= dt;
      if (p.life <= 0) {
        pool.push(items[i]);
        items.splice(i, 1);
        continue;
      }
      p.vy += (p.grav || 0) * dir * dt * 12;
      p.vx *= Math.pow(p.drag, dt * 60);
      p.vy *= Math.pow(p.drag, dt * 60);
      p.x += p.vx * dt;
      p.y += p.vy * dt;
    }
  }

  function clear() {
    while (items.length) pool.push(items.pop());
  }

  return { items, burst, update, clear };
}
