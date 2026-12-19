# Nasi Lemak Card Game v2.5

Version 2.5 is a polish release. It fixes the bugs found in a full game audit, rewrites How to Play, makes games quicker to play, and makes the layout fit phones, tablets and laptops better. It also fixes three issues from the audit that needed a decision: games ending too early at low scores, online turns with no time limit, and online phones receiving every hand. No cards or scores have changed, and Classic mode is unchanged.

## Bug fixes

- The end screen said "1 points". It now says "1 point".
- After a Rainy Day, the turn banner said "2 of 3 actions left". It now shows the real total ("2 of 2").
- In the Rainy Season and Ultimate Hawker challenges, a Rainy Day had no effect. It now takes away 1 action (you always keep at least 1).
- Supplier and Rainy Day could be played when every rival was behind a Kitchen Shield, and the card was wasted. They are now refused with a reason, like Thief already was. Online hosts refuse this move too.
- How to Play, the card help and this README had a few rules that no longer matched the game (Fly target, Mak Cik in Classic, Food Critic). They are corrected.

## Rule change (approved): longer quiet market in 2.0

- In 2.0 games the night market now closes after **8** rounds in a row with no cooking, instead of 5. With 5, about 4 in 5 two-stall games ended this way at around 1 to 3 points and nobody reached the target. In 60 simulated two-stall games each, the share that reached 6 points went from 22% to 72%, and games lasted about 5 rounds longer (12.6 to 17.6 rounds). With 3 stalls it went from 58% to 92%.
- Classic keeps 5 rounds. How to Play shows the right number for the mode you picked.

## Online play

- **Hidden hands:** each phone now only receives its own hand. Before, every phone was sent every hand and the deck order, which a curious player could read in the browser tools. When a friend plays an Officer, the host sends just that rival's hand. Once it has been shown, backing out uses up the Officer (same as single player).
- **Turn timer:** each friend has 90 seconds per turn, shown in the turn line on every phone (red in the last 15 seconds, with a reminder at 30 and 10 seconds). The clock stops while the host is busy with the move, while anyone is reconnecting and while the host has paused. When time runs out, the turn ends and the hand limit is applied for them.
- Fixed: a move a friend started just before a table update (for example while choosing cards) could run only on their own phone and never reach the host.

## How to Play

- Rewritten into 9 short pages that fit a phone screen: Getting started, Your turn, How to cook (with a recipe table), Attack and defence cards, Ingredients and other cards, Trading and market events, Winning the game, Game modes and Helpful tips.
- Advanced rules and mode details open from tap-to-expand sections.

## Quicker games

- Normal speed waits about a third less between rival moves.
- A rival's "X's turn" banner and your own "Your turn" banner are shorter.
- A card's full-screen animation plays in full the first time it appears in a game, and shorter after that.
- Tap a card animation or a market event banner to skip it.
- Once you press **Faster** during a rival turn, rivals stay fast for the rest of the game. Your own turn keeps normal speed.
- When only one rival can be targeted, Fly, Fan, Hungry Customer, Food Critic and Officer go straight to that rival instead of asking.
- Messages that repeated what the screen already shows (for example "Your turn: take up to 3 actions" and "X is thinking...") no longer pop up. Short messages now appear just above your hand, so they no longer cover the rival stalls.
- Keyboard shortcuts on laptops: **C** cooks, **T** trades, **E** ends your turn, **Esc** closes menus.

## Screens

- Tablets can now be played in landscape as well as portrait. Phones stay portrait, so the cards stay big enough to read.
- On phones, the deck, Nasi Lemak pile and discard counts stay visible as small badges when the table is short, instead of disappearing.
- On upright tablets, the cook button sits beside "Your Turn", so the market piles keep their size (they used to shrink to a very small card on 768 px wide tablets).
- On big screens (1600 px and wider) the board uses more of the width, so a full hand fits without scrolling.
- Long card names wrap onto two readable lines instead of shrinking to tiny text.
- Your empty stall shelf now says "Your first pack is waiting to be cooked" on phones and tablets instead of showing a blank box.
- Rival stalls no longer show their personality twice.
- On laptops and sideways tablets up to 800 px tall (for example 1366×768), each rival stall now looks like a real stall: the striped awning with the name on top, the face and points under it, and the counter with cards and packs below. Every stall keeps that shape all game. Before, the name sat beside the face, and a stall jumped from one row to two when it cooked its first pack, so the three stalls ended up different shapes.
- On phones, a rival stall with 3 or more packs no longer cuts off its card count, and its "1 pack to win" badge (was "1 pack from winning") fits and no longer covers the pack numbers.
- Fixed a small sideways scroll on the start screen of narrow phones.

## Under the hood

- Removed the rivals' old move planners, which v2.4 had replaced, and the unused round-table layout styles. Rival play is unchanged.
- New automated checks for the bug fixes, plus Survival, 8-round Championship and Rainy Season challenge games, run on every change.
