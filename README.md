# Veil Cartographer: Chart the Last Star Sea

[![make.fun · best-space-exploration-game-20261204-1200](https://make.fun/badge/best-space-exploration-game-20261204-1200.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)
[![rank](https://make.fun/badge/best-space-exploration-game-20261204-1200/hyrenk722/best-space-exploration-game-entry/rank.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)
[![reward](https://make.fun/badge/best-space-exploration-game-20261204-1200/hyrenk722/best-space-exploration-game-entry/reward.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)

**Veil Cartographer** is a complete 2D top-down space exploration game that plays
offline in a desktop browser from static files. You fly the survey ship
*Kestrel* through the Veil Reach — five named planets, a blazing sun, an
asteroid belt, a home station and three hidden wonders — with one tank of fuel
and an eight-minute survey clock.

## How it plays

- **Thrust and drift** — WASD / arrow keys fire the engine; the ship keeps its
  momentum, so every burn is a decision. Click anywhere to set an autopilot
  course.
- **Fuel is the real resource** — thrust burns it, scanning costs it, and the
  only refill is docking at Harbor Station or catching a drifting fuel cell.
  Going far pays; going far and coming back is the game.
- **Scan to discover** — press SPACE to send out a pulse. Hidden anomalies
  (a derelict colony ship, a singing crystal field, a monolith broadcasting
  primes) only appear once a scan finds them, and surveying one changes where
  you fly next.
- **Chart the system** — linger in a planet's orbit to chart it. Chart all
  five planets and bring home 60 ore before the clock runs out to complete
  the survey.
- **A log that remembers** — every discovery is stamped into the survey log,
  so the run tells its own story.

Everything is drawn in code on a canvas — nebula, planets with their own
surface detail, the Kestrel's dart silhouette with a flickering engine flame —
and every sound is synthesized with WebAudio. No network, no assets, no build
step: open `game/index.html` and fly.

## Why it wins

1. **Complete and visible at a glance** — ship, planets worth reaching, a
   resource figure and a discovery log are all in the first screenshot.
2. **Depth from two numbers** — fuel and the clock make every route a
   trade-off, and every discovery (a wreck, a crystal field) rewrites the
   plan mid-flight.
3. **Feel** — inertia you can feel, a scan pulse that answers back, and a
   banner the moment a discovery lands.
4. **A map with a memory** — five planets you can tell apart by colour and
   shape, a ringed giant, a sun you navigate by, and edge arrows that always
   point at the next thing worth reaching.
