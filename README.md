# Nasi Lemak Card Game 2.0 🍛

> The night market is buzzing and hungry customers are lining up! Fire up your stall, cook the tastiest nasi lemak in town and outsmart your rival hawkers. Reach 6 valid points first to become the star of the pasar malam.

A cute, kawaii-style Malaysian hawker-stall card game for 1 player against 1 to 3 AI rivals, or for up to 4 friends on their own phones with **Play with friends**. Its gameplay follows **Nasi Lemak Rivals**, the PS Vita edition of the same game. Collect ingredients, cook packs of nasi lemak, trade with rival stalls, and send a Fly over to spoil their food. Everything comes in one HTML file. It works offline in any modern browser, on a phone, tablet or desktop.

**▶ [Play it now](https://august-missile0.github.io/nasilemak-cardgame/)** · [What's new in v2.5](release-notes-v2.5.md)

<p align="center">
  <img src="docs/screenshots/phone.png" alt="Nasi Lemak Card Game on a phone" height="480">
  &nbsp;&nbsp;
  <img src="docs/screenshots/tablet.png" alt="Nasi Lemak Card Game on a tablet" height="480">
</p>

## Running the game

There's nothing to install or build.

- **Online:** open the [GitHub Pages link](https://august-missile0.github.io/nasilemak-cardgame/).
- **Offline:** download `index.html` and open it in Chrome, Safari, Edge or Firefox. Single player needs no internet connection. Play with friends needs internet on every phone.

Your progress (XP, coins, achievements, card album and stall items) is saved in your browser's local storage, so it stays on the device and browser you play on. A match in progress is saved too, automatically after every finished step: when your cards are drawn, after each of your actions, and whenever any stall ends its turn. It is never saved halfway through an action or animation. You can also save from **Pause menu › Save game**, and the game saves when you switch away from the app. Pick **Continue saved game** on the start screen to carry on.

## Starting a game

Opening the link shows a welcome screen with a big **Start Game** button (and **Continue saved game** if you have one). Next you type your name and pick a character, then you choose the game: play type (Quick, Tournament, Boss, Survival, Championship, Challenge), 2.0 or Classic rules, rival difficulty and the number of rivals. After a match, Play again and New game go straight to the game choice. The game choice screen also has a **👥 Play with friends** button (see below).

## Play with friends

Play one game on 2 to 4 phones, each player on their own phone.

1. **Host:** tap **Play with friends › Host a room**. Choose how many stalls are at the table (2 to 4), how many seats are for real players (up to 3 friends), the rules (2.0 or Classic) and the AI difficulty, then tap **Create room**. You get a 4-letter room code, a QR code and a **Share link** button.
2. **Friends:** open the game, tap **Play with friends › Join a room** and type the code, or scan the QR code or open the shared link. The room screen shows who has joined.
3. The host taps **Start game**. Seats that no friend took are played by AI rivals. The host can start before every seat is filled, and the empty seats go to AI too.

The host's phone runs the game and acts as referee: it checks every move a friend's phone sends, and a move that isn't allowed changes nothing and costs no action. Each friend plays their turns on their own phone: cooking (with the recipe choice), action cards and trades. Everyone sees the same table, the cut-ins and the log, but each phone only receives its own hand: the other hands (and the deck order) stay with the host. An Officer asks the host to show the one hand it inspects.

- **Turn timer:** each friend has 90 seconds per turn. The clock shows in the turn line on every phone and turns red in the last 15 seconds. It stops while the host's phone is busy with that friend's move (for example waiting for a trade answer), while anyone is reconnecting, and while the host has paused. When it runs out, the turn ends as if End Turn was tapped (an Officer that already looked at a hand is used up).

- **If a friend drops out** (for example the phone locks or loses signal), the game pauses on every phone with a 20-second countdown. If they come back in time, play carries on. If not, an AI rival takes over their stall, keeping their cards and points, and they can't rejoin that game.
- **If the host drops out** for more than 20 seconds, the game ends for everyone.
- After a match the host can go **Back to the room** and start another game with the same friends.
- Online matches are never saved: there's no autosave or Save game button, and a single-player game you saved on that phone stays untouched.
- Coins, XP and achievements from an online match are saved on each player's own phone. Tournaments, boss battles and the other modes stay single player.

Phones are connected through the free public [PeerJS](https://peerjs.com/) service. It only introduces the phones, and after that the game data goes directly from phone to phone, so no account or server is needed. Every phone needs internet. If the PeerJS service is down, you can't create a room, but single player still works. Some strict networks (such as office Wi-Fi) can block the phone-to-phone link.

## How to play

**Goal:** be the first stall to reach the target score in valid points: **6 in 2.0 mode**, 5 in Classic mode. A pack with a Fly on it is worth 0 until you get rid of the Fly.

**On your turn:**

1. **Draw.** You draw 2 cards from the Market Deck automatically when your turn starts.
2. **Take up to 3 actions:**
   - **Cook:** hand in 1 Rice, 1 Egg, 1 Peanuts, 1 Sambal Bilis and 1 Cucumber to claim the top Nasi Lemak pack. In 2.0 mode you pick a recipe from the menu below. Whenever you can cook, a glowing cook strip appears in the Current Turn banner with the recipe and its points. Tap it to cook.
   - **Play an action card:** tap the card and choose **Use card**, or drag it out of your hand.
   - **Trade:** the trade window opens with the best rival (switch rival at the top). Choose what you'll give and ask for up to 2 cards back. They accept or refuse depending on how much the deal helps them.
   - **Drag and drop:** drag an action card out of your hand to use it (drop a Fly, Fan, Hungry Customer, Food Critic or Officer onto the rival you want to target), an ingredient onto your stall to cook, or an ingredient onto a rival to trade it.
   - **Card view:** tap any card to see what it does. Action cards have a **Use card** button there.
3. **End your turn.** The turn box shows the round and how many actions you have left. When they run out, an End Turn box pops up; you can also end early with the End Turn button. If you hold more than 10 cards, you choose which to discard.

Your hand is always sorted (basics, specials, attack, defence, action) with duplicates stacked and a ×N badge on the card's top-right corner. The Cook row above it shows which basics you hold, and the tip shows what your closest recipes still need.

The moment a stall reaches the target it wins. If the Nasi Lemak pile runs out first, the turn finishes and the highest valid score wins. If nobody cooks for 8 rounds in a row (5 in Classic), the market closes and the highest score wins. Ties are possible.

### Action cards

| Card | What it does |
| --- | --- |
| Fly (Lalat) | Lands on a rival's best clean pack. That pack scores 0. |
| Fly Swatter (Pemukul Lalat) | Removes a Fly from one of your packs. |
| Fan (Kipas) | Blows a Fly off your pack onto a rival's pack. |
| Hungry Customer (Pelanggan Lapar) | Takes a rival's cheapest open pack to your stall. |
| Mak Cik Nasi Lemak | Cook with only 3 different ingredients instead of all 5. |
| Supplier (Pembekal) | Name a basic ingredient. Every rival hands over all of theirs. |
| Officer (Pegawai) | Look at one rival's hand and take 2 cards of your choice. Once their hand is shown you must take the cards: cancelling uses up the Officer. |
| Wholesaler (Pemborong) | Reveal 3 cards from the deck and keep every ingredient. |
| Last-Minute Order (Pesanan Akhir) | Draw 2 cards. |
| Mamak Uncle | Swap up to 2 of your cards for new ones. |
| *2.0:* Teh Tarik | Free to play, and gives you 1 extra action. |
| *2.0:* Food Critic (Pengkritik) | A rival's best open pack worth 2+ loses 1 point, until Fresh Coconut Water washes the review off. |
| *2.0:* Food Delivery (Penghantaran) | Seals a clean pack so Flies, Fans, Critics and Customers can't touch it. |
| *2.0:* Rainy Day (Hari Hujan) | Every rival has 1 fewer action on their next turn. Rain falls behind the board until play comes back round to whoever played it. |
| *2.0:* Banana Leaf Cover (Daun Pisang) | Covers one of your open packs. The next Fly that lands on it, from a Fly or a Fan, is blocked and the leaf is used up. |
| *2.0:* Fresh Coconut Water (Air Kelapa) | Removes the Fly and the bad review from one of your packs. |
| *2.0:* Kitchen Shield (Perisai Dapur) | Until your next turn starts, rivals can't target your stall with a Fly, Fan, Hungry Customer, Food Critic or Officer, and Thief, Supplier and Rainy Day skip you. |
| *2.0:* Premium Packaging (Bungkus Premium) | Pay 1 ingredient card to seal one of your open packs like Food Delivery. Doesn't use an action. |

The in-game **Deck guide** lists every card and how many are in the deck.

### Recipe menu (2.0 mode)

In 2.0 mode the recipe you cook sets the pack's points. The Nasi Lemak pile only limits how many packs can be cooked. A Fly still makes the whole pack score 0.

| Recipe | Ingredients | Points |
| --- | --- | --- |
| Classic Nasi Lemak | All 5 basics, or any 3 different basics + the Mak Cik card | 1 |
| Ayam Special | 5 basics + Ayam Goreng | 2 |
| Rendang Special | 5 basics + Rendang (rare) | 2 |
| Sambal Special | 5 basics + Special Sambal | 2 |
| Nasi Lemak Royale | Rice + Egg + Peanuts + Ayam Goreng + Rendang + Special Sambal | 3 |

**Hot streak (2.0 mode).** Cook a Classic Nasi Lemak from all 5 basics, and if the next dish you cook is also a full Classic it scores +1 (2 points), however many turns later. Every Classic after that scores +1 too, until you cook any other dish or use Mak Cik's shortcut, which ends the streak. A 🔥 badge shows a live streak.

In Classic mode a pack is worth 1 or 2 points, which you find out when you claim it.

### Market events (2.0 mode)

A random event starts every 3 to 4 rounds and lasts 2 rounds. You can switch events off in Settings (Pause menu › Game settings).

| Event | Effect |
| --- | --- |
| ⏰ Lunch Rush | The first stall to cook gets +1 point. |
| 📦 Ingredient Shortage | One basic ingredient is sold out at the market. |
| 🏮 Night Market Festival | Special recipes score +1. |
| 🎁 Supplier Promotion | The Supplier card names two ingredients. |
| ⭐ Recipe of the Day | One featured special recipe scores +1. |

## Pause menu and recent log

The gear button pauses the game (rivals and the clock stop) and opens the pause menu. It groups everything in one place: **Game** (Save game, Match stats, Discard pile, New game), **Guides** (How to play, Recipe book, Deck guide, Replay tutorial), **Collection** (Progress, Card album, My stall) and **Settings** (Game settings, sound, music). Screens you open from it return to it when closed; press Resume to carry on. Escape also opens and closes it, and the game pauses itself when you switch away from the app.

The game screen is stacked from top to bottom on every device: a **top bar** (round, target, time, sound, help and the pause/settings button), a row of **rival stalls** (avatar, name, points and cards for each), **your stall** (awning, signboard and a shelf showing every nasi lemak pack you have cooked, with your avatar and points), the **table** (a Current Turn banner, then the Market Deck, Nasi Lemak pile and discards; the banner shows your actions left, plus the cook strip when you can cook), **your hand** (with the Cook row and an `N / 10 cards` count) and the **action bar** (Trade and End Turn). Phones play in portrait only: if a phone is turned sideways, a "turn your phone upright" screen covers the game and it pauses until you rotate back. Opening the on-screen keyboard (for example to type your name) doesn't trigger it. Tablets (screens at least 600 px on their shorter side) can be held either way. The Android app follows the same rule: portrait on phones, both ways on tablets. Hand cards are kept small; tap a card to see its details, and tap anywhere else (or press Esc) to close them. When your hand is wider than the screen, round arrow buttons appear at its edges. Swipe on a phone or tablet, or use the arrows or the mouse wheel on a PC, to scroll it left and right. On a keyboard, **C** cooks, **T** trades, **E** ends your turn and **Esc** closes menus. Tap a card animation or a market event banner to skip it; during rival turns End Turn becomes **Faster**, and once pressed the rivals stay fast for the rest of the game.

The recent log is tucked away on the right edge. Tap the small arrow tab to slide it in or out; a red dot on the tab means there are new entries. Short messages appear briefly as a toast near the top of the screen.

## Features

- **Two rule sets.** Classic keeps the original rules exactly (target 5). 2.0 adds new action cards, four defensive cards, special ingredients, a 1-to-3-point recipe menu, a hot streak bonus and market events (target 6).
- **Six ways to play.** Quick game, Tournament, Boss battle, Night Market Survival (endless nights, one loss ends the run), Cooking Championship (8 rounds, most points wins) and Challenge Mode (6 challenges such as Rainy Season and Fine Dining). New players get an Easy first match.
- **Three difficulty levels.** Difficulty mainly changes how well rivals think. Easy rivals misjudge moves, aim at random and sometimes take a break. Normal rivals play sensibly with the odd slip. Hard rivals watch who is about to win, play their cards in a smart order, save attacks for the right moment and only take deals that help them. Win rates are checked with a simulator (see `tools/ai-sim`).
- **Rival personalities** on top of difficulty, each with its own strategy and a pop-up tag for its signature move: Mak Cik Pro cooks the moment she can, Pak Cik Strategist collects specials and waits for 2- and 3-point recipes, Si Licik steals first and takes the cards you need, Uncle Lucky plays random legal moves, and Sambal Queen aims every attack at whoever is closest to winning.
- **Know your rivals.** Threat badges warn when a stall is close to winning. Tap a stall for its details, tap the discard pile to see every card in it, and open 📊 Stats for match statistics.
- **Tournaments.** Play 3 rounds at different markets, scored 5/3/2/1 by finishing place, to become Night Market Champion.
- **Boss battles.** Take on famous hawkers with special powers, one on one. Beat one to unlock the next.
- **Progression.** Earn XP to level up and unlock card backs. Collect achievement badges, which pop up the moment you earn them, and take on a daily challenge.
- **Card album.** Spend coins on card packs with Rare, Epic and Legendary designs. Rarity only changes how a card looks, never what it does. Buttons at the top put one rarity on every card you own it for, all at once. The album is sorted by card type.
- **Card symbols.** Every card has a type badge: 🍃 ingredient, ✨ special ingredient, ⭐ action, ⚔️ attack, 🛡️ defence.
- **My Stall.** Customise your stall with awnings, signboards, decorations and counters.
- **Built for touch.** Phones and tablets get a swipeable hand and a layout sized for small screens, and it plays well on a desktop too.
- **Sound effects, animations and an interactive tutorial**, which you can replay any time from How to play.

## Project layout

```
index.html            The whole game: HTML, CSS, JavaScript and SVG art in one file
release-notes-v2.5.md What changed in v2.5
release-notes-v2.4.md What changed in v2.4
docs/DEVELOPER.md     Developer guide: code layout, wrapper traps, new card checklist
docs/wrapper-map.md   Every wrapped function and the order its layers run in
docs/screenshots/     Images used in this README
tools/ai-sim/         Headless simulator that checks rival win rates
tools/tests/          Automated tests (whole games in every mode, Kitchen Shield)
tools/wrapper-map.js  Regenerates docs/wrapper-map.md
```

The game has no dependencies, frameworks or build step. To change it, edit `index.html` and reload the page. Read [docs/DEVELOPER.md](docs/DEVELOPER.md) first, and run `node tools/tests/smoke.test.js` before you commit; GitHub also runs the tests on every push.

## Android APK

The `android/` folder wraps the game in a full-screen Android app (portrait on phones, either way on tablets) (Android 5.0 or newer, phones and tablets). Download the latest APK from the [Releases](https://github.com/august-missile0/nasilemak-cardgame/releases) page. GitHub also builds a test APK whenever `index.html` or the app changes: open the **Actions** tab, choose the latest **Android APK** run and download **NasiLemak-apk**. The app keeps your progress and saved games, pauses the match when you leave it, and uses the back button to close menus (press it twice to exit). Test builds are signed with a temporary key, so uninstall the old version before installing a new one.
