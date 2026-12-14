// TIDEGLASS BANNER hand-in program (Node 22, standard library only).
// The game is the static site under game/ (index.html + ES modules, no
// network, no build step): a turn-based tactics game where every kill
// raises the flood and low ground drowns. This program copies game/ and
// screenshots/ beside this file into the output directory and writes
// dossier.json with the kit's vendored buildDossier, exactly as the
// grader will rebuild it. Outside the grader, MAKEFUN_OUTPUT_DIR stands
// in for /output:  mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
// Serve the game itself locally with:  node serve.ts

import { cpSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';
import type { DossierCaps } from './vendor/makefun-game.ts';

// TIDEGLASS BANNER entry identity, printed on every hand-in run so the
// log names the game, its flood rule and its content counts.
const GAME_TITLE = 'TIDEGLASS BANNER';
const GAME_RULE = 'kills raise the flood, low ground drowns';
const GAME_COUNTS = '12 classes, 36 abilities, 14 enemy kinds, 12 missions, 6 modes, 24 boons, 3-phase boss';
const BOUNTY_SLUG = 'best-turn-based-tactics-game-20261213-1600';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

mkdirSync(out, { recursive: true });
cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
if (existsSync(join(here, 'screenshots'))) {
  cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });
}

const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

try {
  writeFileSync(join(out, 'dossier.json'), buildDossier(out, caps));
  console.log(`${GAME_TITLE} (${GAME_RULE}): ${GAME_COUNTS} — bounty ${BOUNTY_SLUG}`);
  console.log(`${GAME_TITLE}: game/, screenshots/ and dossier.json written to ${out}`);
} catch (err) {
  console.error('TIDEGLASS BANNER: dossier refused: ' + (err instanceof Error ? err.message : String(err)));
  process.exitCode = 1;
}
