// Quicksand's rules, with no drawing and no network (quicksand.html does those).
// Blocks fall, land and crumble into sand. Sand of one color that touches BOTH walls disappears.
// The well is W x H grains. A grain is one byte: color (1-6, 7 = ash, 0 = empty) + shade * 8.
// A block falls as one solid piece and turns to sand the moment it lands. Sand spreads out like water almost: it keeps running until a slope drops less than 1 in REACH, but every slide tires a grain, and tired sand stays put.
// So a heap can get steep. slump() then lets it sink into itself until it leans about LEAN (matches: FIRM) high for 1 wide, and press() fills the holes under solid blocks.
// About one block in sixteen is SOLID (h): it never turns to sand. It bends to fit what it lands on but doesn't run, sinks when the sand under it goes away, and still counts as its color. Its grains have bit 128 set (HARD).
(function (root) {
"use strict";
const W = 80, H = 160, B = 8, ASH = 7, HARD = 128, REACH = 3, TIRED = 96, WEAR = 4, STEEP = 3, LEAN = 1, FIRM = 2.2, SLOW = 3; // B = grains along one side of a block
const TICK = 60; // ticks per second
// the seven shapes as 4 x 4 pictures; the other turns are worked out from them
const SHAPES = [["....", "####", "....", "...."], ["##", "##"], [".#.", "###", "..."], [".##", "##.", "..."], ["##.", ".##", "..."], ["#..", "###", "..."], ["..#", "###", "..."]].map(rows => {
  const n = rows.length, out = []; let c = []; rows.forEach((r, y) => [...r].forEach((q, x) => { if (q === "#") c.push([x, y]); }));
  for (let i = 0; i < 4; i++) { out.push(c); c = c.map(([x, y]) => [n - 1 - y, x]); }
  return { n, t: out };
});
const SPEEDS = [["Slow", .17, 1], ["Normal", .29, 1.3], ["Fast", .52, 1.8], ["Blazing", .9, 2.6]]; // name, grains per tick, score multiplier
const COLOR_MULT = { 3: 1, 4: 1.5, 5: 2.4, 6: 3.6 };
const MODES = { endless: "Endless", rush: "Two minutes", storm: "Sandstorm", zen: "Zen", vs: "Versus", dig: "Buried", flip: "Hourglass", royale: "Battle royale" };
const FLIP = 24 * TICK, TURN = 40, LOOSE = 90; // Hourglass: how often the well turns over, how long the turn takes, and how long the sand runs like new after it
const RUSH = 120 * TICK, STORM = 16 * TICK, FLASH = 26, GOAL = 12000, SPILL = 2000, MORE = 1000, // a match: first to GOAL grains; overflowing empties your well and costs SPILL, and MORE on top for every time before (so filling it up again and again is no plan)
  LOCK = 3, RAMP = .17, GROW = 5, RELIC = 1500, DEEPER = 2500, REACH_DIG = 9, SOLID = .06, BEND = 3; // ticks a block rests before it turns to sand; how much faster each level is

// Battle royale: everyone has the same blocks. An overflow puts you out, and the ground comes up one block at a time, the same moment for everybody
// Ash: SEND = percent of a clear that goes over, LOAD = grains that land at a time in a match, BLAST = how far around a clear ash is blown away
const SEND = 16, LOAD = 260, BLAST = 8;
// Seven others can all throw at one well, so a battle has protection, by difficulty (1 easy, 2 normal, 3 hard): calm = ticks before anybody can throw, load = grains that land at a time, more = extra grains per row the ground has risen,
// gap = blocks you place between two loads (counted in blocks, so taking your time costs nothing), step = seconds until the blocks fall one level faster. Never more than HEAP grains wait
const HEAP = 720, BATTLE = [0, { calm: 60 * TICK, load: 160, more: 1, gap: 6, step: 40 }, { calm: 45 * TICK, load: 200, more: 2, gap: 4, step: 25 }, { calm: 45 * TICK, load: 240, more: 4, gap: 2, step: 20 }];
// How good the bot in a seat is, and the second it starts to lose its nerve (0 = never). Without that every bot stays in until the ground is up, and anybody who fails before that is last
const botLevel = (lv, i, seed) => lv === 1 ? 1 : Math.max(1, Math.min(3, lv + [0, 0, -1, 0, 1, 0, -1, 0][(i * 3 + seed) % 8])), NERVE = [0, [15, 30, 45, 65, 90, 120, 150, 185], [50, 80, 110, 140, 170, 200, 0, 0], [110, 170, 0, 0, 0, 0, 0, 0]], nerve = (lv, i, seed) => NERVE[lv][(i * 5 + seed) % 8] * TICK;
const RISE1 = 50 * TICK, RISE = 14 * TICK, RISES = 17, floorAt = t => (t < RISE1 ? 0 : Math.min(RISES, 1 + Math.floor((t - RISE1) / RISE)) * B), nextRise = t => (t < RISE1 ? RISE1 - t : floorAt(t) >= RISES * B ? -1 : RISE - (t - RISE1) % RISE), KO = .15; // how much more ash you send for every player you knock out

const rng = seed => { let a = seed >>> 0; return () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; };

// one step of falling: down, else down to a side. Returns true if anything moved
const roof = new Uint8Array(W * H);
const firstRow = g => { let i = 0; while (i < W * H && !g[i]) i++; return Math.floor(i / W); }; // everything above it is empty
// Sand flows, but not forever: every grain counts how tired it is (bits 32 and 64). Without that the sand levels out, one block covers the whole floor, and dropping everything in the middle beats real play
const tire = (i, odd) => ((Math.imul(i + odd * 131, 2654435761) >>> 16) % WEAR ? 0 : 32); // about one slide in WEAR wears a grain out by a step; after three it is tired
function fall(g, odd, loose) { // loose: nothing gets tired (right after the hourglass turned)
  let moved = false; const y0 = firstRow(g);
  // roof: a gap with a body of sand above it that's about to come down. Nothing runs into it from the side, so after a clear the sand above moves down in one piece
  // 2 = a hole under a solid block: sand runs in there however tired it is, and press() pushes it in from the side, so no blank spots stay (not under relics, they have to come down)
  for (let x = 0; x < W; x++) { let n = 0, lid = false; for (let i = y0 * W + x; i < W * H; i += W) { const v = g[i]; if (!v) roof[i] = n > 2 ? 1 : lid ? 2 : 0; else { lid = v >= HARD && (v & 7) !== ASH; n = v >= HARD ? 0 : i >= W && !g[i - W] && n < 3 ? 1 : n + 1; roof[i] = 0; } } }
  for (let y = H - 2; y >= y0; y--) {
    const row = y * W, L = (odd + y) & 1;
    for (let k = 0; k < W; k++) {
      const x = L ? k : W - 1 - k, i = row + x, v = g[i];
      if (!v || v >= HARD) continue;
      const d = i + W;
      if (!g[d]) { g[d] = v; g[i] = 0; moved = true; continue; }
      for (let q = 0, s = (i + odd) & 2 ? 1 : -1; q < 2; q++, s = -s) {
        const xx = x + s, j = d + s; if (xx < 0 || xx >= W) continue;
        if (roof[j] === 2 && !g[j]) { g[j] = v; g[i] = 0; moved = true; break; }
        if (g[i + s] || g[j] || roof[j] === 1) continue;
        if (v >= TIRED) { let q = 1; while (q <= STEEP && j + q * W < W * H && !g[j + q * W]) q++; if (q <= STEEP) continue; g[j] = v; } // a tired grain only goes over an edge that is really steep
        else g[j] = loose ? v : v + tire(i, odd);
        g[i] = 0; moved = true; break;
      }
      if (g[i] !== v || v >= TIRED) continue;
      for (let q = 0, s = (i * 7 + odd) & 2 ? 1 : -1; q < 2 && g[i] === v; q++, s = -s) for (let n = 2; n <= REACH; n++) { // it slides over the top of a flat heap too
        const xx = x + s * n; if (xx < 0 || xx >= W || g[i + s] || g[i + s * (n - 1)]) break; if (g[d + s * n] || roof[d + s * n] === 1) continue;
        g[d + s * n] = loose ? v : v + tire(i, odd); g[i] = 0; moved = true; break;
      }
    }
  }
  return moved;
}
// Sand presses into the holes that stay under solid blocks: the row beside a hole moves over by one, from the nearest grain that has sand on top of it. That grain's place is filled from above, so every push brings sand down and it always ends
function press(g) {
  let moved = false; const y0 = Math.max(1, firstRow(g));
  for (let x = 0; x < W; x++) { let lid = false; for (let y = y0 - 1; y < H; y++) {
    const i = y * W + x, v = g[i]; if (v) { lid = v >= HARD && (v & 7) !== ASH; continue; } if (!lid || y < H - 1 && !g[i + W]) continue;
    let from = 0, side = 0; for (const s of (x + y) & 1 ? [1, -1] : [-1, 1]) for (let n = 1; n <= (from || 24); n++) { const xx = x + s * n, k = i + s * n; if (xx < 0 || xx >= W || !sortable(g[k])) break; if (sortable(g[k - W])) { if (!from || n < from) { from = n; side = s; } break; } }
    if (!from) continue; for (let n = 0; n < from; n++) g[i + side * n] = g[i + side * (n + 1)]; g[i + side * from] = 0; moved = true; lid = false;
  } }
  return moved;
}
// A heap that's too steep pans out by itself, from the inside: a high column gives a grain to its lower neighbor, deep down, where both have the same color, and everything above moves along.
// So the heap gets wide and low, but no color gets any wider by it. If the sand ran down on the outside, every block would cover the whole heap and only pressing space would win
const tall = new Int16Array(W), lidAt = new Int16Array(W);
function slump(g, t, lean) {
  let moved = false; for (let x = 0; x < W; x++) { let y = H - 1, lid = H; while (y >= 0 && g[y * W + x]) { if (g[y * W + x] >= HARD) lid = y; y--; } tall[x] = H - 1 - y; lidAt[x] = lid; } // how high a column is without a gap, and its highest solid grain
  const L = t & 1; for (let k = 0; k < W; k++) for (let q = 0, s = (k + t) & 2 ? 1 : -1; q < 2; q++, s = -s) {
    const x = L ? k : W - 1 - k, z = x + s; if (z < 0 || z >= W || tall[x] - tall[z] < 1 || tall[z] >= H - 2) continue; let far = 1; while (far < 6 && x + s * (far + 1) >= 0 && x + s * (far + 1) < W) far++;
    if (tall[x] - tall[x + s * far] <= far * lean + 1) continue; const top = H - tall[z], low = Math.min(lidAt[x], lidAt[z]) - 1, n = low - top + 1; if (n < 1) continue; // never under a solid block, or the sand there would be pushed in and out forever
    const from = (Math.imul(t + x * 31, 2654435761) >>> 9) % n; let y = -1; for (let m = 0; m < n; m++) { const yy = top + (from + m) % n, a = g[yy * W + x], b = g[yy * W + z]; if (sortable(a) && sortable(b) && (a & 7) === (b & 7)) { y = yy; break; } }
    if (y < 0) continue; moved = true; if (g[(top - 1) * W + z] || (Math.imul(x + t * 97, 2654435761) >>> 12) % SLOW) continue; // something is just falling there, or it waits its turn
    const v = g[y * W + x]; for (let yy = top - 1; yy < y; yy++) g[yy * W + z] = g[(yy + 1) * W + z]; g[y * W + z] = v; tall[z]++;
    const up = H - tall[x]; for (let yy = y; yy > up; yy--) g[yy * W + x] = g[(yy - 1) * W + x]; g[up * W + x] = 0; tall[x]--; break;
  }
  return moved;
}
// Grains that got mixed into another color trade places with one nearby until they're back with their own, like oil and water.
// Every trade leaves more grains among their own color, so it always comes to rest, and no color gains or loses a grain
const sortable = v => v && v < HARD;
// how many grains of color c are within two steps of a spot
function like(g, x, y, c) { let n = 0; const x0 = x > 1 ? x - 2 : 0, x1 = x < W - 2 ? x + 2 : W - 1, y0 = y > 1 ? y - 2 : 0, y1 = y < H - 2 ? y + 2 : H - 1; for (let yy = y0; yy <= y1; yy++) for (let q = yy * W + x0, e = yy * W + x1; q <= e; q++) if ((g[q] & 7) === c && g[q] < HARD) n++; return n; }
const NEAR = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, 1], [1, -1], [-1, -1], [2, 0], [-2, 0], [0, 2], [0, -2], [3, 0], [-3, 0]];
function unmix(g, t) {
  let moved = false;
  for (let y = Math.max(1, firstRow(g)); y < H; y++) for (let x = (y + t) % 3; x < W; x += 3) {
    const i = y * W + x, v = g[i]; if (!sortable(v)) continue; const c = v & 7;
    let odd = 0; if (x && sortable(g[i - 1]) && (g[i - 1] & 7) !== c) odd++; if (x < W - 1 && sortable(g[i + 1]) && (g[i + 1] & 7) !== c) odd++; if (sortable(g[i - W]) && (g[i - W] & 7) !== c) odd++; if (y < H - 1 && sortable(g[i + W]) && (g[i + W] & 7) !== c) odd++;
    if (odd < 2) continue; const at = like(g, x, y, c); let best = 2, to = -1;
    for (const [dx, dy] of NEAR) { const xx = x + dx, yy = y + dy; if (xx < 0 || xx >= W || yy < 1 || yy >= H) continue; const j = yy * W + xx, u = g[j], e = u & 7; if (!sortable(u) || e === c) continue; const k = like(g, xx, yy, c) - 1 + like(g, x, y, e) - 1 - (at - 1) - (like(g, xx, yy, e) - 1); if (k > best) { best = k; to = j; } }
    if (to >= 0) { g[i] = g[to]; g[to] = v; moved = true; }
  }
  return moved;
}
const seen = new Uint8Array(W * H), stack = new Int32Array(W * H);
// the connected patch of one color starting at i (corners count as touching)
function patch(g, i, out) {
  const c = g[i] & 7; let n = 0, m = 0, lo = W, hi = 0; stack[n++] = i; seen[i] = 1;
  while (n) {
    const p = stack[--n], x = p % W, y = (p - x) / W; if (out) out[m] = p; m++;
    if (x < lo) lo = x; if (x > hi) hi = x;
    for (let dy = -1; dy <= 1; dy++) { const yy = y + dy; if (yy < 0 || yy >= H) continue; for (let dx = -1; dx <= 1; dx++) { const xx = x + dx; if (xx < 0 || xx >= W) continue; const q = yy * W + xx; if (!seen[q] && (g[q] & 7) === c && g[q]) { seen[q] = 1; stack[n++] = q; } } }
  }
  return { c, n: m, lo, hi };
}
const comp = new Int32Array(W * H);
function bridges(g) { // every patch that reaches from wall to wall
  seen.fill(0); const out = [];
  for (let y = 0; y < H; y++) { const i = y * W; if (!g[i] || seen[i] || (g[i] & 7) === ASH) continue; const p = patch(g, i, comp); if (p.hi === W - 1) out.push({ c: p.c, cells: comp.slice(0, p.n) }); }
  return out;
}

// how bright a grain of a block is: light on top and left, dark below and right, speckled everywhere
const shadeOf = (i, j, bx, by) => { const n = Math.imul(i * 73 + j * 179 + bx * 283 + by * 419 + 7, 2654435761) >>> 24, e = i === 0 || j === 0 ? 3 : i === B - 1 || j === B - 1 ? 0 : 1 + (n & 1); return n > 214 ? (e + 1 + (n & 1)) & 3 : e; };

const solidShade = (i, j) => { const e = Math.min(i, j, B - 1 - i, B - 1 - j); return e === 0 || e === 3 ? 0 : j === 1 ? 3 : j === B - 2 ? 2 : 1; }; // a metal plate: dark outline, lit along the top, a dark bolt hole in the middle. No speckles, and it still reads when the piece bends

class Game {
  constructor(o = {}) {
    Object.assign(this, { mode: "endless", colors: 4, speed: 1, seed: Math.floor(Math.random() * 2147483647) }, o);
    this.R = rng(this.seed); this.N = rng(this.seed ^ 0x5bd1e995); // pieces / everything else, so both sides of a match get the same pieces
    this.br = BATTLE[this.lv] || BATTLE[2]; this.grow = 1 + GROW; this.g = new Uint8Array(W * H); this.solids = []; this.t = 0; this.bag = []; this.cbag = []; this.next = []; this.hold = null; this.held = false;
    this.score = 0; this.clears = 0; this.grains = 0; this.best = 0; this.chain = 0; this.maxChain = 0; this.last = -9999; this.pieces = 0; this.level = 1; this.over = false; this.why = "";
    this.flash = null; this.pend = 0; this.pour = 0; this.pourX = W / 2; this.dirty = false; this.warn = 0; this.rest = 0; this.stormy = 0; this.jam = 0; this.late = null; this.keys = { l: 0, r: 0, d: 0 }; this.ev = []; this.out = 0; this.still = 0; this.floor = 0; this.boost = 1; this.points = 0; this.spills = 0;
    this.nextFlip = FLIP; this.turning = 0; this.flips = 0; this.layer = 0; this.found = 0; if (this.mode === "dig") this.bury();
    while (this.next.length < 3) this.next.push(this.draw());
    this.spawn();
  }
  bury() { // Buried: a fresh layer of ash with gold relics in it. Relics are solid, so they sink as the ash under them goes
    this.layer++; this.g.fill(0); this.solids = []; const rows = Math.min(72, 32 + this.layer * 8), S = 14, many = Math.min(5, 2 + this.layer), spots = [], top = H - rows;
    for (let y = top; y < H; y++) for (let x = 0; x < W; x++) this.g[y * W + x] = ASH | Math.floor(this.N() * 4) << 3;
    for (let t = 0; spots.length < many && t < 4000; t++) { const x = 1 + Math.floor(this.N() * (W - S - 2)), y = top + 5 + Math.floor(this.N() * (rows - S - 5)); if (spots.every(q => Math.abs(q[0] - x) > S + 1 || Math.abs(q[1] - y) > S + 1)) spots.push([x, y]); }
    this.relics = spots.length; for (const [x, y] of spots) { const s = new Set(); for (let j = 0; j < S; j++) for (let i = 0; i < S; i++) { const e = Math.min(i, j, S - 1 - i, S - 1 - j), q = (y + j) * W + x + i; this.g[q] = ASH | HARD | (e === 0 ? (i === 0 || j === 0 ? 3 : 0) : e === 3 ? 0 : 1) << 3; s.add(q); } s.relic = true; this.solids.push(s); }
    this.dirty = true; this.still = 0;
  }
  dug(near) { // a clear blows the ash around it away, and frees every relic it touches
    for (let k = this.solids.length - 1; k >= 0; k--) { const s = this.solids[k]; if (!s.relic || ![...s].some(i => near.has(i))) continue; let c = 0; for (const i of s) { c += i; this.g[i] = 0; } this.solids.splice(k, 1); this.relics--; this.found++; const pts = Math.round(RELIC * this.mult() * (1 + (this.layer - 1) * .25)); this.score += pts; this.ev.push({ k: "relic", pts, at: Math.round(c / s.size), left: this.relics }); }
    if (this.relics > 0) return; const pts = Math.round(DEEPER * this.layer * this.mult()); this.score += pts; this.ev.push({ k: "layer", n: this.layer + 1, pts }); this.bury();
    if (this.layer % 2 && this.colors < 6) { this.colors++; this.ev.push({ k: "color", c: this.colors }); }
  }
  shuffle(a, R) { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(R() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
  draw() {
    if (!this.bag.length) this.bag = this.shuffle([0, 1, 2, 3, 4, 5, 6], this.R);
    if (!this.cbag.length) this.cbag = this.shuffle(Array.from({ length: this.colors * 2 }, (_, i) => 1 + i % this.colors), this.R);
    return { s: this.bag.pop(), c: this.cbag.pop(), h: this.R() < SOLID ? 1 : 0 };
  }
  spawn(p) {
    p = p || (this.next.push(this.draw()), this.next.shift());
    const n = SHAPES[p.s].n; this.p = { s: p.s, c: p.c, h: p.h | 0, r: 0, x: ((W - n * B) >> 1) & ~3, y: p.s === 0 ? -B : 0, f: 0, lock: 0 };
    if (this.hits(this.p.x, this.p.y, 0)) {
      if (this.jam < 75) { this.held = false; this.late = this.p; this.p = null; return; } // maybe it's only sand on its way down: look again in a moment
      if (this.mode === "zen") { for (let i = 0; i < W * H * .55; i++) this.g[i] = 0; this.dirty = true; this.still = 0; this.ev.push({ k: "sweep" }); }
      else if (this.mode === "vs") { this.g.fill(0); this.still = 0; const cost = SPILL + this.spills * MORE; this.points = Math.max(0, this.points - cost); this.spills++; this.pend = this.pour = 0; this.ev.push({ k: "spill", n: cost }); }
      else this.end("full");
    }
  }
  end(why) { if (!this.over) { this.over = true; this.why = why; this.ev.push({ k: "over" }); } }
  hits(x, y, r, p = this.p) {
    for (const [bx, by] of SHAPES[p.s].t[r]) {
      const x0 = x + bx * B, y0 = y + by * B; if (x0 < 0 || x0 + B > W || y0 + B > H) return true;
      for (let yy = Math.max(0, y0); yy < y0 + B; yy++) for (let i = yy * W + x0, e = i + B; i < e; i++) if (this.g[i] && !this.flies(i)) return true;
    }
    return false;
  }
  // a grain with air close below it is still on its way down (ash, a gust): blocks go straight through those, or a single one would stop them in mid-air
  flies(i) { const g = this.g; if (g[i] >= HARD) return false; for (let k = 1; k <= 4; k++) { i += W; if (i >= W * H || g[i] >= HARD) return false; if (!g[i]) return true; } return false; }
  can() { return !this.over && !this.flash && !this.turning && this.p; }
  shift(d) { const p = this.p; for (let i = 0; i < Math.abs(d); i++) { if (this.hits(p.x + Math.sign(d), Math.floor(p.y), p.r)) return i > 0; p.x += Math.sign(d); p.lock = 0; } return true; }
  turn(d = 1) {
    if (!this.can()) return false; const p = this.p, r = (p.r + d + 4) % 4, y = Math.floor(p.y);
    for (const [dx, dy] of [[0, 0], [4, 0], [-4, 0], [8, 0], [-8, 0], [0, -4], [4, -4], [-4, -4], [0, -8], [12, 0], [-12, 0], [16, 0], [-16, 0]]) if (!this.hits(p.x + dx, y + dy, r)) { p.x += dx; p.y = y + dy; p.r = r; p.lock = 0; this.ev.push({ k: "turn" }); return true; }
    return false;
  }
  key(k, on) { // l, r, d: held keys
    if (on && !this.keys[k]) { this.keys[k] = 1; if (k !== "d" && this.can()) { this.shift(k === "l" ? -4 : 4); this.ev.push({ k: "move" }); } }
    else if (!on) this.keys[k] = 0;
  }
  drop() { if (!this.can()) return; const p = this.p; let y = Math.floor(p.y); const from = y; while (!this.hits(p.x, y + 1, p.r)) y++; p.y = y; this.score += (y - from) >> 3; this.ev.push({ k: "slam", x: p.x, y }); this.crumble(); }
  swap() { if (!this.can() || this.held) return; const h = this.hold; this.hold = { s: this.p.s, c: this.p.c, h: this.p.h }; this.spawn(h); this.held = true; this.ev.push({ k: "hold" }); }
  ghost() { const p = this.p; let y = Math.floor(p.y); while (!this.hits(p.x, y + 1, p.r)) y++; return y; }
  crumble() {
    const p = this.p, y = Math.floor(p.y), body = [], part = new Map(); let under = 0;
    for (const [bx, by] of SHAPES[p.s].t[p.r]) for (let j = 0; j < B; j++) for (let i = 0; i < B; i++) {
      const yy = y + by * B + j, xx = p.x + bx * B + i; if (yy < 0) continue; const was = this.g[yy * W + xx]; if (was && was < HARD && (was & 7) === ASH) under++;
      this.g[yy * W + xx] = p.c | (p.h ? solidShade(i, j) << 3 | HARD : shadeOf(i, j, bx, by) << 3); if (p.h) { body.push(yy * W + xx); part.set(xx, bx); }
    }
    if (p.h) { const s = new Set(body); s.part = part; this.solids.push(s); } this.pour += under; // ash the block landed on in flight comes down again, so none of it is lost
    this.pieces++; this.dirty = true; this.still = 0; this.held = false; this.ev.push({ k: "land", h: p.h, c: p.c, x: p.x, y }); this.rain(); if (this.mode === "flip" && this.t >= this.nextFlip) this.over2(); this.spawn();
  }
  over2() { // Hourglass: the whole well turns upside down (half a turn, so the page can show it as one), and rested sand runs again. It waits for the block you are steering, like ash does
    const g = this.g, N = W * H; g.reverse(); for (let i = 0; i < N; i++) if (g[i] && g[i] < HARD) g[i] &= ~TIRED;
    this.solids = this.solids.map(s => { const n = new Set(); for (const i of s) n.add(N - 1 - i); if (s.part) { n.part = new Map(); for (const [x, q] of s.part) n.part.set(W - 1 - x, q); } n.cut = s.cut; return n; });
    this.turning = TURN; this.jam = -90; this.flips++; this.nextFlip = this.t + TURN + FLIP; this.dirty = true; this.still = 0; this.ev.push({ k: "flip" });
  }

  rain() { // a block is down: ash that has waited long enough comes now. In a battle also only every few blocks (rest = the block count from which it may)
    const br = this.mode === "royale"; if (!(this.pend > 0) || this.pour > 0 || this.warn <= 110 || br && this.pieces < this.rest) return;
    this.pour = Math.min(this.pend, br ? this.br.load + this.floor * this.br.more : LOAD); this.pend -= this.pour; this.warn = 0; if (br) this.rest = this.pieces + this.br.gap; this.ev.push({ k: "ash", n: this.pour });
  }
  lift() { // the ground comes up by one block and pushes everything with it
    const g = this.g, d = B * W; g.copyWithin(0, d); g.fill(ASH | HARD | 1 << 3, W * H - d); this.floor += B; this.dirty = true; this.still = 0;
    this.solids = this.solids.map(s => { const n = new Set(); for (const i of s) if (i >= d) n.add(i - d); n.off = s.off; n.part = s.part; n.cut = s.cut; return n; }).filter(s => s.size);
    if (this.p && this.hits(this.p.x, Math.floor(this.p.y), this.p.r)) this.p.y -= B; this.ev.push({ k: "rise" });
  }
  // solid pieces go down as far as they can. They bend to fit what's under them (each column of grains drops by itself, but no steeper than 1 in BEND, the slope sand rests at) and never spread out sideways. A square that is bent as far as it goes and still has nothing at all under it comes loose from the rest (cut) and drops by itself, so nothing is left hanging. Relics stay stiff
  sink() {
    let moved = false; const g = this.g;
    for (let k = this.solids.length - 1; k >= 0; k--) {
      const s = this.solids[k]; for (const i of s) if (g[i] < HARD) s.delete(i); if (!s.size) { this.solids.splice(k, 1); continue; }
      const low = new Map(); for (const i of s) { const x = i % W; if (!(low.get(x) > i)) low.set(x, i); }
      const go = new Map(), off = s.off || (s.off = new Map()), at = x => off.get(x) || 0, part = s.part, cut = s.cut || (s.cut = new Set()), apart = (a, b) => part && part.get(a) !== part.get(b) && (cut.has(part.get(a)) || cut.has(part.get(b))); for (const [x, i] of low) go.set(x, i + W < W * H && !g[i + W]);
      const air = new Map(); if (part) for (const [x, f] of go) air.set(part.get(x), f && air.get(part.get(x)) !== false); // squares with nothing under any of their columns
      if (s.relic) { if ([...go.values()].includes(false)) continue; }
      else for (let again = true; again;) { again = false; for (const [x, f] of go) if (f) for (let n = x - BEND; n <= x + BEND; n++) if (go.has(n) && !apart(x, n) && at(x) + 1 - at(n) - (go.get(n) ? 1 : 0) > 1) { go.set(x, false); again = true; break; } }
      if (part) for (const [q, f] of air) if (f && !cut.has(q) && ![...go].some(([x, v]) => v && part.get(x) === q)) { cut.add(q); moved = true; }
      const list = [...s].filter(i => go.get(i % W)).sort((a, b) => b - a); if (!list.length) continue;
      for (const i of list) { g[i + W] = g[i]; g[i] = 0; s.delete(i); } for (const i of list) s.add(i + W);
      for (const [x, f] of go) if (f) off.set(x, at(x) + 1); moved = true;
    }
    return moved;
  }
  rate() { return Math.min(2.8, SPEEDS[this.speed][1] * (1 + (this.level - 1) * RAMP)); }
  mult() { return SPEEDS[this.speed][2] * COLOR_MULT[this.colors]; }
  gift(n) { this.pend += Math.round(n); if (this.mode === "royale") this.pend = this.t < this.br.calm ? 0 : Math.min(HEAP, this.pend); } // ash on its way from the other side
  tick() {
    if (this.over) return; this.t++; if (this.turning > 0) { this.turning--; return; }
    if (this.flash) { // everything stops while a bridge flashes, then it's gone
      if (--this.flash.n > 0) return;
      const near = this.flash.cells, dig = this.mode === "dig", R = dig ? REACH_DIG : this.mode === "royale" ? 7 : BLAST, hit = dig ? new Set() : null; let ash = 0;
      for (const i of near) { const x = i % W, y = (i - x) / W; if (dig && !(i % W % 3 === 0 || x === W - 1)) continue; for (let dy = -R; dy <= R; dy++) for (let dx = -R; dx <= R; dx++) { const q = (y + dy) * W + x + dx; if (x + dx >= 0 && x + dx < W && q >= 0 && q < W * H && (this.g[q] & 7) === ASH) { if (this.g[q] >= HARD) { if (hit) hit.add(q); } else { this.g[q] = 0; ash++; } } } }
      for (const i of near) this.g[i] = 0;
      this.flash = null; this.dirty = true; this.still = 0; this.last = this.pieces; if (hit) this.dug(hit);
    }
    if (this.mode === "rush" && this.t >= RUSH) return this.end("time");
    if (this.mode === "vs") this.level = 1 + Math.floor(this.t / TICK / 15); // a match speeds up by the clock, so waiting doesn't help
    if (this.mode === "royale") { this.level = 1 + Math.floor(this.t / TICK / this.br.step); if (this.floor < floorAt(this.t)) this.lift(); }
    if (this.mode === "storm" && this.t % STORM === 0) { this.stormy = Math.min(900, 260 + this.t / STORM * 40); this.pourX = 10 + this.N() * (W - 20); this.pourC = 1 + Math.floor(this.N() * this.colors); this.ev.push({ k: "storm" }); }
    if (this.stormy > 0) for (let i = 0; i < 5; i++) { const x = Math.max(0, Math.min(W - 1, Math.round(this.pourX + (this.N() - .5) * 26))); if (!this.g[x]) { this.g[x] = this.pourC | Math.floor(this.N() * 4) << 3; this.dirty = true; this.still = 0; } this.stormy--; }
    // ash lands in one go, across the whole width: after a short warning, and only once the block you are steering is down (rain)
    if (this.pend > 0) this.warn++;
    if (!(this.pend > 0)) this.warn = 0;
    if (this.pour > 0) for (let i = 0; i < 9 && this.pour > 0; i++) { const x = Math.floor(this.N() * W); if (!this.g[x]) { this.g[x] = ASH | Math.floor(this.N() * 4) << 3; this.dirty = true; this.still = 0; } this.pour--; }
    let moved = false; if (this.still < 4) { const loose = this.flips > 0 && this.t < this.nextFlip - FLIP + LOOSE; moved = fall(this.g, this.t, loose); moved = fall(this.g, this.t + 1, loose) || moved; moved = slump(this.g, this.t, this.mode === "vs" || this.mode === "royale" ? FIRM : LEAN) || moved; if (this.solids.length) { moved = press(this.g) || moved; moved = this.sink() || moved; moved = this.sink() || moved; } moved = unmix(this.g, this.t) || moved; if (moved) this.dirty = true; this.still = moved ? 0 : this.still + 1; } // sand that has come to rest (four quiet ticks) stays at rest until something touches it
    if (this.late) { const q = this.late; if (this.pour <= 0) this.jam++; if (!this.hits(q.x, q.y, 0, q)) { this.p = q; this.late = null; this.jam = 0; } else if (this.jam >= 75) { this.late = null; this.spawn(q); this.jam = 0; } }
    if (this.dirty && this.t % 4 === 0) { this.dirty = moved; this.check(); }
    if (!this.p) return;
    // the falling block
    const p = this.p, k = this.keys;
    for (const s of ["l", "r"]) if (k[s] && k[s]++ > 9) this.shift(s === "l" ? -2 : 2);
    p.f += k.d ? Math.max(2.6, this.rate() * 3) : this.rate();
    while (p.f >= 1) { p.f--; if (this.hits(p.x, Math.floor(p.y) + 1, p.r)) { p.f = 0; break; } p.y++; p.lock = 0; }
    if (this.hits(p.x, Math.floor(p.y) + 1, p.r)) { if (++p.lock > (k.d ? 2 : LOCK)) this.crumble(); }
  }
  check() {
    const b = bridges(this.g); if (!b.length) return;
    const cells = b.length === 1 ? b[0].cells : Int32Array.from(b.flatMap(x => [...x.cells])), n = cells.length;
    this.chain = this.clears && this.pieces - this.last < 2 ? this.chain + 1 : 1; this.maxChain = Math.max(this.maxChain, this.chain);
    const pts = Math.round(n * this.mult() * (1 + (this.chain - 1) * .75) * (b.length > 1 ? 1.5 : 1));
    this.score += pts; this.clears += b.length; this.grains += n; this.best = Math.max(this.best, n); this.flash = { cells, n: FLASH, c: b[0].c };
    if (this.mode !== "zen" && this.mode !== "vs" && this.mode !== "royale") this.level = 1 + Math.floor(this.clears / 4);
    if ((this.mode === "endless" || this.mode === "storm" || this.mode === "flip") && this.colors < 6 && this.level >= this.grow) { this.grow += GROW; this.colors++; this.ev.push({ k: "color", c: this.colors }); } // flowing sand is kind, so another color joins in
    if (this.mode === "vs" || this.mode === "royale") this.points += Math.round(n * (1 + (this.chain - 1) * .2));
    if (this.mode === "vs" && this.points >= GOAL) this.end("goal");
    if (this.mode === "vs" || this.mode === "royale") { // a clear first cancels ash coming at you, the rest goes over
      let send = Math.round(Math.min(n, 2600) * SEND / 100 * (1 + (this.chain - 1) * .6) * (1 + Math.max(0, this.t / TICK - 90) / 90) * this.boost); if (this.mode === "royale") { if (this.t < this.br.calm) send = 0; this.rest = Math.max(this.rest, this.pieces + 2); } // a clear also holds back what is waiting for a moment
      const eat = Math.min(send, this.pend); this.pend -= eat; send -= eat; if (send > 0) { this.out += send; }
    }
    this.ev.push({ k: "clear", n, pts, chain: this.chain, c: b[0].c, cells });
  }
  top() { for (let i = 0; i < W * H; i++) if (this.g[i]) return Math.floor(i / W); return H; }
  // a small picture of the well for the other player: every second grain, as runs of the same color
  // z = 2: every second grain; 4: every fourth (battle royale, eight wells at once)
  pack(z = 2) { let s = "", c = -1, n = 0; for (let y = z >> 1; y < H; y += z) for (let x = z === 2 ? 0 : z >> 1; x < W; x += z) { const v = this.g[y * W + x] & 7; if (v === c) n++; else { if (n) s += "ABCDEFGH"[c] + n.toString(36); c = v; n = 1; } } return s + "ABCDEFGH"[c] + n.toString(36); }
}
function unpack(s, out, z = 2) { // back to a W x H well (anything odd in the text is ignored)
  let i = 0; const w = W / z; out.fill(0);
  for (const m of String(s).matchAll(/([A-H])([0-9a-z]{1,3})/g)) { const c = m[1].charCodeAt(0) - 65; for (let n = parseInt(m[2], 36); n > 0 && i < W * H / z / z; n--, i++) if (c) { const x = i % w * z, y = Math.floor(i / w) * z, v = c | ((x * 7 + y * 13) % 5 < 3 ? 2 : 1) << 3; for (let a = 0; a < z; a++) for (let b = 0; b < z; b++) out[(y + a) * W + x + b] = v; } }
  return out;
}

// ===== bots: try every place, imagine how the sand settles in the best few, and keep the widest stretches of one color growing =====
const tmp = new Uint8Array(W * H);
function rate(g, start) { // how good a well looks
  seen.fill(0); const span = new Float64Array(8); let clear = 0;
  for (let i = start; i < W * H; i++) { if (!g[i] || seen[i]) continue; const c = g[i] & 7; if (c === ASH) { seen[i] = 1; continue; } const p = patch(g, i), w = p.hi - p.lo + 1; if (w === W) clear += p.n * .5; const v = w * w * w / 5120 + (p.lo === 0 || p.hi === W - 1 ? w * .35 : 0); if (v > span[c]) span[c] = v; }
  let s = clear; for (const v of span) s += v; return s;
}
class Bot {
  constructor(lv) { this.lv = lv; this.soft = 0; this.go = null; this.n = -1; this.wait = 0; this.R = Math.random; }
  lost(G) { return this.soft > 0 && G.t > this.soft; } // from then on it panics: quick, and in the worst places it can think of
  think(G) {
    const p = G.p, tops = new Int32Array(W); for (let x = 0; x < W; x++) { let y = 0; while (y < H && !G.g[y * W + x]) y++; tops[x] = y; }
    const list = [], turns = p.s === 1 ? 1 : p.s === 0 || p.s === 3 || p.s === 4 ? 2 : 4;
    for (let r = 0; r < turns; r++) {
      const cells = SHAPES[p.s].t[r], lo = Math.min(...cells.map(c => c[0])), hi = Math.max(...cells.map(c => c[0])) + 1;
      for (let x = -lo * B; x <= W - hi * B; x += 4) {
        let y = 999; for (const [bx, by] of cells) for (let i = 0; i < B; i++) y = Math.min(y, tops[x + bx * B + i] - (by + 1) * B);
        let same = 0, low = 0; for (const [bx, by] of cells) { low = Math.max(low, H - (y + by * B)); for (let i = 0; i < B; i += 2) { const q = tops[x + bx * B + i]; if (q < H && (G.g[q * W + x + bx * B + i] & 7) === p.c) same++; } for (const d of [-2, B + 1]) { const xx = x + bx * B + d, q = (y + by * B + 4) * W + xx; if (xx >= 0 && xx < W && y + by * B + 4 >= 0 && (G.g[q] & 7) === p.c) same += 3; } }
        list.push({ r, x, y, v: same * 2.2 - low * .55 });
      }
    }
    list.sort((a, b) => b.v - a.v); const look = (this.few ? [0, 3, 5, 8] : [0, 3, 9, 14])[this.lv];
    // the best by eye, plus a few spread over the width
    const tryOut = [...list.slice(0, look), ...list.filter((_, i) => i >= look && i % Math.ceil(list.length / (look * 1.2)) === 0)];
    this.job = { list: tryOut, at: 0, best: null };
  }
  ponder(G) { // a few places per tick, so a slow computer never stutters
    const J = this.job, p = G.p;
    for (let k = 0; k < (this.few || 3) && J.at < J.list.length; k++) {
      const c = J.list[J.at++];
      tmp.set(G.g); let bad = false; for (const [bx, by] of SHAPES[p.s].t[c.r]) for (let j = 0; j < B; j++) for (let i = 0; i < B; i++) { const yy = c.y + by * B + j; if (yy < 0) { bad = true; continue; } tmp[yy * W + c.x + bx * B + i] = p.c | 8; }
      for (let i = (this.few ? [0, 20, 26, 32] : [0, 26, 40, 60])[this.lv]; i > 0; i--) if (!fall(tmp, i)) break;
      let t = 0; while (t < W * H && !tmp[t]) t++; const high = H - Math.floor(t / W);
      const v = rate(tmp, t) + c.v * .3 - (high > 90 ? (high - 90) * 2 : 0) - (bad ? 500 : 0) + (this.R() - .5) * [0, 95, 14, 2][this.lv];
      const w = this.lost(G) ? -v : v; if (!J.best || w > J.best.v) J.best = { v: w, r: c.r, x: c.x };
    }
    if (J.at >= J.list.length) { this.go = J.best; this.job = null; }
  }
  tick(G) { // plays with the same moves a person has
    if (!G.can()) return;
    if (this.n !== G.pieces * 2 + (G.held ? 1 : 0)) { this.n = G.pieces * 2 + (G.held ? 1 : 0); this.wait = this.lost(G) ? 24 : (this.few ? [0, 150, 95, 50] : [0, 70, 40, 26])[this.lv]; this.go = null; this.job = null; this.stuck = 0; return; }
    if (this.wait-- > 0) return;
    if (!this.go) { if (!this.job) this.think(G); return this.ponder(G); }
    const p = G.p; this.wait = [0, 8, 5, 3][this.lv];
    if (p.r !== this.go.r) { if (!G.turn(1)) this.stuck += 5; else return; }
    const d = this.go.x - p.x; if (d && this.stuck < 12) { const x = p.x; G.shift(Math.sign(d) * Math.min(4, Math.abs(d))); if (p.x === x) this.stuck += 4; return; }
    G.drop();
  }
}
// ===== battle royale: all the bots of one battle. They run together in quicksand-bots.js, away from the page, so eight wells never make your own stutter =====
class Herd {
  constructor(o) { this.o = o; this.bots = new Map(); this.ev = []; this.t = 0; }
  add(i, lv, from) { // from: { g well, t } when this screen takes a bot over from a player who left
    const G = new Game({ mode: "royale", speed: this.o.speed, colors: 4, seed: this.o.seed, lv: this.o.lv }), b = new Bot(lv); b.few = 1; b.soft = nerve(this.o.lv || 2, i, this.o.seed); if (from) { G.t = from.t; G.floor = floorAt(from.t); G.g.set(from.g); for (let k = (H - G.floor) * W; k < W * H; k++) G.g[k] = ASH | HARD | 8; G.dirty = true; if (G.hits(G.p.x, G.p.y, 0)) G.p.y = -2 * B; } this.bots.set(i, { G, b });
  }
  tick() { this.t++; for (const [i, q] of this.bots) { if (q.G.over) continue; q.b.tick(q.G); q.G.tick(); if (q.G.out > 0) { this.ev.push({ k: "ash", i, n: q.G.out }); q.G.out = 0; } if (q.G.over) this.ev.push({ k: "over", i }); q.G.ev.length = 0; } }
  gift(i, n) { const q = this.bots.get(i); if (q) q.G.gift(n); }
  picture(i) { const q = this.bots.get(i), g = q.G.g.slice(), p = q.G.p; if (p && !q.G.over) for (const [bx, by] of SHAPES[p.s].t[p.r]) for (let j = 0; j < B; j++) for (let k = 0; k < B; k++) { const y = Math.floor(p.y) + by * B + j; if (y >= 0 && y < H) g[y * W + p.x + bx * B + k] = p.c | shadeOf(k, j, bx, by) << 3; } return g; }
}
// talks in messages, so it works the same in a thread of its own and on the page. In: new, add, gift, boost, run. Out: ash, over, look (pictures of the wells, ten a second)
function herdBox(post) {
  let h = null, on = false, last = 0, acc = 0, seen = 0;
  return {
    hear(m) { if (m.k === "new") { h = new Herd(m.o); on = true; acc = 0; last = performance.now() + (m.wait || 0); } else if (!h) return; else if (m.k === "add") h.add(m.i, m.lv, m.from); else if (m.k === "gift") h.gift(m.i, m.n); else if (m.k === "boost") { const q = h.bots.get(m.i); if (q) q.G.boost = m.v; } else if (m.k === "run") { on = m.on; last = Math.max(last, performance.now()); } else if (m.k === "stop") h = null; },
    beat() {
      const now = performance.now(); if (!h || !on || now < last) return; acc = Math.min(90, acc + (now - last) * TICK / 1000); last = now; while (acc >= 1 && performance.now() < now + 40) { acc--; h.tick(); }
      for (const e of h.ev) post(e); h.ev.length = 0; if (now - seen > 100) { seen = now; for (const [i, q] of h.bots) if (!q.G.over || !q.shown) { q.shown = q.G.over; post({ k: "look", i, g: h.picture(i), floor: q.G.floor }); } }
    },
  };
}
root.QS = { W, H, B, ASH, TICK, SHAPES, SPEEDS, COLOR_MULT, MODES, RUSH, STORM, FLIP, TURN, FLASH, GOAL, SPILL, VER: 12, HARD, shadeOf, solidShade, Game, Bot, Herd, herdBox, floorAt, nextRise, HEAP, botLevel, RISES, KO, unpack, bridges, fall };
})(typeof window !== "undefined" ? window : globalThis);
