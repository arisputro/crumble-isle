// The interface: lantern hearts, aetherite, the inversion dial, the hotbar and
// every screen around the game. Drawn in screen space so it never turns over.
import { AIR, GLASS, HOTBAR, INVERSION, LOCKS, TITLE, VIEW } from './config.js';
import { MODE_LOST, MODE_PAUSED, MODE_PLAY, MODE_TITLE, MODE_WON } from './game.js';

const UI = '"Trebuchet MS", "Segoe UI", sans-serif';
const SERIF = 'Georgia, "Palatino Linotype", serif';

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function spaced(ctx, text, x, y, spacing, align = 'left') {
  const chars = [...text];
  let width = 0;
  for (const c of chars) width += ctx.measureText(c).width + spacing;
  width -= spacing;
  let cx = align === 'center' ? x - width / 2 : align === 'right' ? x - width : x;
  for (const c of chars) {
    ctx.fillText(c, cx, y);
    cx += ctx.measureText(c).width + spacing;
  }
  return width;
}

function panel(ctx, x, y, w, h, alpha = 0.72) {
  ctx.save();
  rr(ctx, x, y, w, h, 12);
  const g = ctx.createLinearGradient(x, y, x, y + h);
  g.addColorStop(0, `rgba(15,20,38,${alpha})`);
  g.addColorStop(1, `rgba(9,12,24,${alpha})`);
  ctx.fillStyle = g;
  ctx.fill();
  ctx.strokeStyle = 'rgba(143,255,240,0.16)';
  ctx.lineWidth = 1;
  ctx.stroke();
  ctx.restore();
}

function lockPips(ctx, game, x, y) {
  const locks = game.world.locks;
  for (let i = 0; i < locks.length; i += 1) {
    const lit = locks[i].lit;
    const cx = x + i * 26;
    ctx.save();
    ctx.translate(cx, y);
    ctx.strokeStyle = lit ? '#8ffff0' : 'rgba(200,210,255,0.35)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(0, 0, 7, 0, Math.PI * 2);
    ctx.stroke();
    if (lit) {
      ctx.fillStyle = '#8ffff0';
      ctx.beginPath();
      ctx.arc(0, 0, 3.4, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha = 0.35;
      ctx.beginPath();
      ctx.arc(0, 0, 11, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }
}

function heart(ctx, x, y, filled) {
  ctx.save();
  ctx.translate(x, y);
  // A little field lantern: frame, glass and flame.
  ctx.strokeStyle = filled ? '#ffd9a0' : 'rgba(190,190,210,0.32)';
  ctx.fillStyle = filled ? 'rgba(255,214,150,0.16)' : 'rgba(120,120,150,0.08)';
  ctx.lineWidth = 1.6;
  rr(ctx, -8, -12, 16, 20, 5);
  ctx.fill();
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(-4, -12);
  ctx.quadraticCurveTo(0, -18, 4, -12);
  ctx.stroke();
  if (filled) {
    const g = ctx.createRadialGradient(0, 0, 0, 0, 0, 13);
    g.addColorStop(0, 'rgba(255,230,170,0.55)');
    g.addColorStop(1, 'rgba(255,190,110,0)');
    ctx.fillStyle = g;
    ctx.fillRect(-14, -14, 28, 28);
    ctx.fillStyle = '#ffe6b8';
    ctx.beginPath();
    ctx.ellipse(0, 1, 3, 5, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function shardIcon(ctx, x, y, s = 1, color = '#8ffff0') {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(0, -9);
  ctx.lineTo(6, 0);
  ctx.lineTo(0, 9);
  ctx.lineTo(-6, 0);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.45)';
  ctx.beginPath();
  ctx.moveTo(0, -9);
  ctx.lineTo(3, -1);
  ctx.lineTo(0, 2);
  ctx.lineTo(-3, -1);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function phaseInfo(game) {
  const { phase, phaseT } = game.run;
  if (phase === 'warn') return { label: 'TURNING', color: '#ff9a6a', sub: 'brace', t: phaseT, total: INVERSION.warn };
  if (phase === 'turned') return { label: 'INVERTED', color: '#8ffff0', sub: 'fall up', t: phaseT, total: INVERSION.flipped };
  return { label: 'SKY HOLDS', color: '#ffe4b0', sub: 'calm', t: phaseT, total: Math.max(1, game.run.calmTotal) };
}

function drawInversionDial(ctx, game, time) {
  const info = phaseInfo(game);
  const cx = VIEW.width - 92;
  const cy = 86;
  const r = 30;
  const frac = Math.max(0, Math.min(1, info.t / info.total));
  ctx.save();
  ctx.translate(cx, cy);
  ctx.fillStyle = 'rgba(9,12,24,0.72)';
  ctx.beginPath();
  ctx.arc(0, 0, r + 14, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(143,255,240,0.14)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.arc(0, 0, r + 14, 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(255,255,255,0.10)';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, Math.PI * 2);
  ctx.stroke();
  const pulse = game.run.phase === 'warn' ? 0.65 + 0.35 * Math.sin(time * 12) : 1;
  ctx.strokeStyle = info.color;
  ctx.globalAlpha = pulse;
  ctx.lineWidth = 5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.arc(0, 0, r, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * frac);
  ctx.stroke();
  ctx.globalAlpha = 1;
  // Gravity chevrons.
  ctx.fillStyle = info.color;
  const up = game.run.dir < 0;
  for (let i = 0; i < 2; i += 1) {
    const yy = up ? 4 + i * 7 : -4 - i * 7;
    ctx.beginPath();
    if (up) {
      ctx.moveTo(-7, yy + 5);
      ctx.lineTo(0, yy);
      ctx.lineTo(7, yy + 5);
    } else {
      ctx.moveTo(-7, yy - 5);
      ctx.lineTo(0, yy);
      ctx.lineTo(7, yy - 5);
    }
    ctx.lineWidth = 2.4;
    ctx.strokeStyle = info.color;
    ctx.stroke();
  }
  ctx.fillStyle = info.color;
  ctx.font = `bold 20px ${UI}`;
  ctx.textAlign = 'center';
  ctx.fillText(Math.max(0, Math.ceil(info.t)), 0, 7);
  ctx.textAlign = 'left';
  ctx.font = `bold 10px ${UI}`;
  ctx.fillStyle = 'rgba(230,240,255,0.72)';
  ctx.textAlign = 'center';
  spaced(ctx, info.label, 0, r + 30, 1.4, 'center');
  ctx.textAlign = 'left';
  ctx.restore();
}

function drawHUD(ctx, game, mouse, meta, time) {
  const run = game.run;

  // Survival panel.
  panel(ctx, 22, 20, 236, 96, 0.66);
  for (let i = 0; i < game.run.maxHearts; i += 1) heart(ctx, 48 + i * 30, 48, i < run.hearts);
  shardIcon(ctx, 164, 48, 1.1, run.shards > 0 ? '#8ffff0' : 'rgba(160,180,200,0.4)');
  ctx.font = `bold 18px ${UI}`;
  ctx.fillStyle = run.shards > 0 ? '#c8fff6' : 'rgba(190,205,225,0.5)';
  ctx.fillText(String(run.shards), 182, 55);
  ctx.font = `11px ${UI}`;
  ctx.fillStyle = 'rgba(210,220,240,0.55)';
  ctx.fillText('AETHERITE', 182, 70);
  ctx.fillStyle = 'rgba(230,240,255,0.86)';
  ctx.font = `bold 12px ${UI}`;
  spaced(ctx, 'LIGHT THE SKY LOCKS', 40, 94, 1.2);
  lockPips(ctx, game, 44, 104);
  ctx.fillStyle = 'rgba(210,220,240,0.55)';
  ctx.font = `11px ${UI}`;
  ctx.fillText(`${run.locksLit} / 3`, 128, 108);

  drawInversionDial(ctx, game, time);

  // Hotbar.
  const slots = HOTBAR.length;
  const sw = 62;
  const gap = 8;
  const total = slots * sw + (slots - 1) * gap;
  const hx = VIEW.width / 2 - total / 2;
  const hy = VIEW.height - 86;
  ctx.save();
  ctx.fillStyle = 'rgba(6,9,18,0.55)';
  rr(ctx, hx - 12, hy - 12, total + 24, sw + 24, 14);
  ctx.fill();
  for (let i = 0; i < slots; i += 1) {
    const id = HOTBAR[i];
    const x = hx + i * (sw + gap);
    const sel = i === run.slot;
    ctx.save();
    rr(ctx, x, hy, sw, sw, 9);
    ctx.fillStyle = sel ? 'rgba(143,255,240,0.14)' : 'rgba(18,24,42,0.85)';
    ctx.fill();
    ctx.strokeStyle = sel ? '#8ffff0' : 'rgba(200,215,255,0.12)';
    ctx.lineWidth = sel ? 2 : 1;
    ctx.stroke();
    // Block swatch.
    const col = ['#3f8f5e', '#4b5468', '#343a48', '#a8cfe2'][i];
    const top = ['#79c77f', '#68738c', '#4a5264', '#e2f5ff'][i];
    ctx.fillStyle = col;
    ctx.fillRect(x + 14, hy + 14, 34, 34);
    ctx.fillStyle = top;
    ctx.fillRect(x + 14, hy + 14, 34, 6);
    ctx.fillStyle = 'rgba(0,0,0,0.25)';
    ctx.fillRect(x + 14, hy + 44, 34, 4);
    const count = run.carried[id] ?? 0;
    ctx.font = `bold 13px ${UI}`;
    ctx.fillStyle = count > 0 ? '#eef6ff' : 'rgba(180,195,215,0.35)';
    ctx.textAlign = 'right';
    ctx.fillText(String(count), x + sw - 8, hy + sw - 8);
    ctx.textAlign = 'left';
    ctx.font = `10px ${UI}`;
    ctx.fillStyle = sel ? '#8ffff0' : 'rgba(210,220,240,0.45)';
    ctx.fillText(String(i + 1), x + 8, hy + 16);
    ctx.restore();
  }
  ctx.restore();
  // Selected block name.
  const names = ['Mosscap', 'Deepstone', 'Basalt', 'Frostquarz'];
  ctx.font = `12px ${UI}`;
  ctx.fillStyle = 'rgba(230,240,255,0.62)';
  ctx.textAlign = 'center';
  ctx.fillText(names[run.slot], VIEW.width / 2, hy - 22);
  ctx.textAlign = 'left';

  // Island banner.
  if (run.islandFade > 0) {
    const a = Math.min(1, run.islandFade / 0.8) * Math.min(1, (3 - run.islandFade) * 3 + 0.2);
    ctx.save();
    ctx.globalAlpha = a;
    ctx.font = `italic 15px ${SERIF}`;
    ctx.fillStyle = 'rgba(255,228,176,0.75)';
    spaced(ctx, '— ' + run.islandName.toUpperCase() + ' —', 26, 156, 2.2);
    ctx.restore();
  }

  // Message.
  if (run.message.life > 0) {
    const m = run.message;
    const a = Math.min(1, m.life * 2.2);
    ctx.save();
    ctx.globalAlpha = a;
    ctx.font = `bold 15px ${UI}`;
    const w = ctx.measureText(m.text).width;
    const mx = VIEW.width / 2;
    const my = VIEW.height - 138;
    ctx.fillStyle = 'rgba(6,9,18,0.7)';
    rr(ctx, mx - w / 2 - 18, my - 19, w + 36, 32, 16);
    ctx.fill();
    ctx.strokeStyle = m.kind === 'bad' ? 'rgba(255,120,110,0.6)' : m.kind === 'warn' ? 'rgba(255,180,110,0.6)' : m.kind === 'good' ? 'rgba(143,255,240,0.6)' : 'rgba(210,225,255,0.2)';
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.fillStyle = m.kind === 'bad' ? '#ffb3a6' : m.kind === 'warn' ? '#ffd0a0' : m.kind === 'good' ? '#b6fff0' : '#e8f0ff';
    ctx.textAlign = 'center';
    ctx.fillText(m.text, mx, my + 3);
    ctx.textAlign = 'left';
    ctx.restore();
  }

  // Interaction prompt.
  if (run.prompt) {
    const y = VIEW.height - 168;
    ctx.save();
    ctx.font = `13px ${UI}`;
    const text = run.prompt.text;
    const w = ctx.measureText(text).width;
    ctx.fillStyle = 'rgba(9,13,26,0.8)';
    rr(ctx, VIEW.width / 2 - w / 2 - 32, y - 18, w + 64, 34, 17);
    ctx.fill();
    ctx.strokeStyle = 'rgba(143,255,240,0.35)';
    ctx.stroke();
    ctx.fillStyle = '#8ffff0';
    ctx.font = `bold 12px ${UI}`;
    rr(ctx, VIEW.width / 2 - w / 2 - 22, y - 12, 22, 22, 5);
    ctx.fill();
    ctx.fillStyle = '#071018';
    ctx.textAlign = 'center';
    ctx.fillText(run.prompt.key, VIEW.width / 2 - w / 2 - 11, y + 3);
    ctx.fillStyle = '#e8f0ff';
    ctx.font = `13px ${UI}`;
    ctx.textAlign = 'left';
    ctx.fillText(text, VIEW.width / 2 - w / 2 + 10, y + 3);
    ctx.restore();
  }

  // Controls hint.
  ctx.save();
  ctx.globalAlpha = 0.55;
  ctx.font = `11px ${UI}`;
  ctx.fillStyle = '#cfe0f5';
  ctx.textAlign = 'right';
  ctx.fillText('A / D move   SPACE jump twice   MOUSE mine & build   1-4 select   E use   ESC pause', VIEW.width - 24, VIEW.height - 22);
  ctx.textAlign = 'left';
  if (meta.muted) {
    ctx.fillStyle = 'rgba(255,180,160,0.8)';
    ctx.fillText('MUTED (M)', 24, VIEW.height - 22);
  }
  ctx.restore();

  // Crosshair.
  ctx.save();
  ctx.strokeStyle = 'rgba(255,240,210,0.75)';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.arc(mouse.x, mouse.y, 6, 0, Math.PI * 2);
  ctx.moveTo(mouse.x - 11, mouse.y);
  ctx.lineTo(mouse.x - 3, mouse.y);
  ctx.moveTo(mouse.x + 3, mouse.y);
  ctx.lineTo(mouse.x + 11, mouse.y);
  ctx.moveTo(mouse.x, mouse.y - 11);
  ctx.lineTo(mouse.x, mouse.y - 3);
  ctx.moveTo(mouse.x, mouse.y + 3);
  ctx.lineTo(mouse.x, mouse.y + 11);
  ctx.stroke();
  ctx.restore();

  void time;
}

function logo(ctx, cx, y, time) {
  ctx.save();
  ctx.textAlign = 'center';
  const grad = ctx.createLinearGradient(0, y - 70, 0, y + 6);
  grad.addColorStop(0, '#f4fff9');
  grad.addColorStop(0.45, '#8ffff0');
  grad.addColorStop(0.8, '#ffe4b0');
  grad.addColorStop(1, '#e8a15c');
  ctx.font = `bold 108px ${SERIF}`;
  ctx.shadowColor = 'rgba(143,255,240,0.35)';
  ctx.shadowBlur = 34;
  ctx.fillStyle = grad;
  spaced(ctx, TITLE.name, cx, y, 8, 'center');
  ctx.shadowBlur = 0;
  ctx.lineWidth = 1.2;
  ctx.strokeStyle = 'rgba(255,240,210,0.22)';
  spaced(ctx, TITLE.name, cx, y, 8, 'center');
  // A thin sunline through the wordmark.
  ctx.strokeStyle = 'rgba(255,228,176,0.45)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(cx - 300, y + 22);
  ctx.lineTo(cx + 300, y + 22);
  ctx.stroke();
  ctx.font = `bold 17px ${UI}`;
  ctx.fillStyle = 'rgba(255,228,176,0.9)';
  spaced(ctx, TITLE.tagline, cx, y + 58, 8.4, 'center');
  ctx.restore();
  void time;
}

function drawTitle(ctx, game, meta, time) {
  const g = ctx.createLinearGradient(0, 0, 0, VIEW.height);
  g.addColorStop(0, 'rgba(4,6,16,0.86)');
  g.addColorStop(0.55, 'rgba(4,6,16,0.42)');
  g.addColorStop(1, 'rgba(4,6,16,0.86)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);

  logo(ctx, VIEW.width / 2, 236, time);

  ctx.save();
  ctx.textAlign = 'center';
  ctx.font = `italic 19px ${SERIF}`;
  ctx.fillStyle = 'rgba(230,242,255,0.8)';
  ctx.fillText(TITLE.pitch, VIEW.width / 2, 344);

  const pulse = 0.7 + 0.3 * Math.sin(time * 2.2);
  const bw = 344;
  const bx = VIEW.width / 2 - bw / 2;
  const by = 402;
  ctx.globalAlpha = 1;
  rr(ctx, bx, by, bw, 58, 29);
  ctx.fillStyle = 'rgba(10,18,32,0.72)';
  ctx.fill();
  ctx.strokeStyle = `rgba(143,255,240,${0.35 + pulse * 0.45})`;
  ctx.lineWidth = 1.6;
  ctx.stroke();
  ctx.font = `bold 16px ${UI}`;
  ctx.fillStyle = '#f2fffb';
  spaced(ctx, 'PRESS ENTER TO DESCEND', VIEW.width / 2, by + 36, 3.2, 'center');
  ctx.restore();

  // Cards along the bottom.
  panel(ctx, 60, VIEW.height - 190, 366, 140, 0.55);
  ctx.font = `bold 12px ${UI}`;
  ctx.fillStyle = '#8ffff0';
  spaced(ctx, 'THE WAYFARER', 82, VIEW.height - 162, 2);
  ctx.font = `13px ${UI}`;
  ctx.fillStyle = 'rgba(228,238,255,0.82)';
  const lines = [
    'A / D — walk        SPACE — jump, twice',
    'MOUSE — mine left, build right',
    '1 – 4 — choose block      E — use',
    'ESC — pause              M — mute',
  ];
  lines.forEach((line, i) => ctx.fillText(line, 82, VIEW.height - 136 + i * 24));

  panel(ctx, VIEW.width - 426, VIEW.height - 190, 366, 140, 0.55);
  ctx.font = `bold 12px ${UI}`;
  ctx.fillStyle = '#ffe4b0';
  spaced(ctx, 'THE CHARGE', VIEW.width - 404, VIEW.height - 162, 2);
  ctx.font = `13px ${UI}`;
  ctx.fillStyle = 'rgba(228,238,255,0.82)';
  const goals = [
    'Light the three Sky Locks with aetherite.',
    'When the sky turns, so does down — fall up,',
    'mine the undersides, keep your bridges honest.',
    'Then climb the great updraft and reforge the core.',
  ];
  goals.forEach((line, i) => ctx.fillText(line, VIEW.width - 404, VIEW.height - 136 + i * 22));

  ctx.save();
  ctx.textAlign = 'center';
  ctx.font = `12px ${UI}`;
  ctx.fillStyle = 'rgba(210,220,240,0.55)';
  const best = meta.best > 0 ? `   ·   BEST REFORGE ${formatTime(meta.best)}` : '';
  ctx.fillText(`SKYFORGE — THE SHATTERED REALMS${best}`, VIEW.width / 2, VIEW.height - 24);
  ctx.restore();
}

function formatTime(seconds) {
  const s = Math.max(0, Math.floor(seconds));
  const m = Math.floor(s / 60);
  const r = s % 60;
  return `${m}:${String(r).padStart(2, '0')}`;
}

function drawPause(ctx, game) {
  ctx.fillStyle = 'rgba(4,7,15,0.72)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  const w = 460;
  const h = 300;
  const x = VIEW.width / 2 - w / 2;
  const y = VIEW.height / 2 - h / 2;
  panel(ctx, x, y, w, h, 0.92);
  ctx.save();
  ctx.textAlign = 'center';
  ctx.font = `bold 36px ${SERIF}`;
  ctx.fillStyle = '#eaf4ff';
  spaced(ctx, 'PAUSED', VIEW.width / 2, y + 68, 6, 'center');
  ctx.font = `13px ${UI}`;
  ctx.fillStyle = 'rgba(220,235,255,0.75)';
  const lines = [
    'The sky is holding still for you.',
    '',
    'A / D walk   ·   SPACE double jump   ·   MOUSE mine & build',
    '1-4 block   ·   E use   ·   M mute',
    '',
    'ESC or ENTER to return',
  ];
  lines.forEach((l, i) => ctx.fillText(l, VIEW.width / 2, y + 118 + i * 24));
  ctx.restore();
  void game;
}

function drawEnd(ctx, game, won, time) {
  const t = game.run.overlayTime ?? 0;
  const a = Math.min(1, t * 1.4);
  ctx.save();
  ctx.globalAlpha = 1;
  const g = ctx.createRadialGradient(VIEW.width / 2, VIEW.height / 2, 60, VIEW.width / 2, VIEW.height / 2, 760);
  if (won) {
    g.addColorStop(0, 'rgba(40,32,16,0.55)');
    g.addColorStop(1, 'rgba(4,7,15,0.94)');
  } else {
    g.addColorStop(0, 'rgba(38,10,16,0.6)');
    g.addColorStop(1, 'rgba(3,5,12,0.95)');
  }
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);

  const w = 620;
  const h = 400;
  const x = VIEW.width / 2 - w / 2;
  const y = VIEW.height / 2 - h / 2 + (1 - a) * 20;
  ctx.globalAlpha = a;
  panel(ctx, x, y, w, h, 0.9);
  ctx.textAlign = 'center';
  ctx.font = `bold 42px ${SERIF}`;
  ctx.fillStyle = won ? '#ffe4a8' : '#ffb3a6';
  spaced(ctx, won ? 'THE SKY IS FORGED' : 'THE VOID CLAIMS YOU', VIEW.width / 2, y + 78, 2.5, 'center');
  ctx.font = `italic 15px ${SERIF}`;
  ctx.fillStyle = 'rgba(235,242,255,0.8)';
  ctx.fillText(won ? 'The shattered realms knit back into one sky.' : 'A lantern goes out; the islands drift on without you.', VIEW.width / 2, y + 110);

  const stats = [
    ['TIME', formatTime(game.run.time)],
    ['AETHERITE MINED', String(game.run.aetherMined ?? 0)],
    ['BLOCKS MINED', String(game.run.mined)],
    ['BLOCKS LAID', String(game.run.placed)],
    ['FALLS', String(game.run.falls ?? 0)],
    ['LOCKS LIT', `${game.run.locksLit} / 3`],
  ];
  ctx.font = `11px ${UI}`;
  for (let i = 0; i < stats.length; i += 1) {
    const col = i % 3;
    const row = Math.floor(i / 3);
    const sx = x + 84 + col * 176;
    const sy = y + 168 + row * 62;
    ctx.fillStyle = 'rgba(200,215,240,0.55)';
    spaced(ctx, stats[i][0], sx, sy, 1.2, 'center');
    ctx.font = `bold 24px ${SERIF}`;
    ctx.fillStyle = '#eef7ff';
    ctx.fillText(stats[i][1], sx, sy + 28);
    ctx.font = `11px ${UI}`;
  }
  const pulse = 0.7 + 0.3 * Math.sin(time * 2.4);
  ctx.globalAlpha = a * pulse;
  ctx.font = `bold 14px ${UI}`;
  ctx.fillStyle = won ? '#8ffff0' : '#ffd2a8';
  spaced(ctx, won ? 'ENTER — RUN AGAIN      ESC — TITLE' : 'ENTER — TRY AGAIN      ESC — TITLE', VIEW.width / 2, y + h - 42, 2.2, 'center');
  ctx.restore();
}

export function createHUD() {
  return {
    draw(ctx, game, mouse, meta) {
      const time = (performance.now() / 1000) % 1000;
      const mode = game.run.mode;
      if (mode === MODE_PLAY) drawHUD(ctx, game, mouse, meta, time);
      if (mode === MODE_TITLE) drawTitle(ctx, game, meta, time);
      if (mode === MODE_PAUSED) { drawHUD(ctx, game, mouse, meta, time); drawPause(ctx, game); }
      if (mode === MODE_WON) { drawHUD(ctx, game, mouse, meta, time); drawEnd(ctx, game, true, time); }
      if (mode === MODE_LOST) { drawHUD(ctx, game, mouse, meta, time); drawEnd(ctx, game, false, time); }
    },
  };
}

export { formatTime };
