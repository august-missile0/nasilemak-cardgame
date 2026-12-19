#!/usr/bin/env node
/* v2.5.1 checks: quiet-market length (8 rounds in 2.0, 5 in Classic), hidden hands in online
   state messages, and the online turn clock text. Run in the real game code.
   Usage: node tools/tests/quiet-market-online.test.js [path/to/index.html]
   Exits 0 when every case passes, 1 otherwise. Needs Playwright (npm i playwright).
   The full two-browser online test (Officer, timer running out) needs a local PeerJS server,
   so it is not run here: see tools/tests/README.md. */
const path = require("path"), fs = require("fs"), os = require("os");
const { chromium } = require("playwright");
const html = path.resolve(process.argv[2] || path.join(__dirname, "../../index.html"));
const src = fs.readFileSync(html, "utf8"), cut = src.lastIndexOf("\n}\n");
if (cut < 0 || src.indexOf("</script>", cut) < 0) throw new Error("could not find the end of the game script");
const file = path.join(os.tmpdir(), "nl-quiet-online-test-" + process.pid + ".html");
fs.writeFileSync(file, src.slice(0, cut) + "\n;window.__ev=s=>eval(s);" + src.slice(cut));

const PRE = `const quiet=()=>{},aquiet=async()=>{};try{localStorage.setItem("nlTutorialDone","1")}catch(e){}tourShown=true;S.sound=false;S.music=false;S.speed="off";saveGame=quiet;tapDeck=aquiet;
function table(mode,bots){S.mode=mode;S.bots=String(bots||1);S.events=false;restoreS();T=null;BOSSG=null;SV=CHM=CHL=null;gid++;setupTable();
 started=true;gameOver=false;busy=false;drawn=true;current=0;actions=3;render()}
let WON;const _f=finishGame;finishGame=function(w){WON=w===undefined?"none":w;gameOver=true};`;

const CASES = {
  quiet: `const r={};
    table("v2");STALE=6;r.v2at7=await staleTick();r.v2over7=gameOver;r.v2last=/Last orders|Quiet market/.test($("log").innerText);
    r.v2at8=await staleTick();r.v2over8=gameOver;r.guideV2=document.querySelector(".staleN").textContent;
    table("classic");STALE=3;r.clAt4=await staleTick();r.clOver4=gameOver;r.clAt5=await staleTick();r.clOver5=gameOver;r.guideCl=document.querySelector(".staleN").textContent;
    table("v2");r.noneYet=await staleTick();r.staleNull=STALE;return r`,
  snap: `table("v2",2);players.forEach((p,i)=>p.hand=["Rice","Egg","Fly"].slice(0,i+1).map(t=>mk(t)));
    const s=mpSnap(1),full=mpSnap();const r={mine:s.players[1].hand.map(c=>c.type),others:[s.players[0].hand.map(c=>c.type),s.players[2].hand.map(c=>c.type)],
     mkt:s.market.every(c=>c.type==="?")&&s.market.length===market.length,fullOk:full.players[2].hand.every(c=>c.type!=="?"),live:players[0].hand[0].type};
    gameOver=true;r.atEnd=mpSnap(1).players[0].hand.map(c=>c.type);gameOver=false;return r`,
  clock: `table("v2",1);const r={};NET.inGame=true;
    MPCLK={seat:0,end:Date.now()+75000,hold:false,left:75};r.long=mpClockTxt();
    MPCLK={seat:0,end:Date.now()+12000,hold:false,left:12};r.low=mpClockTxt();
    MPCLK={seat:1,end:Date.now()+50000,hold:false,left:50};r.other=mpClockTxt();
    MPCLK={seat:0,end:Date.now()-99999,hold:true,left:40};r.held=mpClockTxt();
    MPCLK=null;NET.inGame=false;r.off=mpClockTxt();return r`,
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
    if (k === "quiet") {
      check("2.0: market still open after 7 quiet rounds, with a last-orders warning", r.v2at7 === false && r.v2over7 === false && r.v2last, r);
      check("2.0: market closes after 8 quiet rounds", r.v2at8 === true && r.v2over8 === true, r);
      check("Classic: still closes after 5 quiet rounds", r.clAt4 === false && r.clOver4 === false && r.clAt5 === true && r.clOver5 === true, r);
      check("no quiet-round count before the first cook", r.noneYet === false && r.staleNull === null, r);
      check("How to Play shows 8 rounds in 2.0 and 5 in Classic", r.guideV2 === "8" && r.guideCl === "5", r);
    }
    if (k === "snap") {
      check("online: a friend's update carries their own hand", JSON.stringify(r.mine) === '["Rice","Egg"]', r);
      check("online: other hands are sent only as hidden cards of the right count", JSON.stringify(r.others) === '[["?"],["?","?","?"]]', r);
      check("online: the deck order is hidden too", r.mkt, r);
      check("online: the host's own table is untouched", r.fullOk && r.live === "Rice", r);
      check("online: hands are shown once the game is over", JSON.stringify(r.atEnd) === '["Rice"]', r);
    }
    if (k === "clock") {
      check("turn clock shows minutes and seconds", /⏱ 1:1[45]/.test(r.long) && !/low/.test(r.long), r);
      check("turn clock turns red in the last 15 seconds", /⏱ 1[12]s/.test(r.low) && /low/.test(r.low), r);
      check("turn clock is only shown for the player whose turn it is", r.other === "", r);
      check("turn clock stays still while held", /⏱ 40s/.test(r.held), r);
      check("no clock outside online games", r.off === "", r);
    }
    check(k + ": no page errors", errs.length === 0, errs);
    await page.close();
  }
  await browser.close(); fs.unlinkSync(file);
  if (fails) { console.log(fails + " check(s) failed"); process.exit(1) }
  console.log("All quiet-market and online checks passed");
})().catch(e => { console.error(e); process.exit(1) });
