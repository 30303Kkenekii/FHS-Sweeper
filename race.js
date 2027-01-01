// Used by Cloud Nine, ready for more games: your saved stats and rating, leaderboards, daily scores, and live matches where everyone plays on their own screen.
// const R = novaRace(N, { key, ver, max, stats: starting values, seat: () => ({ k, x }), begin: m => {}, foe: (seat, v) => {}, hit: (n, from, t) => {}, over: (m, winner seat, why) => {}, room, wait, home, joined: (m, seat) => {} })
// Database: <key>/pl/<uid> rating, <key>/d/<day>/<uid> daily, and the rooms and matches of party.js:
// <key>/m/<id> = { k 1 ranked 2 friends, v, by, x seed, o settings, t, s/<seat>, b/<seat> = { g picture of the board, p percent, t }, a/<seat>/<push> = { n, t }, hb/<seat>, end = { w, why, t } }
window.novaRace = function (N, o) {
  delete window.novaRace;
  const { el, load, store } = N, K = o.key + "/", int = (v, d) => (Number.isInteger(v) ? v : d), clip = t => String(t == null ? "" : t).slice(0, 16);
  const TIERS = [[0, "Bronze"], [1100, "Silver"], [1250, "Gold"], [1400, "Platinum"], [1550, "Diamond"], [1700, "Nova"]];
  const tierOf = r => TIERS.filter(t => r >= t[0]).pop(), nextTier = r => TIERS.find(t => t[0] > r), XP_DAY = 300;
  const R = { S: null, tierOf, nextTier, m: null };

  // ===== your stats =====
  const key = () => o.key + "S_" + N.uid(), fresh = () => ({ r: 1000, w: 0, l: 0, xpd: "", xpb: 0, done: [], ...JSON.parse(JSON.stringify(o.stats)) });
  R.save = () => store(key(), R.S);
  R.S = fresh();
  R.open = async () => {
    R.S = Object.assign(fresh(), load(key(), {}));
    if (N.online()) try { const v = (await N.db.ref(K + "pl/" + N.uid()).get()).val(); if (v) for (const k of ["r", "w", "l"]) if (Number.isFinite(v[k])) R.S[k] = v[k]; } catch (e) {}
    R.save(); return R.S;
  };
  const icon = () => int(N.myIcon(), -1);
  R.push = (tries = 2) => N.online() && N.db.ref(K + "pl/" + N.uid()).set({ n: clip(N.name()), r: Math.round(R.S.r), w: R.S.w, l: R.S.l, k: int(o.seat().k, 0), i: icon(), t: N.TS() }) // the rules allow one change every 20 seconds
    .catch(e => { if (tries > 0) return new Promise(r => setTimeout(r, 21000)).then(() => R.push(tries - 1)); console.error(e); N.toast("Couldn't save the rating.", "#ef4444"); });
  R.xp = (n, why) => { const S = R.S, day = N.today(); if (S.xpd !== day) { S.xpd = day; S.xpb = 0; } const give = Math.max(0, Math.min(Math.round(n), XP_DAY - S.xpb)); S.xpb += give; if (give) N.xp(give, why); R.save(); return give; };
  R.shift = by => { // your rating moves; returns "+12 → 1012"
    const S = R.S, was = Math.round(S.r), tier = tierOf(was)[1]; S.r = Math.max(100, Math.min(4000, was + Math.max(-40, Math.min(40, Math.round(by))))); R.push(); R.save();
    if (S.r > was && tierOf(S.r)[1] !== tier) setTimeout(() => N.toast(`New tier: ${tierOf(S.r)[1]}`), 1200);
    return `${S.r >= was ? "+" : ""}${S.r - was} → ${S.r}`;
  };
  R.settle = (id, won, theirs) => settle(id, won, theirs);
  function ranked(won, theirs) { const S = R.S; if (won) S.w++; else S.l++; const line = R.shift(32 * ((won ? 1 : 0) - 1 / (1 + Math.pow(10, (theirs - S.r) / 400)))); N.xp(won ? 80 : 30, won ? "Ranked win" : "Ranked match"); return line; }

  // ===== leaderboards =====
  // R.table(box, path, { by: child, low: smallest first, show: v => text, click: (uid, v) => {}, empty: text, more: () => [v, ...] rows that don't come from the database (only for highest first; they never push anybody off the list) })
  let look = 0;
  R.table = async (box, path, q) => {
    const my = ++look, say = t => { if (my === look) box.replaceChildren(el("p", "muted", t)); };
    if (!N.db) return say("Leaderboards need a connection."); say("Loading…");
    try {
      const ref = N.db.ref(K + path).orderByChild(q.by), snap = await (q.low ? ref.limitToFirst(30) : ref.limitToLast(30)).get(), rows = [];
      snap.forEach(s => { rows.push([s.key, s.val()]); }); if (!q.low) rows.reverse(); if (q.more && !q.low) { const names = new Set(rows.map(([u, v]) => N.nameOf(u, v.n).toLowerCase())); rows.push(...q.more().filter(v => !names.has(v.n.toLowerCase())).map(v => ["", v])); rows.sort((a, b) => b[1][q.by] - a[1][q.by]); } if (my !== look) return; if (!rows.length) return say(q.empty || "Nobody yet. Be the first.");
      box.replaceChildren(...rows.map(([u, v], i) => {
        const d = el(q.click ? "button" : "div", "row" + (u === N.uid() ? " me" : "")); d.append(el("span", "no", i + 1), el("b", "", N.iconOf(v.i ?? v.ic) + N.nameOf(u, v.n)), el("span", "", q.show(v)));
        if (q.click) d.onclick = () => q.click(u, v); return d; }));
    } catch (e) { console.error(e); say("Couldn't load this right now."); }
  };
  R.dayNo = (d = new Date()) => Math.round((Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) - Date.UTC(2026, 11, 1)) / 864e5) + 1; // the same numbers as the other Nova dailies
  R.clock = ms => { const s = Math.floor(ms / 1000), m = Math.floor(s / 60); return `${m}:${String(s % 60).padStart(2, "0")}`; };

  // ===== live matches =====
  let refs = [], beat = 0, lastPost = 0, postT = 0;
  function off() { refs.forEach(([r, ev, f]) => r.off(ev, f)); refs = []; clearInterval(beat); clearTimeout(postT); postT = 0; store(o.key + "Cur", ""); }
  const person = (s, j) => ({ i: j, uid: s.u, name: N.nameOf(s.u, s.n), k: int(s.k, 0), r: Number(s.r) || 1000, ic: s.i, x: String(s.x || "") });
  // R.peek(id): a match of other people, to watch it. on(path, event, f) listens, off() stops. Matches going on are in <key>/live/<id> = server time of the last sign of life (only with o.live)
  R.peek = async id => {
    const at = N.db.ref(K + "m/" + id), at1 = p => at.child(p).get().then(s => s.val()), [k, v, x, set, t, s] = await Promise.all(["k", "v", "x", "o", "t", "s"].map(at1)); if (!s || v !== o.ver || (await at1("end"))) return null; const mine = [];
    return { id, at, kind: k === 1 ? "ranked" : "friends", seed: x | 0, o: set | 0, t0: (Number(t) || 0) + 4000, seats: [0, 1, 2, 3].map(j => s[j] && person(s[j], j)), on: (p, ev, f) => { const r = at.child(p), cb = r.on(ev, f, () => {}); mine.push([r, ev, cb]); }, off: () => { mine.forEach(([r, ev, f]) => r.off(ev, f)); mine.length = 0; } };
  };
  // R.enter(id, seat): sit down in a match between friends that has already started. False when it is full or over
  R.enter = async (id, mine) => {
    const at = N.db.ref(K + "m/" + id); let v = null; try { v = (await at.get()).val(); } catch (e) {} if (!v || v.end || v.k !== 2 || v.v !== o.ver) return false; const s = v.s || {};
    if (![0, 1, 2, 3].some(i => s[i] && s[i].u === N.uid())) { let ok = false; for (const i of [0, 1, 2, 3]) { if (ok || s[i]) continue; try { ok = (await at.child("s/" + i).transaction(cur => (cur ? undefined : mine), null, false)).committed; } catch (e) {} } if (!ok) return false; }
    await R.join(id); return !!R.m && R.m.id === id;
  };
  R.join = async id => {
    const at = N.db.ref(K + "m/" + id), me = N.uid(); let v = null; try { v = (await at.get()).val(); } catch (e) {}
    const seats = [0, 1, 2, 3].map(i => (v && v.s && v.s[i]) || null), i = seats.findIndex(s => s && s.u === me);
    if (i < 0) return o.home();
    if (v.v !== o.ver) { N.toast("That match runs on a different version. Reload the page and try again.", "#ef4444"); return o.home(); }
    off(); store(o.key + "Cur", id); store(o.key + "Old", [...load(o.key + "Old", []).filter(x => x !== id), id].slice(-30));
    const m = R.m = { id, at, i, kind: v.k === 1 ? "ranked" : "friends", seed: v.x | 0, o: v.o | 0, t: Number(v.t) || N.now(), hb: {}, done: false, seats: seats.map((s, j) => s && person(s, j)) };
    m.others = m.seats.filter(s => s && s.i !== i); m.t0 = m.t + 4000; // server time the race starts
    m.on = (p, ev, f) => { const r = at.child(p), cb = r.on(ev, f, () => {}); refs.push([r, ev, cb]); };
    const here = () => at.child("hb/" + i).set(N.TS()).catch(() => {});
    m.post = now => { // your board goes over at most about once a second
      if (R.m !== m || m.done) return Promise.resolve(); const wait = (m.pace || 900) - (Date.now() - lastPost); // boards that people share set a faster pace, for the cursors
      if (!now && wait > 0) { if (!postT) postT = setTimeout(() => { postT = 0; m.post(true); }, wait); return Promise.resolve(); }
      lastPost = Date.now(); const s = o.state(); return at.child("b/" + i).set({ g: s.g || "0", p: Math.max(0, Math.min(100, Math.floor(s.p))), t: N.TS() }).catch(() => {});
    };
    m.send = n => at.child("a/" + i).push({ n, t: N.TS() }).catch(() => {});
    const finish = v => at.child("end").transaction(old => (old ? undefined : v), null, false); // nobody sees a result, not even your own screen, until the server has taken it: two people can finish at the same moment
    m.won = async () => { if (m.told || m.done) return; m.told = true; await m.post(true); finish({ w: i, why: "goal", t: N.TS() }).catch(() => { setTimeout(() => { m.told = false; if (R.m === m && !m.done) m.won(); }, 1500); }); };
    m.quit = () => { if (m.done) return; if (m.kind === "ranked") return finish({ w: 1 - i, why: "resign", t: N.TS() }).catch(() => {}); m.done = true; off(); };
    m.close = () => { if (m.done) return; m.post(true).then(() => finish({ w: i, why: "goal", t: N.TS() })).catch(() => {}); m.done = true; off(); NOVA_SHARE.hold(false); }; // a shared board is full: every screen knows by itself, this only marks the match as over
    m.gone = j => (m.hb[j] ? N.now() - m.hb[j] > 16000 : N.now() - m.t > 20000);
    const open = m.kind === "ranked" || !!(R.party.room && R.party.room.v && R.party.room.v.q), lead = () => m.seats.find(s => s && (s.i === i || !m.gone(s.i))).i === i, sign = o.live && open ? N.db.ref(K + "live/" + id) : null; // other people can watch it, but never a private room
    const alive = () => { if (sign && lead()) sign.set(N.TS()).catch(() => {}); }; m.dark = () => { if (sign) sign.remove().catch(() => {}); };
    o.begin(m); here(); alive();
    const watch = s => {
      m.on("hb/" + s.i, "value", q => { m.hb[s.i] = Number(q.val()) || 0; });
      m.on("b/" + s.i, "value", q => { const b = q.val(); if (b) o.foe(s.i, b); });
      m.on("a/" + s.i, "child_added", q => { const a = q.val(); if (a && o.hit) o.hit(Number(a.n) || 0, s.i, Number(a.t) || 0); });
    };
    m.others.forEach(watch);
    if (m.kind === "friends") m.on("s", "child_added", q => { // someone sat down at a board that was already going
      const j = Number(q.key), v = q.val(); if (m.done || !v || m.seats[j]) return; const s = m.seats[j] = person(v, j); m.others.push(s); watch(s); if (o.joined) o.joined(m, s); });
    m.on("end", "value", q => { const e = q.val(); if (e && !m.done) end(m, e); });
    let n = 0; beat = setInterval(() => {
      if (R.m !== m || m.done) return; if (++n % 4 === 0) here(); if (n % 10 === 0) alive();
      if (m.kind === "ranked" && m.gone(1 - i)) finish({ w: i, why: m.hb[1 - i] ? "left" : "noshow", t: N.TS() }).catch(() => {});
    }, 1000);
  };
  function end(m, e) {
    m.done = true; off(); m.dark(); NOVA_SHARE.hold(false); const won = e.w === m.i; let line = "";
    if (m.kind === "ranked") { if (e.why === "noshow") line = "Your opponent never connected. No rating change."; else line = settle(m.id, won, m.seats[1 - m.i].r); }
    o.over(m, e.w, e.why, line);
  }
  function settle(id, won, theirs) { const S = R.S; if (S.done.includes(id)) return ""; S.done = [...S.done.slice(-30), id]; return "Rating " + ranked(won, theirs); }
  R.stop = () => { if (R.m) { R.m.done = true; R.m = null; } off(); };
  // after a reload: go back into the match, or count it if it ended without you. True when you're back in
  R.resume = async () => {
    const id = load(o.key + "Cur", ""); if (id && N.online()) try {
      const v = (await N.db.ref(K + "m/" + id).get()).val(), i = v && v.s ? [0, 1, 2, 3].findIndex(k => v.s[k] && v.s[k].u === N.uid()) : -1;
      if (i >= 0 && !v.end && N.now() - v.t < (v.k === 1 ? 45 : 240) * 60000 && v.v === o.ver) { await R.join(id); return true; }
      store(o.key + "Cur", ""); if (i >= 0 && v.end && v.k === 1 && v.end.why !== "noshow") { const line = settle(id, v.end.w === i, Number(v.s[1 - i].r) || 1000); if (line) N.toast(`Your last race ended while you were away. ${line}`); }
    } catch (e) { console.error(e); }
    const old = load(o.key + "Old", []); store(o.key + "Old", old.slice(-3)); if (N.online()) for (const x of old.slice(0, -3)) N.db.ref(K + "m/" + x).remove().catch(() => {}); // old matches are tidied up
    return false;
  };

  // ===== finding people (party.js) =====
  R.party = novaParty(N, { key: o.key, ver: o.ver, max: o.max || 2, go: o.go, alone: o.alone, late: o.late, settings: o.settings, playing: () => (!!R.m && !R.m.done) || !!(o.busy && o.busy()),
    seat: () => ({ r: R.S.r, ...o.seat() }), onMatch: id => R.join(id), onRoom: (room, why) => o.room(room, why), onWait: s => o.wait(s), onErr: t => o.err(t) });
  R.link = () => { // from a queue notification or an invite link
    if (location.hash === "#ranked") { history.replaceState(null, "", location.pathname); R.party.find(); return true; }
    const code = new URLSearchParams(location.search).get("room"); if (code) { history.replaceState(null, "", location.pathname); R.party.join(code); return true; } return false;
  };
  return R;
};
