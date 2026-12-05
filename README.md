# Nasi Lemak Card Game 2.0 🍛

> The night market is buzzing and hungry customers are lining up! Fire up your stall, cook the tastiest nasi lemak in town and outsmart your rival hawkers. Reach 6 valid points first to become the star of the pasar malam.

A cute, kawaii-style Malaysian hawker-stall card game for 1 player against 3 AI rivals. Collect ingredients, cook packs of nasi lemak, trade with rival stalls, and send a Fly over to spoil their food. Everything comes in one HTML file. It works offline in any modern browser, on a phone, tablet or desktop.

**▶ [Play it now](https://august-missile0.github.io/nasilemak-cardgame/)**

<p align="center">
  <img src="docs/screenshots/phone.png" alt="Nasi Lemak Card Game on a phone" height="480">
  &nbsp;&nbsp;
  <img src="docs/screenshots/tablet.png" alt="Nasi Lemak Card Game on a tablet" height="480">
</p>

## Running the game

There's nothing to install or build.

- **Online:** open the [GitHub Pages link](https://august-missile0.github.io/nasilemak-cardgame/).
- **Offline:** download `index.html` and open it in Chrome, Safari, Edge or Firefox. It needs no internet connection.

Your progress (XP, coins, achievements, card album and stall items) is saved in your browser's local storage, so it stays on the device and browser you play on.

## How to play

**Goal:** be the first stall to reach the target score in valid points: **6 in 2.0 mode**, 5 in Classic mode. A pack with a Fly on it is worth 0 until you get rid of the Fly.

**On your turn:**

1. **Draw.** You get 2 cards from the Market deck automatically.
2. **Take up to 3 actions:**
   - **Cook:** hand in 1 Rice, 1 Egg, 1 Peanuts, 1 Sambal Bilis and 1 Cucumber to claim the top Nasi Lemak pack.
   - **Play an action card:** tap the card, then tap Play.
   - **Trade:** pick a rival, choose what you'll give, and ask for up to 2 cards back. They accept or refuse depending on how much the deal helps them.
3. **End your turn.**

The moment a stall reaches the target it wins. If the Nasi Lemak pile runs out first, the turn finishes and the highest valid score wins. Ties are possible.

### Action cards

| Card | What it does |
| --- | --- |
| Fly (Lalat) | Lands on a rival's best clean pack. That pack scores 0. |
| Fly Swatter (Pemukul Lalat) | Removes a Fly from one of your packs. |
| Fan (Kipas) | Blows a Fly off your pack onto a rival's pack. |
| Hungry Customer (Pelanggan Lapar) | Takes a rival's cheapest open pack to your stall. |
| Mak Cik Nasi Lemak | Cook with only 3 different ingredients instead of all 5. |
| Supplier (Pembekal) | Name a basic ingredient. Every rival hands over all of theirs. |
| Officer (Pegawai) | Look at one rival's hand and take 2 cards of your choice. |
| Wholesaler (Pemborong) | Reveal 3 cards from the deck and keep every ingredient. |
| Last-Minute Order (Pesanan Akhir) | Draw 2 cards. |
| Mamak Uncle | Swap up to 2 of your cards for new ones. |
| *2.0:* Teh Tarik | Free to play, and gives you 1 extra action. |
| *2.0:* Food Critic (Pengkritik) | A rival's best open pack worth 2+ loses 1 point for good. |
| *2.0:* Food Delivery (Penghantaran) | Seals a clean pack so Flies, Fans, Critics and Customers can't touch it. |
| *2.0:* Rainy Day (Hari Hujan) | Every rival has 1 fewer action on their next turn. |

The in-game **Deck guide** lists every card and how many are in the deck.

### Special recipes (2.0 mode)

When you cook with all 5 basic ingredients, you can add special ingredients for bonus points. You get one recipe per pack. Mak Cik's shortcut never earns a bonus, and a Fly still makes the whole pack score 0.

| Recipe | Add to the 5 basics | Bonus |
| --- | --- | --- |
| Ayam Special | Ayam Goreng | +1 |
| Rendang Special | Rendang | +1 |
| Sambal Extra | Special Sambal | +1 |
| Nasi Lemak Royale | Ayam Goreng + Rendang | +2 |

## Features

- **Two modes.** Classic keeps the original rules exactly (target 5). 2.0 adds new action cards, special ingredients and bonus recipes (target 6).
- **Three difficulty levels.** On Easy, rivals take it slow and accept most trades. On Hard, they gang up on the leader and only take deals that clearly help them.
- **Rival personalities** on top of difficulty: Mak Cik Pro cooks fast, Pak Cik Strategist saves up for recipes, Si Licik steals and attacks, Uncle Lucky is unpredictable, and Sambal Queen always targets the leader.
- **Tournaments.** Play 3 rounds at different markets, scored 5/3/2/1 by finishing place, to become Night Market Champion.
- **Boss battles.** Take on famous hawkers with special powers, one on one. Beat one to unlock the next.
- **Progression.** Earn XP to level up and unlock card backs. Collect achievement badges and take on a daily challenge.
- **Card album.** Spend coins on card packs with Rare, Epic and Legendary designs. Rarity only changes how a card looks, never what it does.
- **My Stall.** Customise your stall with awnings, signboards, decorations and counters.
- **Built for touch.** Phones and tablets get a swipeable hand and a layout sized for small screens, and it plays well on a desktop too.
- **Sound effects, animations and an interactive tutorial**, which you can replay any time from How to play.

## Project layout

```
index.html            The whole game: HTML, CSS, JavaScript and SVG art in one file
docs/screenshots/     Images used in this README
```

The game has no dependencies, frameworks or build step. To change it, edit `index.html` and reload the page.
