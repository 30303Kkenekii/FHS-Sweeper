// Duel's game engine (used by duel.html). No drawing and no network in here.
// A match is a pure function of (seed, setup, button presses), so online play only sends presses and every screen works out the same game.
// That only holds while this file sticks to + - * / and Math.sqrt/floor/min/max/abs/imul: use sn() and cs(), never Math.sin or Math.random.
(function (root) {
"use strict";
const { floor, sqrt, min, max, abs, imul } = Math, TAU = 6.283185307179586;
const W = 256, H = 144, CAP = 18000, CAP4 = 28800; // the arena for two people, in pixels. CAP: after 5:00 (8:00 with more people) whoever is ahead wins, or the next hit does
function sn(x) { // sine from plain arithmetic
  x = x / TAU; x = (x - floor(x + .5)) * TAU; if (x > TAU / 4) x = TAU / 2 - x; else if (x < -TAU / 4) x = -TAU / 2 - x;
  const q = x * x; return x * (1 - q / 6 * (1 - q / 20 * (1 - q / 42 * (1 - q / 72))));
}
const cs = x => sn(x + TAU / 4);

// ===== the maps =====
// The whole width is floor, and nothing stands in anybody's way: you can walk in front of the rocks (rock) and only land on top of them.
// solid [x, y, w, h] the floor, rock [x, y, w] a block down to the floor, plat [x, y, w], move [x, y, w, dx, dy, frames a round, start 0..1, 1 = goes in a circle] (a plat that rides around its spot), bouncy [x, y, w], vent [x, w] (blows upward now and then),
// spawn [x, y] for up to four, ice, g gravity. A jump is about 38 high, the second one 28 more. New ones go at the end: rooms save the position in this list
const FLOOR = 124, GROUND = [[0, FLOOR, W, H - FLOOR]];
const MAPS = [
  { n: "Quarry", solid: GROUND, rock: [[206, 66, 50], [0, 96, 46], [170, 94, 52]], plat: [[64, 72, 50], [118, 46, 50], [18, 48, 42]], spawn: [[40, 124], [216, 124], [96, 124], [160, 124]] },
  { n: "Rooftops", solid: GROUND, rock: [[0, 92, 58], [186, 84, 70]], plat: [[74, 96, 42], [130, 64, 42], [44, 58, 42], [96, 34, 46]], spawn: [[40, 124], [216, 124], [96, 124], [160, 124]] },
  { n: "Galleon", solid: GROUND, rock: [[0, 94, 46], [212, 100, 44]], plat: [[86, 92, 84], [54, 62, 42], [160, 62, 46], [106, 36, 44]], spawn: [[40, 124], [216, 124], [96, 124], [160, 124]] },
  { n: "Clock tower", solid: GROUND, plat: [[0, 92, 38], [218, 92, 38], [106, 38, 44]], move: [[110, 94, 36, 46, 0, 420, 0], [52, 68, 34, 0, 20, 340, 0], [170, 68, 34, 0, 20, 340, .5]], spawn: [[40, 124], [216, 124], [96, 124], [160, 124]] },
  { n: "Glacier", ice: 1, solid: GROUND, rock: [[198, 70, 58], [0, 98, 50], [152, 96, 58]], plat: [[58, 74, 44], [110, 54, 42], [10, 48, 40], [160, 38, 42]], spawn: [[40, 124], [216, 124], [96, 124], [160, 124]] },
  { n: "Toadstools", solid: GROUND, bouncy: [[38, 106, 32], [186, 106, 32], [112, 96, 32]], plat: [[0, 74, 38], [218, 74, 38], [68, 62, 40], [148, 62, 40], [106, 32, 44]], spawn: [[20, 124], [236, 124], [92, 124], [164, 124]] },
  { n: "Foundry", solid: GROUND, rock: [[98, 102, 60]], plat: [[0, 92, 40], [216, 92, 40], [92, 72, 72], [36, 58, 38], [182, 58, 38], [108, 40, 40]], vent: [[58, 24], [174, 24]], spawn: [[32, 124], [224, 124], [92, 124], [164, 124]] },
  { n: "Moon", g: .6, solid: GROUND, rock: [[0, 102, 50], [206, 102, 50]], plat: [[66, 84, 40], [150, 84, 40], [14, 60, 36], [206, 60, 36], [106, 48, 44]], spawn: [[40, 124], [216, 124], [96, 124], [160, 124]] },
  { n: "Night train", solid: GROUND, rock: [[16, 106, 38], [202, 106, 38]], plat: [[56, 80, 42], [158, 80, 42], [108, 70, 40], [6, 54, 38], [212, 54, 38], [106, 38, 44]], spawn: [[40, 124], [216, 124], [96, 124], [160, 124]] },
  { n: "Shrine", solid: GROUND, rock: [[0, 98, 44], [212, 98, 44]], plat: [[56, 72, 44], [156, 72, 44], [102, 98, 52], [92, 44, 72]], spawn: [[40, 124], [216, 124], [96, 124], [160, 124]] },
  { n: "Sunken ship", g: .74, solid: GROUND, rock: [[192, 68, 64], [148, 96, 58]], plat: [[10, 96, 46], [78, 74, 46], [18, 50, 42], [134, 42, 44]], spawn: [[40, 124], [216, 124], [96, 124], [160, 124]] },
  { n: "Ferris wheel", solid: GROUND, plat: [[0, 90, 40], [216, 90, 40], [12, 58, 36], [208, 58, 36]], move: [0, .25, .5, .75].map(k => [111, 68, 34, 50, 32, 620, k, 1]), spawn: [[40, 124], [216, 124], [96, 124], [160, 124]] },
  { n: "Graveyard", solid: GROUND, rock: [[0, 100, 42], [176, 92, 62]], plat: [[58, 84, 44], [112, 62, 46], [20, 62, 38], [176, 58, 46], [68, 32, 42]], spawn: [[40, 124], [216, 124], [96, 124], [160, 124]] },
  { n: "Treehouse", solid: GROUND, rock: [[104, 96, 48]], plat: [[0, 92, 44], [212, 92, 44], [50, 66, 46], [160, 66, 46], [106, 40, 44]], spawn: [[40, 124], [216, 124], [96, 124], [160, 124]] },
  { n: "Hot springs", solid: GROUND, rock: [[0, 102, 36], [220, 102, 36]], plat: [[68, 86, 38], [150, 86, 38], [108, 58, 40], [22, 64, 36], [198, 64, 36]], vent: [[42, 22], [117, 22], [192, 22]], spawn: [[28, 124], [228, 124], [90, 124], [166, 124]] },
  { n: "Library", solid: GROUND, rock: [[212, 68, 44], [170, 96, 50], [0, 100, 40]], plat: [[54, 80, 46], [106, 52, 46], [8, 66, 36], [156, 36, 38]], spawn: [[40, 124], [216, 124], [96, 124], [160, 124]] },
  { n: "Arcade", solid: GROUND, plat: [[0, 90, 38], [218, 90, 38], [48, 64, 40], [168, 64, 40], [106, 66, 44]], move: [[110, 94, 36, 56, 0, 460, 0], [110, 36, 36, 52, 0, 400, .5]], spawn: [[40, 124], [216, 124], [96, 124], [160, 124]] },
];
// Three and four people get their own, bigger arenas: 384 x 216 for four, and the same one squeezed to 320 x 180 for three. Same order as MAPS, same rules, and spawn = where the round starts (as far apart as it gets).
const BIG = [
  { rock: [[318, 138, 66], [0, 136, 62], [272, 166, 60], [48, 166, 40]], plat: [[112, 146, 54], [214, 140, 50], [160, 112, 60], [92, 84, 50], [232, 84, 50], [20, 104, 44], [322, 106, 44]], spawn: [[30, 196], [354, 196], [139, 146], [239, 140]] },
  { rock: [[0, 160, 84], [286, 152, 98], [150, 168, 76]], plat: [[96, 134, 46], [232, 126, 44], [30, 126, 46], [166, 104, 48], [84, 78, 44], [250, 92, 46], [342, 118, 40]], spawn: [[30, 196], [354, 196], [119, 134], [254, 126]] },
  { rock: [[0, 164, 64], [318, 168, 66]], plat: [[90, 162, 76], [214, 162, 76], [56, 132, 48], [280, 134, 48], [152, 132, 80], [104, 102, 46], [236, 102, 46], [166, 72, 52]], spawn: [[30, 196], [354, 196], [128, 162], [252, 162]] },
  { plat: [[0, 162, 50], [334, 162, 50], [168, 104, 48], [64, 104, 42], [280, 104, 42], [170, 72, 44]], move: [[168, 162, 48, 60, 0, 520, 0], [112, 134, 38, 0, 22, 360, 0], [236, 134, 38, 0, 22, 360, .5]], spawn: [[140, 196], [244, 196], [85, 104], [301, 104]] },
  { rock: [[312, 138, 72], [0, 166, 66], [262, 166, 70]], plat: [[88, 140, 50], [168, 150, 52], [18, 132, 48], [216, 120, 48], [130, 106, 50], [276, 102, 46], [64, 78, 46], [196, 80, 48]], spawn: [[30, 196], [354, 196], [113, 140], [240, 120]] },
  { bouncy: [[54, 178, 36], [294, 178, 36], [174, 168, 36]], plat: [[0, 146, 48], [336, 146, 48], [112, 134, 46], [226, 134, 46], [168, 104, 48], [44, 104, 44], [296, 104, 44], [106, 74, 42], [236, 74, 42]], spawn: [[24, 196], [360, 196], [135, 134], [249, 134]] },
  { rock: [[152, 174, 80]], plat: [[0, 164, 52], [332, 164, 52], [144, 144, 96], [60, 130, 44], [280, 130, 44], [168, 112, 48], [8, 98, 44], [332, 98, 44], [108, 82, 42], [234, 82, 42]], vent: [[90, 28], [266, 28]], spawn: [[140, 196], [244, 196], [82, 130], [302, 130]] },
  { rock: [[0, 172, 70], [314, 172, 70]], plat: [[96, 152, 48], [240, 152, 48], [20, 128, 44], [320, 128, 44], [166, 114, 52], [80, 94, 44], [260, 94, 44]], spawn: [[30, 196], [354, 196], [120, 152], [264, 152]] },
  { rock: [[22, 178, 50], [312, 178, 50], [168, 176, 48]], plat: [[82, 152, 50], [252, 152, 50], [168, 142, 48], [10, 122, 46], [328, 122, 46], [112, 110, 44], [228, 110, 44], [170, 78, 44]], spawn: [[30, 196], [354, 196], [107, 152], [277, 152]] },
  { rock: [[0, 166, 62], [322, 166, 62]], plat: [[84, 140, 50], [250, 140, 50], [160, 166, 64], [156, 112, 72], [30, 114, 44], [310, 114, 44], [100, 84, 46], [238, 84, 46]], spawn: [[30, 196], [354, 196], [109, 140], [275, 140]] },
  { rock: [[312, 136, 72], [262, 166, 60], [0, 168, 58]], plat: [[86, 146, 50], [176, 140, 50], [28, 120, 46], [112, 110, 46], [214, 108, 50], [150, 80, 50], [290, 102, 44]], spawn: [[30, 196], [230, 196], [111, 146], [201, 140]] },
  { plat: [[0, 162, 50], [334, 162, 50], [38, 130, 44], [302, 130, 44], [0, 98, 44], [340, 98, 44]], move: [0, 1, 2, 3, 4, 5].map(k => [172, 120, 40, 68, 46, 840, k / 6, 1]), spawn: [[30, 196], [354, 196], [60, 130], [324, 130]] },
  { rock: [[0, 168, 64], [304, 162, 80], [150, 172, 60]], plat: [[84, 142, 50], [232, 134, 50], [20, 136, 46], [166, 110, 50], [100, 108, 44], [262, 102, 46], [326, 130, 44], [176, 78, 46]], spawn: [[30, 196], [354, 196], [109, 142], [257, 134]] },
  { rock: [[160, 166, 64]], plat: [[0, 162, 52], [332, 162, 52], [70, 136, 50], [264, 136, 50], [166, 134, 52], [14, 106, 46], [324, 106, 46], [112, 104, 46], [226, 104, 46], [168, 76, 48]], spawn: [[30, 196], [354, 196], [95, 136], [289, 136]] },
  { rock: [[0, 172, 54], [330, 172, 54]], plat: [[108, 158, 46], [230, 158, 46], [48, 140, 44], [292, 140, 44], [168, 128, 48], [104, 104, 44], [236, 104, 44], [10, 110, 42], [332, 110, 42]], vent: [[74, 26], [179, 26], [284, 26]], spawn: [[30, 196], [354, 196], [131, 158], [253, 158]] },
  { rock: [[320, 138, 64], [270, 168, 58], [0, 140, 44], [40, 168, 46]], plat: [[104, 144, 48], [190, 138, 50], [148, 110, 50], [56, 110, 46], [238, 106, 48], [96, 80, 44], [304, 106, 44], [196, 78, 46]], spawn: [[130, 196], [350, 138], [20, 140], [215, 138]] },
  { plat: [[0, 162, 48], [336, 162, 48], [70, 134, 46], [268, 134, 46], [168, 134, 48], [14, 104, 44], [326, 104, 44], [108, 74, 44], [232, 74, 44]], move: [[168, 164, 48, 84, 0, 560, 0], [168, 104, 48, 74, 0, 480, .5]], spawn: [[30, 196], [354, 196], [93, 134], [291, 134]] },
];
// the arena i for n people: { w, h, fl the height of the floor, solid, rock, plat, ..., drop: places to come back at }
const ROOM = {}; function arena(i, n) {
  const key = i * 8 + n; if (ROOM[key]) return ROOM[key]; const m = MAPS[i]; if (n < 3) return (ROOM[key] = { ...m, w: W, h: H, fl: FLOOR, drop: m.spawn });
  const w = n > 3 ? 384 : 320, h = n > 3 ? 216 : 180, fl = h - 20, b = BIG[i], at = (x, wide) => floor(x * (w - wide) / (384 - wide) + .5), box = l => l && l.map(r => [at(r[0], r[2]), r[1] - 196 + fl, r[2]]); // what stands at an edge stays at that edge
  const a = { n: m.n, g: m.g, ice: m.ice, w, h, fl, solid: [[0, fl, w, h - fl]], rock: box(b.rock), plat: box(b.plat), bouncy: box(b.bouncy), move: b.move && b.move.map(r => [at(r[0], r[2]), r[1] - 196 + fl, r[2], r[3] * w / 384, r[4], r[5], r[6], r[7]]), vent: b.vent && b.vent.map(v => [at(v[0], v[1]), v[1]]), spawn: b.spawn.map(q => [at(q[0], 0), q[1] - 196 + fl]) };
  a.drop = [[24, fl], [w * .3, fl], [w * .5, fl], [w * .7, fl], [w - 24, fl], ...a.plat.map(r => [r[0] + r[2] / 2, r[1]])]; return (ROOM[key] = a);
}
const VENT = { every: 230, on: 80 }, BOUNCE = 5;
const ventOn = (s, i) => (s[F] + i * 115) % VENT.every < VENT.on;
const moveAt = (m, f) => { const a = (f / m[5] + m[6]) * TAU; return [m[0] + m[3] * sn(a), m[1] + m[4] * (m[7] ? cs(a) : sn(a))]; };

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
  { n: "Fresh ice", d: "Good luck turning around.", k: "floor", ice: 1 },
  { n: "Lights out", d: "You only see what's close.", k: "dark", dark: 1 },
  { n: "Laser throw", d: "Swords fly in a straight line.", k: "path", sg: 0 },
  { n: "Sugar rush", d: "Everybody runs faster.", k: "legs", run: 1.55 },
  { n: "Spring boots", d: "Higher jumps, and one more of them.", k: "legs", hop: 1.2, dj: 2 },
  { n: "Crosswind", d: "Swords drift. Watch the arrows.", k: "air", wind: .05 },
  { n: "Bubble shield", d: "The first hit only pops your bubble.", k: "shield", sh: 1 },
  { n: "Homing blades", d: "Swords lean toward people.", k: "path", home: 1 },
  { n: "Finders keepers", d: "Grab every sword you touch, even with one in your hand.", k: "own", any: 1 },
  { n: "Trampoline", d: "The floor pushes back.", k: "floor", tr: 1 },
  { n: "Cannon arms", d: "Swords fly a lot faster.", k: "speed", sv: 1.55 },
  { n: "Slow blades", d: "You can see them coming.", k: "speed", sv: .62 },
  { n: "Hot handle", d: "Throw it within 2 seconds or it throws itself.", k: "aim", hot: 120 },
  { n: "Round trip", d: "Walk out on one side, come in on the other.", k: "edge", wrap: 1 },
  { n: "About turn", d: "Every press turns you around.", k: "turn", flip: 1 },
  { n: "Kickback", d: "Throwing launches you into the air.", k: "kick", kick: 1 },
  { n: "Blast blades", d: "Swords blow up where they land.", k: "hit", boom: 25 },
];

// ===== the state: one array of numbers, so saving and rewinding it is a plain copy =====
const F = 0, PH = 1, T = 2, RNG = 3, MAP = 4, SEEN = 5, M1 = 6, M2 = 7, M3 = 8, WIND = 9, LAST = 10, WINNER = 11, HX = 12, HY = 13, SC = 14, ROUND = 18, // PH: 0 get ready, 1 play, 2 point, 3 over. LAST: who hit last, VICT: whom, WON: who got the last point (-1 nobody)
  N_THROW = 19, N_JUMP = 20, N_HIT = 21, N_STICK = 22, N_PICK = 23, N_CLASH = 24, N_POP = 25, N_BNC = 26, VICT = 27, WON = 28, N_BOOM = 29, N_CATCH = 30, N_TRY = 31, P = 32, PN = 20, S = P + 4 * PN, SN = 14, SIZE = S + 8 * SN;
// per player: foot x y, speed, facing, on the ground (0 no, 1 yes, 2+i on mover i), jumps used in the air, the arrow's swing, alive (0 out), frames nothing can hit them, squash, bubble, side they started on, frames with a sword, frames without one, bot wait, bot mood, frames out, bounced off a toadstool since they last stood on the ground, catching (above COOL: hands up, below: caught nothing and can't do anything)
const X = 0, Y = 1, VX = 2, VY = 3, D = 4, G = 5, AJ = 6, AP = 7, AL = 8, INV = 9, SQ = 10, SH = 11, SD = 12, HT = 13, WL = 14, BW = 15, BM = 16, DT = 17, BO = 18, PA = 19;
// per sword (two each): state, owner, x y, speed (once it's stuck: the way it points), age, bounces left, mover it's stuck in + 1, offset on it, whose blade it looks like, spin, hits this throw
const ST = 0, OW = 1, SX = 2, SY = 3, SVX = 4, SVY = 5, AGE = 6, BL = 7, ON = 8, OX = 9, OY = 10, SKIN = 11, SP = 12, HITS = 13; // ST: -1 not in play, 0 held, 1 flying, 2 stuck, 3 knocked loose

const RUN = 1.2, JUMP = 4.1, JUMP2 = 3.5, GRAV = .22, THROW = 3.75, FALL = .098, HAND = 10, HOLD = 360, SAFE = 150, START = 80, LONG = 480; // START: with more than two people nobody can be hit in the first moment of a round. SAFE: how long nothing can hit you after you came back, or until you throw. HOLD: a sword that lay somewhere this long drops a level, so nobody ever gets stuck
const GRAB = 5, COOL = 42, TWIN = 8; // catching a sword out of the air: how many frames before it hits you the hands may go up, how long you stand there if nothing came, and how many frames the second thumb may come after the first
const AIM = .046, ARC = 1.95; // how fast the arrow swings, and how far to each side of straight up (radians): a bit below level

function rnd(s) { let a = (s[RNG] + 0x6D2B79F5) | 0; s[RNG] = a; let t = imul(a ^ (a >>> 15), 1 | a); t = (t + imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }
const MIX = {}, names = s => [s[M1], s[M2], s[M3]].filter(c => c > 0).map(c => CARDS[c]);
const card = s => { const k = (s[M1] * 64 + s[M2]) * 64 + s[M3]; return MIX[k] || (MIX[k] = Object.assign({}, CARDS[0], ...names(s))); };
// setup.mode, only for three or four people: 0 last one standing (no coming back, the point goes to whoever is left), 1 every hit is a point and you come back
const standing = q => q.n > 2 && !q.mode, goal = q => q.to || (q.n > 2 && q.mode ? 12 : 5), readyTime = s => { const n = names(s).length; return n ? 130 + n * 40 : 75; };
const aim = (s, i) => TAU / 4 + ARC * sn(s[P + i * PN + AP]) * -s[P + i * PN + SD]; // the angle of the arrow, 0 = right, counted upward
const size = s => card(s).sz || 1;
const held = (s, i) => { for (let j = 0; j < 8; j++) if (s[S + j * SN + ST] === 0 && s[S + j * SN + OW] === i) return j; return -1; };

// setup: { n players 2 to 4, mode, bots [0 a person, 1..4, 5 and up = REGULARS], out [frame a bot takes over], map -1 a new one every round or a number, mods 0 on, 1 off, 2 chaos, pool [cards] or nothing, fix [cards] always exactly these, to: points to win }
function create(seed, setup) {
  const s = new Float64Array(SIZE); s[RNG] = seed | 0; s[MAP] = -1; s[LAST] = -1; s[WINNER] = -1; s[VICT] = -1; s[WON] = -1; round(s, setup, true); return s;
}
function round(s, setup, first) {
  const n = setup.n, got = [], pool = setup.pool && setup.pool.length ? setup.pool : null, odds = setup.mods === 2 ? [1, 1, .5] : [.9, .3, 0];
  if (setup.mods !== 1 && (setup.mods === 2 || !first)) if (!setup.fix) for (const o of odds) { if (rnd(s) >= o) break; for (let t = 0; t < 12; t++) { const c = pool ? pool[floor(rnd(s) * pool.length)] : 1 + floor(rnd(s) * (CARDS.length - 1)); if (CARDS[c] && c > 0 && c !== s[M1] && !got.some(g => CARDS[g].k === CARDS[c].k)) { got.push(c); break; } } }
  if (setup.fix) got.push(...setup.fix); // the Gauntlet: always these
  s[M1] = got[0] || 0; s[M2] = got[1] || 0; s[M3] = got[2] || 0; const C = card(s);
  if (setup.map >= 0) s[MAP] = setup.map; else { if (s[SEEN] === (1 << MAPS.length) - 1) s[SEEN] = 1 << s[MAP]; let m = floor(rnd(s) * MAPS.length); while (s[SEEN] & (1 << m)) m = (m + 1) % MAPS.length; s[MAP] = m; s[SEEN] |= 1 << m; }
  s[WIND] = C.wind ? (rnd(s) < .5 ? -1 : 1) * C.wind : 0; s[PH] = 0; s[T] = readyTime(s); s[ROUND]++; const spot = [0, 1, 2, 3]; for (let i = (n > 2 ? 4 : 2) - 1; i > 0; i--) { const j = floor(rnd(s) * (i + 1)), a = spot[i]; spot[i] = spot[j]; spot[j] = a; } // who starts where
  for (let i = 0; i < 4; i++) { if (i < n) place(s, i, arena(s[MAP], n).spawn[spot[i]], n); for (let j = 0; j < 2; j++) { const q = S + (i * 2 + j) * SN; s.fill(0, q, q + SN); s[q + OW] = s[q + SKIN] = i; s[q + ST] = i < n && (!j || C.two) ? 0 : -1; } }
}
function place(s, i, [x, y], n) { // puts somebody somewhere, looking at the middle
  const p = P + i * PN, side = x < arena(s[MAP], n).w / 2 ? 1 : -1; s.fill(0, p, p + PN); s[p + X] = x; s[p + Y] = y; s[p + D] = s[p + SD] = side; s[p + G] = 1; s[p + AL] = 1; s[p + SH] = card(s).sh ? 1 : 0; s[p + BM] = rnd(s); if (n > 2) { s[p + INV] = START; s[p + BW] = floor(s[p + BM] * 130); } // bots don't all throw at the same moment
}

// ===== what's solid =====
function floorAt(s, m, x0, x1, y0, y1) { // the highest thing you'd land on going down from y0 to y1: [height, kind (1 floor, 2 + i mover, -1 bouncy)]
  let top = 1e9, kind = 0; const hit = (x, y, w, k, from) => { if (x1 > x && x0 < x + w && from <= y + .01 && y1 >= y && y < top) { top = y; kind = k; } };
  for (const r of m.solid) hit(r[0], r[1], r[2], 1, y0); if (m.rock) for (const r of m.rock) hit(r[0], r[1], r[2], 1, y0); for (const r of m.plat) hit(r[0], r[1], r[2], 1, y0); if (m.bouncy) for (const r of m.bouncy) hit(r[0], r[1], r[2], -1, y0);
  if (m.move) for (let i = 0; i < m.move.length; i++) { const a = moveAt(m.move[i], s[F]), b = moveAt(m.move[i], s[F] - 1); hit(a[0], a[1], m.move[i][2], 2 + i, y0 - max(0, b[1] - a[1]) - .5); }
  return [top, kind];
}

// ===== one person =====
function walk(s, setup, i, m, C, press) {
  const p = P + i * PN, z = C.sz || 1, hw = 5 * z, h = 16 * z, g = GRAV * (C.g || 1) * (m.g || 1), ice = C.ice || m.ice;
  if (s[p + INV] > 0) s[p + INV]--; s[p + SQ] *= .86;
  if (s[p + AL] <= 0) { // out: tumbles off, and with more than two people comes back
    s[p + VY] += GRAV; s[p + X] += s[p + VX]; s[p + Y] += s[p + VY]; s[p + DT]++; const f = floorAt(s, m, s[p + X] - 4, s[p + X] + 4, s[p + Y] - s[p + VY], s[p + Y]); if (s[p + VY] > 0 && f[1]) { s[p + Y] = f[0]; s[p + VY] *= -.35; s[p + VX] *= .6; if (abs(s[p + VY]) < .6) s[p + VY] = 0; } s[p + X] = max(6, min(m.w - 6, s[p + X]));
    if (setup.n > 2 && setup.mode && s[PH] === 1 && s[p + DT] > 85) { // comes back without a sword (it stays where it fell), as far from everybody and everything that flies as it gets
      let best = m.drop[0], bd = -1; for (const q of m.drop) { let d = 1e9; for (let o = 0; o < setup.n; o++) if (o !== i && s[P + o * PN + AL] > 0) d = min(d, (s[P + o * PN + X] - q[0]) ** 2 + (s[P + o * PN + Y] - q[1]) ** 2); for (let j = 0; j < 8; j++) if (s[S + j * SN + ST] === 1) d = min(d, (s[S + j * SN + SX] - q[0]) ** 2 + (s[S + j * SN + SY] - q[1]) ** 2); if (d > bd) { bd = d; best = q; } }
      const bm = s[p + BM]; place(s, i, best, setup.n); s[p + BM] = bm; s[p + INV] = SAFE; }
    return; }
  const sw = held(s, i), armed = sw >= 0; if (armed) { s[p + HT]++; s[p + AP] += AIM * (C.sw || 1); if (C.hot && s[p + HT] >= C.hot) press = 1; } else s[p + HT] = 0;
  // One way until the edge of the map, then the other way. With or without a sword, on the ground and in the air: the button is all you have
  const ground = s[p + G] > 0; if (s[p + PA] > 0) { s[p + PA]--; press = 0; } else if (press === 2) { s[p + PA] = COOL + GRAB; s[p + SQ] = .4; s[N_TRY]++; press = 0; }
  if (press) { if (C.flip) s[p + D] = -s[p + D]; if (armed) launch(s, i, sw, C); else if (ground || s[p + AJ] < (C.dj || 1)) { if (!ground) s[p + AJ]++; /* already going up faster than the second jump would (off a toadstool): it adds to that, it never slows you down */ { const v = -(ground ? JUMP : JUMP2) * (C.hop || 1); s[p + VY] = !ground && s[p + VY] < v + .8 ? s[p + VY] - .8 : v; } s[p + G] = 0; s[p + SQ] = -1; s[N_JUMP]++; } }
  s[p + VX] += (s[p + D] * RUN * (C.run || 1) * (ice ? 1.2 : 1) - s[p + VX]) * (ice ? .045 : .4);
  if (s[p + G] >= 2) { const mv = m.move[s[p + G] - 2]; s[p + X] += moveAt(mv, s[F])[0] - moveAt(mv, s[F] - 1)[0]; }
  s[p + X] += s[p + VX]; if (C.wrap) { if (s[p + X] < 0) s[p + X] += m.w; else if (s[p + X] > m.w) s[p + X] -= m.w; } else if (s[p + X] < hw + 2) { s[p + X] = hw + 2; s[p + D] = 1; if (s[p + VX] < 0) s[p + VX] = 0; } else if (s[p + X] > m.w - hw - 2) { s[p + X] = m.w - hw - 2; s[p + D] = -1; if (s[p + VX] > 0) s[p + VX] = 0; }
  // up and down
  if (m.vent) for (let j = 0; j < m.vent.length; j++) if (ventOn(s, j) && abs(s[p + X] - m.vent[j][0] - m.vent[j][1] / 2) < m.vent[j][1] / 2 + 2 && s[p + Y] > m.fl - 80) { s[p + VY] = max(-4, s[p + VY] - .5); s[p + G] = 0; }
  if (s[p + G] >= 2) s[p + Y] = moveAt(m.move[s[p + G] - 2], s[F])[1]; const was = s[p + Y]; s[p + VY] = min(6, s[p + VY] + g); s[p + Y] += s[p + VY];
  if (s[p + VY] < 0) s[p + G] = 0;
  else { const f = floorAt(s, m, s[p + X] - hw + 1, s[p + X] + hw - 1, was, s[p + Y] + (s[p + G] >= 2 ? 1.5 : 0));
    if (f[1]) { const hard = s[p + VY]; s[p + Y] = f[0]; s[p + AJ] = 0; /* a toadstool throws you up once. Until you were back on the ground the next one only gives way, and you walk off it: they used to pass you on to each other forever */ const up = f[1] < 0 && !s[p + BO]; if (f[1] < 0) s[p + BO] = 1; else if (f[0] >= m.fl) s[p + BO] = 0;
      if (up || (C.tr && !armed)) { s[p + VY] = -(up ? (armed ? 4.2 : BOUNCE) : 4.4); s[p + G] = 0; s[p + SQ] = 1; s[N_BNC]++; } else { if (!s[p + G]) s[p + SQ] = min(1, hard * .2); s[p + G] = max(1, f[1]); s[p + VY] = 0; } } else s[p + G] = 0; }
  // a sword that lies around belongs to whoever gets there first. With one in your hand you leave the others where they are
  s[p + WL] = held(s, i) >= 0 ? 0 : s[p + WL] + 1; const far = max(0, s[p + WL] - LONG) * .15; // after 8 seconds without one your reach grows, so nobody can bounce past every sword forever
  let full = held(s, i) >= 0 && !C.any;
  for (let j = 0; j < 8 && !full; j++) { const q = S + j * SN; if (s[q + ST] < 1 || (s[q + ST] === 1 && !(C.back && s[q + OW] === i && s[q + AGE] > 30)) || (s[q + OW] === i && s[q + ST] > 1 && s[q + AGE] < 8 && s[q + AGE] >= 0)) continue; const dx = s[q + SX] - s[p + X], dy = s[q + SY] - (s[p + Y] - h / 2); if (abs(dx) < 7 + hw + far && abs(dy) < 5 + h / 2 + far) { s[q + ST] = 0; s[q + OW] = i; if (s[p + HT] === 0) { s[p + AP] = 0; s[p + SD] = s[p + D]; } s[p + SQ] = .5; s[N_PICK]++; full = !C.any; } }
}
function launch(s, i, j, C) {
  const p = P + i * PN, q = S + j * SN, a = aim(s, i), v = THROW * (C.sv || 1), z = C.sz || 1; s[q + ST] = 1; s[q + SX] = s[p + X] + cs(a) * 7; s[q + SY] = s[p + Y] - HAND * z - sn(a) * 7; s[q + SVX] = cs(a) * v; s[q + SVY] = -sn(a) * v; s[q + AGE] = 0; s[q + BL] = C.bnc || 0; s[q + ON] = 0; s[q + HITS] = 0; s[q + SP] = 0;
  if (C.kick) { s[p + VY] = -JUMP * .95; s[p + G] = 0; s[p + AJ] = 0; }
  s[p + HT] = 0; s[p + SQ] = -.6; s[N_THROW]++; if (s[p + INV] > 40) s[p + INV] = 0; // whoever throws can be hit again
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
    if (C.back && s[q + AGE] > 34) { const p = P + s[q + OW] * PN, dx = s[p + X] - s[q + SX], dy = s[p + Y] - 9 - s[q + SY], l = sqrt(dx * dx + dy * dy) || 1; s[q + SVX] = s[q + SVX] * .94 + dx / l * .32; s[q + SVY] = s[q + SVY] * .94 + dy / l * .32; }
    if (C.home) { let b = 1e9, bx = 0, by = 0; for (let o = 0; o < setup.n; o++) { const p = P + o * PN; if (o === s[q + OW] || s[p + AL] <= 0) continue; const dx = s[p + X] - s[q + SX], dy = s[p + Y] - 9 - s[q + SY], d = dx * dx + dy * dy; if (d < b) { b = d; bx = dx; by = dy; } } if (b < 80 * 80) { const l = sqrt(b) || 1; s[q + SVX] += bx / l * .13; s[q + SVY] += by / l * .13; } }
    if (m.vent) for (let k = 0; k < m.vent.length; k++) if (ventOn(s, k) && abs(s[q + SX] - m.vent[k][0] - m.vent[k][1] / 2) < m.vent[k][1] / 2 && s[q + SY] > m.fl - 74) s[q + SVY] -= .26;
  }
  const v = sqrt(s[q + SVX] * s[q + SVX] + s[q + SVY] * s[q + SVY]), n = max(1, floor(v / 2) + 1), big = C.big || 1, z = C.sz || 1;
  for (let k = 0; k < n; k++) {
    const x0 = s[q + SX], y0 = s[q + SY], dx = s[q + SVX] / n, dy = s[q + SVY] / n, x = x0 + dx, y = y0 + dy; s[q + SX] = x; s[q + SY] = y;
    if (s[q + ST] === 1) for (let o = 0; o < setup.n; o++) { // did it hit somebody?
      const p = P + o * PN; if (o === s[q + OW] || s[p + AL] <= 0 || s[p + INV] > 0 || s[PH] !== 1) continue; const hx = 5 * z + 3 * big, top = s[p + Y] - 17 * z - 2 * big;
      if (x > s[p + X] - hx && x < s[p + X] + hx && y > top && y < s[p + Y] + big) {
        if (s[p + PA] > COOL) { if (held(s, o) < 0) { s[p + AP] = 0; s[p + SD] = s[p + D]; } s[q + ST] = 0; s[q + OW] = o; s[p + PA] = 0; s[p + INV] = 14; s[p + SQ] = .5; s[HX] = x; s[HY] = y; s[N_CATCH]++; return; } // caught: it's theirs now, next to one they may already hold
        if (s[p + SH]) { s[p + SH] = 0; s[p + INV] = 40; s[N_POP]++; knock(s, q); return; } hit(s, setup, s[q + OW], o, q); return; } }
    if (C.wrap && (x < 0 || x > m.w)) { s[q + SX] = x < 0 ? x + m.w : x - m.w; if (s[q + AGE] > 200 && s[q + ST] === 1) { s[q + ST] = 3; s[q + AGE] = 0; } continue; } // after a few laps it drops
    if (!C.wrap && (x < 3 || x > m.w - 3)) { s[q + SX] = x < 3 ? 3 : m.w - 3; s[q + SY] = y0; if (s[q + ST] === 1 && s[q + BL] > 0) { s[q + BL]--; s[N_BNC]++; s[q + SVX] *= -.94; return; } if (s[q + ST] === 1) { s[q + ST] = 3; s[q + AGE] = 0; s[N_STICK]++; } s[q + SVX] *= -.3; return; } // the edge of the map: it bounces off and drops
    const f = dy > 0 ? floorAt(s, m, x - .5, x + .5, y0, y) : [0, 0]; if (!f[1] || (s[q + AGE] < 0 && f[0] < m.fl)) continue;
    if (s[q + ST] === 1 && s[q + BL] > 0) { s[q + BL]--; s[N_BNC]++; s[q + SX] = x0; s[q + SY] = y0; s[q + SVY] *= -.94; return; }
    s[q + SY] = f[0]; if (s[q + ST] === 3) { s[q + SVX] *= .2; s[q + SVY] = 2; } const live = s[q + ST] === 1; stick(s, q, f[1] >= 2 ? f[1] - 1 : 0, m); if (C.boom && live) blast(s, setup, q, C.boom); return;
  }
}
// The way the sword goes if this player throws it right now: x, y for every frame until it lands. It runs walk() and fly() themselves on a copy, so the dots on the screen are right about wind, vents, bouncy blades and every other rule.
// It doesn't know about people: nobody is in its way and nothing pulls it toward them. A boomerang ends where it turns around
const ghost = new Float64Array(SIZE);
function path(s, setup, i, far = 160) {
  const out = [], j = held(s, i), q = S + j * SN; if (j < 0) return out; const m = arena(s[MAP], setup.n), C = card(s); ghost.set(s); for (let o = 0; o < 4; o++) if (o !== i) ghost[P + o * PN + AL] = 0; ghost[P + i * PN + PA] = 0;
  for (let t = 0; t < far; t++) { ghost[F]++; if (!t) walk(ghost, setup, i, m, C, 1); fly(ghost, setup, j, m, C); out.push(ghost[q + SX], ghost[q + SY]); if (ghost[q + ST] !== 1 || (C.back && ghost[q + AGE] > 33)) break; }
  return out;
}
function blast(s, setup, q, far) { // Blast blades: everybody near the spot is hit, except whoever threw it
  s[N_BOOM]++; s[HX] = s[q + SX]; s[HY] = s[q + SY]; const x = s[q + SX], y = s[q + SY], by = s[q + OW]; if (s[PH] !== 1) return;
  for (let o = 0; o < setup.n; o++) { const p = P + o * PN; if (o === by || s[p + AL] <= 0 || s[p + INV] > 0) continue; const dx = s[p + X] - x, dy = s[p + Y] - 8 - y; if (dx * dx + dy * dy > far * far) continue; if (s[p + SH]) { s[p + SH] = 0; s[p + INV] = 40; s[N_POP]++; } else hit(s, setup, by, o, q); }
}
function knock(s, q) { s[q + ST] = 3; s[q + SVX] *= -.3; s[q + SVY] = -2.6; s[q + AGE] = 0; }
function hit(s, setup, by, who, q) {
  const p = P + who * PN; if (!standing(setup)) { s[SC + by]++; s[WON] = by; } s[LAST] = by; s[VICT] = who; s[HX] = s[p + X]; s[HY] = s[p + Y] - 9; s[N_HIT]++; s[p + AL] = 0; s[p + DT] = 0; s[p + VX] = s[q + SVX] * .45; s[p + VY] = -3.2; s[p + G] = 0; s[q + HITS]++;
  for (let j = 0; j < 8; j++) { const o = S + j * SN; if (s[o + ST] === 0 && s[o + OW] === who) { s[o + ST] = 3; s[o + SX] = s[p + X]; s[o + SY] = s[p + Y] - 12; s[o + SVX] = -s[q + SVX] * .2; s[o + SVY] = -3; s[o + AGE] = 0; } }
  knock(s, q);
}

// ===== computer players. They read the state and press the button, like everybody else =====
const dream = new Float64Array(SIZE), ALONE = { n: 2, bots: [0, 0, 0, 0], out: [1e9, 1e9, 1e9, 1e9], map: 0, mods: 1, mode: 1 }, IDLE = [0, 0, 0, 0];
function sure(s, n, i) { // plays the next moment ahead in its head: would this throw hit if nobody else pressed anything?
  dream.set(s); ALONE.n = n; const go = [0, 0, 0, 0]; go[i] = 1; const was = s[SC + i]; for (let t = 0; t < 62; t++) { step(dream, ALONE, t ? IDLE : go); if (dream[SC + i] > was) return true; if (dream[PH] !== 1) return false; } return false;
}
function fetch(s, n, i, first, twice) { // plays the next moment ahead: 2 = this brings a sword into the hand, 1 = it ends on something higher
  dream.set(s); ALONE.n = n; const go = [0, 0, 0, 0], p = P + i * PN, y = s[p + Y]; for (let t = 0; t < 64; t++) { go[i] = (t === 0 && first) || (twice && t === twice) ? 1 : 0; step(dream, ALONE, go); if (dream[PH] !== 1 || dream[p + AL] <= 0) return 0; if (held(dream, i) >= 0) return 2; if (t > 18 && dream[p + G] > 0) return dream[p + Y] < y - 14 ? 1 : 0; } return 0;
}
function fate(s, n, i, act, when) { // plays the next moment ahead: after how many frames is this player hit if they do act (0 nothing, 1 press, 2 both thumbs) at frame when? 99 = not at all
  dream.set(s); ALONE.n = n; const go = [0, 0, 0, 0], p = P + i * PN; for (let t = 0; t < 46; t++) { go[i] = t === when ? act : 0; step(dream, ALONE, go); if (dream[p + AL] <= 0) return t; if (dream[PH] !== 1) return 99; } return 99;
}
function lands(s, n, i, hop) { // a throw right now, while everybody else jumps at frame hop (-1: nobody does): after how many frames does it hit? 99 = it misses
  dream.set(s); ALONE.n = n; const go = [0, 0, 0, 0], was = s[SC + i]; for (let t = 0; t < 62; t++) { for (let k = 0; k < n; k++) go[k] = k === i ? (t ? 0 : 1) : t === hop && held(dream, k) < 0 ? 1 : 0; step(dream, ALONE, go); if (dream[SC + i] > was) return t; if (dream[PH] !== 1) return 99; } return 99;
}
// by level: 1 Easy, 2 Normal, 3 Hard, 4 Impossible (ace() below), from 5 on the REGULARS. wait: frames with a sword before the first throw, go: chance per frame to take a chance it sees, lead: how well it sees where you'll be, off: how sloppy it aims, duck: jumps over a sword that's coming, get: looks for the way to a sword, grab: catches one that's about to hit (chance per frame, for about 6 frames), think: checks a throw in its head first
// only the regulars: hop: jumps around for no reason, rash: throws without a good chance. They also play every round a bit differently, now patient, now in a hurry
const BOT = [null,
  { wait: 90, go: .03, lead: .35, off: 17, duck: .015, get: .27, grab: 0 }, { wait: 60, go: .05, lead: .68, off: 12.5, duck: .042, get: .5, grab: .008 }, { wait: 49, go: .068, lead: .9, off: 11.5, duck: .085, get: .72, grab: .024, think: 1 }, { ace: 1 } ];
// 24 regulars with their own way of playing (only add at the end, and measure r against the others). n name, r rating, k look (blade * 100 + fighter), i Nova icon
const REGULARS = [
  { n: "mossy", r: 870, k: 704, i: 0, wait: 80, go: .04, lead: .45, off: 15.5, duck: .02, get: .4, grab: 0, hop: .006, rash: .004 },
  { n: "Kiwi42", r: 960, k: 509, i: 1, wait: 45, go: .06, lead: .35, off: 18, duck: .03, get: .35, grab: .004, hop: .03, rash: .012 },
  { n: "wafflez", r: 985, k: 405, i: -1, wait: 68, go: .046, lead: .6, off: 14, duck: .03, get: .48, grab: .004, hop: .004, rash: .002 },
  { n: "Bramble", r: 1015, k: 2, i: 2, wait: 84, go: .07, lead: .82, off: 11.5, duck: .04, get: .55, grab: .01, hop: .002, rash: 0 },
  { n: "zippo", r: 1195, k: 812, i: 3, wait: 26, go: .09, lead: .55, off: 15, duck: .04, get: .62, grab: .006, hop: .022, rash: .006 },
  { n: "nightowl", r: 1085, k: 103, i: -1, wait: 62, go: .058, lead: .76, off: 12.5, duck: .1, get: .5, grab: .016, hop: .003, rash: 0 },
  { n: "tofu", r: 1185, k: 610, i: 4, wait: 52, go: .06, lead: .78, off: 12, duck: .05, get: .6, grab: .05, hop: .01, rash: .001 },
  { n: "Orbit", r: 1215, k: 307, i: 1, wait: 60, go: .062, lead: .85, off: 11.5, duck: .07, get: .7, grab: .02, hop: .006, rash: 0, think: 1 },
  { n: "pepperjack", r: 1400, k: 906, i: 5, wait: 34, go: .1, lead: .9, off: 11.5, duck: .06, get: .75, grab: .03, hop: .012, rash: 0, think: 1 },
  { n: "Vanta", r: 1425, k: 1000, i: 6, wait: 42, go: .085, lead: .95, off: 11, duck: .13, get: .85, grab: .07, hop: .003, rash: 0, think: 1 },
  { n: "dustbunny", r: 840, k: 4, i: -1, wait: 86, go: .035, lead: .5, off: 16, duck: .018, get: .36, grab: 0, hop: .012, rash: .003 },
  { n: "Gravel", r: 895, k: 109, i: 0, wait: 72, go: .045, lead: .4, off: 16.5, duck: .03, get: .38, grab: .002, hop: .002, rash: .006 },
  { n: "toastghost", r: 1005, k: 407, i: 1, wait: 60, go: .05, lead: .5, off: 15.5, duck: .02, get: .44, grab: .003, hop: .02, rash: .005 },
  { n: "Mango7", r: 1045, k: 205, i: -1, wait: 40, go: .07, lead: .42, off: 17, duck: .035, get: .42, grab: .004, hop: .026, rash: .01 },
  { n: "slowpoke", r: 945, k: 510, i: 2, wait: 105, go: .06, lead: .78, off: 12.5, duck: .05, get: .46, grab: .008, hop: .001, rash: 0 },
  { n: "Fern", r: 1020, k: 11, i: -1, wait: 66, go: .05, lead: .62, off: 14, duck: .055, get: .45, grab: .006, hop: .005, rash: .001 },
  { n: "noodlearm", r: 1085, k: 306, i: 3, wait: 50, go: .058, lead: .6, off: 14, duck: .04, get: .55, grab: .01, hop: .014, rash: .003 },
  { n: "Pixel9", r: 1105, k: 812, i: 1, wait: 56, go: .055, lead: .7, off: 13, duck: .045, get: .5, grab: .02, hop: .008, rash: 0 },
  { n: "bootleg", r: 1190, k: 701, i: 0, wait: 30, go: .08, lead: .62, off: 14, duck: .045, get: .58, grab: .008, hop: .018, rash: .004 },
  { n: "Juniper", r: 1100, k: 202, i: 4, wait: 64, go: .06, lead: .8, off: 12, duck: .08, get: .54, grab: .014, hop: .004, rash: 0 },
  { n: "crumbs", r: 1170, k: 608, i: -1, wait: 48, go: .066, lead: .8, off: 12, duck: .06, get: .62, grab: .018, hop: .01, rash: .001 },
  { n: "Havoc", r: 1260, k: 903, i: 5, wait: 22, go: .1, lead: .7, off: 13, duck: .05, get: .68, grab: .01, hop: .02, rash: .004 },
  { n: "lowtide", r: 1270, k: 313, i: 2, wait: 46, go: .07, lead: .88, off: 11.5, duck: .09, get: .7, grab: .03, hop: .004, rash: 0, think: 1 },
  { n: "Marrow", r: 1370, k: 1007, i: 6, wait: 38, go: .09, lead: .9, off: 11.5, duck: .09, get: .78, grab: .04, hop: .006, rash: 0, think: 1 } ];
BOT.push(...REGULARS);
const BLIND = 8; // of ten
function ace(s, setup, n, i, m, C) { // Impossible: sees every sword coming and throws only what's hard to get away from
  const p = P + i * PN, sw = held(s, i), mood = s[p + BM]; let fly = false, kin = true; for (let k = 0; k < 8; k++) if (s[S + k * SN + ST] === 1 && s[S + k * SN + OW] !== i) fly = true;
  for (let k = 0; k < n; k++) if (k !== i && s[P + k * PN + AL] > 0 && !setup.bots[k]) kin = false; // only bots left: two of these think the same and the arenas are symmetric, so they'd be mirror images of each other and nobody would ever win. A little hesitation breaks the mirror
  if (kin && (s[N_THROW] * 7 + i * 3) % 10 < BLIND) fly = false; // and they don't see half of the swords coming: somebody who's out is waiting for the end of the round
  if (fly && s[p + INV] < 40) { const t = fate(s, n, i, 0, 99); if (t < 99) { // this one would hit
    if (t < GRAB && rnd(s) < (mood < .8 ? .55 : .3) && fate(s, n, i, 2, 0) === 99) return 2; // right before it does: caught
    if ((sw < 0 || t < 3) && (mood >= .55 || t < 3) && fate(s, n, i, 1, 0) === 99 && (t < 8 || fate(s, n, i, 1, 5) < 99)) return 1; // or jumped over, at the last moment that still works
    return 0; } }
  if (sw >= 0) { if (s[p + HT] < 24) return 0; if (kin) { if (s[p + HT] > 200 && rnd(s) < .03) return 1; if (rnd(s) < .85) return 0; } const t = lands(s, n, i, -1); if (t === 99) return 0; if (t < 15) return 1; let ok = 0; for (const h of [5, 12, 20]) if (lands(s, n, i, h) < 99) ok++; return ok >= (s[p + HT] < 170 ? 3 : s[p + HT] < 330 ? 2 : 0) ? 1 : 0; }
  if (!s[p + G] && s[p + AJ] >= (C.dj || 1)) return 0; if (kin && rnd(s) < .7) return 0; if (fetch(s, n, i, 0, 0) === 2) return 0; if (fetch(s, n, i, 1, 0) === 2 || (s[p + G] > 0 && (fetch(s, n, i, 1, 10) === 2 || fetch(s, n, i, 1, 17) === 2 || fetch(s, n, i, 1, 25) === 2))) return 1;
  return s[p + G] > 0 && s[F] % 6 === 0 && s[p + WL] > 90 && fetch(s, n, i, 1, 17) === 1 ? 1 : 0; // nothing in reach: up somewhere
}
function bot(s, setup, i, lv, m, C) {
  const p = P + i * PN; if (s[p + AL] <= 0 || s[PH] !== 1 || s[p + PA] > 0) return 0; const B = BOT[lv]; if (B.ace) return ace(s, setup, setup.n, i, m, C);
  if (B.grab && s[p + INV] <= 0) for (let k = 0; k < 8; k++) { const q = S + k * SN; if (s[q + ST] !== 1 || s[q + OW] === i) continue; const dx = s[p + X] + s[p + VX] * 3 - s[q + SX], dy = s[p + Y] - 8 - s[q + SY] - s[q + SVY] * 3; if (abs(dx) < 10 + abs(s[q + SVX]) * 5 && dx * s[q + SVX] >= 0 && abs(dy) < 11 && rnd(s) < B.grab) return 2; }
  if (s[p + BW] > 0) { s[p + BW]--; return 0; } const z = C.sz || 1, n = setup.n, mood = lv > 4 ? s[p + BM] : 0;
  if (held(s, i) >= 0) { // would a throw right now hit somebody?
    if (s[p + HT] < (lv > 4 ? B.wait * (.5 + mood) : B.wait)) return 0; const a = aim(s, i), v = THROW * (C.sv || 1), lead = B.lead, tired = max(0, s[p + HT] - 220) * .16, tol = B.off + tired; let x = s[p + X] + cs(a) * 7, y = s[p + Y] - HAND * z - sn(a) * 7, vx = cs(a) * v, vy = -sn(a) * v; const fall = FALL * (C.sg === undefined ? 1 : C.sg) * (m.g || 1) * (C.g || 1) * (C.sv ? C.sv * C.sv : 1);
    for (let t = 1; t < 90; t++) { const y0 = y; vy += fall; vx += s[WIND]; x += vx; y += vy; if (x < 3 || x > m.w - 3 || (vy > 0 && floorAt(s, m, x - .5, x + .5, y0, y)[1])) break;
      for (let k = 1; k < n; k++) { const e = P + (i + k) % n * PN; if (s[e + AL] <= 0 || s[e + INV] > t) continue; let ex = s[e + X] + s[e + VX] * t * lead; if (ex < 7) ex = 14 - ex; else if (ex > m.w - 7) ex = 2 * m.w - 14 - ex; const ey = s[e + Y] - 8 * z + (s[e + G] > 0 ? 0 : min(20, (s[e + VY] * t + GRAV * t * t / 2) * lead)); if (abs(x - ex) < tol + 2 && abs(y - ey) < tol + 3) { if (rnd(s) >= (lv > 4 ? B.go * (1.4 - mood * .8) : B.go)) return 0; return !B.think || tired > 25 || sure(s, n, i) ? 1 : 0; } } }
    return (lv === 1 && s[p + HT] > 80 && rnd(s) < .006) || (B.rash && rnd(s) < B.rash) ? 1 : 0; }
  for (let k = 0; k < 8; k++) { const q = S + k * SN; if (s[q + ST] !== 1 || s[q + OW] === i) continue; const dx = s[p + X] - s[q + SX], dy = s[p + Y] - 8 - s[q + SY]; if (abs(dx) < 50 && dx * s[q + SVX] > 0 && abs(dy + (abs(dx) / (abs(s[q + SVX]) + .5)) * -s[q + SVY]) < 18 && s[p + G] > 0 && rnd(s) < B.duck) return 1; } // jump over the one that's coming
  if (B.hop && s[p + G] > 0 && rnd(s) < B.hop) return 1;
  if ((s[F] + i) % 4 || (!s[p + G] && s[p + AJ] >= (C.dj || 1))) return 0; if (rnd(s) >= B.get) return 0; let up = 0, any = 0; for (let k = 0; k < 8; k++) { const o = S + k * SN; if (s[o + ST] > 1) { any = 1; if (s[o + SY] < s[p + Y] - 20) up = 1; } } if (!any || fetch(s, n, i, 0, 0) === 2) return 0; // walking gets there by itself
  let k = fetch(s, n, i, 1, 0); if (k < 2 && s[p + G] > 0) k = max(k, fetch(s, n, i, 1, 17)); return k === 2 || (k === 1 && up && rnd(s) < .7) ? 1 : 0;
}

// ===== one frame =====
function step(s, setup, press) {
  const n = setup.n; if (s[PH] === 3) { s[F]++; return s; } s[F]++; const m = arena(s[MAP], n), C = card(s);
  if (s[PH] === 0) { if (--s[T] <= 0) s[PH] = 1; else return s; } // everybody holds still until it starts
  if (s[PH] === 2) { s[T]--; if (s[T] > 88) return s; if (s[T] <= 0) { round(s, setup, false); return s; } } // the hit freezes the picture for a moment
  const go = [0, 0, 0, 0]; for (let i = 0; i < n; i++) { const lv = setup.bots[i] || (s[F] >= setup.out[i] ? 2 : 0); go[i] = s[PH] !== 1 ? 0 : lv ? bot(s, setup, i, lv, m, C) : press[i]; }
  for (let i = 0; i < n; i++) if (s[PH] === 1 || s[P + i * PN + AL] <= 0 || held(s, i) < 0) walk(s, setup, i, m, C, go[i]);
  const was = s[N_HIT]; for (let j = 0; j < 8; j++) fly(s, setup, j, m, C);
  for (let a = 0; a < 8; a++) for (let b = a + 1; b < 8; b++) { const p = S + a * SN, q = S + b * SN; if (s[p + ST] !== 1 || s[q + ST] !== 1 || s[p + OW] === s[q + OW]) continue; const r = 9 * (C.big || 1), dx = s[p + SX] - s[q + SX], dy = s[p + SY] - s[q + SY]; if (dx * dx + dy * dy < r * r) { s[HX] = (s[p + SX] + s[q + SX]) / 2; s[HY] = (s[p + SY] + s[q + SY]) / 2; knock(s, p); knock(s, q); s[N_CLASH]++; } }
  const died = s[N_HIT] !== was && s[PH] === 1; let end = died && n === 2; if (died && standing(setup)) { let left = 0, who = -1; for (let i = 0; i < n; i++) if (s[P + i * PN + AL] > 0) { left++; who = i; } if (left < 2) { end = true; s[WON] = who; if (who >= 0) s[SC + who]++; } } // two swords at once can leave nobody: then nobody gets it
  let best = -1, top = -1, tie = false, all = 0; for (let i = 0; i < n; i++) { const v = s[SC + i]; all += v; if (v > top) { top = v; best = i; tie = false; } else if (v === top) tie = true; }
  if (s[PH] === 1 && ((died && top >= goal(setup)) || s[F] > (n > 2 ? CAP4 : CAP)) && !tie) { s[PH] = 3; s[WINNER] = best; s[T] = 0; }
  else if (end || (died && n > 2 && setup.mode && all % 5 === 0)) { s[PH] = 2; s[T] = 96; }
  return s;
}

// ===== a match: goes to a frame, and rewinds when a press arrives late =====
class Match {
  constructor(seed, setup) { this.setup = { map: -1, mods: 1, mode: 0, out: [1e9, 1e9, 1e9, 1e9], ...setup }; this.s = create(seed, this.setup); this.ev = [[], [], [], []]; this.saves = [Float64Array.from(this.s)]; this.rewinds = 0; } // ev[player] = the frames they pressed on, in order. Half a frame more (12.5) = both thumbs at once, hands up to catch
  get frame() { return this.s[F]; }
  to(f) { const on = [0, 0, 0, 0], at = this.ev.map(e => { let i = e.length; while (i > 0 && e[i - 1] >= this.s[F]) i--; return i; }); while (this.s[F] < f) { for (let k = 0; k < 4; k++) { const e = this.ev[k][at[k]]; on[k] = e === this.s[F] ? 1 : e === this.s[F] + .5 ? 2 : 0; if (on[k]) at[k]++; } step(this.s, this.setup, on); if (this.s[F] % 20 === 0) this.saves[this.s[F] / 20] = Float64Array.from(this.s); } }
  back(f) { if (f >= this.s[F]) return; const i = max(0, floor(f / 20)); this.s = Float64Array.from(this.saves[i]); this.saves.length = i + 1; this.rewinds++; }
  press(k, f, both) { this.replace(k, add(this.ev[k].slice(), f, both)); }
  replace(k, list) { const old = this.ev[k]; let i = 0; while (i < old.length && i < list.length && old[i] === list[i]) i++; if (i === old.length && i === list.length) return; this.back(min(i < old.length ? old[i] : 1e9, i < list.length ? list[i] : 1e9)); this.ev[k] = list; } // the full, corrected list for one player: rewinds only if the past changed
}
// Puts one more press at the end of a list. The two thumbs never land on the same frame: the first one already threw or jumped, so the second one takes that back and turns it into a catch
function add(list, f, both) { const e = list.length ? list[list.length - 1] : -1, last = floor(e); if (both && list.length && e === last && f - last <= TWIN) list[list.length - 1] = last + .5; else list.push(max(f, last + 1) + (both ? .5 : 0)); return list; }
// Online: turns raw presses into the same list on every screen. A press counts at the frame it was made, but never more than LATE frames before the server got it.
const LATE = 60, VER = 9; // VER goes up whenever the rules of the game change (a new map or modifier too): people on different versions can't play each other
function clean(list, t0) { const out = []; for (const m of list) { const got = floor((m.t - t0) * .06), f = max(floor(m.f) || 0, got - LATE); if (f > got + 120) continue; add(out, f, m.f % 1 > 0); } return out; }
// ===== the Gauntlet: one opponent after the other. f, b = look (positions in NOVA_SHARE.DUELISTS and BLADES), lv = bot, map, fix = modifiers, to = points to win =====
const LADDER = [
  { n: "Benny", f: 4, b: 7, lv: 1, map: 5, to: 3 }, { n: "Old Salt", f: 1, b: 6, lv: 1, map: 2, to: 3 }, { n: "Chef Remy", f: 5, b: 4, lv: 2, map: 6, fix: [3], to: 3 },
  { n: "Boing", f: 9, b: 8, lv: 1, map: 5, fix: [18], to: 3 }, { n: "Sir Clank", f: 3, b: 0, lv: 2, map: 3, fix: [8, 6], to: 3 }, { n: "The Diver", f: 7, b: 3, lv: 2, map: 10, fix: [22], to: 3 },
  { n: "Petal", f: 2, b: 2, lv: 2, map: 9, fix: [12], to: 4 }, { n: "Fuse", f: 12, b: 9, lv: 3, map: 0, fix: [25], to: 4 }, { n: "Goose", f: 10, b: 10, lv: 3, map: 8, fix: [16], to: 4 }, { n: "Nova", f: 14, b: 10, lv: 3, map: 7, to: 5 } ];
// after the last one it goes on with strangers and two or three modifiers, for as long as you last
function rung(i, seed) {
  if (i < LADDER.length) return LADDER[i]; const s = new Float64Array(RNG + 1); s[RNG] = imul(seed + i * 7919, 2654435761) | 0; for (let k = 0; k < 3; k++) rnd(s); const pick = n => floor(rnd(s) * n), fix = []; for (let t = 0; t < 40 && fix.length < (i < 12 ? 1 : i < 16 ? 2 : 3); t++) { const c = 1 + pick(CARDS.length - 1); if (c !== 10 && !fix.some(k => CARDS[k].k === CARDS[c].k)) fix.push(c); }
  return { n: ["Rook", "Vex", "Mallow", "Dart", "Ember", "Quill", "Bishop", "Tumble"][pick(8)], f: pick(15), b: pick(11), lv: 3, map: pick(MAPS.length), fix, to: 4 };
}
// where the rating of regular i stands at this moment: r, going up and down over hours and days and by a few points every couple of minutes, the same on every screen
const dice = (a, b, c) => { let h = imul(a + 1, 374761393) ^ imul(b + 7, 668265263) ^ imul(c + 3, 2147483587 | 0); h = imul(h ^ (h >>> 15), 2246822519); h = imul(h ^ (h >>> 13), 3266489917); return ((h ^ (h >>> 16)) >>> 0) / 4294967296 * 2 - 1; };
function form(i, ms) { const step = 420000 + i * 11000, k = floor(ms / step), t = k * step; let v = dice(i, k, 0) * 9; for (const [j, span, size] of [[1, 5400000, 14], [2, 32400000, 20], [3, 259200000, 26]]) { const q = floor(t / span), f = t / span - q; v += size * (dice(i, q, j) * (1 - f) + dice(i, q + 1, j) * f); } return floor(REGULARS[i].r + v + .5); }
// ===== the regulars among themselves. Worked out from the clock, so every screen has the same matches going on without a word to the server. Block k = BLOCK ms of time; gives { id, a, b (levels), seed, t0, end (frames) } one after the other, and null whenever the page may take a breath =====
const BLOCK = 300000;
function* tables(k) {
  const s = new Float64Array(RNG + 1); s[RNG] = imul(k + VER * 7919, 2654435761) | 0; for (let i = 0; i < 3; i++) rnd(s); const n = REGULARS.length, free = REGULARS.map(() => rnd(s) * 30), luck = REGULARS.map(() => rnd(s)), last = Array(n).fill(-1); // free: the second from which everybody would play again
  [...luck.keys()].sort((a, b) => luck[a] - luck[b]).slice(12).forEach(i => { free[i] = 1e9; }); // twelve of them are around in any five minutes
  for (let j = 0; j < 40; j++) {
    const by = [...free.keys()].sort((a, b) => free[a] - free[b] || a - b), a = by[0], near = by.slice(1, 5).filter(x => x !== last[a]), b = near[floor(rnd(s) * rnd(s) * near.length)], at = max(free[a], free[b]) + 3 + rnd(s) * 6; if (at > BLOCK / 1000 - 70) return;
    const seed = floor(rnd(s) * 2147483647), M = new Match(seed, { n: 2, bots: [5 + a, 5 + b] }); while (M.s[PH] !== 3) { M.to(M.frame + 240); M.saves.length = 1; yield null; } let end = M.frame; const back = at + end / 60; // (the end is a bit late: up to 4 seconds)
    for (const x of [a, b]) free[x] = back + 6 + rnd(s) * 30 + (rnd(s) < .2 ? 80 : 0); last[a] = b; last[b] = a; yield { id: `b${k}-${j}`, a: 5 + a, b: 5 + b, seed, t0: k * BLOCK + at * 1000, end };
  }
}
root.DUEL = { tables, form, BLOCK, VER, LADDER, rung, W, H, MAPS, CARDS, LATE, SIZE, CAP, arena, standing, BOT, REGULARS, THROW, FALL, create, step, Match, clean, names, card, goal, readyTime, aim, path, add, size, GRAB, COOL, held, ventOn, moveAt, sn, cs,
  K: { F, PH, T, MAP, M1, M2, M3, WIND, LAST, WINNER, HX, HY, SC, ROUND, N_THROW, N_JUMP, N_HIT, N_STICK, N_PICK, N_CLASH, N_POP, N_BNC, N_BOOM, N_CATCH, N_TRY, VICT, WON, P, PN, S, SN, X, Y, VX, VY, D, G, AJ, AP, AL, INV, SQ, SH, SD, HT, WL, DT, BO, PA, ST, OW, SX, SY, SVX, SVY, AGE, BL, ON, SKIN, SP } };
})(typeof window === "undefined" ? module.exports : window);
