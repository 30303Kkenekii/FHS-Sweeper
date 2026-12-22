// Shared code for the Nova game pages (boxedin.html, gridpaint.html): Firebase, the logged-in account,
// Nova Levels, the theme picked in Sweepverse, the top bar, toasts and sounds.
// Sweepverse (index.html) keeps its own copy of the Nova parts (NOVA_ICONS, novaNeed): change both together.
// A game calls novaKit() once and keeps the result inside its own closure, so none of it is left on the page.
window.novaKit = function (gameTitle) {
  delete window.novaKit;
  const CONFIG = {
    apiKey: "AIzaSyAuseSiV3dTf8PhHyOgCa9OPLLz5ZekKeM",
    authDomain: "infinite-minesweeper-fhs.firebaseapp.com",
    databaseURL: "https://infinite-minesweeper-fhs-default-rtdb.firebaseio.com",
    projectId: "infinite-minesweeper-fhs",
    storageBucket: "infinite-minesweeper-fhs.firebasestorage.app",
    messagingSenderId: "1046052052827",
    appId: "1:1046052052827:web:8ffbbfba9543ca81f1847e",
  };
  const ICONS = [[1, "🙂"], [2, "😎"], [3, "🐱"], [5, "🦊"], [6, "🐸"], [7, "🐼"], [9, "👻"], [10, "👾"], [13, "🤖"], [15, "🐙"], [16, "🐉"],
    [20, "🦄"], [22, "🔥"], [25, "👑"], [28, "🎩"], [30, "🌟"], [35, "🧠"], [40, "☄️"], [45, "🛸"], [50, "🪐"]];
  const $ = id => document.getElementById(id);
  const load = (k, d) => { try { const v = localStorage.getItem(k); return v === null ? d : JSON.parse(v); } catch (e) { return d; } };
  const store = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} };
  const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }; // textContent only: safe for names
  const REDUCE = matchMedia("(prefers-reduced-motion: reduce)");
  const pad = n => String(n).padStart(2, "0");
  const today = (d = new Date()) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

  // ===== the theme you picked in Sweepverse or on the Nova page =====
  const th = load("msThemeCss", null);
  if (th) for (const k of ["bg", "panel", "text", "edge", "shade", "accent", "hid", "open"]) if (typeof th[k] === "string") document.documentElement.style.setProperty("--" + k, th[k]);
  const dark = !!(th && th.dark);
  function themeFx() {
    if (!th || !Array.isArray(th.fx) || REDUCE.matches || load("msLQ", false)) return;
    const box = el("div"); box.id = "nv-fx"; box.setAttribute("aria-hidden", "true");
    const [chars, count, mode, cols] = th.fx, ch = [...String(chars)];
    for (let i = 0; i < Math.min(count, 24); i++) {
      const f = el("i", mode === "up" ? "up" : "", ch[i % ch.length]);
      f.style.cssText = `left:${Math.random() * 100}vw;font-size:${10 + Math.random() * 12}px;animation-duration:${8 + Math.random() * 9}s;animation-delay:-${Math.random() * 12}s` + (cols ? ";color:" + cols[i % cols.length] : "");
      box.append(f);
    }
    document.body.prepend(box);
  }

  // ===== Firebase =====
  let db = null, auth = null, off = 0;
  if (typeof firebase !== "undefined") {
    try {
      if (!firebase.apps.length) firebase.initializeApp(CONFIG);
      db = firebase.database(); auth = firebase.auth();
      db.ref(".info/serverTimeOffset").on("value", s => { off = Number(s.val()) || 0; });
    } catch (e) { console.error(e); db = auth = null; }
  }
  const now = () => Date.now() + off; // server time
  const TS = () => firebase.database.ServerValue.TIMESTAMP;

  // ===== the account =====
  let user = null, name = "", banned = false, ready = false, NV = null, nvTimer = 0, nvPushT = 0;
  const waiters = [];
  const need = l => 400 + 50 * Math.min(l - 1, 40);
  const info = xp => { let l = 1; xp = Math.max(0, xp || 0); while (xp >= need(l)) { xp -= need(l); l++; } return { lv: l, into: xp, need: need(l) }; };
  const level = () => info(NV ? NV.xp : 0).lv;
  const iconOf = i => Number.isInteger(i) && ICONS[i] ? ICONS[i][1] + " " : ""; // only a known icon number, never text from another player
  const myIcon = () => NV && Number.isInteger(NV.ic) && ICONS[NV.ic] && level() >= ICONS[NV.ic][0] ? NV.ic : null;
  async function nvLoad(uid) {
    const local = load("msNova_" + uid, null);
    let remote = null, seed = 0;
    if (db && uid) {
      try { remote = (await db.ref("acct/" + uid).get()).val(); } catch (e) {}
      if (!remote && !local) try { seed = Number((await db.ref("board2/players/" + uid + "/ov/xp").get()).val()) || 0; } catch (e) {}
    }
    const best = [local, remote].filter(v => v && Number.isFinite(Number(v.xp))).sort((a, b) => b.xp - a.xp)[0] || { xp: seed, ic: 0 };
    NV = { xp: Math.max(0, Math.round(Number(best.xp) || 0)), ic: Number.isInteger(best.ic) ? best.ic : 0 };
    nvSave(!remote || remote.xp !== NV.xp);
  }
  function nvSave(soon) {
    if (!NV) return;
    const uid = user ? user.uid : "";
    store("msNova_" + uid, NV);
    if (!db || !uid || banned) return;
    clearTimeout(nvTimer);
    nvTimer = setTimeout(() => {
      nvPushT = Date.now();
      db.ref("acct/" + uid).set({ xp: NV.xp, ic: NV.ic, t: TS() }).catch(e => console.error(e));
    }, soon ? 0 : Math.max(0, 20000 - (Date.now() - nvPushT))); // at most one write every 20 s
  }
  addEventListener("pagehide", () => { if (nvTimer && db && user && NV) { clearTimeout(nvTimer); db.ref("acct/" + user.uid).set({ xp: NV.xp, ic: NV.ic, t: TS() }).catch(() => {}); } });
  function xp(n, why) {
    if (!NV || !(n > 0)) return;
    const before = level();
    NV.xp += Math.round(n);
    nvSave();
    if (why) toast(`${why} · +${Math.round(n)} ✦ Nova XP`, "#a5b4fc");
    const lv = level();
    if (lv > before) setTimeout(() => {
      const got = ICONS.filter(([l]) => l > before && l <= lv).map(([, i]) => i + " icon");
      celebrate("NOVA LEVEL " + lv, "#a5b4fc"); beep("win");
      toast(`✦ Nova Level ${lv}` + (got.length ? ` · unlocked ${got.join(", ")} (pick it on the Nova page)` : ""), "#a5b4fc");
    }, 1300);
    chip();
  }
  function onUser(cb) { waiters.push(cb); if (ready) cb(user); }
  async function gotUser(u) {
    user = u; banned = false;
    const me = load("msMe", {});
    name = (me && me.name) || (u ? u.email.split("@")[0] : "Guest");
    if (u && db) {
      try { banned = !!(await db.ref("banned/" + u.uid).get()).val(); } catch (e) {}
      try { const n = (await db.ref("board2/players/" + u.uid + "/name").get()).val(); if (typeof n === "string" && n) name = n; } catch (e) {}
    }
    await nvLoad(u ? u.uid : "");
    ready = true; chip();
    if (banned) toast("This account was removed by the admin.", "#ef4444");
    waiters.forEach(f => f(user));
  }
  if (auth) auth.onAuthStateChanged(u => { gotUser(u); });
  else setTimeout(() => gotUser(null));

  // ===== the top bar =====
  const bar = el("header", "nv-top"), back = el("a", "", "✦ Nova"), title = el("div", "t", gameTitle), who = el("a", "nv-chip");
  back.href = "index.html"; back.title = "Back to all games";
  bar.append(back, title, who);
  function chip() {
    if (auth && !user) { who.textContent = "🔑 Log in"; who.href = "index.html"; who.title = "Log in on the Nova page"; return; }
    who.removeAttribute("href");
    who.textContent = `${iconOf(myIcon()) || "👤 "}${name} · ✦ ${level()}`;
    who.title = auth ? "Your Nova account" : "Playing offline";
  }
  chip();
  const toasts = el("div"); toasts.id = "nv-toasts"; toasts.setAttribute("aria-live", "polite");
  function mount() { document.body.prepend(bar); document.body.append(toasts); themeFx(); }
  if (document.body) mount(); else addEventListener("DOMContentLoaded", mount);

  function toast(text, col = "#facc15") {
    const t = el("div", "nv-toast off", text);
    t.style.setProperty("--c", col);
    toasts.append(t);
    while (toasts.children.length > 3) toasts.firstChild.remove();
    requestAnimationFrame(() => requestAnimationFrame(() => t.classList.remove("off")));
    setTimeout(() => { t.classList.add("off"); setTimeout(() => t.remove(), 220); }, 3200);
  }
  let bigAt = 0;
  function celebrate(text, col = "#facc15") {
    if (performance.now() - bigAt < 900) return;
    bigAt = performance.now();
    const b = el("div", "nv-big"), w = el("b", "", text);
    b.style.setProperty("--c", col); b.append(w); document.body.append(b);
    setTimeout(() => b.remove(), 1200);
  }

  // ===== sounds (off when you muted Sweepverse) =====
  let ctx = null;
  const TONES = { tap: [[520, .05]], line: [[660, .06]], box: [[784, .08], [988, .1]], bad: [[180, .16]], win: [[523, .1], [659, .1], [784, .1], [1047, .22]], lose: [[392, .14], [311, .22]], tick: [[880, .03]] };
  function beep(kind) {
    if (load("msMuted", false)) return;
    try {
      ctx = ctx || new (window.AudioContext || window.webkitAudioContext)();
      let t = ctx.currentTime;
      for (const [f, d] of TONES[kind] || TONES.tap) {
        const o = ctx.createOscillator(), g = ctx.createGain();
        o.type = kind === "bad" ? "square" : "triangle"; o.frequency.value = f;
        g.gain.setValueAtTime(.08, t); g.gain.exponentialRampToValueAtTime(.001, t + d);
        o.connect(g).connect(ctx.destination); o.start(t); o.stop(t + d); t += d * .8;
      }
    } catch (e) {}
  }

  return {
    db, auth, TS, now, today, load, store, el, $, REDUCE, dark,
    user: () => user, uid: () => (user ? user.uid : ""), name: () => name, online: () => !!(db && user && !banned),
    onUser, xp, level, iconOf, myIcon, toast, celebrate, beep,
  };
};
