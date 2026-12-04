// main.js — Veil Cartographer: the game loop, state machine and screenshot presets.
// Ship: Kestrel. System: the Veil Reach. Goal: chart 5 planets, bring home 60 ore.
import { createWorld, WORLD_W, WORLD_H, SURVEY_SECONDS, ORE_GOAL, clamp } from './world.js';
import { createShip, stepShip, dockedAtStation, SCAN_COST } from './ship.js';
import { createScanner, fireScan, stepScan, chartedCount, SCAN_RADIUS } from './scan.js';
import { createLog, addLog } from './log.js';
import { render } from './render.js';
import { createInput } from './input.js';
import { unlockAudio, setThrustSound, playScan, playDiscovery, playCollect, playWin } from './audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');

function fitCanvas() {
  canvas.width = window.innerWidth;
  canvas.height = window.innerHeight;
}
fitCanvas();
window.addEventListener('resize', fitCanvas);

function newGame() {
  const world = createWorld();
  const ship = createShip(world.station.x, world.station.y - 120);
  const scanner = createScanner();
  const log = createLog();
  return {
    world, ship, scanner, log,
    phase: 'title', // title | playing | won | lost
    lostReason: null,
    ore: 0,
    clock: 0, // seconds elapsed in the mission
    timeLeft: SURVEY_SECONDS,
    banner: '',
    bannerT: 0,
    frozen: false, // screenshot mode: render only, no simulation
    cam: { x: 0, y: 0 },
  };
}

let state = newGame();

function showBanner(text) {
  state.banner = text;
  state.bannerT = 3;
}

function onEvent(ev) {
  if (ev.ore) state.ore += ev.ore;
  addLog(state.log, ev.text, state.clock);
  if (ev.type === 'charted' || ev.type === 'surveyed' || ev.type === 'found') {
    showBanner(ev.type === 'charted' ? `${ev.text.split(' — ')[0]} CHARTED` : ev.text.split(' — ')[0].toUpperCase());
    playDiscovery();
  } else if (ev.type === 'ore') {
    playCollect();
  }
}

function launch() {
  if (state.phase === 'title') {
    state.phase = 'playing';
    addLog(state.log, 'Survey launched from Harbor Station.', 0);
    unlockAudio();
  }
}

function restart() {
  const frozen = state.frozen;
  const shot = state.shot;
  state = newGame();
  if (frozen) applyShot(state, shot);
}

const input = createInput(
  canvas,
  () => {
    unlockAudio();
    if (state.phase !== 'playing' || state.frozen) return;
    if (fireScan(state.scanner, state.ship)) {
      state.ship.fuel = Math.max(0, state.ship.fuel - SCAN_COST);
      playScan();
    }
  },
  () => launch(),
  () => restart(),
  (sx, sy) => {
    unlockAudio();
    if (state.phase === 'title') { launch(); return; }
    if (state.phase !== 'playing' || state.frozen) return;
    state.ship.target = { x: sx + state.cam.x, y: sy + state.cam.y };
  },
);

function step(dt) {
  if (state.phase !== 'playing' || state.frozen) return;
  const thrusting = stepShip(state.ship, input.keys, dt);
  setThrustSound(thrusting ? 1 : 0);
  state.clock += dt;
  state.timeLeft = Math.max(0, SURVEY_SECONDS - state.clock);
  if (state.bannerT > 0) state.bannerT -= dt;

  // Docking at Harbor Station refuels the Kestrel.
  if (dockedAtStation(state.ship, state.world.station)) {
    state.ship.fuel = Math.min(100, state.ship.fuel + 20 * dt);
  }

  stepScan(state.scanner, state.world, state.ship, dt, onEvent);

  // Win: every planet charted and the ore hold full.
  if (chartedCount(state.world) === 5 && state.ore >= ORE_GOAL) {
    state.phase = 'won';
    state.banner = '';
    playWin();
    return;
  }
  // Lose: out of fuel, or out of time.
  if (state.ship.fuel <= 0) {
    state.phase = 'lost';
    state.lostReason = 'fuel';
    state.ship.dead = true;
    setThrustSound(0);
    return;
  }
  if (state.timeLeft <= 0) {
    state.phase = 'lost';
    state.lostReason = 'time';
    setThrustSound(0);
  }
}

function cameraFor() {
  const w = canvas.width;
  const h = canvas.height;
  const x = clamp(state.ship.x - w / 2, 0, Math.max(0, WORLD_W - w));
  const y = clamp(state.ship.y - h / 2, 0, Math.max(0, WORLD_H - h));
  return { x, y };
}

// --- Screenshot presets: ?shot=1..4 stages a fixed, legible scene. ---
function applyShot(s, n) {
  s.shot = n;
  s.frozen = true;
  s.phase = 'playing';
  const W = s.world;
  const setLog = (lines) => {
    for (const [stamp, text] of lines) s.log.entries.push({ stamp, text });
  };
  if (n === 1) {
    // Cover: the open map — Ember + Verdant + the Veil Sun, ship mid-flight.
    s.ship.x = 900; s.ship.y = 420; s.ship.vx = 40; s.ship.vy = -12;
    s.ship.angle = -0.6; s.ship.thrusting = true; s.ship.fuel = 82;
    s.ore = 24; s.clock = 108; s.timeLeft = SURVEY_SECONDS - 108;
    W.planets[0].charted = true; W.planets[1].charted = true;
    setLog([['00:41', 'Ember charted — a molten world, rivers of fire under black crust'], ['01:32', 'Verdant charted — an ocean world, green continents under white cloud']]);
    s.cam = { x: 260, y: 180 };
  } else if (n === 2) {
    // Scanning: the Kestrel holds off Verdant, pulse ring expanding.
    s.ship.x = 880; s.ship.y = 300; s.ship.vx = 0; s.ship.vy = 0;
    s.ship.angle = 0.5; s.ship.thrusting = true; s.ship.fuel = 64;
    s.ore = 31; s.clock = 174; s.timeLeft = SURVEY_SECONDS - 174;
    W.planets[0].charted = true; W.planets[1].charted = true;
    W.anomalies[0].found = true;
    s.scanner.pulse = { x: s.ship.x, y: s.ship.y, t: 0.7 };
    setLog([
      ['00:41', 'Ember charted — a molten world, rivers of fire under black crust'],
      ['01:32', 'Verdant charted — an ocean world, green continents under white cloud'],
      ['02:40', 'Anomaly detected — Derelict Ark: a dead colony ship, its holds still sealed'],
    ]);
    s.cam = { x: 240, y: 120 };
  } else if (n === 3) {
    // Discovery: the Derelict Ark surveyed, banner up, log full.
    s.ship.x = 330; s.ship.y = 700; s.ship.vx = 0; s.ship.vy = 0;
    s.ship.angle = 2.4; s.ship.thrusting = true; s.ship.fuel = 51;
    s.ore = 47; s.clock = 269; s.timeLeft = SURVEY_SECONDS - 269;
    W.planets[0].charted = true; W.planets[1].charted = true; W.planets[2].charted = true;
    W.anomalies[0].found = true; W.anomalies[0].surveyed = true;
    s.banner = 'DERELICT ARK SURVEYED +12 ORE';
    s.bannerT = 99;
    setLog([
      ['00:41', 'Ember charted — a molten world, rivers of fire under black crust'],
      ['01:32', 'Verdant charted — an ocean world, green continents under white cloud'],
      ['02:40', 'Anomaly detected — Derelict Ark: a dead colony ship, its holds still sealed'],
      ['04:29', 'Derelict Ark surveyed (+12 ore)'],
    ]);
    s.cam = { x: 0, y: 480 };
  } else if (n === 4) {
    // Complete: every planet charted, hold full, survey complete.
    s.ship.x = 1180; s.ship.y = 800; s.ship.vx = 0; s.ship.vy = 0;
    s.ship.angle = -1.2; s.ship.thrusting = false; s.ship.fuel = 38;
    s.ore = 68; s.clock = 333; s.timeLeft = SURVEY_SECONDS - 333;
    for (const p of W.planets) p.charted = true;
    for (const a of W.anomalies) { a.found = true; a.surveyed = true; }
    s.phase = 'won';
    setLog([
      ['02:40', 'Anomaly detected — Derelict Ark: a dead colony ship, its holds still sealed'],
      ['04:29', 'Derelict Ark surveyed (+12 ore)'],
      ['05:12', 'Halo charted — a ringed giant, violet storms circling its waist'],
      ['05:28', 'Signal Monolith surveyed (+14 ore)'],
      ['05:33', 'Survey complete — the Veil Reach is charted.'],
    ]);
    s.cam = { x: 540, y: 560 };
  }
}

const params = new URLSearchParams(window.location.search);
const shot = Number(params.get('shot') || 0);
if (shot >= 1 && shot <= 4) applyShot(state, shot);

// --- Main loop ---
let last = performance.now();
let renderT = 0;
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  renderT += dt;
  step(dt);
  if (!state.frozen) state.cam = cameraFor();
  render(ctx, state, canvas.width, canvas.height, state.cam, renderT);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
