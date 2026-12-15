# Nasi Lemak Card Game v2.5

Version 2.5 is a polish release. It fixes the bugs found in a full game audit, rewrites How to Play, makes games quicker to play, and makes the layout fit phones, tablets and laptops better. No rules, cards or scores have changed, and Classic mode is unchanged.

## Bug fixes

- The end screen said "1 points". It now says "1 point".
- After a Rainy Day, the turn banner said "2 of 3 actions left". It now shows the real total ("2 of 2").
- In the Rainy Season and Ultimate Hawker challenges, a Rainy Day had no effect. It now takes away 1 action (you always keep at least 1).
- Supplier and Rainy Day could be played when every rival was behind a Kitchen Shield, and the card was wasted. They are now refused with a reason, like Thief already was. Online hosts refuse this move too.
- How to Play, the card help and this README had a few rules that no longer matched the game (Fly target, Mak Cik in Classic, Food Critic). They are corrected.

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
- Fixed a small sideways scroll on the start screen of narrow phones.

## Under the hood

- Removed the rivals' old move planners, which v2.4 had replaced, and the unused round-table layout styles. Rival play is unchanged.
- New automated checks for the bug fixes, plus Survival, 8-round Championship and Rainy Season challenge games, run on every change.
