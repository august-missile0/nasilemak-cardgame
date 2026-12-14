#!/usr/bin/env node
/* Hot streak (2.0 mode): a full Classic Nasi Lemak cooked straight after another full Classic scores +1,
   however many turns pass in between. Any other dish, or Mak Cik's shortcut, ends the streak.
   Usage: node tools/tests/hot-streak.test.js [path/to/index.html]
   Exits 0 when every check passes, 1 otherwise. Needs Playwright (npm i playwright). */
const path = require("path"), fs = require("fs"), os = require("os");
const { chromium } = require("playwright");
const html = path.resolve(process.argv[2] || path.join(__dirname, "../../index.html"));

// the game's script is one big block, so the test hook has to sit inside it to reach the game's functions
const src = fs.readFileSync(html, "utf8"), cut = src.lastIndexOf("\n}\n");
if (cut < 0 || src.indexOf("</script>", cut) < 0) throw new Error("could not find the end of the game script");
const file = path.join(os.tmpdir(), "nl-streak-test-" + process.pid + ".html");
fs.writeFileSync(file, src.slice(0, cut) + "\n;window.__ev=s=>eval(s);" + src.slice(cut));

const RUN = `(async()=>{
  const quiet=()=>{},aquiet=async()=>{};
  render=quiet;setStatus=quiet;shout=quiet;banner=aquiet;saveGame=quiet;Sfx.play=quiet;floatText=quiet;
  try{sparks=aquiet}catch(e){}try{flyTo=aquiet}catch(e){}try{botWait=aquiet}catch(e){}
  S.speed="off";S.sound=false;S.music=false;S.events=false;S.mode="v2";S.bots="1";T=null;BOSSG=null;gid++;setupTable();started=true;gameOver=false;busy=false;
  const p=players[1],out={};
  const give=t=>{let i=market.findIndex(c=>c.type===t),c;if(i>=0)c=market.splice(i,1)[0];else{i=nasi.findIndex(c=>c.type===t);c=i>=0?nasi.splice(i,1)[0]:{...market[0],type:t,id:"t"+Math.random()}}p.hand.push(c)};
  const cook=async(pick,label)=>{const o=cookOptions(p).find(pick);if(!o){out[label]={missing:true,opts:cookOptions(p).map(x=>x.rec.id+(x.shortcut?"*":""))};return}
    const s0=score(p);out[label+"Offered"]=o.pts;p._cookOpt=o;await execCook(p,[],null,null);out[label]=score(p)-s0;out[label+"Streak"]=p.cstreak||0};
  const classic=async label=>{p.hand.length=0;ING.forEach(give);await cook(o=>o.rec.id==="classic"&&!o.shortcut,label)};
  const turnEnd=async()=>{await endOfTurn(p)};
  await classic("first");                 // starts the streak, no bonus
  await turnEnd();await turnEnd();await turnEnd();   // three turns with no cooking: the streak must survive
  await classic("second");                // +1 bonus
  await turnEnd();
  await classic("third");                 // +1 again
  const other=RECIPES.find(r=>r.id!=="classic"&&r.id!=="royale");
  p.hand.length=0;recNeed(other).forEach(give);await cook(o=>o.rec.id===other.id,"other");
  await classic("afterOther");            // streak was broken: no bonus
  out.otherName=other.id;
  return out})()`;

(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage();
  const errs = []; page.on("pageerror", e => errs.push(e.message));
  await page.goto("file://" + file);
  await page.waitForFunction(() => typeof window.__ev === "function");
  const r = await page.evaluate(code => window.__ev(code), RUN);
  let fails = 0;
  const check = (name, ok) => { console.log((ok ? "PASS " : "FAIL ") + name); if (!ok) fails++ };
  check("first full Classic scores its base point and starts a streak", r.first === 1 && r.firstStreak === 1);
  check("turns without cooking keep the streak", r.secondOffered === 2);
  check("next full Classic scores +1 (2 points)", r.second === 2 && r.secondStreak === 2);
  check("a third Classic in a row scores +1 again", r.third === 2 && r.thirdStreak === 3);
  check("cooking another dish ends the streak (" + r.otherName + ")", r.otherStreak === 0);
  check("a Classic after another dish scores no bonus", r.afterOther === 1 && r.afterOtherStreak === 1);
  check("no page errors", errs.length === 0);
  if (fails) console.log(JSON.stringify(r), errs);
  await browser.close();
  fs.unlinkSync(file);
  console.log(fails ? `${fails} check(s) failed` : "All hot streak checks passed");
  process.exit(fails ? 1 : 0);
})();
