#!/usr/bin/env node
/* Kitchen Shield must come down when its owner's next turn starts, for every kind of seat:
   you (the host), a local AI rival, and an online room-code guest.
   Usage: node tools/tests/shield-turn-start.test.js [path/to/index.html]
   Exits 0 when every case passes, 1 otherwise. Needs Playwright (npm i playwright). */
const path = require("path"), fs = require("fs"), os = require("os");
const { chromium } = require("playwright");
const html = path.resolve(process.argv[2] || path.join(__dirname, "../../index.html"));

// the game's script is one big block, so the test hook has to sit inside it to reach the game's functions
const src = fs.readFileSync(html, "utf8"), cut = src.lastIndexOf("\n}\n");
if (cut < 0 || src.indexOf("</script>", cut) < 0) throw new Error("could not find the end of the game script");
const file = path.join(os.tmpdir(), "nl-shield-test-" + process.pid + ".html");
fs.writeFileSync(file, src.slice(0, cut) + "\n;window.__ev=s=>eval(s);" + src.slice(cut));

/* Runs one round inside the page: seat 1 (the seat under test) has a raised shield,
   then the host's real nextTurns() loop hands the turn to seat 1 and back to you.
   kind: "ai" (local rival), "guest" (online room-code guest on the host), "you" (shield on your own stall). */
const ROUND = kind => `(async()=>{
  const quiet=()=>{},aquiet=async()=>{};
  render=quiet;setStatus=quiet;shout=quiet;banner=aquiet;saveGame=quiet;Sfx.play=quiet;S.speed="off";S.sound=false;S.music=false;
  try{botWait=aquiet}catch(e){}
  S.mode="v2";S.bots="1";T=null;BOSSG=null;gid++;setupTable();started=true;gameOver=false;busy=false;
  for(let r=0;r<5;r++)for(const p of players){refill();const c=market.pop();if(c)p.hand.push(c)}
  const me=players[0],rv=players[1],seen={};
  NET.role=null;NET.inGame=false;NET.guests=[];
  if(${JSON.stringify(kind)}==="guest"){NET.role="host";NET.inGame=true;rv.remote=true;rv.aiNow=false;NET.guests=[{seat:1,name:rv.name,gone:false}];
    mpRemoteTurn=async p=>{seen.guestShieldAtTurn=!!p.shield;seen.remotePath=true}}   /* the guest's phone would play here */
  else{const _bt=botTurn;botTurn=async p=>{seen.aiShieldAtTurn=!!p.shield;seen.botPath=true;p.hand.length=0;actions=0}} /* an AI that passes */
  beginHumanTurn=async()=>{seen.youShieldAtTurn=!!me.shield;seen.backToYou=true};
  if(${JSON.stringify(kind)}==="you")me.shield=true;else rv.shield=true;
  current=${JSON.stringify(kind)}==="you"?1:0;
  await Promise.race([nextTurns(),new Promise(r=>setTimeout(r,8000))]);
  NET.role=null;NET.inGame=false;
  return {seen,rivalShield:!!rv.shield,youShield:!!me.shield,log:document.getElementById("log").innerText.split("\\n").filter(l=>/Kitchen Shield/.test(l))}
})()`;

(async () => {
  const browser = await chromium.launch();
  let fails = 0;
  const check = (name, ok, info) => { console.log((ok ? "PASS " : "FAIL ") + name + (ok ? "" : "  " + JSON.stringify(info))); if (!ok) fails++ };
  for (const kind of ["ai", "guest", "you"]) {
    const page = await browser.newPage();
    const errs = []; page.on("pageerror", e => errs.push(e.message));
    await page.goto("file://" + file);
    await page.waitForFunction(() => typeof window.__ev === "function");
    const r = await page.evaluate(code => window.__ev(code), ROUND(kind));
    if (kind === "ai") check("local AI: shield is down when its turn starts", r.seen.botPath && r.seen.aiShieldAtTurn === false && !r.rivalShield, r);
    if (kind === "guest") {
      check("online guest: turn goes through the remote path", r.seen.remotePath === true, r);
      check("online guest: shield is down when their turn starts", r.seen.guestShieldAtTurn === false && !r.rivalShield, r);
      check("online guest: everyone sees 'Kitchen Shield comes down' in the log", r.log.some(l => /comes down/.test(l)), r);
    }
    if (kind === "you") check("host (you): shield is down when your turn starts", r.seen.backToYou && r.seen.youShieldAtTurn === false && !r.youShield, r);
    check(kind + ": no page errors", errs.length === 0, errs);
    await page.close();
  }
  await browser.close();
  fs.unlinkSync(file);
  console.log(fails ? `${fails} check(s) failed` : "All Kitchen Shield turn-start checks passed");
  process.exit(fails ? 1 : 0);
})();
