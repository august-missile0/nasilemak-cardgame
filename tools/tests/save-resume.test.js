#!/usr/bin/env node
/* Save and resume edge cases (PR for the Dec 14 save/resume review):
   - a Tournament or Survival run survives closing the app on the results screen between rounds
   - starting a new game asks before it deletes a saved game
   - a damaged or unknown save is removed instead of offering a Continue button that can't work
   - closing the app while a market event is announced brings back the same event
   - a mid-turn save comes back exactly as it was
   - closing the app part-way through a rival's move: Continue plays the same move, without drawing again
   Usage: node tools/tests/save-resume.test.js [path/to/index.html]
   Exits 0 when every check passes, 1 otherwise. Needs Playwright (npm i playwright). */
const path = require("path"), fs = require("fs"), os = require("os"), http = require("http");
const { chromium } = require("playwright");
const html = path.resolve(process.argv[2] || path.join(__dirname, "../../index.html"));

// the game's script is one big block, so the test hook has to sit inside it to reach the game's functions
const src = fs.readFileSync(html, "utf8"), cut = src.lastIndexOf("\n}\n");
if (cut < 0 || src.indexOf("</script>", cut) < 0) throw new Error("could not find the end of the game script");
const page0 = src.slice(0, cut) + "\n;window.__ev=s=>eval(s);" + src.slice(cut);
// localStorage on file:// is unreliable across reloads in headless Chromium, so serve the page over http
const server = http.createServer((q, r) => { r.writeHead(200, { "content-type": "text/html; charset=utf-8" }); r.end(page0) });

let fails = 0;
const check = (name, ok, info) => { console.log((ok ? "PASS " : "FAIL ") + name + (ok || info === undefined ? "" : "  " + JSON.stringify(info).slice(0, 400))); if (!ok) fails++ };
const SNAP = `JSON.stringify({GM,current,actions,RND,ROUND,EVT,STALE,T,SV,market:market.map(c=>c.id),discard:discard.map(c=>c.id),nasi:nasi.length,
 players:players.map(p=>({name:p.name,hand:p.hand.map(c=>c.id),packs:p.packs,shield:!!p.shield,cstreak:p.cstreak||0}))})`;

(async () => {
  await new Promise(r => server.listen(0, "127.0.0.1", r));
  const URL = `http://127.0.0.1:${server.address().port}/`;
  const browser = await chromium.launch();

  /* each case gets its own browser profile; settings: no animations, no sound */
  async function fresh(settings = {}, profile = true) {
    const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 } });
    await ctx.route(/^https?:\/\/(?!127\.0\.0\.1)/, r => r.abort());
    await ctx.addInitScript(([st, profile]) => {
      if (localStorage.getItem("__seeded")) return;
      localStorage.setItem("__seeded", "1");
      localStorage.setItem("nasiLemakSettings", JSON.stringify(Object.assign({ speed: "off", sound: false, music: false, mode: "v2", events: true, difficulty: "easy", bots: "1", play: "quick" }, st)));
      localStorage.setItem("nlTutorialDone", "1");
      if (profile) sessionStorage.setItem("nlProfile", JSON.stringify({ name: "Tester", g: "m" }));
    }, [settings, profile]);
    return { ctx, page: await open(ctx) };
  }
  async function open(ctx) {
    const page = await ctx.newPage();
    page.errs = [];
    page.on("pageerror", e => page.errs.push(e.message));
    page.on("console", m => { if (m.type() === "error") page.errs.push("console.error: " + m.text()) });
    await page.goto(URL);
    await page.waitForFunction(() => typeof window.__ev === "function");
    return page;
  }
  const ev = (page, s) => page.evaluate(s => window.__ev(s), s);
  const idle = page => page.waitForFunction(() => window.__ev("started&&!gameOver&&current===0&&!busy&&drawn&&!thinking&&$('chooseModal').hidden"), null, { timeout: 60000, polling: 50 });
  const start = async page => { await ev(page, `(()=>{const w=$("wizStart");if(w)w.click();$("startBtn").click()})()`); await idle(page) };
  const save = page => ev(page, `localStorage.getItem("nlSave")`).then(s => s && JSON.parse(s));
  // answers a rival's trade offer, the hand-limit discard or any other pop-up with its first choice(s)
  const autoAnswer = page => ev(page, `(()=>{if(window.__auto)return;window.__auto=setInterval(()=>{const m=$("chooseModal");if(m.hidden)return;
    const ok=m.querySelector("#chooseActions .extra");if(ok){for(const b of m.querySelectorAll("[data-v]")){if(!ok.disabled)break;if(b.getAttribute("aria-pressed")!=="true")b.click()}if(!ok.disabled)ok.click();return}
    const o=m.querySelector(".opt");if(o)o.click();else $("chooseCancel").click()},150)})()`);
  const continueShown = page => ev(page, `!!$("resumeBtn")&&!$("resumeBox").hidden`);

  // ---- 1 and 2: Tournament / Survival, close the app on the results screen, open it again ----
  for (const play of ["tour", "survival"]) {
    const { ctx, page } = await fresh({ play }, true);
    await start(page);
    await ev(page, "finishGame(players[0])");
    await page.waitForFunction(() => window.__ev(`!$("endModal").hidden`), null, { timeout: 15000 });
    const before = JSON.parse(await ev(page, `JSON.stringify({T,SV,rivals:players.slice(1).map(p=>p.name),label:$("againBtn").textContent})`));
    const sv = await save(page);
    check(`${play}: results screen keeps the run saved`, !!(sv && sv.between), sv);
    await page.close();
    // a new tab has no profile in sessionStorage, like reopening the app
    const p2 = await open(ctx);
    await ev(p2, `sessionStorage.removeItem("nlProfile")`);
    await p2.reload(); await p2.waitForFunction(() => typeof window.__ev === "function");
    const box = await ev(p2, `$("resumeBox").textContent`);
    check(`${play}: Continue is offered after reopening`, await continueShown(p2) && /is next/.test(box), box);
    await ev(p2, `$("resumeBtn").click()`); await idle(p2);
    const after = JSON.parse(await ev(p2, `JSON.stringify({T,SV,me:players[0].name,rivals:players.slice(1).map(p=>p.name),scores:players.map(score)})`));
    if (play === "tour") {
      check("tour: Continue starts round 2 with the same rivals and scoreboard",
        after.T && after.T.round === before.T.round + 1 && JSON.stringify(after.T.pts) === JSON.stringify(before.T.pts) && JSON.stringify(after.rivals) === JSON.stringify(before.rivals), { before, after });
    } else {
      check("survival: Continue starts the next night", after.SV && after.SV.alive && after.SV.night === before.SV.night && after.rivals.length === after.SV.n, { before, after });
    }
    check(`${play}: your stall name comes back`, after.me === "Tester", after.me);
    check(`${play}: no page errors`, page.errs.length + p2.errs.length === 0, [...page.errs, ...p2.errs]);
    await ctx.close();
  }

  // ---- 3: a lost Tournament round or a finished Survival run leaves no save ----
  {
    const { ctx, page } = await fresh({ play: "survival" });
    await start(page);
    await ev(page, "finishGame(players[1])");
    await page.waitForTimeout(300);
    check("survival: losing the night clears the save", !(await save(page)));
    await ctx.close();
  }

  // ---- 4: starting a new game asks first ----
  {
    const { ctx, page } = await fresh();
    await start(page);
    await page.reload(); await page.waitForFunction(() => typeof window.__ev === "function");
    const kept = await save(page);
    await ev(page, `(()=>{$("wizStart").click();$("startBtn").click()})()`);
    await page.waitForFunction(() => window.__ev(`!$("chooseModal").hidden`), null, { timeout: 5000 });
    check("new game: asks before replacing a saved game", /Replace your saved game/.test(await ev(page, `$("chooseTitle").textContent`)));
    await ev(page, `$("chooseCancel").click()`); await page.waitForTimeout(200);
    const s1 = await save(page);
    check("new game: Cancel keeps the save and doesn't start", s1 && s1.saved === kept.saved && !(await ev(page, "started")));
    await ev(page, `$("startBtn").click()`);
    await page.waitForFunction(() => window.__ev(`!$("chooseModal").hidden`), null, { timeout: 5000 });
    await ev(page, `document.querySelectorAll("#chooseModal .opt")[0].click()`); await idle(page);
    check("new game: 'Continue saved game' resumes it", JSON.stringify(await ev(page, "players[0].hand.map(c=>c.id)")) === JSON.stringify(kept.players[0].hand.map(c => c.id)));
    await page.reload(); await page.waitForFunction(() => typeof window.__ev === "function");
    await ev(page, `(()=>{$("wizStart").click();$("startBtn").click()})()`);
    await page.waitForFunction(() => window.__ev(`!$("chooseModal").hidden`), null, { timeout: 5000 });
    await ev(page, `document.querySelectorAll("#chooseModal .opt")[1].click()`); await idle(page);
    const s2 = await save(page);
    check("new game: 'Start a new game' replaces the save", s2 && s2.saved !== kept.saved && (await ev(page, "score(players[0])")) === 0);
    check("new game: no page errors", page.errs.length === 0, page.errs);
    await ctx.close();
  }

  // ---- 5: damaged saves ----
  {
    const { ctx, page } = await fresh();
    await start(page);
    await ev(page, "saveGame(true)");
    const real = await save(page);
    await ctx.close();
    const mk = f => { const s = JSON.parse(JSON.stringify(real)); f(s); return JSON.stringify(s) };
    const bad = {
      "not JSON": "{oops", "no players": mk(s => { s.players = [] }), "no market": mk(s => { delete s.market }), "no summary": mk(s => { delete s.summary }),
      "a missing player": mk(s => { s.players[1] = null }), "a hand missing": mk(s => { delete s.players[0].hand }), "unknown rules": mk(s => { s.GM = "v9" }),
      "bad action count": mk(s => { s.mid = { actions: -5 } }), "tournament without venues": mk(s => { s.T = { round: 2, max: 3, mode: "v2" } }),
      "unknown event": mk(s => { s.ev.EVT = { id: "gone", left: 1 } }),
    };
    for (const [name, val] of Object.entries(bad)) {
      const { ctx, page } = await fresh();
      await page.evaluate(v => localStorage.setItem("nlSave", v), val);
      await page.reload(); await page.waitForFunction(() => typeof window.__ev === "function", null, { timeout: 10000 }).catch(() => {});
      const loaded = await page.evaluate(() => typeof window.__ev === "function");
      check(`damaged save (${name}): page loads, no Continue, save removed`, loaded && !(await continueShown(page)) && !(await save(page)) && page.errs.length === 0, page.errs);
      await ctx.close();
    }
    // a failure part-way through loading: the save is removed and the player is told
    const { ctx: c2, page: p2 } = await fresh();
    await p2.evaluate(v => localStorage.setItem("nlSave", v), JSON.stringify(real));
    await p2.reload(); await p2.waitForFunction(() => typeof window.__ev === "function");
    await ev(p2, `(()=>{const _b=banner;banner=function(){banner=_b;throw new Error("test failure")};$("resumeBtn").click()})()`);
    await p2.waitForFunction(() => window.__ev(`!$("chooseModal").hidden`), null, { timeout: 5000 }).catch(() => {});
    check("resume that fails part-way: save removed and the player is told",
      !(await save(p2)) && /couldn't be opened/.test(await ev(p2, `$("chooseTitle").textContent`)) && !(await ev(p2, `$("startModal").hidden`)));
    await c2.close();
  }

  // ---- 6: closing while an event is announced brings back the same event; 7: mid-turn round trip ----
  {
    const { ctx, page } = await fresh({ bots: "2" });
    await start(page);
    for (let k = 0; k < 3; k++) {
      // as if the last rival just finished: the next thing to happen is your turn, which opens a new event
      await ev(page, `(()=>{EVT=null;nextEvt=ROUND+1;saveGame({after:players.length-1})})()`);
      const sv = await save(page);
      // reloading a game in progress saves it again on the way out, so put this save back once the start screen is up
      await page.reload(); await page.waitForFunction(() => typeof window.__ev === "function");
      await page.evaluate(v => localStorage.setItem("nlSave", v), JSON.stringify(sv));
      await ev(page, `(savedGame.cache=undefined,syncResume(),$("resumeBtn").click())`); await idle(page);
      const got = JSON.parse(await ev(page, "JSON.stringify(EVT)"));
      check(`event ${k + 1}: the announced event is the saved one (${sv.ev.next && sv.ev.next.id})`, got && sv.ev.next && got.id === sv.ev.next.id && got.ing === sv.ev.next.ing && got.rec === sv.ev.next.rec, { saved: sv.ev.next, got });
    }
    await ev(page, `(()=>{const me=players[0];me.shield=true;me.cstreak=2;me.packs.push({points:1,bonus:0,recipe:null,fly:false,leaf:true});actions=2;saveGame(true)})()`);
    const A = await ev(page, SNAP);
    await page.reload(); await page.waitForFunction(() => typeof window.__ev === "function");
    await ev(page, `$("resumeBtn").click()`); await idle(page);
    check("mid-turn: table, hands, shield, streak and banana leaf come back exactly", A === await ev(page, SNAP));
    check("events and mid-turn: no page errors", page.errs.length === 0, page.errs);
    await ctx.close();
  }

  // ---- 8: closing the app part-way through a rival's move: the same move is played after Continue ----
  {
    const { ctx, page } = await fresh({ bots: "2", difficulty: "normal" });
    await start(page);
    let tried = 0, done = 0;
    while (done < 3 && tried < 12) {
      tried++;
      await autoAnswer(page);
      await idle(page);
      // hold the first real rival move mid-way, as if the app were closed during its animation
      await ev(page, `(()=>{window.__held=null;const _r=runPlan;runPlan=function(p,x){if(!p.human&&!window.__held){window.__held={i:players.indexOf(p),a:x.a,c:x.c&&x.c.id,t:x.t?players.indexOf(x.t):null,hand:p.hand.length};return new Promise(()=>{})}return _r.apply(this,arguments)};endArm=true;$("endBtn").click()})()`);
      // a round where no rival makes a move just comes back to you
      const held = await page.waitForFunction(() => window.__held || window.__ev("gameOver||(current===0&&drawn&&!busy)"), null, { timeout: 30000 }).then(() => page.evaluate(() => window.__held))
        .catch(async e => { throw new Error("rival turn did not come round: " + await ev(page, `JSON.stringify({current,busy,drawn,thinking,actions,dialog:$("chooseModal").hidden?null:$("chooseTitle").textContent,status:$("status").textContent,hand:players[0].hand.length})`)) });
      if (!held) { if (await ev(page, "gameOver")) break; continue }
      const sv = await save(page);
      await page.reload(); await page.waitForFunction(() => typeof window.__ev === "function");
      await page.evaluate(v => localStorage.setItem("nlSave", v), JSON.stringify(sv));
      await ev(page, `(()=>{window.__first=null;window.__draws=0;const _d=drawCards;drawCards=function(p,n){if(!p.human&&!window.__first)window.__draws++;return _d.apply(this,arguments)};
        const _r=runPlan;runPlan=function(p,x){if(!window.__first)window.__first={i:players.indexOf(p),a:x.a,c:x.c&&x.c.id,t:x.t?players.indexOf(x.t):null,hand:p.hand.length};return _r.apply(this,arguments)};
        savedGame.cache=undefined;syncResume();$("resumeBtn").click()})()`);
      await autoAnswer(page);
      await page.waitForFunction(() => window.__first || window.__ev("gameOver||(current===0&&drawn)"), null, { timeout: 30000 });
      const first = await page.evaluate(() => window.__first), draws = await page.evaluate(() => window.__draws);
      check(`rival move ${++done}: saved before it plays and replayed unchanged (${held.a})`, sv.bot && sv.bot.plan && JSON.stringify(first) === JSON.stringify(held), { held, first, saved: sv.bot });
      check(`rival move ${done}: the rival doesn't draw again`, draws === 0, draws);
      if (await ev(page, "gameOver")) break;
    }
    check("rival moves: at least one checked", done > 0, tried);
    check("rival moves: no page errors", page.errs.length === 0, page.errs);
    await ctx.close();
  }

  await browser.close(); server.close();
  console.log(fails ? `${fails} check(s) failed` : "All save and resume checks passed");
  process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1) });
