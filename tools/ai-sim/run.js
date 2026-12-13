#!/usr/bin/env node
/* Headless AI win-rate simulator for the Nasi Lemak card game.
   Usage: node tools/ai-sim/run.js [path/to/index.html] [--games N] [--workers W] [--out results.json]
   Runs the game's real AI code in headless Chromium, with every seat played by a bot. */
const path = require("path"), fs = require("fs");
const { chromium } = require("playwright");
const args = process.argv.slice(2);
const opt = (k, d) => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : d };
const html = path.resolve(args.find(a => a.endsWith(".html")) || path.join(__dirname, "../../index.html"));
const TUNE = opt("--tune", null) ? JSON.parse(opt("--tune")) : {};
const GAMES = +opt("--games", 300), WORKERS = +opt("--workers", 4), OUT = opt("--out", null), ONLY = opt("--only", null);
const PERS = ["makcik", "strat", "licik", "lucky", "queen"];
const DIFFS = ["easy", "normal", "hard"];
const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1));[a[i], a[j]] = [a[j], a[i]] } return a };

/* experiments: each yields game configs, and a key per seat to tally under */
const EXP = {
  // a fixed reference player (seat 0, moves first like the human) against rivals of one difficulty
  ref: () => { const out = []; for (const n of [2, 3, 4]) for (const d of DIFFS) out.push({ cell: `ref|${n}|${d}`, make: () => { const ps = shuffle(PERS.slice()); return { n, diff: ["ref", ...Array(n - 1).fill(d)], pers: [null, ...ps.slice(0, n - 1)], keys: ["ref", ...ps.slice(0, n - 1).map(x => d + ":" + x)] } } }); return out },
  // personalities against each other, same difficulty, seats shuffled
  pers: () => { const out = []; for (const n of [3, 4]) for (const d of DIFFS) out.push({ cell: `pers|${n}|${d}`, make: () => { const ps = shuffle(PERS.slice()).slice(0, n); return { n, diff: Array(n).fill(d), pers: ps, keys: ps } } }); return out },
  // tuning: seat 0 plays personality "var" (set with --tune '{"pw":{"var":{...}}}') against plain rivals of the same difficulty
  var: () => [2, 4].map(n => ({ cell: `var|${n}`, make: () => ({ n, diff: Array(n).fill(opt("--vdiff", "hard")), pers: ["var", ...Array(n - 1).fill(null)], keys: ["var", ...Array(n - 1).fill("base")] }) })),
  // difficulty head-to-head: 2 stalls, no personality, then 3 stalls one of each difficulty
  ladder: () => {
    const out = [];
    for (const [a, b] of [["easy", "normal"], ["normal", "hard"], ["easy", "hard"]]) out.push({ cell: `h2h|${a}-${b}`, make: () => { const s = Math.random() < .5 ? [a, b] : [b, a]; return { n: 2, diff: s, pers: [null, null], keys: s } } });
    out.push({ cell: `mix3|pers`, make: () => { const s = shuffle(DIFFS.slice()), ps = shuffle(PERS.slice()).slice(0, 3); return { n: 3, diff: s, pers: ps, keys: s } } });
    return out
  },
};

(async () => {
  const MATCH = opt("--match", null);
  const cells = Object.entries(EXP).filter(([k]) => ONLY ? ONLY.split(",").includes(k) : k !== "var").flatMap(([, f]) => f()).filter(c => !MATCH || new RegExp(MATCH).test(c.cell));
  const jobs = []; for (const c of cells) for (let g = 0; g < GAMES; g++) jobs.push(c);
  shuffle(jobs);
  const res = {}; // cell -> {games, rounds, closed, pile, ties, keys:{k:{n,w}}}
  const browser = await chromium.launch();
  const driver = fs.readFileSync(path.join(__dirname, "driver.js"), "utf8");
  // the game's script is one big block, so the driver must run inside it to reach the game's functions
  const src = fs.readFileSync(html, "utf8"), cut = src.lastIndexOf("\n}\n");
  if (cut < 0 || src.indexOf("</script>", cut) < 0) throw new Error("could not find the end of the game script");
  const simFile = path.join(require("os").tmpdir(), "nl-sim-" + process.pid + ".html");
  fs.writeFileSync(simFile, src.slice(0, cut) + "\n;" + driver + src.slice(cut));
  const t0 = Date.now(); let done = 0, errs = 0;
  async function worker() {
    const ctx = await browser.newContext();
    await ctx.route(/^https?:/, r => r.abort());
    await ctx.addInitScript(() => {
      // un-clamped zero-delay timers so simulated games are not throttled to 4 ms per wait
      const ch = new MessageChannel(), q = []; ch.port1.onmessage = () => { const f = q.shift(); f && f() };
      const st = window.setTimeout.bind(window);
      window.setTimeout = (f, ms, ...a) => { if (!(ms > 0) && typeof f === "function") { q.push(() => f(...a)); ch.port2.postMessage(0); return 0 } return st(f, ms, ...a) };
      localStorage.setItem("nasiLemakSettings", JSON.stringify({ speed: "off", sound: false, music: false, mode: "v2", events: true }));
      localStorage.setItem("nlTutorialDone", "1");
    });
    const page = await ctx.newPage();
    page.on("pageerror", e => { errs++; if (errs < 5) console.error("pageerror:", e.message) });
    await page.goto("file://" + simFile);
    while (jobs.length) {
      const c = jobs.pop(); const cfg = c.make();
      let r;
      try { r = await page.evaluate(cfg => SIM_GAME(cfg), { n: cfg.n, diff: cfg.diff, pers: cfg.pers, mode: opt("--mode", "v2"), aiq: TUNE.aiq, pw: TUNE.pw, ai: TUNE.ai }) } catch (e) { errs++; if (errs < 5) console.error(e.message); continue }
      const R = res[c.cell] || (res[c.cell] = { games: 0, rounds: 0, closed: 0, pile: 0, ties: 0, keys: {} });
      R.games++; R.rounds += r.rounds; R.closed += r.closed ? 1 : 0; R.pile += r.pileOut ? 1 : 0; R.ties += r.nWin > 1 ? 1 : 0;
      cfg.keys.forEach((k, i) => { const K = R.keys[k] || (R.keys[k] = { n: 0, w: 0, pts: 0 }); K.n++; K.w += r.win[i] ? 1 / r.nWin : 0; K.pts += r.sc[i]; const A = K.acts || (K.acts = {}); for (const a in r.acts[i]) A[a] = (A[a] || 0) + r.acts[i][a]; K.recipes = (K.recipes || 0) + (r.st[i].recipes || 0); K.cooks = (K.cooks || 0) + (r.st[i].cooks || 0) });
      if (++done % 200 === 0) process.stderr.write(`${done} games, ${((Date.now() - t0) / 1000).toFixed(0)}s\n`);
    }
    await ctx.close();
  }
  await Promise.all([...Array(WORKERS)].map(worker));
  await browser.close();
  const secs = (Date.now() - t0) / 1000;
  const lines = [`# ${path.basename(html)}: ${done} games in ${secs.toFixed(0)}s, ${errs} errors`];
  for (const c of cells) {
    const R = res[c.cell]; if (!R) continue;
    const ks = Object.entries(R.keys).sort((a, b) => (b[0] === "ref") - (a[0] === "ref") || b[1].w / b[1].n - a[1].w / a[1].n).map(([k, v]) => `${k} ${(100 * v.w / v.n).toFixed(1)}% (${(v.pts / v.n).toFixed(2)}pt)`);
    lines.push(`${c.cell.padEnd(16)} n=${R.games} rounds=${(R.rounds / R.games).toFixed(1)} closed=${(100 * R.closed / R.games).toFixed(0)}% pileOut=${(100 * R.pile / R.games).toFixed(0)}% ties=${(100 * R.ties / R.games).toFixed(0)}% | ${ks.join(" · ")}`);
  }
  // play-style profile per personality (from the pers experiment): share of all moves
  const prof = {};
  for (const c of cells) if (c.cell.startsWith("pers|")) for (const [k0, v] of Object.entries(res[c.cell] ? res[c.cell].keys : {})) { const k = c.cell.split("|")[2] + ":" + k0; const P = prof[k] || (prof[k] = { n: 0, cooks: 0, recipes: 0, acts: {} }); P.n += v.n; P.cooks += v.cooks; P.recipes += v.recipes; for (const a in v.acts) P.acts[a] = (P.acts[a] || 0) + v.acts[a] }
  if (Object.keys(prof).length) {
    lines.push("", "personality profile: cooks/game · special-recipe share of cooks · cooks at once when able · turns spent holding a cook · steal as first move (per turn) · attacks aimed at the leader when there was a choice · Officer cards that rob the victim of a needed card · random picks");
    for (const [k, P] of Object.entries(prof).sort()) { const A = P.acts, r = (a, b) => (100 * (A[a] || 0) / Math.max(1, typeof b === "string" ? (A[b] || 0) : b)).toFixed(0) + "%";
      lines.push(`${k.padEnd(13)} cooks ${(P.cooks / P.n).toFixed(2)} · special ${(100 * P.recipes / Math.max(1, P.cooks)).toFixed(0)}% · cook-now ${r("cookedFirst", "couldCookFirst")} · hold ${r("holdTurn", "turns")} · steal-first ${r("stealFirst", "turns")} · on-leader ${r("atkLeader", "atkChoice")} · officer-deny ${r("offDeny", "offCards")} · disrupt/game ${(((A.thief || 0) + (A.off || 0) + (A.supp || 0) + (A.hungry || 0) + (A.fly || 0) + (A.critic || 0) + (A.rain || 0) + (A.fan || 0)) / P.n).toFixed(2)} · random ${r("luckyPick", "all")}`) } }
  console.log(lines.join("\n"));
  if (OUT) fs.writeFileSync(OUT, JSON.stringify({ html: path.basename(html), games: done, secs, errs, res }, null, 1));
})();
