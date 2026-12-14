# Game tests

Both tests load `index.html` in headless Chromium with the network blocked (the game must work offline).
GitHub runs them on every push and pull request that changes `index.html` or `tools/` (workflow "Game tests").

```
npm i --no-save playwright                 # once
node tools/tests/smoke.test.js              # about 2 minutes
node tools/tests/smoke.test.js --only boss-battle,save-and-resume
node tools/tests/smoke.test.js some-build.html
node tools/tests/shield-turn-start.test.js
```

## smoke.test.js

Goes through the real screens (welcome, name, Open my stall) and plays whole games. Your stall is played by an autopilot: the game's own rival AI picks your moves, they go through the same `human()` path as your taps, and the real End Turn button is pressed. Pop-ups such as the hand-limit discard or a rival's trade offer are answered.

| Scenario | Checks |
|---|---|
| quick-2.0-1-rival-easy | 2.0 rules, head to head, laptop screen |
| quick-2.0-3-rivals-hard-phone | full table on a phone screen |
| quick-classic-2-rivals | Classic rules |
| tournament-3-rounds | all 3 rounds, the Next round button and the champion screen |
| boss-battle | a boss match on a phone screen |
| save-and-resume | plays 3 turns, reloads the page, presses Continue saved game, checks scores, packs and round match, then finishes the game |

A scenario fails on any page error or `console.error`, a game that stops changing for 30 seconds, or one that never ends. Online play is not covered here (it needs two phones and a network); `shield-turn-start.test.js` covers its turn hand-over.

## shield-turn-start.test.js

Kitchen Shield must come down when its owner's next turn starts, for you, a local rival and an online friend (PR 22).

## How the tests reach the game

The game script is one block `{ ... }`, so its functions are not on `window`. Each test copies `index.html` to a temp file with `window.__ev=s=>eval(s)` added at the end of that block, and calls game functions through it. The real `index.html` is never changed.
