// LETTER THIEF v3 — the make.fun entry hand-in (Node 22, standard library only).
// The game is this directory's game/ folder: plain static files a desktop
// browser loads offline (game/index.html and its ES modules, no library and
// no network request). This program copies game/ and screenshots/ from beside
// this file to /output and writes /output/dossier.json, the summary the judge
// reads, with the vendored make.fun dossier library. Outside the grader's
// container, MAKEFUN_OUTPUT_DIR stands in for /output:
//   MAKEFUN_OUTPUT_DIR=out node main.ts
import { cpSync, existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError } from './vendor/makefun-game.ts';
import type { DossierCaps } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// Fail early with a plain message if the game is not where this file expects
// it, instead of letting cpSync throw a bare ENOENT halfway through.
if (!existsSync(join(here, 'game', 'index.html'))) {
  console.error('main.ts: game/index.html is missing — nothing to hand in');
  process.exit(1);
}

// The scorer's own caps (reference/gate.json): only text_max_bytes shapes the
// bytes; the others refuse an entry the scorer would refuse (more than 4
// screenshots or one over 256 KiB; more than 993 files in game/ or 48 MiB of
// game files, in all, or a path under game/ over 1000 bytes).
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

// Fresh output every run, so a stale file from an earlier run can never leak in.
mkdirSync(out, { recursive: true });
rmSync(join(out, 'game'), { recursive: true, force: true });
rmSync(join(out, 'screenshots'), { recursive: true, force: true });
cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
if (existsSync(join(here, 'screenshots'))) {
  cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });
}

try {
  const dossierPath = join(out, 'dossier.json');
  writeFileSync(dossierPath, buildDossier(out, caps));
  console.log(`wrote ${dossierPath}`);
} catch (err) {
  if (err instanceof DossierError) {
    // buildDossier stops at its first refusal; its message names the cap and
    // the path over it, which is what a local run is for reading.
    console.error(`main.ts: no dossier.json written: ${err.message}`);
    process.exitCode = 1;
  } else {
    throw err;
  }
}

// Verify the hand-in before calling it done: read the dossier back and check
// it really describes what is on disk. A dossier that names a different
// number of screenshots than screenshots/ holds, or whose cover is not the
// first screenshot, would hand the judge a different game than the one
// tested — so refuse the run instead of printing success.
if (process.exitCode !== 1) {
  const dossierPath = join(out, 'dossier.json');
  const doc = JSON.parse(readFileSync(dossierPath, 'utf8')) as {
    schema?: unknown;
    cover?: unknown;
    images?: unknown;
  };
  const onDisk = readdirSync(join(out, 'screenshots'), { withFileTypes: true })
    .filter((e) => e.isFile() && !e.name.startsWith('.'))
    .map((e) => e.name)
    .sort();
  const problems: string[] = [];
  if (doc.schema !== 'makefun/dossier/v1') problems.push(`schema is ${String(doc.schema)}`);
  if (doc.cover !== 0) problems.push(`cover is ${String(doc.cover)}, not 0`);
  if (!Array.isArray(doc.images)) {
    problems.push('images is not an array');
  } else {
    const named = (doc.images as { name?: unknown }[]).map((im) => im.name);
    if (named.length !== onDisk.length) {
      problems.push(`dossier names ${named.length} screenshots, disk holds ${onDisk.length}`);
    }
    for (let i = 0; i < Math.min(named.length, onDisk.length); i++) {
      if (named[i] !== onDisk[i]) problems.push(`screenshot ${i}: dossier names ${String(named[i])}, disk holds ${onDisk[i]}`);
    }
  }
  if (problems.length) {
    console.error(`main.ts: dossier does not match the hand-in: ${problems.join('; ')}`);
    process.exit(1);
  }
  console.log(`verified dossier.json: ${onDisk.length} screenshots, cover ${onDisk[0]}`);
}
