// The survey itself: ship physics with real drift, fuel and days as the two budgets,
// scanning, discoveries, caches, the comet, and the mission log. Pure state and rules;
// nothing here touches the canvas or the keyboard.
import {
  CACHES, COMET, DAY_SECONDS, FIELD, HOME, MISSION_DAYS, SCAN, SHIP, STAR, STEP, WORLDS,
} from './config.js';

export const EVENT_DISCOVERED = 1;
export const EVENT_CACHE = 2;
export const EVENT_OVER = 4;
export const EVENT_REFUEL = 8;
export const EVENT_COMET = 16;

function distance(ax, ay, bx, by) {
  return Math.hypot(ax - bx, ay - by);
}

function worldPosition(world) {
  const a = world.angle;
  return {
    x: STAR.x + Math.cos(a) * world.orbit,
    y: STAR.y + Math.sin(a) * world.orbit * 0.72,
  };
}

export function createWorld(random) {
  const state = {
    time: 0,
    day: 1,
    ship: { x: HOME.x, y: HOME.y - 44, vx: 0, vy: 0, angle: -Math.PI / 2, thrusting: false },
    fuel: 100,
    data: 0,
    artifacts: 0,
    targetId: null,
    scanningId: null,
    scanProgress: 0,
    worlds: [],
    caches: [],
    comet: { x: -80, y: 90, active: false, scanned: false, timer: COMET.period * 0.5 },
    log: [],
    banner: null,
    bannerTime: 0,
    over: false,
    won: false,
    reason: '',
    stars: [],
  };

  for (let i = 0; i < 170; i += 1) {
    state.stars.push({
      x: random() * FIELD.width,
      y: random() * FIELD.height,
      size: 0.6 + random() * 1.7,
      twinkle: random() * Math.PI * 2,
    });
  }

  function reset() {
    state.time = 0;
    state.day = 1;
    state.ship = { x: HOME.x, y: HOME.y - 44, vx: 0, vy: 0, angle: -Math.PI / 2, thrusting: false };
    state.fuel = 100;
    state.data = 0;
    state.artifacts = 0;
    state.targetId = null;
    state.scanningId = null;
    state.scanProgress = 0;
    state.worlds = WORLDS.map((w) => ({
      ...w, angle: w.angle, surveyed: false, cacheLeft: w.cache,
    }));
    state.caches = CACHES.map((c) => ({ ...c, taken: false }));
    state.comet = { x: -80, y: 90, active: false, scanned: false, timer: COMET.period * 0.5 };
    state.log = [];
    state.banner = null;
    state.bannerTime = 0;
    state.over = false;
    state.won = false;
    state.reason = '';
    logLine(`Day 1 — Departed ${HOME.name}. Six worlds to survey before Day ${MISSION_DAYS}.`);
  }

  function logLine(text) {
    state.log.unshift({ day: state.day, text });
    if (state.log.length > 9) state.log.length = 9;
  }

  function showBanner(title, sub) {
    state.banner = { title, sub };
    state.bannerTime = 4;
  }

  function finish(won, reason) {
    if (state.over) return EVENT_OVER;
    state.over = true;
    state.won = won;
    state.reason = reason;
    logLine(reason);
    return EVENT_OVER;
  }

  function nearestWorld() {
    let best = null;
    let bestD = Infinity;
    for (const w of state.worlds) {
      const p = worldPosition(w);
      const d = distance(state.ship.x, state.ship.y, p.x, p.y);
      if (d < bestD) { bestD = d; best = { world: w, x: p.x, y: p.y, d }; }
    }
    return best;
  }

  /**
   * One fixed step. `thrust` is {x, y} unit thrust (or null), `scanHeld` starts or
   * holds a scan, `target` is a world id the pilot locked with the mouse (or null).
   * Returns a bitmask of EVENT_* for sounds and announcements.
   */
  function step(dt, thrust, scanHeld, target) {
    if (state.over) return 0;
    let events = 0;
    state.time += dt;
    state.day = Math.min(MISSION_DAYS, 1 + Math.floor(state.time / DAY_SECONDS));
    if (state.bannerTime > 0) state.bannerTime -= dt;

    // Worlds drift along their orbits.
    for (const w of state.worlds) w.angle += w.speed * dt;

    // The comet crosses the system on a schedule, left to right.
    state.comet.timer -= dt;
    if (!state.comet.active && state.comet.timer <= 0) {
      state.comet.active = true;
      state.comet.x = -60;
      state.comet.y = 110;
      logLine(`Day ${state.day} — A comet crosses the system. Scan it for bonus data.`);
      events |= EVENT_COMET;
    }
    if (state.comet.active) {
      state.comet.x += COMET.speed * dt;
      if (state.comet.x > FIELD.width + 60) {
        state.comet.active = false;
        state.comet.scanned = false;
        state.comet.timer = COMET.period;
      }
    }

    // Ship: thrust accelerates, drag is slight, so a burn keeps carrying you.
    const ship = state.ship;
    ship.thrusting = false;
    if (thrust && state.fuel > 0) {
      const len = Math.hypot(thrust.x, thrust.y);
      if (len > 0.01) {
        ship.vx += (thrust.x / len) * SHIP.accel * dt;
        ship.vy += (thrust.y / len) * SHIP.accel * dt;
        ship.angle = Math.atan2(thrust.y, thrust.x);
        ship.thrusting = true;
        state.fuel = Math.max(0, state.fuel - SHIP.fuelPerSecond * dt);
      }
    }
    const drag = Math.max(0, 1 - SHIP.drag * dt);
    ship.vx *= drag;
    ship.vy *= drag;
    const speed = Math.hypot(ship.vx, ship.vy);
    if (speed > SHIP.maxSpeed) {
      ship.vx = (ship.vx / speed) * SHIP.maxSpeed;
      ship.vy = (ship.vy / speed) * SHIP.maxSpeed;
    }
    ship.x += ship.vx * dt;
    ship.y += ship.vy * dt;
    // The map edges are a soft wall: bounce gently, never leave the chart.
    if (ship.x < 16) { ship.x = 16; ship.vx = Math.abs(ship.vx) * 0.5; }
    if (ship.x > FIELD.width - 16) { ship.x = FIELD.width - 16; ship.vx = -Math.abs(ship.vx) * 0.5; }
    if (ship.y < 16) { ship.y = 16; ship.vy = Math.abs(ship.vy) * 0.5; }
    if (ship.y > FIELD.height - 16) { ship.y = FIELD.height - 16; ship.vy = -Math.abs(ship.vy) * 0.5; }

    if (target !== undefined) state.targetId = target;

    // Refuel by docking at Harbor Station: slow, so it costs days.
    if (distance(ship.x, ship.y, HOME.x, HOME.y) < HOME.radius + 26) {
      if (state.fuel < 100) {
        state.fuel = Math.min(100, state.fuel + 26 * dt);
        if (state.fuel >= 100 && !state._refuelLogged) {
          state._refuelLogged = true;
          logLine(`Day ${state.day} — Tanks full at ${HOME.name}.`);
          events |= EVENT_REFUEL;
        }
      }
    } else {
      state._refuelLogged = false;
    }

    // Drift over a fuel cache to pick it up.
    for (const c of state.caches) {
      if (!c.taken && distance(ship.x, ship.y, c.x, c.y) < 34) {
        c.taken = true;
        state.fuel = Math.min(100, state.fuel + c.fuel);
        logLine(`Day ${state.day} — Fuel cache found: +${c.fuel} fuel.`);
        showBanner('FUEL CACHE', `+${c.fuel} fuel recovered from a drifting pod`);
        events |= EVENT_CACHE;
      }
    }

    // Scanning: hold near a world (or the comet) and the survey completes.
    let scanTarget = null;
    const near = nearestWorld();
    if (near && near.d < SCAN.range + near.world.size && !near.world.surveyed) {
      scanTarget = { kind: 'world', world: near.world };
    } else if (state.comet.active && !state.comet.scanned
      && distance(ship.x, ship.y, state.comet.x, state.comet.y) < SCAN.range) {
      scanTarget = { kind: 'comet' };
    }
    if (scanHeld && scanTarget) {
      state.scanningId = scanTarget.kind === 'world' ? scanTarget.world.id : 'comet';
      state.scanProgress += dt / SCAN.seconds;
      state.fuel = Math.max(0, state.fuel - SHIP.scanFuel * dt);
      if (state.scanProgress >= 1) {
        state.scanProgress = 0;
        state.scanningId = null;
        if (scanTarget.kind === 'comet') {
          state.comet.scanned = true;
          state.data += COMET.data;
          logLine(`Day ${state.day} — Comet scanned: +${COMET.data} data.`);
          showBanner('COMET SCANNED', `+${COMET.data} data — rare ice, older than the star`);
          events |= EVENT_DISCOVERED;
        } else {
          const w = scanTarget.world;
          w.surveyed = true;
          state.data += w.data;
          logLine(`Day ${state.day} — ${w.name} surveyed: +${w.data} data. ${w.secret}`);
          showBanner(`${w.name.toUpperCase()} SURVEYED`, w.secret);
          events |= EVENT_DISCOVERED;
          if (w.id === 'lantern') {
            state.artifacts += 1;
            state.data += 150;
            logLine(`Day ${state.day} — Artifact recovered from the ${w.name}: +150 data.`);
          }
          if (w.cacheLeft) {
            w.cacheLeft = false;
            const p = worldPosition(w);
            state.caches.push({ x: p.x + 60, y: p.y - 40, fuel: 20, taken: false });
            logLine(`Day ${state.day} — The scan marks a fuel cache near ${w.name}.`);
          }
        }
        if (state.worlds.every((w) => w.surveyed)) {
          return events | finish(true, `Day ${state.day} — All six worlds surveyed. Mission complete!`);
        }
      }
    } else {
      state.scanningId = null;
      state.scanProgress = 0;
    }

    // Stranded with no fuel and no thrust left: the mission ends.
    if (state.fuel <= 0 && speed < 4
      && distance(ship.x, ship.y, HOME.x, HOME.y) > HOME.radius + 26) {
      return events | finish(false, `Day ${state.day} — Fuel exhausted, adrift between worlds.`);
    }
    // The calendar ends the mission.
    if (state.time >= MISSION_DAYS * DAY_SECONDS) {
      const done = state.worlds.filter((w) => w.surveyed).length;
      return events | finish(false, `Day ${MISSION_DAYS} — The window closes: ${done} of 6 worlds surveyed.`);
    }
    return events;
  }

  reset();
  return { state, reset, step, worldPosition, nearestWorld };
}

export { STEP, worldPosition };
