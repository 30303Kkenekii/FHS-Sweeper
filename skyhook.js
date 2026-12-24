// Skyhook's game engine (used by skyhook.html). No drawing and no network in here.
// A match is a pure function of (seed, setup, button presses): every player's browser works out the exact same game, so online
// play only has to send presses. That only holds while this file sticks to + - * / and Math.sqrt/floor/min/max/abs/imul:
// Math.sin and friends give slightly different answers in different browsers, so use sn() and cs() below instead.
(function (root) {
"use strict";
const W = 1280, H = 720, FLOOR = 637, RIM = 352, BOARD = 60, R0 = 73, R1 = 147, MAN = .86; // the left hoop; the right one is mirrored. MAN: how big everyone is
const WIN = 5, CAP = 36000, ARM = 50; // first to 5, every basket is 1 point (2 with the rainbow ball). CAP: a match nobody finishes in 10:00 goes to whoever is ahead
const TAU = 6.283185307179586;
function sn(x) { // sine from plain arithmetic
  x = x / TAU; x = (x - Math.floor(x + .5)) * TAU;
  if (x > TAU / 4) x = TAU / 2 - x; else if (x < -TAU / 4) x = -TAU / 2 - x;
  const q = x * x;
  return x * (1 - q / 6 * (1 - q / 20 * (1 - q / 42 * (1 - q / 72))));
}
const cs = x => sn(x + TAU / 4);

// Modifiers: drawn before a tip-off, sometimes two, three or four at once (never two of the same kind k).
// g gravity, bg ball gravity, br ball size, b bounce, arm reach, ice, wind, mv moving hoops, rim hoop height, wide hoop, hop jump, sz player size, hd head size,
// dj second hop in the air, tr bouncy floor, safe no steals, hot ball slips out after this many frames, mag hoops pull the ball in, rk hop length, dark lights out, x2 baskets are worth 2.
// New ones go at the end: saved picks and matches use the position in this list
const CARDS = [
  { n: "House rules", d: "Nothing funny going on.", k: "" },
  { n: "Moon court", d: "Low gravity.", k: "air", g: .55, hop: .86, sc: 4 },
  { n: "Beach ball", d: "Bigger ball, bigger hoops.", k: "ball", br: 27, b: .86, wide: 16, sc: 1 },
  { n: "Long arms", d: "Reach for it.", k: "arm", arm: 78 },
  { n: "Fresh ice", d: "Good luck stopping.", k: "floor", ice: 1, sc: 3 },
  { n: "Crosswind", d: "Everything in the air drifts.", k: "air", wind: .05, sc: 1 },
  { n: "Restless rims", d: "The hoops ride up and down.", k: "rim", mv: 46 },
  { n: "Superball", d: "It does not want to stop bouncing.", k: "ball", b: .95, br: 13 },
  { n: "Low rims", d: "Dunk season.", k: "rim", rim: 62 },
  { n: "Rocket legs", d: "Hop higher.", k: "legs", hop: 1.16 },
  { n: "Big heads", d: "Use your head.", k: "body", hd: 1.8 },
  { n: "Giants", d: "Everyone grew overnight.", k: "body", sz: 1.32 },
  { n: "Pocket size", d: "Tiny players, same old hoop.", k: "body", sz: .7, hop: 1.08 },
  { n: "Double hop", d: "Press again in the air.", k: "legs", dj: 1 },
  { n: "Trampoline", d: "The floor pushes back.", k: "floor", tr: 1 },
  { n: "Glue gloves", d: "Nobody can steal the ball.", k: "pts", safe: 1 },
  { n: "Hot potato", d: "Shoot it or lose it.", k: "pts", hot: 110 },
  { n: "Magnet rims", d: "Close is good enough.", k: "rim", mag: 1 },
  { n: "Lights out", d: "Follow the glow.", k: "dark", dark: 1, sc: 0 },
  { n: "Barn doors", d: "You can't miss. Probably.", k: "rim", wide: 38 },
  { n: "Sugar rush", d: "Every hop goes a lot further.", k: "legs", rk: 1.7 },
  { n: "High rims", d: "Put some air under it.", k: "rim", rim: -52 },
  { n: "Bowling ball", d: "Heavy. Very heavy.", k: "ball", bg: 1.55, b: .38 },
  { n: "Rainbow ball", d: "Every basket is worth 2.", k: "x2", x2: 1 },
];
const SCENES = 5; // 0 rooftop, 1 beach, 2 gym, 3 snow, 4 moon base (sc above: a modifier's own court)

// The whole game state is one array of numbers, so saving and rewinding it is a plain copy.
const F = 0, PH = 1, T = 2, S0 = 3, S1 = 4, CARD = 5, RNG = 6, PLAY = 7, LAST = 8, WINNER = 9, PTS = 10, HOW = 11, // PH: 0 tip-off, 1 play, 2 point scored, 3 over
  BX = 12, BY = 13, BVX = 14, BVY = 15, HOLD = 16, HELD = 17, THR = 18, THRT = 19, THRX = 20, WIND = 21,
  N_HOP = 22, N_BNC = 23, N_CATCH = 24, N_THROW = 25, N_RIM = 26, N_STEAL = 27, LOOSE = 28, CARD2 = 29, SCENE = 30, CLEAN = 31, N_FAKE = 32, FADE = 33, DRB = 34, CARD3 = 35, CARD4 = 36, C = 37, CN = 5, P = C + 4 * CN, PN = 18; // CLEAN: the shot hasn't touched the rim, FADE: it was thrown off a step-back, DRB: how far below the hand the ball is while dribbling
// per controller (4): button, frames held, bot wait, bot noise, bot hold time
const cB = 0, cT = 1, cW = 2, cN = 3, cH = 4;
// per player (4): foot x y, speed, lean, spare, stride, arm 0..1, facing -1..1, on the ground, wants to hop, armed to throw, squash, air time, used the second hop,
// winding up to jump with the ball, step-back time left, pump fake time left
const X = 0, Y = 1, VX = 2, VY = 3, A = 4, RK = 6, AR = 7, D = 8, G = 9, J = 10, TH = 11, SQ = 12, AIR = 13, DJ = 14, GA = 15, BK = 16, FK = 17;
const WINDUP = 6, TAP = 9, BACK = 50, FAKE = 20, SAFE = 70; // frames: crouch before a jump with the ball, a press shorter than this is a pump fake, how long after landing the next jump is a step-back, how long a fake lasts, how long a new owner can't be robbed
const LEAP = 5.8, DRIVE = 4.7; // how fast a hop can carry you, without and with the ball
const SIZE = P + 4 * PN;

function rnd(s) { // mulberry32, kept in the state
  let a = (s[RNG] + 0x6D2B79F5) | 0; s[RNG] = a;
  let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
const SLOTS = [CARD, CARD2, CARD3, CARD4], MIX = {}; // the modifiers on this point, and what they add up to (worked out once per combination)
const names = s => SLOTS.map(c => s[c]).filter(c => c > 0).map(c => CARDS[c]);
const card = s => { let k = 0; for (const c of SLOTS) k = k * 64 + (s[c] > 0 ? s[c] : 0); return MIX[k] || (MIX[k] = names(s).reduce((a, b) => ({ ...a, ...b, hop: (a.hop || 1) * (b.hop || 1) }), CARDS[0])); };
const team = i => i >> 1;
const rimY = s => { const c = card(s); return RIM + (c.rim || 0) + (c.mv ? c.mv * sn(s[F] * .022) : 0); };
const rimSpan = (s, side) => { const w = card(s).wide || 0; return side ? [W - R1 - w, W - R0] : [R0, R1 + w]; }; // side 0 = left hoop
const ballR = s => card(s).br || 17;
const ballG = s => .42 * (card(s).g || 1) * (card(s).bg || 1);

// setup.mods: 0 modifiers on, 1 off, 2 chaos (two to four, every point). setup.pool: only these modifiers can turn up
const RB = CARDS.findIndex(c => c.x2); // the rainbow ball turns up twice as often as the others
const STACK = [.85, .42, .4, .4], WILD = [1, 1, .55, .5]; // the chance of a first, second, third and fourth modifier
function draw(s, setup, got) { // one that isn't like the ones already on, and wasn't the main one last time
  const pool = setup.pool && setup.pool.length ? setup.pool : null;
  for (let t = 0; t < 12; t++) { const c = pool ? pool[Math.floor(rnd(s) * pool.length)] : Math.floor(rnd(s) * CARDS.length) || RB; if (CARDS[c] && c !== s[CARD] && !got.some(g => CARDS[g].k === CARDS[c].k)) return c; }
  return 0;
}
function tipoff(s, setup, first) {
  const got = [], odds = setup.mods === 2 ? WILD : STACK;
  if (setup.mods !== 1 && (setup.mods === 2 || !first)) for (const o of odds) { if (rnd(s) >= o) break; const c = draw(s, setup, got); if (!c) break; got.push(c); }
  SLOTS.forEach((c, i) => { s[c] = got[i] || 0; }); s[PH] = 0; s[T] = 80;
  const own = card(s).sc; let sc = Math.floor(rnd(s) * SCENES); if (sc === s[SCENE]) sc = (sc + 1) % SCENES;
  s[SCENE] = own === undefined ? sc : own; s[CLEAN] = 0; s[FADE] = 0;
  s[WIND] = card(s).wind ? (rnd(s) < .5 ? -1 : 1) * card(s).wind : 0;
  s[DRB] = 0; s[BX] = W / 2; s[BY] = 250; s[BVX] = (rnd(s) - .5) * 1.6; s[BVY] = -5; s[HOLD] = -1; s[HELD] = 0; s[THR] = -1; s[THRT] = 0; s[LOOSE] = 0;
  const spots = [430, 230, W - 430, W - 230], flip = rnd(s) < .5 ? 1 : 0, r0 = rnd(s) * TAU, r1 = rnd(s) * TAU;
  for (let i = 0; i < 4; i++) {
    const p = P + i * PN, t = team(i);
    s[p + X] = spots[i ^ flip]; s[p + Y] = FLOOR; s[p + VX] = s[p + VY] = s[p + A] = 0;
    s[p + RK] = (i & 1 ? r1 : r0) * (t ? -1 : 1) + (t ? TAU / 2 : 0); // both sides start as mirror images: a fair tip-off
    s[p + AR] = 0; s[p + D] = t ? -1 : 1; s[p + G] = 1; s[p + J] = 0; s[p + TH] = 0; s[p + SQ] = 0; s[p + AIR] = 0; s[p + DJ] = 0; s[p + GA] = s[p + BK] = s[p + FK] = 0;
  }
}
function create(seed, setup) {
  const s = new Float64Array(SIZE);
  s[RNG] = seed | 0; s[LAST] = -1; s[WINNER] = -1; s[CARD] = -1; s[HOLD] = -1; s[SCENE] = -1;
  tipoff(s, setup, true);
  return s;
}
// where things are on a player: torso, head, shoulder, hand
function parts(s, i, o) {
  const p = P + i * PN, a = s[p + A], ux = sn(a), uy = -cs(a), z = (card(s).sz || 1) * MAN, k = (1 - s[p + SQ] * .22) * z, x = s[p + X], y = s[p + Y];
  o.tx = x + ux * 60 * k; o.ty = y + uy * 60 * k; o.hx = x + ux * 100 * k; o.hy = y + uy * 100 * k; o.sx = x + ux * 74 * k; o.sy = y + uy * 74 * k;
  const th = a + s[p + D] * (2.55 - 2.6 * s[p + AR]), l = (card(s).arm || ARM) * z;
  o.gx = o.sx + sn(th) * l; o.gy = o.sy - cs(th) * l;
  return o;
}
const Q = [{}, {}, {}, {}], TV = [0, 0, 0];
// The throw you'd get by letting go right now. The game works out the arc that drops into the hoop, then your timing bends it: TV[2] is how far off
// it is, as a share of the distance (0 = straight in). Arm up near the top of a hop is right on; too early falls short, late on the way down flies long.
function throwV(s, i, q) {
  const p = P + i * PN, c = card(s), g = ballG(s), sp = rimSpan(s, team(i) ? 0 : 1), dx = (sp[0] + sp[1]) / 2 - q.gx, dist = Math.abs(dx), ar = s[p + AR];
  let off = ar < .7 ? (ar / .7 - 1) * .55 : 0;
  if (s[p + G]) { if (off > -.12) off = -.12; } else if (s[p + VY] > 6) off += (s[p + VY] - 6) * .035; // a set shot is a little short: fine up close, not from far away
  if (!s[p + G] && dist > 620) off += s[p + VY] / 13 * Math.min(.25, (dist - 620) * .001); // from downtown you have to be right at the top
  let ry = rimY(s), t = 0, vy = 0;
  for (let k = 0; k < (c.mv ? 3 : 1); k++) { // a moving hoop: aim at where it will be
    const peak = Math.min(q.gy, ry) - 44 - dist * .13;
    vy = -Math.sqrt(2 * g * (q.gy - peak)); t = (-vy + Math.sqrt(2 * g * (ry - peak))) / g;
    if (c.mv) ry = RIM + (c.rim || 0) + c.mv * sn((s[F] + t) * .022);
  }
  TV[0] = dx * (1 + off) / t - s[WIND] * (t / 2 + .25); TV[1] = vy - g / 4; TV[2] = off;
  return TV;
}
const aim = (s, i) => throwV(s, i, parts(s, i, {}));
function letGo(s, i) {
  const v = throwV(s, i, Q[i]);
  s[BVX] = v[0]; s[BVY] = v[1]; s[HOLD] = -1; s[HELD] = 0; s[THR] = i; s[THRT] = 22; s[THRX] = s[P + i * PN + X]; s[LOOSE] = 0; s[CLEAN] = 1;
  s[P + i * PN + TH] = 0; s[N_THROW]++;
}
function grab(s, i) { s[HOLD] = i; s[HELD] = 0; s[CLEAN] = 0; s[FADE] = 0; s[P + i * PN + BK] = 0; s[P + i * PN + FK] = 0; s[P + i * PN + GA] = 0; s[P + i * PN + TH] = 0; s[THR] = -1; s[N_CATCH]++; }
function point(s, t, how) {
  const n = card(s).x2 ? 2 : 1; s[S0 + t] += n; s[LAST] = t; s[PTS] = n; s[HOW] = how; s[PH] = 2; s[T] = 105;
  if (s[S0 + t] >= WIN) s[WINNER] = t;
}

// ===== moving: nobody walks. The only way to get anywhere is to jump, and a jump goes where that player is needed =====
const hoopX = t => t ? (R0 + R1) / 2 : W - (R0 + R1) / 2; // the hoop team t shoots at
function goTo(s, i) { // the x this player's next jump heads for
  const t = team(i), dir = t ? -1 : 1, m = i ^ 1, h = s[HOLD], me = s[P + i * PN + X], mate = s[P + m * PN + X];
  const first = x => { const a = Math.abs(me - x), b = Math.abs(mate - x); return a < b || (a === b && i < m); }; // am I the closer one of my team?
  if (h === i) return hoopX(t) - dir * 118;
  if (h === m) { const x = mate + dir * 210, far = hoopX(t) - dir * 170; return x * dir > far * dir ? mate - dir * 190 : x; } // get open: ahead of the ball, or behind it when it's close to the hoop
  if (h >= 0) { const o = s[P + h * PN + X]; return first(o) ? o - dir * 58 : o - dir * 270; } // stay between them and our hoop
  const x = Math.max(40, Math.min(W - 40, s[BX] + s[BVX] * 25));
  return first(x) ? x : (x + hoopX(1 - t)) / 2 + dir * 60;
}
function leap(s, i, air) { // sideways speed of a jump that takes `air` frames
  const c = card(s), dir = team(i) ? -1 : 1, x = s[P + i * PN + X], fast = c.rk || 1;
  if (s[HOLD] !== i) return Math.max(-LEAP * fast, Math.min(LEAP * fast, (goTo(s, i) - x) / air));
  const d = (hoopX(team(i)) - x) * dir;
  return d < 30 ? -dir * 3 : dir * DRIVE * (d > 400 ? fast : 1) * Math.max(.3, Math.min(1, d / 230)); // right under the hoop: hop back out
}

// ===== the bot: it presses the same one button you do =====
const BOT = [null, { re: 62, no: 190, ok: 45, fk: .04, st: .02 }, { re: 30, no: 95, ok: 26, fk: .16, st: .05 }, { re: 10, no: 30, ok: 14, fk: .3, st: .12 }]; // 1 easy, 2 normal, 3 hard: reaction, aim error, how close is good enough, how often it pump fakes, how eagerly it goes for a steal
function bot(s, k, ctl, lv) {
  const c = C + k * CN, L = BOT[lv], down = s[c + cB], h = s[HOLD];
  if (s[c + cW] > 0) s[c + cW]--;
  if (h >= 0 && ctl[h] === k) { // we have the ball
    const p = P + h * PN, dir = team(h) ? -1 : 1, dist = (hoopX(team(h)) - s[p + X]) * dir;
    if (!down) {
      if (s[c + cW] > 0 || !s[p + G]) return 0;
      if (s[p + BK] > 0) { if (rnd(s) > .02) return 0; } // came down with the ball: maybe a step-back, or wait and go forward
      else if (dist > 560 || (dist > 215 && rnd(s) < .6)) { s[c + cH] = 2; return 1; } // too far to shoot: carry it closer, now and then pull up on the way
      let guarded = 0; for (let i = 0; i < 4; i++) if (team(i) !== team(h)) { const d = (s[P + i * PN + X] - s[p + X]) * dir; if (d > -20 && d < 150) guarded = 1; }
      s[c + cN] = (rnd(s) - .5) * 2 * L.no; s[c + cH] = guarded && s[p + BK] <= 0 && rnd(s) < L.fk ? 1 : 0; // 1: this press is only a fake
      return 1;
    }
    if (!s[p + TH]) { if (s[c + cH] === 2) s[c + cW] = Math.floor(L.re * .5); return 0; } // landed with it, or still holding from before the catch: let go so the next press counts
    if (s[c + cH] === 1) { if (s[c + cT] < 4) return 1; s[c + cW] = 12; return 0; }
    if (s[c + cH] === 2) return 1; // carrying it: hold on until the landing
    const m = throwV(s, h, Q[h])[2] * dist * 1.4 + s[c + cN];
    if (m < L.ok && m > -L.ok && s[c + cT] > TAP) { s[c + cW] = L.re; return 0; }
    if (s[p + G] && s[c + cT] > 20) { s[c + cW] = L.re; return 0; }
    return 1;
  }
  if (down) { if (s[c + cT] >= s[c + cH]) { s[c + cW] = L.re + Math.floor(rnd(s) * L.re * .6); return 0; } return 1; }
  if (s[c + cW] > 0) return 0;
  const move = () => { // nothing to grab yet: jump to where one of my players is needed
    for (let i = 0; i < 4; i++) if (ctl[i] === k && s[P + i * PN + G]) { const d = goTo(s, i) - s[P + i * PN + X]; if ((d > 70 || d < -70) && rnd(s) < .05 * lv) { s[c + cH] = 5; return 1; } }
    return 0;
  };
  if (h >= 0 && team(h) === team(ctl.indexOf(k))) return move(); // a teammate has it: get open
  let best = -1, bd = 1e9;
  for (let i = 0; i < 4; i++) if (ctl[i] === k && s[P + i * PN + G]) { const d = Math.abs(s[P + i * PN + X] - s[BX]); if (d < bd) { bd = d; best = i; } }
  if (best < 0) return 0;
  if (h >= 0) { // they have it: jump at a shot (or at a fake), or reach in
    const o = P + h * PN;
    if (bd < 130 && ((s[o + AR] > .3 && rnd(s) < .1) || (s[HELD] > SAFE && rnd(s) < L.st * .16))) { s[c + cH] = 12; return 1; }
    return bd < 130 ? 0 : move();
  }
  const up = FLOOR - s[BY]; // a loose ball overhead: go up for it
  if (bd < 75 && up > 120 && up < 330 && s[BVY] > -3 && rnd(s) < .2 * lv) { s[c + cH] = 12 + Math.floor(rnd(s) * 14); return 1; }
  return move();
}

// ===== one frame (1/60 s) =====
// setup = { mods, pool (see tipoff), ctl: [who moves player 0..3], bots: [0 = a person, 1-3 = bot level, per controller], out: [frame a person left, a bot plays on] }; inp = [button down per controller]
function step(s, setup, inp) {
  s[F]++;
  if (s[PH] === 3) return s;
  const ctl = setup.ctl, c = card(s), br = ballR(s), g = ballG(s);
  for (let i = 0; i < 4; i++) parts(s, i, Q[i]);
  const live = s[PH] === 1;
  // buttons
  const edge = [0, 0, 0, 0], held = [0, 0, 0, 0]; // held: how long the button had been down
  for (let k = 0; k < setup.bots.length; k++) {
    const q = C + k * CN, was = s[q + cB], lv = setup.bots[k] || (setup.out && s[F] > setup.out[k] ? 2 : 0);
    const b = s[PH] === 0 ? 0 : lv ? (live ? bot(s, k, ctl, lv) : 0) : inp[k] ? 1 : 0;
    held[k] = s[q + cT]; s[q + cB] = b; s[q + cT] = b && was ? s[q + cT] + 1 : 0;
    edge[k] = b && !was ? 1 : !b && was ? -1 : 0;
  }
  if (s[PH] === 0) { if (--s[T] <= 0) s[PH] = 1; }
  else if (s[PH] === 2) { if (--s[T] <= 0) { if (s[WINNER] >= 0) { s[PH] = 3; return s; } tipoff(s, setup, false); return s; } }
  else {
    s[PLAY]++;
    if (s[PLAY] >= CAP) { s[WINNER] = s[S0] > s[S1] ? 0 : s[S1] > s[S0] ? 1 : 2; s[PH] = 3; return s; }
  }
  // players
  const HOP = 13.9 * (c.hop || 1), pg = .56 * (c.g || 1), Z = (c.sz || 1) * MAN, to = [0, 1, 2, 3].map(i => leap(s, i, 2 * HOP / pg)); // decided for all four before anyone moves
  for (let i = 0; i < 4; i++) {
    const p = P + i * PN, k = ctl[i], b = s[C + k * CN + cB], e = edge[k];
    const mine = s[HOLD] === i, dir = team(i) ? -1 : 1;
    if (e > 0) { if (mine) s[p + TH] = 1; if (mine && s[p + G]) s[p + GA] = WINDUP; else s[p + J] = 9; } else if (s[p + J] > 0) s[p + J]--;
    if (s[p + GA] > 0) { // with the ball you crouch for a moment first: let go in time and it was only a fake
      if (!mine) { s[p + GA] = 0; s[p + J] = 9; } else if (!b) s[p + GA] = 0;
      else { if (s[p + SQ] < .5) s[p + SQ] = .5; if (--s[p + GA] === 0) s[p + J] = 9; }
    }
    if (s[p + FK] > 0) s[p + FK]--;
    if (s[p + BK] > 0) s[p + BK]--;
    if (s[p + FK] > FAKE * .55) s[p + AR] = Math.min(.8, s[p + AR] + 1 / 10); // the fake: arm up, and down again
    else s[p + AR] = b && !(mine && s[p + G] && !s[p + TH]) ? Math.min(1, s[p + AR] + 1 / 24) : Math.max(0, s[p + AR] - 1 / 11);
    const face = mine ? dir : s[BX] > s[p + X] ? 1 : -1;
    s[p + D] += (face - s[p + D]) * .18;
    s[p + SQ] *= .84;
    if (s[p + G]) {
      s[p + VX] -= s[p + VX] * (c.ice ? .028 : .22); // landed: come to a stop
      s[p + RK] += .035;
      s[p + A] += (s[p + VX] * .05 + .03 * sn(s[p + RK]) - s[p + A]) * .2; // standing around, breathing
      if (s[p + J] > 0 && live) {
        const back = mine && s[p + BK] > 0; // just came down with the ball: this jump goes away from the hoop, still facing it
        s[p + VX] = back ? -dir * HOP * .36 : to[i]; s[p + VY] = back ? -HOP * .97 : -HOP;
        s[p + G] = 0; s[p + J] = 0; s[p + AIR] = 0; if (mine) s[FADE] = back ? 1 : 0; s[p + BK] = 0; s[p + DJ] = 0; s[N_HOP]++;
      }
    } else {
      s[p + AIR]++;
      if (c.dj && s[p + J] > 0 && live && !s[p + DJ] && s[p + AIR] > 10) { s[p + DJ] = 1; s[p + J] = 0; s[p + VY] = -HOP * .82; s[p + VX] += (s[p + D] > 0 ? 1 : -1) * 1.5; s[N_HOP]++; }
      s[p + VY] += pg; s[p + VX] += s[WIND] * .7;
      s[p + A] += (Math.max(-.32, Math.min(.32, s[p + VX] * .045)) - s[p + A]) * .1; // stays upright in the air
    }
    s[p + X] += s[p + VX]; s[p + Y] += s[p + VY];
    if (s[p + Y] >= FLOOR && !s[p + G]) { s[p + Y] = FLOOR; s[p + SQ] = Math.min(1, s[p + VY] / 13);
      if (c.tr && s[p + VY] > 5) { s[p + VY] *= -.66; s[p + AIR] = 0; s[p + DJ] = 0; } else { s[p + VY] = 0; s[p + G] = 1; if (mine && s[p + TH]) { if ((hoopX(team(i)) - s[p + X]) * dir < 560) s[p + BK] = BACK; if (!(s[p + J] > 0)) s[p + TH] = 0; } } } // came down still holding it: no throw, and close enough to shoot, the next jump is a step-back
    if (s[p + X] < 34) { s[p + X] = 34; s[p + VX] = Math.abs(s[p + VX]) * .5; } else if (s[p + X] > W - 34) { s[p + X] = W - 34; s[p + VX] = -Math.abs(s[p + VX]) * .5; }
    parts(s, i, Q[i]);
  }
  // players shove each other apart
  for (let i = 0; i < 4; i++) for (let j = i + 1; j < 4; j++) {
    const dx = Q[j].tx - Q[i].tx, dy = Q[j].ty - Q[i].ty, d = Math.sqrt(dx * dx + dy * dy);
    if (d < 44 * Z) {
      const n = d > .01 ? dx / d : i & 1 ? 1 : -1, push = (44 * Z - d) * .5 * (n < 0 ? -1 : 1), a = P + i * PN, b = P + j * PN;
      s[a + X] -= push; s[b + X] += push;
      const rv = s[a + VX] - s[b + VX];
      if (rv * n > 0) { s[a + VX] -= rv * .55; s[b + VX] += rv * .55; }
    }
  }
  for (let i = 0; i < 4; i++) parts(s, i, Q[i]);
  // the ball
  if (s[THRT] > 0) s[THRT]--;
  const ry = rimY(s);
  if (s[HOLD] >= 0) {
    const i = s[HOLD], q = Q[i], py = s[BY];
    const hp = P + i * PN, bnc = live && s[hp + G] && !s[hp + TH] && !(s[hp + GA] > 0) && !(s[hp + FK] > 0) && !(s[hp + BK] > 0); // dribbling
    if (bnc) { const w = sn(s[HELD] * .13); s[DRB] = (FLOOR - br - q.gy) * (1 - w * w) * Math.min(1, s[HELD] / 12); if (s[HELD] > 12 && w * sn((s[HELD] + 1) * .13) < 0) s[N_BNC]++; } else s[DRB] *= .55;
    s[BX] = q.gx; s[BY] = q.gy + s[DRB]; s[BVX] = s[P + i * PN + VX]; s[BVY] = s[P + i * PN + VY]; s[HELD]++;
    if (live) {
      const sp = rimSpan(s, team(i) ? 0 : 1);
      if (!s[P + i * PN + G] && py <= ry && s[BY] >= ry - 6 && s[BX] > sp[0] && s[BX] < sp[1]) { // carried down through the hoop
        s[HOLD] = -1; s[BVX] = 0; s[BVY] = 9; s[BX] = (sp[0] + sp[1]) / 2; s[THR] = i; s[THRT] = 40; s[N_THROW]++; point(s, team(i), 2);
      } else {
        const fk = P + i * PN + FK;
        for (let j = 0; j < 4 && s[HOLD] === i && s[HELD] > SAFE && !c.safe && !(s[fk] > 0); j++) if (team(j) !== team(i) && s[C + ctl[j] * CN + cB] && s[C + ctl[j] * CN + cT] < 18) { // a fresh press with the ball in reach takes it (a pump fake pulls the ball away)
          const near = (x, y, r) => (x - s[BX]) * (x - s[BX]) + (y - s[BY]) * (y - s[BY]) < (br + r) * (br + r);
          if (near(Q[j].gx, Q[j].gy, 20 * Z) || near(Q[j].tx, Q[j].ty, 20 * Z)) { grab(s, j); s[N_STEAL]++; }
        }
        const h = s[HOLD], k = ctl[h];
        if (h === i && edge[k] < 0 && s[P + h * PN + TH] && held[k] < TAP) { s[P + h * PN + TH] = 0; s[P + h * PN + FK] = FAKE; s[N_FAKE]++; } // a quick tap: pump fake
        else if ((h === i && edge[k] < 0 && s[P + h * PN + TH]) || s[HELD] > (c.hot || 420)) letGo(s, h); // let go of the button = throw (too long with the ball: it slips out)
      }
    }
  } else {
    for (let sub = 0; sub < 2; sub++) {
      s[BVY] += g / 2; s[BVX] += s[WIND] / 2;
      const py = s[BY];
      s[BX] += s[BVX] / 2; s[BY] += s[BVY] / 2;
      if (s[BY] > FLOOR - br) { s[BY] = FLOOR - br; if (s[BVY] > 1.5) s[N_BNC]++; s[BVY] = -s[BVY] * (c.b || .74); s[BVX] *= .985; if (s[BVY] > -.8) s[BVY] = 0; }
      if (s[BX] < br) { s[BX] = br; s[BVX] = Math.abs(s[BVX]) * .8; } else if (s[BX] > W - br) { s[BX] = W - br; s[BVX] = -Math.abs(s[BVX]) * .8; }
      if (c.mag && s[BVY] > 0 && s[BY] < ry && s[BY] > ry - 130) { const m = s[BX] < W / 2 ? 0 : 1, sp = rimSpan(s, m), d = (sp[0] + sp[1]) / 2 - s[BX]; if (d < 130 && d > -130) s[BVX] += d * .006 - s[BVX] * .02; }
      for (let side = 0; side < 2; side++) {
        const sp = rimSpan(s, side), bx = side ? W - BOARD : BOARD;
        if (s[BY] > ry - 92 && s[BY] < ry + 14 && Math.abs(s[BX] - bx) < br + 4) { // backboard
          const d = s[BX] < bx ? -1 : 1;
          if (s[BVX] * d < 0) { s[BVX] = -s[BVX] * .68; s[N_RIM]++; if (s[PH] === 1) s[CLEAN] = 0; }
          s[BX] = bx + d * (br + 4);
        }
        for (let e = 0; e < 2; e++) { // the two ends of the rim
          const dx = s[BX] - sp[e], dy = s[BY] - ry, d = Math.sqrt(dx * dx + dy * dy), m = br + 4;
          if (d < m && d > .01) {
            const nx = dx / d, ny = dy / d, v = s[BVX] * nx + s[BVY] * ny;
            s[BX] = sp[e] + nx * m; s[BY] = ry + ny * m;
            if (v < 0) { s[BVX] -= 1.6 * v * nx; s[BVY] -= 1.6 * v * ny; if (s[PH] === 1) s[CLEAN] = 0; if (v < -1.5) s[N_RIM]++; }
          }
        }
        if (live && s[PH] === 1 && s[BVY] > 0 && py < ry && s[BY] >= ry && s[BX] > sp[0] && s[BX] < sp[1]) {
          const t = side ? 0 : 1, th = s[THR], far = th >= 0 && team(th) === t && (t ? s[THRX] > W / 2 : s[THRX] < W / 2);
          point(s, t, far ? 3 : th >= 0 && team(th) !== t ? 4 : 1); // HOW: 1 basket, 2 dunk, 3 from your own half, 4 own goal
        }
      }
    }
    if (s[PH] === 2) { s[BVX] *= .9; }
    s[LOOSE]++;
    if (live && s[PH] === 1) { // whoever touches it has it
      let who = -1, near = 1e9;
      for (let i = 0; i < 4; i++) {
        if (i === s[THR] && s[THRT] > 0) continue;
        const q = Q[i];
        for (const [x, y, r] of [[q.gx, q.gy, 17 * Z], [q.tx, q.ty, 22 * Z], [q.hx, q.hy, 16 * Z * (c.hd || 1)]]) {
          const dx = s[BX] - x, dy = s[BY] - y, d = Math.sqrt(dx * dx + dy * dy) - r - br;
          if (d < 0 && (d < near || (d === near && (s[F] & 1)))) { near = d; who = i; }
        }
      }
      if (who >= 0) grab(s, who);
    }
  }
  return s;
}

// ===== a match: advances to a frame, and rewinds when a press arrives late =====
class Match {
  constructor(seed, setup) {
    this.setup = setup; this.s = create(seed, setup); this.ev = setup.bots.map(() => []); // ev[controller] = [[frame, down], ...] in order
    this.saves = [Float64Array.from(this.s)]; this.rewinds = 0;
  }
  get frame() { return this.s[F]; }
  at(k, f) { const e = this.ev[k]; let d = 0; for (let i = e.length - 1; i >= 0; i--) if (e[i][0] <= f) { d = e[i][1]; break; } return d; }
  to(f) {
    const inp = [0, 0, 0, 0], n = this.ev.length;
    while (this.s[F] < f) {
      for (let k = 0; k < n; k++) inp[k] = this.at(k, this.s[F]);
      step(this.s, this.setup, inp);
      if (this.s[F] % 20 === 0) this.saves[this.s[F] / 20] = Float64Array.from(this.s);
    }
  }
  back(f) { // forget everything from frame f on
    if (f >= this.s[F]) return;
    const i = Math.max(0, Math.floor(f / 20));
    this.s = Float64Array.from(this.saves[i]); this.saves.length = i + 1; this.rewinds++;
  }
  press(k, f, down) { this.back(f); this.ev[k].push([f, down ? 1 : 0]); } // your own presses are always in order
  replace(k, list) { // the full, corrected list for one controller: rewinds only if something changed in the past
    const old = this.ev[k];
    let i = 0; while (i < old.length && i < list.length && old[i][0] === list[i][0] && old[i][1] === list[i][1]) i++;
    if (i === old.length && i === list.length) return;
    this.back(Math.min(old[i] ? old[i][0] : 1e9, list[i] ? list[i][0] : 1e9));
    this.ev[k] = list;
  }
}
// ranked online: turns the raw presses into the same list on every screen. A press counts at the frame it was made, but never more
// than LATE frames before the server got it, so nobody can rewrite the past.
const LATE = 60, VER = 6; // VER goes up whenever the rules of the game change: two people on different versions can't play each other
function clean(list, t0) { // list: [{f, d, t}] in the order they were sent
  const out = []; let last = -1, was = 0;
  for (const m of list) {
    const got = Math.floor((m.t - t0) * .06), f = Math.max(Math.floor(m.f) || 0, got - LATE, last + 1), d = m.d ? 1 : 0;
    if (d === was || f > got + 120) continue;
    out.push([f, d]); last = f; was = d;
  }
  return out;
}
root.SKY = { VER, TAP, goTo, MAN, BOARD, SCENES, aim, names, W, H, FLOOR, WIN, CARDS, SIZE, LATE, create, step, parts, card, rimY, rimSpan, ballR, team, sn, cs, Match, clean,
  K: { F, PH, T, S0, S1, CARD, PLAY, LAST, WINNER, PTS, HOW, BX, BY, BVX, BVY, HOLD, HELD, THR, WIND, N_HOP, N_BNC, N_CATCH, N_THROW, N_RIM, N_STEAL, CARD2, CARD3, CARD4, SCENE, CLEAN, N_FAKE, FADE, DRB, C, CN, P, PN, X, Y, VX, VY, A, AR, D, G, AIR, SQ, TH, RK, BK, FK, cB, cT } };
})(typeof window === "undefined" ? module.exports : window);
