// main.ts — Veil Cartographer hand-in: copies game/ + screenshots/ to /output
// and writes /output/dossier.json with buildDossier from vendor/makefun-game.ts.
// v2: the gates live in validate(); check_gate() calls validate() and reports.
// The output is byte-identical to v1.
import { cpSync, existsSync, mkdirSync, readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

const REPO_ROOT = dirname(fileURLToPath(import.meta.url));
const OUT = resolve(process.env.MAKEFUN_OUTPUT_DIR ?? '/output');

const CAPS = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
};

const PNG_MAGIC = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];
const JPEG_MAGIC = [0xff, 0xd8, 0xff];

/** What validate() measured, for the log line. */
interface HandIn {
  gameBytes: number;
  shotCount: number;
}

function fail(message: string): never {
  throw new Error(`main.ts: ${message}`);
}

/** Every gate the hand-in must pass, before anything is written. */
function validate(gameDir: string, shotsDir: string): HandIn {
  // Gate: game/ is a directory holding index.html.
  if (!existsSync(gameDir) || !statSync(gameDir).isDirectory()) fail('game/: no such directory');
  const indexHtml = join(gameDir, 'index.html');
  if (!existsSync(indexHtml) || !statSync(indexHtml).isFile()) fail('game/index.html: no such file');
  if (statSync(indexHtml).size > 1024 * 1024) fail('game/index.html: over 1 MiB');

  // Gate: game/ stays inside the size and entry caps (walk once, count all).
  let gameBytes = 0;
  let gameEntries = 0;
  const walk = (dir: string): void => {
    for (const name of readdirSync(dir)) {
      const path = join(dir, name);
      const st = statSync(path);
      gameEntries++;
      if (gameEntries > CAPS.game_max_files) fail('game/: over 993 files and directories');
      if (st.isDirectory()) {
        walk(path);
      } else if (st.isFile()) {
        gameBytes += st.size;
        if (gameBytes > CAPS.game_max_bytes) fail('game/: over 48 MiB');
      } else {
        fail(`game/${name}: a symbolic link or special file`);
      }
    }
  };
  walk(gameDir);

  // Gate: screenshots/ holds 3 or 4 PNG/JPEG images, each at most 256 KiB.
  if (!existsSync(shotsDir) || !statSync(shotsDir).isDirectory()) fail('screenshots/: no such directory');
  const shots = readdirSync(shotsDir).filter((n) => !n.startsWith('.')).sort();
  if (shots.length < 3 || shots.length > 4) fail(`screenshots/: holds ${shots.length} images, need 3 or 4`);
  for (const name of shots) {
    const path = join(shotsDir, name);
    if (!statSync(path).isFile()) fail(`screenshots/${name}: not a regular file`);
    const bytes = readFileSync(path);
    if (bytes.length > CAPS.screenshots.max_bytes) fail(`screenshots/${name}: over 256 KiB`);
    const isPng = PNG_MAGIC.every((b, i) => bytes[i] === b);
    const isJpeg = JPEG_MAGIC.every((b, i) => bytes[i] === b);
    if (!isPng && !isJpeg) fail(`screenshots/${name}: neither PNG nor JPEG`);
  }

  return { gameBytes, shotCount: shots.length };
}

/** Run the gates and say so; throws on the first gate that fails. */
function check_gate(gameDir: string, shotsDir: string): HandIn {
  const measured = validate(gameDir, shotsDir);
  console.log(`main.ts: gates pass (game ${measured.gameBytes} bytes, ${measured.shotCount} screenshots)`);
  return measured;
}

function main(): void {
  const gameDir = join(REPO_ROOT, 'game');
  const shotsDir = join(REPO_ROOT, 'screenshots');
  const measured = check_gate(gameDir, shotsDir);

  // Hand the game in: /output is a mount point, so only mkdir + copy into it.
  mkdirSync(OUT, { recursive: true });
  cpSync(gameDir, join(OUT, 'game'), { recursive: true });
  cpSync(shotsDir, join(OUT, 'screenshots'), { recursive: true });

  // Gate: the dossier matches what buildDossier writes, and stays under 1.5 MiB.
  const dossier = buildDossier(OUT, CAPS);
  if (dossier.length > 1572864) fail('dossier.json: over 1.5 MiB');
  writeFileSync(join(OUT, 'dossier.json'), dossier);
  console.log(`main.ts: wrote ${OUT} (game ${measured.gameBytes} bytes, ${measured.shotCount} screenshots, dossier ${dossier.length} bytes)`);
}

main();
