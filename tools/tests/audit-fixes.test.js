#!/usr/bin/env node
/* Bugs found in the full game audit of 14 Dec 2026, each checked in the real game code.
   Usage: node tools/tests/audit-fixes.test.js [path/to/index.html]
   Exits 0 when every case passes, 1 otherwise. Needs Playwright (npm i playwright). */
const path = require("path"), fs = require("fs"), os = require("os");
const { chromium } = require("playwright");
const html = path.resolve(process.argv[2] || path.join(__dirname, "../../index.html"));
const src = fs.readFileSync(html, "utf8"), cut = src.lastIndexOf("\n}\n");
if (cut < 0 || src.indexOf("</script>", cut) < 0) throw new Error("could not find the end of the game script");
const file = path.join(os.tmpdir(), "nl-audit-test-" + process.pid + ".html");
fs.writeFileSync(file, src.slice(0, cut) + "\n;window.__ev=s=>eval(s);" + src.slice(cut));

/* shared set-up inside the page: no animations or sound, pop-ups answered by the test */
const PRE = `const quiet=()=>{},aquiet=async()=>{};try{localStorage.setItem("nlTutorialDone","1")}catch(e){}tourShown=true;S.speed="off";S.sound=false;S.music=false;saveGame=quiet;tapDeck=aquiet;
let ANS=[];choose=function(){return Promise.resolve(ANS.length?ANS.shift():null)};
function table(o){S.mode="v2";S.bots=String(o.bots||1);S.events=false;restoreS();T=null;BOSSG=null;SV=CHM=CHL=null;gid++;setupTable();
 started=true;gameOver=false;busy=false;drawn=true;current=0;actions=3;
 players.forEach((p,i)=>{p.hand=(o.hands[i]||[]).map(t=>mk(t));p.packs=(o.packs&&o.packs[i]||[]).map(x=>Object.assign({points:1,bonus:0,fly:false},x))});render()}
const sel=t=>{selId=players[0].hand.find(x=>x.type===t).id;render()};
const line=()=>document.getElementById("tsumT").textContent;`;

const CASES = {
  /* AUD-1: the game-over message said "with 1 points" and "a tie at 1 points" */
  grammar: `table({bots:1,hands:[[],[]],packs:[[{points:1}],[]]});finishGame(players[0]);const one=document.getElementById("status").textContent;
    table({bots:1,hands:[[],[]],packs:[[{points:1}],[{points:1}]]});finishGame();const tie=document.getElementById("status").textContent;
    table({bots:1,hands:[[],[]],packs:[[{points:2},{points:1}],[]]});finishGame(players[0]);const three=document.getElementById("status").textContent;
    return {one,tie,three}`,
  /* AUD-2 and AUD-4: turn line counts the real number of actions; a Rainy Day still costs 1 action in the 2-action challenges */
  actions: `const r={};
    table({bots:1,hands:[[],[]]});MODE_SKIP=EVT_SKIP=STALE_SKIP=true;players[0].rain=1;await beginHumanTurn();r.rainyNormal=[actions,line()];
    S.play="challenge";ANS=[0];await prePlay();started=true;gameOver=false;r.chl=CHL&&CHL.id;
    MODE_SKIP=EVT_SKIP=STALE_SKIP=true;players[0].rain=0;await beginHumanTurn();r.dry=[actions,line()];
    MODE_SKIP=EVT_SKIP=STALE_SKIP=true;players[0].rain=1;await beginHumanTurn();r.wet=[actions,line()];
    restoreS();CHL=null;return r`,
  /* AUD-3: Supplier and Rainy Day can't be wasted when every rival is behind a Kitchen Shield */
  shield: `const r={};table({bots:2,hands:[["Supplier","Rainy Day","Thief"],["Rice"],["Rice"]]});players[1].shield=players[2].shield=true;
    r.can=["Supplier","Rainy Day","Thief"].map(t=>canPlay(players[0],t));r.why=whyNot["Rainy Day"];
    sel("Rainy Day");await human(playSelected);sel("Supplier");ANS=["Rice"];await human(playSelected);
    r.after={actions,hand:players[0].hand.map(c=>c.type).join(","),rain:players.map(p=>p.rain||0),mine:players[0].hand.filter(c=>c.type==="Rice").length};
    players[2].shield=false;r.canOne=["Supplier","Rainy Day"].map(t=>canPlay(players[0],t));
    /* the host refuses the same moves from an online friend */
    players[2].shield=true;const p=players[1];p.hand=[mk("Rainy Day"),mk("Supplier")];players[0].shield=true;
    r.host=[mpCheck(p,"execRain",[p.hand[0]]),mpCheck(p,"execSupplier",[p.hand[1],"Rice"])];
    players[0].shield=false;r.hostOk=[mpCheck(p,"execRain",[p.hand[0]]),mpCheck(p,"execSupplier",[p.hand[1],"Rice"])];return r`,
  /* AUD-5: How to play matches the build and is split into short pages */
  guide: `const R=document.querySelector(".modal.rules");return {pages:[...R.querySelectorAll(".rpage")].map(p=>(p.querySelector("h3")||{}).textContent),
    details:R.querySelectorAll("details.rmore").length,text:R.textContent,critic:HELP["Food Critic"]}`,
};

(async () => {
  const browser = await chromium.launch();
  let fails = 0;
  const check = (name, ok, info) => { console.log((ok ? "PASS " : "FAIL ") + name + (ok ? "" : "  " + JSON.stringify(info))); if (!ok) fails++ };
  for (const [k, body] of Object.entries(CASES)) {
    const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
    const errs = []; page.on("pageerror", e => errs.push(e.message));
    await page.goto("file://" + file);
    await page.waitForFunction(() => typeof window.__ev === "function");
    const r = await page.evaluate(code => window.__ev(code), "(async()=>{" + PRE + body + "})()");
    if (k === "grammar") {
      check("game over: 'You win with 1 point!' (not '1 points')", /with 1 point!/.test(r.one), r);
      check("game over: 'It's a tie at 1 point!'", /tie at 1 point!/.test(r.tie), r);
      check("game over: plural stays for 3 points", /with 3 points!/.test(r.three), r);
    }
    if (k === "actions") {
      check("Rainy Day turn shows '2 of 2 actions left'", r.rainyNormal[0] === 2 && r.rainyNormal[1] === "2 of 2 actions left", r);
      check("Rainy Season challenge: dry turn has 2 actions, shown as 2 of 2", r.chl === "rain" && r.dry[0] === 2 && r.dry[1] === "2 of 2 actions left", r);
      check("Rainy Season challenge: a Rainy Day leaves 1 action", r.wet[0] === 1 && r.wet[1] === "1 of 1 action left", r);
    }
    if (k === "shield") {
      check("all rivals shielded: Supplier, Rainy Day and Thief can't be played", r.can.every(x => x === false), r);
      check("the disabled card says why", /Kitchen Shield/.test(r.why), r);
      check("trying anyway keeps the cards and the action", r.after.actions === 3 && /Supplier/.test(r.after.hand) && /Rainy Day/.test(r.after.hand) && r.after.rain.every(x => !x), r);
      check("one rival unshielded: both can be played again", r.canOne.every(x => x === true), r);
      check("online: host refuses them from a friend when every rival is shielded", r.host.every(x => /Kitchen Shield/.test(x || "")), r);
      check("online: host allows them when a rival is open", r.hostOk.every(x => x === null), r);
    }
    if (k === "guide") {
      const want = ["Getting started", "Your turn", "How to cook", "Attack and defence cards", "Ingredients and other cards", "Trading and market events", "Winning the game", "Game modes", "Helpful tips"];
      check("How to play has the 9 pages in order", JSON.stringify(r.pages) === JSON.stringify(want), r.pages);
      check("advanced rules, card details and mode details sit in 3 expandable sections", r.details === 3, r.details);
      check("guide: Fly lands on the rival's best open pack", /Lands on a rival's best open pack/.test(r.text), "");
      check("guide: Mak Cik shortcut in Classic takes a 1 or 2 point pack", /Classic rules\.<?\/?b?>? ?There are no recipes|top pack of the Nasi Lemak pile, worth 1 or 2 points/.test(r.text), "");
      check("guide: saving after every move", /save themselves after every move/.test(r.text), "");
      check("card help: Food Critic review can be washed off", /Coconut Water/.test(r.critic), r.critic);
    }
    check(k + ": no page errors", errs.length === 0, errs);
    await page.close();
  }
  await browser.close();
  fs.unlinkSync(file);
  console.log(fails ? `${fails} check(s) failed` : "All audit fix checks passed");
  process.exit(fails ? 1 : 0);
})();
