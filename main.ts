// Ember Clash — the entrypoint for make.fun (Node 22, standard library only).
//
// What it does, in plain terms: it gathers this repository's game/ folder
// (plain static files a desktop browser opens offline) and screenshots/
// folder, copies both into the output directory, and asks the vendored
// make.fun library to write the dossier.json the judge reads — a manifest
// of the game's files plus the screenshots, byte for byte as the library
// builds it. Run it locally first to catch any dossier refusal:
//
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
//
// Inside the grader the output directory is /output; outside it, the
// MAKEFUN_OUTPUT_DIR environment variable stands in for /output.

import { cpSync, existsSync, mkdirSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError } from './vendor/makefun-game.ts';

const repoRoot = fileURLToPath(new URL('.', import.meta.url));
const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// The caps the gate enforces on what this entry hands in: at most 4
// screenshots of 256 KiB each, game/ under 993 entries and 48 MiB, and the
// dossier text capped at 160 KiB.
const caps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

function fail(message) {
  console.error(`main.ts: ${message}`);
  process.exitCode = 1;
}

function countEntries(dir) {
  let total = 0;
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    total += 1;
    if (entry.isDirectory()) total += countEntries(join(dir, entry.name));
  }
  return total;
}

function main() {
  const gameDir = join(repoRoot, 'game');
  const shotsDir = join(repoRoot, 'screenshots');

  if (!existsSync(join(gameDir, 'index.html'))) {
    fail('game/index.html is missing — the page a browser opens.');
    return;
  }
  const shots = existsSync(shotsDir)
    ? readdirSync(shotsDir).filter((name) => !name.startsWith('.')).sort()
    : [];
  if (shots.length < 3 || shots.length > 4) {
    fail(`screenshots/ holds ${shots.length} images; the entry needs 3 or 4.`);
    return;
  }
  for (const name of shots) {
    const size = statSync(join(shotsDir, name)).size;
    if (size > caps.screenshots.max_bytes) {
      fail(`screenshots/${name} is ${size} bytes (max ${caps.screenshots.max_bytes}).`);
      return;
    }
  }
  const gameEntries = countEntries(gameDir);
  if (gameEntries > caps.game_max_files) {
    fail(`game/ holds ${gameEntries} entries (max ${caps.game_max_files}).`);
    return;
  }

  mkdirSync(outDir, { recursive: true });
  cpSync(gameDir, join(outDir, 'game'), { recursive: true });
  cpSync(shotsDir, join(outDir, 'screenshots'), { recursive: true });

  try {
    writeFileSync(join(outDir, 'dossier.json'), buildDossier(outDir, caps));
  } catch (err) {
    if (err instanceof DossierError) {
      fail(`no dossier.json written: ${err.message}`);
      return;
    }
    throw err;
  }
  console.log(`main.ts: wrote ${join(outDir, 'dossier.json')} (${shots.length} screenshots, ${gameEntries} game entries)`);
}

main();
