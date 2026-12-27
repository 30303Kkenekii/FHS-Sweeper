// Bots for Depth: divers that swim along with people. FA.BOTS.make gives one its name, look and kit, FA.BOTS.think plays it for one tick (depth.js calls it).
// Online the screen of the first person still in the dive plays all bots (see "online" in depth.html), everybody else only sees them.
(function (root) {
"use strict";
const FA = root.FA, { min, max, hypot, cos, sin, abs, floor } = Math, TAU = Math.PI * 2;
const NAMES = ["Pike", "Coral", "Barnaby", "Wren", "Ondine", "Tugg", "Finley", "Nerida"], EASY = Object.keys(FA.WEAPONS).filter(k => !FA.WEAPONS[k].gun);
const hash = (a, b) => { let h = Math.imul(a ^ b * 7919, 2654435761); h ^= h >>> 15; h = Math.imul(h, 2246822519); return (h ^ h >>> 13) >>> 0; };
// the same bot on every screen: everything follows from the dive's seed and the seat. stats = what the person who plays it starts with; a bot hits half as hard, so it helps without winning the dive for you
function make(seed, seat, stats) {
  const h = k => hash(seed + k * 104729, seat + 1), one = hash(seed, 0), s = { ...FA.BASE, ...stats }; s.dmg = (1 + s.dmg) * .5 - 1; s.rev = 0; s.rr = 0; s.head = min(2, s.head | 0);
  return { bot: true, seat, name: "Bot " + NAMES[(one % 97 + seat * 3) % NAMES.length], look: "p" + (one % 89 + seat * 5) % 12, gun: FA.GUNS[h(2) % FA.GUNS.length], start: EASY[h(3) % EASY.length], move: [0, 2, 3, 5, 7, 8, 9, 10, 11, 12][h(4) % 10], gad: ["snap", "decoy", "spring", "net", "flare", "tide"][h(5) % 6], stats: s, trail: 0 };
}
function choose(p) { // evolutions first, then weapons, and never a deal: those count for everybody
  if (p.dealing) return p.choices.length - 1; let b = 0, bs = -1; p.choices.forEach((c, i) => { const s = (c.k === "evo" ? 100 : c.k === "w" ? 8 : c.k === "fit" ? 7 : 5) + Math.random() * 8; if (s > bs) { bs = s; b = i; } }); return b;
}
function think(run, p) {
  if (p.gone) return; if (p.down) { p.dx = p.dy = 0; return; }
  for (let k = 0; k < 30 && (p.picks || p.pacts || p.relics) && (p.choices || run.open(p)); k++) run.pick(p, choose(p)); p.hand = p.trig = false;
  if ((run.t + p.i * 2) % 7) return;
  const live = run.players.filter(q => q !== p && !q.gone), people = live.filter(q => !q.bot), pal = people.filter(q => !q.down).sort((a, b) => hypot(a.x - p.x, a.y - p.y) - hypot(b.x - p.x, b.y - p.y))[0], hurt = live.filter(q => q.down).sort((a, b) => hypot(a.x - p.x, a.y - p.y) - hypot(b.x - p.x, b.y - p.y))[0];
  const close = []; run.near(p.x, p.y, 230, e => { close.push(e); }); const boss = run.boss && run.boss.hp > 0 && hypot(run.boss.x - p.x, run.boss.y - p.y) < 420, w = run.wave, side = p.i * 2.1 + run.t * .0012;
  const gx = pal ? pal.x + cos(side) * 130 : p.x, gy = pal ? pal.y + sin(side) * 110 : p.y, away = pal ? hypot(gx - p.x, gy - p.y) : 0; let bx = 0, by = 0, bv = -1e9;
  for (let k = 0; k < 13; k++) { // looks at twelve directions and standing still, and takes the best one
    const m = k < 12 ? 1 : 0, a = k / 12 * TAU, X = p.x + cos(a) * 60 * m, Y = p.y + sin(a) * 60 * m; let v = 0;
    for (const e of close) { const d = hypot(e.x - X, e.y - Y) - e.r; if (d < 95) v -= (95 - d) * (e.boss ? 3 : e.elite ? 2 : 1) * (d < 22 ? 4 : 1); } if (boss) { const d = hypot(run.boss.x - X, run.boss.y - Y); if (d < 250) v -= (250 - d) * 2; }
    for (const b of run.bullets) if (abs(b.x - p.x) < 170 && abs(b.y - p.y) < 170) { const d = hypot(b.x + b.vx * 14 - X, b.y + b.vy * 14 - Y); if (d < 46) v -= (46 - d) * 7; }
    for (const q of run.strikes) if (hypot(q.x - X, q.y - Y) < q.r + 22) v -= 900; for (const q of run.mines) if (hypot(q.x - X, q.y - Y) < q.r + 26) v -= q.t > 0 ? 900 : 200; if (run.whirl) { const d = hypot(run.whirl.x - X, run.whirl.y - Y); if (d < 320) v -= (320 - d) * 3; }
    if (w && !run.inGap(X, Y, -10)) { const L = FA.WAVE.lane, c = FA.WAVE.gap / 2, q = (((-X * w.uy + Y * w.ux + w.off) % L) + L) % L; v -= 700 + min(abs(q - c), abs(q - c - L)) * 2; }
    if (hurt) v -= hypot(hurt.x - X, hurt.y - Y) * 1.1; else if (away > 60) v -= hypot(gx - X, gy - Y) * (away > 420 ? 1.6 : away > 200 ? .7 : .25);
    v += (cos(a) * p.fx + sin(a) * p.fy) * 5 * m; if (v > bv) { bv = v; bx = m * cos(a); by = m * sin(a); }
  }
  p.dx = bx; p.dy = by; const mad = close.length >= 9 || close.some(e => e.elite) || boss;
  if (bv < -500 && p.dcd <= 0 && Math.random() < .45) run.dashNow(p); if (p.ult >= 1 && mad) run.ultNow(p);
  if (p.gad.cd <= 0 && !run.rest) { const low = p.hp < p.mhp * .55 || (pal && pal.hp < pal.mhp * .5 && hypot(pal.x - p.x, pal.y - p.y) < 150); if (p.gad.id === "spring" ? low : p.gad.id === "flare" ? mad : close.length >= 6) run.gadgetNow(p); }
}
FA.BOTS = { make, think, NAMES };
})(typeof window !== "undefined" ? window : globalThis);
