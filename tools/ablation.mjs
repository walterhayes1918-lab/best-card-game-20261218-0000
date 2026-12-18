// Ablation: remove the deciding rule (burning raises the multiplier) and
// replay the same 300 seeds with the same greedy policy. If BURN is real,
// outcomes must collapse. Run: node tools/ablation.mjs
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const L = require('../game/logic.js');

function batch(opts) {
  let wins = 0, score = 0, keepers = 0, burns = 0;
  for (let s = 1; s <= 300; s++) {
    const g = L.autoPlay(s, 'normal', opts);
    if (g.phase === 'won') wins++;
    score += g.totalScore; keepers += g.stats.keepersBeaten; burns += g.stats.burns;
  }
  return { wins, avgScore: Math.round(score / 300), avgKeepers: +(keepers / 300).toFixed(2), avgBurns: +(burns / 300).toFixed(1) };
}

const withBurn = batch({});
const withoutBurn = batch({ noBurn: true });
console.log('WITH burn-multiplier rule   :', JSON.stringify(withBurn));
console.log('WITHOUT (ablated, same seeds):', JSON.stringify(withoutBurn));
const separated = withBurn.wins > withoutBurn.wins + 30 && withBurn.avgScore > withoutBurn.avgScore * 2;
console.log(separated ? 'ABLATION SEPARATION PASS' : 'ABLATION FAIL — rule is decoration');
process.exit(separated ? 0 : 1);
