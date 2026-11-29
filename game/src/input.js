// Keyboard and mouse, translated into a letterboxed 1280x720 surface. Edges
// (jump, use, pause…) are consumed once; mining and building stay held.
import { TILE, VIEW } from './config.js';

const MOVE_LEFT = ['KeyA', 'ArrowLeft'];
const MOVE_RIGHT = ['KeyD', 'ArrowRight'];

export function createInput(canvas) {
  const keys = new Set();
  const pressed = new Set();
  const mouse = { x: VIEW.width / 2, y: VIEW.height / 2 };
  const held = { left: false, right: false };

  function toSurface(event) {
    const rect = canvas.getBoundingClientRect();
    const scale = Math.min(rect.width / VIEW.width, rect.height / VIEW.height);
    const ox = rect.left + (rect.width - VIEW.width * scale) / 2;
    const oy = rect.top + (rect.height - VIEW.height * scale) / 2;
    return {
      x: Math.max(0, Math.min(VIEW.width, (event.clientX - ox) / scale)),
      y: Math.max(0, Math.min(VIEW.height, (event.clientY - oy) / scale)),
    };
  }

  window.addEventListener('keydown', (event) => {
    if (event.code === 'Space' || event.code.startsWith('Arrow') || event.code === 'Tab') event.preventDefault();
    if (!keys.has(event.code)) pressed.add(event.code);
    keys.add(event.code);
  });
  window.addEventListener('keyup', (event) => {
    keys.delete(event.code);
  });
  window.addEventListener('blur', () => {
    keys.clear();
    held.left = false;
    held.right = false;
  });
  canvas.addEventListener('mousemove', (event) => {
    const p = toSurface(event);
    mouse.x = p.x;
    mouse.y = p.y;
  });
  canvas.addEventListener('mousedown', (event) => {
    const p = toSurface(event);
    mouse.x = p.x;
    mouse.y = p.y;
    if (event.button === 0) {
      held.left = true;
      pressed.add('click');
    }
    if (event.button === 2) held.right = true;
    pressed.add(event.button === 2 ? 'place' : 'dig');
  });
  window.addEventListener('mouseup', (event) => {
    if (event.button === 0) held.left = false;
    if (event.button === 2) held.right = false;
  });
  canvas.addEventListener('contextmenu', (event) => event.preventDefault());
  canvas.addEventListener('wheel', (event) => {
    event.preventDefault();
    pressed.add(event.deltaY > 0 ? 'slotNext' : 'slotPrev');
  }, { passive: false });
  window.addEventListener('pointerdown', () => pressed.add('gesture'), { once: true });

  function take() {
    const move = (MOVE_LEFT.some((k) => keys.has(k)) ? -1 : 0) + (MOVE_RIGHT.some((k) => keys.has(k)) ? 1 : 0);
    let slot = -1;
    for (let i = 1; i <= 4; i += 1) {
      if (pressed.has(`Digit${i}`) || pressed.has(`Numpad${i}`)) slot = i - 1;
    }
    const out = {
      move,
      jump: pressed.has('Space'),
      down: keys.has('KeyS') || keys.has('ArrowDown'),
      dig: held.left,
      place: held.right,
      mouse,
      slot,
      interact: pressed.has('KeyE'),
      confirm: pressed.has('Enter') || pressed.has('NumpadEnter'),
      click: pressed.has('click'),
      pause: pressed.has('Escape') || pressed.has('KeyP'),
      restart: pressed.has('KeyR'),
      mute: pressed.has('KeyM'),
      slotNext: pressed.has('slotNext'),
      slotPrev: pressed.has('slotPrev'),
      title: pressed.has('Escape'),
    };
    pressed.clear();
    return out;
  }

  return {
    take,
    mouse,
    get position() { return { x: mouse.x / TILE, y: mouse.y / TILE }; },
  };
}
