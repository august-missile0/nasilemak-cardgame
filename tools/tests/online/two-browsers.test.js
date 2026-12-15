#!/usr/bin/env node
/* Online play in two real browsers on a local PeerJS server: hidden hands, the Officer asking the host
   for one hand (and forfeiting if the friend backs out or tries another move), the turn clock, the clock
   stopping while the host is paused, and a friend's turn ending when the clock runs out.
   Not run on GitHub (it needs a local PeerJS server). To run:
     cd tools/tests/online && npm i --no-save peer express@4 playwright
     node peer-server.js &                       # PeerJS on 127.0.0.1:9000
     (mkdir -p www && cd www && python3 -m http.server 8088) &
     node two-browsers.test.js [path/to/index.html]
   It writes a copy of the game to ./www (with the test hook and a changeable MP_TURN). */
const {chromium}=require("playwright");const fs=require("fs");
let src=fs.readFileSync(process.argv[2]||require("path").join(__dirname,"../../../index.html"),"utf8");src=src.replace("const MP_TURN=90;","let MP_TURN=90;");const cut=src.lastIndexOf("\n}\n");
const WWW=process.env.WWW||require("path").join(__dirname,"www");fs.mkdirSync(WWW,{recursive:true});fs.writeFileSync(WWW+"/index.html",src.slice(0,cut)+"\n;window.__ev=s=>eval(s);"+src.slice(cut));
const URL="http://127.0.0.1:8088/index.html?peer=127.0.0.1:9000";const R=[];const ok=(n,c,x)=>{R.push([c?"PASS":"FAIL",n,x||""]);console.log(c?"PASS":"FAIL",n,x||"")};
(async()=>{const b=await chromium.launch();const mk=async(name,w,h)=>{const ctx=await b.newContext({viewport:{width:w,height:h}});const pg=await ctx.newPage();const errs=[];pg.on("pageerror",e=>errs.push(e.message));pg.on("console",m=>{if(m.type()==="error"&&!/favicon/.test(m.text()))errs.push(m.text())});
 await pg.addInitScript(n=>{sessionStorage.setItem("nlProfile",JSON.stringify({name:n,g:"m"}));localStorage.setItem("nlTutorialDone","1");localStorage.setItem("nasiLemakSettings",JSON.stringify({speed:"fast",sound:false,music:false}))},name);
 await pg.goto(URL);await pg.waitForFunction(()=>window.__ev);return {pg,errs}};
const H=await mk("Hosty",1366,768),G=await mk("Guesty",390,844);const ev=(p,s)=>p.pg.evaluate(c=>__ev(c),s);const W=ms=>new Promise(r=>setTimeout(r,ms));
const until=async(p,s,ms=20000)=>{const t=Date.now();while(Date.now()-t<ms){if(await ev(p,s).catch(()=>false))return true;await W(200)}return false};
await ev(H,"NET.stalls=3;mpHostOpen()");await until(H,"!!NET.code");const code=await ev(H,"NET.code");
await ev(G,`mpJoin("${code}")`);await until(H,"NET.guests.length>0");
await ev(H,"tourShown=true;mpStart()");await until(G,"players.length===3");await W(1500);
// G3: hidden hands
const gv=JSON.parse(await ev(G,"JSON.stringify({mine:players[0].hand.map(c=>c.type),riv:players.slice(1).map(p=>p.hand.map(c=>c.type)),mk:market.slice(0,5).map(c=>c.type),mkN:market.length})"));
const hv=JSON.parse(await ev(H,"JSON.stringify({n:players.map(p=>p.hand.length),mk:market.length})"));
ok("guest sees own hand",gv.mine.length>0&&!gv.mine.includes("?"),gv.mine.join(","));
ok("guest sees rival hands only as hidden cards",gv.riv.every(h=>h.length&&h.every(t=>t==="?")),gv.riv.map(h=>h.length).join("/"));
ok("rival hand counts still right",JSON.stringify(gv.riv.map(h=>h.length))===JSON.stringify([hv.n[2],hv.n[0]]),JSON.stringify(hv.n));
ok("deck order hidden from guest",gv.mk.every(t=>t==="?")&&gv.mkN===hv.mk);
// get to guest's turn: host ends turn
const hostEnd=async()=>{await until(H,"current===0&&drawn&&!busy",30000);await ev(H,"endArm=true;$('chooseModal').hidden=true");await H.pg.click("#endBtn").catch(()=>{});await W(400);
 if(await ev(H,"!$('chooseModal').hidden"))await H.pg.evaluate(()=>{const d=[...document.querySelectorAll("#chooseModal button")].find(x=>/^Discard/.test(x.textContent.trim()));d&&d.click()})};
await ev(H,"MP_TURN=600");await hostEnd();
ok("guest turn starts",await until(G,"current===0&&drawn&&!busy",30000));
await W(2500);
const clk=await ev(G,"$('tsumT').textContent");ok("guest sees turn clock",/⏱\s*\d+:\d\d/.test(clk),clk);
const hclk=await ev(H,"$('tsumT').textContent");ok("host sees friend's clock",/⏱/.test(hclk),hclk);
// clock holds while host paused
await ev(H,"pauseGame()");await W(300);const a1=await ev(H,"MPCLK&&MPCLK.left");await W(2500);const a2=await ev(H,"MPCLK&&MPCLK.left");await ev(H,"resumeGame2()");
ok("clock stops while host paused",a1!=null&&Math.abs(a1-a2)<0.3,a1+" -> "+a2);
// Officer: put an Officer in guest's hand on the host
await ev(H,"(()=>{const g=NET.guests[0],p=players[g.seat];p.hand.push({id:'tOff1',type:'Officer'});p.hand.push({id:'tOff2',type:'Officer'});mpPush(true)})()");
await until(G,"players[0].hand.some(c=>c.id==='tOff1')");
const actsBefore=await ev(H,"players[NET.guests[0].seat]._acts");
await ev(G,"selId='tOff1';void human(playSelected)");await until(G,"!$('chooseModal').hidden");
// chooseFoe: pick host (first option)
await G.pg.evaluate(()=>document.querySelector("#chooseBody .opt").click());
ok("Officer shows target hand to guest",await until(G,"!$('chooseModal').hidden&&/Inspecting/.test($('chooseTitle').textContent)",15000));
const shownTypes=await G.pg.evaluate(()=>[...document.querySelectorAll("#chooseBody .opt, #chooseBody [data-v], #chooseBody button")].length);
const realHand=await ev(H,"players[0].hand.length");const html=await ev(G,"$('chooseBody').innerHTML");
ok("inspected hand is real cards, not hidden",!/>\?</.test(html)&&shownTypes>=Math.min(2,realHand),"items "+shownTypes+" host hand "+realHand);
const peekSet=await ev(H,"JSON.stringify(NET.guests[0].peek)");ok("host remembers the peek",peekSet!=="null",peekSet);
// cancel = forfeit
await ev(G,"$('chooseCancel').onclick()");await until(H,"players[NET.guests[0].seat]._acts<"+actsBefore,10000);await W(300);
const h1=JSON.parse(await ev(H,"JSON.stringify({acts:players[NET.guests[0].seat]._acts,off:players[NET.guests[0].seat].hand.filter(c=>c.type==='Officer').length,peek:NET.guests[0].peek,log:$('log').innerText.slice(-600)})"));
ok("cancel after peek uses Officer and 1 action",h1.acts===actsBefore-1&&h1.off===1&&h1.peek==null,JSON.stringify({b:actsBefore,a:h1.acts,off:h1.off}));
// cheat attempt: peek via raw message, then try a different move -> forfeit first
const pk=await ev(G,"mpReq({t:'peek',id:++NET.rid,seat:players[1].seat},8000).then(r=>JSON.stringify({ok:r&&r.ok,n:r&&r.hand&&r.hand.length,why:r&&r.why,cur:current,acts:actions}))");
ok("raw peek answered",JSON.parse(pk).ok===true,pk);
const before2=await ev(H,"players[NET.guests[0].seat]._acts");
await ev(G,"mpReq({t:'end',id:++NET.rid,discards:[]},4000)");await until(H,"players[NET.guests[0].seat].hand.filter(c=>c.type==='Officer').length===0",10000);
const h2=JSON.parse(await ev(H,"JSON.stringify({off:players[NET.guests[0].seat].hand.filter(c=>c.type==='Officer').length,log:[...document.querySelectorAll('#log *')].map(e=>e.textContent).slice(-8)})"));
ok("peek then other move forfeits Officer",h2.off===0,JSON.stringify(h2));
// confiscate 2 cards for real on the next guest turn
await until(H,"current===0&&drawn&&!busy",60000);await hostEnd();await until(G,"current===0&&drawn&&!busy",30000);
await ev(H,"(()=>{const g=NET.guests[0],p=players[g.seat];p.hand.push({id:'tOff3',type:'Officer'});mpPush(true)})()");await until(G,"players[0].hand.some(c=>c.id==='tOff3')");
const hostN0=await ev(H,"players[0].hand.length"),gN0=await ev(H,"players[NET.guests[0].seat].hand.length");
/* clear any pop-up first (a rival's trade offer or the hand limit) */
for(let i=0;i<20&&await ev(G,"!$('chooseModal').hidden");i++){await G.pg.evaluate(()=>{const b=[...document.querySelectorAll("#chooseModal button")];const d=b.find(x=>/^(Decline|Discard)/.test(x.textContent.trim()));if(d)d.click();else{const c=document.getElementById("chooseCancel");c&&c.click()}});await W(300)}
await ev(G,"selId='tOff3';void human(playSelected)");await until(G,"/Send the Officer/.test($('chooseTitle').textContent)&&!$('chooseModal').hidden");
await G.pg.evaluate(()=>{const o=[...document.querySelectorAll("#chooseBody .opt")].find(x=>/Hosty/.test(x.textContent));o.click()});
await until(G,"/Inspecting/.test($('chooseTitle').textContent)",15000);
await G.pg.evaluate(()=>{const b=document.querySelectorAll("#chooseBody .opt, #chooseBody .card, #chooseBody [data-v]");b[0].click();b[1].click()});
await W(300);await G.pg.evaluate(()=>{const k=[...document.querySelectorAll("#chooseActions button")].find(x=>x.id!=="chooseCancel");k&&k.click()});
await until(H,"players[0].hand.length==="+(hostN0-2),10000);
const hostN1=await ev(H,"players[0].hand.length"),gN1=await ev(H,"players[NET.guests[0].seat].hand.length");
ok("Officer confiscates 2 cards online",hostN1===hostN0-2&&gN1===gN0+1,`host ${hostN0}->${hostN1}, guest ${gN0}->${gN1}`);
/* end the friend's turn (the host applies the hand limit) */
await ev(G,"mpReq({t:'end',id:++NET.rid,discards:[]},4000)");await until(H,"current!==NET.guests[0].seat",15000);
// G2 timeout: next guest turn with a 4 s timer
await until(H,"current===0&&drawn&&!busy",60000);await ev(H,"MP_TURN=4");await hostEnd();
ok("guest turn 2 starts",await until(G,"current===0&&drawn",30000));
const tStart=Date.now();
ok("turn ends by itself when time runs out",await until(H,"current!==NET.guests[0].seat",20000),((Date.now()-tStart)/1000).toFixed(1)+"s");
const hl=await ev(H,"$('log').innerText");ok("log says ran out of time",/ran out of time/.test(hl));
await W(800);const gs=await ev(G,"JSON.stringify({cur:current,busy,clk:MPCLK})");ok("guest moved on",JSON.parse(gs).cur!==0,gs);
// game keeps going: host's next turn arrives
ok("game continues to host turn",await until(H,"current===0&&drawn",40000));
ok("no console errors host",H.errs.length===0,H.errs.join(" | ").slice(0,300));
ok("no console errors guest",G.errs.length===0,G.errs.join(" | ").slice(0,300));
console.log(R.filter(r=>r[0]==="PASS").length+"/"+R.length);await b.close();process.exit(R.some(r=>r[0]==="FAIL")?1:0)})().catch(e=>{console.error(e);process.exit(1)});
