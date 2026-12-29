// Duckworks: machines get more modern with every doubling (used by duckfloor.js, which hands over its brushes as K).
// Level d = how many of STEPS a machine has passed (0 to 13). Every level adds something you can see:
//  1 a base plate with lamps (one lit per doubling)   2 steel instead of wood   3 antenna and dish    4 white hulls with light seams   5 power cells   6 it hovers
//  7 a ring of light   8 two robot ducks   9 dark hulls with glowing edges   10 a force dome   11 a beam into the sky   12 a halo and a third robot   13 black and gold, with stars
// The machines themselves are only drawn once, in duckfloor.js and duckisle.js: while one is painted, every color it uses goes through skin(). wear(g) makes a canvas do that.
window.DUCKTECH = function (K) {
"use strict";
const { P, raw, mix } = K, T = Math.PI * 2, S = Math.sin, C = Math.cos, TOP = 13, THICK = .24;
// per place, per machine: [the color it glows in, the hue of its hull (that part turns to steel, then white, then dark; everything else keeps its color)]
const GLOW = [
  [["#38d6ff", 224], ["#ff6bd6", 35], ["#3dffd0", 173], ["#5fd0ff", 208], ["#ff8a5a", 40], ["#ff8ac8", 40], ["#7dff9a", 104], ["#ffc04a", 40], ["#4fb8ff", 10], ["#9fb0ff", 226], ["#ff7a5a", 212], ["#b28bff", 220]],
  [["#ff6fb0", 160], ["#c79bff", 258], ["#7fe3ff", 270], ["#ffd34d", 22], ["#ff5f94", 268], ["#5fffcf", 28], ["#ffe14a", 162], ["#ff7aa8", 252]],
  [["#8fe6ff", 205], ["#ff7a5c", 26], ["#6fe9ff", 198], ["#7fd0ff", 210], ["#66d9ff", 202], ["#9fd8ff", 26]],
  [["#ff8a2a", 340], ["#ff5a3c", 4], ["#ff7a1f", 212], ["#ff6a1f", 0], ["#5fe0e0", 350], ["#ffcf33", 30]],
  [["#7dff8a", 26], ["#ff6fae", 32], ["#ff5fa0", 128], ["#5fe0ff", 50], ["#8fff7a", 28], ["#ffe14a", 58]],
  [["#ffd34d", 250], ["#4ff0e0", 250], ["#ff7a5c", 250], ["#39e6df", 250], ["#b28bff", 250], ["#ff8fd8", 230]],
  [["#9dff6a", 95], ["#ffb52e", 40], ["#ffa51e", 26], ["#ffd76a", 38], ["#ffe14a", 47], ["#d99bff", 38]],
  [["#ff7a5c", 4], ["#ff9fc4", 340], ["#7dffb0", 25], ["#ffb04a", 14], ["#ffb060", 26], ["#5fe8d8", 18]],
  [["#8fd0ff", 215], ["#ffb0e0", 250], ["#a8b8ff", 255], ["#ff9fd8", 255], ["#ffa0e6", 255], ["#c79bff", 255]],
];
const stage = d => (d >= TOP ? 4 : d >= 9 ? 3 : d >= 4 ? 2 : d >= 2 ? 1 : 0), glow = (k, i, d) => (d >= TOP ? "#ffd76a" : GLOW[k][i][0]);

// ===== colors =====
let on = 0, hue = 0, acc = "#fff", memo = null; const memos = new Map();
function hsl(col) { // "#rgb", "#rrggbb", "#rrggbbaa" to [hue, saturation, lightness, the last two digits]
  let h = col.slice(1); if (h.length < 6) h = [...h].map(c => c + c).join(""); const n = parseInt(h.slice(0, 6), 16), r = (n >> 16) / 255, g = (n >> 8 & 255) / 255, b = (n & 255) / 255, a = Math.max(r, g, b), z = Math.min(r, g, b), l = (a + z) / 2, d = a - z; if (!d) return [0, 0, l, h.slice(6)];
  return [((a === r ? (g - b) / d + 6 : a === g ? (b - r) / d + 2 : (r - g) / d + 4) % 6) * 60, d / (1 - Math.abs(2 * l - 1)), l, h.slice(6)];
}
const hex = (h, s, l, a) => "#" + [0, 8, 4].map(n => { const k = (n + h / 30) % 12, v = l - s * Math.min(l, 1 - l) * Math.max(-1, Math.min(k - 3, 9 - k, 1)); return Math.round(Math.max(0, Math.min(1, v)) * 255).toString(16).padStart(2, "0"); }).join("") + a;
function dye(col, line, blend) {
  let [h, s, l, a] = hsl(col); const far = Math.abs((h - hue + 540) % 360 - 180), wood = h > 12 && h < 58 && s < .64 && l < .85, hull = s < .22 || far < 27 || wood;
  if (on === 1) return !hull ? col : wood || s < .22 ? hex(212, Math.min(.2, s * .5 + .06), l * .92 + .06, a) : hex(h, s * .5, l * .94 + .03, a);
  if (on === 2) return line && l < .55 ? hex(222, .3, .34, a) : !hull ? hex(h, Math.min(1, s * 1.1), l, a) : l < .24 ? hex(226, .4, l + .05, a) : hex(216, .3, .5 + l * .49, a);
  if (line) return l < .6 && a !== "00" ? acc + (a || "e6") : col;
  if (!blend && l > .955) return col; // steam, foam and highlights stay white
  if (!hull) return hex(h, Math.min(1, s * 1.25), Math.min(.72, l * .92 + .08), a);
  return on === 3 ? hex(230, .46, .07 + l * .3, a) : hex(262, .42, .05 + l * .22, a);
}
const skin = (col, line, blend) => { if (typeof col !== "string" || col[0] !== "#") return col; const key = col + (line ? 1 : 0) + (blend ? 1 : 0); let v = memo.get(key); if (!v) memo.set(key, v = dye(col, line, blend)); return v; };
function wear(g) { // colors set on this canvas go through skin() while a machine is being painted
  if (g.worn) return g; g.worn = true; for (const n of ["fillStyle", "strokeStyle"]) { const d = Object.getOwnPropertyDescriptor(CanvasRenderingContext2D.prototype, n); Object.defineProperty(g, n, { get() { return d.get.call(g); }, set(v) { d.set.call(g, on ? skin(v, n === "strokeStyle") : v); } }); }
  for (const n of ["createLinearGradient", "createRadialGradient"]) { const f = g[n]; g[n] = (...a) => { const q = f.apply(g, a); if (on) { const add = q.addColorStop.bind(q); q.addColorStop = (k, v) => add(k, skin(v, false, true)); } return q; }; } return g;
}
function dress(k, i, d, paint) { const s = stage(d); if (!s) return paint(); const key = `${k}.${i}.${s}`; if (!memos.has(key)) memos.set(key, new Map()); on = s; hue = GLOW[k][i][1]; acc = glow(k, i, d); memo = memos.get(key); try { paint(); } finally { on = 0; } }

// ===== light =====
const path = (g, ...p) => { g.beginPath(); p.forEach((q, i) => g[i ? "lineTo" : "moveTo"](q[0], q[1])); };
const neon = (g, col, w = .06) => { const s = on; on = 0; g.lineCap = g.lineJoin = "round"; g.strokeStyle = col + "50"; g.lineWidth = K.U * w * 3; g.stroke(); g.strokeStyle = mix(col, "#ffffff", .35); g.lineWidth = Math.max(.7, K.U * w); g.stroke(); on = s; };
const lamp = (g, m, n, r, col, a = 1) => { const q = g.createRadialGradient(m, n, 0, m, n, r * 3); q.addColorStop(0, col); q.addColorStop(1, col + "00"); g.globalAlpha = a * .7; g.fillStyle = q; g.beginPath(); g.arc(m, n, r * 3, 0, T); g.fill(); g.globalAlpha = a; g.fillStyle = mix(col, "#ffffff", .55); g.beginPath(); g.arc(m, n, r, 0, T); g.fill(); g.globalAlpha = 1; };
const seam = (g, x, y, z, w, d) => { if (on < 2 || K.U < 9) return; path(g, P(x, y + d, z), P(x + w, y + d, z), P(x + w, y, z)); neon(g, acc, .05); }, belt = (g, x, y, z, r) => { if (on < 2 || K.U < 9) return; const [a, b] = P(x, y, z), k = K.U * 1.41 * r; g.beginPath(); g.ellipse(a, b, k, k / 2, 0, 0, Math.PI); neon(g, acc, .05); }; // the light seams in every box and tube

// ===== what is built around a machine. h = how tall it is. All of it stands on the plate, whose top is z = 0 =====
const up = (d, t) => (d ? THICK + (d > 5 ? .5 + S(t * 1.4) * .07 : 0) : 0);
function plate(g, k, i, d) { const s = stage(d), a = glow(k, i, d), col = ["#8a97a8", "#77859a", "#e9eff8", "#1b2244", "#241a3d"][s], X = 0, Y = .05, w = 2.95, e = 2.65;
  if (d > 5) { const [m, n] = P(1.47, 1.37, -THICK), r = K.U * 1.5; g.beginPath(); g.ellipse(m, n, r * 1.1, r * .55, 0, 0, Math.PI); g.lineTo(m - r * .55, n + r * .5); g.quadraticCurveTo(m, n + r * .82, m + r * .55, n + r * .5); g.closePath(); g.fillStyle = mix(col, "#0c1a26", .45); g.fill(); }
  raw.box(g, X, Y, -THICK, w, e, THICK, col); if (s > 1) { path(g, P(X + .12, Y + .12), P(X + w - .12, Y + .12), P(X + w - .12, Y + e - .12), P(X + .12, Y + e - .12)); g.closePath(); neon(g, a, .035); }
  for (let j = 0; j < TOP; j++) { const [m, n] = P(X + .18 + j * .216, Y + e, -THICK / 2), q = K.U * .055; if (j < d) lamp(g, m, n, q, a); else { g.fillStyle = "#0c1a2699"; g.beginPath(); g.arc(m, n, q, 0, T); g.fill(); } }
}
const mast = h => Math.max(1.7, Math.min(4.2, h * .8));
function kit(g, k, i, d, h) { // the parts that stand still, in front of the machine
  const s = stage(d), a = glow(k, i, d), m = s > 2 ? "#39426e" : s > 1 ? "#f3f7fd" : "#93a1b3";
  if (d > 2) { const z = mast(h); raw.tube(g, 2.74, .26, 0, .1, .16, m); path(g, P(2.74, .26, .1), P(2.74, .26, z)); g.lineCap = "round"; g.strokeStyle = "#26324a"; g.lineWidth = K.U * .12; g.stroke(); g.strokeStyle = m; g.lineWidth = K.U * .06; g.stroke(); const [p, q] = P(2.74, .26, z * .72); g.save(); g.translate(p + K.U * .14, q); g.rotate(-.55); g.beginPath(); g.ellipse(0, 0, K.U * .15, K.U * .36, 0, 0, T); g.fillStyle = mix(m, "#ffffff", .3); g.fill(); g.strokeStyle = "#26324a"; g.lineWidth = K.U * .045; g.stroke(); g.beginPath(); g.moveTo(0, 0); g.lineTo(K.U * .24, 0); g.stroke(); g.restore(); const [u, v] = P(2.74, .26, z * .72); lamp(g, u + K.U * .35, v - K.U * .13, K.U * .05, a); }
  if (d > 4) for (const [x, y] of [[.2, 2.48], [.62, 2.52]]) { raw.tube(g, x, y, 0, .15, .1, m); const [p, q] = P(x, y, .1), r = K.U * .16, v = g.createLinearGradient(p - r, 0, p + r, 0); v.addColorStop(0, mix(a, "#ffffff", .75)); v.addColorStop(.5, a); v.addColorStop(1, mix(a, "#0c1a26", .3)); g.fillStyle = v; g.beginPath(); g.ellipse(p, q, r, r / 2, 0, 0, Math.PI); g.ellipse(p, q - K.U * .5, r, r / 2, 0, Math.PI, 0); g.closePath(); g.fill(); raw.tube(g, x, y, .58, .15, .1, m); }
}
function floorlight(g, k, i, d) { const a = glow(k, i, d), [m, n] = P(1.47, 1.37), r = K.U * 1.7, q = g.createRadialGradient(0, 0, 0, 0, 0, r); q.addColorStop(0, a + "b0"); q.addColorStop(.6, a + "38"); q.addColorStop(1, a + "00"); g.save(); g.translate(m, n); g.scale(1, .5); g.fillStyle = q; g.beginPath(); g.arc(0, 0, r, 0, T); g.fill(); g.restore(); for (const R of [.55, 1]) { g.beginPath(); g.ellipse(m, n, r * R * .8, r * R * .4, 0, 0, T); neon(g, a, .04); } }
function dome(g, k, i, d, h) { const a = glow(k, i, d), [m, n] = P(1.47, 1.37), rx = K.U * 2.16, ry = K.U * 1.08, H = K.U * (h + .9), shape = () => { g.beginPath(); g.ellipse(m, n, rx, ry, 0, 0, Math.PI); g.ellipse(m, n, rx, H, 0, Math.PI, T); g.closePath(); }; shape(); const q = g.createLinearGradient(m - rx, 0, m + rx, 0); for (const [e, v] of [[0, "70"], [.16, "1c"], [.5, "08"], [.84, "1c"], [1, "60"]]) q.addColorStop(e, a + v); g.fillStyle = q; g.fill(); shape(); neon(g, a, .025);
  g.save(); shape(); g.clip(); g.strokeStyle = a + "2e"; g.lineWidth = Math.max(.6, K.U * .03); const s = K.U * .52; for (let y = 0, j = 0; y < H + ry; y += s * 1.5, j++) for (let x = -rx - s; x < rx + s; x += s * 1.732) { const X = m + x + (j % 2) * s * .866, Y = n + ry - y; g.beginPath(); for (let e = 0; e < 4; e++) { const w = e / 6 * T - Math.PI / 2; g[e ? "lineTo" : "moveTo"](X + C(w) * s, Y + S(w) * s); } g.stroke(); } g.restore();
  g.save(); g.translate(m - rx * .55, n - H * .55); g.rotate(-1.1); g.fillStyle = "#ffffff42"; g.beginPath(); g.ellipse(0, 0, K.U * .5, K.U * .1, 0, 0, T); g.fill(); g.restore(); }
function halo(g, z, r, a, spin, front, w = .07) { // half a ring of dashes: the far half goes behind the machine, the near half in front
  const [m, n] = P(1.47, 1.37, z), k = K.U * 1.41 * r; for (let j = 0; j < 8; j++) { const b = (j / 8 * T + spin) % T, e = b + T / 8 * .62, near = (b + e) / 2 % T < Math.PI; if (near !== front) continue; g.beginPath(); g.ellipse(m, n, k, k / 2, 0, b, e); neon(g, a, near ? w : w * .7); } }
function robot(g, m, n, a, left, t) { const u = K.U * .3, s = left ? -1 : 1; lamp(g, m, n + u * (1.15 + S(t * 20) * .08), u * .26, a, .9); g.save(); g.translate(m, n); g.scale(s, 1); const q = g.createRadialGradient(-u * .3, -u * .4, 0, 0, 0, u * 1.1); q.addColorStop(0, "#ffffff"); q.addColorStop(1, "#aebbd2"); g.fillStyle = q; g.strokeStyle = "#1c2748"; g.lineWidth = Math.max(.7, u * .14); g.beginPath(); g.ellipse(-u * .15, u * .35, u * .95, u * .6, 0, 0, T); g.fill(); g.stroke(); g.beginPath(); g.arc(u * .2, -u * .4, u * .66, 0, T); g.fill(); g.stroke(); g.fillStyle = "#ff8a2a"; g.beginPath(); g.ellipse(u * .92, -u * .26, u * .34, u * .17, 0, 0, T); g.fill(); g.stroke(); g.fillStyle = "#141c38"; g.beginPath(); g.roundRect(-u * .1, -u * .7, u * .86, u * .36, u * .17); g.fill(); g.fillStyle = a; g.beginPath(); g.arc(u * .42, -u * .52, u * .12, 0, T); g.fill(); g.beginPath(); g.moveTo(0, -u * 1.05); g.lineTo(-u * .1, -u * 1.45); g.stroke(); g.fillStyle = a; g.beginPath(); g.arc(-u * .1, -u * 1.5, u * .13, 0, T); g.fill(); g.restore(); } // its body, head, beak, visor and antenna
function beam(g, k, i, d, h) { const a = glow(k, i, d), [m, n] = P(1.47, 1.37), L = K.U * (h + 4), r = K.U * .95, q = g.createLinearGradient(0, n, 0, n - L); q.addColorStop(0, a + "66"); q.addColorStop(.5, a + "2c"); q.addColorStop(1, a + "00"); g.fillStyle = q; for (const w of [1, .45]) { g.beginPath(); g.moveTo(m - r * w, n); g.lineTo(m - r * w * 1.25, n - L); g.lineTo(m + r * w * 1.25, n - L); g.lineTo(m + r * w, n); g.fill(); } }
// small moving things are painted once per color and size, then only copied
const stamps = new Map(); function stamp(g, key, m, n, r, draw) { const px = Math.max(8, Math.ceil(r * (g.getTransform ? g.getTransform().a : 1) / 4) * 4); key += px; let v = stamps.get(key); if (!v) { if (stamps.size > 300) stamps.clear(); v = document.createElement("canvas"); v.width = v.height = px * 2; const q = v.getContext("2d"); q.scale(px / r, px / r); draw(q, r, r); stamps.set(key, v); } g.drawImage(v, m - r, n - r, r * 2, r * 2); }
function around(g, k, i, d, h, t, front) { // what moves around it. front = the half that's nearer to you
  const a = glow(k, i, d); if (K.U < 7) return;
  if (d > 6) halo(g, Math.min(h * .5, 1.5) + S(t * .9) * .3, 1.42, a, t * .7, front);
  if (d > 11) halo(g, h + .75, .7, a, -t * 1.1 + 40 * T, front, .08);
  if (d >= TOP) for (let j = 0; j < 7; j++) { const w = (t * .35 + j / 7 * T) % T; if (w < Math.PI !== front) continue; const [m, n] = P(1.47, 1.37, h * (.25 + (j * 3 % 7) / 8) + .5), X = m + C(w) * K.U * 2.5, Y = n + S(w) * K.U * 1.1, r = K.U * (.12 + (j % 3) * .05) * (1 + S(t * 4 + j * 2) * .2); g.fillStyle = "#fff3c0"; g.beginPath(); for (let e = 0; e < 8; e++) { const z = e / 8 * T, R = e % 2 ? r * .34 : r * 1.4; g[e ? "lineTo" : "moveTo"](X + C(z) * R, Y + S(z) * R); } g.closePath(); g.fill(); }
  if (d > 7) for (let j = 0, N = d > 11 ? 3 : 2; j < N; j++) { const w = (t * .55 + j / N * T) % T; if (w < Math.PI !== front) continue; const [m, n] = P(1.47, 1.37, Math.min(h, 3.4) * (.55 + j * .16) + .35 + S(t * 2 + j * 2) * .14); const left = S(w) > 0; stamp(g, `r${a}${left}`, m + C(w) * K.U * 2.15, n + S(w) * K.U * .95, K.U * .66, (f, X, Y) => robot(f, X, Y, a, left, 0)); }
  if (front && d > 2) { const [m, n] = P(2.74, .26, mast(h)); g.globalAlpha = .55 + S(t * 4 + i) * .45; stamp(g, `l${a}`, m, n, K.U * .26, (f, X, Y) => lamp(f, X, Y, K.U * .08, a)); g.globalAlpha = 1; }
  if (front && d > 4) { const [m, n] = P(.2, 2.48, .74), [p, q] = P(.62, 2.52, .74); g.beginPath(); g.moveTo(m, n); for (let e = 1; e < 4; e++) g.lineTo(m + (p - m) * e / 4, n + (q - n) * e / 4 - K.U * (.1 + .08 * S(t * 23 + e * 4))); g.lineTo(p, q); neon(g, a, .03); }
}
return { wear, dress, plate, kit, dome, beam, floorlight, around, seam, belt, up, glow, neon, lamp, stage, TOP };
};
