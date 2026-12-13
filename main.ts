// BELLWARD entry program. The game itself is static files under game/;
// this copies game/ and screenshots/ to the output directory and writes
// the dossier the scorer recomputes from them. Input/output locations
// honour the MAKEFUN_INPUT_DIR / MAKEFUN_OUTPUT_DIR stand-ins.
import { cpSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const input = process.env.MAKEFUN_INPUT_DIR ?? here;
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';
mkdirSync(out, { recursive: true });
cpSync(join(input, 'game'), join(out, 'game'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
if (existsSync(join(input, 'screenshots'))) {
  cpSync(join(input, 'screenshots'), join(out, 'screenshots'), { recursive: true });
}
writeFileSync(join(out, 'dossier.json'), buildDossier(out, {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
}));
console.log('BELLWARD dossier written to', join(out, 'dossier.json'));
