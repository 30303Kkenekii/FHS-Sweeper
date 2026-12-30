// Depth, "Uncharted Waters": what came with the forty-first update. Rules only, no drawing (depthmoreart.js does that). depth.js loads this and calls into it. R is always the running dive (FA.Run).
// In here: 8 weapons, 11 fusions, companions, what lies on the sea floor (races, shrines, the trader, Big Betty), three hidden places, five bosses with seven new moves, dares, the captain's log.
(function (root) {
"use strict";
const TAU = Math.PI * 2, { min, max, floor, sqrt, sin, cos, atan2, abs, random, PI } = Math, TICK = 60, len = (x, y) => sqrt(x * x + y * y) || 1, clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const all = v => [v, v, v, v, v, v, v], AB = root.DEPTHABYSS; // AB: the ten places below 2,500 m (depthabyss.js)

// ===== weapons: levels 1 to 6, then the evolved version. They join the list in depth.js =====
const WEAPONS = {
  steam: { gun: 1, n: "Boiler Gun", evo: "Dragon's Breath", need: "tank", d: "A cloud of scalding steam, right in their faces. Never stops.", dmg: [7.5, 9.5, 12, 15, 18.5, 23, 30], cnt: [1, 1, 1, 1, 1, 1, 1], cd: [9, 9, 8, 8, 7, 7, 5], rad: [150, 158, 167, 177, 188, 200, 250] },
  rail: { gun: 1, n: "Longshot", evo: "White Whale's End", need: "glasses", d: "One shot that goes through everything, all the way across.", dmg: [52, 65, 80, 98, 120, 146, 190], cnt: [1, 1, 1, 1, 1, 1, 2], cd: [92, 88, 84, 79, 73, 66, 48] },
  flail: { n: "Wrecking Ball", evo: "Meteor Hammer", need: "weights", d: "A ball on a chain that slings itself at the swarm. Turn sharply to swing it harder.", dmg: [36, 46, 57, 70, 86, 105, 170], cnt: [1, 1, 1, 2, 2, 2, 3], cd: [1, 1, 1, 1, 1, 1, 1] },
  pearls: { n: "Ricochet Pearls", evo: "Pearl Storm", need: "magnet", d: "Pearls that bounce off enemies and the edge of your view.", dmg: [15, 18, 22, 27, 33, 40, 48], cnt: [2, 2, 3, 3, 4, 5, 9], cd: [132, 128, 122, 116, 108, 98, 72], prc: [6, 7, 8, 9, 11, 13, 20] },
  geyser: { n: "Geyser", evo: "Old Faithful", need: "chart", d: "A row of boiling water shoots up through the swarm.", dmg: [22, 26, 30, 35, 40, 44, 44], cnt: [1, 1, 1, 2, 2, 3, 5], cd: [118, 114, 109, 103, 96, 88, 66], rad: [46, 49, 52, 56, 60, 65, 84] },
  torch: { n: "Cutting Torch", evo: "Sun Lance", need: "scope", d: "Burns the toughest enemy near you, hotter by the second.", dmg: [2.8, 3.4, 4.2, 5.2, 6.3, 7.6, 9], cnt: [1, 1, 1, 1, 2, 2, 3], cd: [6, 6, 6, 6, 6, 6, 5], rad: [230, 240, 252, 265, 280, 300, 380] },
  plague: { n: "Red Tide", evo: "Extinction", need: "food", d: "Makes enemies sick. When one dies, it jumps to the next.", dmg: [9, 11, 13.5, 16.5, 20, 24, 31], cnt: [2, 3, 3, 4, 5, 6, 10], cd: [130, 126, 120, 114, 106, 96, 70], prc: [2, 2, 3, 3, 4, 5, 9] },
  ghost: { n: "Ghost Ship", evo: "The Black Fleet", need: "glasses", d: "An old ship sails through the swarm with all guns firing.", dmg: [21, 25, 29, 33, 37, 40, 38], cnt: [1, 1, 1, 1, 1, 2, 3], cd: [330, 318, 304, 288, 268, 244, 190], rad: [50, 53, 56, 60, 64, 69, 86] },
};
// Fusions: two evolved weapons that belong together melt into one and leave a slot free. Every weapon has exactly one partner. fuse = the two
const FUSIONS = {
  typhoon: { fuse: ["bubbles", "eel"], n: "Typhoon", d: "A ring of storm bubbles that throw lightning", dmg: all(320), cnt: all(10), cd: all(1) },
  armada: { fuse: ["torpedo", "charges"], n: "Armada", d: "Torpedoes that burst into depth charges", dmg: all(76), cnt: all(5), cd: all(86), rad: all(104) },
  reaper: { fuse: ["saw", "anchor"], n: "Reaper's Wheel", d: "Three giant blades sweep in and out around you", dmg: all(380), cnt: all(3), cd: all(1) },
  doom: { fuse: ["bell", "sonar"], n: "Doomsday Bell", d: "Three rings that shake everything you can see", dmg: all(20), cnt: all(3), cd: all(128), rad: all(620) },
  polar: { fuse: ["frost", "vortex"], n: "Polar Vortex", d: "An ice storm that hunts the thickest part of the swarm", dmg: all(130), cnt: all(1), cd: all(1), rad: all(205) },
  garden: { fuse: ["ink", "spine"], n: "Dead Garden", d: "Black thorns grow wherever you swim", dmg: all(250), cnt: all(1), cd: all(20), rad: all(108) },
  brood: { fuse: ["remora", "whip"], n: "Kraken's Brood", d: "Nine little krakens that never let go", dmg: all(220), cnt: all(9), cd: all(1) },
  suns: { fuse: ["lamp", "buoy"], n: "Drowned Suns", d: "Burning lighthouses that turn wherever you leave them", dmg: all(32), cnt: all(4), cd: all(120), rad: all(300) },
  fleet: { fuse: ["ghost", "plague"], n: "Plague Fleet", d: "Ghost ships that fire the Red Tide", dmg: all(54), cnt: all(3), cd: all(200), rad: all(90) },
  planets: { fuse: ["flail", "pearls"], n: "Little Planets", d: "Six worlds circle you, near and far", dmg: all(320), cnt: all(6), cd: all(1) },
  volcano: { fuse: ["torch", "geyser"], n: "Volcano", d: "The ground blows up under the biggest crowds", dmg: all(118), cnt: all(2), cd: all(42), rad: all(124) },
};
for (const k in FUSIONS) Object.assign(FUSIONS[k], { evo: FUSIONS[k].n, need: "", union: 1 });
const MATE = {}; for (const k in FUSIONS) { const [a, b] = FUSIONS[k].fuse; MATE[a] = [b, k]; MATE[b] = [a, k]; }
const COMBO = { geyser: ["soaked", 150], flail: ["cracked", 120], torch: ["lit", 60], doom: ["cracked", 180], polar: ["soaked", 150], suns: ["lit", 90], steam: ["soaked", 60] };
const COMBO_ON = { rail: ["lit", 1.5, "Hits enemies in the light 50% harder"], pearls: ["cracked", 1.5, "Bounces off cracked enemies 50% harder"], plague: ["soaked", 1.5, "Makes soaked enemies 50% sicker"], ghost: ["cracked", 1.4, "Fires on cracked enemies 40% harder"] };
const COST = { g: { steam: 30, rail: 36 }, w: { flail: 14, pearls: 17, geyser: 21, torch: 26, plague: 30, ghost: 38 }, m: [46, 52, 60] };
const NOFIT = { steam: ["fire", "twin"], flail: ["quick", "twin"], torch: ["twin"], plague: ["cold", "fire"], typhoon: ["quick", "twin"], reaper: ["quick", "twin"], polar: ["quick", "twin", "cold"], brood: ["quick", "twin"], planets: ["quick", "twin"], garden: ["twin"] };

// weapons that are always out: called once a tick. c = { dmg, cnt, rad, A size, s stats, f fittings }
const ALWAYS = {
  flail(R, p, w, c) { // the chain pulls, the water slows. A sharp turn throws the ball
    const go = R.t >= (w.sling || 0) && R.closest(p.x, p.y, w.evo ? 340 : 270), long = R.t < (w.sling || 0) - (w.evo ? 56 : 74), L = (w.evo ? 142 : 108) * sqrt(c.A) * (go || long ? 2.3 : 1), r = (w.evo ? 27 : 19) * c.A, B = w.balls || (w.balls = []); while (B.length < c.cnt) { const a = B.length / c.cnt * TAU; B.push({ x: p.x + cos(a) * L, y: p.y + sin(a) * L, vx: 0, vy: 0 }); } B.length = c.cnt; w.r = r; if (go) { w.sling = R.t + (w.evo ? 84 : 102); B.forEach((b, i) => { const e = i ? R.closest(p.x + cos(i * 2.4) * 150, p.y + sin(i * 2.4) * 150, 300) || go : go, l = len(e.x - b.x, e.y - b.y); b.vx = (e.x - b.x) / l * 13; b.vy = (e.y - b.y) / l * 13; }); }
    B.forEach((b, i) => { let dx = b.x - p.x, dy = b.y - p.y, l = len(dx, dy); if (l > 520) { b.x = p.x + L; b.y = p.y; dx = L; dy = 0; l = L; } const ux = dx / l, uy = dy / l, k = l > L ? (l - L) * .085 : l < L * .55 ? -.3 : 0, spin = i % 2 ? -.17 : .17; b.vx = clamp((b.vx - ux * k - uy * spin) * .975, -14, 14); b.vy = clamp((b.vy - uy * k + ux * spin) * .975, -14, 14); b.x += b.vx; b.y += b.vy; const v = len(b.vx, b.vy), key = "f" + p.i + i; if (v < 1.4) return;
      R.near(b.x, b.y, r, e => { if ((e.im[key] || 0) > R.t) return; e.im[key] = R.t + 20; R.hurt(e, c.dmg * (.5 + v * .12), p, "flail", b.vx * .9, b.vy * .9); }); });
  },
  torch(R, p, w, c) {
    w.t--; const rad = c.rad, G = w.go || (w.go = []); if (R.t % 12 === 0 || G.some(e => e.hp <= 0)) { const l = []; R.near(p.x, p.y, rad, e => { l.push(e); }); l.sort((a, b) => b.hp - a.hp); const next = l.slice(0, c.cnt); if (next[0] !== G[0]) w.heat = (w.heat || 0) * .45; w.go = next; }
    if (!w.go.length) { w.heat = 0; return; } w.heat = min(1, (w.heat || 0) + 1 / 170); if (w.t > 0) return; w.t = R.num(w, "cd") * p.cd * (c.f.quick ? .78 : 1); for (const e of w.go) if (e.hp > 0) R.hurt(e, c.dmg * (1 + 2 * w.heat), p, "torch"); if (R.t % 60 < 8) R.ev.push({ k: "fire", id: "torch", p: p.i });
  },
  typhoon(R, p, w, c) {
    w.a += .03; const D = 150 * c.A, r = 22 * c.A; w.R = D; w.n = c.cnt; w.r = r; const key = "y" + p.i; for (let i = 0; i < c.cnt; i++) { const a = w.a + i / c.cnt * TAU, x = p.x + cos(a) * D, y = p.y + sin(a) * D; R.near(x, y, r, e => { if ((e.im[key] || 0) > R.t) return; e.im[key] = R.t + 22; R.hurt(e, c.dmg, p, "typhoon", cos(a) * 4, sin(a) * 4);
    }); }
    if (R.t < (w.zap || 0)) return; const a = w.a + floor(random() * c.cnt) / c.cnt * TAU, x = p.x + cos(a) * D, y = p.y + sin(a) * D; let q = R.closest(x, y, 250 * c.A); w.zap = R.t + (q ? 24 : 8); if (!q) return; const seen = new Set(), pts = [x, y]; for (let j = 0; j < 5 && q; j++) { pts.push(q.x, q.y); R.hurt(q, c.dmg * .55, p, "typhoon"); seen.add(q); q = R.closest(q.x, q.y, 185 * c.A, o => seen.has(o)); } R.fx.push({ k: "bolt", pts, t: 12, n: 12, evo: true, p }); R.ev.push({ k: "fire", id: "eel", p: p.i });
  },
  reaper(R, p, w, c) { w.a += .052; const r = 44 * c.A, D = (185 + 125 * sin(R.t * .021 + p.i)) * sqrt(c.A), key = "r" + p.i; w.r = r; w.R = D; w.n = c.cnt; for (let i = 0; i < c.cnt; i++) { const a = w.a + i / c.cnt * TAU; R.near(p.x + cos(a) * D, p.y + sin(a) * D, r, e => { if ((e.im[key] || 0) > R.t) return; e.im[key] = R.t + 15; R.hurt(e, c.dmg, p, "reaper", -sin(a) * 6, cos(a) * 6); }); } },
  planets(R, p, w, c) { const key = "o" + p.i, L = w.orbs || (w.orbs = []); L.length = 0; for (let i = 0; i < c.cnt; i++) { const lane = i % 3, D = (100 + lane * 96) * sqrt(c.A), a = R.t * (.056 - lane * .013) * (lane === 1 ? -1 : 1) + floor(i / 3) * PI + lane, x = p.x + cos(a) * D, y = p.y + sin(a) * D, r = (17 + lane * 8) * c.A; L.push([x, y, r, D]); R.near(x, y, r, e => { if ((e.im[key + lane] || 0) > R.t) return; e.im[key + lane] = R.t + 24; R.hurt(e, c.dmg * (1 + lane * .3), p, "planets", cos(a) * 6, sin(a) * 6); }); } },
  polar(R, p, w, c) {
    if (w.x === undefined) { w.x = p.x; w.y = p.y; } if (R.t % 24 === 0) { let best = null, top = 0; for (let k = 0; k < 7 && R.foes.length; k++) { const e = R.foes[floor(random() * R.foes.length)]; if (e.hp <= 0 || len(e.x - p.x, e.y - p.y) > 430) continue; let n = e.boss || e.elite ? 5 : 0; R.near(e.x, e.y, 110, () => { n++; }); if (n > top) { top = n; best = e; } } w.to = best; }
    const q = w.to && w.to.hp > 0 ? w.to : p, dx = q.x - w.x, dy = q.y - w.y, l = len(dx, dy), v = min(4.4, l * .05); w.x += dx / l * v; w.y += dy / l * v; if (len(w.x - p.x, w.y - p.y) > 620) { w.x = p.x; w.y = p.y; } w.rad = c.rad; const bite = R.t % 10 === 0;
    R.near(w.x, w.y, c.rad, (e, ex, ey) => { const d = len(ex, ey); if (!e.boss && !e.elite && !e.heavy && d > 12) { const k = min(d, 2.5) / d; e.x -= ex * k - ey * k * .5; e.y -= ey * k + ex * k * .5; } if (!bite) return; e.slow = max(e.slow, 40); R.hurt(e, c.dmg, p, "polar"); if (!e.boss && (e.cold = (e.cold || 0) + 1) > (e.elite ? 24 : 9)) { e.cold = 0; R.daze(e, 60); } });
  },
  brood(R, p, w, c) { // like the remoras, but each one hangs on and tears at everything around
    const L = w.arms || (w.arms = []); while (L.length < c.cnt) L.push({ x: p.x, y: p.y, vx: 0, vy: 0, cd: 0 }); w.r = 15 * c.A;
    L.forEach((f, i) => { if (!f.go || f.go.hp <= 0 || len(f.go.x - p.x, f.go.y - p.y) > 420) f.go = (R.t + i * 5) % 10 ? null : R.closest(p.x + cos(i * 2.4) * 120, p.y + sin(i * 2.4) * 120, 360); const tx = f.go ? f.go.x : p.x + cos(R.t * .03 + i * .7) * 84, ty = f.go ? f.go.y : p.y + sin(R.t * .03 + i * .7) * 84, dx = tx - f.x, dy = ty - f.y, l = len(dx, dy), v = min(7.4, l * .3 + .5); f.vx += (dx / l * v - f.vx) * .16; f.vy += (dy / l * v - f.vy) * .16; f.x += f.vx; f.y += f.vy; if (len(f.x - p.x, f.y - p.y) > 740) { f.x = p.x; f.y = p.y; } if (f.cd > 0) { f.cd--; return; }
      if (f.go && l < f.go.r + 22) { f.cd = 17 * p.cd; f.bit = R.t; R.near(f.x, f.y, 44 * c.A, (e, ex, ey) => { R.hurt(e, c.dmg, p, "brood", ex * .05, ey * .05); }); } });
  },
};
// weapons with a rhythm. Give back nothing (the usual wait), 0 = nothing to hit, try again soon
const crowd = (R, p, far) => R.foes.filter(e => e.hp > 0 && (e.x - p.x) ** 2 + (e.y - p.y) ** 2 < far * far);
function thick(R, list, r) { let best = null, top = -1; for (let k = 0; k < 7; k++) { const e = list[floor(random() * list.length)]; let n = e.boss || e.elite ? 4 : 0; R.near(e.x, e.y, r, () => { n++; }); if (n > top) { top = n; best = e; } } return best; }
const FIRE = {
  pearls(R, p, w, c) { const e = R.closest(p.x, p.y, 440); if (!e) return 0; const a = atan2(e.y - p.y, e.x - p.x); for (let i = 0; i < c.cnt; i++) { const b = a + (i - (c.cnt - 1) / 2) * min(.34, 5 / c.cnt); R.shots.push({ k: "pearls", evo: w.evo, x: p.x, y: p.y, vx: cos(b) * 7.6, vy: sin(b) * 7.6, r: 10 * c.A, dmg: c.dmg, prc: R.num(w, "prc"), t: 330 * (1 + c.s.dur * .4), p, hit: 0, hue: i }); } },
  geyser(R, p, w, c) { const list = crowd(R, p, 400); if (!list.length) return 0; for (let i = 0; i < c.cnt; i++) { const e = thick(R, list, 80), a = c.cnt > 3 ? atan2(e.y - p.y, e.x - p.x) * (i ? 0 : 1) + (i ? w.a + i / c.cnt * TAU : 0) : atan2(e.y - p.y, e.x - p.x) + (i ? (random() - .5) * .5 : 0); if (!i) w.a = a; for (let k = 0; k < 7; k++) { const d = 58 + k * c.rad * 1.05; R.shots.push({ k: "geyser", evo: w.evo, x: p.x + cos(a) * d, y: p.y + sin(a) * d, r: c.rad, dmg: c.dmg, t: 9 + k * 6, n: 9 + k * 6, p }); } } },
  plague(R, p, w, c) { const list = crowd(R, p, 390).filter(e => !e.sick); if (!list.length) return 0; list.sort((a, b) => (b.elite || b.boss ? 1 : 0) - (a.elite || a.boss ? 1 : 0) || (a.x - p.x) ** 2 + (a.y - p.y) ** 2 - (b.x - p.x) ** 2 - (b.y - p.y) ** 2); for (const e of list.slice(0, c.cnt)) sicken(R, e, c.dmg, R.num(w, "prc"), p, "plague"); R.fx.push({ k: "ring", x: p.x, y: p.y, r: 120, t: 18, n: 18, red: true, p }); },
  ghost(R, p, w, c) { for (let i = 0; i < c.cnt; i++) sail(R, p, c, w.evo, i / c.cnt * TAU, "ghost"); },
  fleet(R, p, w, c) { for (let i = 0; i < c.cnt; i++) sail(R, p, c, true, i / c.cnt * TAU, "fleet"); },
  armada(R, p, w, c) { const list = crowd(R, p, 520).sort((a, b) => b.hp - a.hp); if (!list.length) return 0; for (let i = 0; i < c.cnt; i++) { const a = random() * TAU; R.shots.push({ k: "torpedo", id: "armada", evo: true, split: 4, x: p.x, y: p.y, vx: cos(a) * 3.4, vy: sin(a) * 3.4, go: list[(i * 3) % list.length], r: c.rad, dmg: c.dmg, t: 160, p }); } },
  doom(R, p, w, c) { for (let i = 0; i < 3; i++) R.shots.push({ k: "doom", x: p.x, y: p.y, r: c.rad * (.6 + i * .2), dmg: c.dmg, t: 6 + i * 17, n: 6 + i * 17, p, evo: true }); },
  garden(R, p, w, c) { R.pools.push({ x: p.x, y: p.y, r: c.rad, dmg: c.dmg, t: 230 * (1 + c.s.dur), n: 230 * (1 + c.s.dur), p, evo: true, thorn: true, id: "garden", sd: floor(random() * 99) }); if (R.pools.length > 90) R.pools.shift(); },
  suns(R, p, w, c) { const mine = R.shots.filter(q => q.k === "suns" && q.p === p); if (mine.length >= c.cnt) mine.sort((a, b) => a.t - b.t)[0].t = 1; R.shots.push({ k: "suns", evo: true, x: p.x - p.fx * 20, y: p.y - p.fy * 20, a: random() * TAU, r: c.rad, dmg: c.dmg, t: 620 * (1 + c.s.dur), n: 620 * (1 + c.s.dur), p }); if (mine.length + 1 < c.cnt) return .3; },
  volcano(R, p, w, c) { const list = crowd(R, p, 430); if (!list.length) return 0; for (let i = 0; i < c.cnt; i++) { const e = thick(R, list, c.rad); R.shots.push({ k: "lava", evo: true, x: e.x, y: e.y, r: c.rad, dmg: c.dmg, t: 24 + i * 12, n: 24 + i * 12, p }); } },
};
function sail(R, p, c, evo, turn, id) { const a = R.t * .37 + turn, far = 430; R.shots.push({ k: "ghost", id, evo, x: p.x - cos(a) * far, y: p.y - sin(a) * far * .8, vx: cos(a) * 3.3, vy: sin(a) * 3.3 * .8, r: c.rad, dmg: c.dmg, t: 262, n: 262, p, a: 20 }); }
function sicken(R, e, dmg, hops, p, id) { if (e.sick && e.sick.t > R.t) return; const fresh = !e.sick; e.sick = { d: dmg, hops, p, id, t: R.t + 330 }; if (fresh) R.ill.push(e); }
function illness(R) { // everybody who's sick takes damage three times a second, and hands it on when they die
  const L = R.ill; for (let i = L.length - 1; i >= 0; i--) { const e = L[i], q = e.sick; if (e.hp > 0 && q.t > R.t) { if ((R.t + e.id) % 20 === 0) R.hurt(e, q.d, q.p, q.id); if (e.hp > 0) continue; } if (e.hp <= 0 && q.hops > 0 && !e.passed) { e.passed = true; for (let k = 0; k < 2; k++) { const o = R.closest(e.x, e.y, 180, o => o === e || o.sick); if (!o) break; sicken(R, o, q.d, q.hops - 1, q.p, q.id); R.fx.push({ k: "spit", x: e.x, y: e.y, x2: o.x, y2: o.y, t: 14, n: 14, p: q.p }); } } e.sick = null; L[i] = L[L.length - 1]; L.pop(); }
}
// guns that aren't a bullet. a = where it points
const GUN = {
  rail(R, p, w, a, c) { for (let i = 0; i < c.cnt * (p.has.mirror ? 2 : 1); i++) { const b = a + (i % c.cnt - (c.cnt - 1) / 2) * .16 + (i < c.cnt ? 0 : PI), ux = cos(b), uy = sin(b), L = 720, wide = (w.evo ? 21 : 14) * c.A, key = "l" + p.i + i; for (let d = 20; d < L; d += 42) R.near(p.x + ux * d, p.y + uy * d, wide + 10, (e, dx, dy) => { if (abs(-(e.x - p.x) * uy + (e.y - p.y) * ux) > wide + e.r || (e.im[key] || 0) > R.t) return; e.im[key] = R.t + 6; R.hurt(e, c.dmg, p, "rail", ux * 9, uy * 9); }); R.fx.push({ k: "beam", x: p.x + ux * 24, y: p.y + uy * 24, a: b, l: L, w: wide, t: 18, n: 18, evo: w.evo, p }); } p.kick = 16; },
  steam(R, p, w, a, c) { const r = c.rad * (1 + c.s.dur * .2), half = w.evo ? .56 : .42; for (let i = 0; i < (p.has.mirror ? 2 : 1); i++) { const ux = cos(a + i * PI), uy = sin(a + i * PI); R.near(p.x, p.y, r, (e, dx, dy) => { const l = len(dx, dy); if ((dx * ux + dy * uy) / l < cos(half + e.r / l)) return; R.hurt(e, c.dmg * (1 + c.s.cnt * .3), p, "steam", ux * 1.6, uy * 1.6); if (!(e.fire > 0) && random() < .2) { e.fire = 90; e.fd = c.dmg * .5; e.fp = p; } }); } p.steam = { t: R.t + 12, r, half, evo: w.evo, back: !!p.has.mirror }; p.kick = 3; },
}, REACH = { rail: 600, steam: 190 };
// how the new shots move. Gives back true when it's over
const SHOTS = {
  pearls(R, q) {
    q.x += q.vx; q.y += q.vy; const p = q.p, w = R.view[0] / 2 - 16, h = R.view[1] / 2 - 16; if (abs(q.x - p.x) > w && (q.x - p.x) * q.vx > 0) { q.vx = -q.vx; q.t = max(q.t, 60); } if (abs(q.y - p.y) > h && (q.y - p.y) * q.vy > 0) { q.vy = -q.vy; q.t = max(q.t, 60); }
    let end = q.t <= 0; if (q.hit > 0) q.hit--; else R.near(q.x, q.y, q.r, (e, dx, dy) => { R.hurt(e, q.dmg, p, "pearls", q.vx * .4, q.vy * .4); q.hit = 5; if (--q.prc <= 0) { end = true; return false; } const l = len(dx, dy), nx = -dx / l, ny = -dy / l, d = q.vx * nx + q.vy * ny; if (d < 0) { q.vx -= 2 * d * nx; q.vy -= 2 * d * ny; } R.ev.push({ k: "clack" }); return false; }); return end;
  },
  geyser(R, q) { if (q.t > 0) return false; R.near(q.x, q.y, q.r, (e, dx, dy) => { const key = "g" + q.p.i; if ((e.im[key] || 0) > R.t) return; e.im[key] = R.t + 9; R.hurt(e, q.dmg, q.p, "geyser", dx * .08, dy * .08 - 5); if (!e.boss && !e.elite) R.daze(e, 22); }); R.fx.push({ k: "spout", x: q.x, y: q.y, r: q.r, t: 22, n: 22, evo: q.evo, p: q.p }); if (q.n < 12) R.ev.push({ k: "fire", id: "geyser", p: q.p.i }); return true; },
  ghost(R, q) {
    q.x += q.vx; q.y += q.vy; if (q.t > q.n - 20 || q.t < 16) return q.t <= 0; if (--q.a <= 0) { q.a = q.evo ? 11 : 15; const e = R.closest(q.x, q.y, 250); if (e) { R.fx.push({ k: "tr", x: q.x, y: q.y, x2: e.x, y2: e.y, t: 7, n: 7, evo: false, p: q.p }, { k: "boom", x: e.x, y: e.y, r: q.r, t: 16, n: 16, p: q.p }); R.near(e.x, e.y, q.r, o => { R.hurt(o, q.dmg, q.p, q.id, 0, 0); if (q.id === "fleet") sicken(R, o, q.dmg * .32, 5, q.p, "fleet"); }); if (random() < .4) R.ev.push({ k: "fire", id: "ghost", p: q.p.i }); } } return q.t <= 0;
  },
  doom(R, q) { q.x = q.p.x; q.y = q.p.y; if (q.t > 0) return false; R.fx.push({ k: "ring", x: q.x, y: q.y, r: q.r, t: 26, n: 26, evo: true, p: q.p }); R.near(q.x, q.y, q.r, (e, dx, dy) => { const l = len(dx, dy); R.hurt(e, q.dmg, q.p, "doom", dx / l * 5, dy / l * 5); if (!e.boss && !e.elite) R.daze(e, 40); }); R.ev.push({ k: "fire", id: "bell", p: q.p.i }); return true; },
  suns(R, q) { q.a += .028; if (q.t % 7 < 1) R.near(q.x, q.y, q.r, (e, dx, dy) => { const l = len(dx, dy); for (const b of [q.a, q.a + PI]) if (l < 40 || (dx * cos(b) + dy * sin(b)) / l > cos(.3 + e.r / l)) { R.hurt(e, q.dmg, q.p, "suns", dx / l, dy / l); if (!(e.fire > 0)) { e.fire = 90; e.fd = q.dmg * .4; e.fp = q.p; } break; } }); return q.t <= 0; },
  lava(R, q) { if (q.t > 0) return false; R.blast(q.x, q.y, q.r, q.dmg, q.p, "volcano", true); R.fx.push({ k: "spout", x: q.x, y: q.y, r: q.r, t: 26, n: 26, lava: true, p: q.p }); R.near(q.x, q.y, q.r, e => { e.fire = 150; e.fd = q.dmg * .13; e.fp = q.p; }); for (let i = 0; i < 4; i++) { const a = random() * TAU, d = 90 + random() * 90; R.shots.push({ k: "charges", id: "volcano", evo: true, lava: true, x: q.x, y: q.y, sx: q.x, sy: q.y, tx: q.x + cos(a) * d, ty: q.y + sin(a) * d * .8, t: 28, n: 28, r: 54, dmg: q.dmg * .4, p: q.p }); } return true; },
  wake(R, q) { if (q.t > 0) return false; R.blast(q.x, q.y, q.r, q.dmg, q.p, "wake", true); return true; },
  shard(R, q) { q.x += q.vx; q.y += q.vy; R.near(q.x, q.y, 9, e => { if (q.seen.includes(e.id)) return; q.seen.push(e.id); R.hurt(e, q.dmg, q.p, "crystal", q.vx * .3, q.vy * .3); }); return q.t <= 0; },
  blow(R, q) { const k = 1 - q.t / q.n; q.x = q.sx + (q.tx - q.sx) * min(1, k * 1.6); q.y = q.sy + (q.ty - q.sy) * min(1, k * 1.6); if (q.t > 0) return false; R.blast(q.x, q.y, q.r, q.dmg, q.p, "bomb", true); R.fx.push({ k: "ring", x: q.x, y: q.y, r: q.r * 1.2, t: 24, n: 24, evo: true, p: q.p }); R.ev.push({ k: "quake", x: q.x, y: q.y, r: 0, soft: true }); return true; },
};

// ===== what else you can carry =====
const GADGETS = { pause: ["Stopwatch", "Enemies and their shots crawl for 4 seconds", 32, 7], bomb: ["Blowfish Bomb", "Throw it. It swells up, then a huge blast", 19, 8] };
const MOVES = [["Moby", "A white whale crashes right through the swarm"], ["Golden Hour", "8 seconds: double experience, and salvage rains down"], ["Betty, Now!", "Big Betty comes to you for 12 seconds"]]; // 15, 16, 17
const TRAITS = [["Beast Friend", { pet: .5 }, 12], ["Quick Feet", { dash: .25 }, 18], ["Tinkerer", { gadg: .25 }, 22], ["Glass Bones", { dmg: .35, hpp: -.25 }, 28]]; // 16 to 19
const RELICS = {
  wake: ["Phantom Wake", "Dash leaves a ghost behind that blows up"], coin: ["Cursed Doubloon", "The more salvage you carry, the harder you hit, up to +50%"], egg: ["Dragon Egg", "Your companion works twice as hard. A puffer hatches if you have none"], horn: ["Giant's Horn", "Everything big drops one more upgrade"],
  watch: ["Stopped Watch", "Every 45 seconds the swarm freezes for 2.5 seconds"], lung: ["Iron Lung", "Below a third of your health, hits hurt half as much"],
};

// ===== companions: tame an animal by beating enough of its kind, then take it along. No luck in it, and they get better by diving with you =====
// id = its kind in depthfish.js, n = how many you have to beat, every = ticks between two goes, does = what it does
const PETS = [
  { id: "puffer", name: "Spike", n: 60, every: 330, does: "Puffs up and throws back whatever is close to it" },
  { id: "crab", name: "Pinch", n: 150, every: 170, does: "Grabs something near you and holds it still" },
  { id: "eel", name: "Zap", n: 150, every: 78, does: "Shocks the closest enemy, again and again" },
  { id: "seahorse", name: "Pip", n: 12, every: 40, does: "Fetches pearls and salvage from far away" },
  { id: "cleaner", name: "Doc", n: 25, every: 60, does: "Patches you up when you're below 60% health" },
  { id: "ray", name: "Goldie", n: 100, every: 1500, does: "Digs up salvage every 25 seconds" },
  { id: "octo", name: "Inky", n: 60, every: 260, does: "Catches enemy shots around you" },
  { id: "turtle", name: "Shelly", n: 50, every: 1700, does: "Takes a hit for you every 28 seconds" },
  { id: "angler", name: "Lantern", n: 60, every: 30, does: "Enemies in its light take more damage" },
  { id: "dumbo", name: "Flap", n: 60, every: 420, does: "Drops on the swarm and stuns it" },
  { id: "shark", name: "Bitey", n: 80, every: 60, does: "Goes for the biggest thing around" },
  { id: "nautilus", name: "Tick-Tock", n: 60, every: 1, does: "Your gadget and big move are ready sooner" },
], PETAT = Object.fromEntries(PETS.map((q, i) => [q.id, i])), PETMAX = 10;
const petLv = m => 1 + min(PETMAX - 1, floor(sqrt((m || 0) / 5))); // minutes in the water with it -> its level
const petNext = l => (l >= PETMAX ? 0 : 5 * l * l); // minutes it takes to get from level l to the next
function petMake(o) { return o && PETS[PETAT[o.k]] ? { k: o.k, c: clamp(o.c | 0, 0, 3), lv: clamp(o.lv | 0, 1, PETMAX), x: null, y: 0, vx: 0, vy: 0, t: floor(random() * 60), cd: 90, face: 1 } : null; }
function petTick(R, p) {
  let q = p.pet; if (!q && p.has.egg) q = p.pet = petMake({ k: "puffer", c: 0, lv: 1 }); if (!q) return; const D = PETS[PETAT[q.k]]; if (q.x === null) { q.x = p.x - 50; q.y = p.y - 30; } q.t++;
  const twice = p.has.egg ? 2 : 1, up = (1 + .13 * (q.lv - 1)) * (1 + (p.s.pet || 0)) * twice, pw = R.might() * up, k = q.k; let tx = p.x - p.face * 46 + cos(q.t * .02) * 12, ty = p.y - 40 + sin(q.t * .031) * 9, v = 5; const away = len(q.x - p.x, q.y - p.y); if (away > 700) { q.x = tx; q.y = ty; }
  if (q.go && (q.go.hp <= 0 || q.go.got || len(q.go.x - p.x, q.go.y - p.y) > 460)) q.go = null; if (q.cd > 0) q.cd--; const ready = q.cd <= 0 && !p.down && !R.rest, again = () => { q.cd = D.every / (.75 + .25 * up); q.act = R.t; };
  if (k === "puffer") { if (ready) { let n = 0; R.near(q.x, q.y, 100, () => { n++; }); if (n > 2) { again(); q.puff = 26; const r = 118 + q.lv * 4; R.fx.push({ k: "ring", x: q.x, y: q.y, r, t: 18, n: 18, p }); R.near(q.x, q.y, r, (e, dx, dy) => { const l = len(dx, dy); R.hurt(e, 26 * pw, p, "pet", dx / l * 15, dy / l * 15); }); } } if (q.puff > 0) q.puff--; }
  else if (k === "crab" || k === "shark") { if (ready && !q.go) { if (k === "crab") q.go = R.closest(p.x, p.y, 200, e => e.boss || e.stun > 0); else { let b = null, bs = 0; R.near(p.x, p.y, 340, e => { const s = e.boss ? 1e15 : e.hp; if (s > bs) { bs = s; b = e; } }); q.go = b; } } const e = q.go; if (e) { tx = e.x; ty = e.y; v = 6.6; if (len(e.x - q.x, e.y - q.y) < e.r + 16) { if (k === "crab") { if (!e.elite && !e.heavy) R.daze(e, 90 + q.lv * 6); R.hurt(e, 22 * pw, p, "pet"); } else R.hurt(e, 52 * pw, p, "pet", q.vx, q.vy); R.ev.push({ k: "chomp", x: e.x, y: e.y, soft: true }); again(); q.go = null; } } }
  else if (k === "eel") { if (ready) { const e = R.closest(q.x, q.y, 230 + q.lv * 6); if (e) { again(); R.fx.push({ k: "bolt", pts: [q.x, q.y, (q.x + e.x) / 2 + 8, (q.y + e.y) / 2 - 8, e.x, e.y], t: 9, n: 9, p }); R.hurt(e, 13 * pw, p, "pet"); if (q.lv > 4) { const o = R.closest(e.x, e.y, 130, f => f === e); if (o) { R.fx.push({ k: "bolt", pts: [e.x, e.y, o.x, o.y], t: 9, n: 9, p }); R.hurt(o, 9 * pw, p, "pet"); } } } } }
  else if (k === "seahorse") { if (ready && p.local) { let b = null, bd = 1e9; for (const g of R.gems) if ((g.k === "xp" || g.k === "sal") && !g.to && !g.gone) { const d = len(g.x - p.x, g.y - p.y); if (d < 380 && d < bd && d > p.reach) { bd = d; b = g; } } if (b) { again(); q.go = b; } } const g = q.go; if (g) { tx = g.x; ty = g.y; v = 9; if (g.to || g.gone) q.go = null; else if (len(g.x - q.x, g.y - q.y) < 26) { for (const o of R.gems) if ((o.k === "xp" || o.k === "sal") && !o.to && len(o.x - q.x, o.y - q.y) < 70 + q.lv * 8 * twice) o.to = p; q.go = null; q.cd = 14; } } }
  else if (k === "cleaner") { if (ready && p.local && p.hp < p.mhp * .6) { again(); p.hp = min(p.mhp, p.hp + p.mhp * .0042 * up); if (R.t % 180 < 60) R.ev.push({ k: "patch", x: p.x, y: p.y, p: p.i }); } if (p.hp < p.mhp * .6) { tx = p.x + cos(q.t * .07) * 26; ty = p.y + sin(q.t * .09) * 22; } }
  else if (k === "ray") { if (ready && p.local) { again(); for (let i = 0; i < 1 + floor(q.lv / 3) + (twice > 1 ? 2 : 0); i++) R.gems.push({ k: "sal", v: (2 + random() * 3) * R.pays(), x: q.x + (random() - .5) * 50, y: q.y + 26 + random() * 20, t: 0 }); R.ev.push({ k: "dig" }); } }
  else if (k === "octo") { if (ready) { let n = 0; const r = 150 + q.lv * 7; for (const b of R.bullets) if (len(b.x - p.x, b.y - p.y) < r) n++; if (n) { again(); R.bullets = R.bullets.filter(b => len(b.x - p.x, b.y - p.y) > r); R.fx.push({ k: "ring", x: p.x, y: p.y, r, t: 18, n: 18, ink: true, p }); R.near(p.x, p.y, r, e => { e.slow = max(e.slow, 90); }); R.ev.push({ k: "squirt", x: p.x, y: p.y }); } } }
  else if (k === "turtle") { if (ready && !p.shy) { p.shy = true; R.ev.push({ k: "shy", p: p.i }); } if (p.shy) { tx = p.x + cos(q.t * .05) * 40; ty = p.y + sin(q.t * .05) * 34; } }
  else if (k === "angler") { if (ready) { again(); const r = 175 + q.lv * 6; q.lit = r; R.near(q.x, q.y, r, e => { e.lamp = R.t + 40; e.lampk = .1 + .012 * q.lv * (1 + (p.s.pet || 0)) * twice; e.im.lit = R.t + 45; }); } tx = p.x + p.fx * 70; ty = p.y + p.fy * 60 - 20; }
  else if (k === "dumbo") { if (ready && !q.go) { const l = crowd(R, p, 330); if (l.length > 3) { q.go = thick(R, l, 110); q.fly = 50; } } if (q.go) { tx = q.go.x; ty = q.go.y; v = 8; q.air = min(1, (q.air || 0) + .08); if (--q.fly <= 0 || len(tx - q.x, ty - q.y) < 14) { const r = 104 + q.lv * 4; q.air = 0; q.go = null; again(); R.fx.push({ k: "boom", x: q.x, y: q.y, r, t: 18, n: 18, p }); R.near(q.x, q.y, r, e => { R.hurt(e, 28 * pw, p, "pet"); if (!e.boss && !e.elite) R.daze(e, 60 + q.lv * 5); }); } } else q.air = max(0, (q.air || 0) - .08); }
  else if (k === "nautilus") { const f = .14 * up; if (p.gad.cd > 0) p.gad.cd = max(0, p.gad.cd - f); p.ult = min(1, p.ult + f / 4200); }
  const dx = tx - q.x, dy = ty - q.y, l = len(dx, dy), sp = min(v, l * .09); q.vx += (dx / l * sp - q.vx) * .18; q.vy += (dy / l * sp - q.vy) * .18; q.x += q.vx; q.y += q.vy; if (abs(q.vx) > .3) q.face = q.vx > 0 ? 1 : -1;
}

// ===== what lies on the sea floor. Besides the safes: a race through rings, a shrine, the trader and Big Betty =====
const FINDS = { race: ["Ring race", "Swim through the rings"], shrine: ["Old shrine", "Hold it for a treasure"], trader: ["Osgood's bell", "He buys and sells"], suit: ["Big Betty", "Climb in!"] };
const RACE = { rings: 7, time: 3.9 * TICK, r: 62 }, SHRINE = { r: 165, need: 17 * TICK, life: 42 * TICK }, SUIT = { time: 17 * TICK, need: 1.6 * TICK, life: 40 * TICK, r: 92 }, TRADER = { need: 1.2 * TICK, life: 34 * TICK, r: 110 };
function deck(R) { // what turns up when, the same for everybody in a dive. Betty waits once in every dive that starts at the boat
  const h = root.FA.rng(R.seed + R.leg * 48611 + 5), two = ["race", "shrine", "trader"], a = two.splice(floor(h() * 3), 1)[0], b = two[floor(h() * 2)]; return R.leg ? [h() < .4 ? "suit" : a, "safe", b] : ["safe", a, "safe", "suit", b, "safe"];
}
function place(R, k, p) { const a = random() * TAU, d = k === "suit" ? 330 : 400; return { k, x: p.x + cos(a) * d, y: p.y + sin(a) * d * .8, t: 0, age: 0, n: 0 }; }
const close = (R, q, r) => R.players.filter(p => p.local && !p.bot && !p.down && !p.gone && !p.busy && (p.x - q.x) ** 2 + (p.y - q.y) ** 2 < r * r);
const SITES = { // once a tick. true = it's over
  race(R, q) {
    const near = close(R, q, RACE.r)[0]; q.on = !!near; if (q.n && --q.left <= 0) { R.ev.push({ k: "lost race" }); return true; } if (!q.n && ++q.age > SHRINE.life) return true; if (!near) return false;
    q.n++; near.quick = max(near.quick || 0, 90); near.boost = 70; R.gain(2 + R.heat() * 1.2); R.ev.push({ k: "ring", n: q.n, x: q.x, y: q.y }); R.fx.push({ k: "ring", x: q.x, y: q.y, r: 90, t: 16, n: 16 }); if (q.n >= RACE.rings) { for (const p of R.players) if (p.local && !p.gone && !p.bot) p.picks += 2; loot(R, q, 8); R.ev.push({ k: "race won" }); return true; }
    const a = (q.a ?? atan2(near.vy || near.fy, near.vx || near.fx)) + (random() - .5) * 1.7; q.a = a; q.x += cos(a) * 285; q.y += sin(a) * 285; q.left = RACE.time; return false;
  },
  shrine(R, q) {
    const on = close(R, q, SHRINE.r).length > 0; q.on = on; if (!on) { q.t = max(0, q.t - .6); if (++q.age > SHRINE.life && q.t <= 0) { R.ev.push({ k: "lost site" }); return true; } return false; } if (!q.t) R.ev.push({ k: "shrine" }); q.t++;
    if (q.t % 70 === 1) { const n = 5 + floor(R.heat()); for (let i = 0; i < n; i++) { const a = random() * TAU; R.add(R.cast[floor(random() * min(4, R.cast.length))], q.x + cos(a) * 330, q.y + sin(a) * 290, { xp: .8 }); } }
    if (q.t < SHRINE.need) return false; for (const p of R.players) if (p.local && !p.gone) { if (p.bot) p.picks++; else p.relics++; p.hp = min(p.mhp, p.hp + p.mhp * .2); } R.blast(q.x, q.y, 330, 60 * R.might(), R.players.find(p => p.local), "shrine", true); R.ev.push({ k: "blessed" }); return true;
  },
  trader(R, q) { const l = close(R, q, TRADER.r); q.on = l.length > 0; if (!q.on) { q.t = max(0, q.t - 1); if (++q.age > TRADER.life) { R.ev.push({ k: "lost site" }); return true; } return false; } if (++q.t < TRADER.need) return false; for (const p of R.players) if (p.local && !p.bot && !p.gone && !p.down) p.shops = (p.shops | 0) + 1; R.ev.push({ k: "shop" }); return true; },
  suit(R, q) { const l = close(R, q, SUIT.r); q.on = l.length > 0; if (!q.on) { q.t = max(0, q.t - 1); if (++q.age > SUIT.life) { R.ev.push({ k: "lost site" }); return true; } return false; } if (++q.t < SUIT.need) return false; for (const p of l) board(R, p, SUIT.time); return true; },
};
function loot(R, q, n) { for (let i = 0; i < n; i++) { const a = i / n * TAU; R.gems.push({ k: "sal", v: (2 + random() * 3) * R.pays(), x: q.x + cos(a) * 46, y: q.y + sin(a) * 40, t: 0 }); } }
function board(R, p, time) { p.suit = time; p.suitN = time; p.punch = 20; p.hp = min(p.mhp, p.hp + p.mhp * .3); R.ev.push({ k: "suit", p: p.i }); R.fx.push({ k: "ring", x: p.x, y: p.y, r: 220, t: 24, n: 24, evo: true, p }); R.near(p.x, p.y, 220, (e, dx, dy) => { const l = len(dx, dy); R.hurt(e, 30 * R.might(), p, "suit", dx / l * 18, dy / l * 18); }); }
function suitTick(R, p) { // two fists and a rack of rockets. Nothing gets through the steel
  if (!(p.suit > 0)) return; p.suit--; p.inv = max(p.inv, 4); if (p.down) { p.suit = 0; return; } const pw = R.might();
  if (--p.punch <= 0) { const e = p.hand ? null : R.closest(p.x, p.y, 260), a = e ? atan2(e.y - p.y, e.x - p.x) : p.aa, ux = cos(a), uy = sin(a); if (e || p.hand) { p.punch = 19; p.fist = -(p.fist || 1); p.swing = R.t; p.swa = a; let n = 0; R.near(p.x + ux * 95, p.y + uy * 95, 104, (q, dx, dy) => { n++; R.hurt(q, 44 * pw, p, "suit", ux * 17, uy * 17); }); R.fx.push({ k: "fist", x: p.x + ux * 96, y: p.y + uy * 96, a, r: 104, t: 12, n: 12, p }); if (n) R.ev.push({ k: "slug", p: p.i }); } else p.punch = 5; }
  if (p.suit % 80 === 40) { const l = crowd(R, p, 560).sort((a, b) => b.hp - a.hp); if (l.length) { for (let i = 0; i < 4; i++) { const a = -PI / 2 + (i - 1.5) * .5; R.shots.push({ k: "torpedo", id: "suit", evo: true, x: p.x, y: p.y - 40, vx: cos(a) * 5, vy: sin(a) * 5, go: l[i % l.length], r: 76, dmg: 60 * pw, t: 150, p }); } R.ev.push({ k: "fire", id: "torpedo", p: p.i }); } }
  if (!p.suit) { p.inv = 100; R.blast(p.x, p.y, 230, 70 * pw, p, "suit", true); R.ev.push({ k: "suit off", p: p.i }); }
}
// Osgood: two things and the door. Prices are in the salvage you carry
const WARES = { patch: ["Hot Soup", "Full health", 26, "heal"], pick: ["Spare Parts", "2 upgrades", 60, "gear"], relic: ["Something Shiny", "Choose a treasure", 105, "crown"], fuel: ["Jump Leads", "Big move ready, gadget a level up", 34, "move"], rev: ["Spare Tank", "+1 second life", 120, "heart"] };
function wares(R, p) { const l = Object.keys(WARES).filter(k => !(k === "patch" && p.hp > p.mhp * .8)), out = []; while (out.length < 2) { const id = l.splice(floor(random() * l.length), 1)[0]; out.push({ k: "buy", id, cost: Math.round(WARES[id][2] * R.pays()) }); } return [...out, { k: "bye" }]; }
function buy(R, p, c) { // false = not enough salvage
  if (c.k === "bye") return true; if (R.salvage < c.cost) return false; R.salvage -= c.cost; if (c.id === "patch") p.hp = p.mhp; else if (c.id === "pick") p.picks += 2; else if (c.id === "relic") p.relics++; else if (c.id === "rev") p.rev++; else { p.ult = 1; p.gad.lv = min(5, p.gad.lv + 1); p.gad.cd = 0; } R.ev.push({ k: "sold", p: p.i }); return true;
}

// ===== hidden places. From the second dive on, the middle of a dive sometimes turns out to be one of these, with its own boss at the end =====
const HIDDEN = [12, 13, 14], ODDS = .36; // their places in ZONES
const ZONES = [{ n: "Ship Graveyard", haz: ["guns"], dark: true, secret: 1 }, { n: "Crystal Caves", haz: ["crystal"], secret: 1 }, { n: "The Maw", haz: ["maw"], dark: true, secret: 1 }, ...AB.ZONES];
const HOME = [
  { foes: ["crab", "thief", "sword", "hermit", "shark", "vampire", "octo", "tuna", "eel", "moonjelly", "mantis"], glow: ["cleaner", "firefly"], big: ["whale", "orca"] },
  { foes: ["star", "krill", "mantis", "urchin", "cuttle", "nautilus", "dragon", "lion", "puffer", "moonjelly"], glow: ["comb", "seahorse", "coel"], big: ["oarfish", "whaleshark"] },
  { foes: ["isopod", "blob", "eel", "gulper", "snake", "urchin", "squid", "viper", "hammer"], glow: ["coel", "firefly", "comb"], big: ["oarfish", "orca"] },
];
function detour(R) { const h = root.FA.rng(R.seed + R.dive * 6151 + 77); return R.dive < 2 || R.dive > 59 || R.dive === 20 || h() > ODDS ? 0 : HIDDEN[floor(h() * 3)]; }
const GUNS_EVERY = 8, CRYSTAL = { most: 7, r: 125, first: 12, every: 19, warn: 80 }, MAW = { every: 2.1, first: 11, breath: 15, long: 3.4 * TICK };
function hazards(R, s, h) { // s = seconds in this place, h = how rough the water is
  AB.hazards(R, s, h); AB.always(R);
  if (R.has("guns") && s > 5 && R.t % floor(GUNS_EVERY * TICK / h) === 0) { // a broadside from a ship you can't see: a row of cannonballs with room to slip through
    const l = R.prey(), p = l[floor(random() * l.length)]; if (p) { const a = random() * TAU, ux = cos(a), uy = sin(a), hole = 2 + floor(random() * 4), o = (random() - .5) * 80; for (let i = 0; i < 8; i++) if (i !== hole) R.strikes.push({ k: "ball", x: p.x + ux * (i - 3.5) * 128 - uy * o, y: p.y + uy * (i - 3.5) * 128 + ux * o, t: -i * 5, r: 66 }); R.ev.push({ k: "volley" }); } }
  if (R.has("crystal")) {
    const L = R.crystals, p = R.prey().find(p => p.local); if (p && L.length < CRYSTAL.most && R.t % 100 === 0) { const a = random() * TAU, d = 230 + random() * 330; L.push({ x: p.x + cos(a) * d, y: p.y + sin(a) * d * .85, t: 0, full: 0, hue: floor(random() * 3), sd: floor(random() * 99) }); }
    const n = floor((s - CRYSTAL.first) / (CRYSTAL.every / h)); if (n >= 0 && R.hum !== n) { R.hum = n; for (const q of L) if (q.t > 60) q.ring = 1; if (L.some(q => q.ring)) R.ev.push({ k: "hum" }); }
    for (let i = L.length - 1; i >= 0; i--) { const q = L[i]; q.t++; const far = !R.players.some(p => !p.gone && len(p.x - q.x, p.y - q.y) < 1100); if (far) { L.splice(i, 1); continue; } if (q.full >= 4) { L.splice(i, 1); shatter(R, q); continue; }
      if (q.ring && ++q.ring > CRYSTAL.warn) { L.splice(i, 1); shatter(R, q); for (const p of R.players) if (p.local && !p.down && !p.gone && !p.busy && p.inv <= 0 && len(p.x - q.x, p.y - q.y) < CRYSTAL.r) R.bite(p, p.mhp * .17 + p.s.armor, 0, "crystal"); } }
  } else if (R.crystals.length) R.crystals.length = 0;
  if (R.has("maw")) {
    if (s > 4 && R.t % floor(MAW.every * TICK / h) === 0) { const l = R.prey(), p = l[floor(random() * l.length)]; if (p) { const a = random() * TAU, d = random() < .4 ? 30 : 130 + random() * 230; R.strikes.push({ k: "drip", x: p.x + cos(a) * d + p.dx * 50, y: p.y + sin(a) * d * .85 + p.dy * 50, t: 0, r: 62 }); } }
    const c = (s - MAW.first) * TICK; if (c >= 0) { const u = c % (MAW.breath * TICK / h), n = floor(c / (MAW.breath * TICK / h)); if (u < 1) { const h2 = root.FA.rng(R.seed + n * 911 + R.leg * 77); R.gulp = { a: h2() * TAU, t: 0 }; R.ev.push({ k: "breath" }); } } const g = R.gulp; if (g) { if (++g.t > MAW.long) R.gulp = null; else { const k = min(1, g.t / 40) * min(1, (MAW.long - g.t) / 40) * 1.5, x = cos(g.a) * k, y = sin(g.a) * k; for (const p of R.players) if (p.local && !p.down && !p.gone && !p.busy) { p.x += x; p.y += y; } for (const e of R.foes) if (!e.boss) { e.x += x * .8; e.y += y * .8; } } }
  } else R.gulp = null;
  for (let i = R.acid.length - 1; i >= 0; i--) { const q = R.acid[i]; if (--q.t <= 0) { R.acid.splice(i, 1); continue; } if (R.t % 12 === 0) { for (const p of R.players) if (p.local && !p.down && !p.gone && !p.busy && p.inv <= 0 && !(p.dash > 0) && len(p.x - q.x, p.y - q.y) < q.r) R.bite(p, p.mhp * .07 + p.s.armor, 0, q.fire ? "lava" : q.salt ? "brine" : "acid"); if (R.t % 24 === 0) R.near(q.x, q.y, q.r, e => { if (!e.boss && !e.elite) { e.hp -= e.mhp * .05; e.hit = 3; if (e.hp <= 0) R.kill(e, R.players.find(p => p.local)); } }); } }
}
function shatter(R, q) { const me = R.players.find(p => p.local); R.fx.push({ k: "boom", x: q.x, y: q.y, r: CRYSTAL.r, t: 18, n: 18, ice: true }); R.ev.push({ k: "shatter", x: q.x, y: q.y }); for (let i = 0; i < 12; i++) { const a = i / 12 * TAU + q.sd; R.shots.push({ k: "shard", x: q.x, y: q.y, vx: cos(a) * 7.5, vy: sin(a) * 7.5, r: 9, dmg: 26 * R.might(), t: 46, p: me, seen: [], hue: q.hue }); } }
function charge(R, e) { for (const q of R.crystals) if (len(e.x - q.x, e.y - q.y) < 135) { q.full++; q.lit = R.t; } } // something died next to a crystal
function landed(R, q) { if (q.k === "drip" && R.acid.length < 26) R.acid.push({ x: q.x, y: q.y, r: 58, t: 420, n: 420 }); else AB.landed(R, q); }

// ===== bosses. The first ten are in depth.js; these wait in the hidden places, and two of them roam below =====
const BEASTS = { // health, speed, damage, size, experience: like the lists in depthfish.js
  ship: ["The Dutchman", [400, 1, 16, 26, 10]], prism: ["The Prism", [400, 1, 15, 24, 10]], heart: ["The Heart", [400, .6, 16, 26, 10]], kraken: ["The Kraken", [400, .9, 17, 26, 10]], leviathan: ["Leviathan", [400, 1.2, 17, 26, 10]], ...AB.BEASTS,
};
const BOSSES = [["The Dutchman", "ship", ["guns", "charge", "wall", "call"]], ["The Prism", "prism", ["beam", "pulse", "ring", "beam"]], ["The Heart", "heart", ["pulse", "arms", "spiral", "call"]], ["The Kraken", "kraken", ["arms", "sink", "ring", "arms", "spiral"]], ["Leviathan", "leviathan", ["sink", "charge", "beam", "quake"]], ...AB.BOSSES]; // from 15 on: the place in ZONES is the place here
const ROAM = .3; // how often the Kraken or Leviathan is there instead, once you sink further in a run
function bossOf(R) { const hid = R.trip.find(z => HIDDEN.includes(z)); if (hid !== undefined) return BOSSES[HIDDEN.indexOf(hid)]; const h = root.FA.rng(R.seed + R.dive * 3571 + 9); return R.leg && R.dive !== 20 && h() < (R.dive > 10 ? ROAM / 2 : ROAM) ? BOSSES[3 + floor(h() * 2)] : null; }
const hits = (R, f) => { for (const q of R.players) if (q.local && !q.down && !q.gone && !q.busy && q.inv <= 0 && f(q)) return q; return null; };
const TURNS = { // how long, and what it does at T ticks before the end. Each one shows first where it's going to hurt
  beam: [230, (R, e, p, D, ux, uy, v, T, rage) => { const on = T <= 150; if (T === 230 || e.ba === undefined) e.ba = atan2(uy, ux) - .62 * (e.bs = random() < .5 ? 1 : -1); if (T > 150) { e.wind = (230 - T) / 80; e.beam = [e.ba, 0]; return [0, 0]; } if (T < 12) { e.beam = null; return [0, 0]; } if (T === 150) R.ev.push({ k: "laser" }); e.ba += e.bs * .0095 * rage; e.beam = [e.ba, 1]; const cx = cos(e.ba), cy = sin(e.ba); let q; while ((q = hits(R, q => { const x = q.x - e.x, y = q.y - e.y, a = x * cx + y * cy; return a > 0 && a < 900 && abs(-x * cy + y * cx) < 27; }))) { R.bite(q, e.dmg * 1.1, e, "boss"); if (q.inv <= 0) break; } return [0, 0]; }],
  arms: [200, (R, e, p, D, ux, uy, v, T, rage) => { if (T > 170) { e.wind = (200 - T) / 30; return [0, 0]; } if (T > 40 && T % (rage > 1 ? 22 : 30) === 0) { const l = R.prey().filter(q => q.local), q = l[floor(random() * l.length)]; if (q) for (let i = 0; i < 3; i++) { const a = random() * TAU, d = i ? 95 + random() * 150 : 0; R.strikes.push({ k: "arm", x: q.x + cos(a) * d + q.vx * 24, y: q.y + sin(a) * d + q.vy * 24, t: 6, r: 78, a: random() * TAU }); } } return [ux * v * .4, uy * v * .4]; }],
  guns: [200, (R, e, p, D, ux, uy, v, T, rage) => { if (T > 150) { e.wind = (200 - T) / 50; return [-uy * v, ux * v]; } if (T % 46 === 0) { const l = R.prey().filter(q => q.local), q = l[floor(random() * l.length)]; if (q) { const a = atan2(q.y - e.y, q.x - e.x) + PI / 2, hole = floor(random() * 3); for (let r = 0; r < (rage > 1 ? 2 : 1); r++) for (let i = 0; i < 7; i++) if ((i + hole) % 3 !== 1) R.strikes.push({ k: "ball", x: q.x + cos(a) * (i - 3) * 118 + cos(a - PI / 2) * r * 150, y: q.y + sin(a) * (i - 3) * 118 + sin(a - PI / 2) * r * 150, t: -i * 3, r: 62 }); R.ev.push({ k: "volley" }); } } return [-uy * v * 1.2, ux * v * 1.2]; }],
  pulse: [220, (R, e, p, D, ux, uy, v, T, rage) => { if (T > 160) { e.wind = (220 - T) / 60; return [0, 0]; } if (T % (rage > 1 ? 42 : 58) === 0 && T > 10) { R.pulses.push({ x: e.x, y: e.y, r: e.r, d: e.dmg * .95 }); R.ev.push({ k: "beat", x: e.x, y: e.y }); } return [0, 0]; }],
  wall: [230, (R, e, p, D, ux, uy, v, T, rage) => { if (T > 180) { e.wind = (230 - T) / 50; return [0, 0]; } if (T % (rage > 1 ? 44 : 62) === 0 && T > 20) { const a = atan2(uy, ux), px = -uy, py = ux, n = 15, hole = 3 + floor(random() * 8); for (let i = 0; i < n; i++) if (i < hole || i > hole + 2) { const o = (i - (n - 1) / 2) * 46; R.shoot({ ...e, x: e.x + px * o, y: e.y + py * o }, a, 2.3, .55, 330); } } return [0, 0]; }],
  sink: [250, (R, e, p, D, ux, uy, v, T, rage) => { if (T > 215) { e.wind = (250 - T) / 35; return [0, 0]; } if (T > 60) { if (T === 215) R.ev.push({ k: "dove" }); e.under = 1; e.air = 1; const k = T > 95 ? min(7.5, D * .07) : 0; if (T <= 100) e.warn = [205, 1 - (T - 60) / 40]; return [ux * k, uy * k]; } if (T === 60) { e.under = 0; e.air = 0; e.warn = null; R.ev.push({ k: "quake", x: e.x, y: e.y, r: 215 }); R.fx.push({ k: "ring", x: e.x, y: e.y, r: 215, t: 22, n: 22 }); let q; for (const q of R.players) if (q.local && !q.down && !q.gone && !q.busy && q.inv <= 0 && len(q.x - e.x, q.y - e.y) < 215) { const l = len(q.x - e.x, q.y - e.y); R.bite(q, e.dmg * 1.3, e, "boss"); q.vx += (q.x - e.x) / l * 22; q.vy += (q.y - e.y) / l * 22; } for (let i = 0; i < 12; i++) R.shoot(e, i / 12 * TAU, 2, .5, 200); } return [0, 0]; }],
  ...AB.TURNS,
};
function moveEnd(e) { e.beam = null; e.warn = null; e.under = 0; e.air = 0; e.ba = undefined; AB.moveEnd(e); } // whatever a move left behind goes when the next one starts
function pulses(R) { const L = R.pulses; for (let i = L.length - 1; i >= 0; i--) { const q = L[i]; q.r += q.v || 4.3; if (q.r > (q.max || 760)) { L.splice(i, 1); continue; } for (const p of R.players) if (p.local && !p.down && !p.gone && !p.busy && p.inv <= 0 && !(p.dash > 0) && abs(len(p.x - q.x, p.y - q.y) - q.r) < 15 && !(q.wide && safe(q, p))) R.bite(p, q.share ? p.mhp * q.share + p.s.armor : q.d, 0, q.share ? "tremor" : "boss"); } }
const safe = (q, p) => { const d = atan2(p.y - q.y, p.x - q.x) - q.gap; return abs(atan2(sin(d), cos(d))) < q.wide; }; // some rings have a hole to slip through

// ===== dares: make a dive harder on purpose, get more for it. Rooms and saves use the position as a bit: only add at the end =====
const DARES = [ // name, what it does, how much more salvage and rank, what it changes
  ["Thick Skins", "Enemies have 40% more health", .2, { hp: 1.4 }], ["Fast Water", "Enemies swim 20% faster", .2, { sp: 1.2 }], ["Sharp Teeth", "Hits hurt 40% more", .25, { hurt: 1.4 }], ["Full House", "A third more enemies", .15, { n: 1.33 }], ["Rough Sea", "The water attacks twice as often", .15, { haz: 2 }],
  ["Giants' Dinner", "Giants come early and twice as often", .15, {}], ["Dry Tank", "Healing works half as well", .25, {}], ["Light Pack", "Two fewer weapon slots", .2, {}], ["Bad Mood", "Bosses have 60% more health and take shorter breaks", .25, {}], ["One Life", "No second lives, no new choices", .15, {}],
], ALL = (1 << DARES.length) - 1;
const dareList = b => DARES.map((d, i) => i).filter(i => b >> i & 1), dareCount = b => dareList(b).length, dareGain = b => dareList(b).reduce((a, i) => a + DARES[i][2], 0);
function dared(R) { for (const i of dareList(R.dares)) for (const k in DARES[i][3]) R.mod[k] *= DARES[i][3][k]; }

// ===== the captain's log: a page floats by in every dive, always the next one =====
const PAGES = [
  ["Day 1", "Left harbor at dawn. Eleven of us, one dog. The sea is flat as a plate and Osgood is already seasick."], ["Day 4", "The compass points straight down. I tapped it. It still points straight down."], ["Day 5", "Lowered the bell to 200 meters. Heard thunder. Not above us. Below."], ["Day 9", "The crabs line up along the hull at night, all facing the same way. The dog won't go near them."], ["Day 12", "Osgood went down in the old iron suit, the one we call Betty. Came back laughing. Won't say why."],
  ["Day 13", "There are whole ships down there, standing upright, with their lamps lit. I counted forty. One of them was ours."], ["Day 16", "The storm has a middle. The charts never showed it because the charts were all drawn from above."], ["Day 19", "Lost the anchor. Something handed it back this morning. Politely. It was polished."], ["Day 21", "We have stopped calling them fish."], ["Day 24", "The dog is gone. There's a seal on deck with a collar. It answers to his name."],
  ["Day 27", "A cave made of glass. If you hum, it hums back. If you stop, it doesn't."], ["Day 30", "Osgood has opened a shop. I asked who his customers are. He pointed down."], ["Day 33", "Swam into what I thought was a tunnel. Tunnels don't swallow."], ["Day 36", "The rings are gates. Someone put them there to train something fast."], ["Day 40", "I know now why every animal attacks. They aren't angry. They're running from it, and we're in the way."],
  ["Day 44", "2,500 meters. The Eye. It's calm in there. It looked at me the way you look at rain."], ["Day 45", "It isn't a storm at all. It's breathing."], ["Day 46", "Every time we beat it back, the sea above gets quieter for a while. Then someone has to go down again."], ["Day 50", "I'm staying. Somebody should be here when it wakes. Tell the harbor we were happy."], ["Last page", "If you're reading this in order, you've come further than any of us. Turn around and look up. That light is you."], ...AB.PAGES,
];

function setup(R) { Object.assign(R, { ill: [], crystals: [], acid: [], pulses: [], gulp: null, still: 0, golden: 0, hunt: R.hunt || {}, pagesNew: 0, fused: R.fused || [] }); AB.setup(R); } // what a dive starts with
root.DEPTHMORE = { AB, safe, WEAPONS, FUSIONS, MATE, COMBO, COMBO_ON, COST, NOFIT, ALWAYS, FIRE, GUN, REACH, SHOTS, GADGETS, MOVES, TRAITS, RELICS, PETS, PETAT, PETMAX, petLv, petNext, petMake, petTick, FINDS, RACE, SHRINE, SUIT, TRADER, SITES, deck, place, board, suitTick, WARES, wares, buy, HIDDEN, ZONES, HOME, detour, hazards, charge, landed, CRYSTAL, MAW, BEASTS, BOSSES, bossOf, TURNS, moveEnd, pulses, DARES, ALL, dareList, dareCount, dareGain, dared, PAGES, illness, setup };
})(typeof window !== "undefined" ? window : globalThis);
