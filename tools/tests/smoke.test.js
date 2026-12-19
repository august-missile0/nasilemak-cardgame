#!/usr/bin/env node
/* Smoke test: plays whole games of index.html in headless Chromium through the real screens,
   the way a player would, and fails on any script error or a game that gets stuck.
   Your stall is played by an autopilot (the game's own rival AI picks your moves, then the
   real End Turn button is pressed); pop-ups such as the hand-limit discard are answered.

   Usage: node tools/tests/smoke.test.js [path/to/index.html] [--only name,name] [--headed]
   Exits 0 when every scenario passes, 1 otherwise. Needs Playwright (npm i playwright). */
const path = require("path"), fs = require("fs"), http = require("http");
const { chromium } = require("playwright");
const args = process.argv.slice(2);
const html = path.resolve(args.find(a => a.endsWith(".html")) || path.join(__dirname, "../../index.html"));
const ONLY = (() => { const i = args.indexOf("--only"); return i >= 0 ? args[i + 1].split(",") : null })();

// the game's script is one big block, so the test hook has to sit inside it to reach the game's functions
const src = fs.readFileSync(html, "utf8"), cut = src.lastIndexOf("\n}\n");
if (cut < 0 || src.indexOf("</script>", cut) < 0) throw new Error("could not find the end of the game script");
const page0 = src.slice(0, cut) + "\n;window.__ev=s=>eval(s);" + src.slice(cut);
/* served from a local http server, not file://: in headless Chromium, localStorage on file:// sometimes
   comes back empty after a reload, which made the save-and-resume scenario fail about 1 run in 3 */
const server = http.createServer((q, r) => { r.writeHead(200, { "content-type": "text/html; charset=utf-8" }); r.end(page0) });
let URL = "";

const PHONE = { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true };
const LAPTOP = { viewport: { width: 1366, height: 768 } };
/* each scenario: starting settings, screen size, and what to do */
const SCENARIOS = [
  { name: "quick-2.0-1-rival-easy", set: { mode: "v2", play: "quick", bots: "1", difficulty: "easy" }, dev: LAPTOP },
  { name: "quick-2.0-3-rivals-hard-phone", set: { mode: "v2", play: "quick", bots: "3", difficulty: "hard" }, dev: PHONE },
  { name: "quick-classic-2-rivals", set: { mode: "classic", play: "quick", bots: "2", difficulty: "normal" }, dev: LAPTOP },
  { name: "tournament-3-rounds", set: { mode: "v2", play: "tour", bots: "2", difficulty: "normal" }, dev: LAPTOP, games: 3 },
  { name: "boss-battle", set: { mode: "v2", play: "boss", bots: "1", difficulty: "normal" }, dev: PHONE },
  { name: "survival-nights", set: { mode: "v2", play: "survival", bots: "1", difficulty: "normal" }, dev: PHONE, games: 3, untilLost: true },
  { name: "championship-8-rounds", set: { mode: "v2", play: "champ", bots: "2", difficulty: "normal" }, dev: LAPTOP },
  { name: "challenge-rainy-season", set: { mode: "v2", play: "challenge", bots: "3", difficulty: "normal" }, dev: PHONE },
  { name: "save-and-resume", set: { mode: "v2", play: "quick", bots: "2", difficulty: "normal" }, dev: PHONE, resumeAfter: 3 },
];

const TURN_LIMIT = 200;     // your turns per game before we call it stuck (the market closes long before this)
const STALL_MS = 30000;     // no change in the game for this long = stuck

async function run(sc, browser) {
  const ctx = await browser.newContext(sc.dev);
  await ctx.route(/^https?:\/\/(?!127\.0\.0\.1[:/])/, r => r.abort()); // the game must work offline
  await ctx.addInitScript(set => {
    if (sessionStorage.getItem("smokeInit")) return; // keep the save across the reload in the resume scenario
    sessionStorage.setItem("smokeInit", "1");
    localStorage.clear();
    localStorage.setItem("nasiLemakSettings", JSON.stringify(Object.assign({ sound: false, music: false, volume: 0, speed: "off" }, set)));
    localStorage.setItem("nlTutorialDone", "1");
  }, sc.set);
  const pg = await ctx.newPage(), errors = [];
  pg.on("pageerror", e => errors.push("page error: " + e.message));
  pg.on("console", m => { if (m.type() === "error" && !/net::ERR_FAILED|Failed to load resource/.test(m.text())) errors.push("console error: " + m.text()) });
  const ev = s => pg.evaluate(s => window.__ev(s), s);
  const click = sel => pg.click(sel, { force: true, timeout: 5000 });
  const state = () => ev(`({started,gameOver,current,busy,drawn,actions,me:players[0]?{hand:players[0].hand.length,score:score(players[0])}:null,
    choose:!$("chooseModal").hidden,end:!$("endModal").hidden,start:!$("startModal").hidden,round:typeof RND!=="undefined"?RND:0,log:$("log").children.length})`);

  async function openStall() {
    await pg.goto(URL);
    await pg.waitForFunction(() => window.__ev);
    await click("#wizStart");
    await pg.fill("#pName", "Tester");
    await click(".gbtn");
    await click("#wizNext2");
    await click("#startBtn");
  }

  /* answer whatever the choose pop-up asks: the confirm button if there is one (the suggestion is pre-picked), else the first option */
  const answerChoose = () => ev(`(()=>{const m=$("chooseModal"),bs=[...m.querySelectorAll("button")].filter(b=>!b.hidden&&!b.disabled&&b.id!=="chooseCancel"&&b.offsetParent);
    const ok=bs.find(b=>!b.classList.contains("opt"));(ok||bs[0]||$("chooseCancel")).click();return true})()`);

  /* plays until this game ends; your turns use the rival AI's own plan for your stall */
  async function playGame(stopAfterTurns) {
    let turns = 0, acts = 0, lastSig = "", lastChange = Date.now(), lastTurnRound = -1;
    while (true) {
      if (errors.length) return { ok: false };
      const s = await state();
      const sig = JSON.stringify(s);
      if (sig !== lastSig) { lastSig = sig; lastChange = Date.now() }
      else if (Date.now() - lastChange > STALL_MS) throw new Error("game stuck: " + sig);
      if (s.end || s.gameOver) { if (s.end) return { ok: true, turns, acts }; await pg.waitForTimeout(50); continue }
      if (s.choose) { await answerChoose(); await pg.waitForTimeout(30); continue }
      if (s.started && s.current === 0 && !s.busy && s.drawn) {
        if (s.actions > 0) {
          const acted = await ev(`(()=>{const me=players[0];let x=null;try{x=botPlan(me)}catch(e){console.error("botPlan for your stall failed: "+e.message)}
            if(!x)return false;human(async()=>{await runPlan(me,x);return true});return true})()`);
          if (acted) { acts++; await pg.waitForTimeout(20); continue }
        }
        if (stopAfterTurns && turns >= stopAfterTurns) return { ok: true, turns, acts, stopped: true };
        await ev(`$("endBtn").click()`); // pressed twice if it asks "you can still cook"
        await pg.waitForTimeout(20);
        await ev(`if(endArm)$("endBtn").click()`);
        if (++turns > TURN_LIMIT) throw new Error("game never ended after " + TURN_LIMIT + " of your turns");
        continue;
      }
      await pg.waitForTimeout(25);
    }
  }

  const notes = [];
  try {
    await openStall();
    if (sc.resumeAfter) {
      const r = await playGame(sc.resumeAfter);
      const before = await ev(`({score:players.map(score),hands:players.map(p=>p.hand.length),packs:players.map(p=>p.packs.length),round:RND,market:market.length})`);
      await pg.reload();
      await pg.waitForFunction(() => window.__ev);
      await pg.waitForTimeout(300);
      if (!(await ev(`!!savedGame()`))) throw new Error("no saved game after " + r.turns + " turns");
      await click("#resumeBtn");
      await pg.waitForFunction(() => window.__ev("started&&current===0&&!busy"), null, { timeout: 15000 });
      const after = await ev(`({score:players.map(score),hands:players.map(p=>p.hand.length),packs:players.map(p=>p.packs.length),round:RND,market:market.length})`);
      for (const k of ["score", "packs", "round"]) if (JSON.stringify(before[k]) !== JSON.stringify(after[k])) throw new Error(`resumed game differs in ${k}: ${JSON.stringify(before[k])} before, ${JSON.stringify(after[k])} after`);
      notes.push(`resumed after ${r.turns} turns with the same scores ${JSON.stringify(after.score)}`);
    }
    const games = sc.games || 1;
    for (let g = 1; g <= games; g++) {
      const r = await playGame();
      if (!r.ok) break;
      const res = await ev(`({score:players.map(score),title:$("endTitle").textContent,again:$("againBtn").textContent})`);
      const why = await ev(`[...$("log").children].slice(0,3).map(d=>d.textContent).join(" | ")`);
      notes.push(`game ${g}: ${r.turns} turns, ${r.acts} of your actions, scores ${JSON.stringify(res.score)}, "${res.title}". Last log: ${why}`);
      if (g < games) {
        if (sc.untilLost && !/Next (round|night)/.test(res.again)) { notes.push("run over: " + res.title); break }
        if (!/Next (round|night)/.test(res.again)) throw new Error(`expected a "Next round" button after game ${g}, got "${res.again}"`);
        await click("#againBtn");
        await pg.waitForFunction(() => window.__ev("started&&!gameOver"), null, { timeout: 15000 });
      }
    }
  } catch (e) { errors.push(e.message.split("\n")[0]) }
  await ctx.close();
  return { errors, notes };
}

(async () => {
  await new Promise(r => server.listen(0, "127.0.0.1", r));
  URL = `http://127.0.0.1:${server.address().port}/`;
  const browser = await chromium.launch({ headless: !args.includes("--headed") });
  let fails = 0;
  for (const sc of SCENARIOS) {
    if (ONLY && !ONLY.includes(sc.name)) continue;
    const t0 = Date.now(), { errors, notes } = await run(sc, browser), sec = ((Date.now() - t0) / 1000).toFixed(1);
    if (errors.length) { fails++; console.log(`FAIL ${sc.name} (${sec}s)`); [...new Set(errors)].slice(0, 8).forEach(e => console.log("     " + e)) }
    else console.log(`PASS ${sc.name} (${sec}s)`);
    notes.forEach(n => console.log("     " + n));
  }
  await browser.close();
  server.close();
  console.log(fails ? `${fails} scenario(s) failed` : "All smoke scenarios passed");
  process.exit(fails ? 1 : 0);
})();
