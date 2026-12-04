[![make.fun · best-space-exploration-game-20261204-1200](https://make.fun/badge/best-space-exploration-game-20261204-1200.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)
[![rank](https://make.fun/badge/best-space-exploration-game-20261204-1200/huahhhas/space-exploration-game-20261204/rank.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)
[![reward](https://make.fun/badge/best-space-exploration-game-20261204-1200/huahhhas/space-exploration-game-20261204/reward.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)

# Starlight Cartographer

A tiny original space exploration game: fly a survey ship around the Ember
system, scan six worlds, and log what you find — before the thirty-day window
closes and your fuel runs out.

## How to play

Serve `game/` with any static server and open it in a desktop browser:

```sh
node serve.ts
# then open http://localhost:8080
```

- **WASD / arrow keys** — thrust. Burns fuel; coasting is free, so plan your route.
- **Click a world** — lock it as your navigation target.
- **Hold E (or the SCAN button)** — survey a world when you are in range.
- **P** — pause. **H** — how to fly.

Fuel runs out? Drift home to Harbor Station to refuel, or find drifting fuel
caches. Survey all six worlds before Day 30 to complete the mission. The
derelict station, Hollow Lantern, hides an artifact — and a comet crosses the
system now and then, worth bonus data if you scan it.

## What is in here

- `game/` — the game itself, plain static files, no build step, no network.
  `game/src/` splits the work by job: `config.js` (tuning and the worlds),
  `world.js` (physics, fuel, days, scanning, the log), `render.js` (everything
  drawn), `input.js` (keyboard and mouse), `audio.js` (synthesized sounds),
  `shots.js` (the staged screenshot scenes), `main.js` (the loop).
- `screenshots/` — four real renders of the game in a browser.
- `main.ts` — the hand-in program: copies `game/` and `screenshots/` to
  `/output` and writes `/output/dossier.json`.
- `vendor/makefun-game.ts` — the make.fun dossier library, unchanged.

All names, art, sounds and music are original to this game. The sounds are
synthesized at run time with the Web Audio API; there are no audio files.

## Screenshots

The cover is the title screen; then mid-flight with the log filling up, the
moment Vireo is surveyed, and the end of a mission.
