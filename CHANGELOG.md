# Changelog

The game's version lives in one place: `APP_VERSION` at the top of the game script in `index.html`. The in-game **What's new** window (the version chip on the welcome screen and at the bottom of the pause menu) reads the `CHANGELOG` list next to it.

**For each release:** bump `APP_VERSION`, add an entry to `CHANGELOG` in `index.html` and to this file, and set `versionName` / `versionCode` in `android/app/build.gradle`. Section tags such as `v2.1 …` in code comments name the release that added that block.

## v2.4 (12 Dec 2026)

- **Hot streak (2.0 mode):** cook a full 5-basic Classic on turns in a row and each one after the first scores +1.
- **Defence cards:** Banana Leaf Cover, Fresh Coconut Water, Kitchen Shield and Premium Packaging join Food Delivery, Fly Swatter and Fan.
- **Smarter rivals:** each personality plays its own way, difficulty changes how well rivals think, and a win-rate simulator lives in `tools/ai-sim`.
- **Officer:** once a rival's hand is shown you must take the cards. Cancel uses up the Officer and the action.
- **Autosave:** the game saves after every move and at the end of every turn.
- **Online play:** the host's phone checks every move, the reconnect wait is 20 seconds, online games are never saved, and there are 10 online-only badges.
- **Guide and layout:** a new 14-page How to play guide, simpler responsive CSS, and overflow fixes for phones, tablets and laptops.
- **Version management:** one `APP_VERSION`, a What's new window and this changelog.

## v2.3 (10 Dec 2026)

- **Play with friends:** one game on 2 to 4 phones with a room code, QR code or share link. The host's phone runs the game.

## v2.2 (2 Dec 2026)

- Phone and tablet layout: a swipeable one-row hand and bigger rival stalls, packs and piles.

## v2.1 (2 Dec 2026)

- Card album with cosmetic rarity, card packs, tournaments, boss battles and a customisable stall.

## v2.0 (2 Dec 2026)

- 2.0 mode: special ingredients, a recipe menu, new action cards, market events, rival personalities and achievements.
