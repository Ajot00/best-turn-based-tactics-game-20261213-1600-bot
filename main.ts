// SWARMWARD ships as static game files plus screenshots.
// This entrypoint stages both folders and emits the scoring dossier.
import * as fs from 'node:fs';
import * as path from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

const moduleDir = fileURLToPath(new URL('.', import.meta.url));
const sourceRoot = process.env.MAKEFUN_INPUT_DIR || moduleDir;
const targetRoot = process.env.MAKEFUN_OUTPUT_DIR || '/output';

function stageFolder(name: string): void {
  const from = path.join(sourceRoot, name);
  const to = path.join(targetRoot, name);
  fs.mkdirSync(to, { recursive: true });
  if (fs.existsSync(from)) fs.cpSync(from, to, { recursive: true });
}

fs.mkdirSync(targetRoot, { recursive: true });
stageFolder('game');
stageFolder('screenshots');

const dossier = buildDossier(targetRoot, {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
});
fs.writeFileSync(path.join(targetRoot, 'dossier.json'), dossier);
console.log('SWARMWARD ready:', path.join(targetRoot, 'dossier.json'));
