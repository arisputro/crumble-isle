// Boot, the fixed-step loop, and the screens around a run. The world is the same
// for a seed; ?shot=title|play|inverted|victory stages a scene for a screenshot.
import { BEST_KEY, HEARTS, STEP, VIEW } from './config.js';
import { createGame, MODE_LOST, MODE_PAUSED, MODE_PLAY, MODE_TITLE, MODE_WON } from './game.js';
import { createInput } from './input.js';
import { createRenderer } from './render.js';
import { createHUD } from './hud.js';
import { stageShot } from './shots.js';
import { toggleMute, unlockAudio } from './audio.js';

const MAX_FRAME = 0.25;
const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
canvas.width = VIEW.width;
canvas.height = VIEW.height;
const game = createGame(seed);
game.run.maxHearts = HEARTS;
const renderer = createRenderer(canvas);
const hud = createHUD();

const errors = [];
window.addEventListener('error', (e) => errors.push(String(e.message)));
window.addEventListener('unhandledrejection', (e) => errors.push(String(e.reason)));

function readBest() {
  try {
    return Number.parseInt(window.localStorage.getItem(BEST_KEY) ?? '0', 10) || 0;
  } catch {
    return 0;
  }
}

function writeBest(seconds) {
  try {
    window.localStorage.setItem(BEST_KEY, String(Math.floor(seconds)));
  } catch {
    // Private mode: the best lasts this visit.
  }
}

const meta = { best: readBest(), muted: false };

function cinematicCamera(time) {
  const cam = game.camera;
  cam.x = 60 + Math.sin(time * 0.07) * 6;
  cam.y = 74 + Math.cos(time * 0.05) * 4;
  cam.angle = 0;
  cam.shake = 0;
}

function runShot(name) {
  const fixedTime = 7.25;
  stageShot(name, game);
  meta.best = 431;
  const mouse = { x: VIEW.width * 0.63, y: VIEW.height * 0.46 };
  let painted = 0;
  function paint() {
    renderer.draw(game, mouse, fixedTime);
    hud.draw(renderer.ctx, game, mouse, meta);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  const input = createInput(canvas);
  let accumulator = 0;
  let last = performance.now();
  let clock = 0;
  // Edges are latched until a fixed step consumes them: at a high frame rate
  // many frames run no step at all, and a keypress must not fall between them.
  let pendingJump = false;
  let pendingInteract = false;
  let pendingSlot = -1;

  function frame(now) {
    requestAnimationFrame(frame);
    const raw = Math.min((now - last) / 1000, MAX_FRAME);
    last = now;
    clock += raw;
    accumulator += raw;
    const act = input.take();
    const run = game.run;
    if (act.jump) pendingJump = true;
    if (act.interact) pendingInteract = true;
    if (act.slot >= 0) pendingSlot = act.slot;

    if (act.mute) meta.muted = toggleMute();
    if (act.confirm || act.restart) unlockAudio();

    if (run.mode === MODE_TITLE) {
      cinematicCamera(clock);
      run.time += raw;
      if (act.confirm || act.click) {
        unlockAudio();
        game.begin();
      }
    } else if (run.mode === MODE_PLAY) {
      if (act.pause) {
        run.mode = MODE_PAUSED;
      } else if (act.slotNext || act.slotPrev) {
        run.slot = (run.slot + (act.slotNext ? 1 : -1) + 4) % 4;
      }
    } else if (run.mode === MODE_PAUSED) {
      if (act.pause || act.confirm) run.mode = MODE_PLAY;
    } else if (run.mode === MODE_WON || run.mode === MODE_LOST) {
      game.run.overlayTime = (game.run.overlayTime ?? 0) + raw;
      if (act.title) {
        run.mode = MODE_TITLE;
        game.reset();
        run.mode = MODE_TITLE;
      } else if (act.restart || act.confirm || act.click) {
        if (run.mode === MODE_WON) {
          if (meta.best === 0 || run.time < meta.best) {
            meta.best = Math.floor(run.time);
            writeBest(run.time);
          }
        }
        game.begin();
      }
    }

    while (accumulator >= STEP) {
      if (run.mode === MODE_PLAY || run.mode === MODE_TITLE) {
        if (run.mode === MODE_PLAY) {
          game.step(STEP, {
            move: act.move,
            jump: pendingJump,
            down: act.down,
            slot: pendingSlot,
            dig: act.dig,
            place: act.place,
            mouse: input.mouse,
            interact: pendingInteract,
          });
          pendingJump = false;
          pendingInteract = false;
          pendingSlot = -1;
        } else {
          run.time += STEP;
        }
      }
      if (run.mode !== MODE_WON && run.mode !== MODE_LOST) run.overlayTime = 0;
      accumulator -= STEP;
    }

    renderer.draw(game, input.mouse, clock);
    hud.draw(renderer.ctx, game, input.mouse, meta);

    if (run.mode === MODE_WON && meta.best === 0) {
      meta.best = Math.floor(run.time);
      writeBest(run.time);
    }
  }

  document.addEventListener('visibilitychange', () => {
    if (document.hidden && game.run.mode === MODE_PLAY) game.run.mode = MODE_PAUSED;
  });
  requestAnimationFrame(frame);
}

window.__skyforge = { game, renderer, hud, meta, seed, errors, stageShot };
window.addEventListener('pointerdown', unlockAudio, { once: true });
window.addEventListener('keydown', unlockAudio, { once: true });

if (shot) runShot(shot);
else runGame();
