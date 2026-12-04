// Boot and the one loop: input is read every frame, the world advances in fixed
// 1/60 s steps (several in a slow frame, none in a fast one), and the renderer paints
// what is there. The game moves between five screens: title, play, paused, help and
// game over.
//
// ?seed=N fixes the starfield. ?shot=start|play|discovery|end (with &seed=N) stages
// that scene instead of running the loop, paints it twice and sets
// window.__shotReady for a screenshot.
import { BEST_KEY, STEP } from './config.js';
import { createRandom } from './random.js';
import { createWorld, EVENT_CACHE, EVENT_DISCOVERED, EVENT_OVER, EVENT_REFUEL, worldPosition } from './world.js';
import { ACTION_CONFIRM, ACTION_HELP, ACTION_PAUSE, createInput } from './input.js';
import { createAudio } from './audio.js';
import {
  HELP_BUTTON, SCAN_BUTTON, SCREEN_HELP, SCREEN_OVER, SCREEN_PAUSED, SCREEN_PLAY,
  SCREEN_TITLE, createRenderer,
} from './render.js';
import { stageShot } from './shots.js';

/** The longest frame the loop catches up on; a longer stall (a hidden tab) is dropped, not replayed. */
const MAX_FRAME = 0.25;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const world = createWorld(createRandom(seed));
const renderer = createRenderer(canvas);
const audio = createAudio();

function readBest() {
  try {
    return Number.parseInt(window.localStorage.getItem(BEST_KEY) ?? '0', 10) || 0;
  } catch {
    return 0;
  }
}

function saveBest(value) {
  try {
    window.localStorage.setItem(BEST_KEY, String(value));
  } catch {
    // Storage can be off (private windows): the best score then lasts this visit only.
  }
}

function runShot(name) {
  const scene = stageShot(name, world);
  let painted = 0;
  function paint() {
    renderer.draw(world.state, scene.screen, scene.best);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  const input = createInput(canvas);
  let screen = SCREEN_TITLE;
  let best = readBest();
  let accumulator = 0;
  let last = performance.now();
  let scanButtonHeld = false;

  // Screen readers (and anyone watching the page's text) hear the screen changes and each discovery.
  function announce(message) {
    status.textContent = message;
  }

  function startGame() {
    world.reset();
    accumulator = 0;
    screen = SCREEN_PLAY;
    announce('Playing. Survey six worlds before day 30.');
  }

  function endGame() {
    screen = SCREEN_OVER;
    if (world.state.data > best) {
      best = world.state.data;
      saveBest(best);
    }
    announce(world.state.won
      ? `Mission complete. ${world.state.data} data.`
      : `Mission over. ${world.state.data} data. Best ${best}.`);
  }

  function handleEvents(events) {
    if (events & EVENT_DISCOVERED) {
      audio.discovered();
      announce(world.state.log[0]?.text ?? 'Discovery logged.');
    }
    if (events & EVENT_CACHE) audio.pickup();
    if (events & EVENT_REFUEL) audio.refuel();
    if (events & EVENT_OVER) endGame();
  }

  function pointIn(rect, p) {
    return p && p.x >= rect.x && p.x <= rect.x + rect.w && p.y >= rect.y && p.y <= rect.y + rect.h;
  }

  function handleClick(click) {
    if (!click) return;
    if (pointIn(HELP_BUTTON, click)) {
      if (screen === SCREEN_PLAY) screen = SCREEN_HELP;
      else if (screen === SCREEN_HELP) screen = SCREEN_PLAY;
      return;
    }
    if (screen !== SCREEN_PLAY) return;
    if (pointIn(SCAN_BUTTON, click)) {
      scanButtonHeld = true;
      return;
    }
    // Click a world to lock it as the navigation target.
    let clicked = null;
    let clickedD = 60;
    for (const w of world.state.worlds) {
      const p = worldPosition(w);
      const d = Math.hypot(click.x - p.x, click.y - p.y);
      if (d < clickedD) { clickedD = d; clicked = w; }
    }
    if (clicked) {
      world.state.targetId = clicked.id;
      announce(`Target locked: ${clicked.name}, ${clicked.kind}.`);
    } else {
      world.state.targetId = null;
    }
  }

  function frame(now) {
    const elapsed = Math.min(MAX_FRAME, (now - last) / 1000);
    last = now;

    if (input.takeAction(ACTION_HELP)) {
      if (screen === SCREEN_PLAY) screen = SCREEN_HELP;
      else if (screen === SCREEN_HELP) screen = SCREEN_PLAY;
    }
    if (input.takeAction(ACTION_PAUSE)) {
      if (screen === SCREEN_PLAY) screen = SCREEN_PAUSED;
      else if (screen === SCREEN_PAUSED) screen = SCREEN_PLAY;
    }
    if (input.takeAction(ACTION_CONFIRM)) {
      if (screen === SCREEN_TITLE || screen === SCREEN_OVER) startGame();
      else if (screen === SCREEN_HELP) screen = SCREEN_PLAY;
    }
    handleClick(input.takeClick());
    if (!input.scanHeld()) scanButtonHeld = false;

    if (screen === SCREEN_PLAY) {
      accumulator += elapsed;
      while (accumulator >= STEP) {
        accumulator -= STEP;
        const scan = input.scanHeld() || scanButtonHeld;
        const events = world.step(STEP, input.thrustVector(), scan, undefined);
        handleEvents(events);
        if (world.state.over) break;
      }
    }
    renderer.draw(world.state, screen, best);
    input.endFrame();
    requestAnimationFrame(frame);
  }

  announce('Starlight Cartographer. Press Enter to launch.');
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
