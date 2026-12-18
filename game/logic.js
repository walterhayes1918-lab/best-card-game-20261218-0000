// BURN OR BANK — pure game logic. No DOM, no network. Runs in the browser
// (window.BurnBank) and in Node (module.exports) for tools/verify + ablation.
(function (root) {
  'use strict';

  var SUITS = ['spades', 'hearts', 'diamonds', 'clubs'];
  var SUIT_GLYPH = { spades: '♠', hearts: '♥', diamonds: '♦', clubs: '♣' };
  var RANK_LABEL = { 11: 'J', 12: 'Q', 13: 'K', 14: 'A' };

  // 20 special cards: kind -> copies, base value, art, rules text.
  var SPECIALS = {
    mirror: { copies: 4, value: 0, art: 'special-mirror.jpg', name: 'Mirror', text: 'Copies the intent card value and suit when banked.' },
    double: { copies: 4, value: 8, art: 'special-fire.jpg', name: 'Twin Ember', text: 'Banked score is doubled.' },
    steal:  { copies: 3, value: 7, art: 'special-moon.jpg', name: 'Moon Thief', text: 'Intent drops by 4 this turn when banked.' },
    heal:   { copies: 3, value: 6, art: 'special-moon.jpg', name: 'Moon Tea', text: 'Heal 4 life when banked.' },
    anchor: { copies: 3, value: 10, art: 'special-anchor.jpg', name: 'Iron Anchor', text: 'Never loses life for banking below intent.' },
    ember:  { copies: 3, value: 5, art: 'special-fire.jpg', name: 'Free Ember', text: 'Burning this card costs no life.' }
  };

  // 8 river keepers. target = score to earn against this keeper.
  var KEEPERS = [
    { name: 'Old Fen, the Ferryman', short: 'Old Fen', target: 45, intentMin: 5, intentMax: 9,
      rule: 'calm', ruleText: 'Calm water — your first burn each round costs no life.',
      threat: 'The river is patient. Are you?' },
    { name: 'Bram the Gator Hunter', short: 'Bram', target: 60, intentMin: 6, intentMax: 10,
      rule: 'samesuit', ruleText: 'Same suit below intent: double life loss.',
      threat: 'Match my suit and miss, and it bites twice.' },
    { name: 'Silas, Lighthouse Watch', short: 'Silas', target: 80, intentMin: 7, intentMax: 11,
      rule: 'cap3', ruleText: 'Burns cost no life, but multiplier caps at ×3.',
      threat: 'My lamp caps your fire at three.' },
    { name: 'Vex the Fox Gambler', short: 'Vex', target: 105, intentMin: 8, intentMax: 12,
      rule: 'foxbonus', ruleText: 'Suit match bonus is doubled against Vex.',
      threat: 'Match my suit, darling. I dare you.' },
    { name: 'Mei-Lin of the Teahouse', short: 'Mei-Lin', target: 135, intentMin: 9, intentMax: 13,
      rule: 'teahearts', ruleText: 'Banking a heart heals 1 life.',
      threat: 'Tea first. Then we gamble.' },
    { name: 'Captain Rook, Wrecked', short: 'Capt. Rook', target: 170, intentMin: 9, intentMax: 14,
      rule: 'surge', ruleText: 'Every 3rd turn his intent surges +3.',
      threat: 'The tide turns every third hand.' },
    { name: 'Mother Reed, Witch-Doctor', short: 'Mother Reed', target: 210, intentMin: 10, intentMax: 14,
      rule: 'bigburn', ruleText: 'Burns cost 3 life but raise multiplier by 2.',
      threat: 'Feed the reeds. They feed you back.' },
    { name: 'Gorr, Giant of the Bridge', short: 'Gorr', target: 260, intentMin: 11, intentMax: 14,
      rule: 'giant', ruleText: 'Intent never below 11. Suit match heals 2.',
      threat: 'None cross my bridge cheaply.' }
  ];

  // 12 relics, all wired into the rules below.
  var RELICS = [
    { id: 'lantern', name: 'Brass Lantern', text: 'Burns cost 1 less life (min 0).' },
    { id: 'ledger', name: 'Thick Ledger', text: 'Suit-match bonus +1 multiplier step.' },
    { id: 'thermos', name: 'Tea Thermos', text: 'Heal 3 life at each keeper.' },
    { id: 'purse', name: 'Coin Purse', text: '+15 score at each keeper.' },
    { id: 'ironanchor', name: 'Iron Anchor Charm', text: 'Below-intent life loss is halved.' },
    { id: 'glove', name: 'Fox Glove', text: 'Hand size +1 (6 cards).' },
    { id: 'shard', name: 'Mirror Shard', text: 'Mirror cards bank at intent +4.' },
    { id: 'pouch', name: 'Ember Pouch', text: 'Multiplier cap +1.' },
    { id: 'map', name: 'River Map', text: 'Every intent is 1 lower.' },
    { id: 'coin', name: 'Lucky Coin', text: 'First below-intent bank each round costs no life.' },
    { id: 'twinflame', name: 'Twin Flame', text: 'Every 3rd burn is free.' },
    { id: 'pockets', name: 'Deep Pockets', text: 'Draw an extra card after burning.' }
  ];

  var DIFFICULTIES = {
    calm: { life: 40, targetScale: 0.85, label: 'Calm Crossing' },
    normal: { life: 34, targetScale: 1.0, label: 'River Run' },
    ruthless: { life: 28, targetScale: 1.15, label: 'Flood Season' }
  };

  function mulberry32(seed) {
    var a = seed >>> 0;
    return function () {
      a |= 0; a = (a + 0x6D2B79F5) | 0;
      var t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function buildDeck() {
    var deck = [], id = 0, s, v, kind, i;
    for (s = 0; s < SUITS.length; s++) {
      for (v = 2; v <= 14; v++) {
        deck.push({ id: id++, kind: 'suit', suit: SUITS[s], value: v,
          label: (RANK_LABEL[v] || String(v)) + SUIT_GLYPH[SUITS[s]] });
      }
    }
    for (kind in SPECIALS) {
      for (i = 0; i < SPECIALS[kind].copies; i++) {
        deck.push({ id: id++, kind: kind, suit: null, value: SPECIALS[kind].value,
          label: SPECIALS[kind].name });
      }
    }
    return deck; // 52 + 20 = 72 unique cards
  }

  function shuffle(deck, rng) {
    for (var i = deck.length - 1; i > 0; i--) {
      var j = Math.floor(rng() * (i + 1));
      var t = deck[i]; deck[i] = deck[j]; deck[j] = t;
    }
    return deck;
  }

  function createGame(seed, difficulty, opts) {
    opts = opts || {};
    var diff = DIFFICULTIES[difficulty] || DIFFICULTIES.normal;
    var rng = mulberry32(seed);
    var g = {
      seed: seed, difficulty: difficulty || 'normal', rng: rng,
      noBurn: !!opts.noBurn, // ablation switch: burn gives no multiplier
      deck: shuffle(buildDeck(), rng), hand: [], discard: [], burned: [],
      keeperIndex: 0, roundScore: 0, totalScore: 0, life: diff.life,
      maxLife: diff.life, mult: 1, turn: 0, roundTurn: 0,
      intent: null, relics: [], phase: 'play', // play | draft | won | lost
      draftOptions: [], stats: { banked: 0, burns: 0, bestMult: 1, suitMatches: 0, keepersBeaten: 0 },
      log: [], burnsThisRound: 0, luckyUsed: false, targetScale: diff.targetScale
    };
    drawTo(g, handSize(g));
    rollIntent(g);
    return g;
  }

  function has(g, relicId) { return g.relics.indexOf(relicId) >= 0; }
  function handSize(g) { return has(g, 'glove') ? 6 : 5; }
  function keeper(g) { return KEEPERS[g.keeperIndex]; }
  function target(g) { return Math.round(keeper(g).target * g.targetScale); }
  function multCap(g) {
    var cap = 5 + (has(g, 'pouch') ? 1 : 0);
    if (keeper(g).rule === 'cap3') cap = Math.min(cap, 3);
    return cap;
  }

  function drawTo(g, n) {
    while (g.hand.length < n && g.deck.length > 0) g.hand.push(g.deck.pop());
  }

  function rollIntent(g) {
    var k = keeper(g);
    var v = k.intentMin + Math.floor(g.rng() * (k.intentMax - k.intentMin + 1));
    if (k.rule === 'surge' && g.roundTurn > 0 && (g.roundTurn + 1) % 3 === 0) v += 3;
    if (has(g, 'map')) v -= 1;
    if (k.rule === 'giant') v = Math.max(11, v);
    v = Math.max(2, Math.min(16, v));
    var suit = SUITS[Math.floor(g.rng() * 4)];
    g.intent = { value: v, suit: suit,
      label: (RANK_LABEL[v] || String(v)) + SUIT_GLYPH[suit] };
    return g.intent;
  }

  // Effective banking value/suit of a card against the current intent.
  function effective(g, card) {
    if (card.kind === 'mirror') {
      return { value: g.intent.value + (has(g, 'shard') ? 4 : 0), suit: g.intent.suit };
    }
    return { value: card.value, suit: card.suit };
  }

  function bankPreview(g, card) {
    var eff = effective(g, card);
    var intentValue = g.intent.value - (card.kind === 'steal' ? 4 : 0);
    intentValue = Math.max(2, intentValue);
    var suitMatch = eff.suit !== null && eff.suit === g.intent.suit;
    var bonusSteps = 0;
    if (suitMatch) {
      bonusSteps = 1 + (has(g, 'ledger') ? 1 : 0);
      if (keeper(g).rule === 'foxbonus') bonusSteps *= 2;
    }
    var score = 0, lifeLoss = 0;
    if (eff.value >= intentValue) {
      score = eff.value * (g.mult + bonusSteps);
      if (card.kind === 'double') score *= 2;
    } else {
      lifeLoss = intentValue - eff.value;
      if (keeper(g).rule === 'samesuit' && suitMatch) lifeLoss *= 2;
      if (has(g, 'ironanchor')) lifeLoss = Math.ceil(lifeLoss / 2);
      if (card.kind === 'anchor') lifeLoss = 0;
      if (has(g, 'coin') && !g.luckyUsed) lifeLoss = 0;
    }
    var heal = 0;
    if (card.kind === 'heal') heal += 4;
    if (keeper(g).rule === 'teahearts' && eff.suit === 'hearts') heal += 1;
    if (keeper(g).rule === 'giant' && suitMatch) heal += 2;
    return { score: score, lifeLoss: lifeLoss, heal: heal, suitMatch: suitMatch,
      effValue: eff.value, intentValue: intentValue };
  }

  function burnPreview(g, card) {
    var k = keeper(g);
    var cost = 2;
    if (k.rule === 'cap3') cost = 0;
    if (k.rule === 'calm' && g.burnsThisRound === 0) cost = 0;
    if (k.rule === 'bigburn') cost = 3;
    if (card && card.kind === 'ember') cost = 0;
    if (has(g, 'lantern')) cost = Math.max(0, cost - 1);
    if (has(g, 'twinflame') && (g.stats.burns + 1) % 3 === 0) cost = 0;
    var gain = g.noBurn ? 0 : (k.rule === 'bigburn' ? 2 : 1);
    var nextMult = Math.min(multCap(g), g.mult + gain);
    return { lifeCost: cost, nextMult: nextMult, gain: nextMult - g.mult };
  }

  function endCheck(g) {
    if (g.life <= 0) { g.phase = 'lost'; g.loseReason = 'Your lantern went out — life reached 0.'; return; }
    if (g.roundScore >= target(g)) {
      g.stats.keepersBeaten = g.keeperIndex + 1;
      if (g.keeperIndex >= KEEPERS.length - 1) { g.phase = 'won'; return; }
      g.phase = 'draft';
      g.draftOptions = rollDraft(g);
      return;
    }
    if (g.hand.length === 0 && g.deck.length === 0) {
      g.phase = 'lost'; g.loseReason = 'The 72-card deck ran dry before the target.';
    }
  }

  function rollDraft(g) {
    var pool = RELICS.filter(function (r) { return !has(g, r.id); });
    var options = [];
    while (options.length < 2 && pool.length > 0) {
      var i = Math.floor(g.rng() * pool.length);
      options.push({ type: 'relic', relic: pool.splice(i, 1)[0] });
    }
    // Third option: a trio of fresh cards shuffled into the deck.
    var trio = [];
    for (var t = 0; t < 3; t++) {
      var suit = SUITS[Math.floor(g.rng() * 4)];
      var value = 9 + Math.floor(g.rng() * 6); // 9..14
      trio.push({ id: 1000 + g.keeperIndex * 10 + t, kind: 'suit', suit: suit, value: value,
        label: (RANK_LABEL[value] || String(value)) + SUIT_GLYPH[suit] });
    }
    options.push({ type: 'cards', cards: trio });
    return options;
  }

  function afterAction(g) {
    g.turn++; g.roundTurn++;
    drawTo(g, handSize(g));
    endCheck(g);
    if (g.phase === 'play') rollIntent(g);
  }

  function bank(g, handIndex) {
    if (g.phase !== 'play') return null;
    var card = g.hand.splice(handIndex, 1)[0];
    if (!card) return null;
    var p = bankPreview(g, card);
    if (p.lifeLoss === 0 && has(g, 'coin') && effective(g, card).value < p.intentValue) g.luckyUsed = true;
    g.roundScore += p.score; g.totalScore += p.score;
    g.life = Math.min(g.maxLife + 10, g.life - p.lifeLoss + p.heal);
    if (p.suitMatch) g.stats.suitMatches++;
    g.stats.banked++;
    g.discard.push(card);
    var ev = { type: 'bank', card: card, score: p.score, lifeLoss: p.lifeLoss, heal: p.heal, suitMatch: p.suitMatch };
    g.log.push(ev);
    afterAction(g);
    return ev;
  }

  function burn(g, handIndex) {
    if (g.phase !== 'play') return null;
    var card = g.hand.splice(handIndex, 1)[0];
    if (!card) return null;
    var p = burnPreview(g, card);
    g.life -= p.lifeCost;
    g.mult = p.nextMult;
    g.stats.bestMult = Math.max(g.stats.bestMult, g.mult);
    g.stats.burns++; g.burnsThisRound++;
    g.burned.push(card);
    if (has(g, 'pockets') && g.deck.length > 0) g.hand.push(g.deck.pop());
    var ev = { type: 'burn', card: card, lifeCost: p.lifeCost, mult: g.mult };
    g.log.push(ev);
    afterAction(g);
    return ev;
  }

  function chooseDraft(g, optionIndex) {
    if (g.phase !== 'draft') return null;
    var opt = g.draftOptions[optionIndex];
    if (!opt) return null;
    if (opt.type === 'relic') g.relics.push(opt.relic.id);
    else { for (var i = 0; i < opt.cards.length; i++) g.deck.push(opt.cards[i]); shuffle(g.deck, g.rng); }
    g.keeperIndex++;
    g.life = Math.min(g.maxLife + 10, g.life + 5); // crossing heal
    g.roundScore = 0; g.roundTurn = 0; g.burnsThisRound = 0; g.luckyUsed = false;
    g.mult = 1;
    if (has(g, 'thermos')) g.life = Math.min(g.maxLife + 10, g.life + 3);
    if (has(g, 'purse')) { g.roundScore += 15; g.totalScore += 15; }
    g.phase = 'play';
    drawTo(g, handSize(g));
    rollIntent(g);
    return opt;
  }

  // Greedy policy used by autotest + ablation: burn cheap cards to raise the
  // multiplier while life is healthy, bank strong cards into the multiplier.
  function greedyAction(g) {
    var bestBank = -1, bestScore = -1, lowIdx = -1, lowVal = 99, i, p;
    for (i = 0; i < g.hand.length; i++) {
      p = bankPreview(g, g.hand[i]);
      var val = p.score - p.lifeLoss * 6;
      if (val > bestScore) { bestScore = val; bestBank = i; }
      var ev = effective(g, g.hand[i]).value;
      if (ev < lowVal) { lowVal = ev; lowIdx = i; }
    }
    var cap = multCap(g);
    var wantBurn = !g.noBurn && g.mult < cap && lowVal <= 6 && g.life > 9 &&
      (g.mult < 3 || bestScore < 40);
    if (wantBurn) return { type: 'burn', index: lowIdx };
    return { type: 'bank', index: bestBank };
  }

  function autoPlay(seed, difficulty, opts) {
    var g = createGame(seed, difficulty, opts);
    var guard = 0;
    while ((g.phase === 'play' || g.phase === 'draft') && guard++ < 600) {
      if (g.phase === 'draft') { chooseDraft(g, 0); continue; }
      var a = greedyAction(g);
      if (a.type === 'burn') burn(g, a.index); else bank(g, a.index);
    }
    return g;
  }

  var api = {
    SUITS: SUITS, SUIT_GLYPH: SUIT_GLYPH, RANK_LABEL: RANK_LABEL,
    SPECIALS: SPECIALS, KEEPERS: KEEPERS, RELICS: RELICS, DIFFICULTIES: DIFFICULTIES,
    buildDeck: buildDeck, createGame: createGame, bank: bank, burn: burn,
    chooseDraft: chooseDraft, bankPreview: bankPreview, burnPreview: burnPreview,
    effective: effective, keeper: keeper, target: target, multCap: multCap,
    handSize: handSize, greedyAction: greedyAction, autoPlay: autoPlay, has: has
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  root.BurnBank = api;
})(typeof window !== 'undefined' ? window : globalThis);
