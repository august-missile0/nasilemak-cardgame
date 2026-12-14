# Developer guide

How the game code is laid out, the traps to know about, and how to check a change.
The game is a single offline file, `index.html`. The Android app and GitHub Pages both use that same file.

## Before you change anything

1. Run the tests (they take about 2 minutes):

   ```
   npm i --no-save playwright        # once
   node tools/tests/smoke.test.js     # whole games in every mode, fails on any script error
   node tools/tests/shield-turn-start.test.js
   ```

   GitHub runs both on every push and pull request that touches `index.html` or `tools/` (workflow "Game tests").
   See [tools/tests/README.md](../tools/tests/README.md).
2. If the function you are changing is in the [wrapper map](wrapper-map.md), read every layer of it first.

## Where things are in index.html

Line numbers drift; search for the heading text.

| Lines (approx.) | What |
|---|---|
| 9 to 2211 | Main CSS. Layered by release: later blocks override earlier ones (`v16`, `v22`, `v2.0 additions`, `v2.1 layout L2` ...). Responsive breakpoints are described in the project notes. |
| 2212 to 2550 | Page markup: start wizard, board, modals, rules tables |
| 2551 to 2585 | `<style id="v24">`, small CSS added in v2.4 |
| 2586 to 2599 | Pasted-in libraries: PeerJS 1.5.4 and qrcode-generator 1.4.4. Don't edit. |
| 2600 to 5218 | The game script, one block `{ ... }`, so its functions are not on `window` |
| 2600 to 3575 | Original game: card data, artwork, settings, sound, state, `render`, executors, AI, turn flow, your actions, wiring |
| 3576 | v2.0: recipes, new cards, personalities, progression, tutorial |
| 3764 | v2.1: card packs, album, food stall, tournament and bosses |
| 3869 | v2.1: Rivals (PS Vita) rules, save and resume, market events, smarter AI, game modes, stalemate |
| 4342 | v2.1 part 2: table details, pause menu, layout L2, start flow, drag and drop |
| 4652 | v2.4: hot streak and the four defensive cards |
| 4836 | Online play (room codes). Must stay the last feature block |
| 5209 | Entry points |
| 5219 to 5232 | Small script: market pile sizing (v2.4) |

## Wrappers: the main trap

Most features after v2.0 were added by wrapping a function instead of editing it:

```js
{const _bt=botTurn;botTurn=async function(p){ /* new code */ return _bt(p)}}
```

- The **last** wrapper in the file runs **first**, and it can skip everything older by returning early.
- So the order of blocks in the file matters. The online block wraps `botTurn`, `render`, `log`, `finishGame`, `saveGame` and the card executors, and must stay after every other feature block, or online games break.
- Real example: Kitchen Shield expiry lived in a `botTurn` wrapper. The online wrapper sends a friend's turn straight to `mpRemoteTurn()`, so the shield never came down for online friends (fixed in PR 22).

Rules for new code:

- **Something that must happen at the start of every seat's turn** (you, an AI rival, an online friend): put it in `turnStart(p)`, not in a `botTurn` or `beginHumanTurn` wrapper.
- Prefer editing the function itself over adding another wrapper. If you must wrap, add it to the wrapper map by re-running `node tools/wrapper-map.js --out docs/wrapper-map.md`.
- Card executors (`execFly`, `execLeaf` ...) are also wrapped by `mpWrap(...)` for online play. A new executor needs that too (see the checklist below).
- A few buttons are wrapped through `onclick` (for example `endBtn` for online guests); the map does not list those.

## Adding a new card: checklist

Using Premium Packaging (v2.4) as the example. Search for its name to see each spot. Missing one usually breaks the card in one mode only (online, AI, or the rules screen).

**Data**
- [ ] Deck count: `ACT2` (2.0 mode) or the Classic deck list
- [ ] `DESC` (short text), `HELP` (card view text), `MALAY` (Malay name), `SHORT` (hand label), `TAG` (Protect, Attack ...)
- [ ] `KIND` (colour group: `ing`, `spc`, `atk`, defence ...). It is a hand-written list of names.
- [ ] Rules table row in the "How to play" markup
- [ ] Artwork: `ART["Card Name"]` (or `RAW`) in the kawaii style
- [ ] Cut-in: `CUT["Card Name"]` (word, colour, sound, frames)
- [ ] Rival lines and mood: `LINES` and `MOOD`

**Rules**
- [ ] Executor `execXxx(p, c, ...)`, shared by you, the rivals and online players. Call `playCard` first and `log` with `nm(p)` and `V(p, "verb")`.
- [ ] `canPlay` case, and a `whyNot` reason shown on the disabled button
- [ ] Your move: the `case "Card Name"` in the play handler (asks you for the target with `choose`)
- [ ] Interactions with existing effects: shield, banana leaf, sealed packs, Rainy Day, Food Critic reviews

**AI**
- [ ] `mv.xxx` move maker and its `runPlan` case (`x.a === "xxx"`)
- [ ] Where it fits in `botPlan` / `defPlan`, and `CARD_V` value for trading
- [ ] Run `node tools/ai-sim/run.js --games 300` before and after to check win rates

**Online**
- [ ] `MP_ARGS` (number of arguments), `MP_CARD` (card name), `execXxx = mpWrap("execXxx", execXxx)`
- [ ] Host check in `mpCheck` for the arguments (card in hand, target exists, move legal now)

**Save and finish**
- [ ] New player or pack fields are saved automatically. Temporary fields must start with `_` or be in `TRANSIENT`.
- [ ] README card list and release notes
- [ ] Run the tests

## Version number

The version label lives in `android/app/build.gradle` (`versionName`, and raise `versionCode` by 1). The Android workflow reads it from there for the APK and release file names.

## Known clutter (safe to leave, worth cleaning later)

- Card art is drawn several times: earlier `RAW[...]` versions are overwritten by later redesigns (v16, v18, v2.0), so only the last one is used.
- 40 empty `catch(e){}` handlers hide errors, including around saving.
- Section names follow version history (`v2.7 MP trial` is the online play shipped in v2.3).
