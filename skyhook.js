// Skyhook's game engine (used by skyhook.html). No drawing and no network in here.
// A match is a pure function of (seed, setup, button presses): every player's browser works out the exact same game, so online
// play only has to send presses. That only holds while this file sticks to + - * / and Math.sqrt/floor/min/max/abs/imul:
// Math.sin and friends give slightly different answers in different browsers, so use sn() and cs() below instead.
(function (root) {
"use strict";
const W = 1280, H = 720, FLOOR = 637, RIM = 352, BOARD = 60, R0 = 73, R1 = 147, MAN = .94; // the left hoop; the right one is mirrored. MAN: how big everyone is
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
// bump bumpers in the air, grow the ball gets bigger, in hoops moved inward, sp how fast people rock,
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
  { n: "Feather ball", d: "It takes its time coming down.", k: "ball", bg: .55, b: .5, br: 16 },
  { n: "Typhoon", d: "Hold on to your shorts.", k: "air", wind: .11, sc: 8 },
  { n: "Octopus arms", d: "Nothing is out of reach.", k: "arm", arm: 100 },
  { n: "Lead boots", d: "Everybody feels heavy.", k: "legs", hop: .84, rk: .75 },
  { n: "Bobbleheads", d: "Huge heads on tiny people.", k: "body", hd: 2.1, sz: .8 },
  { n: "Wild rims", d: "They won't hold still.", k: "rim", mv: 84 },
  { n: "Pinball", d: "Mind the bumpers.", k: "pin", bump: 1 },
  { n: "Snowball", d: "The ball keeps growing.", k: "ball", br: 11, grow: 19 },
  { n: "Short court", d: "The hoops came closer.", k: "len", in: 150 },
  { n: "Espresso", d: "Everybody rocks twice as fast.", k: "legs", sp: 2.2 },
];
const SCENES = 13; // 0 rooftop, 1 beach, 2 gym, 3 snow, 4 moon base, 5 neon alley, 6 subway, 7 canyon, 8 pirate ship, 9 volcano, 10 temple, 11 night fair, 12 farm (sc above: a modifier's own court)

// The whole game state is one array of numbers, so saving and rewinding it is a plain copy.
const F = 0, PH = 1, T = 2, S0 = 3, S1 = 4, CARD = 5, RNG = 6, PLAY = 7, LAST = 8, WINNER = 9, PTS = 10, HOW = 11, // PH: 0 tip-off, 1 play, 2 point scored, 3 over
  BX = 12, BY = 13, BVX = 14, BVY = 15, HOLD = 16, HELD = 17, THR = 18, THRT = 19, THRX = 20, WIND = 21,
  N_HOP = 22, N_BNC = 23, N_CATCH = 24, N_THROW = 25, N_RIM = 26, N_STEAL = 27, LOOSE = 28, CARD2 = 29, SCENE = 30, CLEAN = 31, N_FAKE = 32, FADE = 33, DRB = 34, CARD3 = 35, CARD4 = 36, N_BLOCK = 37, C = 38, CN = 5, P = C + 4 * CN, PN = 18, SH = P + 4 * PN, LIVES = SH + 1, ROW = SH + 2, N_BUMP = SH + 3, AGE = SH + 4; // SH, LIVES, ROW: Hot Hand (which shot, misses left, baskets in a row), AGE: frames since the tip-off, CLEAN: the shot hasn't touched the rim, FADE: the shooter jumped away from the hoop, DRB: how far below the hand the ball is while dribbling
// per controller (4): button, frames held, bot wait, bot noise, bot hold time
const cB = 0, cT = 1, cW = 2, cN = 3, cH = 4;
// per player (4): foot x y, speed, lean, spare, stride, arm 0..1, facing -1..1, on the ground, wants to hop, armed to throw, squash, air time, used the second hop,
// one spare, one spare, time left that a quick tap protects the ball
const X = 0, Y = 1, VX = 2, VY = 3, A = 4, AV = 5, AR = 7, D = 8, G = 9, J = 10, TH = 11, SQ = 12, AIR = 13, DJ = 14, FK = 17; // AV: how fast they're tipping over
const TAP = 9, FAKE = 16, SAFE = 30; // frames: a press shorter than this keeps the ball (a hop, or a pump fake), how long that protects it, how long a new owner can't be robbed
// Bodies are wobbly toys with heavy feet: on the ground they rock back and forth forever, in the air they keep turning, and a bad landing lays them flat until they rock back up.
const ROCK = .0046, PUMP = .02, KICK = .03, SWING = .56, JUMP = 12.6, FALL = .42, MID = 50; // how hard the feet pull them upright, what keeps them rocking, the push that starts the rocking again right after a landing, how far they rock (radians), jump speed, gravity, where they turn around in the air
const LEAP = 5.3; // how fast a jump from a full lean carries you. With the ball you go straight up: no travelling
const TIP = 480; // where the ball waits before a tip-off: over the middle, below the modifier banners
const GETUP = .115; // how fast somebody lying down gets back on their feet (radians a frame)
const SIZE = P + 4 * PN + 5;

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
const rimSpan = (s, side) => { const c = card(s), w = c.wide || 0, n = c.in || 0; return side ? [W - R1 - w - n, W - R0 - n] : [R0 + n, R1 + w + n]; }; // side 0 = left hoop
const ballR = s => { const c = card(s); return (c.br || 17) + (c.grow ? c.grow * Math.min(1, s[AGE] / 1100) : 0); };
const BUMPS = [[W / 2, 200, 30], [W / 2 - 240, 470, 26], [W / 2 + 240, 470, 26]]; // the bumpers of Pinball: x, y, radius. Kept out of the way a normal shot flies: at 268 high they ate more than half of the long ones
const boardX = (s, side) => { const n = BOARD + (card(s).in || 0); return side ? W - n : n; };
const ballG = s => .29 * (card(s).g || 1) * (card(s).bg || 1);

// setup.mods: 0 modifiers on, 1 off, 2 chaos (two to four, every point). setup.pool: only these modifiers can turn up
const RB = CARDS.findIndex(c => c.x2); // the rainbow ball turns up twice as often as the others
const STACK = [.85, .42, .4, .4], WILD = [1, 1, .55, .5]; // the chance of a first, second, third and fourth modifier
function draw(s, setup, got) { // one that isn't like the ones already on, and wasn't the main one last time
  const pool = setup.pool && setup.pool.length ? setup.pool : null;
  for (let t = 0; t < 12; t++) { const c = pool ? pool[Math.floor(rnd(s) * pool.length)] : Math.floor(rnd(s) * CARDS.length) || RB; if (CARDS[c] && c !== s[CARD] && !got.some(g => CARDS[g].k === CARDS[c].k)) return c; }
  return 0;
}
const tipTime = s => { const n = names(s).length; return n ? 170 + n * 40 : 80; }; // long enough to read every modifier
function tipoff(s, setup, first) {
  const got = [], odds = setup.mods === 2 ? WILD : STACK;
  if (setup.mods !== 1 && (setup.mods === 2 || !first)) for (const o of odds) { if (rnd(s) >= o) break; const c = draw(s, setup, got); if (!c) break; got.push(c); }
  SLOTS.forEach((c, i) => { s[c] = got[i] || 0; }); s[PH] = 0; s[T] = tipTime(s);
  const own = card(s).sc; let sc = Math.floor(rnd(s) * SCENES); if (sc === s[SCENE]) sc = (sc + 1) % SCENES;
  s[SCENE] = own === undefined ? sc : own; s[CLEAN] = 0; s[FADE] = 0;
  s[WIND] = card(s).wind ? (rnd(s) < .5 ? -1 : 1) * card(s).wind : 0;
  s[DRB] = 0; s[AGE] = 0; s[BX] = W / 2; s[BY] = TIP; s[BVX] = 0; s[BVY] = 0; s[HOLD] = -1; s[HELD] = 0; s[THR] = -1; s[THRT] = 0; s[LOOSE] = 0;
  const spots = [430, 230, W - 430, W - 230], flip = rnd(s) < .5 ? 1 : 0, r0 = rnd(s) * TAU, r1 = rnd(s) * TAU, w = Math.sqrt(ROCK);
  for (let i = 0; i < 4; i++) {
    const p = P + i * PN, t = team(i);
    s[p + X] = spots[i ^ flip]; s[p + Y] = FLOOR; s[p + VX] = s[p + VY] = 0;
    const at = i & 1 ? r1 : r0, m = t ? -1 : 1; s[p + A] = SWING * sn(at) * m; s[p + AV] = SWING * w * cs(at) * m; // both sides start as mirror images: a fair tip-off
    s[p + AR] = 0; s[p + D] = t ? -1 : 1; s[p + G] = 1; s[p + J] = 0; s[p + TH] = 0; s[p + SQ] = 0; s[p + AIR] = 0; s[p + DJ] = 0; s[p + FK] = 0;
  }
}
// ===== Hot Hand (setup.shoot): only player 0, already holding the ball. Every shot starts from somewhere else, further out as it goes on. Three misses and it's over =====
const HOT = ["Beach ball", "Crosswind", "Moon court", "Restless rims", "High rims", "Low rims", "Bowling ball", "Feather ball", "Pinball", "Short court", "Pocket size", "Giants", "Espresso", "Lights out", "Long arms", "Typhoon", "Wild rims"].map(n => CARDS.findIndex(c => c.n === n));
function nextShot(s) {
  const n = s[SH]++, got = [];
  if (n >= 4) for (const o of n >= 16 ? [1, .6] : [.75, 0]) if (rnd(s) < o) for (let t = 0; t < 12; t++) { const c = HOT[Math.floor(rnd(s) * (n < 10 ? 9 : HOT.length))]; if (c !== s[CARD] && !got.some(g => CARDS[g].k === CARDS[c].k)) { got.push(c); break; } }
  SLOTS.forEach((c, i) => { s[c] = got[i] || 0; }); const c = card(s); s[PH] = 0; s[T] = got.length ? 75 + got.length * 25 : 24; s[AGE] = 0;
  if (n % 5 === 0) { const sc = Math.floor(rnd(s) * SCENES); s[SCENE] = sc === s[SCENE] ? (sc + 1) % SCENES : sc; } if (c.sc !== undefined) s[SCENE] = c.sc;
  s[WIND] = c.wind ? (rnd(s) < .5 ? -1 : 1) * c.wind : 0; s[CLEAN] = 0; s[FADE] = 0; s[DRB] = 0; s[HOLD] = 0; s[HELD] = 0; s[THR] = -1; s[THRT] = 0; s[LOOSE] = 0; s[BVX] = s[BVY] = 0;
  for (let i = 0; i < 4; i++) { const p = P + i * PN; for (let k = 0; k < PN; k++) s[p + k] = 0; s[p + X] = -5000 * i; s[p + Y] = FLOOR; s[p + G] = 1; s[p + D] = 1; }
  s[P + X] = Math.max(60, hoopX(s, 0) - 190 - rnd(s) * Math.min(1, .25 + n / 28) * 830); const at = rnd(s) * TAU; s[P + A] = SWING * sn(at); s[P + AV] = SWING * Math.sqrt(ROCK) * cs(at);
  const q = parts(s, 0, Q[0]); s[BX] = q.gx; s[BY] = q.gy;
}
function miss(s) { s[PH] = 2; s[T] = 62; s[HOW] = 5; s[ROW] = 0; if (--s[LIVES] <= 0) s[WINNER] = 2; }

function create(seed, setup) {
  const s = new Float64Array(SIZE);
  s[RNG] = seed | 0; s[LAST] = -1; s[WINNER] = -1; s[CARD] = -1; s[HOLD] = -1; s[SCENE] = -1;
  if (setup.shoot) { s[LIVES] = 3; nextShot(s); } else tipoff(s, setup, true);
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
// The throw you'd get by letting go right now. The game knows the arc that would drop into the hoop, then your body bends it: TV[2] is how far off it is, as a
// share of the distance (0 = straight in). You want the arm all the way up near the top of the jump. Leaning in throws it long, leaning away throws it short.
function throwV(s, i, q) {
  const p = P + i * PN, c = card(s), g = ballG(s), sp = rimSpan(s, team(i) ? 0 : 1), dx = (sp[0] + sp[1]) / 2 - q.gx, dist = Math.abs(dx), ar = s[p + AR];
  let off = ar < .78 ? (ar / .78 - 1) * .6 : 0;
  off += s[p + A] * (dx > 0 ? 1 : -1) * .15 + (s[p + G] ? -.16 : s[p + VY] * .026); // a set shot is short: fine right under the hoop, not from anywhere else
  let ry = rimY(s), t = 0, vy = 0;
  for (let k = 0; k < (c.mv ? 3 : 1); k++) { // a moving hoop: aim at where it will be
    const peak = Math.min(q.gy, ry) - 26 - dist * .08;
    vy = -Math.sqrt(2 * g * (q.gy - peak)); t = (-vy + Math.sqrt(2 * g * (ry - peak))) / g;
    if (c.mv) ry = RIM + (c.rim || 0) + c.mv * sn((s[F] + t) * .022);
  }
  TV[0] = dx * (1 + off) / t - s[WIND] * (t / 2 + .25); TV[1] = vy - g / 4; TV[2] = off;
  return TV;
}
// half a frame of a flying ball: floor, walls, boards and rims. Returns the hoop it just dropped through (0 left, 1 right) or -1
function fly(s, c, br, g, ry) {
  let into = -1;
  if (c.bump) for (const [x, y, q] of BUMPS) { // off a bumper, faster than it came
    const dx = s[BX] - x, dy = s[BY] - y, d = Math.sqrt(dx * dx + dy * dy); if (d >= q + br || d < .01) continue;
    const nx = dx / d, ny = dy / d, v = s[BVX] * nx + s[BVY] * ny; s[BX] = x + nx * (q + br); s[BY] = y + ny * (q + br); if (v < 0) { const k = 1 + Math.max(1, Math.min(1.25, 9 / -v)); s[BVX] -= k * v * nx; s[BVY] -= k * v * ny; s[N_BUMP]++; if (s[PH] === 1) s[CLEAN] = 0; }
  }
  s[BVY] += g / 2; s[BVX] += s[WIND] / 2;
  const py = s[BY];
  s[BX] += s[BVX] / 2; s[BY] += s[BVY] / 2;
  if (s[BY] > FLOOR - br) { s[BY] = FLOOR - br; if (s[BVY] > 1.5) s[N_BNC]++; s[BVY] = -s[BVY] * (c.b || .74); s[BVX] *= .985; if (s[BVY] > -.8) s[BVY] = 0; }
  if (s[BX] < br) { s[BX] = br; s[BVX] = Math.abs(s[BVX]) * .8; } else if (s[BX] > W - br) { s[BX] = W - br; s[BVX] = -Math.abs(s[BVX]) * .8; }
  if (c.mag && s[BVY] > 0 && s[BY] < ry && s[BY] > ry - 130) { const m = s[BX] < W / 2 ? 0 : 1, sp = rimSpan(s, m), d = (sp[0] + sp[1]) / 2 - s[BX]; if (d < 130 && d > -130) s[BVX] += d * .006 - s[BVX] * .02; }
  for (let side = 0; side < 2; side++) {
    const sp = rimSpan(s, side), bx = boardX(s, side);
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
    if (s[BVY] > 0 && py < ry && s[BY] >= ry && s[BX] > sp[0] && s[BX] < sp[1]) into = side;
  }
  return into;
}
// the flight you'd get by letting go right now, for the dotted line: { n, xy: [x, y, ...], hit: goes in if nobody touches it }
const NEXT = new Float64Array(SIZE), NQ = {};
function path(now, i, o) {
  const s = NEXT, p = P + i * PN; s.set(now); s[p + AR] = Math.min(1, s[p + AR] + 1 / 22); // the button counts one frame from now: move the player that far first
  if (!s[p + G]) { const m = MID * (card(s).sz || 1) * MAN, a = s[p + A], b = a + s[p + AV] * .992; s[p + VY] += FALL * (card(s).g || 1); s[p + A] = b; s[p + X] += s[p + VX] + (sn(a) - sn(b)) * m; s[p + Y] += s[p + VY] + (cs(b) - cs(a)) * m; }
  const v = throwV(s, i, parts(s, i, NQ)), c = card(s), g = ballG(s), br = ballR(s), xy = o.xy, rim = s[N_RIM]; o.n = 0; o.hit = false;
  s[BX] = NQ.gx; s[BY] = NQ.gy; s[BVX] = v[0]; s[BVY] = v[1];
  for (let n = 1; n < 300; n++) { // the same flight as the real one, bounces off the rim included, as if nobody was in the way
    s[F]++; const ry = rimY(s); let into = -1; for (let k = 0; k < 2 && into < 0; k++) into = fly(s, c, br, g, ry);
    if (into >= 0) { o.hit = into === (team(i) ? 0 : 1); break; }
    if (s[BY] > FLOOR - br - 1) break;
    if (n % 3 === 0 && s[N_RIM] === rim) { xy[o.n * 2] = s[BX]; xy[o.n * 2 + 1] = s[BY]; o.n++; } // drawn up to the first bounce
  }
  return o;
}
function letGo(s, i) {
  const v = throwV(s, i, Q[i]);
  s[BVX] = v[0]; s[BVY] = v[1]; s[HOLD] = -1; s[HELD] = 0; s[THR] = i; s[THRT] = 22; s[THRX] = s[P + i * PN + X]; s[LOOSE] = 0; s[CLEAN] = 1; s[FADE] = !s[P + i * PN + G] && s[P + i * PN + A] * (team(i) ? -1 : 1) < -.38 ? 1 : 0;
  s[P + i * PN + TH] = 0; s[N_THROW]++;
}
function grab(s, i, b) { // b: the button is down. Caught in the air with your arm up: let go and it's a shot
  s[HOLD] = i; s[HELD] = 0; s[CLEAN] = 0; s[FADE] = 0; s[P + i * PN + FK] = 0; s[P + i * PN + TH] = b && !s[P + i * PN + G] ? 1 : 0; s[THR] = -1; s[N_CATCH]++; }
function point(s, t, how, solo) {
  if (solo) { if (t) return miss(s); const n = s[CLEAN] && how !== 2 ? 2 : 1; s[S0] += n; s[LAST] = 0; s[PTS] = n; s[HOW] = how === 2 ? 2 : 1; s[PH] = 2; s[T] = 78; if (++s[ROW] % 5 === 0 && s[LIVES] < 3) s[LIVES]++; return; } // a swish counts 2, five in a row give a miss back
  const n = card(s).x2 ? 2 : 1; s[S0 + t] += n; s[LAST] = t; s[PTS] = n; s[HOW] = how; s[PH] = 2; s[T] = 105;
  if (s[S0 + t] >= WIN) s[WINNER] = t;
}

// ===== moving: nobody walks. Everyone swings back and forth, and a jump goes the way that player leans right then =====
const hoopX = (s, t) => { const x = (R0 + R1) / 2 + (card(s).in || 0); return t ? x : W - x; }; // the hoop team t shoots at
function goTo(s, i) { // where a bot would like this player to be
  const t = team(i), dir = t ? -1 : 1, m = i ^ 1, h = s[HOLD], me = s[P + i * PN + X], mate = s[P + m * PN + X];
  const first = x => { const a = Math.abs(me - x), b = Math.abs(mate - x); return a < b || (a === b && i < m); }; // am I the closer one of my team?
  if (h === i) return hoopX(s, t) - dir * 118;
  if (h === m) { const x = mate + dir * 210, far = hoopX(s, t) - dir * 170; return x * dir > far * dir ? mate - dir * 190 : x; } // get open: ahead of the ball, or behind it when it's close to the hoop
  if (h >= 0) { const o = s[P + h * PN + X]; return first(o) ? o - dir * 58 : o - dir * 270; } // stay between them and our hoop
  const x = Math.max(40, Math.min(W - 40, s[BX] + s[BVX] * 25));
  return first(x) ? x : (x + hoopX(s, 1 - t)) / 2 + dir * 60;
}
const lean = (s, i) => Math.max(-1, Math.min(1, sn(s[P + i * PN + A]) * 1.2 / sn(SWING))); // -1..1
const leap = (s, i) => s[HOLD] === i ? 0 : lean(s, i) * LEAP * (card(s).rk || 1); // sideways speed of a jump right now
const reach = (s, i) => { const c = card(s); return leap(s, i) * 2 * JUMP * (c.hop || 1) / (FALL * (c.g || 1)); }; // how far away it lands

// ===== the bot: it presses the same one button you do =====
const BOT = [null, { re: 62, no: 190, ok: 45, fk: .04, st: .02 }, { re: 30, no: 95, ok: 26, fk: .16, st: .05 }, { re: 10, no: 30, ok: 14, fk: .3, st: .12 }]; // 1 easy, 2 normal, 3 hard: reaction, aim error, how close is good enough, how often it pump fakes, how eagerly it goes for a steal
function bot(s, k, ctl, lv) {
  const c = C + k * CN, L = BOT[lv], down = s[c + cB], h = s[HOLD];
  if (s[c + cW] > 0) s[c + cW]--;
  if (h >= 0 && ctl[h] === k) { // we have the ball
    const p = P + h * PN, dir = team(h) ? -1 : 1, dist = (hoopX(s, team(h)) - s[p + X]) * dir;
    if (!down) {
      if (s[c + cW] > 0 || !s[p + G]) return 0;
      const f = lean(s, h) * dir; // wait for the right moment in the swing: nearly upright, a little back when the hoop is close
      if (s[p + A] > .85 || s[p + A] < -.85 || (dist > 170 ? f < -.35 || f > .45 : f > .2)) return 0;
      let guarded = 0; for (let i = 0; i < 4; i++) if (team(i) !== team(h)) { const d = (s[P + i * PN + X] - s[p + X]) * dir; if (d > -20 && d < 150) guarded = 1; }
      s[c + cN] = (rnd(s) - .5) * 2 * L.no; s[c + cH] = guarded && rnd(s) < L.fk ? 1 : 0; // 1: this press is only a fake
      return 1;
    }
    if (!s[p + TH]) return 0; // landed with it, or still holding from before the catch: let go so the next press counts
    if (s[c + cH] === 1) { if (s[c + cT] < 4) return 1; s[c + cW] = 12; return 0; }
    const m = throwV(s, h, Q[h])[2] * dist * 1.4 + s[c + cN];
    if (m < L.ok && m > -L.ok && s[c + cT] > TAP) { s[c + cW] = L.re; return 0; }
    if (s[p + G] && s[c + cT] > 20) { s[c + cW] = L.re; return 0; }
    return 1;
  }
  if (down) { if (s[c + cT] >= s[c + cH]) { s[c + cW] = L.re + Math.floor(rnd(s) * L.re * .6); return 0; } return 1; }
  if (s[c + cW] > 0) return 0;
  const move = () => { // nothing to grab yet: jump when one of my players leans toward where they're needed
    for (let i = 0; i < 4; i++) if (ctl[i] === k && s[P + i * PN + G]) {
      const d = goTo(s, i) - s[P + i * PN + X], a = Math.abs(d), e = Math.abs(d - reach(s, i));
      if (h < 0 && s[LOOSE] > 240 && rnd(s) < .02) { s[c + cH] = 5; return 1; } // the ball has been lying around: anything is better than waiting
      if (a > (h < 0 ? 22 : 70) && e < a * .75 && (e < 60 || Math.abs(lean(s, i)) > .7) && rnd(s) < .07 * lv) { s[c + cH] = 5; return 1; }
    }
    return 0;
  };
  if (h >= 0 && team(h) === team(ctl.indexOf(k))) return move(); // a teammate has it: get open
  let best = -1, bd = 1e9;
  for (let i = 0; i < 4; i++) if (ctl[i] === k && s[P + i * PN + G]) { const d = Math.abs(s[P + i * PN + X] - s[BX]); if (d < bd) { bd = d; best = i; } }
  if (best < 0) return 0;
  if (h >= 0) { // they have it: jump at a shot (or at a fake), or reach in
    const o = P + h * PN;
    if (bd < 190 && ((s[o + AR] > .25 && rnd(s) < .05 + .05 * lv) || (s[HELD] > SAFE && rnd(s) < L.st * .16))) { s[c + cH] = 12; return 1; }
    return bd < 110 ? 0 : move();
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
  if (s[PH] === 0) { if (--s[T] <= 0) { s[PH] = 1; s[BVY] = -Math.sqrt(2 * g * (TIP - 230)); } } // the tip-off: straight up from the middle
  else if (s[PH] === 2) { if (--s[T] <= 0) { if (s[WINNER] >= 0) { s[PH] = 3; return s; } if (setup.shoot) nextShot(s); else tipoff(s, setup, false); return s; } }
  else {
    s[PLAY]++; s[AGE]++;
    if (s[PLAY] >= CAP && !setup.shoot) { s[WINNER] = s[S0] > s[S1] ? 0 : s[S1] > s[S0] ? 1 : 2; s[PH] = 3; return s; }
  }
  // players
  const HOP = JUMP * (c.hop || 1), pg = FALL * (c.g || 1), Z = (c.sz || 1) * MAN;
  for (let i = 0; i < (setup.shoot ? 1 : 4); i++) {
    const p = P + i * PN, k = ctl[i], b = s[C + k * CN + cB], e = edge[k];
    const mine = s[HOLD] === i, dir = team(i) ? -1 : 1;
    if (e > 0) { if (mine) s[p + TH] = 1; s[p + J] = 9; } else if (s[p + J] > 0) s[p + J]--;
    if (s[p + FK] > 0) s[p + FK]--;
    if (s[p + FK] > FAKE * .55) s[p + AR] = Math.min(.8, s[p + AR] + 1 / 10); // the fake: arm up, and down again
    else s[p + AR] = (b || (e < 0 && mine && s[p + TH])) && !(mine && s[p + G] && !s[p + TH]) ? Math.min(1, s[p + AR] + 1 / 22) : Math.max(0, s[p + AR] - 1 / 16);
    const face = mine ? dir : s[BX] > s[p + X] ? 1 : -1;
    s[p + D] += (face - s[p + D]) * .18;
    s[p + SQ] *= .84;
    if (s[p + G]) {
      s[p + VX] -= s[p + VX] * (c.ice ? .028 : .22); // landed: come to a stop
      const a = s[p + A] / (SWING / 2); // rocking: pushed along while small, slowed down when it's a lot
      s[p + AV] += -ROCK * (c.sp ? c.sp * c.sp : 1) * s[p + A] + PUMP * (c.sp || 1) * Math.max(-5, 1 - a * a) * s[p + AV];
      const m = s[p + A] < 0 ? -1 : 1, down = s[p + A] * m > .75; // down on the floor: pushes off and stands up, then swings on as usual
      if (down) s[p + AV] += (-GETUP * m - s[p + AV]) * .25;
      s[p + A] += s[p + AV];
      if (down && s[p + A] * m <= .75) s[p + AV] = -.04 * m;
      if (s[p + A] > 1.5) { s[p + A] = 1.5; s[p + AV] *= -.2; } else if (s[p + A] < -1.5) { s[p + A] = -1.5; s[p + AV] *= -.2; } // flat on the floor
      if (s[p + J] > 0 && live) {
        s[p + VX] = leap(s, i) + (c.ice ? s[p + VX] * .4 : 0); s[p + VY] = -HOP * Math.max(.55, Math.min(1, cs(s[p + A]) * 1.15)); s[p + AV] = s[p + AV] * .6 + sn(s[p + A]) * .012; // lying down you only get a small hop
        s[p + G] = 0; s[p + J] = 0; s[p + AIR] = 0; s[p + DJ] = 0; s[N_HOP]++;
      }
    } else {
      s[p + AIR]++;
      if (c.dj && s[p + J] > 0 && live && !s[p + DJ] && s[p + AIR] > 10) { s[p + DJ] = 1; s[p + J] = 0; s[p + VY] = -HOP * .82; s[p + VX] += (s[p + A] > 0 ? 1 : -1) * 1.5; s[N_HOP]++; }
      s[p + VY] += pg; s[p + VX] += s[WIND] * .7;
      const m = MID * Z, x0 = sn(s[p + A]) * m, y0 = cs(s[p + A]) * m; // turning around the belly, not the feet
      s[p + AV] *= .992; s[p + A] = Math.max(-2.3, Math.min(2.3, s[p + A] + s[p + AV]));
      s[p + X] += x0 - sn(s[p + A]) * m; s[p + Y] += cs(s[p + A]) * m - y0;
    }
    s[p + X] += s[p + VX]; s[p + Y] += s[p + VY];
    const low = s[p + Y] - cs(s[p + A]) * 100 * Z + 14 * Z - FLOOR; // the head comes down first: it stays above the floor and the feet swing down after it
    if (!s[p + G] && low > 0) { s[p + Y] -= low; if (s[p + VY] > 0) s[p + VY] *= -.2; s[p + VX] *= .9; s[p + AV] += (s[p + A] > 0 ? -1 : 1) * .008; }
    if (s[p + Y] >= FLOOR && !s[p + G]) { s[p + Y] = FLOOR; s[p + SQ] = Math.min(1, s[p + VY] / 13);
      if (c.tr && s[p + VY] > 5) { s[p + VY] *= -.66; s[p + AIR] = 0; s[p + DJ] = 0; } else { s[p + VY] = 0; s[p + G] = 1; s[p + AV] = s[p + AV] * .7 + s[p + VX] * .003; if (s[p + A] < .75 && s[p + A] > -.75 && s[p + AV] < KICK && s[p + AV] > -KICK) s[p + AV] = s[p + AV] < 0 || (s[p + AV] === 0 && s[p + A] > 0) ? -KICK : KICK; if (mine && s[p + TH] && !(s[p + J] > 0)) s[p + TH] = 0; } } // came down still holding it: no throw, you keep the ball
    if (s[p + X] < 34) { s[p + X] = 34; s[p + VX] = Math.abs(s[p + VX]) * .5; } else if (s[p + X] > W - 34) { s[p + X] = W - 34; s[p + VX] = -Math.abs(s[p + VX]) * .5; }
    parts(s, i, Q[i]); if (Q[i].hx < 16) s[p + X] += 16 - Q[i].hx; else if (Q[i].hx > W - 16) s[p + X] -= Q[i].hx - W + 16;
    parts(s, i, Q[i]);
  }
  // players shove each other apart
  for (let i = 0; i < 4; i++) for (let j = i + 1; j < 4; j++) {
    const dx = Q[j].tx - Q[i].tx, dy = Q[j].ty - Q[i].ty, d = Math.sqrt(dx * dx + dy * dy);
    if (d < 44 * Z) {
      const n = d > .01 ? dx / d : i & 1 ? 1 : -1, push = (44 * Z - d) * .5 * (n < 0 ? -1 : 1), a = P + i * PN, b = P + j * PN;
      s[a + X] -= push; s[b + X] += push;
      const rv = s[a + VX] - s[b + VX];
      if (rv * n > 0) { s[a + VX] -= rv * .55; s[b + VX] += rv * .55; s[a + AV] -= rv * .006; s[b + AV] += rv * .006; } // a good bump tips you over
    }
  }
  for (let i = 0; i < 4; i++) parts(s, i, Q[i]);
  // the ball
  if (s[THRT] > 0) s[THRT]--;
  const ry = rimY(s);
  if (s[HOLD] >= 0) {
    const i = s[HOLD], q = Q[i], py = s[BY];
    const hp = P + i * PN, bnc = live && s[hp + G] && !s[hp + TH] && !(s[hp + FK] > 0); // dribbling
    if (bnc) { const w = sn(s[HELD] * .13); s[DRB] = (FLOOR - br - q.gy) * (1 - w * w) * Math.min(1, s[HELD] / 12); if (s[HELD] > 12 && w * sn((s[HELD] + 1) * .13) < 0) s[N_BNC]++; } else s[DRB] *= .55;
    s[BX] = q.gx; s[BY] = q.gy + s[DRB]; s[BVX] = s[P + i * PN + VX]; s[BVY] = s[P + i * PN + VY]; s[HELD]++;
    if (live) {
      const sp = rimSpan(s, team(i) ? 0 : 1);
      if (!s[P + i * PN + G] && py <= ry && s[BY] >= ry - 6 && s[BX] > sp[0] && s[BX] < sp[1]) { // carried down through the hoop
        s[HOLD] = -1; s[BVX] = 0; s[BVY] = 9; s[BX] = (sp[0] + sp[1]) / 2; s[THR] = i; s[THRT] = 40; s[N_THROW]++; point(s, team(i), 2, setup.shoot);
      } else {
        const fk = P + i * PN + FK;
        for (let j = 0; j < 4 && s[HOLD] === i && s[HELD] > SAFE && !c.safe && !(s[fk] > 0); j++) if (team(j) !== team(i) && s[C + ctl[j] * CN + cB] && s[C + ctl[j] * CN + cT] < 26) { // a fresh press with the ball in reach takes it (a pump fake pulls the ball away)
          const near = (x, y, r) => (x - s[BX]) * (x - s[BX]) + (y - s[BY]) * (y - s[BY]) < (br + r) * (br + r);
          if (near(Q[j].gx, Q[j].gy, 25 * Z) || near(Q[j].tx, Q[j].ty, 22 * Z)) { grab(s, j, 0); s[N_STEAL]++; }
        }
        const h = s[HOLD], k = ctl[h];
        if (h === i && edge[k] < 0 && s[P + h * PN + TH] && held[k] < TAP) { s[P + h * PN + TH] = 0; s[P + h * PN + FK] = FAKE; s[N_FAKE]++; } // a quick tap: you keep the ball
        else if ((h === i && edge[k] < 0 && s[P + h * PN + TH]) || s[HELD] > (c.hot || 420)) letGo(s, h); // let go of the button = throw (too long with the ball: it slips out)
      }
    }
  } else if (s[PH] === 0) s[BY] = TIP + 7 * sn(s[T] * .09); // waits over the middle while the modifiers are announced
  else {
    for (let sub = 0; sub < 2; sub++) {
      const side = fly(s, c, br, g, ry);
      if (side >= 0 && live && s[PH] === 1) {
        const t = side ? 0 : 1, th = s[THR], far = th >= 0 && team(th) === t && (t ? s[THRX] > W / 2 : s[THRX] < W / 2);
        point(s, t, far ? 3 : th >= 0 && team(th) !== t ? 4 : 1, setup.shoot); // HOW: 1 basket, 2 dunk, 3 from your own half, 4 own goal
      }
    }
    if (s[PH] === 2) { s[BVX] *= .9; }
    s[LOOSE]++;
    if (setup.shoot && live && s[PH] === 1 && (s[BY] >= FLOOR - br - 1 || s[LOOSE] > 480)) miss(s); // it touched the floor
    if (live && s[PH] === 1) { // whoever touches it has it
      let who = -1, near = 1e9, slap = 0; const th = s[THR], sp = Math.sqrt(s[BVX] * s[BVX] + s[BVY] * s[BVY]);
      for (let i = 0; i < 4; i++) {
        if (i === th && s[THRT] > 0) continue;
        const q = Q[i], shot = th >= 0 && team(th) !== team(i) && s[CLEAN] && sp > 3.5, up = shot && s[P + i * PN + AR] > .35 ? 10 : 0; // a raised arm is a wall for somebody else's shot
        for (const [x, y, r] of [[q.gx, q.gy, (18 + up) * Z], [(q.gx + q.sx) / 2, (q.gy + q.sy) / 2, (8 + up) * Z], [q.tx, q.ty, 22 * Z]]) {
          const dx = s[BX] - x, dy = s[BY] - y, d = Math.sqrt(dx * dx + dy * dy) - r - br;
          if (d < 0 && (d < near || (d === near && (s[F] & 1)))) { near = d; who = i; slap = shot ? 1 : 0; }
        }
      }
      if (who >= 0) { if (slap) s[N_BLOCK]++; grab(s, who, s[C + ctl[who] * CN + cB]); } // a blocked shot is yours, and in the air you can throw it right back
      else for (let i = 0; i < 4; i++) { // off somebody's head
        const q = Q[i], dx = s[BX] - q.hx, dy = s[BY] - q.hy, d = Math.sqrt(dx * dx + dy * dy), m = 17 * Z * (c.hd || 1) + br; if (d >= m || d < .01 || (i === th && s[THRT] > 0)) continue;
        const nx = dx / d, ny = dy / d, v = (s[BVX] - s[P + i * PN + VX]) * nx + (s[BVY] - s[P + i * PN + VY]) * ny;
        s[BX] = q.hx + nx * m; s[BY] = q.hy + ny * m; if (v < 0) { s[BVX] -= 1.7 * v * nx; s[BVY] -= 1.7 * v * ny; s[CLEAN] = 0; s[P + i * PN + AV] -= nx * .012; if (v < -1.5) s[N_BNC]++; }
      }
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
const LATE = 60, VER = 14; // VER goes up whenever the rules of the game change: two people on different versions can't play each other
function clean(list, t0) { // list: [{f, d, t}] in the order they were sent
  const out = []; let last = -1, was = 0;
  for (const m of list) {
    const got = Math.floor((m.t - t0) * .06), f = Math.max(Math.floor(m.f) || 0, got - LATE, last + 1), d = m.d ? 1 : 0;
    if (d === was || f > got + 120) continue;
    out.push([f, d]); last = f; was = d;
  }
  return out;
}
root.SKY = { VER, TAP, tipTime, ballG, goTo, lean, reach, MAN, BOARD, SCENES, path, names, W, H, FLOOR, WIN, CARDS, SIZE, LATE, create, step, parts, card, rimY, rimSpan, ballR, team, sn, cs, Match, clean,
  BUMPS, boardX,
  K: { SH, LIVES, ROW, N_BUMP, F, PH, T, S0, S1, CARD, PLAY, LAST, WINNER, PTS, HOW, BX, BY, BVX, BVY, HOLD, HELD, THR, WIND, N_HOP, N_BNC, N_CATCH, N_THROW, N_RIM, N_STEAL, N_BLOCK, CARD2, CARD3, CARD4, SCENE, CLEAN, N_FAKE, FADE, DRB, C, CN, P, PN, X, Y, VX, VY, A, AR, D, G, AIR, SQ, TH, AV, FK, cB, cT } };
})(typeof window === "undefined" ? module.exports : window);
