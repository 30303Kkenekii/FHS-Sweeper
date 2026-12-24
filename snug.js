// The jigsaw part of Snug: how a picture is cut, where every piece lies, and what clicks together. No drawing, no network.
// Everything follows from the seed and the list of moves, so people building one puzzle together get the same table when they replay the same moves in the same order.
// Raise VER when the cut or the snapping changes.
window.SN = (function () {
"use strict";
const VER = 1, W = 1200, H = 800, MX = 200, MY = 130; // the picture, and the free table around it
const SIZES = [[6, 4], [9, 6], [12, 8], [15, 10], [18, 12]];
const rng = s => { let a = (s ^ 0x3c6ef35f) >>> 0; return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
const shuffle = (a, r) => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const spin = (x, y, r) => (r === 1 ? [-y, x] : r === 2 ? [-x, -y] : r === 3 ? [y, -x] : [x, y]); // a quarter turn at a time

class Table {
  constructor(seed, size, turned) {
    const [cols, rows] = SIZES[size] || SIZES[0], n = cols * rows, r = rng(seed); Object.assign(this, { seed, size, turned: !!turned, cols, rows, n, w: W / cols, TW: W + 2 * MX, TH: H + 2 * MY });
    const edge = () => { const j = () => (r() - .5) * .08; return { d: r() < .5 ? 1 : -1, a: j(), b: j(), c: j() * .6, f: j(), e: j(), t: .092 + r() * .02 }; }; // one wobbly edge with its knob
    this.v = Array.from({ length: rows }, () => Array.from({ length: cols + 1 }, (_, x) => (x && x < cols ? edge() : null))); this.h = Array.from({ length: rows + 1 }, (_, y) => Array.from({ length: cols }, () => (y && y < rows ? edge() : null)));
    this.tol = Math.max(14, this.w * .17); this.tray = shuffle([...Array(n).keys()], r); this.r0 = Array.from({ length: n }, () => (turned ? Math.floor(r() * 4) : 0)); this.reset();
  }
  reset() { const n = this.n; this.g = Array.from({ length: n }, (_, i) => i); this.x = new Array(n).fill(-1); this.y = new Array(n).fill(-1); this.r = this.r0.slice(); this.on = new Array(n).fill(false); this.lock = new Array(n).fill(false); this.top = []; this.placed = 0; this.moves = 0; }
  home(i) { return [MX + (i % this.cols + .5) * this.w, MY + (Math.floor(i / this.cols) + .5) * this.w]; }
  mates(i) { const g = this.g[i], a = []; for (let k = 0; k < this.n; k++) if (this.on[k] && this.g[k] === g) a.push(k); return a; }
  beside(i) { const c = this.cols, x = i % c, a = []; if (x) a.push(i - 1); if (x < c - 1) a.push(i + 1); if (i >= c) a.push(i - c); if (i + c < this.n) a.push(i + c); return a; }
  edge(i) { const x = i % this.cols, y = Math.floor(i / this.cols); return !x || !y || x === this.cols - 1 || y === this.rows - 1; }
  // one move: piece p (and whatever hangs on it) is dropped with its middle at x, y and turned r quarters. x < 0 puts a single piece back in the tray.
  move(p, x, y, r) {
    const out = { ok: false, joined: 0, locked: [], all: [] }; p |= 0; if (!(p >= 0 && p < this.n) || this.lock[p]) return out; r = this.turned ? (r | 0) & 3 : 0; this.moves++;
    if (x < 0) { if (!this.on[p]) { this.r[p] = r; out.ok = true; return out; } if (this.mates(p).length > 1) return out; this.on[p] = false; this.r[p] = r; this.top = this.top.filter(k => k !== p); out.ok = true; return out; }
    x = Math.max(10, Math.min(this.TW - 10, Math.round(x))); y = Math.max(10, Math.min(this.TH - 10, Math.round(y)));
    const fresh = !this.on[p], group = fresh ? [p] : this.mates(p); if (fresh) { this.on[p] = true; this.g[p] = p; }
    const [hx, hy] = this.home(p); for (const k of group) { const [a, b] = this.home(k), [u, v] = spin(a - hx, b - hy, r); this.x[k] = x + u; this.y[k] = y + v; this.r[k] = r; }
    out.ok = true; const all = new Set(group); let tol = this.tol;
    for (let again = true; again;) { again = false;
      for (const m of [...all]) for (const q of this.beside(m)) { // a neighbor lying where it should be: slide over to it and hold on
        if (all.has(q) || !this.on[q] || this.r[q] !== r) continue; const [a, b] = this.home(m), [c, d] = this.home(q), [u, v] = spin(c - a, d - b, r), ex = this.x[q] - (this.x[m] + u), ey = this.y[q] - (this.y[m] + v); if (Math.hypot(ex, ey) > tol) continue;
        for (const k of all) { this.x[k] += ex; this.y[k] += ey; } tol = 2; out.joined++; const id = this.g[q]; for (const k of this.mates(q)) all.add(k); for (const k of all) this.g[k] = id; again = true; } }
    if (!r || all.size) { const [a, b] = this.home(p), free = !this.lock[[...all].find(k => this.lock[k]) ?? -1]; if (r === 0 && (!free || Math.hypot(this.x[p] - a, this.y[p] - b) <= Math.max(tol, this.tol * .8))) for (const k of all) { if (!this.lock[k]) { this.lock[k] = true; out.locked.push(k); this.placed++; } [this.x[k], this.y[k]] = this.home(k); } }
    out.all = [...all]; const set = new Set(out.all); this.top = [...this.top.filter(k => !set.has(k)), ...out.all.filter(k => !this.lock[k])]; return out;
  }
  get done() { return this.placed === this.n; }
  save() { return { g: this.g, x: this.x.map(Math.round), y: this.y.map(Math.round), r: this.r, on: this.on.map(Number), lock: this.lock.map(Number), top: this.top }; }
  load(s) { if (!s || !s.g || s.g.length !== this.n) return; this.g = s.g.slice(); this.x = s.x.slice(); this.y = s.y.slice(); this.r = s.r.slice(); this.on = s.on.map(Boolean); this.lock = s.lock.map(Boolean); this.top = (s.top || []).slice(); this.placed = this.lock.filter(Boolean).length; for (let i = 0; i < this.n; i++) if (this.lock[i]) [this.x[i], this.y[i]] = this.home(i); }
  // the outline of piece i around its middle, into anything with moveTo / lineTo / bezierCurveTo (a canvas or a Path2D)
  outline(p, i, k = 1) {
    const x = i % this.cols, y = Math.floor(i / this.cols), L = this.w * k, h = L / 2;
    const side = (e, back, put) => { if (!e) return p.lineTo(...put(L, 0)); const t = e.t, b = e.b, c = e.c, f = e.f, q = [[0, 0], [.2, e.a], [.5 + b + f, -t + c], [.5 - t + b, t + c], [.5 - 2 * t + b - f, 3 * t + c], [.5 + 2 * t + b - f, 3 * t + c], [.5 + t + b, t + c], [.5 + b + f, -t + c], [.8, e.e], [1, 0]].map(([u, v]) => [u * L, v * L * e.d]); if (back) q.reverse(); const o = back ? q.map(([u, v]) => put(L - u, v)) : q.map(([u, v]) => put(u, v)); for (let j = 1; j < 10; j += 3) p.bezierCurveTo(...o[j], ...o[j + 1], ...o[j + 2]); };
    p.moveTo(-h, -h); side(this.h[y][x], false, (u, v) => [-h + u, -h + v]); side(this.v[y][x + 1], false, (u, v) => [h + v, -h + u]); side(this.h[y + 1][x], true, (u, v) => [h - u, h + v]); side(this.v[y][x], true, (u, v) => [-h + v, h - u]); p.closePath();
  }
}
// the bot puts one piece in at a time: when (ms from the start) and which one. It does the edges first, like most people
const PACE = [0, 6100, 3900, 2500];
function bot(t, level) { const r = rng(t.seed ^ 0xb07), order = t.tray.slice().sort((a, b) => t.edge(b) - t.edge(a)), at = []; let ms = 3500; order.forEach((_, k) => { ms += PACE[level] * (.5 + r()) * (k > t.n * .75 ? .6 : 1.1); at.push(Math.round(ms)); }); return { order, at }; }
return { VER, W, H, MX, MY, SIZES, Table, bot, rng, spin, shuffle, count: s => SIZES[s][0] * SIZES[s][1] };
})();
