// ship.js — the survey ship Kestrel: thrust, drift, autopilot, fuel.
import { WORLD_W, WORLD_H, clamp } from './world.js';

export const SHIP_THRUST = 170; // px/s^2
export const SHIP_DRAG = 0.32; // per second, gentle so drift is felt
export const SHIP_MAX_SPEED = 280;
export const FUEL_MAX = 100;
export const FUEL_BURN = 6; // per second of thrust
export const SCAN_COST = 3;

export function createShip(x, y) {
  return {
    x, y,
    vx: 0, vy: 0,
    angle: -Math.PI / 2, // nose up
    fuel: FUEL_MAX,
    thrusting: false,
    target: null, // {x, y} autopilot destination from a mouse click
    dead: false,
  };
}

/**
 * Step the ship one frame. `keys` is a set of held key codes, `dt` seconds.
 * Returns true when thrust was applied (for sound + flame).
 */
export function stepShip(ship, keys, dt) {
  let ax = 0;
  let ay = 0;
  if (keys.has('KeyW') || keys.has('ArrowUp')) ay -= 1;
  if (keys.has('KeyS') || keys.has('ArrowDown')) ay += 1;
  if (keys.has('KeyA') || keys.has('ArrowLeft')) ax -= 1;
  if (keys.has('KeyD') || keys.has('ArrowRight')) ax += 1;

  // Mouse autopilot: steer toward the clicked point, ease off on arrival.
  if (ship.target) {
    const dx = ship.target.x - ship.x;
    const dy = ship.target.y - ship.y;
    const d = Math.hypot(dx, dy);
    if (d < 26) {
      ship.target = null;
    } else {
      ax += (dx / d) * 0.9;
      ay += (dy / d) * 0.9;
    }
  }

  const mag = Math.hypot(ax, ay);
  ship.thrusting = false;
  if (mag > 0.01 && ship.fuel > 0 && !ship.dead) {
    const nx = ax / mag;
    const ny = ay / mag;
    ship.vx += nx * SHIP_THRUST * dt;
    ship.vy += ny * SHIP_THRUST * dt;
    ship.angle = Math.atan2(ny, nx);
    ship.fuel = Math.max(0, ship.fuel - FUEL_BURN * dt);
    ship.thrusting = true;
    // Any manual key cancels the autopilot target.
    if (keys.size > 0) ship.target = null;
  }

  // Drag + speed cap, then integrate. Drift is the feel of the game.
  const drag = Math.max(0, 1 - SHIP_DRAG * dt);
  ship.vx *= drag;
  ship.vy *= drag;
  const speed = Math.hypot(ship.vx, ship.vy);
  if (speed > SHIP_MAX_SPEED) {
    ship.vx = (ship.vx / speed) * SHIP_MAX_SPEED;
    ship.vy = (ship.vy / speed) * SHIP_MAX_SPEED;
  }
  ship.x = clamp(ship.x + ship.vx * dt, 40, WORLD_W - 40);
  ship.y = clamp(ship.y + ship.vy * dt, 40, WORLD_H - 40);
  if (ship.x <= 40 || ship.x >= WORLD_W - 40) ship.vx *= -0.4;
  if (ship.y <= 40 || ship.y >= WORLD_H - 40) ship.vy *= -0.4;
  return ship.thrusting;
}

/** Refuel rate when docked close to Harbor Station. */
export function dockedAtStation(ship, station) {
  return Math.hypot(ship.x - station.x, ship.y - station.y) < station.r + 70;
}
