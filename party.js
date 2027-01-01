// Finding people to play with, for Quicksand and Depth: a ranked queue (one waiting slot) and rooms with a 4-letter code.
// Optional: fill(settings, k) = what sits in the k-th empty seat, solo(settings) = an open room may start with one person after 20 s
// Optional: late() = nobody came for about half a minute and the search stops here (Duel has somebody for that). Real people always come first
// novaParty(N, { key, ver, max, seat: () => ({ k, r, x }), onMatch: id => {}, onRoom: room or null, onWait: seconds or -1, onErr: text })
// Database: <key>/wait, /p/<uid> = match id, /m/<id>, /r/<code> = { h host, t, q open to anyone, o settings number, go match id, s/<seat> }, /open
window.novaParty = function (N, o) {
  delete window.novaParty;
  const K = o.key + "/", int = (v, d) => (Number.isInteger(v) ? v : d), clip = t => String(t == null ? "" : t).slice(0, 16);
  const seat = () => { const e = o.seat(), s = { u: N.uid(), n: clip(N.name()), i: int(N.myIcon(), -1), k: int(e.k, 0), r: Math.round(e.r || 1000) }; if (e.x) s.x = String(e.x).slice(0, 400); return s; };
  const seed = () => Math.floor(Math.random() * 2147483647), at = p => N.db.ref(K + p);

  // ===== ranked =====
  let searching = false, wait = null, ptr = null, beat = 0, clock = 0, run = 0;
  const entry = () => ({ ...seat(), v: o.ver, t: N.now() });
  async function find() {
    if (!N.online()) return o.onErr("Log in on the Nova page to play ranked.");
    const me = N.uid(), t0 = Date.now(); searching = true; o.onWait(0);
    const my = ++run, lateAt = 28 + Math.random() * 8; let late = !o.late;
    clearInterval(clock); clock = setInterval(() => { if (!searching) return clearInterval(clock); const s = (Date.now() - t0) / 1000; o.onWait(Math.floor(s)); if (!late && s >= lateAt) { late = true; give(my); } }, 1000);
    wait = at("wait"); wait.on("value", () => {}); // keeps the slot cached, so the transactions see its real value
    try { await at("p/" + me).remove(); } catch (e) {}
    let partner = null;
    try { await wait.transaction(cur => { partner = null; if (cur && cur.u !== me && cur.v === o.ver && N.now() - cur.t < 40000) { partner = cur; return null; } return entry(); }); }
    catch (e) { console.error(e); cancel(); return o.onErr("Couldn't reach the server."); }
    if (!searching) { if (!partner) at("wait").transaction(cur => (cur && cur.u === me ? null : undefined)).catch(() => {}); return; }
    if (partner) {
      const id = at("m").push().key, { v, t, ...them } = partner;
      try { await N.db.ref().update({ [K + "m/" + id]: { k: 1, v: o.ver, by: me, x: seed(), o: 0, t: N.TS(), s: { 0: them, 1: seat() } }, [K + "p/" + partner.u]: id }); }
      catch (e) { console.error(e); cancel(); return o.onErr("Couldn't start the match. Try again."); }
      stop(true); return o.onMatch(id);
    }
    wait.onDisconnect().remove().catch(() => {});
    ptr = at("p/" + me);
    ptr.on("value", s => { const id = s.val(); if (!searching || typeof id !== "string") return; stop(true); at("p/" + me).remove().catch(() => {}); o.onMatch(id); });
    beat = setInterval(() => wait && wait.transaction(cur => (cur && cur.u === me ? entry() : undefined)).catch(() => {}), 12000);
  }
  async function give(my) { // gives the waiting slot back first. Is it gone already, then somebody has just taken you: that match counts
    const me = N.uid(), here = () => searching && run === my; let mine = false; try { mine = (await at("wait").transaction(cur => (cur && cur.u === me ? null : undefined))).committed; } catch (e) {}
    if (!here()) return; if (!mine) { await new Promise(r => setTimeout(r, 4000)); if (!here()) return; const w = (await at("wait").get().catch(() => null)), v = w && w.val(); if (!here()) return; if (v && v.u !== me && v.v === o.ver && N.now() - v.t < 40000) { stop(true); return find(); } } // somebody else waits there: play them
    stop(true); at("p/" + me).remove().catch(() => {}); o.late();
  }
  function stop(found) {
    searching = false; clearInterval(beat); clearInterval(clock);
    if (ptr) { ptr.off(); ptr = null; }
    if (wait) { const me = N.uid(), r = wait; wait = null; r.onDisconnect().cancel().catch(() => {}); if (found) r.off(); else r.transaction(cur => (cur && cur.u === me ? null : undefined)).catch(() => {}).finally(() => r.off()); }
  }
  function cancel() { stop(false); o.onWait(-1); }

  // ===== rooms =====
  const solo = v => !!(o.solo && o.solo(int(v.o, 0)) && !P.room.played); // an open room that also starts with one person (Depth: bots take the empty seats). Only the first time, so it never goes on without you
  const P = { find, cancel, make, join, leave, start, quick, link, set, room: null }, ABC = "ABCDEFGHJKLMNPQRSTUVWXYZ"; // no I or O
  let ref = null, timer = 0;
  const order = Array.from({ length: o.max }, (_, i) => i);
  P.people = () => order.map(i => P.room && P.room.v && P.room.v.s && P.room.v.s[i]).filter(Boolean);
  P.host = () => !!(P.room && P.room.v && P.room.v.h === N.uid());
  async function make(open, settings = 0, go = "") { // go: a match that is already running, for people to drop in on
    if (!N.online()) return o.onErr("Log in on the Nova page first.");
    for (let tries = 0; tries < 5; tries++) {
      const code = Array.from({ length: 4 }, () => ABC[Math.floor(Math.random() * ABC.length)]).join("");
      if (NOVA_SHARE.isBad(code)) continue;
      try {
        await at("r/" + code).set({ h: N.uid(), t: N.TS(), q: !!open, o: settings, s: { 0: seat() }, ...(go ? { go } : {}) });
        if (open) await at("open").set({ c: code, u: N.uid(), t: N.TS() }).catch(() => {});
        return enter(code);
      } catch (e) { console.warn("that code is taken, trying another"); }
    }
    o.onErr("Couldn't make a room. Try again.");
  }
  async function join(code) {
    if (!N.online()) { o.onErr("Log in on the Nova page first."); return false; }
    code = String(code).trim().toUpperCase();
    if (!/^[A-Z]{4}$/.test(code)) { o.onErr("A room code is 4 letters."); return false; }
    const r = at("r/" + code), v = await r.get().catch(() => null), room = v && v.val();
    if (!room || N.now() - room.t > 60000) { o.onErr("That room isn't open."); return false; }
    const s = room.s || {}; let ok = order.some(i => s[i] && s[i].u === N.uid());
    for (const i of order) { if (ok) break; if (s[i]) continue; try { ok = (await r.child("s/" + i).transaction(cur => (cur ? undefined : seat()))).committed; } catch (e) {} }
    if (!ok) { o.onErr("That room is full."); return false; }
    enter(code); return true;
  }
  async function quick(settings) { try { const v = (await at("open").get()).val(); if (!(v && N.now() - v.t < 35000 && v.u !== N.uid() && await join(v.c))) await make(true, settings); } catch (e) { o.onErr("Couldn't reach the server."); } }
  function enter(code) {
    const me = N.uid(), r = at("r/" + code); let first = true;
    P.room = { code, v: null, played: "", since: 0 }; ref = r;
    r.on("value", s => {
      const v = s.val(), R = P.room; if (!R || R.code !== code) return;
      if (!v) { leave(true); return o.onRoom(null, "The room closed."); }
      R.v = v; const i = order.find(i => v.s && v.s[i] && v.s[i].u === me);
      if (i === undefined) { leave(true); return o.onRoom(null, "You're no longer in that room."); }
      if (first) { if (v.h === me) r.onDisconnect().remove(); else r.child("s/" + i).onDisconnect().remove(); R.played = v.go || ""; R.seat = i; first = false; }
      if (v.go && v.go !== R.played) { R.played = v.go; o.onMatch(v.go); return; }
      o.onRoom(R);
    }, () => { leave(true); o.onRoom(null, "The room closed."); });
    clearInterval(timer);
    timer = setInterval(() => { // the host keeps the room alive, and an open room starts by itself
      const R = P.room; if (!R || !R.v || R.v.h !== me) return;
      if (N.now() - (R.v.t || 0) > 14000) { r.child("t").set(N.TS()).catch(() => {}); if (R.v.q && P.people().length < o.max && !R.busy) at("open").set({ c: code, u: me, t: N.TS() }).catch(() => {}); }
      if (R.v.q && !(o.playing && o.playing())) { const n = P.people().length, one = n < 2 && solo(R.v); if (n < 2 && !one) R.since = 0; else if (!R.since) R.since = Date.now(); R.left = R.since ? Math.max(0, (one ? 20 : 15) - Math.floor((Date.now() - R.since) / 1000)) : 0; if (n === o.max || ((n > 1 || one) && !R.left)) { R.since = 0; start(); } else o.onRoom(R); }
    }, 1000);
  }
  function set(settings) { if (P.host()) ref.child("o").set(settings).catch(e => console.error(e)); }
  P.refresh = () => { const R = P.room; if (R && R.v && R.seat !== undefined) ref.child("s/" + R.seat).set(seat()).catch(() => {}); }; // your look or your gun changed while you sat there
  async function start(x, how) { // x: a seed of your own, instead of a random one. how: a settings number just for this match
    const R = P.room; if (!P.host() || R.busy) return; R.busy = true;
    const id = at("m").push().key, s = {}; order.forEach(i => { if (R.v.s[i]) s[i] = R.v.s[i]; });
    try { await N.db.ref().update({ [K + "m/" + id]: { k: 2, v: o.ver, by: N.uid(), x: Number.isInteger(x) ? x : seed(), o: o.fix ? o.fix(int(R.v.o, 0), s) : int(how, int(R.v.o, 0)), t: N.TS(), s }, [`${K}r/${R.code}/go`]: id }); }
    catch (e) { console.error(e); N.toast("Couldn't start. Try again.", "#ef4444"); }
    if (P.room) P.room.busy = false;
  }
  function leave(gone) {
    clearInterval(timer); const R = P.room; if (!R) return; const v = R.v, me = N.uid(), r = ref; P.room = null; ref = null; r.off(); r.onDisconnect().cancel().catch(() => {});
    if (gone || !v) return;
    if (v.h === me) { r.remove().catch(() => {}); if (v.q) at("open").transaction(c => (c && c.u === me ? null : undefined)).catch(() => {}); }
    else for (const i in v.s) if (v.s[i] && v.s[i].u === me) { r.child("s/" + i).onDisconnect().cancel().catch(() => {}); r.child("s/" + i).remove().catch(() => {}); }
  }
  async function link() { const u = location.href.split(/[?#]/)[0] + `?${o.param || "room"}=` + P.room.code; if (navigator.share && matchMedia("(pointer:coarse)").matches) try { return await navigator.share({ url: u }); } catch (e) { if (e.name === "AbortError") return; } /* on a phone: straight into a message */ try { await navigator.clipboard.writeText(u); N.toast("Link copied"); } catch (e) { prompt("Copy this link:", u); } }
  // the room as it looks on screen: code, people, and what happens next (each game styles it)
  P.draw = box => {
    const R = P.room, { el } = N; if (!R || !R.v) return; const v = R.v, host = P.host(), n = P.people().length; let free = 0; const rows = order.map(i => {
      const p = v.s[i], fill = !p && o.fill ? o.fill(int(v.o, 0), free++) : "", r = el("div", "pr-seat" + (p || fill ? "" : " empty")); if (fill) { r.append(el("span", "", "🤖"), el("b", "", fill), el("small", "", "Bot")); return r; } r.append(el("span", "", p ? (N.iconOf(p.i) || "👤").trim() : "＋"), el("b", "", p ? N.nameOf(p.u, p.n) + (p.u === N.uid() ? " (you)" : "") : o.empty || "Empty"), el("small", "", p ? (p.u === v.h ? "Host" : "Ready") : "")); return r; });
    const seats = el("div", "pr-seats"), copy = el("button", "", navigator.share && matchMedia("(pointer:coarse)").matches ? "Invite somebody" : "Copy invite link"), go = el("button", "go", o.go || "Start"), out = el("button", "", "Leave"), row = el("div", "tabs last"); seats.append(...rows);
    copy.onclick = link; go.onclick = () => start(); out.onclick = () => { leave(); o.onRoom(null); }; go.hidden = !host; go.id = "room-go"; out.id = "room-leave"; const alone = typeof o.alone === "function" ? o.alone(int(v.o, 0)) : o.alone; go.disabled = n < 2 && !alone; row.append(go, out);
    const msg = host ? (n < 2 && v.q && R.left ? `Nobody yet. Bots join in ${R.left}…` : n < 2 ? o.lone || "Send a friend the code or the link." : v.q && R.left ? `Starting in ${R.left}…` : "Ready when you are.") : v.q && n > 1 ? "Starting soon…" : "Waiting for the host to start.";
    row.append(P.say = P.say || el("span")); N.talk.open(`${o.key}-room-${R.code}`, { btn: P.say, at: u => { const i = order.findIndex(i => R.v && R.v.s[i] && R.v.s[i].u === u); return i < 0 || !P.rows[i].isConnected ? null : [P.rows[i], .5, .1]; } }); P.rows = rows;
    box.replaceChildren(el("small", "", v.q ? "Open room: anyone can drop in" : "Private room"), el("div", "pr-code", R.code), copy, seats, ...(o.settings ? [o.settings(int(v.o, 0), host ? set : null)] : []), el("p", "", msg), row);
  };
  return P;
};
