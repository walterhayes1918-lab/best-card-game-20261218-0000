# BURN OR BANK — 72 cards, 8 river keepers

[![make.fun](https://make.fun/badge/best-card-game-20261218-0000.svg)](https://make.fun/bounty/best-card-game-20261218-0000)
[![rank](https://make.fun/badge/best-card-game-20261218-0000/walterhayes1918-lab/best-card-game-20261218-0000/rank.svg)](https://make.fun/bounty/best-card-game-20261218-0000)
[![reward](https://make.fun/badge/best-card-game-20261218-0000/walterhayes1918-lab/best-card-game-20261218-0000/reward.svg)](https://make.fun/bounty/best-card-game-20261218-0000)

A river-crossing card game about one greedy choice, made every single turn.

Each turn the river keeper shows an **intent card** — "VEX WILL TAKE 9♠ OR
BETTER". You pick one card from your hand and choose:

- **BANK ✓** — if your card meets the intent, you score its value × your
  current multiplier, with a bonus step for matching the suit. Fall short and
  you lose life equal to the gap.
- **BURN 🔥** — permanently burn the card. Your multiplier rises by 1 (up to
  ×5), but you pay 2 life and the card is gone forever from your finite
  72-card deck. Burn too much and there is nothing left to bank.

Beat each keeper's score target to move up the river. Between keepers you
draft one of three rewards. Lose all your life, or run the deck dry below
target, and the river takes you.

## What's inside (all real, all wired into the rules)

- **72 unique cards** — a full 52-card suit deck (4 suits × 13 ranks) plus 20
  special cards in 6 kinds: Mirror (copies the intent), Twin Ember (double
  score), Moon Thief (intent −4), Moon Tea (heal 4), Iron Anchor (no
  below-intent life loss), Free Ember (burns for free).
- **8 river keepers**, each with a painted portrait, a rising score target
  (45 → 260), stronger intents, and a personal rule: same-suit double bite,
  multiplier capped at ×3 but free burns, doubled suit bonus, hearts that
  heal, a surging tide every third turn, burns that cost 3 life for +2
  multiplier, and a giant whose intent never drops below 11.
- **12 relics** to draft (cheaper burns, bigger hand, halved life loss,
  intent −1, multiplier cap +1, …) plus fresh-card trios as the third draft
  option.
- **3 difficulties** (Calm Crossing / River Run / Flood Season), seeded runs
  via `?seed=N`, best score kept in `localStorage`, keyboard play
  (1–6 pick, B bank, F burn), and procedural WebAudio sound. Fully offline:
  open `game/index.html` and play.

## Run it

Open `game/index.html` in a desktop browser. No build step, no network.
`node main.ts` stages `game/` and `screenshots/` into `MAKEFUN_OUTPUT_DIR`
and writes `dossier.json` for the make.fun scorer.
