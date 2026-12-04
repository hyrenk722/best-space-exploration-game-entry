// scan.js — the survey scanner: pulses that reveal anomalies, charting planets,
// and surveying what the scan finds. A discovery changes the next decision.
import { dist } from './world.js';

export const SCAN_RADIUS = 300;
export const SCAN_TIME = 1.4; // seconds the pulse ring expands
export const CHART_RADIUS = 110; // extra reach beyond a planet's edge
export const CHART_SECONDS = 2.0; // time inside the zone to chart it
export const SURVEY_RADIUS = 70;

export function createScanner() {
  return {
    pulse: null, // {x, y, t} while a scan ring is expanding
    cooldown: 0,
  };
}

/** Fire a scan pulse from the ship. Returns false when on cooldown or out of fuel. */
export function fireScan(scanner, ship) {
  if (scanner.cooldown > 0 || scanner.pulse) return false;
  if (ship.fuel < 3) return false;
  scanner.pulse = { x: ship.x, y: ship.y, t: 0 };
  scanner.cooldown = 1.8;
  return true;
}

/**
 * Step the scanner. Reveals anomalies the pulse reaches, charts planets the
 * ship lingers near, and surveys revealed anomalies the ship closes on.
 * `onEvent` receives {type, text, ore} for banner + log + sound.
 */
export function stepScan(scanner, world, ship, dt, onEvent) {
  scanner.cooldown = Math.max(0, scanner.cooldown - dt);

  if (scanner.pulse) {
    const p = scanner.pulse;
    p.t += dt;
    const r = (p.t / SCAN_TIME) * SCAN_RADIUS;
    for (const a of world.anomalies) {
      if (!a.found && dist(p.x, p.y, a.x, a.y) <= r) {
        a.found = true;
        onEvent({
          type: 'found',
          text: `Anomaly detected — ${a.name}: ${a.blurb}`,
          ore: 0,
        });
      }
    }
    if (p.t >= SCAN_TIME) scanner.pulse = null;
  }

  // Charting: linger inside a planet's orbit zone and the map fills in.
  for (const planet of world.planets) {
    if (planet.charted) continue;
    const d = dist(ship.x, ship.y, planet.x, planet.y);
    if (d < planet.r + CHART_RADIUS) {
      planet.chartProgress += dt;
      if (planet.chartProgress >= CHART_SECONDS) {
        planet.charted = true;
        onEvent({
          type: 'charted',
          text: `${planet.name} charted — ${planet.blurb}`,
          ore: 10,
        });
      }
    } else {
      planet.chartProgress = Math.max(0, planet.chartProgress - dt * 0.5);
    }
  }

  // Surveying: close on a revealed anomaly to crack it open.
  for (const a of world.anomalies) {
    if (!a.found || a.surveyed) continue;
    if (dist(ship.x, ship.y, a.x, a.y) < SURVEY_RADIUS) {
      a.surveyed = true;
      onEvent({
        type: 'surveyed',
        text: `${a.name} surveyed (+${a.ore} ore)`,
        ore: a.ore,
      });
    }
  }

  // Pickups: ore nodes and fuel cells on contact.
  for (const node of world.oreNodes) {
    if (!node.taken && dist(ship.x, ship.y, node.x, node.y) < 26) {
      node.taken = true;
      onEvent({ type: 'ore', text: 'Ore recovered (+4)', ore: 4 });
    }
  }
  for (const cell of world.fuelCells) {
    if (!cell.taken && dist(ship.x, ship.y, cell.x, cell.y) < 30) {
      cell.taken = true;
      ship.fuel = Math.min(100, ship.fuel + 25);
      onEvent({ type: 'fuel', text: 'Fuel cell recovered (+25 fuel)', ore: 0 });
    }
  }
}

/** How many planets are charted. */
export function chartedCount(world) {
  return world.planets.filter((p) => p.charted).length;
}
