// Duel's game engine (used by duel.html). No drawing and no network in here.
// A match is a pure function of (seed, setup, button presses), so online play only sends presses and every screen works out the same game.
// That only holds while this file sticks to + - * / and Math.sqrt/floor/min/max/abs/imul: use sn() and cs(), never Math.sin or Math.random.
(function (root) {
"use strict";
const { floor, sqrt, min, max, abs, imul } = Math, TAU = 6.283185307179586;
const W = 384, H = 216, CAP = 18000; // the arena in pixels. CAP: after 5:00 whoever is ahead wins, or the next hit does
function sn(x) { // sine from plain arithmetic
  x = x / TAU; x = (x - floor(x + .5)) * TAU; if (x > TAU / 4) x = TAU / 2 - x; else if (x < -TAU / 4) x = -TAU / 2 - x;
  const q = x * x; return x * (1 - q / 6 * (1 - q / 20 * (1 - q / 42 * (1 - q / 72))));
}
const cs = x => sn(x + TAU / 4);

// ===== the maps =====
// solid [x, y, w, h], plat [x, y, w] (jump up through it), move [x, y, w, dx, dy, frames a round, start 0..1] (a plat that rides around its spot), bouncy [x, y, w], vent [x, w] (blows upward now and then),
// spawn [x, y] for up to four, pit: no floor in the gaps (you fall out of the sky again), ice, g gravity. New ones go at the end: rooms save the position in this list
const MAPS = [
  { n: "Quarry", solid: [[0, 188, 384, 28], [0, 150, 70, 38], [150, 160, 84, 28], [314, 150, 70, 38]], plat: [[86, 114, 60], [238, 114, 60], [18, 82, 46], [320, 82, 46], [152, 72, 80]], spawn: [[40, 150], [344, 150], [120, 188], [264, 188]] },
  { n: "Rooftops", pit: 1, solid: [[12, 152, 122, 90], [250, 152, 122, 90], [164, 176, 56, 60]], plat: [[40, 108, 62], [282, 108, 62], [140, 124, 40], [204, 124, 40], [158, 74, 68]], spawn: [[40, 152], [344, 152], [100, 152], [284, 152]] },
  { n: "Galleon", pit: 1, solid: [[34, 176, 316, 28], [34, 148, 56, 28], [306, 156, 44, 20]], plat: [[104, 128, 86], [206, 136, 86], [120, 88, 54], [226, 96, 46], [172, 52, 46]], spawn: [[60, 148], [328, 156], [120, 176], [264, 176]] },
  { n: "Clock tower", solid: [[0, 188, 384, 28]], plat: [[14, 140, 50], [320, 140, 50], [160, 64, 64]], move: [[168, 144, 48, 66, 0, 420, 0], [84, 100, 44, 0, 32, 340, 0], [256, 100, 44, 0, 32, 340, .5]], spawn: [[38, 140], [346, 140], [120, 188], [264, 188]] },
  { n: "Glacier", ice: 1, solid: [[0, 188, 384, 28], [0, 162, 70, 26], [120, 176, 50, 12], [250, 166, 134, 22]], plat: [[76, 124, 58], [186, 132, 54], [300, 122, 58], [26, 92, 50], [140, 84, 56], [238, 88, 54]], spawn: [[32, 162], [350, 166], [142, 176], [280, 166]] },
  { n: "Toadstools", solid: [[0, 188, 384, 28]], bouncy: [[62, 168, 42], [280, 168, 42], [171, 150, 42]], plat: [[14, 116, 52], [318, 116, 52], [110, 96, 56], [218, 96, 56], [164, 52, 56]], spawn: [[30, 188], [354, 188], [140, 188], [244, 188]] },
  { n: "Foundry", solid: [[0, 188, 384, 28], [152, 172, 80, 16]], plat: [[16, 142, 54], [314, 142, 54], [142, 124, 100], [56, 92, 52], [276, 92, 52], [166, 76, 52]], vent: [[92, 30], [262, 30]], spawn: [[42, 142], [342, 142], [170, 172], [214, 172]] },
  { n: "Moon", g: .55, solid: [[0, 188, 384, 28], [0, 168, 78, 20], [306, 168, 78, 20]], plat: [[104, 132, 50], [230, 132, 50], [26, 104, 46], [312, 104, 46], [164, 84, 56]], spawn: [[40, 168], [344, 168], [140, 188], [244, 188]] },
  { n: "Night train", pit: 1, solid: [[4, 168, 114, 22], [135, 168, 114, 22], [266, 168, 114, 22], [44, 155, 30, 13], [310, 155, 30, 13]], plat: [[78, 126, 60], [246, 126, 60], [162, 116, 60], [30, 90, 46], [308, 90, 46], [162, 72, 60]], spawn: [[24, 168], [360, 168], [156, 168], [228, 168]] },
];
const VENT = { every: 230, on: 80 }, BOUNCE = 6.1;
const ventOn = (s, i) => (s[F] + i * 115) % VENT.every < VENT.on;
const moveAt = (m, f) => { const a = (f / m[5] + m[6]) * TAU; return [m[0] + m[3] * sn(a), m[1] + m[4] * sn(a)]; };

// ===== modifiers. k: two of the same kind never come together. New ones go at the end: saved picks use the position =====
const CARDS = [
  { n: "House rules", d: "Nothing funny going on.", k: "" },
  { n: "Low gravity", d: "Everybody floats.", k: "air", g: .5 },
  { n: "Fast hands", d: "The arrow swings twice as fast.", k: "aim", sw: 2 },
  { n: "Two swords", d: "Throw one, keep one.", k: "count", two: 1 },
  { n: "Boomerang", d: "Swords turn around and come back.", k: "path", back: 1 },
  { n: "Rubber blades", d: "Swords bounce three times.", k: "hit", bnc: 3 },
  { n: "Buster swords", d: "Huge blades. Harder to dodge.", k: "blade", big: 2 },
  { n: "Pocket size", d: "Tiny fighters.", k: "size", sz: .65 },
  { n: "Giants", d: "Big fighters, big targets.", k: "size", sz: 1.5 },
  { n: "Fresh ice", d: "Good luck stopping.", k: "floor", ice: 1 },
  { n: "Lights out", d: "You only see what's close.", k: "dark", dark: 1 },
  { n: "Laser throw", d: "Swords fly in a straight line.", k: "path", sg: 0 },
  { n: "Sugar rush", d: "Everybody runs faster.", k: "legs", run: 1.6 },
  { n: "Spring boots", d: "Higher jumps, and one more of them.", k: "legs", hop: 1.2, dj: 2 },
  { n: "Crosswind", d: "Swords drift. Watch the arrows.", k: "air", wind: .05 },
  { n: "Bubble shield", d: "The first hit only pops your bubble.", k: "shield", sh: 1 },
  { n: "Homing blades", d: "Swords lean toward people.", k: "path", home: 1 },
  { n: "Finders keepers", d: "Pick up any sword you like.", k: "own", any: 1 },
  { n: "Trampoline", d: "The floor pushes back.", k: "floor", tr: 1 },
  { n: "Cannon arms", d: "Swords fly a lot faster.", k: "speed", sv: 1.55 },
  { n: "Slow blades", d: "You can see them coming.", k: "speed", sv: .62 },
  { n: "Hot handle", d: "Throw it within 2 seconds or it throws itself.", k: "aim", hot: 120 },
];

// ===== the state: one array of numbers, so saving and rewinding it is a plain copy =====
const F = 0, PH = 1, T = 2, RNG = 3, MAP = 4, SEEN = 5, M1 = 6, M2 = 7, M3 = 8, WIND = 9, LAST = 10, WINNER = 11, HX = 12, HY = 13, SC = 14, ROUND = 18, // PH: 0 get ready, 1 play, 2 point, 3 over
  N_THROW = 19, N_JUMP = 20, N_HIT = 21, N_STICK = 22, N_PICK = 23, N_CLASH = 24, N_POP = 25, N_BNC = 26, VICT = 27, P = 28, PN = 18, S = P + 4 * PN, SN = 14, SIZE = S + 8 * SN;
// per player: foot x y, speed, facing, on the ground (0 no, 1 yes, 2+i on mover i), jumps used in the air, the arrow's swing, alive (0 out), frames nothing can hit them, squash, bubble, side they started on, frames with a sword, against a wall, bot wait, bot mood
const X = 0, Y = 1, VX = 2, VY = 3, D = 4, G = 5, AJ = 6, AP = 7, AL = 8, INV = 9, SQ = 10, SH = 11, SD = 12, HT = 13, WL = 14, BW = 15, BM = 16, DT = 17;
// per sword (two each): state, owner, x y, speed (once it's stuck: the way it points), age, bounces left, mover it's stuck in + 1, offset on it, whose blade it looks like, spin, hits this throw
const ST = 0, OW = 1, SX = 2, SY = 3, SVX = 4, SVY = 5, AGE = 6, BL = 7, ON = 8, OX = 9, OY = 10, SKIN = 11, SP = 12, HITS = 13; // ST: -1 not in play, 0 held, 1 flying, 2 stuck, 3 knocked loose

const WALK = .72, RUN = 1.95, JUMP = 4.4, JUMP2 = 3.85, GRAV = .22, THROW = 5.3, FALL = .072, HAND = 10, HOLD = 220; // HOLD: a stuck sword comes loose by itself after this long, so it can never be out of reach
const AIM = .046, ARC = 1.95; // how fast the arrow swings, and how far to each side of straight up (radians): a bit below level

function rnd(s) { let a = (s[RNG] + 0x6D2B79F5) | 0; s[RNG] = a; let t = imul(a ^ (a >>> 15), 1 | a); t = (t + imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }
const MIX = {}, names = s => [s[M1], s[M2], s[M3]].filter(c => c > 0).map(c => CARDS[c]);
const card = s => { const k = (s[M1] * 64 + s[M2]) * 64 + s[M3]; return MIX[k] || (MIX[k] = Object.assign({}, CARDS[0], ...names(s))); };
const goal = n => (n > 2 ? 12 : 5), readyTime = s => { const n = names(s).length; return n ? 130 + n * 40 : 75; };
const aim = (s, i) => TAU / 4 + ARC * sn(s[P + i * PN + AP]) * -s[P + i * PN + SD]; // the angle of the arrow, 0 = right, counted upward
const size = s => card(s).sz || 1;
const held = (s, i) => { for (let j = 0; j < 8; j++) if (s[S + j * SN + ST] === 0 && s[S + j * SN + OW] === i) return j; return -1; };

// setup: { n players 2 to 4, bots [0 a person, 1..3], out [frame a bot takes over], map -1 a new one every round or a number, mods 0 on, 1 off, 2 chaos, pool [cards] or nothing }
function create(seed, setup) {
  const s = new Float64Array(SIZE); s[RNG] = seed | 0; s[MAP] = -1; s[LAST] = -1; s[WINNER] = -1; s[VICT] = -1; round(s, setup, true); return s;
}
function round(s, setup, first) {
  const n = setup.n, got = [], pool = setup.pool && setup.pool.length ? setup.pool : null, odds = setup.mods === 2 ? [1, 1, .5] : [.9, .3, 0];
  if (setup.mods !== 1 && (setup.mods === 2 || !first)) for (const o of odds) { if (rnd(s) >= o) break; for (let t = 0; t < 12; t++) { const c = pool ? pool[floor(rnd(s) * pool.length)] : 1 + floor(rnd(s) * (CARDS.length - 1)); if (CARDS[c] && c > 0 && c !== s[M1] && !got.some(g => CARDS[g].k === CARDS[c].k)) { got.push(c); break; } } }
  s[M1] = got[0] || 0; s[M2] = got[1] || 0; s[M3] = got[2] || 0; const C = card(s);
  if (setup.map >= 0) s[MAP] = setup.map; else { if (s[SEEN] === (1 << MAPS.length) - 1) s[SEEN] = 1 << s[MAP]; let m = floor(rnd(s) * MAPS.length); while (s[SEEN] & (1 << m)) m = (m + 1) % MAPS.length; s[MAP] = m; s[SEEN] |= 1 << m; }
  s[WIND] = C.wind ? (rnd(s) < .5 ? -1 : 1) * C.wind : 0; s[PH] = 0; s[T] = readyTime(s); s[ROUND]++; const flip = rnd(s) < .5 ? 1 : 0, far = rnd(s) < .5 ? 2 : 0;
  for (let i = 0; i < 4; i++) { if (i < n) place(s, i, n > 2 ? (i ^ flip) ^ far : i ^ flip); for (let j = 0; j < 2; j++) { const q = S + (i * 2 + j) * SN; s.fill(0, q, q + SN); s[q + OW] = s[q + SKIN] = i; s[q + ST] = i < n && (!j || C.two) ? 0 : -1; } }
}
function place(s, i, k) { // puts somebody on a starting spot
  const [x, y] = MAPS[s[MAP]].spawn[k], p = P + i * PN, side = x < W / 2 ? 1 : -1; s.fill(0, p, p + PN); s[p + X] = x; s[p + Y] = y; s[p + D] = s[p + SD] = side; s[p + G] = 1; s[p + AL] = 1; s[p + SH] = card(s).sh ? 1 : 0; s[p + BM] = rnd(s);
}

// ===== what's solid =====
const inside = (m, x, y) => { for (const r of m.solid) if (x > r[0] && x < r[0] + r[2] && y > r[1] && y < r[1] + r[3]) return r; return null; };
function floorAt(s, m, x0, x1, y0, y1) { // the highest thing you'd land on going down from y0 to y1: [height, kind (1 floor, 2 + i mover, -1 bouncy)]
  let top = 1e9, kind = 0; const hit = (x, y, w, k, from) => { if (x1 > x && x0 < x + w && from <= y + .01 && y1 >= y && y < top) { top = y; kind = k; } };
  for (const r of m.solid) hit(r[0], r[1], r[2], 1, y0); for (const r of m.plat) hit(r[0], r[1], r[2], 1, y0); if (m.bouncy) for (const r of m.bouncy) hit(r[0], r[1], r[2], -1, y0);
  if (m.move) for (let i = 0; i < m.move.length; i++) { const a = moveAt(m.move[i], s[F]), b = moveAt(m.move[i], s[F] - 1); hit(a[0], a[1], m.move[i][2], 2 + i, y0 - max(0, b[1] - a[1]) - .5); }
  return [top, kind];
}

// ===== one person =====
function walk(s, setup, i, m, C, press) {
  const p = P + i * PN, z = C.sz || 1, hw = 5 * z, h = 16 * z, g = GRAV * (C.g || 1) * (m.g || 1), ice = C.ice || m.ice;
  if (s[p + INV] > 0) s[p + INV]--; s[p + SQ] *= .86;
  if (s[p + AL] <= 0) { // out: tumbles off, and with more than two people comes back
    s[p + VY] += GRAV; s[p + X] += s[p + VX]; s[p + Y] += s[p + VY]; s[p + DT]++; const f = floorAt(s, m, s[p + X] - 4, s[p + X] + 4, s[p + Y] - s[p + VY], s[p + Y]); if (s[p + VY] > 0 && f[1]) { s[p + Y] = f[0]; s[p + VY] *= -.35; s[p + VX] *= .6; if (abs(s[p + VY]) < .6) s[p + VY] = 0; } s[p + X] = max(6, min(W - 6, s[p + X]));
    if (setup.n > 2 && s[PH] === 1 && s[p + DT] > 85) { // the starting spot furthest from everybody else
      let best = 0, bd = -1; for (let k = 0; k < 4; k++) { const q = m.spawn[k]; let d = 1e9; for (let o = 0; o < setup.n; o++) if (o !== i && s[P + o * PN + AL] > 0) d = min(d, (s[P + o * PN + X] - q[0]) ** 2 + (s[P + o * PN + Y] - q[1]) ** 2); if (d > bd) { bd = d; best = k; } }
      const bm = s[p + BM]; place(s, i, best); s[p + BM] = bm; s[p + INV] = 75; for (let j = 0; j < 8; j++) { const q = S + j * SN; if (s[q + OW] === i && s[q + ST] > 0 && !C.any) s[q + ST] = 0; } if (held(s, i) < 0) { const q = S + i * 2 * SN; s[q + ST] = 0; s[q + OW] = i; } }
    return; }
  const sw = held(s, i), armed = sw >= 0; if (armed) { s[p + HT]++; s[p + AP] += AIM * (C.sw || 1); if (C.hot && s[p + HT] >= C.hot) press = 1; } else s[p + HT] = 0;
  // where they're heading
  const ground = s[p + G] > 0; let want = s[p + D];
  if (armed) { if (ground) { const e = s[p + X] + want * (hw + 2), f = floorAt(s, m, e - 1, e + 1, s[p + Y] - 1, s[p + Y] + 3); if (s[p + WL] || !f[1] || e < 8 || e > W - 8) want = -want; } }
  else { // back to your sword. If it's below, keep going until you drop off the edge (or bounce off the toadstool)
    let q = -1, bd = 1e9; for (let j = 0; j < 8; j++) { const o = S + j * SN; if (s[o + ST] < 1 || (s[o + OW] !== i && !(C.any && s[o + ST] >= 2))) continue; const d = abs(s[o + SX] - s[p + X]) + abs(s[o + SY] - s[p + Y]); if (d < bd) { bd = d; q = o; } }
    if (q >= 0) { const dx = s[q + SX] - s[p + X], low = s[q + SY] > s[p + Y] + 8; if (low && (ground || (m.bouncy && abs(dx) < 36))) { if (s[p + WL]) want = -want; } else if (abs(dx) > 7) want = dx > 0 ? 1 : -1; else if (s[p + WL]) want = -want; } else if (s[p + WL]) want = -want; }
  s[p + D] = want;
  if (press) { if (armed) launch(s, i, sw, C); else if (ground || s[p + AJ] < (C.dj || 1)) { if (!ground) s[p + AJ]++; s[p + VY] = -(ground ? JUMP : JUMP2) * (C.hop || 1); s[p + G] = 0; s[p + SQ] = -1; s[N_JUMP]++; } }
  const v = want * (armed ? WALK : RUN) * (C.run || 1), k = s[p + G] > 0 ? (ice ? .035 : .32) : .16; s[p + VX] += (v - s[p + VX]) * k;
  // sideways
  if (s[p + G] >= 2) { const mv = m.move[s[p + G] - 2]; s[p + X] += moveAt(mv, s[F])[0] - moveAt(mv, s[F] - 1)[0]; }
  s[p + X] += s[p + VX]; s[p + WL] = 0;
  for (const r of m.solid) if (s[p + Y] > r[1] + .02 && s[p + Y] - h < r[1] + r[3] && s[p + X] + hw > r[0] && s[p + X] - hw < r[0] + r[2]) { if (s[p + Y] - r[1] <= 4 && s[p + G] > 0) { s[p + Y] = r[1]; continue; } const left = s[p + X] < r[0] + r[2] / 2; s[p + X] = left ? r[0] - hw : r[0] + r[2] + hw; if (s[p + D] === (left ? 1 : -1)) s[p + WL] = 1; s[p + VX] = 0; }
  if (s[p + X] < hw + 1) { s[p + X] = hw + 1; s[p + VX] = 0; if (s[p + D] < 0) s[p + WL] = 1; } else if (s[p + X] > W - hw - 1) { s[p + X] = W - hw - 1; s[p + VX] = 0; if (s[p + D] > 0) s[p + WL] = 1; }
  // up and down
  if (m.vent) for (let j = 0; j < m.vent.length; j++) if (ventOn(s, j) && abs(s[p + X] - m.vent[j][0] - m.vent[j][1] / 2) < m.vent[j][1] / 2 + 2 && s[p + Y] > 60) { s[p + VY] = max(-4.6, s[p + VY] - .5); s[p + G] = 0; }
  if (s[p + G] >= 2) s[p + Y] = moveAt(m.move[s[p + G] - 2], s[F])[1]; const was = s[p + Y]; s[p + VY] = min(6, s[p + VY] + g); s[p + Y] += s[p + VY];
  if (s[p + VY] < 0) { s[p + G] = 0; for (const r of m.solid) if (s[p + X] + hw > r[0] && s[p + X] - hw < r[0] + r[2] && s[p + Y] - h < r[1] + r[3] && was - h >= r[1] + r[3] - .01) { s[p + Y] = r[1] + r[3] + h; s[p + VY] = 0; } }
  else { const f = floorAt(s, m, s[p + X] - hw + 1, s[p + X] + hw - 1, was, s[p + Y] + (s[p + G] >= 2 ? 1.5 : 0));
    if (f[1]) { const hard = s[p + VY]; s[p + Y] = f[0]; s[p + AJ] = 0; if (f[1] < 0 || (C.tr && !armed)) { s[p + VY] = -(f[1] < 0 ? (armed ? 3.4 : BOUNCE) : 4.6); s[p + G] = 0; s[p + SQ] = 1; s[N_BNC]++; } else { if (!s[p + G]) s[p + SQ] = min(1, hard * .2); s[p + G] = f[1]; s[p + VY] = 0; } } else s[p + G] = 0; }
  if (s[p + Y] > H + 26) { s[p + Y] = -6; s[p + VY] = 1; s[p + VX] = 0; const c = s[p + X]; let b = 1e9, bx = c; for (const r of m.solid) { const e = max(r[0] + 10, min(r[0] + r[2] - 10, c)); if (abs(e - c) < b) { b = abs(e - c); bx = e; } } s[p + X] = bx; } // fell down a gap: back in from the top, over the nearest floor
  // picking a sword up
  for (let j = 0; j < 8; j++) { const q = S + j * SN; if (s[q + ST] < 1 || (s[q + ST] === 1 && s[q + AGE] < 22) || (s[q + OW] !== i && !(C.any && s[q + ST] >= 2))) continue; const dx = s[q + SX] - s[p + X], dy = s[q + SY] - (s[p + Y] - h / 2); if (abs(dx) < 9 + hw && abs(dy) < 9 + h / 2) { s[q + ST] = 0; s[q + OW] = i; if (s[p + HT] === 0) { s[p + AP] = 0; s[p + SD] = s[p + D]; } s[p + SQ] = .5; s[N_PICK]++; } }
}
function launch(s, i, j, C) {
  const p = P + i * PN, q = S + j * SN, a = aim(s, i), v = THROW * (C.sv || 1), z = C.sz || 1; s[q + ST] = 1; s[q + SX] = s[p + X] + cs(a) * 7; s[q + SY] = s[p + Y] - HAND * z - sn(a) * 7; s[q + SVX] = cs(a) * v; s[q + SVY] = -sn(a) * v; s[q + AGE] = 0; s[q + BL] = C.bnc || 0; s[q + ON] = 0; s[q + HITS] = 0; s[q + SP] = 0;
  s[p + HT] = 0; s[p + D] = cs(a) >= 0 ? 1 : -1; s[p + SQ] = -.6; s[N_THROW]++; const m = MAPS[s[MAP]]; if (inside(m, s[q + SX], s[q + SY])) { s[q + SX] = s[p + X]; s[q + SY] = s[p + Y] - HAND * z; }
}

// ===== one sword =====
function stick(s, q, on, m) { s[q + ST] = 2; s[q + AGE] = 0; s[q + ON] = on; if (on) { const a = moveAt(m.move[on - 1], s[F]); s[q + OX] = s[q + SX] - a[0]; s[q + OY] = s[q + SY] - a[1]; } s[N_STICK]++; }
function fly(s, setup, j, m, C) {
  const q = S + j * SN, st = s[q + ST]; if (st < 1) return; s[q + AGE]++;
  if (st === 2) { if (s[q + ON]) { const a = moveAt(m.move[s[q + ON] - 1], s[F]); s[q + SX] = a[0] + s[q + OX]; s[q + SY] = a[1] + s[q + OY]; } if (s[q + AGE] > HOLD) { s[q + ST] = 3; s[q + SVX] = 0; s[q + SVY] = 0; s[q + AGE] = -60; } return; } // AGE below 0: it drops through the platform it was stuck in
  const g = (m.g || 1) * (C.g || 1); s[q + SP] += st === 1 ? .42 : .3;
  if (st === 3) s[q + SVY] = min(5, s[q + SVY] + .2 * g);
  else {
    s[q + SVY] += FALL * (C.sg === undefined ? 1 : C.sg) * g * (C.sv ? C.sv * C.sv : 1); s[q + SVX] += s[WIND];
    if (C.back && s[q + AGE] > 34) { const p = P + s[q + OW] * PN, dx = s[p + X] - s[q + SX], dy = s[p + Y] - 9 - s[q + SY], l = sqrt(dx * dx + dy * dy) || 1; s[q + SVX] = s[q + SVX] * .94 + dx / l * .42; s[q + SVY] = s[q + SVY] * .94 + dy / l * .42; }
    if (C.home) { let b = 1e9, bx = 0, by = 0; for (let o = 0; o < setup.n; o++) { const p = P + o * PN; if (o === s[q + OW] || s[p + AL] <= 0) continue; const dx = s[p + X] - s[q + SX], dy = s[p + Y] - 9 - s[q + SY], d = dx * dx + dy * dy; if (d < b) { b = d; bx = dx; by = dy; } } if (b < 110 * 110) { const l = sqrt(b) || 1; s[q + SVX] += bx / l * .17; s[q + SVY] += by / l * .17; } }
    if (m.vent) for (let k = 0; k < m.vent.length; k++) if (ventOn(s, k) && abs(s[q + SX] - m.vent[k][0] - m.vent[k][1] / 2) < m.vent[k][1] / 2 && s[q + SY] > 50) s[q + SVY] -= .32;
  }
  const v = sqrt(s[q + SVX] * s[q + SVX] + s[q + SVY] * s[q + SVY]), n = max(1, floor(v / 2) + 1), big = C.big || 1, z = C.sz || 1;
  for (let k = 0; k < n; k++) {
    const x0 = s[q + SX], y0 = s[q + SY], dx = s[q + SVX] / n, dy = s[q + SVY] / n, x = x0 + dx, y = y0 + dy; s[q + SX] = x; s[q + SY] = y;
    if (s[q + ST] === 1) for (let o = 0; o < setup.n; o++) { // did it hit somebody?
      const p = P + o * PN; if (o === s[q + OW] || s[p + AL] <= 0 || s[p + INV] > 0 || s[PH] !== 1) continue; const hx = 5 * z + 3 * big, top = s[p + Y] - 17 * z - 2 * big;
      if (x > s[p + X] - hx && x < s[p + X] + hx && y > top && y < s[p + Y] + big) { if (s[p + SH]) { s[p + SH] = 0; s[p + INV] = 40; s[N_POP]++; knock(s, q); return; } hit(s, setup, s[q + OW], o, q); return; } }
    const wall = x < 2 || x > W - 2, r = inside(m, x, y); let on = 0, down = dy > 0 ? floorAt(s, m, x - .5, x + .5, y0, y) : [0, 0]; if (s[q + AGE] < 0) down = r ? [0, 1] : [0, 0]; if (down[1] === 1 && r) down = [0, 0];
    if (!wall && !r && !down[1]) continue;
    if (s[q + ST] === 1 && s[q + BL] > 0) { s[q + BL]--; s[N_BNC]++; s[q + SX] = x0; s[q + SY] = y0; const side = wall || (r && inside(m, x, y0)); if (side) s[q + SVX] *= -.94; else s[q + SVY] *= -.94; return; }
    if (down[1]) { s[q + SY] = down[0]; on = down[1] >= 2 ? down[1] - 1 : 0; } else if (wall) s[q + SX] = max(2, min(W - 2, x)); if (s[q + ST] === 3) { s[q + SVX] *= .2; s[q + SVY] = 2; } stick(s, q, on, m); return;
  }
  if (s[q + SY] > H + 26) { s[q + SY] = -8; s[q + SVX] = 0; s[q + SVY] = 1; s[q + ST] = 3; const c = s[q + SX]; let b = 1e9, bx = c; for (const r of m.solid) { const e = max(r[0] + 14, min(r[0] + r[2] - 14, c)); if (abs(e - c) < b) { b = abs(e - c); bx = e; } } s[q + SX] = bx; }
}
function knock(s, q) { s[q + ST] = 3; s[q + SVX] *= -.3; s[q + SVY] = -2.6; s[q + AGE] = 0; }
function hit(s, setup, by, who, q) {
  const p = P + who * PN; s[SC + by]++; s[LAST] = by; s[VICT] = who; s[HX] = s[p + X]; s[HY] = s[p + Y] - 9; s[N_HIT]++; s[p + AL] = 0; s[p + DT] = 0; s[p + VX] = s[q + SVX] * .45; s[p + VY] = -3.2; s[p + G] = 0; s[q + HITS]++;
  for (let j = 0; j < 8; j++) { const o = S + j * SN; if (s[o + ST] === 0 && s[o + OW] === who) { s[o + ST] = 3; s[o + SX] = s[p + X]; s[o + SY] = s[p + Y] - 12; s[o + SVX] = -s[q + SVX] * .2; s[o + SVY] = -3; s[o + AGE] = 0; } }
  knock(s, q);
}

// ===== computer players. They read the state and press the button, like everybody else =====
const dream = new Float64Array(SIZE), ALONE = { n: 2, bots: [0, 0, 0, 0], out: [1e9, 1e9, 1e9, 1e9], map: 0, mods: 1 }, IDLE = [0, 0, 0, 0];
function sure(s, n, i) { // plays the next moment ahead in its head: would this throw hit if nobody else pressed anything?
  dream.set(s); ALONE.n = n; const go = [0, 0, 0, 0]; go[i] = 1; const was = s[SC + i]; for (let t = 0; t < 62; t++) { step(dream, ALONE, t ? IDLE : go); if (dream[SC + i] > was) return true; if (dream[PH] !== 1) return false; } return false;
}
function bot(s, setup, i, lv, m, C) {
  const p = P + i * PN; if (s[p + AL] <= 0 || s[PH] !== 1) return 0; if (s[p + BW] > 0) { s[p + BW]--; return 0; } const z = C.sz || 1, j = held(s, i);
  if (j >= 0) { // would a throw right now hit somebody?
    if (s[p + HT] < [0, 46, 24, 10][lv]) return 0; const a = aim(s, i), v = THROW * (C.sv || 1), lead = [0, .1, .7, 1][lv], tired = max(0, s[p + HT] - [0, 200, 200, 200][lv]) * .16, tol = [0, 15, 8, 12][lv] + tired; let x = s[p + X] + cs(a) * 7, y = s[p + Y] - HAND * z - sn(a) * 7, vx = cs(a) * v, vy = -sn(a) * v; const fall = FALL * (C.sg === undefined ? 1 : C.sg) * (m.g || 1) * (C.g || 1) * (C.sv ? C.sv * C.sv : 1);
    for (let t = 1; t < 84; t++) { vy += fall; vx += s[WIND]; x += vx; y += vy; if (x < 2 || x > W - 2 || y > H || inside(m, x, y)) break;
      for (let o = 0; o < setup.n; o++) { const e = P + o * PN; if (o === i || s[e + AL] <= 0 || s[e + INV] > t) continue; const ex = s[e + X] + s[e + VX] * t * lead, ey = s[e + Y] - 8 * z + (s[e + G] > 0 ? 0 : min(20, (s[e + VY] * t + GRAV * t * t / 2) * lead)); if (abs(x - ex) < tol + 2 && abs(y - ey) < tol + 3) { if (rnd(s) >= [0, .14, .4, .9][lv]) return 0; return lv < 3 || tired > 25 || sure(s, setup.n, i) ? 1 : 0; } } }
    if (lv === 1 && s[p + HT] > 80 && rnd(s) < .006) return 1; return 0; }
  for (let k = 0; k < 8; k++) { const q = S + k * SN; if (s[q + ST] !== 1 || s[q + OW] === i) continue; const dx = s[p + X] - s[q + SX], dy = s[p + Y] - 8 - s[q + SY]; if (abs(dx) < 62 && dx * s[q + SVX] > 0 && abs(dy + (abs(dx) / (abs(s[q + SVX]) + .5)) * -s[q + SVY]) < 18 && s[p + G] > 0 && rnd(s) < [0, .01, .05, .2][lv]) return 1; } // jump over the one that's coming
  let q = -1, bd = 1e9; for (let k = 0; k < 8; k++) { const o = S + k * SN; if (s[o + ST] < 1 || (s[o + OW] !== i && !(C.any && s[o + ST] >= 2))) continue; const d = abs(s[o + SX] - s[p + X]) + abs(s[o + SY] - s[p + Y]); if (d < bd) { bd = d; q = o; } }
  if (q < 0) return s[p + WL] && s[p + G] > 0 && rnd(s) < .05 ? 1 : 0; const up = s[p + Y] - s[q + SY], dx = abs(s[q + SX] - s[p + X]); if (s[q + ST] === 1) return 0;
  const go = (s[p + WL] && up > -30) || (up > 17 && dx < 62) || (!s[p + G] && up > 4 && s[p + VY] > -.4 && s[p + AJ] < (C.dj || 1)); if (go && (s[p + G] > 0 || s[p + VY] > -.6) && rnd(s) < [0, .06, .14, .3][lv]) { s[p + BW] = 6; return 1; } return 0;
}

// ===== one frame =====
function step(s, setup, press) {
  const n = setup.n; if (s[PH] === 3) { s[F]++; return s; } s[F]++; const m = MAPS[s[MAP]], C = card(s);
  if (s[PH] === 0) { if (--s[T] <= 0) s[PH] = 1; else return s; } // everybody holds still until it starts
  if (s[PH] === 2) { s[T]--; if (s[T] > 88) return s; if (s[T] <= 0) { round(s, setup, false); return s; } } // the hit freezes the picture for a moment
  const go = [0, 0, 0, 0]; for (let i = 0; i < n; i++) { const lv = setup.bots[i] || (s[F] >= setup.out[i] ? 2 : 0); go[i] = s[PH] !== 1 ? 0 : lv ? bot(s, setup, i, lv, m, C) : press[i]; }
  for (let i = 0; i < n; i++) if (s[PH] === 1 || s[P + i * PN + AL] <= 0 || held(s, i) < 0) walk(s, setup, i, m, C, go[i]);
  const was = s[N_HIT]; for (let j = 0; j < 8; j++) fly(s, setup, j, m, C);
  for (let a = 0; a < 8; a++) for (let b = a + 1; b < 8; b++) { const p = S + a * SN, q = S + b * SN; if (s[p + ST] !== 1 || s[q + ST] !== 1 || s[p + OW] === s[q + OW]) continue; const r = 9 * (C.big || 1), dx = s[p + SX] - s[q + SX], dy = s[p + SY] - s[q + SY]; if (dx * dx + dy * dy < r * r) { s[HX] = (s[p + SX] + s[q + SX]) / 2; s[HY] = (s[p + SY] + s[q + SY]) / 2; knock(s, p); knock(s, q); s[N_CLASH]++; } }
  let best = -1, top = -1, tie = false, all = 0; for (let i = 0; i < n; i++) { const v = s[SC + i]; all += v; if (v > top) { top = v; best = i; tie = false; } else if (v === top) tie = true; }
  if (s[PH] === 1 && ((s[N_HIT] !== was && top >= goal(n)) || s[F] > CAP) && !tie) { s[PH] = 3; s[WINNER] = best; s[T] = 0; }
  else if (s[N_HIT] !== was && s[PH] === 1 && (n === 2 || all % 5 === 0)) { s[PH] = 2; s[T] = 96; }
  return s;
}

// ===== a match: goes to a frame, and rewinds when a press arrives late =====
class Match {
  constructor(seed, setup) { this.setup = { map: -1, mods: 1, out: [1e9, 1e9, 1e9, 1e9], ...setup }; this.s = create(seed, this.setup); this.ev = [[], [], [], []]; this.saves = [Float64Array.from(this.s)]; this.rewinds = 0; } // ev[player] = the frames they pressed on, in order
  get frame() { return this.s[F]; }
  to(f) { const on = [0, 0, 0, 0], at = this.ev.map(e => { let i = e.length; while (i > 0 && e[i - 1] >= this.s[F]) i--; return i; }); while (this.s[F] < f) { for (let k = 0; k < 4; k++) { on[k] = this.ev[k][at[k]] === this.s[F] ? 1 : 0; if (on[k]) at[k]++; } step(this.s, this.setup, on); if (this.s[F] % 20 === 0) this.saves[this.s[F] / 20] = Float64Array.from(this.s); } }
  back(f) { if (f >= this.s[F]) return; const i = max(0, floor(f / 20)); this.s = Float64Array.from(this.saves[i]); this.saves.length = i + 1; this.rewinds++; }
  press(k, f) { this.back(f); this.ev[k].push(f); }
  replace(k, list) { const old = this.ev[k]; let i = 0; while (i < old.length && i < list.length && old[i] === list[i]) i++; if (i === old.length && i === list.length) return; this.back(min(i < old.length ? old[i] : 1e9, i < list.length ? list[i] : 1e9)); this.ev[k] = list; } // the full, corrected list for one player: rewinds only if the past changed
}
// Online: turns raw presses into the same list on every screen. A press counts at the frame it was made, but never more than LATE frames before the server got it.
const LATE = 60, VER = 1; // VER goes up whenever the rules of the game change (a new map or modifier too): people on different versions can't play each other
function clean(list, t0) { const out = []; let last = -1; for (const m of list) { const got = floor((m.t - t0) * .06), f = max(floor(m.f) || 0, got - LATE, last + 1); if (f > got + 120) continue; out.push(f); last = f; } return out; }
root.DUEL = { VER, W, H, MAPS, CARDS, LATE, SIZE, CAP, THROW, FALL, create, step, Match, clean, names, card, goal, readyTime, aim, size, held, ventOn, moveAt, sn, cs,
  K: { F, PH, T, MAP, M1, M2, M3, WIND, LAST, WINNER, HX, HY, SC, ROUND, N_THROW, N_JUMP, N_HIT, N_STICK, N_PICK, N_CLASH, N_POP, N_BNC, VICT, P, PN, S, SN, X, Y, VX, VY, D, G, AJ, AP, AL, INV, SQ, SH, SD, HT, WL, DT, ST, OW, SX, SY, SVX, SVY, AGE, BL, ON, SKIN, SP } };
})(typeof window === "undefined" ? module.exports : window);
