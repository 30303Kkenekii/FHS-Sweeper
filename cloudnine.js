// The sudoku part of Cloud Nine: boards, a solver that thinks like a person (it grades puzzles and explains hints), puzzles that can always be solved
// with logic, foggy boards, and the race bot. No drawing, no network. The same seed gives the same puzzle on every screen: raise VER when that changes.
window.C9 = (function () {
"use strict";
const VER = 5;
const rng = s => { let a = (s ^ 0x5bd1e995) >>> 0; return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
const shuffle = (a, r) => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const bits = m => { let n = 0; while (m) { m &= m - 1; n++; } return n; }, low = m => 31 - Math.clz32(m & -m), list = m => { const a = []; while (m) { a.push(low(m)); m &= m - 1; } return a; };

// ===== shapes: 9x9 with 3x3 boxes, 6x6 with 3 wide 2 high, 4x4 with 2x2 =====
const SHAPE = {};
for (const [n, bw, bh] of [[9, 3, 3], [6, 3, 2], [4, 2, 2]]) {
  const S = SHAPE[n] = { n, bw, bh, N: n * n, full: ((1 << n) - 1) << 1, units: [], names: [], of: [], peers: [] }, box = (x, y) => Math.floor(y / bh) * (n / bw) + Math.floor(x / bw);
  const rows = [], cols = [], boxes = []; for (let i = 0; i < n; i++) { rows.push([]); cols.push([]); boxes.push([]); }
  for (let i = 0; i < S.N; i++) { const x = i % n, y = Math.floor(i / n); rows[y].push(i); cols[x].push(i); boxes[box(x, y)].push(i); S.of[i] = [y, n + x, 2 * n + box(x, y)]; }
  S.units = [...rows, ...cols, ...boxes]; S.names = [...rows.map(() => "row"), ...cols.map(() => "column"), ...boxes.map(() => "box")];
  for (let i = 0; i < S.N; i++) S.peers[i] = [...new Set(S.of[i].flatMap(u => S.units[u]))].filter(j => j !== i);
}

// ===== counting solutions (stops at 2) =====
function count(S, g, max = 2) {
  const used = new Int32Array(3 * S.n), b = Uint8Array.from(g); let found = 0;
  for (let i = 0; i < S.N; i++) if (b[i]) for (const u of S.of[i]) { if (used[u] & (1 << b[i])) return 0; used[u] |= 1 << b[i]; }
  (function go() {
    let at = -1, best = 99, m = 0;
    for (let i = 0; i < S.N; i++) if (!b[i]) { const c = S.full & ~(used[S.of[i][0]] | used[S.of[i][1]] | used[S.of[i][2]]), k = bits(c); if (k < best) { best = k; at = i; m = c; if (k < 2) break; } }
    if (at < 0) { found++; return; } if (!best) return;
    for (const d of list(m)) { b[at] = d; for (const u of S.of[at]) used[u] |= 1 << d; go(); b[at] = 0; for (const u of S.of[at]) used[u] &= ~(1 << d); if (found >= max) return; }
  })();
  return found;
}
function solved(S, r) {
  const b = new Uint8Array(S.N), used = new Int32Array(3 * S.n);
  (function go() {
    let at = -1, best = 99, m = 0;
    for (let i = 0; i < S.N; i++) if (!b[i]) { const c = S.full & ~(used[S.of[i][0]] | used[S.of[i][1]] | used[S.of[i][2]]), k = bits(c); if (k < best) { best = k; at = i; m = c; } }
    if (at < 0) return true; if (!best) return false;
    for (const d of shuffle(list(m), r)) { b[at] = d; for (const u of S.of[at]) used[u] |= 1 << d; if (go()) return true; b[at] = 0; for (const u of S.of[at]) used[u] &= ~(1 << d); }
    return false;
  })();
  return b;
}

// ===== thinking like a person =====
// one step from the board g and its candidates c: { t technique, at + d a number to write, or cut: [[cell, mask]] candidates that go away, why: cells to show, say }
const NAMES = { box: "Only spot in a box", line: "Only spot in a line", one: "Only one number fits", lock: "Locked in a line", pair: "A pair", hpair: "A hidden pair", trio: "A trio", wing: "X-wing", ywing: "Y-wing", air: "Follow the wind" };
const LEVEL = { box: 1, line: 2, one: 2, air: 2, lock: 3, pair: 3, hpair: 4, trio: 4, wing: 4, ywing: 4 };
function marks(S, g) { const c = new Int32Array(S.N); for (let i = 0; i < S.N; i++) { if (g[i]) continue; let m = S.full; for (const j of S.peers[i]) if (g[j]) m &= ~(1 << g[j]); c[i] = m; } return c; }
function step(S, g, c, max = 4, air = null) { // air: winds, lists of cells whose numbers only go up
  const cut = (cells, mask) => cells.filter(i => c[i] & mask).map(i => [i, mask]);
  for (const boxes of [1, 0]) for (let u = boxes ? 2 * S.n : 0; u < (boxes ? 3 * S.n : 2 * S.n); u++) for (let d = 1; d <= S.n; d++) { let at = -1, k = 0; for (const i of S.units[u]) { if (g[i] === d) { k = 9; break; } if (c[i] & (1 << d)) { k++; at = i; } } if (k === 1) return { t: boxes ? "box" : "line", at, d, why: S.units[u], say: `This is the only spot left for a ${d} in this ${S.names[u]}.` }; }
  for (let i = 0; i < S.N; i++) if (!g[i] && bits(c[i]) === 1) return { t: "one", at: i, d: low(c[i]), why: S.peers[i].filter(j => g[j]), say: `Every other number is already in its row, column or box. Only ${low(c[i])} fits.` };
  if (air) for (const w of air) { // along a wind every number is higher than the one before it
    const lo = i => (g[i] ? g[i] : low(c[i])), hi = i => (g[i] ? g[i] : 31 - Math.clz32(c[i])), q = []; let k = 0;
    for (const i of w) { const m = c[i] & ((1 << (k + 1)) - 1); if (!g[i] && m) q.push([i, m]); k = Math.max(k + 1, g[i] || !c[i] ? lo(i) : low(c[i] & ~m) > 0 && c[i] & ~m ? low(c[i] & ~m) : k + 1); }
    if (q.length) return { t: "air", cut: q, why: w, say: `Numbers climb along this wind. So the cells further along can't be as low as ${31 - Math.clz32(q[0][1])}.` };
    k = S.n + 1; for (const i of [...w].reverse()) { const m = c[i] & ~((1 << k) - 1); if (!g[i] && m) q.push([i, m]); const rest = c[i] & ~m; k = Math.min(k - 1, g[i] || !c[i] ? hi(i) : rest ? 31 - Math.clz32(rest) : k - 1); }
    if (q.length) return { t: "air", cut: q, why: w, say: `Numbers climb along this wind, and there has to be room for the ones after it. So these cells can't be as high as ${low(q[0][1])}.` };
  }
  if (max < 3) return null;
  for (let u = 0; u < S.units.length; u++) for (let d = 1; d <= S.n; d++) { // all spots for d in this unit share another unit
    const at = S.units[u].filter(i => c[i] & (1 << d)); if (at.length < 2 || at.length > 3) continue;
    for (const v of S.of[at[0]]) { if (v === u || !at.every(i => S.of[i].includes(v))) continue; const q = cut(S.units[v].filter(i => !at.includes(i)), 1 << d); if (q.length) return { t: "lock", cut: q, why: at, say: `In this ${S.names[u]}, the ${d} has to be in one of these cells. So it can't be anywhere else in their ${S.names[v]}.` }; }
  }
  for (let u = 0; u < S.units.length; u++) { const two = S.units[u].filter(i => bits(c[i]) === 2); for (let a = 0; a < two.length; a++) for (let b = a + 1; b < two.length; b++) if (c[two[a]] === c[two[b]]) { const q = cut(S.units[u].filter(i => i !== two[a] && i !== two[b]), c[two[a]]); if (q.length) return { t: "pair", cut: q, why: [two[a], two[b]], say: `These two cells can only be ${list(c[two[a]]).join(" and ")}. So nothing else in the ${S.names[u]} can be.` }; } }
  if (max < 4) return null;
  for (let u = 0; u < S.units.length; u++) { const where = {}; for (let d = 1; d <= S.n; d++) { const at = S.units[u].filter(i => c[i] & (1 << d)); if (at.length === 2) (where[at.join()] = where[at.join()] || []).push(d); } for (const k in where) if (where[k].length === 2) { const at = k.split(",").map(Number), keep = where[k].reduce((m, d) => m | (1 << d), 0), q = at.filter(i => c[i] & ~keep).map(i => [i, S.full & ~keep]); if (q.length) return { t: "hpair", cut: q, why: at, say: `In this ${S.names[u]}, ${where[k].join(" and ")} only fit in these two cells. So nothing else goes there.` }; } }
  for (let u = 0; u < S.units.length; u++) { const few = S.units[u].filter(i => c[i] && bits(c[i]) <= 3); for (let a = 0; a < few.length; a++) for (let b = a + 1; b < few.length; b++) for (let e = b + 1; e < few.length; e++) { const m = c[few[a]] | c[few[b]] | c[few[e]]; if (bits(m) !== 3) continue; const at = [few[a], few[b], few[e]], q = cut(S.units[u].filter(i => !at.includes(i)), m); if (q.length) return { t: "trio", cut: q, why: at, say: `These three cells share ${list(m).join(", ")}. So those numbers can't be anywhere else in the ${S.names[u]}.` }; } }
  for (const [from, to] of [[0, S.n], [S.n, 0]]) for (let d = 1; d <= S.n; d++) { const seen = {}; for (let k = 0; k < S.n; k++) { const at = S.units[from + k].filter(i => c[i] & (1 << d)); if (at.length !== 2) continue; const cross = at.map(i => S.of[i][to ? 1 : 0]).join(); if (seen[cross]) { const all = [...seen[cross], ...at], q = cut(cross.split(",").flatMap(v => S.units[+v]).filter(i => !all.includes(i)), 1 << d); if (q.length) return { t: "wing", cut: q, why: all, say: `The ${d}s in these two ${from ? "columns" : "rows"} line up in a rectangle. Whichever way they go, no other ${d} fits in those ${from ? "rows" : "columns"}.` }; } else seen[cross] = at; } }
  for (let p = 0; p < S.N; p++) { if (bits(c[p]) !== 2) continue; const [x, y] = list(c[p]), arms = S.peers[p].filter(i => bits(c[i]) === 2 && bits(c[i] & c[p]) === 1); for (const a of arms) for (const b of arms) { const z = c[a] & c[b]; if (a >= b || c[a] === c[b] || bits(z) !== 1 || z & c[p] || !((c[a] | c[b]) & (1 << x)) || !((c[a] | c[b]) & (1 << y))) continue; const q = cut(S.peers[a].filter(i => S.peers[b].includes(i) && i !== p), z); if (q.length) return { t: "ywing", cut: q, why: [p, a, b], say: `Whatever goes in the middle cell, one of the other two becomes ${low(z)}. So a cell that sees both of them can't be ${low(z)}.` }; } }
  return null;
}
function apply(S, g, c, s) { if (s.cut) { for (const [i, m] of s.cut) c[i] &= ~m; } else { g[s.at] = s.d; c[s.at] = 0; for (const j of S.peers[s.at]) c[j] &= ~(1 << s.d); } }
function grade(S, puz, max = 4, air = null) { const g = Uint8Array.from(puz), c = marks(S, g); let top = 0, hard = 0, left = g.filter(v => !v).length; while (left) { const s = step(S, g, c, max, air); if (!s) return null; const l = LEVEL[s.t]; if (l > top) top = l; if (l > 2) hard++; apply(S, g, c, s); if (!s.cut) left--; } return { top, hard }; }
// the next number a person could write, and how to see it
function hint(n, g, air) { // in the fog, g only has what you can see
  const S = SHAPE[n], b = Uint8Array.from(g), c = marks(S, b); let first = null;
  for (let k = 0; k < 60; k++) { const s = step(S, b, c, 4, air); if (!s) return null; if (!s.cut) return { ...s, name: NAMES[(first || s).t], first }; first = first || s; apply(S, b, c, s); }
  return null;
}

// ===== puzzles =====
// level 1 easy, 2 medium, 3 hard, 4 expert. The number of tries is fixed, so a seed always ends at the same puzzle
const AIM = { 1: { top: 2, left: 41 }, 2: { top: 2, left: 31 }, 3: { top: 3, left: 26 }, 4: { top: 4, left: 23 } };
function make(seed, level, n = 9) {
  const S = SHAPE[n], r = rng(seed), want = n === 9 ? AIM[level] : { top: 2, left: n === 6 ? [0, 17, 13, 11, 9][level] : 6 }; let best = null;
  for (let t = 0; t < 120; t++) {
    const sol = solved(S, r), g = Uint8Array.from(sol); let left = S.N;
    for (const i of shuffle([...Array(S.N).keys()], r)) { // take numbers away in opposite pairs, while there is still only one answer
      if (left <= want.left) break; const j = S.N - 1 - i; if (!g[i]) continue; const a = g[i], b = g[j]; g[i] = 0; g[j] = 0; if (count(S, g) === 1 && (want.top > 2 || grade(S, g, 2))) left -= b && i !== j ? 2 : 1; else { g[i] = a; g[j] = b; } }
    const q = grade(S, g, want.top); if (!q) continue; const p = { n, level, puz: Array.from(g), sol: Array.from(sol), left, ...q };
    if (want.top < 3 || q.top === want.top) return p; if (!best || q.top > best.top) best = p;
  }
  return best || make(seed + 1, Math.max(1, level - 1), n);
}

// ===== fog: clouds cover the board, and every right number blows them away around it =====
const near = (S, i) => { const x = i % S.n, y = Math.floor(i / S.n), a = []; for (let dy = -1; dy < 2; dy++) for (let dx = -1; dx < 2; dx++) if (x + dx >= 0 && y + dy >= 0 && x + dx < S.n && y + dy < S.n) a.push(i + dx + dy * S.n); return a; };
function fog(seed, level = 1) {
  const S = SHAPE[9], r = rng(seed ^ 0x2f0f), base = make(seed, 1), N = S.N, open = new Uint8Array(N);
  const clear = (o, i) => { for (const j of near(S, i)) o[j] = 1; };
  // play it through with only what you can see; when that gets stuck, one more spot starts clear
  const play = () => { const o = Uint8Array.from(open), g = new Uint8Array(N); let fresh = true, c = null; for (;;) { if (fresh) { for (let i = 0; i < N; i++) if (o[i] && base.puz[i]) g[i] = base.puz[i]; c = marks(S, g); fresh = false; } const s = step(S, g, c, level === 1 ? 2 : 4); if (!s) break; apply(S, g, c, s); if (!s.cut) { clear(o, s.at); fresh = true; } } return { done: g.every(v => v), o, n: g.filter(v => v).length }; };
  clear(open, 40); let q = play();
  for (let k = 0; k < 40 && !q.done; k++) { const shut = [...Array(N).keys()].filter(i => !q.o[i]), pool = shut.length ? shut : [...Array(N).keys()].filter(i => !open[i]); let pick = pool[0], most = -1; for (let t = 0; t < (level === 1 ? 4 : 30); t++) { const i = pool[Math.floor(r() * pool.length)], was = Uint8Array.from(open); clear(open, i); const p = play(); if (p.n > most) { most = p.n; pick = i; } open.set(was); } clear(open, pick); q = play(); }
  // take back clear spots that turned out not to be needed, so there's as much fog as possible
  for (const i of shuffle([...Array(N).keys()].filter(i => open[i] && !near(S, 40).includes(i)), r)) { open[i] = 0; if (level === 1 && open.filter(v => v).length < 30 || !play().done) open[i] = 1; }
  return { ...base, open: Array.from(open) };
}

// ===== updraft: winds blow over the board, and numbers only go up along them. That says a lot, so far fewer numbers are given =====
const WIND = { 1: { max: 2, left: 24, n: 9, len: 4 }, 2: { max: 3, left: 14, n: 9, len: 5 }, 3: { max: 4, left: 6, n: 7, len: 6 } };
function updraft(seed, level = 1) {
  const S = SHAPE[9], r = rng(seed ^ 0x71d5), want = WIND[level]; let best = null;
  for (let t = 0; t < (level > 2 ? 9 : 6); t++) {
    const sol = solved(S, r), used = new Uint8Array(S.N), air = [], links = new Set();
    for (const i of shuffle([...Array(S.N).keys()], r)) { // a wind starts at a low number and walks to higher ones next to it
      if (air.length >= want.n || used[i] || sol[i] > 4) continue; const w = [i], len = 3 + Math.floor(r() * (want.len - 2)); used[i] = 1;
      while (w.length < len) { const a = w[w.length - 1], ax = a % 9, ay = Math.floor(a / 9), go = near(S, a).filter(j => !used[j] && sol[j] > sol[a] && sol[j] - sol[a] < 5 && !links.has([ax + j % 9, ay + Math.floor(j / 9)].join())); if (!go.length) break; const j = go[Math.floor(r() * go.length)]; links.add([ax + j % 9, ay + Math.floor(j / 9)].join()); used[j] = 1; w.push(j); } // two winds never cross
      if (w.length < 3) { for (const j of w) used[j] = 0; } else air.push(w);
    }
    const g = Uint8Array.from(sol); let left = S.N; if (!grade(S, g, 1, air)) continue;
    for (const i of shuffle([...Array(S.N).keys()], r)) { if (left <= want.left) break; const j = S.N - 1 - i; if (!g[i]) continue; const a = g[i], b = g[j]; g[i] = g[j] = 0; if (grade(S, g, want.max, air)) left -= b && i !== j ? 2 : 1; else { g[i] = a; g[j] = b; } }
    const p = { n: 9, level, puz: Array.from(g), sol: Array.from(sol), left, air, ...grade(S, g, want.max, air) }; p.f = (level > 1 ? Math.min(12, p.hard) * level : 0) - left; if (!best || p.f > best.f) best = p; if (left <= want.left + 2 && p.top >= want.max) break;
  }
  return best || updraft(seed + 1, level);
}

// ===== the race: small boards, one after the other. Everyone gets the same ones =====
const RACE = 2, race = seed => [make(seed, 1, 6), make(seed + 101, 3, 6)];
const raceTotal = boards => boards.reduce((s, b) => s + b.puz.filter(v => !v).length, 0);
// the bot fills cells at its own pace: when it writes its k-th number (milliseconds from the start)
const PACE = [0, 5200, 3300, 2100];
function bot(seed, level, total) { const r = rng(seed ^ 0xb07), at = []; let t = 2200; for (let k = 0; k < total; k++) { t += PACE[level] * (.45 + r() * 1.1) * (1.35 - .7 * (k % 20) / 20); at.push(Math.round(t)); } return at; }

return { VER, SHAPE, NAMES, LEVEL, RACE, rng, make, fog, updraft, near: (n, i) => near(SHAPE[n], i), hint, grade, count, marks, bits, list, race, raceTotal, bot };
})();
