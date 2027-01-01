// Shared by every page (Nova = index.html, and the games): the chat word filter, Nova Levels, today's three, queue notifications and the game cosmetics the Locker shows.
(function () {
"use strict";
// noZoom: iPhones zoom by themselves when a small field gets the cursor and when two fingers touch the screen. The first stops with maximum-scale (there it doesn't take pinching away), the second is stopped in the games
(function () {
  const ios = /iP(hone|ad|od)/.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1), m = document.querySelector("meta[name=viewport]"); if (ios && m && !/maximum-scale/.test(m.content)) m.content += ",maximum-scale=1";
  for (const k of ["gesturestart", "gesturechange"]) document.addEventListener(k, e => { if (document.documentElement.classList.contains("at-game")) e.preventDefault(); }, { passive: false });
  let last = 0, at = [0, 0]; document.addEventListener("touchend", e => { // two quick taps on the same spot where nothing is to press: older iPhones zoom on that whatever the page says
    if (!ios || !document.documentElement.classList.contains("at-game") || !e.changedTouches.length) return; const t = e.changedTouches[0], twice = e.timeStamp - last < 320 && Math.abs(t.clientX - at[0]) + Math.abs(t.clientY - at[1]) < 60; last = e.timeStamp; at = [t.clientX, t.clientY];
    if (twice && e.cancelable && !(e.target.closest && e.target.closest("button,a,input,select,textarea,label,summary,canvas,[role=button],[onclick]"))) e.preventDefault(); }, { passive: false });
})();
// ANYWHERE words are caught even inside longer words; WHOLE words only on their own
const ANYWHERE = ["fuck", "fuk", "fck", "fuc", "phuck", "shit", "sht", "bitch", "btch", "biatch", "cunt", "nigg", "niga", "nibba", "faggot", "fagot",
  "whore", "slut", "pussy", "porn", "penis", "vagina", "dildo", "jizz", "hentai", "blowjob", "boner", "horny", "retard", "bastard", "dumbass", "jackass",
  "asshole", "dickhead", "motherf", "wank", "twat", "tranny", "hitler", "nazi", "rapist", "unalive", "killyour", "pedo", "molest"];
const WHOLE = ["ass", "asses", "azz", "arse", "dick", "dik", "cock", "cok", "cum", "fag", "fk", "fu", "wtf", "stfu", "gtfo", "kys", "kms", "tit", "tits", "titty",
  "sex", "sexy", "hoe", "thot", "boob", "boobs", "anal", "anus", "nude", "nudes", "rape", "milf", "dyke", "chink", "spic", "kike", "coon", "gook", "damn", "crap", "piss"];
const pattern = word => [...word].map(c => c + "+").join(""); // also catches "fuuuck"
const anywhere = new RegExp(ANYWHERE.map(pattern).join("|"));
const whole = new RegExp("^(" + WHOLE.map(pattern).join("|") + ")(s|er|ers|ing|ed)?$");
const strong = new RegExp(["fuck", "nigg", "faggot", "cunt", "motherf", "killyour"].map(pattern).join("|"));
const LEET = { "0": "o", "1": "i", "3": "e", "4": "a", "5": "s", "6": "g", "7": "t", "8": "b", "9": "g", "@": "a", "$": "s", "!": "i", "|": "i", "+": "t", "(": "c", "€": "e", "£": "l",
  // look-alike letters from other alphabets
  "а": "a", "е": "e", "о": "o", "р": "p", "с": "c", "х": "x", "у": "y", "і": "i", "ѕ": "s", "υ": "u", "α": "a", "ο": "o" };
// does this word match, treating * as any one letter ("f*ck", "sh*t")?
const starred = w => w.includes("*") && [...ANYWHERE, ...WHOLE].some(bad => bad.length === w.length && w.replace(/\*/g, "").length > 1 && [...w].every((c, i) => c === "*" || c === bad[i]));
function isBad(text, extraWords) {
  const plain = String(text).normalize("NFKD").replace(/[\u0300-\u036f\u200b-\u200f\ufeff]/g, "").toLowerCase()
    .replace(/[!|(]+(?![a-z0-9])/g, " ").replace(/[^a-z\s]/g, c => LEET[c] || c).replace(/vv/g, "w");
  const words = [];
  let joining = false; // glue spaced-out letters back together: "f u c k", "fu ck"
  const parts = plain.split(/[^a-z*]+/).filter(Boolean);
  for (const part of parts) {
    const short = part.length <= 2;
    if (short && joining) words[words.length - 1] += part; else words.push(part);
    joining = short;
  }
  const all = [...words, ...words.map(w => w.replace(/v/g, "u")), ...parts];
  return all.some(w => anywhere.test(w.replace(/\*/g, "")) || whole.test(w) || starred(w) || extraWords.includes(w)) ||
    strong.test(parts.join("")) || extraWords.some(x => parts.join("").includes(x) && x.length > 3);
}

// ===== the win moment: two bursts from the bottom corners, then it rains down. kind: strip (confetti), paper (torn notebook scraps), drop (paint) =====
function party({ cols = ["#facc15", "#22c55e", "#3b82f6", "#ef4444", "#fff"], kind = "strip", n = 170 } = {}) {
  if (matchMedia("(prefers-reduced-motion:reduce)").matches || document.hidden) return;
  try { if (JSON.parse(localStorage.getItem("msLQ"))) n = Math.round(n * .35); } catch (e) {}
  const cv = document.createElement("canvas"), c = cv.getContext("2d"), z = Math.min(1.5, devicePixelRatio || 1), W = innerWidth, H = innerHeight, bits = [], R = Math.random;
  cv.width = W * z; cv.height = H * z; cv.setAttribute("aria-hidden", "true"); cv.style.cssText = "position:fixed;inset:0;width:100%;height:100%;pointer-events:none;z-index:45"; document.body.append(cv);
  const push = Math.sqrt(H * 1.15) * 1.02;
  for (let i = 0; i < n; i++) { const L = i % 2, rain = i > n * .72, a = (52 + R() * 34) * Math.PI / 180, v = push * (.55 + R() * .5);
    bits.push({ x: rain ? R() * W : L ? -10 : W + 10, y: rain ? -20 - R() * H * .5 : H + 10, vx: rain ? 0 : Math.cos(a) * v * (L ? 1 : -1) * Math.min(1.1, W / 1100 + .35), vy: rain ? 2 : -Math.sin(a) * v, at: rain ? 18 : R() * 9, s: 6 + R() * 7, r: R() * 6.3, w: (R() - .5) * .3, p: R() * 6.3, c: cols[i % cols.length] }); }
  let last = performance.now(), f = 0;
  (function loop(t) {
    const d = Math.min(3, (t - last) / 16.7); last = t; f += d; c.setTransform(z, 0, 0, z, 0, 0); c.clearRect(0, 0, W, H); let live = 0;
    for (const b of bits) {
      if (f < b.at) { live++; continue; }
      b.vy += .55 * d; const slow = Math.pow(kind === "drop" ? .985 : .955, d); b.vx *= slow; b.vy = b.vy > 0 && kind !== "drop" ? Math.min(b.vy, 3.4 + b.s * .1) : b.vy; b.x += (b.vx + (kind === "drop" ? 0 : Math.sin(f * .07 + b.p) * 1.1)) * d; b.y += b.vy * d; b.r += b.w * d;
      if (b.y > H + 30 && b.vy > 0) continue; live++;
      c.save(); c.globalAlpha = Math.max(0, Math.min(1, (210 - f) / 35)); c.translate(b.x, b.y); c.fillStyle = b.c;
      if (kind === "drop") { c.rotate(Math.atan2(b.vy, b.vx)); const l = Math.min(2.2, 1 + Math.hypot(b.vx, b.vy) * .05); c.beginPath(); c.ellipse(0, 0, b.s * .62 * l, b.s * .62 / Math.sqrt(l), 0, 0, 7); c.fill(); }
      else { c.rotate(b.r); c.scale(1, Math.cos(f * .13 + b.p)); if (kind === "paper") { const q = b.s * .9; c.beginPath(); c.moveTo(-q, -q * .8); c.lineTo(q * .8, -q); c.lineTo(q, q * .7); c.lineTo(-q * .7, q); c.fill(); c.fillStyle = "#0000001f"; c.fillRect(-q * .7, -1, q * 1.4, 1.6); } else c.fillRect(-b.s * .7, -b.s * .38, b.s * 1.4, b.s * .76); }
      c.restore();
    }
    if (live && f < 210) requestAnimationFrame(loop); else cv.remove();
  })(last);
}

// ===== updates: when a new version goes live, every open page moves to it =====
// tools/stamp.py writes the build id into each page (<meta name="nova-build">) and into version.json.
// Pages check version.json on load, every 2 minutes and when you come back to the tab.
let holdUntil = 0, updBox = null;
const myBuild = (document.querySelector('meta[name="nova-build"]') || {}).content || "";
async function updCheck() {
  if (!myBuild || location.protocol === "file:") return;
  try {
    const r = await fetch("version.json?t=" + Date.now(), { cache: "no-store" });
    const v = r.ok ? (await r.json()).b : "";
    if (typeof v === "string" && /^[0-9a-f]{6,40}$/.test(v) && v !== myBuild) updStart(v);
  } catch (e) {} // offline: try again later
}
function updGo(v) {
  try { // never loop: if the reload still gets the old page (a slow cache), wait 3 minutes before trying again
    const last = JSON.parse(sessionStorage.getItem("novaUpd") || "null");
    if (last && last.v === v && Date.now() - last.t < 180000) return;
    sessionStorage.setItem("novaUpd", JSON.stringify({ v, t: Date.now() }));
  } catch (e) {}
  location.reload();
}
function updStart(v) {
  if (document.hidden && Date.now() > holdUntil) return updGo(v); // you're not looking: update quietly
  if (updBox) return;
  // a bar at the bottom: a short countdown, or it waits for the end of a match or a timed puzzle
  updBox = document.createElement("div");
  updBox.setAttribute("role", "status");
  updBox.style.cssText = "position:fixed;left:50%;bottom:16px;z-index:99;display:flex;align-items:center;gap:10px;padding:10px 12px 10px 16px;" +
    "background:#0b1020f2;color:#fff;font:bold 14px Tahoma,Verdana,sans-serif;border-left:5px solid #a5b4fc;box-shadow:0 8px 24px #0006;max-width:92vw;" +
    "transform:translate(-50%,12px);opacity:0;transition:transform 220ms cubic-bezier(.23,1,.32,1),opacity 220ms cubic-bezier(.23,1,.32,1)";
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) updBox.style.transform = "translate(-50%,0)";
  const txt = document.createElement("span"), now = document.createElement("button");
  now.textContent = "Update now";
  now.style.cssText = "font:bold 13px Tahoma,sans-serif;padding:5px 10px;cursor:pointer;background:#a5b4fc;color:#0b1020;border:0";
  now.onclick = () => updGo(v);
  updBox.append(txt, now);
  document.body.append(updBox);
  requestAnimationFrame(() => requestAnimationFrame(() => { updBox.style.opacity = "1"; updBox.style.transform = "translate(-50%,0)"; }));
  let left = 15;
  const tick = () => {
    if (Date.now() < holdUntil) { txt.textContent = "✦ Nova has an update. It loads when you finish this one."; left = 5; return; }
    txt.textContent = `✦ Nova has an update. Loading it in ${left}…`;
    if (left-- <= 0) updGo(v);
  };
  tick(); setInterval(tick, 1000);
}
setTimeout(updCheck, 4000);
setInterval(updCheck, 120000);
document.addEventListener("visibilitychange", () => { if (!document.hidden) updCheck(); });

// Box borders need a light and a dark side that both stand out from the panel. Some themes use a shade (or a highlight) that is the same
// color as the panel, which made two sides of every box disappear: this returns a pair you can always see.
const rgbOf = h => { const m = /^#([0-9a-f]{6})$/i.exec(h) ; if (!m) return null; const v = parseInt(m[1], 16); return [v >> 16, v >> 8 & 255, v & 255]; };
const lumOf = c => { const f = c.map(v => { v /= 255; return v <= .03928 ? v / 12.92 : Math.pow((v + .055) / 1.055, 2.4); }); return f[0] * .2126 + f[1] * .7152 + f[2] * .0722; };
const contrast = (a, b) => { const x = lumOf(a), y = lumOf(b); return (Math.max(x, y) + .05) / (Math.min(x, y) + .05); };
function bevel(panel, edge, shade, text) {
  const P = rgbOf(panel), E = rgbOf(edge), D = rgbOf(shade), X = rgbOf(text); if (!P || !E || !D || !X) return [edge, shade];
  const fix = (c, need) => { // step toward the text color until it shows
    let k = c; for (let i = 1; contrast(k, P) < need && i <= 10; i++) k = P.map((v, j) => Math.round(v + (X[j] - v) * i / 10));
    return "#" + k.map(v => v.toString(16).padStart(2, "0")).join("");
  };
  return [contrast(E, P) < 1.6 && contrast(D, P) < 1.6 ? fix(E, 2.4) : contrast(E, P) < 1.25 ? fix(E, 1.6) : edge, contrast(D, P) < 1.45 ? fix(D, 1.7) : shade];
}

// ===== today's three: three small things to do, each in another game, the same for everybody. Each one pays Nova XP, all three keep a streak going =====
// Games report with N.did(key, how much) (nova.js) or novaDid (sweepverse.html). localStorage nvQ_<uid> = { d day, v [done of each], s streak, l last day with all three }, a copy in nq/<uid>
const TRIO = (() => {
  const GAMES = { sv: "Sweepverse", qs: "Quicksand", fa: "Depth", sk: "Skyhook", du: "Duel", bx: "Boxed In", gp: "Gridpaint", c9: "Cloud Nine", dw: "Duckworks" };
  const POOL = { sv: [["sv.dig", "Open 200 squares on any map", 200], ["sv.arc", "Win an Arcade board", 1]], qs: [["qs.clr", "Clear sand 20 times on your own", 20], ["qs.win", "Win a match, or make the top 4 of a battle", 1]], fa: [["fa.k", "Defeat 500 enemies", 500], ["fa.day", "Sink 300 m in the dive of the day", 300]],
    sk: [["sk.hot", "Score 10 points in Hot Hand", 10], ["sk.win", "Win a game, bots count", 1]], du: [["du.gt", "Beat 2 fighters in the Gauntlet", 2], ["du.win", "Win a duel, bots count", 1]], bx: [["bx.pz", "Solve a puzzle", 1], ["bx.win", "Win a game, bots count", 1]], gp: [["gp.mu", "Paint 40 squares of the mural", 40], ["gp.pic", "Finish a picture of your own", 1]], c9: [["c9.n", "Write 30 right numbers", 30], ["c9.all", "Finish a sudoku", 1]], dw: [["dw.duck", "Press 300 ducks", 300], ["dw.catch", "Catch 3 rare ducks", 3]] };
  const EACH = 60, ALL = 120, key = u => "nvQ_" + (u || ""), get = u => { try { return JSON.parse(localStorage.getItem(key(u))) || {}; } catch (e) { return {}; } }, put = (u, s) => { try { localStorage.setItem(key(u), JSON.stringify(s)); } catch (e) {} };
  const before = d => { const t = new Date(d + "T12:00:00"); t.setDate(t.getDate() - 1); return `${t.getFullYear()}-${String(t.getMonth() + 1).padStart(2, "0")}-${String(t.getDate()).padStart(2, "0")}`; };
  const day = () => { const t = new Date(); return `${t.getFullYear()}-${String(t.getMonth() + 1).padStart(2, "0")}-${String(t.getDate()).padStart(2, "0")}`; };
  function list(d = day()) { let h = 2166136261; for (const c of "three" + d) h = Math.imul(h ^ c.charCodeAt(0), 16777619); const roll = n => { h = Math.imul(h ^ (h >>> 15), 2246822519) + 0x6d2b79f5 | 0; return ((h ^ (h >>> 13)) >>> 0) % n; }, g = Object.keys(GAMES).filter(k => k !== "dw" || d > "2026-12-28"), out = []; while (out.length < 3) { const k = g.splice(roll(g.length), 1)[0], t = POOL[k][roll(POOL[k].length)]; out.push({ g: k, game: GAMES[k], key: t[0], text: t[1], n: t[2] }); } return out; }
  function state(u) { const s = get(u), d = day(); return { d, v: s.d === d && Array.isArray(s.v) ? [0, 1, 2].map(i => Math.max(0, Number(s.v[i]) || 0)) : [0, 0, 0], s: s.l === d || s.l === before(d) ? s.s | 0 : 0, l: s.l || "" }; } // a missed day ends the streak
  function did(u, k, n = 1) { // says what to pay: [{ xp, text }], and saves
    const L = list(), i = L.findIndex(t => t.key === k), s = state(u); if (i < 0 || !(n > 0) || s.v[i] >= L[i].n) return []; s.v[i] = Math.min(L[i].n, s.v[i] + n); const out = [], left = L.filter((t, j) => s.v[j] < t.n).length;
    if (s.v[i] >= L[i].n) { out.push({ xp: EACH, text: `Today's three: ${3 - left} of 3` }); if (!left && s.l !== s.d) { s.s++; s.l = s.d; out.push({ xp: ALL + 10 * Math.min(10, s.s), text: s.s > 1 ? `All three, ${s.s} days in a row` : "All three done" }); } } put(u, s); s.done = out.length > 0; T.sent(u, s); return out;
  }
  function join(u, o) { // what another device of yours saved
    if (!o || typeof o.v !== "string") return; const s = state(u), v = o.v.split(",").map(Number), L = list(); if (o.d === s.d) L.forEach((t, i) => { if (v[i] > s.v[i]) s.v[i] = Math.min(t.n, v[i]); }); if (String(o.l || "") > s.l) { s.l = String(o.l); s.s = o.s | 0; } put(u, s);
  }
  let timer = 0; const T = { GAMES, list, state, did, join, EACH, ALL, sent() {}, // sent: replaced once there's a database
    link(db, u, ts) { const w = () => { const s = state(u); clearTimeout(timer); timer = 0; db.ref("nq/" + u).set({ d: s.d, v: s.v.join(), s: s.s, l: s.l, t: ts }).catch(e => console.warn(e)); }; T.sent = (x, s) => { if (x !== u) return; if (s.done) w(); else if (!timer) timer = setTimeout(w, 10000); }; addEventListener("pagehide", () => { if (timer) w(); }); return db.ref("nq/" + u).get().then(q => join(u, q.val())).catch(e => console.warn(e)); } };
  return T;
})();
// Nova Levels, one per account across every game: [level needed, icon], and the XP from one level to the next. Only add icons at the end
const ICONS = [[1, "🙂"], [2, "😎"], [3, "🐱"], [5, "🦊"], [6, "🐸"], [7, "🐼"], [9, "👻"], [10, "👾"], [13, "🤖"], [15, "🐙"], [16, "🐉"],
  [20, "🦄"], [22, "🔥"], [25, "👑"], [28, "🎩"], [30, "🌟"], [35, "🧠"], [40, "☄️"], [45, "🛸"], [50, "🪐"]];
const need = l => 400 + 50 * Math.min(l - 1, 40), info = xp => { let l = 1; xp = Math.max(0, xp || 0); while (xp >= need(l)) { xp -= need(l); l++; } return { lv: l, into: xp, need: need(l) }; };
// What somebody is doing, in words, from their presence tab (N.status in nova.js; Sweepverse writes the name of the map). bad(text) = the word filter, map(m) = a better name for a Sweepverse map
function doing(t, bad, map) {
  const n = Number(t.n) || 0, who = w => (typeof w === "string" && w && !bad(w) ? w : "someone"), bot = ["", "Easy", "Normal", "Hard"][t.b] || "a", pick = (o, or = "") => (Object.hasOwn(o, t.st || "") ? o[t.st] : or);
  if (t.map === "nova") return "✦ in the lobby";
  if (t.map === "bx") return "🔲 Boxed In" + pick({ q: " · looking for a match", m: " · vs " + who(t.w), t: ` · in a game of ${n || 3}`, r: " · in a room", p: t.b === 3 ? " · same-computer game" : ` · practice vs ${["Easy", "Normal", "Hard"][t.b] || "a"} bot` });
  if (t.map === "qs") return "⏳ Quicksand" + pick({ q: " · looking for a match", m: t.br ? " · in a battle royale" : " · vs " + who(t.w), b: t.br ? " · battle royale with bots" : ` · vs ${bot} bot`, l: " · same-computer game", r: " · in a room", s: " · solo" });
  if (t.map === "fa") return "⚓ Depth" + pick({ r: " · in a room", c: ` · dive ${n | 0} with a team`, l: ` · dive ${n | 0}, split screen`, s: ` · dive ${n | 0}` }, " · on the boat");
  if (t.map === "dw") return "🦆 Duckworks";
  if (t.map === "du") return "⚔️ Duel" + pick({ q: " · looking for a match", m: " · vs " + who(t.w), t: " · in a free-for-all", b: " · fighting bots", l: " · same-computer game", r: " · in a room" });
  if (t.map === "c9") return "🪁 Cloud Nine" + pick({ q: " · looking for a race", m: " · racing " + who(t.w), t: t.w ? " · sharing a board with " + who(t.w) : " · on a shared board", b: ` · against the ${bot} bot`, r: " · in a room", d: ` · Daily #${n}`, s: " · solving" });
  if (t.map === "sk") return "🏀 Skyhook" + pick({ q: " · looking for a match", m: " · vs " + who(t.w), b: ` · vs ${bot} bot`, l: " · same-computer game", r: " · in a 2v2 room", t: " · 2v2" });
  if (t.map === "gp") return "🎨 Gridpaint" + pick({ mu: ` · Mural #${n}`, d: ` · Daily #${n}`, qk: " · quick puzzle", bk: " · sketchbook", cp: " · in color" });
  const SV = { easy: "Easy", medium: "Medium", hard: "Hard map", daily: "Daily", ability: "Ability map", duel: "a duel" }, m = Object.hasOwn(SV, t.map || "") ? (map && map(t.map)) || SV[t.map] : "";
  return "💣 Sweepverse" + (m ? " · " + m : "");
}
window.NOVA_SHARE = { party, trio: TRIO, ICONS, info, doing,
  NEWS: "2026-12-31c", // raise it with every post in news.js: it lights the red dot
  bevel,
  // a game calls hold(true) during a ranked match or a timed try, so an update waits for it (10 minutes at most)
  hold: on => { holdUntil = on ? Date.now() + 600000 : 0; },
  isBad: (text, extra) => isBad(text, extra || []),
  // Boxed In pens: [name, color, wins needed] (ranked wins + Normal/Hard bot wins)
  PENS: [["Blue", "#2563eb", 0], ["Red", "#dc2626", 0], ["Green", "#16a34a", 3], ["Purple", "#9333ea", 8], ["Orange", "#ea580c", 15],
    ["Pink", "#db2777", 25], ["Teal", "#0d9488", 40], ["Gold", "#ca8a04", 60], ["Ink", "#1f2937", 100], ["Coral", "#ff5a4d", 140], ["Lagoon", "#0891b2", 190], ["Lime", "#65a30d", 250]],
  // Gridpaint inks: [name, color, squares painted needed]
  INKS: [["Ink", "#1f2937", 0], ["Navy", "#1e3a8a", 100], ["Forest", "#166534", 500], ["Berry", "#9d174d", 1500], ["Gold", "#a16207", 4000], ["Rainbow", "rainbow", 10000], ["Copper", "#b4532a", 14000], ["Ultramarine", "#2f3fe0", 20000], ["Magenta", "#c0168f", 30000]],
  // Skyhook jerseys: [name, color, trim, wins needed] and balls: [name, color, lines, wins needed] (any win except Easy bots and unranked same-computer games)
  KITS: [["Cobalt", "#3b82f6", "#dbeafe", 0], ["Ember", "#ef4444", "#fee2e2", 0], ["Moss", "#22c55e", "#dcfce7", 3], ["Grape", "#a855f7", "#f3e8ff", 8], ["Tangerine", "#f97316", "#ffedd5", 15],
    ["Bubblegum", "#ec4899", "#fce7f3", 25], ["Glacier", "#22d3ee", "#ecfeff", 40], ["Gilded", "#eab308", "#422006", 60], ["Blackout", "#334155", "#f43f5e", 90], ["Starlight", "#f1f5f9", "#6366f1", 130], ["Sunset", "#fb7185", "#fde68a", 170], ["Toxic", "#84cc16", "#1a2e05", 220], ["Royal", "#4338ca", "#fbbf24", 300]],
  BALLS: [["Classic", "#f08a3c", "#3b1d0a", 0], ["Lime", "#a3e635", "#1a2e05", 5], ["Comet", "#7dd3fc", "#0c4a6e", 12], ["Berry", "#f472b6", "#500724", 22], ["Eight", "#1e293b", "#f8fafc", 35], ["Sun", "#fde047", "#b45309", 55], ["Void", "#7c3aed", "#e9d5ff", 85], ["Melon", "#4ade80", "#dc2626", 120], ["Frost", "#e0f2fe", "#0284c7", 160], ["Lava", "#dc2626", "#fde047", 220]],
  // Depth bubble trails: [name, colors, dive rank needed]
  TRAILS: [["Air", ["#d8fbff"], 0], ["Brass", ["#ffc629", "#ffe9a8"], 3], ["Coral", ["#ff7a6b", "#ffc2b8"], 6], ["Kelp", ["#7ee081", "#2f9e5b"], 10], ["Voltage", ["#f4ff5c", "#8dfcff"], 15], ["Ghost", ["#ffffff", "#8fa8b8"], 21], ["Biolume", ["#4ffbe0", "#7b62ff"], 28], ["Royal", ["#ffcf5c", "#c86bff", "#ff5c9d"], 38], ["Abyss", ["#0affef", "#ff2fd0", "#fff34d"], 50]],
  // Quicksand sand: [name, six colors (a game uses the first 3 to 6), grains cleared needed]. Neighbors in a set must stay easy to tell apart
  SANDS: [["Canyon", ["#d9472b", "#1f9e97", "#f2b32c", "#4a58c4", "#e86fa0", "#6fa534"], 0], ["Clear sight", ["#d55e00", "#56b4e9", "#f0e442", "#0b4f8a", "#cc79a7", "#00a676"], 0], ["Candy", ["#ff5d8f", "#4fd3d9", "#ffe066", "#8b4fe0", "#ff9f45", "#57cc7a"], 20000],
    ["Reef", ["#ff6b5e", "#16c5c0", "#fff0b8", "#2a5fd0", "#f59e2b", "#8a4fd6"], 60000], ["Harvest", ["#b5391f", "#e9a23b", "#5b7f2b", "#f3e2bd", "#7a3f68", "#2f7f86"], 150000], ["Neon", ["#ff2e63", "#08e0b8", "#f9f871", "#7a3cff", "#ff8c1a", "#2fa8ff"], 350000],
    ["Jewel", ["#c1123c", "#0d8f6b", "#f6c445", "#2742b8", "#8d3bb5", "#e7e9f5"], 700000], ["Moonrock", ["#e8e4da", "#e0653a", "#4d7ea8", "#f4c95d", "#9a5fb0", "#5fa777"], 1500000], ["Tide pool", ["#0077b6", "#ffd166", "#ef476f", "#06d6a0", "#6a4c93", "#f78c3b"], 2500000], ["Festival", ["#e63946", "#ffb703", "#219ebc", "#8ac926", "#ff70a6", "#5a189a"], 4000000]],
  // Cloud Nine kites: [name, three colors, meters climbed needed]. The order is also the shape (kite() in kites.js)
  // Duel's fighters and swords: [name, wins needed]. The pictures are in duelart.js, in the same order. Only add at the end
  DUELISTS: [["Fencer", 0], ["Musketeer", 0], ["Ronin", 0], ["Knight", 0], ["Frog", 2], ["Chef", 4], ["Ninja", 7], ["Skeleton", 11], ["Astronaut", 16], ["Cactus", 22], ["Goose", 29], ["Wizard", 37], ["Robot", 46], ["King", 60], ["Nova", 100]],
  BLADES: [["Saber", 0], ["Rapier", 0], ["Katana", 1], ["Bone", 5], ["Baguette", 9], ["Icicle", 13], ["Swordfish", 19], ["Pencil", 25], ["Umbrella", 33], ["Laser", 52], ["Starblade", 80]],
  KITES: [["Diamond", ["#ff5d4a", "#ffcf3d", "#ffffff"], 0], ["Delta", ["#2f7de0", "#bfe7ff", "#ffcf3d"], 0], ["Goldfish", ["#ff8a2b", "#ffd166", "#fff4d6"], 300], ["Box", ["#12a08a", "#f6e7b4", "#ff5d4a"], 800], ["Swallow", ["#253a8e", "#f4efe2", "#ff5d4a"], 1600],
    ["Manta", ["#6a4bd0", "#c9b8ff", "#ff9ec4"], 3000], ["Lantern", ["#d92f4b", "#ffb52e", "#ffe9a8"], 5000], ["Dragon", ["#1f9d55", "#ffd23f", "#ff5d4a"], 8000], ["Paper plane", ["#ffffff", "#c9d8f2", "#ff5d4a"], 13000], ["Star", ["#ffc21f", "#fff3b8", "#ff7a59"], 21000], ["Moon", ["#f3eedd", "#cfc6ea", "#7f8cf5"], 35000]]
};
})();

// The DEPTH title's color by depth, one per place on the way down (the order of LINE in depth.js). Used by the Nova card and depth.html
(() => {
  const INK = ["#8ff5e0", "#7fdc5a", "#9fc8de", "#8f95ff", "#d6c86a", "#2fb5c4", "#ff7ad9", "#e6c05c", "#ff8a4a", "#ff5a26", "#7f8cf5", "#ff3b5c", "#a9d6cf", "#f0dfa8", "#ff9ab8", "#ff8a2e", "#c9ff6b", "#a9ecff", "#f0be52", "#c9b8ff", "#8f7dff", "#ff5a2e"].map(c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16)));
  const at = q => { const u = Math.max(0, Math.min(INK.length - 1.001, q)), i = Math.floor(u); return `rgb(${INK[i].map((v, j) => Math.round(v + (INK[i + 1][j] - v) * (u - i))).join()})`; };
  NOVA_SHARE.depthInk = (svg, ...places) => { if (svg) svg.querySelectorAll("stop").forEach((s, i) => { const c = at(places[i]); if (s.dlInk !== c) { s.dlInk = c; s.setAttribute("stop-color", c); } }); };
})();

// Queue notifications: "Sam is looking for a Skyhook match", on every page, with a button that takes you straight there.
// o = { db, uid, now() server time, quiet() true while you're searching or in a match, playing() true in the middle of a game (then it opens in a new tab), name(uid, saved name), beep() }
// The switch is saved on this device (msQN) and in prefs/<uid>, so it follows the account. It starts on.
(() => {
  const LIVE = 40000, SHOW = 14000, EVERY = 30000, AGAIN = 300000, LATER = 1800000; // ms: how old an entry can be, how long a card stays, the pause between two cards, and before the same person shows up again (after "Not now")
  const get = (k, d) => { try { const v = JSON.parse(localStorage.getItem(k)); return v == null ? d : v; } catch (e) { return d; } }, put = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} };
  const WAITS = [["bx", "Boxed In", "boxedin.html"], ["sk", "Skyhook", "skyhook.html"], ["qs", "Quicksand", "quicksand.html"], ["c9", "Cloud Nine", "cloudnine.html"], ["du", "Duel", "duel.html"]];
  const ROOMS = [["sk", "is looking for players for Skyhook 2v2", "skyhook.html"], ["qs", "wants to play Quicksand", "quicksand.html"], ["qr", "has a Quicksand battle royale open", "quicksand.html", "battle"], ["fa", "is looking for divers in Depth", "depth.html"], ["c9", "has a sudoku open in Cloud Nine", "cloudnine.html"], ["du", "wants to play a Duel free-for-all", "duel.html"], ["bg", "has a Boxed In table open", "boxedin.html"]];
  const css = `.qn{position:fixed;z-index:9990;right:12px;top:64px;width:min(320px,calc(100vw - 24px));box-sizing:border-box;padding:12px 14px 13px;border:2px solid #e8b84a;border-radius:2px;background:#12162a;color:#f3f1ea;font:500 15px/1.35 system-ui,sans-serif;box-shadow:0 8px 26px #0008;transition:transform 220ms cubic-bezier(.23,1,.32,1),opacity 220ms cubic-bezier(.23,1,.32,1)}
.qn.off{transform:translateX(24px);opacity:0;pointer-events:none}.qn b{overflow-wrap:anywhere}.qn div{display:flex;gap:8px;margin-top:10px}
.qn button{flex:1;margin:0;min-height:36px;padding:6px 10px;border:1px solid #59608a;border-radius:2px;background:#232a4a;color:#f3f1ea;font:700 14px system-ui,sans-serif;box-shadow:none;cursor:pointer}.qn .y{border-color:#e8b84a;background:#e8b84a;color:#1a1405}
.qn button:focus-visible{outline:3px solid #fff;outline-offset:1px}@media (prefers-reduced-motion:reduce){.qn{transition:opacity 220ms}.qn.off{transform:none}}
@media (min-width:760px){.qn{top:auto;bottom:16px;right:auto;left:16px}.qn.off{transform:translateX(-24px)}}@media (min-width:760px) and (prefers-reduced-motion:reduce){.qn.off{transform:none}}`; // bottom left: every game keeps its score at the top
  const isOn = () => get("msQN", {}).on !== false;
  let cur = null;
  function watch(o) {
    const seen = new Map(), refs = [], list = (src, items) => { for (const [k, e] of seen) if (e.src === src && !items.some(x => x.k === k)) seen.delete(k); for (const x of items) seen.set(x.k, { ...x, src, at: (seen.get(x.k) || x).at || Date.now() }); tick(); };
    const listen = (path, f) => { const r = o.db.ref(path), cb = r.on("value", s => { try { list(path, f(s.val()) || []); } catch (e) { console.error(e); } }, () => {}); refs.push([r, cb]); };
    const ok = v => v && typeof v === "object" && typeof v.u === "string" && v.u !== o.uid;
    for (const [g, n, page] of WAITS) listen(g + "/wait", v => (ok(v) ? [{ k: g + v.u, u: v.u, n: v.n, t: v.t, say: `is looking for a ${n} match`, go: page + "#ranked" }] : []));
    for (const [g, say, page, param] of ROOMS) listen(g + "/open", v => (ok(v) && /^[A-Z]{4}$/.test(v.c) ? [{ k: g + "o" + v.u, u: v.u, t: v.t, say, go: `${page}?${param || "room"}=${v.c}` }] : []));
    listen("duel/q", v => Object.entries(v || {}).filter(([u, e]) => u !== o.uid && e).map(([u, e]) => ({ k: "d" + u, u, n: e.n, t: e.h, say: e.k === "t" ? "is looking for players for a 2v2 duel in Sweepverse" : "is looking for a duel in Sweepverse", go: "sweepverse.html?map=duel#" + (e.k === "t" ? "find2" : "find") })));
    let card = null, gone = 0, last = 0; const quiet = () => { const now = Date.now(), q = get("msQSeen", {}); for (const k in q) if (!(q[k] > now)) delete q[k]; return q; };
    const mute = (k, ms) => { const q = quiet(); q[k] = Date.now() + ms; put("msQSeen", q); };
    function close() { if (!card) return; const c = card.el; clearTimeout(gone); card = null; last = Date.now(); c.classList.add("off"); setTimeout(() => c.remove(), 240); }
    function show(e) {
      const el = (t, c, x) => { const n = document.createElement(t); if (c) n.className = c; if (x) n.textContent = x; return n; }, box = el("div", "qn off"), p = el("span"), row = el("div"), yes = el("button", "y", "Play"), no = el("button", "", "Not now"); box.setAttribute("role", "status");
      p.append(el("b", "", String(o.name(e.u, e.n || "Someone") || "Someone").slice(0, 16)), " " + e.say); row.append(yes, no); box.append(p, row); document.body.append(box); card = { k: e.k, el: box }; mute(e.k, AGAIN);
      no.onclick = () => { mute(e.k, LATER); close(); };
      yes.onclick = () => { close(); if (o.playing()) return void window.open(e.go, "_blank"); const u = new URL(e.go, location.href), same = u.pathname + u.search === location.pathname + location.search; location.href = u.href; if (same) location.reload(); };
      requestAnimationFrame(() => requestAnimationFrame(() => box.classList.remove("off"))); gone = setTimeout(close, SHOW); o.beep();
    }
    function tick() {
      const now = o.now(), live = e => e && now - Number(e.t) < LIVE; if (card && (!isOn() || o.quiet() || !live(seen.get(card.k)))) close(); // they found somebody or stopped looking
      if (card || !isOn() || document.hidden || o.quiet() || Date.now() - last < EVERY) return; const q = quiet();
      for (const e of seen.values()) if (live(e) && !q[e.k] && Date.now() - e.at > 1200) return show(e); // a moment first: most searches with someone waiting end at once
    }
    const beat = setInterval(tick, 1000);
    o.db.ref("prefs/" + o.uid).once("value").then(s => { const v = s.val(), mine = get("msQN", {}); if (v && typeof v.q === "boolean" && !(mine.u === o.uid && mine.t > v.t)) { put("msQN", { on: v.q, t: v.t, u: o.uid }); NOVA_SHARE.queue.draw(); } }).catch(() => {});
    return { o, tick, stop() { clearInterval(beat); close(); for (const [r, cb] of refs) r.off("value", cb); } };
  }
  const Q = NOVA_SHARE.queue = { on: isOn, draw() {}, // draw: what a page does when the switch changes
    start(o) { Q.stop(); if (!document.getElementById("qn-css")) { const s = document.createElement("style"); s.id = "qn-css"; s.textContent = css; document.head.append(s); } cur = watch(o); }, stop() { if (cur) cur.stop(); cur = null; },
    set(on) { const o = cur && cur.o, t = o ? Math.round(o.now()) : Date.now(); put("msQN", { on, t, u: o ? o.uid : "" }); if (o) o.db.ref("prefs/" + o.uid).set({ q: on, t }).catch(() => {}); if (cur) cur.tick(); Q.draw(); } };
})();
