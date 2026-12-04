// world.js — the Veil Reach star system: planets, station, anomalies, resources.
// Everything is placed from a fixed seed so the map is the same every run.
export function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const WORLD_W = 2400;
export const WORLD_H = 1400;
export const SURVEY_SECONDS = 480;
export const ORE_GOAL = 60;

export function createWorld() {
  const rng = mulberry32(20261204);

  // Starfield: three depth layers, fixed in world space.
  const stars = [];
  for (let i = 0; i < 340; i++) {
    stars.push({
      x: rng() * WORLD_W,
      y: rng() * WORLD_H,
      r: 0.6 + rng() * 1.6,
      layer: 1 + Math.floor(rng() * 3),
      tw: rng() * Math.PI * 2,
    });
  }

  // Nebula blobs: big soft colour washes that give the map its memory.
  const nebulae = [
    { x: 420, y: 300, r: 520, color: 'rgba(120,60,180,0.20)' },
    { x: 1900, y: 320, r: 460, color: 'rgba(30,120,160,0.20)' },
    { x: 1500, y: 1100, r: 560, color: 'rgba(180,70,90,0.16)' },
    { x: 600, y: 1050, r: 420, color: 'rgba(200,140,50,0.14)' },
    { x: 1150, y: 650, r: 640, color: 'rgba(60,80,200,0.13)' },
  ];

  const sun = { name: 'Veil Sun', x: 1180, y: 660, r: 92, color: '#ffd27a', core: '#fff3c4' };

  // Five planets, each one colour, one shape, one personality.
  const planets = [
    {
      name: 'Ember', x: 430, y: 330, r: 46, color: '#e8542f', dark: '#7a1f0d',
      detail: 'lava', blurb: 'a molten world, rivers of fire under black crust',
      charted: false, chartProgress: 0,
    },
    {
      name: 'Verdant', x: 1060, y: 250, r: 58, color: '#3fae6a', dark: '#14532d',
      detail: 'ocean', blurb: 'an ocean world, green continents under white cloud',
      charted: false, chartProgress: 0,
    },
    {
      name: 'Pale', x: 1830, y: 300, r: 42, color: '#bcd8f0', dark: '#5d7ea6',
      detail: 'ice', blurb: 'an ice world, frozen seas cracked into bright veins',
      charted: false, chartProgress: 0,
    },
    {
      name: 'Rust', x: 620, y: 1060, r: 50, color: '#c46a3a', dark: '#6e3418',
      detail: 'crater', blurb: 'a desert world, red dust and old impact scars',
      charted: false, chartProgress: 0,
    },
    {
      name: 'Halo', x: 1560, y: 1080, r: 72, color: '#8a6fd6', dark: '#3d2a6e',
      detail: 'bands', blurb: 'a ringed giant, violet storms circling its waist',
      charted: false, chartProgress: 0, ring: true,
    },
  ];

  const station = {
    name: 'Harbor Station', x: 1180, y: 950, r: 26,
    blurb: 'home base — dock close to refuel',
  };

  // Hidden anomalies: invisible until a scan pulse finds them.
  const anomalies = [
    {
      name: 'Derelict Ark', x: 300, y: 720, r: 30, kind: 'wreck',
      blurb: 'a dead colony ship, its holds still sealed',
      found: false, surveyed: false, ore: 12,
    },
    {
      name: 'Crystal Field', x: 1980, y: 820, r: 34, kind: 'crystal',
      blurb: 'a drifting field of singing crystals',
      found: false, surveyed: false, ore: 10,
    },
    {
      name: 'Signal Monolith', x: 2080, y: 560, r: 26, kind: 'monolith',
      blurb: 'a black slab broadcasting prime numbers',
      found: false, surveyed: false, ore: 14,
    },
  ];

  // Asteroid belt ringing the sun.
  const asteroids = [];
  for (let i = 0; i < 90; i++) {
    const a = rng() * Math.PI * 2;
    const d = 400 + rng() * 150;
    asteroids.push({
      x: sun.x + Math.cos(a) * d,
      y: sun.y + Math.sin(a) * d * 0.72,
      r: 4 + rng() * 12,
      rot: rng() * Math.PI * 2,
    });
  }

  // Loose ore nodes and fuel cells scattered to reward going far.
  const oreNodes = [];
  const oreSpots = [
    [700, 500], [900, 420], [1350, 420], [1600, 480], [760, 820], [980, 1180],
    [1330, 1230], [1750, 640], [1900, 1060], [520, 640], [420, 880], [2050, 980],
    [1450, 860], [1080, 520],
  ];
  for (const [x, y] of oreSpots) oreNodes.push({ x, y, r: 9, taken: false });

  const fuelCells = [];
  const fuelSpots = [[820, 700], [1500, 560], [980, 900], [1760, 1160], [560, 420], [2050, 760]];
  for (const [x, y] of fuelSpots) fuelCells.push({ x, y, r: 11, taken: false });

  return { stars, nebulae, sun, planets, station, anomalies, asteroids, oreNodes, fuelCells, rng };
}

/** Distance between two points. */
export function dist(ax, ay, bx, by) {
  return Math.hypot(ax - bx, ay - by);
}

/** Clamp a value between lo and hi. */
export function clamp(v, lo, hi) {
  return v < lo ? lo : v > hi ? hi : v;
}

/** Format seconds as MM:SS. */
export function fmtTime(s) {
  const m = Math.floor(s / 60);
  const r = Math.max(0, Math.floor(s % 60));
  return `${String(m).padStart(2, '0')}:${String(r).padStart(2, '0')}`;
}
