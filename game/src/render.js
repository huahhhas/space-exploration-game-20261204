// Everything the player sees: the star map, the ship, the HUD with fuel, data and
// days, the mission log, and the title, help and end screens. One canvas, one
// logical 1280x720 area scaled to the window.
import { FIELD, HOME, PALETTE, STAR, FONT, SCAN } from './config.js';
import { worldPosition } from './world.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_HELP = 'help';
export const SCREEN_OVER = 'over';

/** The on-screen SCAN chip, in logical coordinates; main.js hit-tests clicks here. */
export const SCAN_BUTTON = { x: 1040, y: 10, w: 160, h: 36 };
export const HELP_BUTTON = { x: 1216, y: 10, w: 52, h: 36 };

const LOG_X = 984;
const LOG_W = 296;

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function wrapText(ctx, text, maxWidth) {
  const words = text.split(' ');
  const lines = [];
  let line = '';
  for (const word of words) {
    const test = line ? `${line} ${word}` : word;
    if (ctx.measureText(test).width > maxWidth && line) {
      lines.push(line);
      line = word;
    } else {
      line = test;
    }
  }
  if (line) lines.push(line);
  return lines;
}

export function createRenderer(canvas) {
  canvas.width = FIELD.width;
  canvas.height = FIELD.height;
  const ctx = canvas.getContext('2d');

  function fit() {
    const scale = Math.min(window.innerWidth / FIELD.width, window.innerHeight / FIELD.height);
    canvas.style.width = `${Math.floor(FIELD.width * scale)}px`;
    canvas.style.height = `${Math.floor(FIELD.height * scale)}px`;
  }
  window.addEventListener('resize', fit);
  fit();

  function drawBackground(state) {
    ctx.fillStyle = PALETTE.backdrop;
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    for (const s of state.stars) {
      const tw = 0.55 + 0.45 * Math.sin(state.time * 1.5 + s.twinkle);
      ctx.globalAlpha = tw;
      ctx.fillStyle = '#dfe8ff';
      ctx.fillRect(s.x, s.y, s.size, s.size);
    }
    ctx.globalAlpha = 1;
    // Faint nebula wash.
    const neb = ctx.createRadialGradient(1050, 150, 20, 1050, 150, 320);
    neb.addColorStop(0, 'rgba(90, 70, 160, 0.20)');
    neb.addColorStop(1, 'rgba(90, 70, 160, 0)');
    ctx.fillStyle = neb;
    ctx.fillRect(700, 0, 580, 480);
  }

  function drawMap(state) {
    // Orbit rings.
    ctx.strokeStyle = 'rgba(140, 160, 200, 0.18)';
    ctx.lineWidth = 1;
    for (const w of state.worlds) {
      ctx.beginPath();
      ctx.ellipse(STAR.x, STAR.y, w.orbit, w.orbit * 0.72, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
    // The star, with a warm glow.
    const glow = ctx.createRadialGradient(STAR.x, STAR.y, 10, STAR.x, STAR.y, 130);
    glow.addColorStop(0, 'rgba(255, 190, 90, 0.55)');
    glow.addColorStop(1, 'rgba(255, 190, 90, 0)');
    ctx.fillStyle = glow;
    ctx.fillRect(STAR.x - 130, STAR.y - 130, 260, 260);
    ctx.fillStyle = '#ffcf6e';
    ctx.beginPath();
    ctx.arc(STAR.x, STAR.y, STAR.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fff3d0';
    ctx.beginPath();
    ctx.arc(STAR.x, STAR.y, STAR.radius * 0.72, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = PALETTE.muted;
    ctx.font = `600 13px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.fillText(STAR.name, STAR.x, STAR.y + STAR.radius + 18);

    // Harbor Station, the home base that refuels you.
    ctx.strokeStyle = '#7ef0c1';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(HOME.x, HOME.y, HOME.radius, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#1d3a2e';
    ctx.beginPath();
    ctx.arc(HOME.x, HOME.y, HOME.radius - 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#7ef0c1';
    ctx.font = `600 13px ${FONT}`;
    ctx.fillText(HOME.name, HOME.x, HOME.y + HOME.radius + 18);
    ctx.font = `12px ${FONT}`;
    ctx.fillStyle = PALETTE.muted;
    ctx.fillText('REFUEL HERE', HOME.x, HOME.y + HOME.radius + 34);

    // Fuel caches.
    for (const c of state.caches) {
      if (c.taken) continue;
      ctx.fillStyle = '#58d68d';
      ctx.beginPath();
      ctx.arc(c.x, c.y, 9, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#0b2e1c';
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.fillStyle = '#0b2e1c';
      ctx.font = `bold 11px ${FONT}`;
      ctx.fillText('F', c.x, c.y + 4);
    }

    // The comet, when it crosses.
    if (state.comet.active) {
      const cx = state.comet.x;
      const cy = state.comet.y;
      const tail = ctx.createLinearGradient(cx, cy, cx - 90, cy - 18);
      tail.addColorStop(0, 'rgba(180, 220, 255, 0.8)');
      tail.addColorStop(1, 'rgba(180, 220, 255, 0)');
      ctx.strokeStyle = tail;
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.lineTo(cx - 90, cy - 18);
      ctx.stroke();
      ctx.fillStyle = '#cfe8ff';
      ctx.beginPath();
      ctx.arc(cx, cy, 8, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = PALETTE.text;
      ctx.font = `600 12px ${FONT}`;
      ctx.fillText('COMET', cx, cy - 16);
    }

    // Worlds.
    for (const w of state.worlds) {
      const p = worldPosition(w);
      if (w.id === 'kestrel') {
        ctx.strokeStyle = 'rgba(220, 200, 170, 0.7)';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.ellipse(p.x, p.y, w.size + 16, (w.size + 16) * 0.32, -0.4, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.fillStyle = w.colour;
      ctx.beginPath();
      ctx.arc(p.x, p.y, w.size, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.22)';
      ctx.beginPath();
      ctx.arc(p.x - w.size * 0.3, p.y - w.size * 0.3, w.size * 0.45, 0, Math.PI * 2);
      ctx.fill();
      if (w.surveyed) {
        ctx.strokeStyle = '#7ef0c1';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(p.x, p.y, w.size + 7, 0, Math.PI * 2);
        ctx.stroke();
        ctx.fillStyle = '#7ef0c1';
        ctx.font = `bold 15px ${FONT}`;
        ctx.fillText('✓', p.x, p.y - w.size - 12);
      }
      ctx.fillStyle = PALETTE.text;
      ctx.font = `600 13px ${FONT}`;
      ctx.fillText(w.name, p.x, p.y + w.size + 16);
      ctx.fillStyle = PALETTE.muted;
      ctx.font = `11px ${FONT}`;
      ctx.fillText(w.surveyed ? 'surveyed' : w.kind, p.x, p.y + w.size + 31);
      if (state.targetId === w.id) {
        ctx.strokeStyle = PALETTE.target;
        ctx.lineWidth = 2;
        ctx.setLineDash([6, 5]);
        ctx.beginPath();
        ctx.arc(p.x, p.y, w.size + 13, 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);
      }
    }

    drawShip(state);
  }

  function drawShip(state) {
    const ship = state.ship;
    // Guidance line to the locked target.
    if (state.targetId) {
      const target = state.worlds.find((w) => w.id === state.targetId);
      if (target) {
        const p = worldPosition(target);
        ctx.strokeStyle = 'rgba(255, 209, 102, 0.45)';
        ctx.lineWidth = 1.5;
        ctx.setLineDash([8, 7]);
        ctx.beginPath();
        ctx.moveTo(ship.x, ship.y);
        ctx.lineTo(p.x, p.y);
        ctx.stroke();
        ctx.setLineDash([]);
      }
    }
    ctx.save();
    ctx.translate(ship.x, ship.y);
    ctx.rotate(ship.angle);
    if (ship.thrusting) {
      ctx.fillStyle = PALETTE.flame;
      ctx.beginPath();
      ctx.moveTo(-10, 5);
      ctx.lineTo(-22 - Math.random() * 6, 0);
      ctx.lineTo(-10, -5);
      ctx.closePath();
      ctx.fill();
    }
    ctx.fillStyle = PALETTE.ship;
    ctx.beginPath();
    ctx.moveTo(15, 0);
    ctx.lineTo(-10, 9);
    ctx.lineTo(-5, 0);
    ctx.lineTo(-10, -9);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#2b6cb0';
    ctx.beginPath();
    ctx.arc(3, 0, 3.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // Scan ring while a scan runs.
    if (state.scanningId) {
      ctx.strokeStyle = PALETTE.scanRing;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(ship.x, ship.y, 30, -Math.PI / 2, -Math.PI / 2 + state.scanProgress * Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = PALETTE.scanRing;
      ctx.font = `600 12px ${FONT}`;
      ctx.textAlign = 'center';
      ctx.fillText('SCANNING…', ship.x, ship.y - 40);
    }
  }

  function drawHud(state, screen) {
    ctx.fillStyle = 'rgba(10, 14, 26, 0.88)';
    ctx.fillRect(0, 0, FIELD.width, 56);
    ctx.strokeStyle = PALETTE.panelEdge;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(0, 56.5);
    ctx.lineTo(FIELD.width, 56.5);
    ctx.stroke();

    ctx.textAlign = 'left';
    ctx.fillStyle = PALETTE.text;
    ctx.font = `700 20px ${FONT}`;
    ctx.fillText('STARLIGHT CARTOGRAPHER', 16, 24);
    ctx.fillStyle = PALETTE.muted;
    ctx.font = `12px ${FONT}`;
    ctx.fillText('Survey the Ember system — six worlds, thirty days, one tank at a time.', 16, 43);

    // Fuel gauge.
    const fx = 470;
    ctx.fillStyle = PALETTE.muted;
    ctx.font = `600 12px ${FONT}`;
    ctx.fillText('FUEL', fx, 20);
    ctx.fillStyle = '#0d1526';
    roundRect(ctx, fx, 26, 170, 14, 7);
    ctx.fill();
    ctx.fillStyle = state.fuel < 25 ? PALETTE.fuelLow : PALETTE.fuel;
    const fw = Math.max(0, (170 * state.fuel) / 100);
    if (fw > 0) {
      roundRect(ctx, fx, 26, fw, 14, 7);
      ctx.fill();
    }
    ctx.fillStyle = PALETTE.text;
    ctx.font = `600 12px ${FONT}`;
    ctx.fillText(`${Math.ceil(state.fuel)}`, fx + 178, 38);

    // Data, day, artifacts.
    const stats = [
      { label: 'DATA', value: `${state.data}`, colour: PALETTE.data },
      { label: 'DAY', value: `${state.day} / 30`, colour: PALETTE.text },
      { label: 'ARTIFACTS', value: `${state.artifacts}`, colour: PALETTE.accent },
      { label: 'SURVEYED', value: `${state.worlds.filter((w) => w.surveyed).length} / 6`, colour: '#7ef0c1' },
    ];
    let sx = 680;
    for (const s of stats) {
      ctx.fillStyle = PALETTE.muted;
      ctx.font = `600 11px ${FONT}`;
      ctx.fillText(s.label, sx, 20);
      ctx.fillStyle = s.colour;
      ctx.font = `700 17px ${FONT}`;
      ctx.fillText(s.value, sx, 40);
      sx += s.label === 'SURVEYED' ? 96 : 78;
    }

    // Help chip.
    ctx.fillStyle = PALETTE.panel;
    roundRect(ctx, HELP_BUTTON.x, HELP_BUTTON.y, HELP_BUTTON.w, HELP_BUTTON.h, 8);
    ctx.fill();
    ctx.strokeStyle = PALETTE.panelEdge;
    ctx.stroke();
    ctx.fillStyle = PALETTE.text;
    ctx.font = `700 14px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.fillText('? HELP', HELP_BUTTON.x + HELP_BUTTON.w / 2, HELP_BUTTON.y + 24);
    ctx.textAlign = 'left';

    // Target readout.
    if (state.targetId) {
      const target = state.worlds.find((w) => w.id === state.targetId);
      if (target) {
        const p = worldPosition(target);
        const d = Math.round(Math.hypot(state.ship.x - p.x, state.ship.y - p.y) / 10);
        ctx.fillStyle = PALETTE.target;
        ctx.font = `600 13px ${FONT}`;
        ctx.fillText(`TARGET: ${target.name} — ${d} Mm ${target.surveyed ? '(surveyed)' : ''}`, 16, 76);
      }
    }
  }

  function drawLog(state) {
    ctx.fillStyle = 'rgba(10, 14, 26, 0.82)';
    ctx.fillRect(LOG_X, 56, LOG_W, FIELD.height - 56);
    ctx.strokeStyle = PALETTE.panelEdge;
    ctx.beginPath();
    ctx.moveTo(LOG_X + 0.5, 56);
    ctx.lineTo(LOG_X + 0.5, FIELD.height);
    ctx.stroke();
    ctx.fillStyle = PALETTE.text;
    ctx.font = `700 14px ${FONT}`;
    ctx.fillText('MISSION LOG', LOG_X + 16, 82);
    ctx.strokeStyle = PALETTE.panelEdge;
    ctx.beginPath();
    ctx.moveTo(LOG_X + 16, 92.5);
    ctx.lineTo(LOG_X + LOG_W - 16, 92.5);
    ctx.stroke();
    let y = 114;
    ctx.font = `13px ${FONT}`;
    for (const entry of state.log) {
      ctx.fillStyle = PALETTE.accent;
      ctx.fillText(`Day ${entry.day}`, LOG_X + 16, y);
      ctx.fillStyle = '#d6deea';
      const lines = wrapText(ctx, entry.text, LOG_W - 32);
      let ly = y + 16;
      for (const line of lines) {
        ctx.fillText(line, LOG_X + 16, ly);
        ly += 16;
      }
      y = ly + 12;
      if (y > FIELD.height - 40) break;
    }
    if (state.log.length === 0) {
      ctx.fillStyle = PALETTE.muted;
      ctx.fillText('No entries yet. Fly out and scan something.', LOG_X + 16, y);
    }
  }

  function drawScanButton(state) {
    const near = state.scanningId !== null;
    const canScan = state.scanningId !== null || state.targetId !== null;
    ctx.fillStyle = near ? '#1d5c40' : PALETTE.panel;
    roundRect(ctx, SCAN_BUTTON.x, SCAN_BUTTON.y, SCAN_BUTTON.w, SCAN_BUTTON.h, 10);
    ctx.fill();
    ctx.strokeStyle = near ? PALETTE.scanRing : PALETTE.panelEdge;
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = near ? PALETTE.scanRing : PALETTE.text;
    ctx.font = `700 15px ${FONT}`;
    ctx.textAlign = 'center';
    const label = near
      ? `SCANNING ${Math.round(state.scanProgress * 100)}%`
      : 'SCAN  [E]';
    ctx.fillText(label, SCAN_BUTTON.x + SCAN_BUTTON.w / 2, SCAN_BUTTON.y + 25);
    ctx.textAlign = 'left';
  }

  function drawHints() {
    ctx.fillStyle = PALETTE.muted;
    ctx.font = `12px ${FONT}`;
    ctx.fillText('WASD / arrows: thrust   •   Click a world: target it   •   E: scan   •   P: pause   •   H: help', 16, 700);
  }

  function drawBanner(state) {
    if (!state.banner || state.bannerTime <= 0) return;
    const alpha = Math.min(1, state.bannerTime);
    ctx.globalAlpha = alpha;
    ctx.fillStyle = 'rgba(10, 14, 26, 0.85)';
    roundRect(ctx, 340, 96, 600, 84, 12);
    ctx.fill();
    ctx.strokeStyle = PALETTE.accent;
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = PALETTE.accent;
    ctx.font = `700 22px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.fillText(state.banner.title, 640, 130);
    ctx.fillStyle = PALETTE.text;
    ctx.font = `14px ${FONT}`;
    const lines = wrapText(ctx, state.banner.sub, 560);
    lines.forEach((line, i) => ctx.fillText(line, 640, 156 + i * 18));
    ctx.textAlign = 'left';
    ctx.globalAlpha = 1;
  }

  function overlayPanel(x, y, w, h) {
    ctx.fillStyle = 'rgba(7, 10, 20, 0.72)';
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    ctx.fillStyle = PALETTE.panel;
    roundRect(ctx, x, y, w, h, 14);
    ctx.fill();
    ctx.strokeStyle = PALETTE.panelEdge;
    ctx.lineWidth = 2;
    ctx.stroke();
  }

  function drawTitle(state, best) {
    overlayPanel(290, 110, 700, 500);
    ctx.textAlign = 'center';
    ctx.fillStyle = PALETTE.accent;
    ctx.font = `700 40px ${FONT}`;
    ctx.fillText('STARLIGHT', 640, 175);
    ctx.fillText('CARTOGRAPHER', 640, 220);
    ctx.fillStyle = PALETTE.text;
    ctx.font = `16px ${FONT}`;
    ctx.fillText('Chart the Ember system before the window closes.', 640, 252);
    ctx.fillStyle = PALETTE.muted;
    ctx.font = `14px ${FONT}`;
    const howto = [
      'Thrust with WASD or arrow keys — drift is free, burns cost fuel.',
      'Click a world to lock it as your target, then fly within range.',
      'Hold E (or the SCAN button) to survey it and log what you find.',
      'Fuel runs out? Drift home to Harbor Station and refuel.',
      'Survey all six worlds before Day 30. The derelict holds an artifact.',
    ];
    howto.forEach((line, i) => ctx.fillText(line, 640, 292 + i * 26));
    ctx.fillStyle = PALETTE.data;
    ctx.font = `700 18px ${FONT}`;
    ctx.fillText('Press ENTER to launch', 640, 452);
    if (best > 0) {
      ctx.fillStyle = PALETTE.muted;
      ctx.font = `14px ${FONT}`;
      ctx.fillText(`Best survey so far: ${best} data`, 640, 482);
    }
    ctx.fillStyle = PALETTE.muted;
    ctx.font = `12px ${FONT}`;
    ctx.fillText('A tiny original game — no installs, no network, just you and the dark.', 640, 540);
    ctx.textAlign = 'left';
  }

  function drawHelp() {
    overlayPanel(340, 130, 600, 440);
    ctx.textAlign = 'center';
    ctx.fillStyle = PALETTE.text;
    ctx.font = `700 26px ${FONT}`;
    ctx.fillText('HOW TO FLY', 640, 180);
    ctx.fillStyle = '#d6deea';
    ctx.font = `15px ${FONT}`;
    const lines = [
      'WASD / Arrow keys — thrust (burns fuel)',
      'Mouse click a world — lock it as target',
      'E or Space (hold) — scan when in range',
      'Click the SCAN button — same as holding E',
      'P or Esc — pause      H — this panel',
      '',
      'Fuel: thrust and scans burn it. Coasting is free.',
      'Refuel at Harbor Station, or find drifting caches.',
      'Days: one day passes every 6 seconds of flight.',
      'Win: survey all six worlds before Day 30.',
    ];
    lines.forEach((line, i) => ctx.fillText(line, 640, 220 + i * 28));
    ctx.fillStyle = PALETTE.accent;
    ctx.font = `700 16px ${FONT}`;
    ctx.fillText('Press H or Enter to return', 640, 530);
    ctx.textAlign = 'left';
  }

  function drawPaused() {
    overlayPanel(440, 260, 400, 180);
    ctx.textAlign = 'center';
    ctx.fillStyle = PALETTE.text;
    ctx.font = `700 30px ${FONT}`;
    ctx.fillText('PAUSED', 640, 330);
    ctx.fillStyle = PALETTE.muted;
    ctx.font = `15px ${FONT}`;
    ctx.fillText('Press P to keep flying', 640, 370);
    ctx.textAlign = 'left';
  }

  function drawOver(state, best) {
    overlayPanel(340, 170, 600, 380);
    ctx.textAlign = 'center';
    ctx.fillStyle = state.won ? '#7ef0c1' : '#ff9d9d';
    ctx.font = `700 34px ${FONT}`;
    ctx.fillText(state.won ? 'MISSION COMPLETE' : 'MISSION OVER', 640, 235);
    ctx.fillStyle = PALETTE.text;
    ctx.font = `15px ${FONT}`;
    const lines = wrapText(ctx, state.reason, 520);
    lines.forEach((line, i) => ctx.fillText(line, 640, 275 + i * 22));
    const y = 275 + lines.length * 22 + 26;
    ctx.fillStyle = PALETTE.data;
    ctx.font = `700 20px ${FONT}`;
    ctx.fillText(`DATA ${state.data}   •   ARTIFACTS ${state.artifacts}   •   FUEL ${Math.ceil(state.fuel)}`, 640, y);
    ctx.fillStyle = PALETTE.muted;
    ctx.font = `14px ${FONT}`;
    ctx.fillText(`Best survey: ${best} data`, 640, y + 32);
    ctx.fillStyle = PALETTE.accent;
    ctx.font = `700 17px ${FONT}`;
    ctx.fillText('Press ENTER to fly again', 640, y + 72);
    ctx.textAlign = 'left';
  }

  function draw(state, screen, best) {
    drawBackground(state);
    if (screen === SCREEN_TITLE) {
      drawMap(state);
      drawHud(state, screen);
      drawLog(state);
      drawTitle(state, best);
      return;
    }
    drawMap(state);
    drawHud(state, screen);
    drawLog(state);
    drawScanButton(state);
    drawHints();
    drawBanner(state);
    if (screen === SCREEN_HELP) drawHelp();
    else if (screen === SCREEN_PAUSED) drawPaused();
    else if (screen === SCREEN_OVER) drawOver(state, best);
  }

  return { draw };
}
