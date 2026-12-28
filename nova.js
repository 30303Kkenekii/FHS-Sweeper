// Shared code for the Nova page (index.html) and its games: Firebase, the logged-in account, Nova Levels, the theme, the top bar, toasts, sounds,
// the Nova-wide chat and "what you're doing" for the Online list (presence). Needs shared.js and music.js loaded first. Only Sweepverse doesn't use it: it is older and has its own.
// A game calls novaKit() once and keeps the result inside its own closure, so none of it is left on the page.
window.novaKit = function (gameTitle, hub) { // hub: the Nova page itself, which has its own header, chat tab and news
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
    if (u && db && !banned) { presenceStart(); chatStart(); bell.hidden = false; NOVA_SHARE.queue.start({ db, uid: u.uid, now, name: nameOf, beep: () => beep("grab"), quiet: () => ["q", "m", "r", "t"].includes(doing.st), playing: () => doing.st !== "h" }); }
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
  if (auth) auth.onAuthStateChanged(u => { gotUser(u); });
  else setTimeout(() => gotUser(null));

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
  const tuneSet = open => { if (open) { const r = tune.getBoundingClientRect(); tunes.style.top = r.bottom + 6 + "px"; tunes.style.right = Math.max(8, Math.min(innerWidth - 300, innerWidth - r.right)) + "px"; } tunes.classList.toggle("open", open); tune.setAttribute("aria-expanded", String(open)); };
  tune.onclick = () => { if (!tunes.isConnected) { document.body.append(tunes); tunes.offsetWidth; } tuneSet(!tunes.classList.contains("open")); };
  document.addEventListener("pointerdown", e => { if (tunes.classList.contains("open") && !tunes.contains(e.target) && !tune.contains(e.target)) tuneSet(false); }, true);
  addEventListener("keydown", e => { if (e.key === "Escape" && tunes.classList.contains("open")) { tuneSet(false); tune.focus(); } }); addEventListener("resize", () => tuneSet(false));
  bar.append(back, title, tune, fb, bell, talk, who); if (!HUB) music.mood(0);
  function chip() {
    if (auth && !user) { who.textContent = "🔑 Log in"; who.href = "index.html"; who.title = "Log in on the Nova page"; return; }
    who.removeAttribute("href");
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
  function status(st, extra = {}) { // st: a short code the Nova page turns into words (see doing in shared.js)
    music.mood(st === "h" || st === "q" || st === "r" ? 0 : 1); // softer in the menus. In a dive depthsound.js picks the song
    const next = { st, ...extra };
    if (JSON.stringify(next) === JSON.stringify(doing)) return;
    doing = next;
    if (tab) tab.set({ map: GAME, since: TS(), ...doing }).catch(() => {});
  }

  // ===== chat: the same Global room as Sweepverse and the Nova page =====
  const chatBox = el("aside", "nv-chat"), chatList = el("div", "nv-msgs"), chatNote = el("small", "", "Be kind. Global chat reaches every Nova game.");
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
    if (open) { chatList.scrollTop = chatList.scrollHeight; if (matchMedia("(pointer:fine)").matches) chatIn.focus(); }
  }
  talk.onclick = () => chatOpen(!chatBox.classList.contains("open"));
  chatX.onclick = () => chatOpen(false);
  addEventListener("keydown", e => { if (e.key === "Escape" && chatBox.classList.contains("open")) chatOpen(false); });
  function chatStart() {
    talk.hidden = false;
    db.ref("words").on("value", s => { words = badWords = Object.values(s.val() || {}).map(String); }, () => {});
    db.ref("mutes").on("value", s => { mutes = s.val() || {}; }, () => {});
    const room = db.ref("chat/global").limitToLast(50);
    room.on("child_added", snap => {
      const m = snap.val();
      if (!m || hidden().has(m.u)) return;
      const bad = NOVA_SHARE.isBad, row = el("div"), who = el("b", "", nameOf(m.u, m.n) + ": ");
      row.dataset.key = snap.key;
      row.append(who, bad(m.m, words) ? "(message removed)" : String(m.m));
      if (m.u !== user.uid) { who.title = "Hide this player's messages"; who.style.cursor = "pointer"; who.onclick = () => { if (!confirm(`Hide messages from ${nameOf(m.u, m.n)}?`)) return; store("msHidden", [...hidden(), m.u]); for (const r of [...chatList.children]) if (r.dataset.u === m.u) r.remove(); }; } row.dataset.u = m.u;
      if (admin()) { const x = el("button", "nv-del", "🗑"); x.setAttribute("aria-label", "Delete this message"); x.onclick = () => db.ref("chat/global/" + snap.key).remove().catch(() => {}); row.append(x); }
      chatList.append(row);
      while (chatList.children.length > 60) chatList.firstChild.remove();
      chatList.scrollTop = chatList.scrollHeight;
      if (chatLoaded && !chatBox.classList.contains("open") && m.u !== user.uid) { talk.classList.add("dot"); if (chat.fresh) chat.fresh(); }
    }, () => { chatNote.textContent = "Chat is unavailable right now."; });
    room.on("child_removed", snap => { const r = chatList.querySelector(`[data-key="${snap.key}"]`); if (r) r.remove(); });
    setTimeout(() => { chatLoaded = true; }, 1500); // old messages don't light the dot
  }
  function chatPost() {
    const text = chatIn.value.trim().slice(0, 120), say = t => { chatNote.textContent = t; };
    if (!text || !db || !user || banned) return;
    const left = (mutes[user.uid] || 0) - now();
    if (left > 0) return say(`You're muted for ${Math.ceil(left / 60000)} more min.`);
    if (Date.now() - lastSent < 3000) return say("Slow down a little.");
    if (/@|\d[\d\s().-]{6,}\d/.test(text)) return say("Don't share emails or phone numbers.");
    if (NOVA_SHARE.isBad(text, words)) return say("That message isn't allowed.");
    lastSent = Date.now();
    db.ref("chat/global").push({ u: user.uid, n: user.email.split("@")[0], m: text, t: TS() }).catch(() => say("Message not sent."));
    chatIn.value = "";
  }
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
  const stage = { on: false, side: false, W: 0, H: 0, turned: false,
    get phone() { return matchMedia("(pointer:coarse)").matches && Math.min(innerWidth, innerHeight) <= 540; },
    size() { if (!stage.on) return; const w = innerWidth, h = innerHeight, t = stage.turned = stage.side && h > w, B = document.body; stage.W = t ? h : w; stage.H = t ? w : h; B.classList.toggle("turned", t); B.classList.toggle("wide", stage.W > stage.H); B.classList.toggle("tall", stage.W <= stage.H); B.style.setProperty("--sw", stage.W + "px"); B.style.setProperty("--sh", stage.H + "px"); },
    open(side) { if (!stage.phone) return false; stage.on = true; stage.side = !!side; document.body.classList.add("stage"); scrollTo(0, 0); stage.size(); const d = document.documentElement; if (side && d.requestFullscreen && !document.fullscreenElement) d.requestFullscreen({ navigationUI: "hide" }).then(() => screen.orientation.lock("landscape")).catch(() => {}); return true; },
    close() { if (!stage.on) return; stage.on = stage.side = stage.turned = false; document.body.classList.remove("stage", "wide", "tall", "turned"); if (document.fullscreenElement) document.exitFullscreen().catch(() => {}); },
    at(e) { return stage.turned ? [e.clientY / innerHeight, 1 - e.clientX / innerWidth] : [e.clientX / innerWidth, e.clientY / innerHeight]; } };
  addEventListener("resize", stage.size, true);

  if (document.body) mount(); else addEventListener("DOMContentLoaded", mount); // after everything it puts on the page exists

  return {
    status, player2, nameOf, couch, stage, chat, admin, setIcon, CONFIG, banned: () => banned, nv: () => NV, bad: t => NOVA_SHARE.isBad(t, badWords), err: () => lastErr,
    db, auth, TS, now, today, load, store, el, $, REDUCE, dark,
    user: () => user, uid: () => (user ? user.uid : ""), name: () => name, online: () => !!(db && user && !banned),
    onUser, xp, did, level, iconOf, myIcon, toast, celebrate, fest: f => { fest = f; }, xpMark, xpBar, roll, ratingLine, beep, synth, audio, music,
  };
};
