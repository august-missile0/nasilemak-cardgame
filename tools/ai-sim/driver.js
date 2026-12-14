/* In-page driver for headless AI simulations. Injected into index.html by run.js.
   Every seat is played by the game's own AI code (botTurn → botPlan → runPlan),
   with animations, sounds and drawing switched off so thousands of games run quickly. */
(() => {
  const noop = () => {};
  const anoop = async () => {};
  // cosmetic functions: global function bindings, so reassigning them reaches every caller
  render = noop; window.SIM_LOG = []; log = s => { if (window.SIM_TRACE) SIM_LOG.push(s) }; setStatus = noop; shout = noop; emote = noop; robbed = noop;
  banner = anoop; eventBanner = anoop; flyTo = anoop; flyBug = anoop; swatAt = anoop;
  floatText = noop; confetti = noop; dealIn = noop; sigPop = noop; saveGame = noop;
  try { sparks = anoop } catch (e) {}
  try { cutIn = anoop } catch (e) {}
  try { syncRain = noop } catch (e) {}
  try { Sfx.play = noop } catch (e) {}
  S.speed = "off"; S.sound = false; S.music = false; S.events = true; S.mode = "v2"; S.play = "quick";

  let WIN = null;
  { const _fg = finishGame; finishGame = function (w = null) { if (!gameOver) WIN = w; return _fg(w) } }

  // tally the decisions each seat makes, to profile how each personality plays
  const inc = (p, k, n = 1) => { p.acts[k] = (p.acts[k] || 0) + n };
  { const _bt = botTurn; botTurn = async function (p) { p._first = true; const r = await _bt(p); if (p.acts && p._hold) inc(p, "holdTurn"); if (p.acts) inc(p, "turns"); return r } }
  { const _rp = runPlan; runPlan = async function (p, x) {
      if (x && p.acts) {
        inc(p, "all"); inc(p, x.a);
        if (x.a === "cook" && p._cookOpt) { if (p._cookOpt.pts >= 2) inc(p, "cookBig"); if (p._cookOpt.shortcut) inc(p, "cookMak") }
        if (p._first && cookOptions(p).length) { inc(p, "couldCookFirst"); if (x.a === "cook") inc(p, "cookedFirst") }
        if (x._sig === "lucky") inc(p, "luckyPick");
        if (x.t && ["fly", "fan", "hungry", "critic"].includes(x.a)) { const ts = others(p).filter(q => clean(q).length), sc = ts.map(score);
          if (ts.length >= 2 && Math.max(...sc) > Math.min(...sc)) { inc(p, "atkChoice"); if (score(x.t) === Math.max(...sc)) inc(p, "atkLeader") } }
        if (x.a === "off" && x.cards) { inc(p, "offCards", x.cards.length); inc(p, "offDeny", x.cards.filter(c => (ING.includes(c.type) && count(x.t, c.type) === 1) || SPECIAL.includes(c.type)).length) }
        if (["thief", "off", "supp", "hungry"].includes(x.a) && p._first) inc(p, "stealFirst");
      }
      if (p) p._first = false;
      return _rp(p, x) } }
  /* Reference player: a fixed, sensible "casual human" that never changes between builds.
     It always cooks its best recipe at once, defends its packs, and aims attacks at the leader. */
  const lead = p => others(p).sort((a, b) => score(b) - score(a))[0];
  function refPlan(p) {
    const os = cookOptions(p);
    if (os.length) { p._cookOpt = os[0]; return { a: "cook", types: os[0].uses, mak: null } }
    const f = t => find(p, t), L = lead(p);
    if (f("Teh Tarik")) return { a: "teh", c: f("Teh Tarik") };
    const fk = bestFly(p);
    if (fk >= 0 && f("Fly Swatter")) return { a: "swat", c: f("Fly Swatter"), k: fk };
    if (fk >= 0 && f("Fan") && L && clean(L).length) return { a: "fan", c: f("Fan"), k: fk, t: L, k2: bestClean(L) };
    const tgt = others(p).filter(q => clean(q).length).sort((a, b) => score(b) - score(a))[0];
    if (f("Fly") && tgt && score(tgt) > 0) return { a: "fly", c: f("Fly"), t: tgt, k: bestClean(tgt) };
    if (f("Hungry Customer") && tgt && cheapK(tgt) >= 0) return { a: "hungry", c: f("Hungry Customer"), t: tgt, k: cheapK(tgt) };
    const ct = others(p).filter(q => criticK(q) >= 0).sort((a, b) => score(b) - score(a))[0];
    if (f("Food Critic") && ct) return { a: "critic", c: f("Food Critic"), t: ct, k: criticK(ct) };
    if (f("Food Delivery")) { const k = bestClean(p); if (k >= 0 && pv(p.packs[k]) >= 2) return { a: "deliv", c: f("Food Delivery"), k } }
    const more = market.length + discard.length > 0;
    if (f("Wholesaler") && more) return { a: "whole", c: f("Wholesaler") };
    if (f("Last-Minute Order") && more && p.hand.length <= 8) return { a: "last", c: f("Last-Minute Order") };
    if (f("Thief") && others(p).some(q => q.hand.length)) return { a: "thief", c: f("Thief") };
    const lack = ING.filter(t => !count(p, t));
    if (f("Supplier")) { const cs = (lack.length ? lack : ING).map(t => [t, others(p).reduce((n, q) => n + count(q, t), 0)]).sort((a, b) => b[1] - a[1]); if (cs[0][1]) return { a: "supp", c: f("Supplier"), type: cs[0][0] } }
    if (f("Officer")) { const ts = others(p).filter(q => q.hand.length); if (ts.length) { const t = ts.sort((a, b) => b.hand.length - a.hand.length)[0]; const want = [...lack, ...SPECIAL, "Mak Cik Nasi Lemak"]; const cards = []; for (const w of want) { const x = t.hand.find(y => y.type === w && !cards.includes(y)); if (x && cards.length < 2) cards.push(x) } for (const x of t.hand) { if (cards.length >= 2) break; if (!cards.includes(x)) cards.push(x) } return { a: "off", c: f("Officer"), t, cards } } }
    if (f("Rainy Day") && L && score(L) >= TARGET() - 2) return { a: "rain", c: f("Rainy Day") };
    if (f("Mamak Uncle") && more) { const cards = junk(p, f("Mamak Uncle"), 2); if (cards.length) return { a: "mamak", c: f("Mamak Uncle"), cards } }
    return null;
  }
  async function refTurn(p) {
    const id = gid; actions = 3;
    await drawCards(p, 2);
    p.traded = false; let used = 0, guard = 0; const rain = p.rain ? 1 : 0; p.rain = 0; p.extra = 0;
    while (used < 3 - rain + p.extra && guard++ < 16 && !gameOver && id === gid) {
      const plan = refPlan(p); if (!plan) break;
      await runPlan(p, plan); used++;
    }
  }

  // run one full game. cfg: {n, diff:[per seat], pers:[per seat, null = no personality], maxRounds}
  window.SIM_GAME = async function (cfg) {
    const n = cfg.n; WIN = null;
    if (cfg.aiq && typeof AIQ !== "undefined") for (const k in cfg.aiq) Object.assign(AIQ[k], cfg.aiq[k]);
    if (cfg.ai) for (const k in cfg.ai) Object.assign(AI[k], cfg.ai[k]);
    if (cfg.pw && typeof PW !== "undefined") for (const k in cfg.pw) Object.assign(PW[k] || (PW[k] = Object.assign({}, PW.none)), cfg.pw[k]);
    T = null; BOSSG = null; SV = CHM = CHL = null; S_BAK = null;
    S.mode = cfg.mode || "v2"; S.bots = String(n - 1); S.difficulty = cfg.diff[0];
    gid++;
    setupTable();
    players.forEach((p, i) => {
      p.human = false; p.name = "Seat" + i; p.seat = i; p.acts = {};
      p.pers = cfg.pers[i] || undefined; p.diff = cfg.diff[i]; p.ref = cfg.diff[i] === "ref";
      if (p.ref) p.diff = "normal";
    });
    started = true; gameOver = false; busy = false; hurry = false;
    G = { cooks: 0, recipes: 0, recipeIds: new Set(), swats: 0, flies: 0, steals: 0 };
    // deal 5 each, like dealOpening
    for (let r = 0; r < 5; r++) for (const p of players) { refill(); const c = market.pop(); if (c) p.hand.push(c) }
    let rounds = 0, closed = false;
    const id = gid;
    const setD = p => { S.difficulty = p.diff };
    outer: while (!gameOver && rounds < (cfg.maxRounds || 80)) {
      rounds++;
      // start-of-round ticks that normally run at the start of the human's turn
      if (await staleTick()) { closed = true; break }
      RND++;
      await eventTick();
      if (gameOver) break;
      for (let i = 0; i < n; i++) {
        current = i; const p = players[i];
        if (RAIN_BY === i) RAIN_BY = null;
        setD(p);
        turnStart(p); // same turn-start step as the real game loop (Kitchen Shield comes down)
        if (p.ref) await refTurn(p); else await botTurn(p);
        if (id !== gid || gameOver) break outer;
        setD(p);
        if (!(await endOfTurn(p))) break outer;
      }
    }
    if (!gameOver) finishGame();
    const sc = players.map(score);
    const best = Math.max(...sc);
    const win = WIN ? players.map(p => p === WIN) : sc.map(s => s === best);
    const nWin = win.filter(Boolean).length;
    return {
      sc, win, nWin, rounds, closed, pileOut: nasi.length === 0,
      st: players.map(p => p.st || {}), acts: players.map(p => p.acts),
    };
  };
  window.SIM_READY = true;
})();
