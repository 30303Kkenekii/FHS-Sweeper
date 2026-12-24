// Shared by every Nova page (index.html and the game pages): the chat word filter and the game cosmetics the Locker shows.
(function () {
"use strict";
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

window.NOVA_SHARE = { party,
  bevel,
  // a game calls hold(true) during a ranked match or a timed try, so an update waits for it (10 minutes at most)
  hold: on => { holdUntil = on ? Date.now() + 600000 : 0; },
  isBad: (text, extra) => isBad(text, extra || []),
  // Boxed In pens: [name, color, wins needed] (ranked wins + Normal/Hard bot wins)
  PENS: [["Blue", "#2563eb", 0], ["Red", "#dc2626", 0], ["Green", "#16a34a", 3], ["Purple", "#9333ea", 8], ["Orange", "#ea580c", 15],
    ["Pink", "#db2777", 25], ["Teal", "#0d9488", 40], ["Gold", "#ca8a04", 60], ["Ink", "#1f2937", 100]],
  // Gridpaint inks: [name, color, squares painted needed]
  INKS: [["Ink", "#1f2937", 0], ["Navy", "#1e3a8a", 100], ["Forest", "#166534", 500], ["Berry", "#9d174d", 1500], ["Gold", "#a16207", 4000], ["Rainbow", "rainbow", 10000]],
  // Skyhook jerseys: [name, color, trim, wins needed] and balls: [name, color, lines, wins needed] (any win except Easy bots and unranked same-computer games)
  KITS: [["Cobalt", "#3b82f6", "#dbeafe", 0], ["Ember", "#ef4444", "#fee2e2", 0], ["Moss", "#22c55e", "#dcfce7", 3], ["Grape", "#a855f7", "#f3e8ff", 8], ["Tangerine", "#f97316", "#ffedd5", 15],
    ["Bubblegum", "#ec4899", "#fce7f3", 25], ["Glacier", "#22d3ee", "#ecfeff", 40], ["Gilded", "#eab308", "#422006", 60], ["Blackout", "#334155", "#f43f5e", 90], ["Starlight", "#f1f5f9", "#6366f1", 130]],
  BALLS: [["Classic", "#f08a3c", "#3b1d0a", 0], ["Lime", "#a3e635", "#1a2e05", 5], ["Comet", "#7dd3fc", "#0c4a6e", 12], ["Berry", "#f472b6", "#500724", 22], ["Eight", "#1e293b", "#f8fafc", 35], ["Sun", "#fde047", "#b45309", 55], ["Void", "#7c3aed", "#e9d5ff", 85]],
  // Depth bubble trails: [name, colors, dive rank needed]
  TRAILS: [["Air", ["#d8fbff"], 0], ["Brass", ["#ffc629", "#ffe9a8"], 3], ["Coral", ["#ff7a6b", "#ffc2b8"], 6], ["Kelp", ["#7ee081", "#2f9e5b"], 10], ["Voltage", ["#f4ff5c", "#8dfcff"], 15], ["Ghost", ["#ffffff", "#8fa8b8"], 21], ["Biolume", ["#4ffbe0", "#7b62ff"], 28], ["Royal", ["#ffcf5c", "#c86bff", "#ff5c9d"], 38], ["Abyss", ["#0affef", "#ff2fd0", "#fff34d"], 50]],
  // Quicksand sand: [name, six colors (a game uses the first 3 to 6), grains cleared needed]. Neighbors in a set must stay easy to tell apart
  SANDS: [["Canyon", ["#d9472b", "#1f9e97", "#f2b32c", "#4a58c4", "#e86fa0", "#6fa534"], 0], ["Clear sight", ["#d55e00", "#56b4e9", "#f0e442", "#0b4f8a", "#cc79a7", "#00a676"], 0], ["Candy", ["#ff5d8f", "#4fd3d9", "#ffe066", "#8b4fe0", "#ff9f45", "#57cc7a"], 20000],
    ["Reef", ["#ff6b5e", "#16c5c0", "#fff0b8", "#2a5fd0", "#f59e2b", "#8a4fd6"], 60000], ["Harvest", ["#b5391f", "#e9a23b", "#5b7f2b", "#f3e2bd", "#7a3f68", "#2f7f86"], 150000], ["Neon", ["#ff2e63", "#08e0b8", "#f9f871", "#7a3cff", "#ff8c1a", "#2fa8ff"], 350000],
    ["Jewel", ["#c1123c", "#0d8f6b", "#f6c445", "#2742b8", "#8d3bb5", "#e7e9f5"], 700000], ["Moonrock", ["#e8e4da", "#e0653a", "#4d7ea8", "#f4c95d", "#9a5fb0", "#5fa777"], 1500000]]
};
})();

// The DEPTH title's color by depth, one per place on the way down (the order of LINE in depth.js). Used by the Nova card and depth.html
(() => {
  const INK = ["#8ff5e0", "#7fdc5a", "#9fc8de", "#8f95ff", "#d6c86a", "#2fb5c4", "#ff7ad9", "#e6c05c", "#ff8a4a", "#ff5a26", "#7f8cf5", "#ff3b5c"].map(c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16)));
  const at = q => { const u = Math.max(0, Math.min(INK.length - 1.001, q)), i = Math.floor(u); return `rgb(${INK[i].map((v, j) => Math.round(v + (INK[i + 1][j] - v) * (u - i))).join()})`; };
  NOVA_SHARE.depthInk = (svg, ...places) => { if (svg) svg.querySelectorAll("stop").forEach((s, i) => { const c = at(places[i]); if (s.dlInk !== c) { s.dlInk = c; s.setAttribute("stop-color", c); } }); };
})();
