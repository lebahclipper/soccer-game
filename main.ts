// Striker Valley — the entry program (Node 22, standard library only).
// It hands the game in: copies this repository's game/ and screenshots/
// beside it to /output (or MAKEFUN_OUTPUT_DIR outside the grader) and
// writes /output/dossier.json with the vendored make.fun library, which the
// judge reads. Run it locally first:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { cpSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { closeSync, lstatSync, openSync, readdirSync, readSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  DOSSIER_MAX_BYTES,
  DOSSIER_MAX_IMAGES,
  DossierError,
  GAME_PATH_MAX_BYTES,
  INDEX_HTML_MAX_BYTES,
  buildDossier,
  type DossierCaps,
} from './vendor/makefun-game.ts';

const REPO_ROOT = fileURLToPath(new URL('.', import.meta.url));
const OUTPUT_DIR = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// The scorer's own caps (reference/gate.json): text_max_bytes shapes the
// dossier's bytes; the rest refuse an entry the scorer would refuse — more
// than 4 screenshots or one over 256 KiB; more than 993 files in game/ or
// 48 MiB of game files in all, or a path under game/ over 1000 bytes.
const CAPS: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

function handIn() {
  mkdirSync(OUTPUT_DIR, { recursive: true });
  cpSync(join(REPO_ROOT, 'game'), join(OUTPUT_DIR, 'game'), { recursive: true });
  mkdirSync(join(OUTPUT_DIR, 'screenshots'), { recursive: true });
  if (existsSync(join(REPO_ROOT, 'screenshots'))) {
    cpSync(join(REPO_ROOT, 'screenshots'), join(OUTPUT_DIR, 'screenshots'), { recursive: true });
  }
  try {
    writeFileSync(join(OUTPUT_DIR, 'dossier.json'), buildDossier(OUTPUT_DIR, CAPS));
  } catch (err) {
    if (!(err instanceof DossierError)) throw err;
    console.error(describeRefusals(OUTPUT_DIR, CAPS, err));
    process.exitCode = 1;
  }
}

/** Every refusal buildDossier would make, one line each, then its own words. */
function describeRefusals(dir: string, caps: DossierCaps, err: Error): string {
  let found: string[] = [];
  try {
    found = [...checkGameTree(dir, caps), ...checkScreenshots(dir, caps)];
  } catch {
    // A file that went away mid-walk: buildDossier's own words still follow.
  }
  if (found.length === 0) return `main.ts: no dossier.json written: ${err.message}`;
  return [
    `main.ts: no dossier.json written: buildDossier refuses this entry (${found.length} ${found.length === 1 ? 'reason' : 'reasons'}):`,
    ...found.map((line) => `  ${line}`),
    `(buildDossier stopped at the first it met: ${err.message})`,
  ].join('\n');
}

const fmt = (v: number): string => v.toLocaleString('en-US');

function isDirectory(path: string): boolean {
  try {
    return lstatSync(path).isDirectory();
  } catch {
    return false;
  }
}

/** Walk game/ the way buildDossier does and list every cap it would break. */
function checkGameTree(dir: string, caps: DossierCaps): string[] {
  const found: string[] = [];
  const treeDir = join(dir, 'game');
  const maxEntries = caps.game_max_files ?? Infinity;
  const maxTreeBytes = caps.game_max_bytes ?? Infinity;
  const maxPathBytes = caps.game_path_max_bytes ?? GAME_PATH_MAX_BYTES;
  if (!isDirectory(treeDir)) {
    return ['dossier: game/ is missing or not a directory (it is a directory of static files, its index.html at its root)'];
  }
  const files: { path: string; bytes: number }[] = [];
  const directories: string[] = [];
  const longPaths: string[] = [];
  const under = new Map<string, number>();
  let entries = 0;
  const stack = [''];
  while (stack.length > 0) {
    const rel = stack.pop()!;
    let listing: ReturnType<typeof readdirSync>;
    try {
      listing = readdirSync(rel === '' ? treeDir : join(treeDir, rel), { withFileTypes: true });
    } catch {
      found.push(`dossier: game/${rel === '' ? '' : `${rel}/`} cannot be read`);
      continue;
    }
    for (const entry of listing) {
      const path = rel === '' ? entry.name : `${rel}/${entry.name}`;
      if (Buffer.byteLength(path) > maxPathBytes) {
        longPaths.push(`dossier cap: game/${path} is a path of ${fmt(Buffer.byteLength(path))} bytes (max ${fmt(maxPathBytes)})`);
      }
      entries++;
      const top = path.split('/')[0]!;
      const st = lstatSync(join(treeDir, path));
      if (st.isDirectory()) {
        directories.push(path);
        stack.push(path);
      } else if (st.isFile()) {
        files.push({ path, bytes: st.size });
      } else {
        found.push(`dossier: game/${path} is a symbolic link or special file (game/ holds plain files and directories only)`);
      }
      if (rel !== '') under.set(top, (under.get(top) ?? 0) + 1);
    }
  }
  found.push(...longPaths.slice(0, 5));
  if (longPaths.length > 5) found.push(`dossier cap: ... and ${fmt(longPaths.length - 5)} more paths under game/ over ${fmt(maxPathBytes)} bytes`);
  if (entries > maxEntries) {
    const most = [...under].sort((a, b) => b[1] - a[1]).slice(0, 3).map(([top, count]) => `game/${top}/ (${fmt(count)})`);
    found.push(`dossier cap: game/ has ${fmt(entries)} files and directories (max ${fmt(maxEntries)})${most.length > 0 ? `; the most in ${most.join(', ')}` : ''}`);
  }
  const total = files.reduce((sum, f) => sum + f.bytes, 0);
  if (total > maxTreeBytes) {
    const largest = [...files].sort((a, b) => b.bytes - a.bytes).slice(0, 3).map((f) => `game/${f.path} (${fmt(f.bytes)} bytes)`);
    found.push(`dossier cap: game/'s files come to ${fmt(total)} bytes (max ${fmt(maxTreeBytes)}); the largest: ${largest.join(', ')}`);
  }
  const index = files.find((f) => f.path === 'index.html');
  if (directories.includes('index.html')) found.push('dossier: game/index.html is a directory, not the page');
  else if (index === undefined) found.push("dossier: game/index.html is missing (the page a browser opens, at game/'s root)");
  else if (index.bytes > INDEX_HTML_MAX_BYTES) found.push(`dossier cap: game/index.html is ${fmt(index.bytes)} bytes (max ${fmt(INDEX_HTML_MAX_BYTES)})`);
  return found;
}

/** Check screenshots/ the way buildDossier reads it: plain files in name order. */
function checkScreenshots(dir: string, caps: DossierCaps): string[] {
  const found: string[] = [];
  const shotsDir = join(dir, 'screenshots');
  const maxShots = Math.min(caps.screenshots?.max ?? DOSSIER_MAX_IMAGES, DOSSIER_MAX_IMAGES);
  const maxShotBytes = Math.min(caps.screenshots?.max_bytes ?? DOSSIER_MAX_BYTES, DOSSIER_MAX_BYTES);
  if (!isDirectory(shotsDir)) {
    return ['dossier: screenshots/ is missing or not a directory (it holds your PNG or JPEG screenshots, the first by name the cover)'];
  }
  let listing: ReturnType<typeof readdirSync>;
  try {
    listing = readdirSync(shotsDir, { withFileTypes: true });
  } catch {
    return ['dossier: screenshots/ cannot be read'];
  }
  const shots = listing
    .filter((e) => e.isFile() && !e.name.startsWith('.'))
    .map((e) => e.name)
    .sort();
  if (shots.length === 0) found.push('dossier: screenshots/ holds no image (the first by name is the cover)');
  if (shots.length > maxShots) found.push(`dossier cap: screenshots/ has ${fmt(shots.length)} files (max ${fmt(maxShots)}): ${shots.join(', ')}`);
  const png = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  for (const name of shots) found.push(...checkScreenshotFile(shotsDir, name, maxShotBytes, png));
  return found;
}

/** One screenshot file against its name, size and magic-bytes rules. */
function checkScreenshotFile(shotsDir: string, name: string, maxShotBytes: number, png: Buffer): string[] {
  const found: string[] = [];
  const path = join(shotsDir, name);
  if (!/^[A-Za-z0-9_][A-Za-z0-9._-]{0,127}$/.test(name)) {
    found.push(`dossier: screenshots/${name}: a name is letters, digits and . _ -, 1 to 128 characters, not starting with . or -`);
  }
  const size = lstatSync(path).size;
  if (size > maxShotBytes) {
    found.push(`dossier cap: screenshots/${name} is ${fmt(size)} bytes (max ${fmt(maxShotBytes)})`);
  }
  const head = Buffer.alloc(8);
  const fd = openSync(path, 'r');
  try {
    readSync(fd, head, 0, 8, 0);
  } finally {
    closeSync(fd);
  }
  if (!head.equals(png) && !(head[0] === 0xff && head[1] === 0xd8 && head[2] === 0xff)) {
    found.push(`dossier: screenshots/${name} is neither a PNG nor a JPEG (screenshots/ holds only the images: keep a file such as shots.json beside it)`);
  }
  return found;
}

handIn();
