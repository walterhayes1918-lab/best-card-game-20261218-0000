// BURN OR BANK — presentation layer. Rules live in logic.js (window.BurnBank).
(function () {
  'use strict';
  var L = window.BurnBank;
  var params = new URLSearchParams(location.search);
  var seed = parseInt(params.get('seed') || '20261218', 10);
  var shot = params.get('shot');
  var $ = function (id) { return document.getElementById(id); };

  // Fit the 1280x720 stage into any window.
  function fit() {
    var s = Math.min(innerWidth / 1280, innerHeight / 720);
    $('stage').style.transform = 'translate(-50%,-50%) scale(' + s + ')';
  }
  addEventListener('resize', fit); fit();

  // ---- tiny WebAudio synth (no assets, starts on first gesture) ----
  var audio = null;
  function tone(freq, dur, type, gain, when) {
    if (!audio) return;
    var o = audio.createOscillator(), g = audio.createGain();
    o.type = type || 'sine'; o.frequency.value = freq;
    g.gain.setValueAtTime(gain || 0.12, audio.currentTime + (when || 0));
    g.gain.exponentialRampToValueAtTime(0.0001, audio.currentTime + (when || 0) + dur);
    o.connect(g); g.connect(audio.destination);
    o.start(audio.currentTime + (when || 0)); o.stop(audio.currentTime + (when || 0) + dur + 0.02);
  }
  function sfx(name) {
    if (shot) return;
    try {
      if (!audio) audio = new (window.AudioContext || window.webkitAudioContext)();
      if (audio.state === 'suspended') audio.resume();
    } catch (e) { return; }
    if (name === 'click') tone(660, 0.07, 'triangle', 0.06);
    if (name === 'bank') { tone(880, 0.12, 'triangle', 0.12); tone(1318, 0.16, 'triangle', 0.12, 0.07); tone(1760, 0.22, 'sine', 0.1, 0.14); }
    if (name === 'hurt') { tone(196, 0.25, 'sawtooth', 0.08); tone(147, 0.3, 'sawtooth', 0.07, 0.08); }
    if (name === 'win') [523, 659, 784, 1046].forEach(function (f, i) { tone(f, 0.35, 'triangle', 0.12, i * 0.13); });
    if (name === 'burn') {
      var len = audio.sampleRate * 0.55, buf = audio.createBuffer(1, len, audio.sampleRate);
      var d = buf.getChannelData(0);
      for (var i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
      var src = audio.createBufferSource(); src.buffer = buf;
      var f = audio.createBiquadFilter(); f.type = 'lowpass';
      f.frequency.setValueAtTime(3200, audio.currentTime);
      f.frequency.exponentialRampToValueAtTime(420, audio.currentTime + 0.55);
      var g = audio.createGain(); g.gain.value = 0.22;
      src.connect(f); f.connect(g); g.connect(audio.destination); src.start();
      tone(110, 0.5, 'sine', 0.1);
    }
  }

  var g = null, selected = 0, busy = false;
  var best = parseInt(localStorage.getItem('burn-or-bank-best') || '0', 10);

  function rankLabel(v) { return L.RANK_LABEL[v] || String(v); }
  function cardName(card) {
    if (card.kind === 'suit') return rankLabel(card.value) + L.SUIT_GLYPH[card.suit];
    return L.SPECIALS[card.kind].name;
  }
  function isRed(card) { return card.suit === 'hearts' || card.suit === 'diamonds'; }

  function startGame(difficulty) {
    g = L.createGame(seed, difficulty || 'normal');
    selected = bestBankIndex();
    $('title-screen').classList.remove('on');
    $('settle-screen').classList.remove('on');
    $('draft-screen').classList.remove('on');
    render();
  }

  function bestBankIndex() {
    var bi = 0, bv = -1e9;
    g.hand.forEach(function (c, i) {
      var p = L.bankPreview(g, c), v = p.score - p.lifeLoss * 6;
      if (v > bv) { bv = v; bi = i; }
    });
    return bi;
  }
  function burnCandidateIndex() {
    var bi = 0, bv = 99;
    g.hand.forEach(function (c, i) {
      var v = L.effective(g, c).value;
      if (v < bv) { bv = v; bi = i; }
    });
    return bi;
  }

  function toast(msg) {
    var t = $('toast'); t.textContent = msg; t.style.opacity = 1;
    clearTimeout(toast._h); if (!shot) toast._h = setTimeout(function () { t.style.opacity = 0; }, 1600);
  }
  function floater(text, x, y, color, size) {
    var el = document.createElement('div');
    el.className = 'floater'; el.textContent = text;
    el.style.left = x + 'px'; el.style.top = y + 'px';
    el.style.color = color; el.style.fontSize = (size || 30) + 'px';
    $('stage').appendChild(el);
    if (!shot) setTimeout(function () { el.remove(); }, 1550);
  }

  function render() {
    if (!g) return;
    var k = L.keeper(g), tgt = L.target(g);
    $('score').textContent = g.totalScore;
    $('target-line').textContent = 'Keeper ' + (g.keeperIndex + 1) + '/8 · ' + g.roundScore + ' / ' + tgt;
    $('target-bar').firstElementChild.style.width = Math.min(100, g.roundScore / tgt * 100) + '%';
    $('mult').textContent = '×' + g.mult;
    $('life').textContent = '♥ ' + Math.max(0, g.life);
    $('life-bar').firstElementChild.style.width = Math.max(0, Math.min(100, g.life / g.maxLife * 100)) + '%';
    $('deck-line').textContent = g.deck.length + ' / 72 cards';
    $('best-line').textContent = best > 0 ? 'BEST ' + best : '';
    var relicNames = g.relics.map(function (id) {
      return L.RELICS.filter(function (r) { return r.id === id; })[0].name;
    });
    $('relics').innerHTML = relicNames.length
      ? '<b>RELICS</b><br>' + relicNames.join('<br>') : '';

    // ladder
    var ladder = '';
    L.KEEPERS.forEach(function (kk, i) {
      var cls = i < g.keeperIndex ? 'done' : (i === g.keeperIndex ? 'now' : '');
      ladder += '<div class="rung ' + cls + '"><img src="assets/keeper' + (i + 1) + '.jpg" alt=""></div>';
    });
    ladder += '<div id="ladder-label">KEEPER ' + (g.keeperIndex + 1) + ' OF 8</div>';
    $('ladder').innerHTML = ladder;

    // keeper panel + opponent hand (face-down fan)
    $('keeper-img').src = 'assets/keeper' + (g.keeperIndex + 1) + '.jpg';
    $('keeper-name').textContent = k.name;
    $('keeper-rule').textContent = k.ruleText;
    $('keeper-threat').textContent = '“' + k.threat + '”';
    var opp = '';
    for (var i = 0; i < 5; i++) {
      var d = i - 2, ad = Math.abs(d);
      opp += '<div class="opp-card" style="z-index:' + (i + 1) +
        ';transform:rotate(' + d * 11 + 'deg) translateY(' + ad * 7 + 'px) rotateY(' + d * -7 +
        'deg) scale(' + (1 - ad * 0.045).toFixed(3) + ');filter:brightness(' +
        (1.04 - ad * 0.1).toFixed(2) + ') saturate(' + (1 - ad * 0.06).toFixed(2) + ')"></div>';
    }
    $('opp-hand').innerHTML = opp;

    // intent
    var intentRed = g.intent.suit === 'hearts' || g.intent.suit === 'diamonds';
    $('intent-card').style.color = intentRed ? '#AF3029' : '#100F0F';
    $('intent-card').innerHTML = '<div class="v">' + rankLabel(g.intent.value) + '</div><div class="s">' + L.SUIT_GLYPH[g.intent.suit] + '</div>';
    $('intent-will').textContent = k.short.toUpperCase() + ' WILL TAKE';
    $('intent-take').textContent = g.intent.label + ' OR BETTER';
    $('intent-sub').textContent = 'Bank ' + g.intent.label + '+ to score · match ' + L.SUIT_GLYPH[g.intent.suit] +
      ' for a bonus step · fall short and lose the gap in life';

    renderHand();
    renderChoices();
  }

  function renderHand() {
    var handEl = $('hand');
    var bankIdx = bestBankIndex(), burnIdx = burnCandidateIndex();
    var bp = L.bankPreview(g, g.hand[bankIdx]);
    var up = L.burnPreview(g, g.hand[burnIdx]);
    var n = g.hand.length, html = '';
    g.hand.forEach(function (card, i) {
      var rot = (i - (n - 1) / 2) * 4.5;
      var lift = Math.abs(i - (n - 1) / 2) * 7;
      var tag = '';
      if (i === bankIdx && bp.score > 0) tag = '<div class="tag bank-tag">BANK +' + bp.score + '</div>';
      else if (i === burnIdx && i !== bankIdx) tag = '<div class="tag burn-tag">BURN → ×' + up.nextMult + ' · −' + up.lifeCost + '♥</div>';
      var cls = 'card' + (i === selected ? ' selected' : '');
      var style = 'transform:rotate(' + rot + 'deg) translateY(' + lift + 'px) rotateX(7deg);z-index:' +
        (i + 1 + (tag ? 6 : 0));
      if (card.kind === 'suit') {
        var glyph = L.SUIT_GLYPH[card.suit];
        html += '<div class="' + cls + (isRed(card) ? ' red' : '') + '" data-i="' + i + '" style="' + style + '">' + tag +
          '<div class="corner"><div class="v">' + rankLabel(card.value) + '</div><div class="s">' + glyph + '</div></div>' +
          '<div class="pip">' + glyph + '</div>' +
          '<div class="corner br"><div class="v">' + rankLabel(card.value) + '</div><div class="s">' + glyph + '</div></div></div>';
      } else {
        var sp = L.SPECIALS[card.kind];
        var valText = card.kind === 'mirror' ? 'copies intent' : 'value ' + card.value;
        html += '<div class="' + cls + ' special" data-i="' + i + '" style="' + style + '">' + tag +
          '<img src="assets/' + sp.art + '" alt="">' +
          '<div class="sp-name">' + sp.name + '</div><div class="sp-val">' + valText + '</div></div>';
      }
    });
    handEl.innerHTML = html;
    Array.prototype.forEach.call(handEl.children, function (el) {
      el.addEventListener('click', function () {
        if (busy) return;
        selected = parseInt(el.getAttribute('data-i'), 10);
        sfx('click'); renderHand(); renderChoices();
      });
      el.addEventListener('dblclick', function () { doBank(); });
    });
  }

  function renderChoices() {
    var card = g.hand[selected];
    if (!card) return;
    var bp = L.bankPreview(g, card), up = L.burnPreview(g, card);
    $('bank-detail').innerHTML = bp.score > 0
      ? 'Bank <b>' + cardName(card) + '</b> → <b>+' + bp.score + ' pts</b>' +
        (bp.suitMatch ? ' (suit match bonus!)' : '') + (bp.heal ? ' · +' + bp.heal + '♥' : '')
      : 'Bank <b>' + cardName(card) + '</b> → below ' + g.intent.label + ': <b>−' + bp.lifeLoss + '♥</b>, no points';
    $('burn-detail').innerHTML = 'Burn <b>' + cardName(card) + '</b> forever → multiplier <b>×' + g.mult +
      ' → ×' + up.nextMult + '</b> · <b>−' + up.lifeCost + '♥</b> · deck −1 card';
    $('selected-line').textContent = 'Selected: ' + cardName(card) +
      (card.kind !== 'suit' ? ' — ' + L.SPECIALS[card.kind].text : '') +
      '   ·   keys 1–' + g.hand.length + ' pick · B bank · F burn';
    $('btn-burn').disabled = up.gain === 0 && g.mult >= L.multCap(g);
  }

  function afterMove(ev) {
    if (g.phase === 'draft') { showDraft(); return; }
    if (g.phase === 'won' || g.phase === 'lost') { showSettle(); return; }
    selected = Math.min(bestBankIndex(), g.hand.length - 1);
    render();
  }

  function doBank() {
    if (busy || !g || g.phase !== 'play') return;
    busy = true;
    var ev = L.bank(g, selected);
    if (ev.score > 0) { sfx('bank'); floater('+' + ev.score, 520, 330, '#A9BC5F', 44); }
    if (ev.lifeLoss > 0) { sfx('hurt'); floater('−' + ev.lifeLoss + '♥', 540, 330, '#D14D41', 40); }
    if (ev.heal > 0) floater('+' + ev.heal + '♥', 620, 300, '#3AA99F', 30);
    toast(ev.score > 0
      ? 'Banked ' + cardName(ev.card) + ' for +' + ev.score + (ev.suitMatch ? ' — suit match!' : '')
      : cardName(ev.card) + ' fell short: −' + ev.lifeLoss + '♥');
    setTimeout(function () { busy = false; afterMove(ev); }, shot ? 0 : 420);
    render();
  }

  function showBurnFx(card, lifeCost, mult) {
    var fx = $('burn-fx');
    var bc = $('burn-card');
    var face;
    if (card.kind === 'suit') {
      bc.style.color = isRed(card) ? '#AF3029' : '#100F0F';
      face = '<div class="corner"><div class="v">' + rankLabel(card.value) + '</div><div class="s">' +
        L.SUIT_GLYPH[card.suit] + '</div></div><div class="pip">' + L.SUIT_GLYPH[card.suit] + '</div>';
    } else {
      bc.style.color = '#100F0F';
      face = '<img src="assets/' + L.SPECIALS[card.kind].art + '" alt="">';
    }
    // Physical burn: surviving paper torn along an irregular char line, carbonised
    // lower half, curled top flap. No glow rectangle, no flame overlay.
    bc.innerHTML = '<div class="burn-face">' + face + '</div>' +
      '<div class="burn-char"></div><div class="curl-flap"></div><div class="curl-shade"></div>';
    // Cost/gain rise beside the card as wood-and-brass plaques (same material as
    // the BANK/BURN boards), clear of the selected-card hint line above.
    $('plaque-mult').textContent = '×' + mult;
    var lifePlaque = $('plaque-life');
    lifePlaque.textContent = '−' + lifeCost + '♥';
    lifePlaque.style.display = lifeCost > 0 ? 'block' : 'none';
    fx.querySelectorAll('.spark,.ash-bit').forEach(function (e) { e.remove(); });
    // Deterministic scatter so staged screenshots are reproducible.
    var s = 20261218;
    function rnd() { s = (s * 1103515245 + 12345) % 2147483648; return s / 2147483648; }
    // Sparks lift off the jagged char edge (card spans x 545-663, edge y ~478-512).
    for (var i = 0; i < 34; i++) {
      var sp = document.createElement('div');
      sp.className = 'spark';
      var sz = 2.4 + rnd() * 3.8;
      sp.style.width = sz + 'px'; sp.style.height = sz + 'px';
      sp.style.left = (532 + rnd() * 146) + 'px';
      sp.style.top = (386 + rnd() * 104) + 'px';
      sp.style.animationDelay = (rnd() * 0.8) + 's';
      if (rnd() > 0.6) sp.style.background = '#FF9A3C';
      fx.appendChild(sp);
    }
    // Ash fragments shed onto the table around the card's base.
    for (var j = 0; j < 12; j++) {
      var ash = document.createElement('div');
      ash.className = 'ash-bit';
      var aw = 6 + rnd() * 10;
      ash.style.width = aw + 'px'; ash.style.height = (aw * 0.62) + 'px';
      ash.style.left = (552 + rnd() * 104) + 'px';
      ash.style.top = (486 + rnd() * 58) + 'px';
      ash.style.transform = 'rotate(' + Math.round(rnd() * 160 - 80) + 'deg)';
      fx.appendChild(ash);
    }
    fx.classList.add('on');
    $('mult').classList.remove('pulse'); void $('mult').offsetWidth; $('mult').classList.add('pulse');
  }
  function hideBurnFx() { $('burn-fx').classList.remove('on'); }

  function doBurn() {
    if (busy || !g || g.phase !== 'play') return;
    busy = true;
    var card = g.hand[selected];
    var ev = L.burn(g, selected);
    sfx('burn');
    showBurnFx(card, ev.lifeCost, ev.mult);
    toast('Burned ' + cardName(card) + ' forever — multiplier ×' + ev.mult);
    render();
    setTimeout(function () { hideBurnFx(); busy = false; afterMove(ev); }, shot ? 0 : 1150);
  }

  function showDraft() {
    render();
    var beaten = L.KEEPERS[g.keeperIndex], next = L.KEEPERS[g.keeperIndex + 1];
    $('draft-line').innerHTML = 'You beat <b>' + beaten.name + '</b> (' + g.roundScore + ' pts). ' +
      'Next: <b>' + next.name + '</b> — target ' + Math.round(next.target * g.targetScale) + '. ' +
      next.ruleText + ' Choose one reward:';
    var ladder = '';
    L.KEEPERS.forEach(function (kk, i) {
      var cls = i <= g.keeperIndex ? 'done' : (i === g.keeperIndex + 1 ? 'next' : '');
      ladder += '<div class="draft-rung ' + cls + '"><img src="assets/keeper' + (i + 1) + '.jpg" alt="">' +
        '<div class="nm">' + kk.short + '</div><div class="tg">target ' + Math.round(kk.target * g.targetScale) + '</div></div>';
    });
    $('draft-ladder').innerHTML = ladder;
    var html = '';
    g.draftOptions.forEach(function (opt, i) {
      if (opt.type === 'relic') {
        html += '<button class="draft-opt" data-i="' + i + '"><div class="kind">RELIC ' + (i + 1) + ' OF 12</div>' +
          '<div class="name">' + opt.relic.name + '</div><div class="text">' + opt.relic.text + '</div></button>';
      } else {
        html += '<button class="draft-opt" data-i="' + i + '"><div class="kind">FRESH CARDS</div>' +
          '<div class="name">' + opt.cards.map(cardName).join(' · ') + '</div>' +
          '<div class="text">Shuffle these 3 strong cards into your deck. More fuel to burn, more to bank.</div></button>';
      }
    });
    $('draft-options').innerHTML = html;
    Array.prototype.forEach.call($('draft-options').children, function (el) {
      el.addEventListener('click', function () {
        sfx('bank');
        L.chooseDraft(g, parseInt(el.getAttribute('data-i'), 10));
        $('draft-screen').classList.remove('on');
        selected = bestBankIndex();
        toast('Now facing ' + L.keeper(g).name);
        render();
      });
    });
    $('draft-screen').classList.add('on');
  }

  function showSettle() {
    render();
    var won = g.phase === 'won';
    if (g.totalScore > best) { best = g.totalScore; localStorage.setItem('burn-or-bank-best', String(best)); }
    if (won) sfx('win'); else sfx('hurt');
    $('settle-title').innerHTML = won
      ? 'THE RIVER IS <span class="bank">YOURS</span>'
      : 'THE RIVER <span class="burn">TAKES YOU</span>';
    $('settle-line').textContent = won
      ? 'All 8 river keepers beaten. You burned ' + g.stats.burns + ' cards and still had a hand left to bank.'
      : (g.loseReason || 'The crossing ends here.') + ' You beat ' + g.stats.keepersBeaten + ' of 8 keepers.';
    var stats = [
      [g.totalScore, 'FINAL SCORE'],
      [g.stats.burns, 'CARDS BURNED'],
      ['×' + g.stats.bestMult, 'BEST MULTIPLIER'],
      [g.stats.keepersBeaten + ' / 8', 'KEEPERS BEATEN'],
      [g.stats.suitMatches, 'SUIT MATCHES']
    ];
    $('settle-stats').innerHTML = stats.map(function (s) {
      return '<div><div class="num">' + s[0] + '</div><div class="lab">' + s[1] + '</div></div>';
    }).join('');
    $('settle-screen').classList.add('on');
  }

  $('btn-bank').addEventListener('click', doBank);
  $('btn-burn').addEventListener('click', doBurn);
  $('btn-again').addEventListener('click', function () { seed = (seed * 1103515245 + 12345) % 2147483648; startGame(g.difficulty); });
  Array.prototype.forEach.call(document.querySelectorAll('.diff-btn'), function (b) {
    b.addEventListener('click', function () { sfx('click'); startGame(b.getAttribute('data-diff')); });
  });
  addEventListener('keydown', function (e) {
    if (!g) return;
    if (g.phase === 'draft' && ['1', '2', '3'].indexOf(e.key) >= 0) {
      var el = $('draft-options').children[parseInt(e.key, 10) - 1];
      if (el) el.click();
      return;
    }
    if (g.phase !== 'play' || busy) return;
    var n = parseInt(e.key, 10);
    if (n >= 1 && n <= g.hand.length) { selected = n - 1; renderHand(); renderChoices(); }
    else if (e.key === 'b' || e.key === 'B' || e.key === 'Enter') doBank();
    else if (e.key === 'f' || e.key === 'F' || e.key === 'x' || e.key === 'X') doBurn();
  });

  // ---- staged screenshot states (verification mode; same rules, fixed state) ----
  function suitCard(suit, value, id) {
    return { id: id, kind: 'suit', suit: suit, value: value, label: rankLabel(value) + L.SUIT_GLYPH[suit] };
  }
  function stageShot(name) {
    g = L.createGame(seed, 'normal');
    if (name === 'title') { $('title-screen').classList.add('on'); render(); return; }
    if (name === 'choice') {
      g.keeperIndex = 3; g.roundScore = 86; g.totalScore = 412; g.life = 24; g.mult = 3;
      g.stats = { banked: 14, burns: 6, bestMult: 3, suitMatches: 3, keepersBeaten: 3 };
      g.relics = ['ledger', 'map'];
      g.hand = [suitCard('hearts', 11, 901), suitCard('clubs', 4, 902), suitCard('diamonds', 7, 903),
        suitCard('clubs', 8, 904), suitCard('hearts', 5, 905)];
      g.deck = g.deck.slice(0, 41);
      g.intent = { value: 9, suit: 'spades', label: '9♠' };
      selected = 0; render(); return;
    }
    if (name === 'burn') {
      g.keeperIndex = 5; g.roundScore = 118; g.totalScore = 689; g.life = 18; g.mult = 4;
      g.stats = { banked: 21, burns: 9, bestMult: 4, suitMatches: 5, keepersBeaten: 5 };
      g.relics = ['ledger', 'map', 'glove'];
      g.hand = [suitCard('spades', 12, 911), suitCard('hearts', 10, 912), suitCard('clubs', 6, 913),
        { id: 914, kind: 'mirror', suit: null, value: 0, label: 'Mirror' }];
      g.deck = g.deck.slice(0, 33);
      g.intent = { value: 12, suit: 'diamonds', label: 'Q♦' };
      selected = 0; render();
      showBurnFx(suitCard('diamonds', 7, 915), 2, 4);
      toast('Burned 7♦ forever — multiplier ×4');
      return;
    }
    if (name === 'draft') {
      g.keeperIndex = 2; g.roundScore = 97; g.totalScore = 298; g.life = 26; g.mult = 2;
      g.stats = { banked: 12, burns: 5, bestMult: 4, suitMatches: 2, keepersBeaten: 3 };
      g.relics = ['map'];
      g.phase = 'draft';
      g.draftOptions = [
        { type: 'relic', relic: L.RELICS[0] },
        { type: 'relic', relic: L.RELICS[5] },
        { type: 'cards', cards: [suitCard('spades', 14, 921), suitCard('hearts', 12, 922), suitCard('diamonds', 11, 923)] }
      ];
      render(); showDraft(); return;
    }
    if (name === 'settle' || name === 'lose') {
      var won = name === 'settle';
      g.keeperIndex = won ? 7 : 5;
      g.roundScore = won ? 286 : 141; g.totalScore = won ? 1284 : 731;
      g.life = won ? 13 : 0; g.mult = 3;
      g.stats = { banked: won ? 34 : 24, burns: won ? 14 : 11, bestMult: 5, suitMatches: won ? 9 : 5, keepersBeaten: won ? 8 : 5 };
      g.relics = ['lantern', 'map', 'ledger', 'glove'];
      g.phase = won ? 'won' : 'lost';
      g.loseReason = 'Your lantern went out — life reached 0.';
      render(); showSettle(); return;
    }
    startGame('normal');
  }

  if (shot) {
    document.body.classList.add('shot');
    stageShot(shot);
  } else if (params.get('autotest')) {
    startGame(params.get('diff') || 'normal');
    var steps = 0;
    var timer = setInterval(function () {
      if (!g || g.phase === 'won' || g.phase === 'lost' || steps++ > 400) {
        clearInterval(timer);
        var msg = 'AUTOTEST ' + g.phase + ' score=' + g.totalScore + ' keepers=' + g.stats.keepersBeaten +
          ' burns=' + g.stats.burns + ' life=' + g.life + ' steps=' + steps;
        $('autotest-result').textContent = msg;
        document.title = msg;
        return;
      }
      if (g.phase === 'draft') { L.chooseDraft(g, 0); render(); return; }
      var a = L.greedyAction(g);
      selected = a.index;
      if (a.type === 'burn') { var c = g.hand[selected]; var ev = L.burn(g, selected); showBurnFx(c, ev.lifeCost, ev.mult); setTimeout(hideBurnFx, 300); }
      else L.bank(g, selected);
      if (g.phase === 'draft') showDraft();
      else if (g.phase === 'won' || g.phase === 'lost') showSettle();
      else render();
    }, 130);
  } else {
    g = L.createGame(seed, 'normal');
    selected = bestBankIndex();
    render();
    $('title-screen').classList.add('on');
  }
})();
