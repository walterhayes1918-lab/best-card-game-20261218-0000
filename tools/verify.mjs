// Headless rule verification for BURN OR BANK. Run: node tools/verify.mjs
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const L = require('../game/logic.js');

let failures = 0;
function check(name, cond, detail) {
  console.log((cond ? 'PASS' : 'FAIL') + ' ' + name + (detail ? ' — ' + detail : ''));
  if (!cond) failures++;
}

// Content scale is real.
const deck = L.buildDeck();
check('deck is 72 unique cards', deck.length === 72 && new Set(deck.map(c => c.id)).size === 72, deck.length + ' cards');
check('52 suit + 20 special', deck.filter(c => c.kind === 'suit').length === 52 &&
  deck.filter(c => c.kind !== 'suit').length === 20);
check('8 keepers with distinct rules', L.KEEPERS.length === 8 &&
  new Set(L.KEEPERS.map(k => k.rule)).size === 8);
check('12 relics', L.RELICS.length === 12);
check('targets rise 45 to 260', L.KEEPERS[0].target === 45 && L.KEEPERS[7].target === 260);

// Core choice math.
const g = L.createGame(42, 'normal');
g.intent = { value: 9, suit: 'spades', label: '9♠' };
g.mult = 3;
const jackHearts = { id: 1, kind: 'suit', suit: 'hearts', value: 11, label: 'J♥' };
check('bank J♥ vs 9♠ at ×3 scores 33', L.bankPreview(g, jackHearts).score === 33);
const kingSpades = { id: 2, kind: 'suit', suit: 'spades', value: 13, label: 'K♠' };
check('suit match adds a bonus step (13×4=52)', L.bankPreview(g, kingSpades).score === 52);
const fourClubs = { id: 3, kind: 'suit', suit: 'clubs', value: 4, label: '4♣' };
check('below intent loses the gap (5 life)', L.bankPreview(g, fourClubs).lifeLoss === 5);
g.keeperIndex = 3; // Vex: standard burn pricing (keeper 1 makes the first burn free)
const bp = L.burnPreview(g, fourClubs);
check('burn raises ×3 to ×4 for 2 life', bp.nextMult === 4 && bp.lifeCost === 2);

// Specials really fire.
g.keeperIndex = 0; // back to standard suit bonus for the mirror check
const mirror = { id: 4, kind: 'mirror', suit: null, value: 0, label: 'Mirror' };
check('mirror copies intent value+suit (9×4=36)', L.bankPreview(g, mirror).score === 36);
const anchor = { id: 5, kind: 'anchor', suit: null, value: 10, label: 'Iron Anchor' };
g.intent = { value: 14, suit: 'spades', label: 'A♠' };
check('anchor never loses life below intent', L.bankPreview(g, anchor).lifeLoss === 0);
const ember = { id: 6, kind: 'ember', suit: null, value: 5, label: 'Free Ember' };
check('free ember burns for 0 life', L.burnPreview(g, ember).lifeCost === 0);

// Determinism + full-loop outcomes both ways.
const a = L.autoPlay(7, 'normal'), b = L.autoPlay(7, 'normal');
check('same seed, same run', a.totalScore === b.totalScore && a.phase === b.phase,
  'seed7 ' + a.phase + ' ' + a.totalScore);
let wins = 0, losses = 0;
for (let s = 1; s <= 300; s++) {
  const r = L.autoPlay(s, 'normal');
  if (r.phase === 'won') wins++; else if (r.phase === 'lost') losses++;
}
check('greedy policy wins sometimes, loses sometimes', wins > 20 && losses > 20,
  wins + ' wins / ' + losses + ' losses of 300');
check('every run terminates', wins + losses === 300);

console.log(failures ? failures + ' FAILURES' : 'ALL CHECKS PASS');
process.exit(failures ? 1 : 0);
