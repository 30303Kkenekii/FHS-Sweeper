// The rules of Bad Neighbors: rooms, shops, runs and fights. No drawing, no network.
// A house is 3 stacks of rooms: [[back], [middle], [front]], bottom room first. A room is { k: kind, l: level 1-3, g: days grown }.
// A fight follows only from the two houses and the seed, so everyone who watches it sees the same fight. Raise VER when results change.
window.BN = (function () {
"use strict";
const VER = 1, TPS = 20, HEARTS = 4, GOAL = 10, COINS = 10, PRICE = 3, LAST = 24;
const rng = s => { let a = s >>> 0; return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
const mixSeed = (...a) => { let h = 2166136261; for (const v of a) { h = Math.imul(h ^ (v | 0), 16777619); h ^= h >>> 13; h = Math.imul(h, 0x5bd1e995); } return h >>> 0; };
const LV = [0, 100, 172, 290], HIT = [0, 100, 205, 390], lv = (v, l) => Math.round(v * LV[l] / 100), hit = (v, l) => Math.round(v * HIT[l] / 100), pick = (l, ...a) => a[l - 1];

// name, day it shows up in the shop, health, ticks between actions, damage, how it aims, what it says.  Saved houses use the letters: never reuse one. New rooms go at the end
// aim: flat = same floor, lob = drops on the roof, low = ground floor, sneaky = weakest room, floor = everything on the same floor
const ROOMS = {
  k: { n: "Kitchen", d: 1, hp: 40, cd: 36, atk: 6, aim: "flat", s: l => `Throws plates. ${pick(l, 2, 4, 6)} more damage for every Kitchen beside it.` },
  s: { n: "Panic room", d: 1, hp: 100, cd: 0, atk: 0, s: () => "Does nothing at all, and takes a beating." },
  m: { n: "Mailroom", d: 1, hp: 30, cd: 30, atk: 3, aim: "lob", s: l => `Letters land on the roof. Each one hurts ${pick(l, 1, 2, 3)} more than the last.` },
  b: { n: "Boiler room", d: 1, hp: 45, cd: 0, atk: 0, s: l => `Rooms beside it are ${pick(l, 25, 40, 60)}% faster.` },
  t: { n: "Bathroom", d: 1, hp: 45, cd: 50, atk: 0, s: l => `Patches up the rooms beside it by ${lv(7, l)}.` },
  d: { n: "Dog room", d: 1, hp: 45, cd: 54, atk: 13, aim: "low", s: () => "Bites whatever is on the ground floor." },
  p: { n: "Pigeon loft", d: 1, hp: 28, cd: 60, atk: 5, aim: "lob", s: () => "Sends 2 pigeons. 4 when nothing is on top of it." },
  n: { n: "Nursery", d: 3, hp: 48, cd: 80, atk: 0, s: l => `The crying stops the room across from it for ${pick(l, "1.8", "2.6", "3.6")} seconds.` },
  u: { n: "Music room", d: 3, hp: 40, cd: 0, atk: 0, s: l => `Rooms beside it do ${pick(l, 4, 7, 12)} more damage per shot.` },
  e: { n: "Bee attic", d: 3, hp: 30, cd: 34, atk: 6, aim: "sneaky", s: () => "Stings the weakest room. Twice as fast when nothing is on top of it." },
  l: { n: "Laundry", d: 3, hp: 48, cd: 70, atk: 0, s: l => `Wraps itself and the rooms beside it in sheets that soak up ${lv(9, l)} damage.` },
  g: { n: "Garage", d: 3, hp: 70, cd: 120, atk: 48, aim: "low", s: () => "Drives a car into the ground floor. Only from your own ground floor." },
  r: { n: "Greenhouse", d: 3, hp: 38, cd: 44, atk: 6, aim: "flat", s: l => `Grows every day you keep it: ${pick(l, 8, 12, 18)} health and ${pick(l, 1, 2, 3)} damage for good.` },
  y: { n: "Gym", d: 3, hp: 60, cd: 0, atk: 0, s: l => `Every room above it gets ${pick(l, 24, 42, 70)} more health.` },
  v: { n: "Piggy bank", d: 5, hp: 62, cd: 0, atk: 0, s: l => `${pick(l, "1 extra coin", "2 extra coins", "4 extra coins")} every day.` },
  i: { n: "Library", d: 5, hp: 42, cd: 80, atk: 0, s: l => `Whispers a plan: a room beside it acts at once${pick(l, "", ", and the next one too", ", and so do all the others")}.` },
  a: { n: "Laboratory", d: 5, hp: 44, cd: 48, atk: 7, aim: "floor", s: () => "Acid runs over the whole floor across from it." },
  c: { n: "Clock room", d: 5, hp: 46, cd: 0, atk: 0, s: l => `The other house is ${pick(l, 12, 20, 32)}% slower.` },
  h: { n: "Haunted room", d: 5, hp: 40, cd: 0, atk: 54, s: l => `When it breaks, the ghost hits their strongest room for ${hit(54, l)}.` },
  o: { n: "Trampoline", d: 5, hp: 85, cd: 0, atk: 0, s: l => `Sends ${pick(l, 40, 60, 90)}% of every hit it takes back to where it came from.` },
  x: { n: "Cannon", d: 7, hp: 55, cd: 100, atk: 60, aim: "lob", s: () => "Fires at the roof. Only when nothing is on top of it." },
  f: { n: "Dragon den", d: 7, hp: 70, cd: 40, atk: 8, aim: "flat", s: l => `Breathes fire: the room burns for ${pick(l, 4, 7, 12)} a second, 3 seconds long.` },
  w: { n: "Grandma's room", d: 7, hp: 50, cd: 0, atk: 0, s: l => `Knits ${pick(l, "one broken room", "2 broken rooms", "4 broken rooms")} beside her back together at half health.` },
  z: { n: "Closet", d: 7, hp: 48, cd: 110, atk: 0, s: l => `There's a black hole in it. Swallows a room with less than ${pick(l, 45, 80, 140)} health.` },
  q: { n: "Throne room", d: 7, hp: 75, cd: 0, atk: 0, s: l => `The whole house gets ${pick(l, 13, 22, 36)}% more health and damage.` }
};
const KEYS = Object.keys(ROOMS), floors = day => (day < 3 ? 2 : day < 5 ? 3 : day < 8 ? 4 : 5), slots = day => (day < 4 ? 4 : 5);
const room = (k, l = 1, g = 0) => ({ k, l, g }), empty = () => [[], [], []], copy = h => h.map(c => c.map(r => ({ ...r }))), count = h => h[0].length + h[1].length + h[2].length;
const stats = r => { const R = ROOMS[r.k], g = r.k === "r" ? r.g : 0; return { hp: lv(R.hp, r.l) + g * pick(r.l, 8, 12, 18), atk: R.atk ? hit(R.atk, r.l) + g * pick(r.l, 1, 2, 3) : 0, cd: R.cd }; };

// ===== houses as text: "k1b2-s1-r2_5" =====
const write = h => h.map(c => c.map(r => r.k + r.l + (r.g ? "_" + r.g : "")).join("")).join("-");
function read(t, day) { // null when it isn't a house somebody could really have on that day
  if (typeof t !== "string" || t.length > 240) return null; const cols = t.split("-"); if (cols.length !== 3) return null; const h = empty(); let worth = 0;
  for (let i = 0; i < 3; i++) { const m = cols[i].match(/[a-z][1-3](_\d{1,2})?/g) || []; if (m.join("") !== cols[i] || m.length > floors(day)) return null; for (const q of m) { const k = q[0], l = +q[1], g = q.length > 2 ? +q.slice(3) : 0; if (!ROOMS[k] || ROOMS[k].d > day || (g && k !== "r") || g > day) return null; worth += [0, 1, 2, 4][l]; h[i].push(room(k, l, g)); } }
  return count(h) && worth * PRICE <= day * (COINS + 5) + 6 ? h : null;
}

// ===== a fight =====
class Fight {
  constructor(a, b, seed) {
    this.r = rng(seed); this.t = 0; this.over = false; this.win = -1; this.air = []; this.log = []; this.id = 0;
    this.side = [a, b].map((h, s) => { const S = { s, cols: [[], [], []], dead: [], dmg: {} }; h.forEach((c, x) => c.forEach((r, y) => { const q = stats(r); S.cols[x].push({ id: this.id++, s, k: r.k, l: r.l, x, y, hp: q.hp, max: q.hp, atk: q.atk, cd: q.cd, p: 0, sh: 0, stun: 0, burn: 0, bt: 0, n: 0, used: 0, dealt: 0 }); })); return S; });
    for (const S of this.side) { // what counts once, at the start
      let more = 0; for (const r of this.all(S)) if (r.k === "q") more += pick(r.l, 13, 22, 36); for (const c of S.cols) { let up = 0; for (const r of c) { r.max += up; if (r.k === "y") up += pick(r.l, 24, 42, 70); r.max = Math.round(r.max * (100 + more) / 100); r.hp = r.max; r.atk = Math.round(r.atk * (100 + more) / 100); } }
    }
    this.lay();
  }
  all(S) { return [...S.cols[0], ...S.cols[1], ...S.cols[2]]; }
  beside(r) { const C = this.side[r.s].cols, a = []; if (C[r.x][r.y + 1]) a.push(C[r.x][r.y + 1]); if (r.y && C[r.x][r.y - 1]) a.push(C[r.x][r.y - 1]); if (r.x && C[r.x - 1][r.y]) a.push(C[r.x - 1][r.y]); if (r.x < 2 && C[r.x + 1][r.y]) a.push(C[r.x + 1][r.y]); return a; }
  lay() { // after anything moved: who speeds up whom
    const slow = this.side.map(S => Math.min(60, this.all(S).reduce((n, r) => n + (r.k === "c" ? pick(r.l, 12, 20, 32) : 0), 0)));
    for (const S of this.side) for (const c of S.cols) c.forEach((r, y) => { r.y = y; r.top = y === c.length - 1; });
    for (const S of this.side) for (const r of this.all(S)) { let sp = 100, up = 0; for (const q of this.beside(r)) { if (q.k === "b") sp += pick(q.l, 25, 40, 60); if (q.k === "u") up += pick(q.l, 4, 7, 12); if (r.k === "k" && q.k === "k") up += pick(r.l, 2, 4, 6); } if (r.k === "e" && r.top) sp += 100; r.sp = Math.max(20, Math.round(sp * (100 - slow[1 - S.s]) / 100)); r.up = r.atk ? up : 0; r.idle = !r.cd || (r.k === "g" && r.y > 0) || (r.k === "x" && !r.top); }
  }
  say(e, r, o) { this.log.push({ e, t: this.t, s: r ? r.s : -1, id: r ? r.id : -1, ...o }); }
  front(S, y) { for (let x = 2; x >= 0; x--) if (S.cols[x][y]) return S.cols[x][y]; for (let x = 2; x >= 0; x--) { const c = S.cols[x]; if (c.length) return c[c.length - 1]; } return null; }
  roof(S) { const c = S.cols.filter(c => c.length); return c.length ? (q => q[q.length - 1])(c[Math.floor(this.r() * c.length)]) : null; }
  weak(S) { return this.all(S).reduce((a, r) => (!a || r.hp + r.sh < a.hp + a.sh ? r : a), null); }
  shoot(r, to, n, fly, look) { if (!to) return; this.air.push({ from: r, to, n, at: this.t + fly, look }); this.say("shot", r, { to: to.id, fly, look, n }); }
  hurt(q, n, from, look) {
    if (q.hp <= 0 || n <= 0) return; const soak = Math.min(q.sh, n); q.sh -= soak; const real = n - soak; q.hp -= real; if (from) from.dealt += n; this.say("hit", q, { n, soak, look, from: from ? from.id : -1 });
    if (q.k === "o" && from && look !== "bounce" && from.hp > 0) { const back = Math.floor(n * pick(q.l, 40, 60, 90) / 100); if (back) this.shoot(q, from, back, 8, "bounce"); }
  }
  act(r) { // everybody gets angrier the longer it takes: after 10 seconds every shot hurts more and more
    const me = this.side[r.s], them = this.side[1 - r.s], mad = 100 + Math.max(0, this.t - 200) / 4, n = Math.round((r.atk + r.up) * mad / 100), fly = { flat: 9, lob: 16, low: 12, sneaky: 14 }[ROOMS[r.k].aim]; this.say("act", r);
    switch (r.k) {
      case "k": case "r": this.shoot(r, this.front(them, r.y), n, fly, r.k); break; case "f": this.shoot(r, this.front(them, r.y), n, fly, "f"); break; case "x": this.shoot(r, this.roof(them), n, fly, "x"); break;
      case "m": this.shoot(r, this.roof(them), n + r.n, fly, "m"); r.n += pick(r.l, 1, 2, 3); break; case "p": for (let i = 0; i < (r.top ? 4 : 2); i++) this.shoot(r, this.roof(them), n, fly + i * 3, "p"); break;
      case "d": this.shoot(r, this.front(them, 0), n, fly, "d"); break; case "g": this.shoot(r, this.front(them, 0), n, fly + 4, "g"); break; case "e": this.shoot(r, this.weak(them), n, fly, "e"); break;
      case "a": { const y = this.front(them, r.y); if (y) for (let x = 2; x >= 0; x--) if (them.cols[x][y.y]) this.shoot(r, them.cols[x][y.y], n, 9 + (2 - x) * 3, "a"); break; }
      case "t": for (const q of this.beside(r)) if (q.hp < q.max) { const v = Math.min(q.max - q.hp, lv(7, r.l)); q.hp += v; this.say("heal", q, { n: v, from: r.id }); } break;
      case "l": for (const q of [r, ...this.beside(r)]) { q.sh = Math.min(lv(27, r.l), q.sh + lv(9, r.l)); this.say("wrap", q, { from: r.id }); } break;
      case "n": { const q = this.front(them, r.y); if (q) { q.stun = Math.max(q.stun, pick(r.l, 36, 52, 72)); this.say("stun", q, { from: r.id, n: q.stun }); } break; }
      case "i": { const a = this.beside(r).filter(q => !q.idle && q.k !== "i" && !q.stun); for (let i = 0; i < Math.min(a.length, pick(r.l, 1, 2, 4)); i++) { const q = a[(r.n + i) % a.length]; this.say("idea", q, { from: r.id }); this.act(q); } r.n++; break; }
      case "z": { const q = this.weak(them); if (q && q.hp + q.sh < pick(r.l, 45, 80, 140)) { r.dealt += q.hp; q.sh = 0; q.hp = 0; q.gone = true; this.say("eat", q, { from: r.id }); } else r.p = r.cd * 60; break; }
    }
  }
  step() { // one twentieth of a second
    if (this.over) return this.log; this.t++; const now = this.air.filter(a => a.at <= this.t); if (now.length) { this.air = this.air.filter(a => a.at > this.t); for (const a of now) { this.hurt(a.to, a.n, a.from, a.look); if (a.look === "f" && a.to.hp > 0) { a.to.burn = pick(a.from.l, 4, 7, 12); a.to.bt = 60; a.to.by = a.from; } } }
    const first = this.t & 1; for (const s of [first, 1 - first]) for (const r of this.all(this.side[s])) {
      if (r.hp <= 0) continue; if (r.bt) { r.bt--; if (r.bt % 20 === 0) this.hurt(r, r.burn, r.by, "burn"); } if (r.stun) { r.stun--; continue; } if (r.idle) continue; r.p += r.sp; if (r.p >= r.cd * 100) { r.p -= r.cd * 100; this.act(r); } }
    if (this.t >= 700 && this.t % 20 === 0) { const n = Math.ceil(Math.pow((this.t - 680) / 20, 1.5) * 1.5); if (this.t === 700) this.say("storm"); for (const S of this.side) for (const r of this.all(S)) this.hurt(r, n, null, "storm"); }
    this.bury(); const left = this.side.map(S => count(S.cols)); if (!left[0] || !left[1]) { if (this.air.some(a => a.to.hp > 0) && (left[0] || left[1]) === 0) return this.log; this.over = true; this.win = left[0] ? 0 : left[1] ? 1 : -1; this.say("end"); }
    return this.log;
  }
  bury() {
    let moved = false; for (const S of this.side) for (const r of this.all(S)) if (r.hp <= 0) {
      const w = r.gone ? null : this.beside(r).find(q => q.k === "w" && q.hp > 0 && q.used < pick(q.l, 1, 2, 4)); if (w && r.k !== "w") { w.used++; r.hp = Math.ceil(r.max / 2); r.burn = r.bt = 0; this.say("knit", r, { from: w.id }); continue; }
      const c = S.cols[r.x], y = c.indexOf(r); c.splice(y, 1); S.dead.push(r); moved = true; this.say("die", r, { x: r.x, y, drop: c.length > y }); if (r.k === "h") { const q = this.all(this.side[1 - r.s]).reduce((a, b) => (!a || b.hp > a.hp ? b : a), null); this.shoot(r, q, r.atk, 14, "h"); }
    } if (moved) { this.lay(); }
  }
  run() { while (!this.over) this.step(); return this; }
}
const fight = (a, b, seed) => new Fight(a, b, seed).run();

// ===== a run: shop, coins, days =====
const fresh = (seed, o) => ({ seed, day: 1, wins: 0, hearts: HEARTS, coins: COINS, house: empty(), shop: [], hold: [], rolls: 0, hist: [], ...o });
function roll(R, keep) { // fills the shop; rooms on hold stay
  const n = slots(R.day), r = rng(mixSeed(R.seed, R.day, R.rolls, 77)), pool = KEYS.filter(k => ROOMS[k].d <= R.day), old = R.shop.filter((q, i) => q && R.hold[i]); R.shop = Array.from({ length: n }, (_, i) => old[i] || { k: pool[Math.floor(r() * pool.length)] }); R.hold = R.shop.map((_, i) => i < old.length); return R;
}
function morning(R) { R.coins = COINS; for (const c of R.house) for (const r of c) { if (r.k === "v") R.coins += pick(r.l, 1, 2, 4); if (r.k === "r" && R.day > 1) r.g = Math.min(R.day, r.g + 1); } R.rolls = 0; return roll(R); }
const same = (a, b) => a && b && a.k === b.k && a.l === b.l && a.l < 3, join = (a, b) => room(a.k, a.l + 1, Math.max(a.g, b.g));
const worth = r => [0, 1, 3, 6][r.l];
// moves; each returns true when it was allowed
const M = {
  buy(R, i, x, y) { const q = R.shop[i], c = R.house[x]; if (!q || R.coins < PRICE || !c) return false; const at = c[y], fresh1 = room(q.k); if (at) { if (!same(at, fresh1)) return false; c[y] = join(at, fresh1); } else { if (c.length >= floors(R.day)) return false; c.push(fresh1); } R.coins -= PRICE; R.shop[i] = null; R.hold[i] = false; return true; },
  move(R, x, y, X, Y) { const a = R.house[x] && R.house[x][y], c = R.house[X]; if (!a || !c || (x === X && y === Y)) return false; const b = c[Y]; if (b) { if (same(a, b)) { c[Y] = join(b, a); R.house[x].splice(y, 1); return true; } c[Y] = a; R.house[x][y] = b; return true; } if (x !== X && c.length >= floors(R.day)) return false; R.house[x].splice(y, 1); c.push(a); return true; },
  sell(R, x, y) { const a = R.house[x] && R.house[x][y]; if (!a) return false; R.house[x].splice(y, 1); R.coins += worth(a); return true; },
  hold(R, i) { if (!R.shop[i]) return false; R.hold[i] = !R.hold[i]; return true; },
  reroll(R) { if (R.coins < 1) return false; R.coins--; R.rolls++; roll(R); return true; }
};
function night(R, won, draw) { R.hist.push(won ? 1 : draw ? 0 : -1); if (won) R.wins++; else if (!draw) R.hearts--; if (R.wins >= GOAL || R.hearts <= 0 || R.day >= LAST) R.done = true; else { R.day++; morning(R); } return R; }

// ===== houses for days when nobody else's is around: a simple player builds one, day by day =====
const TASTE = ["kbuk", "srgy", "mpex", "tlos", "adbf", "hzwc", "reiu", "gdyq"];
function plan(R, r, like) { // one evening of shopping
  for (let guard = 0; guard < 30; guard++) {
    let best = null; R.shop.forEach((q, i) => { if (!q) return; const nw = room(q.k); R.house.forEach((c, x) => { c.forEach((h, y) => { if (same(h, nw)) { const v = 9 + r(); if (!best || v > best.v) best = { v, i, x, y }; } }); if (c.length < floors(R.day)) { const front = "syokd".includes(q.k) ? x : 2 - x, v = 3 + (like.includes(q.k) ? 3 : 0) + ROOMS[q.k].d * .25 + front * .4 - c.length * .5 + r() * 2 + (q.k === "g" && c.length ? -5 : 0); if (!best || v > best.v) best = { v, i, x, y: 9 }; } }); });
    if (best && R.coins >= PRICE && M.buy(R, best.i, best.x, best.y)) { pairs(R); continue; }
    if (R.coins >= PRICE && count(R.house) >= 3 * floors(R.day)) { let w = null; R.house.forEach((c, x) => c.forEach((q, y) => { const v = q.l * 5 + (like.includes(q.k) ? 3 : 0) + ROOMS[q.k].d * .3 + r(); if (!w || v < w.v) w = { v, x, y, q }; })); if (w && w.q.l === 1 && w.v < 8.5 && r() < .7) { M.sell(R, w.x, w.y); continue; } }
    if (R.coins >= 1 && (R.coins >= PRICE + 1 || r() < .5)) { M.reroll(R); continue; } break;
  }
}
function pairs(R) { for (let x = 0; x < 3; x++) for (let y = 0; y < R.house[x].length; y++) for (let X = 0; X < 3; X++) for (let Y = 0; Y < R.house[X].length; Y++) if ((x !== X || y !== Y) && same(R.house[x][y], R.house[X][Y])) { M.move(R, x, y, X, Y); return pairs(R); } }
function neighbor(day, seed, skill = 1) { const r = rng(mixSeed(seed, 5)), R = morning(fresh(mixSeed(seed, 9))), like = TASTE[Math.floor(r() * TASTE.length)] + (r() < .5 ? TASTE[Math.floor(r() * TASTE.length)] : ""); for (let d = 1; ; d++) { if (r() < skill) plan(R, r, like); else { R.coins = Math.min(R.coins, 6); plan(R, r, like); } if (d >= day) return R.house; R.day++; morning(R); } }
const A1 = ["Crooked", "Grumpy", "Tilted", "Screaming", "Damp", "Suspicious", "Wobbly", "Upside-down", "Sticky", "Haunted", "Lopsided", "Loud", "Rusty", "Nosy", "Borrowed", "Forgotten"], A2 = ["Manor", "Bungalow", "Shack", "Villa", "Cottage", "Tower", "Duplex", "Lodge", "Attic", "Hut", "Mansion", "Barn"];
const title = seed => { const r = rng(mixSeed(seed, 3)); return `The ${A1[Math.floor(r() * A1.length)]} ${A2[Math.floor(r() * A2.length)]}`; };
return { VER, TPS, HEARTS, GOAL, COINS, PRICE, LAST, ROOMS, KEYS, floors, slots, room, empty, copy, count, stats, write, read, Fight, fight, fresh, roll, morning, night, M, same, worth, neighbor, plan, pairs, title, rng, mixSeed, lv };
})();
