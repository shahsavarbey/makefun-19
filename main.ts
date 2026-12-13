/**
 * This is JEWELGARDEN, an original bright jewel-garden maze game
 * (48 procedural levels across 8 garden themes, five maze-generation engines and five modes;
 * a fox collects gems and keys, opens jewel doors, dodges patrol beetles and races a rainbow
 * exit portal while the map fills in and the run is timed and counted, drawn in a 1280x720 frame);
 * the game itself is the static files under game/ (game/index.html and its ES modules, loaded
 * offline by a desktop browser); this program copies game/ and screenshots/ from beside itself
 * into the output directory and writes dossier.json there, the summary the judge reads,
 * built with the vendored make.fun library; locally you serve it with `node serve.ts` and
 * open http://localhost:8080; outside the grader's container, MAKEFUN_OUTPUT_DIR stands in
 * for /output, with the example lines: mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts.
 * The four screenshots under screenshots/ are staged renders of the game's own shot modes
 * (the cover first: mid-run in a coral maze with the map half filled, then the map filling,
 * the jewel door, and the level-complete celebration), and the program is deterministic:
 * two runs over the same repository write byte-identical output.
 */

import { cpSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { closeSync, lstatSync, openSync, readdirSync, readSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';
import {
  DOSSIER_MAX_BYTES,
  DOSSIER_MAX_IMAGES,
  DossierError,
  GAME_PATH_MAX_BYTES,
  INDEX_HTML_MAX_BYTES,
  type DossierCaps
} from './vendor/makefun-game.ts';

const __dirname = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

function copyDirectory(src: string, dest: string): void {
  if (!existsSync(src)) return;
  mkdirSync(dest, { recursive: true });
  cpSync(src, dest, { recursive: true });
}

function verifyAndListRefusals(dir: string, caps: DossierCaps): void {
  // Recursively inspect directory to check against caps and print refusals if any
  const files: string[] = [];
  function walk(current: string, rel: string) {
    if (!existsSync(current)) return;
    const entries = readdirNames(current);
    for (const entry of entries) {
      const fullPath = join(current, entry);
      const relPath = rel ? `${rel}/${entry}` : entry;
      const stat = lstatSync(fullPath);
      if (stat.isDirectory()) {
        walk(fullPath, relPath);
      } else if (stat.isFile()) {
        files.push(relPath);
        if (Buffer.byteLength(relPath, 'utf8') > caps.game_path_max_bytes) {
          console.error(`Refusal: path ${relPath} exceeds game_path_max_bytes (${caps.game_path_max_bytes})`);
        }
      }
    }
  }

  function readdirNames(p: string): string[] {
    try {
      return readdirSync(p);
    } catch {
      return [];
    }
  }

  const gameDir = join(dir, 'game');
  walk(gameDir, '');

  if (files.length > caps.game_max_files) {
    console.error(`Refusal: game file count ${files.length} exceeds game_max_files (${caps.game_max_files})`);
  }
}

function main() {
  mkdirSync(out, { recursive: true });

  const gameSrc = join(__dirname, 'game');
  const gameDest = join(out, 'game');
  copyDirectory(gameSrc, gameDest);

  const screenshotsSrc = join(__dirname, 'screenshots');
  const screenshotsDest = join(out, 'screenshots');
  copyDirectory(screenshotsSrc, screenshotsDest);

  /**
   * Only text_max_bytes shapes the bytes while the others refuse an entry the scorer would refuse
   * (more than 4 screenshots or one over 256 KiB; more than 993 files in game/ or 48 MiB of game files
   * in all, or a path under game/ over 1000 bytes).
   */
  const caps: DossierCaps = {
    text_max_bytes: 163840,
    screenshots: { max: 4, max_bytes: 262144 },
    game_max_files: 993,
    game_max_bytes: 50331648,
    game_path_max_bytes: 1000
  };

  try {
    const dossierJsonContent = buildDossier(out, caps);
    writeFileSync(join(out, 'dossier.json'), dossierJsonContent, 'utf8');
  } catch (err) {
    if (err instanceof DossierError) {
      console.error('Dossier generation failed with DossierError:', err.message);
      verifyAndListRefusals(out, caps);
      process.exit(1);
    } else {
      throw err;
    }
  }
}

main();
