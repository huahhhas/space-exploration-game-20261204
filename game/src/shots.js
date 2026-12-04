// The screenshot scenes behind ?shot=start|play|discovery|end. Each one plays the
// real rules forward from a fresh world for a fixed number of steps, steered by a
// simple autopilot (thrust toward the nearest unsurveyed world, hold the scan in
// range, drift home when the tank runs low), so the frame is what a short game
// really looks like and the same seed always gives the same frame.
import { STEP } from './config.js';
import { EVENT_OVER } from './world.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

const START_SECONDS = 4;
const PLAY_SECONDS = 40;
const DISCOVERY_SECONDS = 40;
const END_LIMIT_SECONDS = 400;
const SAMPLE = 1 / 30;

/** Steer toward a point: thrust along the gap, easing off as the ship closes in. */
function steerToward(state, tx, ty) {
  const ship = state.ship;
  const dx = tx - ship.x;
  const dy = ty - ship.y;
  const dist = Math.hypot(dx, dy);
  if (dist < 30) return { thrust: null, scan: false };
  // Coast when already moving fast toward the target: burns are for steering.
  const speed = Math.hypot(ship.vx, ship.vy);
  const closing = (ship.vx * dx + ship.vy * dy) / dist;
  if (speed > 150 && closing > speed * 0.8) return { thrust: null, scan: false };
  // Brake when the remaining distance is shorter than the stopping distance.
  if (closing > 0 && dist < (closing * closing) / 240) {
    return { thrust: { x: -ship.vx / speed, y: -ship.vy / speed }, scan: false };
  }
  return { thrust: { x: dx / dist, y: dy / dist }, scan: false };
}

function autopilot(world) {
  const state = world.state;
  const ship = state.ship;
  // Low fuel and not already home: head for Harbor Station.
  if (state.fuel < 30) {
    const home = { x: 128, y: 612 };
    if (Math.hypot(ship.x - home.x, ship.y - home.y) < 60) return { thrust: null, scan: false };
    return steerToward(state, home.x, home.y);
  }
  const near = world.nearestWorld();
  if (near && !near.world.surveyed && near.d < 105) {
    return { thrust: null, scan: true };
  }
  const next = state.worlds.find((w) => !w.surveyed);
  if (!next) return { thrust: null, scan: false };
  const p = world.worldPosition(next);
  return steerToward(state, p.x, p.y);
}

/**
 * Set `world` to the named scene (start, play, discovery or end; any other name is
 * start) and return the screen to draw over it and the best score to show.
 */
export function stageShot(name, world) {
  world.reset();
  if (name !== 'play' && name !== 'discovery' && name !== 'end') {
    for (let i = 0; i < START_SECONDS / STEP; i += 1) world.step(STEP, null, false, null);
    return { screen: SCREEN_TITLE, best: 0 };
  }
  const limit = name === 'end' ? END_LIMIT_SECONDS : name === 'discovery' ? DISCOVERY_SECONDS : PLAY_SECONDS;
  let events = 0;
  for (let i = 0; i < limit / STEP; i += 1) {
    const move = autopilot(world);
    events = world.step(STEP, move.thrust, move.scan, null);
    if (events & EVENT_OVER) break;
    // The discovery scene stops just after the first survey lands.
    if (name === 'discovery' && world.state.worlds.some((w) => w.surveyed)) break;
  }
  const over = world.state.over;
  return { screen: over ? SCREEN_OVER : SCREEN_PLAY, best: world.state.data };
}
