// Judges a finished game of Boxed In: how likely the win was after every line, and how good each line was. No drawing, no network. Used by boxedin.html.
// Lines are numbered like in the game: horizontals first ((n+1)*n), then verticals. The end of a game (only chains left) is worked out with the known
// theory of dots and boxes (take everything, or leave the last two so the other one has to open the next chain). Before that, many quick random games
// are played out to that point, always with the same random numbers for every candidate, so candidates are compared fairly.
(function (root) {
"use strict";
const SURE = .85, chance = m => 1 / (1 + Math.exp(-SURE * m)); // a sure one-box lead still isn't 100%: people slip up
const B = {}; // per board size: which boxes a line touches, which lines a box has
function board(n) {
  if (B[n]) return B[n];
  const H = (n + 1) * n, L = 2 * H, LB = [], BL = Array.from({ length: n * n }, () => []);
  for (let l = 0; l < L; l++) {
    const out = []; if (l < H) { const r = Math.floor(l / n), c = l % n; if (r > 0) out.push((r - 1) * n + c); if (r < n) out.push(r * n + c); }
    else { const k = l - H, r = Math.floor(k / (n + 1)), c = k % (n + 1); if (c > 0) out.push(r * n + c - 1); if (c < n) out.push(r * n + c); }
    LB.push(out); for (const b of out) BL[b].push(l);
  }
  return B[n] = { n, L, LB, BL };
}
// ===== only chains and loops left, nothing to take: the margin for whoever has to open one =====
const memo = new Map();
function openV(ch, lo) { // sorted lengths
  if (!ch.length && !lo.length) return 0;
  const key = ch.join() + "|" + lo.join(); let v = memo.get(key); if (v !== undefined) return v; v = -1e9;
  const tryOne = (len, rest, back) => { const w = rest, take = len + w; let opp = take; if (back && len >= back / 2 + (back === 4 ? 1 : 0)) opp = Math.max(opp, len - back - w); if (-opp > v) v = -opp; };
  for (let i = 0; i < ch.length; i++) if (!i || ch[i] !== ch[i - 1]) tryOne(ch[i], openV([...ch.slice(0, i), ...ch.slice(i + 1)], lo), ch[i] > 2 ? 4 : 0); // a chain of 2 can be handed over in the middle, so nobody can leave it
  for (let i = 0; i < lo.length; i++) if (!i || lo[i] !== lo[i - 1]) tryOne(lo[i], openV(ch, [...lo.slice(0, i), ...lo.slice(i + 1)]), 8);
  if (memo.size > 200000) memo.clear(); memo.set(key, v); return v;
}
function chains(q, on, sd) { // the pieces of a position without safe lines
  const N = q.n * q.n, seen = new Uint8Array(N), id = new Int16Array(N).fill(-1), piece = [];
  for (let b = 0; b < N; b++) { if (sd[b] !== 2 || seen[b]) continue; // walk through boxes with two sides
    const k = piece.length, st = [b]; let len = 0, open = 0; seen[b] = 1;
    while (st.length) { const x = st.pop(); len++; id[x] = k; for (const l of q.BL[x]) if (!on[l]) { const y = q.LB[l].find(z => z !== x); if (y === undefined || sd[y] !== 2) open++; else if (!seen[y]) { seen[y] = 1; st.push(y); } } }
    piece.push({ len, loop: !open, up: k }); }
  const top = k => { while (piece[k].up !== k) k = piece[k].up; return k; };
  for (let b = 0; b < N; b++) if (sd[b] < 2) { // a crossing: its two longest arms make one chain together with it
    const arms = [...new Set(q.BL[b].filter(l => !on[l]).map(l => q.LB[l].find(z => z !== b)).filter(y => y !== undefined && id[y] >= 0).map(y => top(id[y])))].sort((a, c) => piece[c].len - piece[a].len);
    if (!arms.length) continue; piece[arms[0]].len++; piece[arms[0]].loop = false; if (arms.length > 1) { piece[arms[1]].up = arms[0]; piece[arms[0]].len += piece[arms[1]].len; }
  }
  const ch = [], lo = []; piece.forEach((p, k) => { if (p.up === k) (p.loop ? lo : ch).push(p.len); });
  return openV(ch.sort((a, b) => a - b), lo.sort((a, b) => a - b));
}
// ===== any position: the chance that whoever moves now wins. lead = their boxes minus the other's =====
function judge(q, on, sd, lead, games, seed) {
  const cache = new Map();
  const safeLine = l => { for (const b of q.LB[l]) if (sd[b] > 1) return false; return true; };
  const put = (l, d) => { on[l] = d > 0 ? 1 : 0; let made = 0; for (const b of q.LB[l]) { sd[b] += d; if (d > 0 && sd[b] === 4) made++; } return made; };
  function quiet(lead) { // nothing to take
    const safe = []; for (let l = 0; l < q.L; l++) if (!on[l] && safeLine(l)) safe.push(l);
    if (!safe.length) return chance(lead + chains(q, on, sd));
    let sum = 0, r = seed | 0; const did = [], rnd = () => { r = (r + 0x6D2B79F5) | 0; let t = Math.imul(r ^ (r >>> 15), 1 | r); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
    for (let g = 0; g < games; g++) {
      did.length = 0; const a = safe.slice(); let left = a.length;
      while (left) { const i = Math.floor(rnd() * left), l = a[i]; a[i] = a[--left]; if (safeLine(l)) { put(l, 1); did.push(l); } }
      const v = chains(q, on, sd); sum += did.length % 2 ? 1 - chance(-lead + v) : chance(lead + v);
      for (let i = did.length - 1; i >= 0; i--) put(did[i], -1);
    }
    return sum / games;
  }
  return (function go(lead, deals) {
    let take = -1; for (let l = 0; l < q.L && take < 0; l++) if (!on[l]) for (const b of q.LB[l]) if (sd[b] === 3) { take = l; break; }
    if (take < 0) return quiet(lead);
    const key = deals ? on.join("") + lead : ""; if (key && cache.has(key)) return cache.get(key);
    let best = 0;
    if (deals) { // the last few boxes in reach: also try leaving them
      const did = [], got = []; for (let t = take; t >= 0;) { put(t, 1); did.push(t); for (const b of q.LB[t]) if (sd[b] === 4) got.push(b); t = -1; if (got.length <= 4) for (let l = 0; l < q.L && t < 0; l++) if (!on[l]) for (const b of q.LB[l]) if (sd[b] === 3) { t = l; break; } }
      for (let i = did.length - 1; i >= 0; i--) put(did[i], -1);
      if (got.length === 2 || got.length === 4) for (const l of new Set(got.flatMap(b => q.BL[b]))) if (!on[l] && !q.LB[l].some(b => sd[b] === 3)) { put(l, 1); best = Math.max(best, 1 - go(-lead, false)); put(l, -1); }
    }
    const made = put(take, 1); best = Math.max(best, go(lead + made, deals)); put(take, -1);
    if (key) cache.set(key, best); return best;
  })(lead, true);
}
const setup = (n, log) => { const q = board(n), on = new Uint8Array(q.L), sd = new Uint8Array(n * n); for (const m of log) { on[m.l] = 1; for (const b of q.LB[m.l]) sd[b]++; } return { q, on, sd }; };
// the chance that player p0 wins after line l is drawn by p with this lead for p0
function after(s, l, p, lead, games, seed) {
  const { q, on, sd } = s; on[l] = 1; let made = 0; for (const b of q.LB[l]) if (++sd[b] === 4) made++;
  const mine = p === 0 ? lead + made : -lead + made, full = on.every(Boolean), next = full ? chance(mine * 9) : made ? judge(q, on, sd, mine, games, seed) : 1 - judge(q, on, sd, -mine, games, seed);
  on[l] = 0; for (const b of q.LB[l]) sd[b]--; return { v: p === 0 ? next : 1 - next, made };
}
// log: [{ l, p }] the lines in order. Calls back between moves so the page stays awake. Returns { w: [chance for player 0 before move i], moves: [{ l, p, made, loss, best, kind }], acc: [a, b] }
async function review(n, log, tell) {
  const w = [], moves = [], lead = [0, 0]; const fast = n > 5 ? 10 : 24, slow = n > 5 ? 70 : 220; let t = Date.now();
  for (let i = 0; i < log.length; i++) {
    const { l, p } = log[i], s = setup(n, log.slice(0, i)), d = lead[0] - lead[1], free = []; for (let k = 0; k < s.q.L; k++) if (!s.on[k]) free.push(k);
    const seed = i * 977 + 5, good = v => (p === 0 ? v : 1 - v); let list = free.map(k => ({ l: k, v: good(after(s, k, p, d, fast, seed).v) })).sort((a, b) => b.v - a.v);
    list = [...new Set([...list.slice(0, 3).map(x => x.l), l])].map(k => ({ l: k, v: good(after(s, k, p, d, slow, seed + 1).v) })).sort((a, b) => b.v - a.v);
    const own = list.find(x => x.l === l), made = after(s, l, p, d, 1, 1).made, loss = Math.max(0, list[0].v - own.v); // the more careful numbers decide
    if (!i) w.push(good(list[0].v) * .5 + .25); w.push(p === 0 ? own.v : 1 - own.v); lead[p] += made;
    moves.push({ l, p, made, loss, best: list[0].l, kind: loss >= .28 ? 3 : loss >= .15 ? 2 : loss >= .08 ? 1 : 0 });
    if (Date.now() - t > 30) { if (tell && tell((i + 1) / log.length) === false) return null; await new Promise(r => setTimeout(r)); t = Date.now(); }
  }
  w[0] = .5; if (lead[0] + lead[1] === n * n) w[w.length - 1] = lead[0] > lead[1] ? 1 : 0;
  const acc = [0, 1].map(p => { const m = moves.filter(x => x.p === p); return m.length ? Math.max(0, Math.min(100, Math.round(103.2 * Math.exp(-4.35 * m.reduce((a, x) => a + x.loss, 0) / m.length) - 3.2))) : 0; });
  return { w, moves, acc };
}
// ===== puzzles: an endgame that can be won, but only with the right line =====
// exact play for a position with few lines left (up to about 18): value(left) = boxes whoever moves gets minus the other's, with perfect play. left = bits of the lines still open
function solver(n, on) {
  const q = board(n), free = []; for (let l = 0; l < q.L; l++) if (!on[l]) free.push(l);
  const F = free.length, at = new Map(free.map((l, i) => [l, i])), need = q.BL.map(b => b.reduce((m, l) => m | (at.has(l) ? 1 << at.get(l) : 0), 0)), touch = free.map(l => q.LB[l].map(b => need[b])), memo = new Int8Array(1 << F).fill(99);
  const made = (left, i) => { let c = 0; for (const m of touch[i]) if (!(left & m & ~(1 << i))) c++; return c; };
  function value(left) { if (!left) return 0; let v = memo[left]; if (v !== 99) return v; v = -99; for (let i = 0; i < F; i++) if (left >> i & 1) { const c = made(left, i), w = value(left & ~(1 << i)), x = c ? c + w : -w; if (x > v) v = x; } return memo[left] = v; }
  const after = (left, i) => { const c = made(left, i), w = value(left & ~(1 << i)); return c ? c + w : -w; };
  const leftOf = lines => free.reduce((m, l, i) => m | (lines[l] < 0 ? 1 << i : 0), 0); // lines as the game keeps them: -1 = not drawn
  return { free, value, after, made, leftOf, all: F ? (1 << F) - 1 : 0 };
}
const STEPS = [[4, 3, 6, 1], [10, 3, 8, 2], [20, 3, 10, 2], [32, 4, 10, 2], [50, 4, 12, 2], [80, 4, 14, 2], [1e9, 4, 16, 2]]; // up to puzzle number, size, open lines, how many of the easy ways have to fail
function puzzle(no) { // always the same one for a number: { n, lines, boxes, lead: your boxes minus theirs }
  const [, n, F] = STEPS.find(x => no <= x[0]), q = board(n); let r = (no * 7919 + 13) | 0; const rnd = () => { r = (r + 0x6D2B79F5) | 0; let t = Math.imul(r ^ (r >>> 15), 1 | r); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  let spare = null;
  for (let t = 0; t < 400; t++) {
    const on = new Uint8Array(q.L), sd = new Uint8Array(n * n), want = F + Math.floor(rnd() * 2), put = l => { on[l] = 1; for (const b of q.LB[l]) sd[b]++; }; let open = q.L;
    const pick = ok => { const a = []; for (let l = 0; l < q.L; l++) if (!on[l] && ok(l)) a.push(l); return a.length ? a[Math.floor(rnd() * a.length)] : -1; };
    while (open > want) { let l = pick(x => q.LB[x].every(b => sd[b] < 2)); if (l < 0) l = pick(x => q.LB[x].some(b => sd[b] === 3)); if (l < 0) l = pick(() => true); put(l); open--; }
    const S = solver(n, on), V = S.value(S.all), done = [...sd].filter(x => x === 4).length; let lead = 1 - V; if ((lead + done) % 2) lead++; // just enough boxes that perfect play wins
    if (Math.abs(lead) > done) continue;
    const wins = S.free.map((l, i) => i).filter(i => lead + S.after(S.all, i) > 0); if (!wins.length || wins.length > (no < 5 ? 2 : 1) || S.free.length < 5) continue;
    // somebody who always takes what's there and otherwise gives away as little as possible has to lose
    let left = S.all, mine = lead, turn = 1; while (left) { const o = S.free.map((l, i) => i).filter(i => left >> i & 1); let b; if (turn > 0) { b = o.find(i => S.made(left, i)); if (b === undefined) b = o.map(i => [greed(S, left, i), i]).sort((x, y) => x[0] - y[0])[0][1]; } else b = o.map(i => [-S.after(left, i), i]).sort((x, y) => x[0] - y[0])[0][1]; const c = S.made(left, b); left &= ~(1 << b); mine += c * turn; if (!c) turn = -turn; }
    const boxes = new Int8Array(n * n).fill(-1), full = [...sd.keys()].filter(b => sd[b] === 4); for (let i = full.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [full[i], full[j]] = [full[j], full[i]]; }
    full.forEach((b, i) => { boxes[b] = i < (done + lead) / 2 ? 0 : 1; }); const lines = Int8Array.from(on, x => (x ? Math.floor(rnd() * 2) : -1)), out = { no, n, lines, boxes, lead, left: S.free.length };
    if (mine > 0) { if (no < 5) return out; spare = spare || out; continue; }
    return out;
  }
  return spare;
}
function greed(S, left, i) { left &= ~(1 << i); let c = 0; for (let k = 0; k < S.free.length; k++) if (left >> k & 1 && S.made(left, k)) { c += S.made(left, k); left &= ~(1 << k); k = -1; } return c; }
root.BXE = { puzzle, solver, review, judge, setup, board, chance, openV };
})(typeof window === "undefined" ? module.exports : window);
