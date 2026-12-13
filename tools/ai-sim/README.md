# AI win-rate simulator

Runs thousands of games of `index.html` in headless Chromium with every seat played by a bot, using the game's own AI code. Animations, sound and drawing are switched off, so about 200 games run per second.

```
npm i playwright         # once, if it isn't installed
node tools/ai-sim/run.js                       # all experiments, 300 games per cell
node tools/ai-sim/run.js --games 1000 --out results.json
node tools/ai-sim/run.js old.html --only ref   # any build, one experiment
```

Options: `--games N` per cell, `--workers W` browser pages (default 4), `--only ref,pers,ladder,var`, `--match <regex>` on cell names, `--mode classic`, `--tune '{"aiq":{"easy":{"noise":4}}}'` to try AI settings without editing the game.

## Experiments

- **ref**: a fixed reference player in seat 0 (moves first, like you) against 1 to 3 rivals of one difficulty with random personalities. The reference never changes between builds: it always cooks its best recipe at once, swats Flies, and attacks whoever leads. Its win rate is the yardstick for "how hard is this difficulty". A fair share is 50% with 2 stalls, 33% with 3 and 25% with 4.
- **pers**: the personalities against each other at one difficulty, seats shuffled, plus a play-style profile per personality.
- **ladder**: Easy, Normal and Hard head to head (2 stalls, no personalities), and one of each at a 3-stall table.

## Results, 12 Dec 2026 (1,000 games per cell)

Reference player's win rate (lower means tougher rivals):

| Rivals | Before: 2 / 3 / 4 stalls | After: 2 / 3 / 4 stalls |
|---|---|---|
| Easy | 64% / 51% / 44% | 62% / 48% / 39% |
| Normal | 44% / 27% / 20% | 41% / 33% / 21% |
| Hard | 47% / 28% / 23% | 37% / 23% / 18% |

Head to head:

| Match | Before | After |
|---|---|---|
| Normal vs Easy | Normal wins 77% | Normal wins 72% |
| Hard vs Normal | Hard wins 47% | Hard wins 65% |
| Hard vs Easy | Hard wins 76% | Hard wins 79% |
| Hard, Normal, Easy at one table | 38% / 49% / 13% | 53% / 34% / 13% |

Before this change, Hard was no harder than Normal. Now each level clearly beats the one below.

Other findings:

- Personalities stay balanced: at every difficulty and table size each personality wins within about 7 points of a fair share.
- Changing a personality's priorities (twice or half as keen on attacking, stealing, drawing, trading or defending) moves its win rate by 2 points at most. Luck of the draw dominates, so personalities can be distinctive without being unfair.
- With 2 stalls, 60–75% of games end because nobody cooked for 5 rounds, after about 12 rounds, and the winner usually has 2–3 points. The 6-point target is rarely reached head to head. With 4 stalls, a third of games end when the Nasi Lemak pile runs out.
