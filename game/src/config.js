// Every tuning number, colour and world fact in one place. The star map is a fixed
// 1280x720 logical area; the renderer scales it to the window, so no rule below
// depends on the screen size.
export const FIELD = { width: 1280, height: 720 };

/** The simulation's fixed step, in seconds: 60 updates a second whatever the display's rate. */
export const STEP = 1 / 60;

/** The mission lasts this many days; one day passes every DAY_SECONDS of flight. */
export const MISSION_DAYS = 30;
export const DAY_SECONDS = 6;

export const SHIP = {
  accel: 300,
  maxSpeed: 330,
  drag: 0.12,
  radius: 11,
  /** Fuel burned per second of thrust; coasting is free, which is the whole routing game. */
  fuelPerSecond: 5,
  scanFuel: 3,
};

export const SCAN = {
  /** How close the ship must be to a world to scan it, in pixels. */
  range: 110,
  /** Seconds a scan takes to complete. */
  seconds: 2.5,
};

/** The star the system turns around, and the home station that refuels you. */
export const STAR = { x: 500, y: 380, radius: 46, name: 'Ember' };
export const HOME = { x: 128, y: 612, radius: 26, name: 'Harbor Station' };

/**
 * The six survey targets. Each orbits the star at its own radius and speed; a scan
 * reveals its secret, pays its data, and sometimes leaves a fuel cache behind.
 * Names, colours and secrets are all original to this game.
 */
export const WORLDS = [
  {
    id: 'vireo', name: 'Vireo', kind: 'Rocky world', orbit: 130, size: 17,
    colour: '#c98a5a', speed: 0.055, angle: 0.6, data: 120,
    secret: 'Basalt plains cut by dry riverbeds — water ran here once.',
    cache: false,
  },
  {
    id: 'talos', name: 'Talos', kind: 'Desert world', orbit: 185, size: 20,
    colour: '#d9b45b', speed: 0.042, angle: 2.4, data: 150,
    secret: 'Glass dunes sing at dusk. A buried beacon answers the scan.',
    cache: true,
  },
  {
    id: 'mirelle', name: 'Mirelle', kind: 'Ocean world', orbit: 245, size: 23,
    colour: '#4fa8d8', speed: 0.033, angle: 4.1, data: 180,
    secret: 'One endless sea. Something vast moves under the ice shelf.',
    cache: false,
  },
  {
    id: 'kestrel', name: 'Kestrel', kind: 'Ringed giant', orbit: 315, size: 34,
    colour: '#c9a37e', speed: 0.024, angle: 5.3, data: 220,
    secret: 'Its rings are wreckage: a shattered moon, still falling.',
    cache: true,
  },
  {
    id: 'nyx', name: 'Nyx', kind: 'Ice world', orbit: 380, size: 19,
    colour: '#bcd8e8', speed: 0.018, angle: 1.2, data: 200,
    secret: 'Frozen geysers vent into the dark. Crystals hum at 41 hertz.',
    cache: false,
  },
  {
    id: 'lantern', name: 'Hollow Lantern', kind: 'Derelict station', orbit: 435, size: 15,
    colour: '#9a8fd0', speed: 0.014, angle: 3.5, data: 300,
    secret: 'A station with no crew and warm lights. Its log ends mid-sentence.',
    cache: true,
  },
];

/** Drifting fuel caches and the comet: bonuses for pilots who go off the beaten orbit. */
export const CACHES = [
  { x: 880, y: 120, fuel: 30 },
  { x: 1080, y: 540, fuel: 30 },
  { x: 240, y: 120, fuel: 25 },
];
export const COMET = { data: 90, period: 34, speed: 150 };

export const PALETTE = {
  backdrop: '#070a14',
  panel: '#12182a',
  panelEdge: '#2a3550',
  text: '#eef1f5',
  muted: '#93a0b8',
  accent: '#ffd166',
  fuel: '#58d68d',
  fuelLow: '#e5534b',
  data: '#6ec6ff',
  ship: '#f4f6f8',
  flame: '#ff9f43',
  scanRing: '#7ef0c1',
  target: '#ffd166',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';

/** Where the best survey score is kept between visits (this browser only). */
export const BEST_KEY = 'starlight-cartographer.best';
