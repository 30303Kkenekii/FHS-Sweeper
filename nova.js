// Shared code for the Nova page (index.html) and its games: Firebase, the logged-in account, Nova Levels, the theme, the top bar, toasts, sounds,
// the Nova-wide chat and "what you're doing" for the Online list (presence). Needs shared.js and music.js loaded first. Only Sweepverse doesn't use it: it is older and has its own.
// A game calls novaKit() once and keeps the result inside its own closure, so none of it is left on the page.
window.novaKit = function (gameTitle, hub) { // hub: the Nova page itself, which has its own header, chat tab and news
  delete window.novaKit;
  if (!hub) document.documentElement.classList.add("at-game"); // see "phones" in nova.css
  const CONFIG = {
    apiKey: "AIzaSyAuseSiV3dTf8PhHyOgCa9OPLLz5ZekKeM",
    authDomain: "infinite-minesweeper-fhs.firebaseapp.com",
    databaseURL: "https://infinite-minesweeper-fhs-default-rtdb.firebaseio.com",
    projectId: "infinite-minesweeper-fhs",
    storageBucket: "infinite-minesweeper-fhs.firebasestorage.app",
    messagingSenderId: "1046052052827",
    appId: "1:1046052052827:web:8ffbbfba9543ca81f1847e",
  };
  const APP = window.NOVA_APP === true; // one game as an app on a phone (app/): there is no Nova page to go back to
  const ICONS = NOVA_SHARE.ICONS, info = NOVA_SHARE.info, HUB = !!hub;
  const $ = id => document.getElementById(id);
  const load = (k, d) => { try { const v = localStorage.getItem(k); return v === null ? d : JSON.parse(v); } catch (e) { return d; } };
  const store = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} };
  const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }; // textContent only: safe for names
  const REDUCE = matchMedia("(prefers-reduced-motion: reduce)");
  const pad = n => String(n).padStart(2, "0");
  const today = (d = new Date()) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

  // ===== the theme, picked in the Locker or in Sweepverse. Nobody picked one = dark (the same as START in themes.js) =====
  const DARK = { n: "dark", bg: "#222222", panel: "#333333", text: "#eeeeee", edge: "#555555", accent: "#6ea8ff", shade: "#111111", hid: "#444", open: "#2b2b2b", dark: true, fx: null };
  const th = (load("msTheme", null) && load("msThemeCss", null)) || DARK;
  if (!load("msTheme", null)) store("msThemeCss", DARK); // Quicksand paints its canyon from this
  if (th && typeof th.edge === "string" && typeof th.shade === "string") [th.edge, th.shade] = NOVA_SHARE.bevel(th.panel, th.edge, th.shade, th.text);
  if (!HUB) for (const k of ["bg", "panel", "text", "edge", "shade", "accent", "hid", "open"]) if (typeof th[k] === "string") document.documentElement.style.setProperty("--" + k, th[k]);
  const dark = !!(th && th.dark);
  { const m = /^#([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i.exec(th.accent || ""); if (m && !HUB) document.documentElement.style.setProperty("--on", .299 * parseInt(m[1], 16) + .587 * parseInt(m[2], 16) + .114 * parseInt(m[3], 16) > 140 ? "#0b1526" : "#fff"); } // the text on a button in the accent color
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
  // names/<uid> = the name an account shows now (renamed by the admin, or picked by the player). It always wins over a name saved earlier with a score.
  let names = {}, badWords = [];
  const nameOf = (uid, saved) => { const n = String((uid && names[uid]) || saved || "player").slice(0, 16); return NOVA_SHARE.isBad(n, badWords) ? "Player" : n; };
  const waiters = [];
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
  function setIcon(i) { if (NV) { NV.ic = i; nvSave(true); chip(); } }
  function did(key, n = 1) { NOVA_SHARE.trio.did(user ? user.uid : "", key, n).forEach((p, i) => setTimeout(() => xp(p.xp, p.text), 700 + i * 900)); } // a step toward today's three (shared.js)
  function onUser(cb) { waiters.push(cb); if (ready) cb(user); }
  async function gotUser(u) {
    user = u; banned = false;
    const me = load("msMe", {});
    name = (me && me.name) || (u ? u.email.split("@")[0] : "Guest");
    if (u && db) {
      try { banned = !!(await db.ref("banned/" + u.uid).get()).val(); } catch (e) {}
      try { const n = (await db.ref("board2/players/" + u.uid + "/name").get()).val(); if (typeof n === "string" && n) name = n; } catch (e) {}
      try { names = (await db.ref("names").get()).val() || {}; } catch (e) {}
      if (typeof names[u.uid] === "string" && names[u.uid]) name = names[u.uid];
      db.ref("names").on("value", s => { names = s.val() || {}; }, () => {});
    }
    await nvLoad(u ? u.uid : "");
    ready = true; chip();
    if (banned) toast("This account was removed by the admin.", "#ef4444");
    if (u && db && !banned) NOVA_SHARE.trio.link(db, u.uid, TS());
    if (u && db && !banned) { presenceStart(); if (!APP) chatStart(); bell.hidden = APP; if (!APP) NOVA_SHARE.queue.start({ db, uid: u.uid, now, name: nameOf, beep: () => beep("grab"), quiet: () => ["q", "m", "r", "t"].includes(doing.st), playing: () => doing.st !== "h" }); }
    waiters.forEach(f => f(user));
  }
  // a second person signs in on this computer (ranked on one keyboard). It's a separate connection that only this page holds:
  // nothing is saved, you stay logged in as you, and it ends when they sign out or the page closes.
  async function player2(uname, pass) {
    if (!db || !user) throw new Error("Log in first.");
    if (!/^[A-Za-z0-9_]{3,16}$/.test(uname) || !pass) throw new Error("Type your username and password.");
    const app = firebase.apps.find(a => a.name === "p2") || firebase.initializeApp(CONFIG, "p2"), au = app.auth(), d = app.database();
    let u;
    try {
      await au.setPersistence(firebase.auth.Auth.Persistence.NONE);
      u = (await au.signInWithEmailAndPassword(uname.toLowerCase() + "@sweeper.example", pass)).user;
    } catch (e) {
      throw new Error(/too-many/.test(e.code) ? "Too many tries. Wait a bit and try again." : /network/.test(e.code) ? "No connection." : "Wrong username or password.");
    }
    const out = () => au.signOut().catch(() => {});
    if (u.uid === user.uid) { await out(); throw new Error("That's you! Player 2 needs their own account."); }
    let nm = uname;
    try {
      if ((await d.ref("banned/" + u.uid).get()).val()) { await out(); throw new Error("That account can't play."); }
      const n = (await d.ref("board2/players/" + u.uid + "/name").get()).val(); if (typeof n === "string" && n) nm = n;
      nm = nameOf(u.uid, nm);
    } catch (e) { if (/can't play/.test(e.message)) throw e; }
    const give = async n => { // their Nova XP goes to their own account
      const r = d.ref("acct/" + u.uid), v = (await r.get()).val() || { xp: 0, ic: 0 };
      await r.set({ xp: Math.round((Number(v.xp) || 0) + n), ic: Number.isInteger(v.ic) ? v.ic : 0, t: TS() });
    };
    return { uid: u.uid, name: nm, db: d, out, xp: n => give(n).catch(e => console.error(e)) };
  }
  // logging in and new accounts. Firebase wants an email, so every username gets a made-up one
  const email = n => n.toLowerCase() + "@sweeper.example";
  async function signIn(nm, pass, make, again) {
    if (!/^[A-Za-z0-9_]{3,16}$/.test(nm)) throw new Error("Use 3-16 letters, numbers or _ (no spaces).");
    if (pass.length < 6) throw new Error("Password needs at least 6 characters.");
    const bad = x => NOVA_SHARE.isBad(x, badWords); if (make && (bad(nm) || bad(nm.replace(/_/g, " ")))) throw new Error("Pick a different username.");
    if (make && pass !== again) throw new Error("The passwords don't match.");
    let u;
    try { u = (make ? await auth.createUserWithEmailAndPassword(email(nm), pass) : await auth.signInWithEmailAndPassword(email(nm), pass)).user; } catch (e) {
      throw new Error({ "auth/email-already-in-use": "That username is taken.", "auth/invalid-credential": "Wrong username or password.", "auth/invalid-login-credentials": "Wrong username or password.", "auth/user-not-found": "Wrong username or password.", "auth/wrong-password": "Wrong username or password.", "auth/too-many-requests": "Too many tries. Wait a bit and try again.", "auth/network-request-failed": "No connection." }[e.code] || e.message);
    }
    if ((await db.ref("banned/" + u.uid).get()).val()) { await auth.signOut(); throw new Error("This account was removed by the admin."); }
    let saved = ""; try { saved = (await db.ref("board2/players/" + u.uid + "/name").get()).val() || ""; } catch (e) {}
    store("msMe", { ...load("msMe", {}), name: saved || nm });
  }
  // the login window of the games, so nobody has to leave for the Nova page and come back. In the app it's also where you log out
  let logBox = null;
  function login() {
    if (logBox) return; const from = document.activeElement, veil = logBox = el("div", "nv-login"), box = el("div", "nv-lbox"), close = () => { veil.remove(); logBox = null; if (from && from.focus) from.focus(); }, x = el("button", "", "✕"), h = el("b", "", user ? name : "Your Nova account"), top = el("div", "nv-ltop"), err = el("p", "nv-lerr"); x.setAttribute("aria-label", "Close"); x.onclick = close; top.append(h, x); err.setAttribute("role", "alert"); box.setAttribute("role", "dialog"); box.setAttribute("aria-modal", "true"); box.setAttribute("aria-label", "Your Nova account");
    veil.onpointerdown = e => { if (e.target === veil) { e.preventDefault(); close(); } }; veil.onkeydown = e => { e.stopPropagation(); if (e.key === "Escape") close(); };
    if (user) { const out = el("button", "", "Log out"); out.onclick = async () => { out.disabled = true; await auth.signOut().catch(() => {}); location.reload(); }; box.append(top, el("p", "", `Nova Level ${level()}. Your wins and rating are saved to this account.`), out); }
    else {
      const nm = el("input"), pw = el("input"), pw2 = el("input"), go = el("button", "go"), a = el("button", "", "Log in"), b = el("button", "", "New account"), two = el("div", "tabs"), warn = el("small", "", "Use your first name or a nickname. Do not use your school email, and don't reuse your school password."); let make = false, busy = false;
      nm.placeholder = "Username"; nm.maxLength = 16; nm.autocomplete = "username"; nm.autocapitalize = "none"; nm.spellcheck = false; nm.value = (load("msMe", {}) || {}).name || ""; pw.type = pw2.type = "password"; pw.placeholder = "Password"; pw2.placeholder = "Password again"; pw2.autocomplete = "new-password"; for (const i of [nm, pw, pw2]) i.setAttribute("aria-label", i.placeholder);
      const mode = yes => { make = yes; a.className = yes ? "" : "on"; b.className = yes ? "on" : ""; a.setAttribute("aria-pressed", String(!yes)); b.setAttribute("aria-pressed", String(yes)); pw2.hidden = warn.hidden = !yes; go.textContent = yes ? "Create account" : "Log in"; pw.autocomplete = yes ? "new-password" : "current-password"; err.textContent = ""; }; a.onclick = () => mode(false); b.onclick = () => mode(true); two.append(a, b);
      go.onclick = async () => { if (busy) return; busy = go.disabled = true; err.textContent = ""; try { await signIn(nm.value.trim(), pw.value, make, pw2.value); location.reload(); } catch (e) { err.textContent = e.message; busy = go.disabled = false; } }; // the page starts again as you
      for (const i of [nm, pw, pw2]) i.onkeydown = e => { if (e.key === "Enter") go.click(); }; mode(false); box.append(top, two, nm, pw, pw2, warn, go, err);
    }
    veil.append(box); document.body.append(veil); x.focus({ preventScroll: true });
  }
  // a short buzz in the hand: Android phones can do it from a page, iPhones only in the app. n: 1 a tap, 2 a hit, 3 something big
  const canBuzz = () => !!(window.webkit && webkit.messageHandlers && webkit.messageHandlers.buzz) || (!!navigator.vibrate && matchMedia("(pointer:coarse)").matches);
  function buzz(n) { if (!canBuzz() || load("msBuzz", true) === false) return; try { if (window.webkit && webkit.messageHandlers && webkit.messageHandlers.buzz) webkit.messageHandlers.buzz.postMessage(n); else navigator.vibrate([0, 9, 22, 45][n] || 9); } catch (e) {} }
  if (auth) auth.onAuthStateChanged(u => { gotUser(u); });
  else setTimeout(() => gotUser(null));

  // ===== ping: how long the way to the server and back takes =====
  // N.ping() makes a small sign (three bars and a number) to put anywhere. All signs share one measurement: every 4 s a question with an empty answer, only while a sign can be seen.
  const ping = (() => { const signs = new Set(), last = []; let timer = 0, link = false, was = 0, busy = false;
    const draw = () => { const ms = last.length ? last.slice().sort((a, b) => a - b)[last.length >> 1] : 0, off = !db || (!link && Date.now() - was > 4000), lv = off ? "off" : !ms ? "wait" : ms < 90 ? "good" : ms < 180 ? "fair" : "bad"; // the middle one of the last three, so one slow answer doesn't make it jump
      for (const s of signs) { s.dataset.lv = lv; s.lastChild.textContent = off ? "Offline" : ms ? (ms > 999 ? "999+" : Math.round(ms)) + " ms" : "... ms"; s.title = off ? "No connection to the server" : "Ping: the time to the server and back. Under 90 ms is good."; s.setAttribute("aria-label", off ? "Offline" : ms ? `Ping ${Math.round(ms)} milliseconds` : "Measuring ping"); } };
    const ask = async () => { for (const s of signs) if (!s.isConnected) signs.delete(s); if (!signs.size) { clearInterval(timer); timer = 0; return; } if (busy || document.hidden || ![...signs].some(s => s.offsetParent || s.getClientRects().length)) return; if (!link) return draw();
      busy = true; const t = performance.now(); try { await Promise.race([db.ref("acct/-").get(), new Promise(r => setTimeout(r, 3000))]); if (link) { last.push(performance.now() - t); if (last.length > 3) last.shift(); } } catch (e) {} busy = false; draw(); };
    if (db) db.ref(".info/connected").on("value", s => { link = !!s.val(); was = Date.now(); if (link) ask(); else { last.length = 0; setTimeout(draw, 4100); } });
    return () => { const s = el("span", "nv-ping"), b = el("i"); b.append(el("u"), el("u"), el("u")); s.append(b, el("span")); s.setAttribute("role", "img"); signs.add(s); draw(); if (!timer) timer = setInterval(ask, 4000); setTimeout(ask, 50); return s; }; })();

  // ===== the top bar =====
  let lastErr = ""; // goes with a bug report
  addEventListener("error", e => { lastErr = String(e.message || "").slice(0, 300); }); addEventListener("unhandledrejection", e => { const r = e.reason; lastErr = String((r && r.message) || r || "").slice(0, 300); });
  const bar = el("header", "nv-top"), back = el("a", "", "← Nova"), title = el("div", "t", gameTitle), who = el("a", "nv-chip"), talk = el("button", "nv-talk", "💬");
  back.href = "index.html"; back.title = "Back to all games";
  talk.title = "Chat with everyone on Nova"; talk.setAttribute("aria-label", "Chat"); talk.hidden = true;
  const fb = el("a", "nv-fb", "💡"); // feedback goes to the admin's inbox on the Nova page
  fb.href = "index.html#feedback"; fb.title = "Feedback: bugs, ideas, concerns"; fb.onclick = () => { try { sessionStorage.setItem("msFb", JSON.stringify({ from: gameTitle, err: lastErr })); } catch (e) {} }; fb.setAttribute("aria-label", "Send feedback");
  const bell = el("button", "nv-talk"); bell.hidden = true; // the same switch as Queue notifications in the account box on the Nova page
  const bellDraw = NOVA_SHARE.queue.draw = () => { const on = NOVA_SHARE.queue.on(); bell.textContent = on ? "🔔" : "🔕"; bell.title = `Queue notifications: ${on ? "on" : "off"}`; bell.setAttribute("aria-label", "Queue notifications"); bell.setAttribute("aria-pressed", String(on)); }; bellDraw();
  bell.onclick = () => { const on = !NOVA_SHARE.queue.on(); NOVA_SHARE.queue.set(on); toast(on ? "Queue notifications on: you'll hear when someone is looking for a match" : "Queue notifications off"); };
  // the music in the background (music.js), one switch and one slider for every game: the note in the top bar opens them
  const GAME = { Nova: "nova", "Boxed In": "bx", Skyhook: "sk", Gridpaint: "gp", Quicksand: "qs", Depth: "fa", "Cloud Nine": "c9", Duel: "du", Duckworks: "dw" }[gameTitle] || "gp";
  const music = NOVA_MUSIC(HUB ? "sv" : GAME, () => audio()); // quiet on the Nova page: its mood stays at -1
  const tune = el("button", "nv-talk nv-tune", "🎵"), tunes = el("div", "nv-mpop"); tunes.append(music.slider()); tune.setAttribute("aria-expanded", "false");
  music.draw = () => { const on = music.on(); tune.classList.toggle("off", !on); tune.title = `Music: ${on ? "on" : "off"}`; tune.setAttribute("aria-label", "Music"); }; music.draw();
  let gearFn = null; // a game with its own settings (Duel): the gear takes the place of the note, and the music is in there
  function gear(f) { gearFn = f; tune.classList.remove("off"); music.draw = () => {}; tune.title = "Settings"; tune.setAttribute("aria-label", "Settings"); tune.removeAttribute("aria-expanded"); tune.innerHTML = '<svg viewBox="0 0 11 11" width="22" height="22" fill="currentColor" fill-rule="evenodd" shape-rendering="crispEdges" aria-hidden="true"><path d="M4 0h3v2h1V1h2v2H9v1h2v3H9v1h1v2H8V9H7v2H4V9H3v1H1V8h1V7H0V4h2V3H1V1h2v1h1zM4 4v3h3V4z"/></svg>'; }
  const tuneSet = open => { if (open) { const r = tune.getBoundingClientRect(); tunes.style.top = r.bottom + 6 + "px"; tunes.style.right = Math.max(8, Math.min(innerWidth - 300, innerWidth - r.right)) + "px"; } tunes.classList.toggle("open", open); tune.setAttribute("aria-expanded", String(open)); };
  tune.onclick = () => { if (gearFn) return gearFn(); if (!tunes.isConnected) { document.body.append(tunes); tunes.offsetWidth; } tuneSet(!tunes.classList.contains("open")); };
  document.addEventListener("pointerdown", e => { if (tunes.classList.contains("open") && !tunes.contains(e.target) && !tune.contains(e.target)) tuneSet(false); }, true);
  addEventListener("keydown", e => { if (e.key === "Escape" && tunes.classList.contains("open")) { tuneSet(false); tune.focus(); } }); addEventListener("resize", () => tuneSet(false));
  if (APP) { back.hidden = fb.hidden = true; bar.classList.add("app"); tune.innerHTML = '<svg viewBox="0 0 11 12" width="22" height="24" fill="currentColor" shape-rendering="crispEdges" aria-hidden="true"><path d="M4 0h7v9h-1v1H7V9H6V7h1V6h2V3H6v8H5v1H1v-1H0V9h1V8h3z"/></svg>'; }
  if (APP) bar.append(who, ping(), tune); /* the app has no Nova page to go back to and its name is right below: your account on the left, the connection and the music on the right */ else bar.append(back, title, tune, fb, bell, talk, who); if (!HUB) music.mood(0);
  function chip() {
    if (auth && !user) { who.textContent = APP ? "Log in" : "🔑 Log in"; who.title = "Log in or make an account"; who.setAttribute("role", "button"); who.tabIndex = 0; who.onclick = login; who.onkeydown = e => { if (e.key === "Enter") login(); }; return; }
    who.onclick = APP ? login : null;
    who.textContent = `${iconOf(myIcon()) || "👤 "}${name} · ✦ ${level()}`;
    who.title = auth ? "Your Nova account" : "Playing offline";
  }
  chip();
  const toasts = el("div"); toasts.id = "nv-toasts"; toasts.setAttribute("aria-live", "polite");
  function mount() { if (HUB) return document.body.append(toasts); document.body.prepend(bar); document.body.append(toasts, chatBox); themeFx(); }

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
    const b = el("div", "nv-big"), w = el("b");
    [...text].forEach((ch, i) => { const s = el("span", "", ch === " " ? "\u00a0" : ch); s.style.animationDelay = i * 32 + "ms"; w.append(s); }); // letter by letter
    w.setAttribute("aria-label", text); b.setAttribute("role", "status");
    b.style.setProperty("--c", col); b.append(w); document.body.append(b);
    NOVA_SHARE.party(fest);
    setTimeout(() => b.classList.add("off"), 1500 + text.length * 32); setTimeout(() => b.remove(), 1750 + text.length * 32);
  }
  let fest = {}; // each game sets its own confetti: N.fest({ cols, kind })
  // what a game earned you, for the result card: the Nova bar fills from where it was when the game began
  let markXp = 0;
  const xpMark = () => { markXp = NV ? NV.xp : 0; };
  function xpBar() {
    const gain = NV ? NV.xp - markXp : 0, box = el("div", "nv-prize"); if (!(gain > 0)) { box.hidden = true; return box; }
    const a = info(markXp), b = info(NV.xp), bar = el("div", "nv-bar"), i = el("i"), n = el("b"), from = a.lv === b.lv ? a.into / a.need : 0, to = b.into / b.need;
    i.style.transform = `scaleX(${to})`; bar.append(i);
    if (!REDUCE.matches) i.animate([{ transform: `scaleX(${from})` }, { transform: `scaleX(${to})` }], { duration: 900, delay: 250, easing: "cubic-bezier(.23,1,.32,1)", fill: "backwards" });
    roll(n, 0, gain, v => `+${v} ✦ Nova XP`);
    box.append(n, bar, el("small", "", (b.lv > a.lv ? `Level up! You're level ${b.lv}` : `Level ${b.lv}`) + ` · ${b.need - b.into} to the next one`)); xpMark();
    return box;
  }
  function roll(node, from, to, text = v => v) { // a number that counts up
    if (REDUCE.matches || from === to) { node.textContent = text(to); return; }
    const t0 = performance.now(); (function step(t) { const k = Math.min(1, Math.max(0, (t - t0) / 800)), e = 1 - Math.pow(1 - k, 4); node.textContent = text(Math.round(from + (to - from) * e)); if (k < 1) requestAnimationFrame(step); })(t0);
  }
  function ratingLine(node, line) { // "Rating +16 → 1016": the last number counts
    const m = /([+-]\d+) → (\d+)$/.exec(line); if (!m) { node.textContent = line; return; }
    roll(node, m[2] - m[1], +m[2], v => line.slice(0, line.length - m[2].length) + v);
  }

  // ===== sounds (off when you muted Sweepverse) =====
  let ctx = null;
  const TONES = { tap: [[520, .05]], line: [[660, .06]], box: [[784, .08], [988, .1]], bad: [[180, .16]], win: [[523, .1], [659, .1], [784, .1], [1047, .22]], lose: [[392, .14], [311, .22]], tick: [[880, .03]],
    hop: [[300, .05], [420, .04]], bounce: [[150, .05]], rim: [[1180, .05]], grab: [[560, .03]], throw: [[480, .03], [620, .04]], steal: [[700, .04], [500, .06]], score: [[660, .08], [880, .08], [1100, .16]] };
  function beep(kind) {
    if (load("msMuted", false)) return; if (kind === "win" || kind === "lose") music.duck(3);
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

  // for games that make their own sounds: synth(({ tone, air }) => { ... }). tone = a pitch that slides, air = a puff of filtered noise
  // audio() gives the page's own sound engine, for a game with a lot of sound (Depth): null when it's muted or the browser has none
  function audio() { if (load("msMuted", false)) return null; try { return ctx = ctx || new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { return null; } }
  let hiss = null;
  function synth(play) {
    if (load("msMuted", false)) return;
    try {
      ctx = ctx || new (window.AudioContext || window.webkitAudioContext)();
      const t = ctx.currentTime;
      if (!hiss) { hiss = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate); const d = hiss.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }
      play({
        tone(f0, f1, len, vol, type = "sine", at = 0) { const o = ctx.createOscillator(), g = ctx.createGain(); o.type = type; o.frequency.setValueAtTime(f0, t + at); o.frequency.exponentialRampToValueAtTime(f1, t + at + len); g.gain.setValueAtTime(vol, t + at); g.gain.exponentialRampToValueAtTime(.0008, t + at + len); o.connect(g).connect(ctx.destination); o.start(t + at); o.stop(t + at + len); },
        air(f, q, len, vol, at = 0) { const n = ctx.createBufferSource(), b = ctx.createBiquadFilter(), g = ctx.createGain(); n.buffer = hiss; b.type = "bandpass"; b.frequency.value = f; b.Q.value = q; g.gain.setValueAtTime(.0008, t + at); g.gain.exponentialRampToValueAtTime(vol, t + at + len * .25); g.gain.exponentialRampToValueAtTime(.0008, t + at + len); n.connect(b).connect(g).connect(ctx.destination); n.start(t + at, Math.random() * .5); n.stop(t + at + len); },
      });
    } catch (e) {}
  }

  // ===== presence: the Online list on the Nova page shows what you're doing =====
  // presence/<uid>/tabs/<one per open page> = { map: "bx" | "gp" | "sk", st: what you're doing, since }. Sweepverse writes the same shape.
  let tab = null, doing = { st: "h" };
  function presenceStart() {
    const mine = db.ref("presence/" + user.uid);
    db.ref(".info/connected").on("value", async c => {
      if (!c.val()) return;
      tab = mine.child("tabs").push();
      try {
        await tab.onDisconnect().remove();
        await mine.child("last").onDisconnect().set(TS());
        await tab.set({ map: GAME, since: TS(), ...doing });
        await mine.child("name").set(user.email.split("@")[0]);
      } catch (e) { console.error(e); }
    });
  }
  function status(st, extra = {}) { if ("hqpblsd".includes(st)) talkClose(); /* not with other people any more */ // st: a short code the Nova page turns into words (see doing in shared.js)
    music.mood(st === "h" || st === "q" || st === "r" ? 0 : 1); // softer in the menus. In a dive depthsound.js picks the song
    const next = { st, ...extra };
    if (JSON.stringify(next) === JSON.stringify(doing)) return;
    doing = next;
    if (tab) tab.set({ map: GAME, since: TS(), ...doing }).catch(() => {});
  }

  // ===== chat: the same Global room as Sweepverse and the Nova page =====
  const chatBox = el("aside", "nv-chat"), chatList = el("div", "nv-msgs"), chatNote = el("small", "", "Be kind. Global chat reaches every Nova game."); // the match has its own list, see "talking in a match"
  const chatIn = el("input"), chatSend = el("button", "go", "Send"), chatX = el("button", "", "✕"), chatHead = el("div", "nv-ch");
  chatBox.setAttribute("aria-label", "Nova chat"); chatBox.setAttribute("aria-hidden", "true");
  chatIn.maxLength = 120; chatIn.placeholder = "Message everyone"; chatIn.autocomplete = "off";
  chatX.setAttribute("aria-label", "Close chat");
  chatHead.append(el("b", "", "💬 Global"), chatX);
  const sendRow = el("div", "nv-send"); sendRow.append(chatIn, chatSend);
  chatBox.append(chatHead, chatList, chatNote, sendRow);
  let words = [], mutes = {}, lastSent = 0, chatLoaded = false;
  const hidden = () => new Set(load("msHidden", [])), admin = () => !!user && user.email === "realfish@sweeper.example"; // the database rules decide what the admin may do, not this
  const chat = { box: chatBox, open: v => chatOpen(v), say: t => { chatNote.textContent = t; }, fresh: null }; // the Nova page shows it in a tab
  function chatOpen(open) {
    chatBox.classList.toggle("open", open); chatBox.setAttribute("aria-hidden", String(!open));
    talk.classList.toggle("on", open); talk.classList.remove("dot");
    if (open) { sayBtn.classList.remove("dot"); sideSet(side); chatList.scrollTop = chatList.scrollHeight; if (matchMedia("(pointer:fine)").matches) chatIn.focus(); }
  }
  talk.onclick = () => chatOpen(!chatBox.classList.contains("open"));
  chatX.onclick = () => chatOpen(false);
  addEventListener("keydown", e => { if (e.key === "Escape" && chatBox.classList.contains("open")) chatOpen(false); });
  function chatStart() {
    talk.hidden = false;
    db.ref("words").on("value", s => { words = badWords = Object.values(s.val() || {}).map(String); }, () => {});
    db.ref("mutes").on("value", s => { mutes = s.val() || {}; }, () => {});
    const room = db.ref("chat/global").limitToLast(50);
    room.on("child_added", snap => { const m = chatRow(chatList, "chat/global/", snap); if (m && chatLoaded && m.u !== user.uid && !(chatBox.classList.contains("open") && !inMatch())) { talk.classList.add("dot"); if (chat.fresh) chat.fresh(); } }, () => { chatNote.textContent = "Chat is unavailable right now."; });
    room.on("child_removed", snap => rowGone(chatList, snap.key));
    setTimeout(() => { chatLoaded = true; }, 1500); // old messages don't light the dot
  }
  const rowGone = (list, key) => { const r = list.querySelector(`[data-key="${key}"]`); if (r) r.remove(); };
  function chatRow(list, path, snap) { // adds a message to a list and returns it, or null if you hid that player
    const m = snap.val(); if (!m || hidden().has(m.u)) return null;
    const row = el("div"), who = el("b", "", nameOf(m.u, m.n) + ": "); row.dataset.key = snap.key; row.dataset.u = m.u; row.append(who, NOVA_SHARE.isBad(m.m, words) ? "(message removed)" : String(m.m).slice(0, 120));
    if (m.u !== user.uid) { who.title = "Hide this player's messages"; who.style.cursor = "pointer"; who.onclick = () => { if (!confirm(`Hide messages from ${nameOf(m.u, m.n)}?`)) return; store("msHidden", [...hidden(), m.u]); for (const l of [chatList, matchList]) for (const r of [...l.children]) if (r.dataset.u === m.u) r.remove(); }; }
    if (admin()) { const x = el("button", "nv-del", "🗑"); x.setAttribute("aria-label", "Delete this message"); x.onclick = () => db.ref(path + snap.key).remove().catch(() => {}); row.append(x); }
    list.append(row); while (list.children.length > 60) list.firstChild.remove(); list.scrollTop = list.scrollHeight; return m;
  }
  function send(raw, room) { // returns what's wrong with the message, or "" when it's on its way
    const text = raw.trim().slice(0, 120); if (!text || !db || !user || banned) return "Not sent.";
    const left = (mutes[user.uid] || 0) - now(); if (left > 0) return `You're muted for ${Math.ceil(left / 60000)} more min.`;
    if (Date.now() - lastSent < 3000) return "Slow down a little."; if (/@|\d[\d\s().-]{6,}\d/.test(text)) return "Don't share emails or phone numbers."; if (NOVA_SHARE.isBad(text, words)) return "That message isn't allowed.";
    lastSent = Date.now(); const m = { u: user.uid, n: user.email.split("@")[0], m: text, t: TS() }; if (room !== "global" && !sayUp()) m.q = 1;
    db.ref("chat/" + room).push(m).catch(() => { chatNote.textContent = "Message not sent."; toast("Message not sent."); }); return "";
  }
  function chatPost() { if (!chatIn.value.trim()) return; const e = send(chatIn.value, inMatch() ? mt.id : "global"); chatNote.textContent = e || NOTE[+inMatch()]; if (!e) chatIn.value = ""; }

  // ===== talking in a match: over your head, or only in the chat =====
  // talk.open(id, { at: uid => [element, x, y, below], btn: element, keys: false }) when a match or a room starts, for everybody in it the same id. at = where that person's head is: 0 to 1 across the element
  // (below = the bubble hangs under it, for name cards), null when they can't be seen. btn = where the 💬 button goes. keys: false = Enter does something else in this game, only T opens the line to type in.
  // Messages are in chat/<id>. q: 1 = the sender has "Messages above heads" off (localStorage msSay, also used by sweepverse.html): it only shows in the chat
  const NOTE = ["Be kind. Global chat reaches every Nova game.", "Only the people in this match see these."], sayUp = () => load("msSay", true), matchList = el("div", "nv-msgs"), layer = el("div", "nv-says"), sayBtn = el("button", "nv-say", "💬"), quick = el("div", "nv-quick"), qMsgs = el("div", "nv-qm"), qIn = el("input"), qErr = el("small"), qGo = el("button", "go", "Send"), sws = [el("button", "nv-up"), el("button", "nv-up")], tabG = el("button", "", "Global"), tabM = el("button", "", "Match");
  let mt = null, side = "global"; const inMatch = () => !!mt && side === "match", bubbles = new Map();
  matchList.hidden = true; chatList.after(matchList); chatNote.after(sws[0]); qIn.maxLength = 120; qIn.placeholder = "Say something"; qIn.autocomplete = "off"; qIn.enterKeyHint = "send"; qIn.setAttribute("aria-label", "Message to everyone in this match"); qErr.setAttribute("aria-live", "polite"); sayBtn.title = "Talk (T)"; sayBtn.setAttribute("aria-label", "Talk to everyone in this match");
  { const row = el("div", "nv-send"); row.append(qIn, qGo); quick.append(qMsgs, row, qErr, sws[1]); quick.setAttribute("aria-hidden", "true"); }
  function swDraw() { for (const b of sws) { b.textContent = "💭 Messages above heads: " + (sayUp() ? "on" : "off"); b.setAttribute("aria-pressed", sayUp()); b.hidden = !mt; } }
  for (const b of sws) b.onclick = () => { store("msSay", !sayUp()); swDraw(); if (!sayUp()) { for (const x of bubbles.values()) x.remove(); bubbles.clear(); } };
  function sideSet(s) { side = mt ? s : "global"; const m = inMatch(); chatList.hidden = m; matchList.hidden = !m; tabG.classList.toggle("on", !m); tabM.classList.toggle("on", m); chatIn.placeholder = m ? "Message this match" : "Message everyone"; chatNote.textContent = NOTE[+m]; const l = m ? matchList : chatList; l.scrollTop = l.scrollHeight; }
  tabG.onclick = () => sideSet("global"); tabM.onclick = () => sideSet("match");
  function headDraw() { chatHead.replaceChildren(...(mt ? [tabM, tabG] : [el("b", "", "💬 Global")]), chatX); swDraw(); }
  const quickOpen = v => { if (v === quick.classList.contains("open")) return; quick.classList.toggle("open", v); quick.setAttribute("aria-hidden", String(!v)); qErr.textContent = ""; if (v) { sayBtn.classList.remove("dot"); qMsgs.scrollTop = qMsgs.scrollHeight; qIn.focus({ preventScroll: true }); } else qIn.blur(); };
  const quickSend = () => { if (!qIn.value.trim()) return quickOpen(false); const e = send(qIn.value, mt.id); qErr.textContent = e; if (!e) { qIn.value = ""; quickOpen(false); } };
  qGo.onclick = quickSend; sayBtn.onclick = () => { sayBtn.blur(); quickOpen(!quick.classList.contains("open")); }; for (const k of ["pointerdown", "touchstart", "click"]) for (const e of [quick, sayBtn]) e.addEventListener(k, x => x.stopPropagation()); // the game under it doesn't get these
  qIn.addEventListener("keydown", e => { e.stopPropagation(); if (e.key === "Enter") quickSend(); else if (e.key === "Escape") quickOpen(false); });
  addEventListener("keydown", e => { // before the game sees it
    if (!mt || mt.quiet || e.repeat || e.ctrlKey || e.metaKey || e.altKey || /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName) || quick.classList.contains("open")) return; const a = document.activeElement; if (!(e.code === "KeyT" || (e.code === "Enter" && mt.keys !== false && (!a || a === document.body)))) return; e.preventDefault(); e.stopImmediatePropagation(); quickOpen(true); }, true);
  function bubble(uid, text) {
    const place = mt.at && mt.at(uid); if (!place && uid !== user.uid) return false; const old = bubbles.get(uid); if (old) old.remove(); const b = el("div", "nv-bub"), t = el("span", "", text); b.append(t); layer.append(b); b.w = b.offsetWidth; b.h = b.offsetHeight; b.end = performance.now() + Math.min(9000, 4500 + text.length * 45); bubbles.set(uid, b); requestAnimationFrame(() => requestAnimationFrame(() => b.classList.add("on"))); if (bubbles.size === 1) requestAnimationFrame(bubbleMove); return true;
  }
  function bubbleMove(t) { // every bubble follows its person
    if (!mt || !bubbles.size) return; const W = layer.clientWidth - (chatBox.classList.contains("open") ? chatBox.offsetWidth : 0), H = layer.clientHeight, turn = stage.turned, set = [];
    for (const [uid, b] of bubbles) {
      if (t > b.end + 200) { b.remove(); bubbles.delete(uid); continue; } if (t > b.end) b.classList.remove("on"); const p = (mt.at && mt.at(uid)) || (uid === user.uid && sayBtn.isConnected ? [sayBtn, .5, 0] : null); b.style.visibility = p && W > 150 ? "" : "hidden"; if (!p) continue;
      const r = p[0].getBoundingClientRect(), x = turn ? r.top + p[1] * r.height : r.left + p[1] * r.width, y = turn ? innerWidth - r.right + p[2] * r.width : r.top + p[2] * r.height, X = Math.max(6 + b.w / 2, Math.min(W - 6 - b.w / 2, x)), L = X - b.w / 2; let Y = p[3] ? Math.min(H - b.h - 8, y + 9) : Math.max(b.h + 6, y - 9) - b.h;
      for (const q of set) if (L < q[0] + q[2] + 4 && q[0] < L + b.w + 4 && Y < q[1] + q[3] + 4 && q[1] < Y + b.h + 4) Y = p[3] ? q[1] + q[3] + 9 : q[1] - b.h - 9; set.push([L, Y, b.w, b.h]); // two people close together: one bubble on top of the other
      b.classList.toggle("dn", !!p[3]); b.style.transform = `translate(${L.toFixed(1)}px,${Y.toFixed(1)}px)`; b.style.setProperty("--tip", Math.max(12, Math.min(b.w - 12, x - X + b.w / 2)).toFixed(1) + "px"); }
    requestAnimationFrame(bubbleMove);
  }
  addEventListener("DOMContentLoaded", () => { const end = $("end"), home = $("end-home"); if (end && home) new MutationObserver(() => { if (!mt) return; const to = end.hidden ? mt.btn : home.parentElement; if (to && sayBtn.parentElement !== to) to.append(sayBtn); }).observe(end, { attributes: true, attributeFilter: ["hidden"] }); }); // the button moves along to the result, for a "gg"
  const roof = () => { const f = document.fullscreenElement, home = f && f !== document.documentElement ? f : document.body; if (home && layer.parentElement !== home) home.append(layer, quick); }; document.addEventListener("fullscreenchange", roof);
  function talkOpen(id, o) {
    if (!db || !user) return; id = String(id).replace(/[.#$/[\]]/g, "_"); if (mt && mt.id === id) { Object.assign(mt, o); if (o.btn && !sayBtn.isConnected) o.btn.append(sayBtn); return; }
    talkClose(); const M = mt = { id, ...o }; roof(); matchList.replaceChildren(); qMsgs.replaceChildren(); if (o.btn) o.btn.append(sayBtn); headDraw(); sideSet("match"); M.ref = db.ref("chat/" + id).limitToLast(30);
    M.add = s => { const v = s.val(); if (mt !== M || !v || now() - v.t > 432e5) return; const m = chatRow(matchList, "chat/" + id + "/", s); if (!m) return; const text = NOVA_SHARE.isBad(m.m, words) ? "(message removed)" : String(m.m).slice(0, 120), r = el("div"); r.dataset.key = s.key; r.append(el("b", "", nameOf(m.u, m.n) + ": "), text); qMsgs.append(r); while (qMsgs.children.length > 4) qMsgs.firstChild.remove();
      if (now() - m.t > 6000) return; const up = !m.q && sayUp() && bubble(m.u, text); if (!up && m.u !== user.uid && !quick.classList.contains("open") && !(chatBox.classList.contains("open") && inMatch())) { sayBtn.classList.add("dot"); talk.classList.add("dot"); } };
    M.del = s => { rowGone(matchList, s.key); rowGone(qMsgs, s.key); }; M.ref.on("child_added", M.add, () => {}); M.ref.on("child_removed", M.del, () => {});
  }
  function talkClose() { if (!mt) return; const M = mt; mt = null; M.ref.off("child_added", M.add); M.ref.off("child_removed", M.del); quickOpen(false); qIn.value = ""; for (const b of bubbles.values()) b.remove(); bubbles.clear(); sayBtn.remove(); sayBtn.classList.remove("dot"); headDraw(); sideSet("global"); }
  chatSend.onclick = chatPost;
  chatIn.onkeydown = e => { if (e.key === "Enter") chatPost(); };

  // ===== two people on one computer: the "who's playing" cards (Skyhook, Quicksand, Depth) =====
  // couch(box, { keys: [["W"], ["↑"]], touch, guest, on, onIn: async p => text under their name, note: p => line below, pick: signed in they can still play for fun, change })
  // returns { p2: the signed-in person or null, ranked: true when this game counts, draw, err }
  function couch(box, o) {
    const C = { p2: null, fun: false, get ranked() { return !!C.p2 && !C.fun; }, draw, err: t => { err.textContent = t; } };
    let open = false, sub = "";
    const cards = el("div", "cp"), note = el("p", "cp-note"), err = el("p", "err"), modes = el("div", "tabs cp-pick");
    err.setAttribute("aria-live", "polite"); box.replaceChildren(cards, modes, err, note);
    const keysOf = i => { const k = el("div", "cp-keys"); for (const x of stage.phone && o.touch ? [] : o.keys[i]) { if (!Array.isArray(x)) { k.append(el("kbd", "", x)); continue; } const g = el("span", "cp-key"); g.append(...x[0].split(" ").map(q => el("kbd", "", q)), el("small", "", x[1])); k.append(g); } if (matchMedia("(pointer:coarse)").matches && o.touch) k.append(el("small", "", o.touch[i])); return k; };
    async function signIn(n, p, b) {
      C.err(""); if (!db || !user || banned) return C.err("You need to be logged in first (on the Nova page).");
      b.disabled = true; b.textContent = "Logging in…";
      try { const p2 = await player2(n.value.trim(), p.value); sub = (await o.onIn(p2)) || ""; C.p2 = p2; C.fun = false; open = false; } catch (e) { C.err(e.message); }
      p.value = ""; b.disabled = false; b.textContent = "Log in"; if (C.p2) draw();
    }
    function draw() {
      const me = el("div", "cp-card"), two = el("div", "cp-card"), P = C.p2;
      me.append(el("small", "", "Player 1"), el("b", "", name || "You"), keysOf(0), el("span", "cp-sub", "This is you"));
      two.append(el("small", "", "Player 2"), el("b", "", P ? P.name : "Guest"), keysOf(1));
      if (P) { const b = el("button", "", "Log out"); b.id = "p2-out"; b.onclick = () => { P.out(); C.p2 = null; draw(); }; two.append(el("span", "cp-sub", "✓ " + sub), b); }
      else if (!open) { const b = el("button", "", o.guest); b.id = "p2-open"; b.disabled = !user; b.title = user ? "" : "Log in yourself first, on the Nova page"; b.onclick = () => { open = true; draw(); two.isConnected || box.querySelector("#p2-n").focus(); }; two.append(b); }
      else {
        const f = el("div", "cp-in"), n = el("input"), p = el("input"), go = el("button", "go", "Log in"), x = el("button", "", "Cancel");
        n.id = "p2-n"; p.id = "p2-p"; go.id = "p2-go"; n.maxLength = 16; n.placeholder = "Their username"; p.placeholder = "Their password"; p.type = "password"; n.autocomplete = "off"; p.autocomplete = "new-password"; n.spellcheck = false; n.setAttribute("autocapitalize", "off");
        n.setAttribute("aria-label", "Player 2 username"); p.setAttribute("aria-label", "Player 2 password");
        go.onclick = () => signIn(n, p, go); x.onclick = () => { open = false; C.err(""); draw(); }; n.onkeydown = p.onkeydown = e => { if (e.key === "Enter") go.click(); };
        f.append(n, p, go, x, el("small", "", "You stay logged in too. Their password isn't saved, and they're logged out when this page closes.")); two.append(f);
      }
      cards.replaceChildren(me, two);
      modes.hidden = !P || !o.pick;
      if (P && o.pick) modes.replaceChildren(...[[false, "Ranked"], [true, "Just for fun"]].map(([v, t]) => { const b = el("button", C.fun === v ? "on" : "", t); b.onclick = () => { C.fun = v; draw(); }; return b; }));
      note.textContent = o.note(C); if (o.change) o.change(C);
    }
    addEventListener("pagehide", () => { if (C.p2) C.p2.out(); });
    draw(); return C;
  }

  // ===== a match on a phone: the game takes the whole screen =====
  // stage.open(true) also turns it sideways: full screen locked to landscape where the browser can (Android), otherwise (iPhone, rotation lock) the page itself is drawn turned.
  // While it's open: body.stage, plus .wide or .tall, plus .turned. stage.W x stage.H is the room there is, stage.at(e) where a finger is (0 to 1, as the player sees it).
  const edge = el("i"); edge.style.cssText = "position:fixed;visibility:hidden;pointer-events:none;padding:env(safe-area-inset-top) env(safe-area-inset-right) env(safe-area-inset-bottom) env(safe-area-inset-left)";
  const stage = { safe: { l: 0, r: 0, t: 0, b: 0 }, on: false, side: false, W: 0, H: 0, turned: false,
    get phone() { return matchMedia("(pointer:coarse)").matches && Math.min(innerWidth, innerHeight) <= 540; },
    size() { if (!stage.on) return; const w = innerWidth, h = innerHeight, t = stage.turned = stage.side && h > w, B = document.body; stage.W = t ? h : w; stage.H = t ? w : h; B.classList.toggle("turned", t); B.classList.toggle("wide", stage.W > stage.H); B.classList.toggle("tall", stage.W <= stage.H); B.style.setProperty("--sw", stage.W + "px"); B.style.setProperty("--sh", stage.H + "px");
      if (!edge.isConnected) document.documentElement.append(edge); const c = getComputedStyle(edge), [u, r, d, l] = ["Top", "Right", "Bottom", "Left"].map(k => parseFloat(c["padding" + k]) || 0); stage.safe = t ? { l: u, t: r, r: d, b: l } : { l, t: u, r, b: d }; for (const k in stage.safe) B.style.setProperty("--s" + k, stage.safe[k] + "px"); }, // stage.safe = --sl --sr --st --sb: what the notch and the home bar take, as the player sees it (only on pages with viewport-fit=cover)
    open(side) { if (!stage.phone) return false; stage.on = true; stage.side = !!side; document.body.classList.add("stage"); scrollTo(0, 0); stage.size(); const d = document.documentElement; if (side && d.requestFullscreen && !document.fullscreenElement) d.requestFullscreen({ navigationUI: "hide" }).then(() => screen.orientation.lock("landscape")).catch(() => {}); return true; },
    close() { if (!stage.on) return; stage.on = stage.side = stage.turned = false; document.body.classList.remove("stage", "wide", "tall", "turned"); if (document.fullscreenElement) document.exitFullscreen().catch(() => {}); },
    at(e) { return stage.turned ? [e.clientY / innerHeight, 1 - e.clientX / innerWidth] : [e.clientX / innerWidth, e.clientY / innerHeight]; } };
  addEventListener("resize", stage.size, true);

  if (document.body) mount(); else addEventListener("DOMContentLoaded", mount); // after everything it puts on the page exists

  return {
    status, player2, signIn, login, buzz, canBuzz, APP, ping, gear, nameOf, couch, stage, chat, talk: { open: talkOpen, close: talkClose }, admin, setIcon, CONFIG, banned: () => banned, nv: () => NV, bad: t => NOVA_SHARE.isBad(t, badWords), err: () => lastErr,
    db, auth, TS, now, today, load, store, el, $, REDUCE, dark,
    user: () => user, uid: () => (user ? user.uid : ""), name: () => name, online: () => !!(db && user && !banned),
    onUser, xp, did, level, iconOf, myIcon, toast, celebrate, fest: f => { fest = f; }, xpMark, xpBar, roll, ratingLine, beep, synth, audio, music,
  };
};
