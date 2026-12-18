// BURN OR BANK — build entry for the make.fun bounty run.
// Stages the offline browser game plus its screenshots into the output
// directory the runner hands us, then writes the dossier the scorer
// recomputes from those exact bytes. Node standard library only.
import { cpSync, existsSync, mkdirSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

const repoRoot = dirname(fileURLToPath(import.meta.url));
// Local runs without the runner fall back to ./output so a developer can
// inspect exactly what would be handed in.
const outDir = process.env.MAKEFUN_OUTPUT_DIR || join(repoRoot, 'output');

// The output folder itself may be a mount point, so empty its contents
// rather than removing the folder.
mkdirSync(outDir, { recursive: true });
for (const entry of readdirSync(outDir)) {
  rmSync(join(outDir, entry), { recursive: true, force: true });
}

for (const part of ['game', 'screenshots']) {
  const from = join(repoRoot, part);
  if (!existsSync(from)) throw new Error(`missing ${part}/ next to main.ts`);
  cpSync(from, join(outDir, part), { recursive: true });
}

const dossier = buildDossier(outDir, {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
});
writeFileSync(join(outDir, 'dossier.json'), dossier);
console.log(`staged game/ + screenshots/ into ${outDir} and wrote dossier.json (${dossier.length} bytes)`);
