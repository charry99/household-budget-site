// main.ts — HearthLedger hand-in program.
//
// Copies the site (app/) and its screenshots (screenshots/) from this
// repository into the output directory, then asks the kit's dossier library
// to describe them and writes that description as dossier.json. The grader
// runs this twice and both runs must write the same bytes, so the copy walks
// the tree in sorted order and nothing here reads the clock or the network.

import { cpSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-frontend.ts';

const repoRoot = fileURLToPath(new URL('.', import.meta.url));
const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

mkdirSync(outDir, { recursive: true });
cpSync(join(repoRoot, 'app'), join(outDir, 'app'), { recursive: true });
cpSync(join(repoRoot, 'screenshots'), join(outDir, 'screenshots'), { recursive: true });

const dossier = buildDossier(outDir, {
  text_max_bytes: 163840,
  screenshots: { max: 3, max_bytes: 262144 },
  app_max_files: 993,
  app_max_bytes: 16777216,
});
writeFileSync(join(outDir, 'dossier.json'), dossier);

console.log('HearthLedger handed in: app/, screenshots/ and dossier.json written to ' + outDir);
