# Game tests

The tests load `index.html` in headless Chromium with the network blocked (the game must work offline).
GitHub runs them on every push and pull request that changes `index.html` or `tools/` (workflow "Game tests").

```
npm i --no-save playwright                 # once
node tools/tests/smoke.test.js              # about 2 minutes
node tools/tests/smoke.test.js --only boss-battle,save-and-resume
node tools/tests/smoke.test.js some-build.html
node tools/tests/shield-turn-start.test.js
node tools/tests/save-resume.test.js       # about 1 minute
node tools/tests/hot-streak.test.js
node tools/tests/audit-fixes.test.js
node tools/tests/streamline.test.js
node tools/tests/quiet-market-online.test.js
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
| survival-nights | Survival on a phone: plays nights until the run ends (up to 3), pressing Next night |
| championship-8-rounds | Championship: exactly 8 rounds, then the end screen |
| challenge-rainy-season | Challenge mode (Rainy Season, 2 actions a turn) on a phone |
| save-and-resume | plays 3 turns, reloads the page, presses Continue saved game, checks scores, packs and round match, then finishes the game |

A scenario fails on any page error or `console.error`, a game that stops changing for 30 seconds, or one that never ends. Online play is not covered here (it needs two phones and a network); `shield-turn-start.test.js` covers its turn hand-over.

## shield-turn-start.test.js

Kitchen Shield must come down when its owner's next turn starts, for you, a local rival and an online friend (PR 22).

## save-resume.test.js

Save and resume edge cases: a Tournament or Survival run survives closing the app on the results screen between rounds; starting a new game asks before it deletes a saved game; damaged or unknown saves are removed instead of offering a Continue button that can't work; closing the app while a market event is announced brings back the same event; a mid-turn save (with a shield, streak and banana leaf) comes back exactly. Closing the app part-way through a rival's move: Continue plays that same move, and the rival doesn't draw again. It serves the page over a local http server because localStorage on file:// is unreliable across reloads in headless Chromium.

## How the tests reach the game

The game script is one block `{ ... }`, so its functions are not on `window`. Each test makes a copy of `index.html` with `window.__ev=s=>eval(s)` added at the end of that block, and calls game functions through it. The real `index.html` is never changed. The smoke and save tests serve that copy from a local http server rather than file://, because headless Chromium sometimes loses localStorage on file:// across a reload; every other host is blocked, so the game still has to work offline.

## audit-fixes.test.js

Bugs found in the full game audit (Dec 2026): the game-over line says "1 point", not "1 points"; the turn line counts the actions you really have ("2 of 2" on a rainy turn); a Rainy Day still takes an action away in the 2-action challenges; Supplier and Rainy Day can't be wasted when every rival is behind a Kitchen Shield (and the host refuses them from an online friend); How to play has its 9 short pages and the corrected rules.

## streamline.test.js

The v2.5 speed and screen changes: a Fly goes straight to the only rival that can be targeted (and still asks when there are two); Faster stays on for later rival turns but not your own, and resets for a new game; a card animation is shorter the second time and a tap skips it; no "Your turn" pop-up on normal turns, a Rainy Day message still shows, and pop-ups sit above your hand; the E key ends the turn; on a 1366×768 laptop the rival stalls keep the same two-row shape when packs arrive; the turn-upright screen shows on a sideways phone but not on a tablet either way; a 360 px phone start screen doesn't scroll sideways.

## quiet-market-online.test.js

The three fixes that needed a decision: in 2.0 the market closes after 8 quiet rounds (with a last-orders warning at 7), Classic still closes after 5, and How to Play shows the right number; an online friend's table update carries only their own hand, other hands and the deck as hidden cards of the right count, and every hand once the game is over; the turn clock text (minutes and seconds, red in the last 15 seconds, only for the player on turn, still while held, gone outside online games).

## online/two-browsers.test.js (run by hand)

A host and a friend in two real browsers on a local PeerJS server: hidden hands, the Officer asking the host for one hand, cancelling after a look uses the Officer, a look followed by a different move forfeits it, Officer confiscating 2 cards, the turn clock on both phones, the clock stopping while the host is paused, and a friend's turn ending when time runs out. It needs a local PeerJS server, so GitHub doesn't run it; the steps are at the top of the file.
