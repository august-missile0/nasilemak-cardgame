#!/usr/bin/env node
/* v2.5 streamlining and screen-size checks, run in the real game code.
   Usage: node tools/tests/streamline.test.js [path/to/index.html]
   Exits 0 when every case passes, 1 otherwise. Needs Playwright (npm i playwright). */
const path = require("path"), fs = require("fs"), os = require("os");
const { chromium } = require("playwright");
const html = path.resolve(process.argv[2] || path.join(__dirname, "../../index.html"));
const src = fs.readFileSync(html, "utf8"), cut = src.lastIndexOf("\n}\n");
if (cut < 0 || src.indexOf("</script>", cut) < 0) throw new Error("could not find the end of the game script");
const file = path.join(os.tmpdir(), "nl-streamline-test-" + process.pid + ".html");
fs.writeFileSync(file, src.slice(0, cut) + "\n;window.__ev=s=>eval(s);" + src.slice(cut));

const PRE = `const quiet=()=>{},aquiet=async()=>{};try{localStorage.setItem("nlTutorialDone","1")}catch(e){}tourShown=true;S.sound=false;S.music=false;saveGame=quiet;tapDeck=aquiet;
let ASKED=0;const _ch=choose;choose=function(){ASKED++;return Promise.resolve(null)};
function table(o){S.mode="v2";S.bots=String(o.bots||1);S.events=false;restoreS();T=null;BOSSG=null;SV=CHM=CHL=null;gid++;setupTable();
 started=true;gameOver=false;busy=false;drawn=true;current=0;actions=3;
 players.forEach((p,i)=>{p.hand=(o.hands[i]||[]).map(t=>mk(t));p.packs=(o.packs&&o.packs[i]||[]).map(x=>Object.assign({points:1,bonus:0,fly:false},x))});render()}
const sel=t=>{selId=players[0].hand.find(x=>x.type===t).id;render()};`;

const CASES = {
  /* one possible target: the Fly goes straight there; two targets: you are asked */
  target: `S.speed="off";const r={};
    table({bots:1,hands:[["Fly"],[]],packs:[[],[{points:2}]]});sel("Fly");await human(playSelected);r.one={asked:ASKED,fly:players[1].packs[0].fly};
    ASKED=0;table({bots:2,hands:[["Fly"],[],[]],packs:[[],[{points:2}],[{points:1}]]});sel("Fly");await human(playSelected);r.two={asked:ASKED,hand:players[0].hand.length};return r`,
  /* Faster stays on for later rival turns; your own turn keeps normal speed; a new game resets it */
  faster: `S.speed="normal";table({bots:1,hands:[[],[]]});current=1;render();endAt=0;$("endBtn").click();const r={pressed:hurry&&hurryG};
    hurry=false;current=0;MODE_SKIP=EVT_SKIP=STALE_SKIP=true;await beginHumanTurn();r.ownTurn=hurry;
    r.rivalTurn=hurryG;table({bots:1,hands:[[],[]]});r.newGame=hurryG;return r`,
  /* the second showing of a card animation is shorter, and tapping skips it */
  cutin: `S.speed="normal";table({bots:1,hands:[[],[]]});const t=async()=>{const a=performance.now();await cutIn(players[0],"Fly");return performance.now()-a};
    const first=await t(),second=await t();const p=cutIn(players[0],"Teh Tarik");await new Promise(r=>setTimeout(r,120));const a=performance.now();
    $("cutin").dispatchEvent(new PointerEvent("pointerdown"));await p;return {first,second,skip:performance.now()-a,hidden:$("cutin").hidden}`,
  /* no "Your turn" pop-up repeating the turn banner; a Rainy Day message still shows */
  toasts: `S.speed="off";table({bots:1,hands:[[],[]]});MODE_SKIP=EVT_SKIP=STALE_SKIP=true;await beginHumanTurn();const t=document.querySelector(".stoast");const dry=t.classList.contains("on");
    players[0].rain=1;MODE_SKIP=EVT_SKIP=STALE_SKIP=true;await beginHumanTurn();await new Promise(r=>setTimeout(r,450));
    const hr=$("handSec").getBoundingClientRect(),tr=t.getBoundingClientRect();return {dry,wet:t.classList.contains("on"),text:t.textContent,aboveHand:tr.bottom<=hr.top+1}`,
  /* keyboard: E ends the turn (asking first when you could still cook, like the button) */
  keys: `S.speed="off";table({bots:1,hands:[["Rice"],[]]});document.querySelectorAll(".overlay").forEach(o=>o.hidden=true);let ended=0;const _n=nextTurns;nextTurns=async function(){ended++};
    document.dispatchEvent(new KeyboardEvent("keydown",{key:"e"}));await new Promise(r=>setTimeout(r,300));return {ended,current}`,
};

const ROT = async (browser, w, h) => {
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, screen: { width: w, height: h }, hasTouch: true, isMobile: w < 700 });
  const page = await ctx.newPage();
  await page.addInitScript(([w, h]) => { const o = { type: h > w ? "portrait-primary" : "landscape-primary", angle: 0, addEventListener() {}, lock: () => Promise.resolve() }; Object.defineProperty(screen, "orientation", { get: () => o }) }, [w, h]);
  await page.goto("file://" + file); await page.waitForFunction(() => typeof window.__ev === "function");
  const r = await page.evaluate(() => { const g = document.getElementById("rotGate"); return { gate: !!g && getComputedStyle(g).display !== "none", docW: document.documentElement.scrollWidth, vw: innerWidth } });
  await ctx.close(); return r;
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
    if (k === "target") {
      check("one rival with a clean pack: Fly goes straight there, no question", r.one.asked === 0 && r.one.fly === true, r);
      check("two possible rivals: you are still asked which one", r.two.asked === 1 && r.two.hand === 1, r);
    }
    if (k === "faster") {
      check("Faster during a rival turn speeds the rivals up", r.pressed === true, r);
      check("your own turn keeps normal speed", r.ownTurn === false, r);
      check("Faster stays on for later rival turns", r.rivalTurn === true, r);
      check("a new game starts at normal speed again", r.newGame === false, r);
    }
    if (k === "cutin") {
      check("a card's animation is shorter the second time", r.second < r.first * 0.8, r);
      check("tapping a card animation skips it", r.skip < 250 && r.hidden, r);
    }
    if (k === "toasts") {
      check("no 'Your turn' pop-up on a normal turn", r.dry === false, r);
      check("a Rainy Day turn still explains the lost action", r.wet && /Rainy Day/.test(r.text), r);
      check("pop-up messages sit above your hand, clear of the rival stalls", r.aboveHand, r);
    }
    if (k === "keys") check("keyboard E ends your turn", r.ended === 1 && r.current === 0, r);
    check(k + ": no page errors", errs.length === 0, errs);
    await page.close();
  }
  /* turn-upright screen: phones only, tablets work both ways; no sideways scroll on a narrow phone */
  const ph = await ROT(browser, 844, 390), tl = await ROT(browser, 1024, 768), tp = await ROT(browser, 768, 1024), np = await ROT(browser, 360, 800);
  check("phone held sideways shows the turn-upright screen", ph.gate, ph);
  check("tablet in landscape plays normally", !tl.gate, tl);
  check("tablet upright plays normally", !tp.gate, tp);
  check("360 px phone start screen has no sideways scroll", !np.gate && np.docW === 360 && np.vw === 360, np);
  /* laptop 1366x768: rival stalls keep the same two-row shape when they get packs */
  {
    const page = await browser.newPage({ viewport: { width: 1366, height: 768 } });
    await page.goto("file://" + file); await page.waitForFunction(() => typeof window.__ev === "function");
    const r = await page.evaluate(code => window.__ev(code), `(async()=>{${PRE}S.speed="off";table({bots:3,hands:[[],[],[],[]]});
      const h=()=>[...document.querySelectorAll(".rivals .stall")].map(s=>Math.round(s.getBoundingClientRect().height));const before=h();
      players[2].packs=[1,2,3].map(()=>({points:2,bonus:0,fly:false}));players[1].packs=[{points:1,bonus:0,fly:false}];render();await new Promise(r=>setTimeout(r,200));
      const after=h();return {before,after,top:document.documentElement.scrollHeight}})()`);
    const all = [...r.before, ...r.after];
    check("laptop: rival stalls keep one shape when packs arrive", Math.max(...all) - Math.min(...all) <= 2 && r.before[0] > 60, r);
    check("laptop: board still fits the screen", r.top === 768, r);
    await page.close();
  }
  await browser.close(); fs.unlinkSync(file);
  console.log(fails ? `${fails} check(s) failed` : "All streamline checks passed");
  process.exit(fails ? 1 : 0);
})();
