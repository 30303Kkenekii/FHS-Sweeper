// Bots for Depth: divers that swim along with people. FA.BOTS.make gives one its name, look and kit, FA.BOTS.think plays it for one tick (depth.js calls it).
// Online the screen of the first person still in the dive plays all bots (see "online" in depth.html), everybody else only sees them.
(function (root) {
"use strict";
const FA = root.FA, FISH = root.FISH, { min, max, hypot, cos, sin, abs, floor } = Math, TAU = Math.PI * 2;
const EASY = Object.keys(FA.WEAPONS).filter(k => !FA.WEAPONS[k].gun), clamp = (v, a, b) => max(a, min(b, v)), away = (a, b) => hypot(a.x - b.x, a.y - b.y), pick = l => l[floor(Math.random() * l.length)];
const hash = (a, b) => { let h = Math.imul(a ^ b * 7919, 2654435761); h ^= h >>> 15; h = Math.imul(h, 2246822519); return (h ^ h >>> 13) >>> 0; };
// Who they are. Every one goes about the dive in its own way: goal(run, p, pal) says where it wants to be right now ([x, y, how much, how close is close enough]) or null = near the people.
// leash = how far it goes from the closest person, nerve = how close it lets the swarm come (1 = normal), likes = what it takes first on an upgrade screen, gun/start/move/gad = what it brings, say = the short things it says
const WHO = [
  { name: "Tugg", is: "bodyguard", leash: 170, nerve: .55, gun: ["scatter"], start: ["whip", "anchor", "bell"], move: [2, 1, 5], gad: ["lock", "snap"], likes: ["plate", "tank", "heart", "whip", "anchor", "bell"], look: 4,
    say: { hi: ["Stay behind me."], boss: ["I've got you."], down: ["Hold on!"], up: ["Up you go."], idle: ["All clear.", "I'm right here."], hurt: ["That tickled."] },
    goal(run, p, pal) { if (!pal) return null; const e = threat(run, pal); if (!e) return [pal.x + 60, pal.y + 30, 1, 40]; const d = away(e, pal) || 1; return [pal.x + (e.x - pal.x) / d * 78, pal.y + (e.y - pal.y) / d * 78, 1.6, 26]; } }, // between you and whatever is closest
  { name: "Wren", is: "scout", leash: 640, nerve: 1.15, gun: ["rivet", "harpoon"], start: ["remora", "frost", "bubbles"], move: [8, 3, 10], gad: ["slip", "flare"], likes: ["fins", "glasses", "remora", "rivet", "coil"], look: 1,
    say: { hi: ["I'll look ahead."], boss: ["Found something big!"], down: ["Coming back!"], up: ["Keep up!"], idle: ["Nice view here.", "This way!", "What's over there?"], find: ["Over here!", "Found a safe!"], hurt: ["Too fast to catch!"] },
    goal(run, p, pal, M) { if (run.site && away(run.site, p) < 900) { word(run, p, "find", 900); return [run.site.x, run.site.y, 1.4, 60]; } if (!pal) return null; if (!M.way || run.t > M.till) { M.way = Math.random() * TAU; M.till = run.t + 420 + Math.random() * 360; } const a = pal.dx || pal.dy ? Math.atan2(pal.dy, pal.dx) + sin(M.way) * .9 : M.way + run.t * .002; return [pal.x + cos(a) * 430, pal.y + sin(a) * 360, 1, 80]; } },
  { name: "Coral", is: "collector", leash: 520, nerve: 1.1, gun: ["harpoon", "rivet"], start: ["vortex", "sonar", "buoy"], move: [6, 11, 3], gad: ["tide", "spring"], likes: ["magnet", "chart", "food", "vortex", "sonar"], look: 3,
    say: { hi: ["Dibs on the pearls."], boss: ["Does it drop anything?"], down: ["Wait, one more pearl!"], up: ["You owe me one."], idle: ["Shiny!", "Mine!", "Don't mind if I do."], find: ["A crate!"], hurt: ["My pearls!"] },
    goal(run, p, pal, M) { let b = null, bs = 0; const c = pal || p; for (const g of run.gems) { if (g.to || g.gone) continue; const d = away(g, p), far = away(g, c); if (d > 620 || far > 520) continue; const s = (g.k === "crate" ? 60 : g.k === "xp" ? 1 + min(8, g.v * .3) : g.k === "air" ? (p.hp < p.mhp * .6 ? 30 : 0) : 7) / (90 + d) * (g === M.go ? 1.6 : 1); if (s > bs) { bs = s; b = g; } } M.go = b; if (b && b.k === "crate") word(run, p, "find", 900); return b ? [b.x, b.y, 1.2, 8] : null; } },
  { name: "Pike", is: "hunter", leash: 560, nerve: .75, gun: ["thumper", "harpoon"], start: ["torpedo", "charges", "saw"], move: [8, 0, 3], gad: ["net", "flare"], likes: ["weights", "barb", "lens", "torpedo", "thumper", "saw"], look: 6,
    say: { hi: ["Where's the big one?"], boss: ["Finally!"], down: ["Later. Fine, coming."], up: ["Now fight."], idle: ["Too small. Next.", "Who's next?"], find: ["That one's mine!"], hurt: ["Is that all?"] },
    goal(run, p, pal) { let b = null, bs = 0; for (const e of run.foes) { if (e.hp <= 0 || e.air > .25) continue; const d = away(e, p); if (d > 700 || (pal && away(e, pal) > 620)) continue; const s = (e.boss ? 9 : e.elite ? 7 : e.gold ? 6 : e.kind === "medusa" ? 4 : e.big * e.xp * .25) / (200 + d); if (s > bs) { bs = s; b = e; } } if (!b) return null; if (b.elite || b.gold) word(run, p, "find", 1200); const d = away(b, p) || 1, k = b.r + (b.boss ? 250 : 150); return [b.x + (p.x - b.x) / d * k, b.y + (p.y - b.y) / d * k, 1.2, 40]; } },
  { name: "Finley", is: "worrier", leash: 300, nerve: 1.9, gun: ["harpoon", "rivet"], start: ["bubbles", "ink", "spine"], move: [1, 13, 7], gad: ["decoy", "spring"], likes: ["fins", "heart", "bubbles", "ink", "spine"], look: 8,
    say: { hi: ["Do we have to?"], boss: ["Nope nope nope!"], down: ["Oh no, oh no!"], up: ["Please be careful!"], idle: ["What was that?", "Is it over yet?", "I heard something."], hurt: ["Ow! I knew it!"] },
    goal(run, p, pal) { if (!pal) return null; let x = 0, y = 0, n = 0; run.near(pal.x, pal.y, 330, e => { x += e.x; y += e.y; n++; }); if (!n) return [pal.x - 80, pal.y, 1, 50]; const d = hypot(x / n - pal.x, y / n - pal.y) || 1; return [pal.x - (x / n - pal.x) / d * 125, pal.y - (y / n - pal.y) / d * 125, 1.2, 40]; } }, // on the quiet side of you
  { name: "Ondine", is: "fish lover", leash: 620, nerve: 1.05, gun: ["harpoon"], start: ["lamp", "eel", "frost"], move: [14, 6, 7], gad: ["call"], likes: ["food", "glasses", "lamp", "heart"], look: 10,
    say: { hi: ["I hope we see a whale!"], boss: ["What a color!"], down: ["Hang in there!"], up: ["There you go."], idle: ["Look at the colors!", "I need that one!"], find: ["Ooh, look!", "So pretty!"], hurt: ["Bad fish!"] },
    goal(run, p, pal) { let b = null, bs = 0; for (const e of run.foes) { const g = FISH.KIND[e.kind].gift; if (e.hp <= 0 || e.boss || e.air > .25 || (!g && !e.c)) continue; const d = away(e, p); if (d > 760 || (pal && away(e, pal) > 660)) continue; const s = ((g ? 3 : 0) + e.c * 2) / (150 + d); if (s > bs) { bs = s; b = e; } } if (!b) return null; const d = away(b, p) || 1, k = b.r + 130; if (d < 260) word(run, p, "find", 700); return [b.x + (p.x - b.x) / d * k, b.y + (p.y - b.y) / d * k, 1.3, 40]; } }, // goes after what glows and what has a rare color
  { name: "Barnaby", is: "daredevil", leash: 430, nerve: .4, gun: ["scatter", "thumper"], start: ["charges", "saw", "eel"], move: [3, 4, 12], gad: ["slip", "snap"], likes: ["weights", "coil", "lens", "saw", "charges", "eel"], look: 2,
    say: { hi: ["Watch this!"], boss: ["Me first!"], down: ["Hero coming!"], up: ["Wasn't that fun?"], idle: ["Boring! More!", "Ha! Again!"], hurt: ["Worth it!"] },
    goal(run, p, pal) { const c = pal || p; let x = 0, y = 0, n = 0; for (const e of run.foes) if (e.hp > 0 && !e.boss && away(e, c) < 420) { x += e.x; y += e.y; n++; } if (n < 4) return null; const a = run.t * .03 + p.i; return [x / n + cos(a) * 90, y / n + sin(a) * 90, 1.1, 30]; } }, // straight into the crowd and around in it
  { name: "Nerida", is: "medic", leash: 210, nerve: 1.2, gun: ["rivet"], start: ["sonar", "bubbles", "frost"], move: [6, 1, 9], gad: ["spring"], likes: ["heart", "tank", "sonar", "coil", "frost"], look: 5,
    say: { hi: ["Tell me if it hurts."], boss: ["Bandages ready."], down: ["Don't move!"], up: ["Good as new."], idle: ["Drink some water.", "Everyone okay?"], find: ["Air! Take it!"], hurt: ["Physician, heal thyself."] },
    goal(run, p, pal) { const low = run.players.filter(q => q !== p && !q.gone && !q.down).sort((a, b) => a.hp / a.mhp - b.hp / b.mhp)[0]; if (low && low.hp < low.mhp * .75 && away(low, p) < 700) return [low.x + 46, low.y + 20, 1.6, 24]; return pal ? [pal.x + 90, pal.y - 60, 1, 50] : null; } },
];
const threat = (run, c) => { let b = null, bd = 330; for (const e of run.foes) if (e.hp > 0) { const d = away(e, c) - e.r * 2; if (d < bd) { bd = d; b = e; } } return b; };
function word(run, p, k, gap = 0) { // something short for the bubble over its head. One bot talks at a time, and nobody talks much
  const M = p.mind, l = WHO[p.who] && WHO[p.who].say[k]; if (!l || !M) return; if (gap && run.t < (M.quiet || 0)) return; const urgent = k === "down" || k === "up" || k === "boss" || k === "hi"; if (!urgent && run.t < (run.chat || 0)) return; run.chat = run.t + (urgent ? 150 : 540); M.quiet = run.t + max(gap, 300); run.ev.push({ k: "word", p: p.i, t: pick(l) });
}
// the same bots on every screen: everything follows from the dive's seed and the seat, and no two of a team are alike. stats = what the person who plays it starts with; a bot hits half as hard, so it helps without winning the dive for you
function make(seed, seat, stats) {
  const h = k => hash(seed + k * 104729, seat + 1), one = hash(seed, 0), s = { ...FA.BASE, ...stats }; s.dmg = (1 + s.dmg) * .5 - 1; s.rev = 0; s.rr = 0; s.head = min(2, s.head | 0); const who = (one % 97 + seat * 3) % WHO.length, W = WHO[who], of = (l, k) => l[h(k) % l.length];
  return { bot: true, seat, who, name: "Bot " + W.name, is: W.is, look: "p" + W.look, gun: of(W.gun, 2), start: of(W.start, 3), move: of(W.move, 4), gad: of(W.gad, 5), stats: s, trail: 0 };
}
function choose(p) { // evolutions first, then what it likes, and never a deal: those count for everybody
  if (p.dealing) return p.choices.length - 1; const likes = WHO[p.who] ? WHO[p.who].likes : []; let b = 0, bs = -1; p.choices.forEach((c, i) => { const s = (c.k === "evo" ? 100 : c.k === "w" ? 8 : c.k === "fit" ? 7 : 5) + (likes.includes(c.id) ? 7 : 0) + Math.random() * 6; if (s > bs) { bs = s; b = i; } }); return b;
}
function think(run, p) {
  if (p.gone) return; const M = p.mind || (p.mind = { hp: p.hp }), W = WHO[p.who] || WHO[0]; if (p.down) { p.dx = p.dy = 0; return; }
  for (let k = 0; k < 30 && (p.picks || p.pacts || p.relics) && (p.choices || run.open(p)); k++) run.pick(p, choose(p)); p.hand = p.trig = false;
  if ((run.t + p.i * 2) % 7) return;
  const live = run.players.filter(q => q !== p && !q.gone), near = (a, b) => away(a, p) - away(b, p), people = live.filter(q => !q.bot), pal = people.filter(q => !q.down).sort(near)[0], hurt = live.filter(q => q.down).sort(near)[0], far = pal ? away(pal, p) : 0;
  const boss = run.boss && run.boss.hp > 0 && away(run.boss, p) < 420, w = run.wave, close = []; run.near(p.x, p.y, 230, e => { close.push(e); });
  // what it says about it
  if (run.t > 150 + p.i * 170 && !M.hi) { M.hi = 1; if (run.t < 1400) word(run, p, "hi"); } if (run.boss && !M.boss) { M.boss = 1; if (Math.random() < .5) word(run, p, "boss"); } if (!run.boss) M.boss = 0; if (hurt && M.down !== hurt) { M.down = hurt; if (run.t > (run.chat || 0)) word(run, p, "down"); } else if (!hurt && M.down) { if (!M.down.down && away(M.down, p) < 90) word(run, p, "up"); M.down = null; } if (p.hp < M.hp - p.mhp * .22) word(run, p, "hurt", 900); M.hp = p.hp; if (Math.random() < .004) word(run, p, "idle", 1500);
  // where it wants to be: next to somebody who's down, back to you if it went too far, or whatever it came for
  const side = p.i * 2.1 + run.t * .0012, home = pal ? [pal.x + cos(side) * 130, pal.y + sin(side) * 110, 1, 60] : null; let go = null; if (hurt) go = [hurt.x, hurt.y, 2.2, 14]; else if (pal && (far > W.leash * 1.25 || (M.back && far > W.leash * .6))) { M.back = true; go = [home[0], home[1], 1.7, 60]; } else { M.back = false; if (!run.rest) go = W.goal(run, p, pal, M); go = go || home; }
  const D = go ? hypot(go[0] - p.x, go[1] - p.y) : 0, nerve = hurt ? .7 : W.nerve * (p.hp < p.mhp * .35 ? 1.5 : 1), room = 95 * clamp(nerve, .6, 1.7); let bx = 0, by = 0, bv = -1e9;
  for (let k = 0; k < 13; k++) { // looks at twelve directions and standing still, and takes the best one
    const m = k < 12 ? 1 : 0, a = k / 12 * TAU, X = p.x + cos(a) * 60 * m, Y = p.y + sin(a) * 60 * m; let v = 0;
    for (const e of close) { const d = hypot(e.x - X, e.y - Y) - e.r; if (d < room) v -= (room - d) * nerve * (e.boss ? 3 : e.elite ? 2 : 1) * (d < 22 ? 4 : 1); if (e.warn && d < e.warn[0] + 10) v -= 380 * e.warn[1]; if (e.line > .3 && e.cx !== undefined) { const u = (X - e.x) * e.cx + (Y - e.y) * e.cy; if (u > 0 && abs((X - e.x) * e.cy - (Y - e.y) * e.cx) < e.r + 26) v -= 420; } } if (boss) { const d = hypot(run.boss.x - X, run.boss.y - Y); if (d < 250) v -= (250 - d) * 2; }
    for (const b of run.bullets) if (abs(b.x - p.x) < 170 && abs(b.y - p.y) < 170) { const d = hypot(b.x + b.vx * 14 - X, b.y + b.vy * 14 - Y); if (d < 46) v -= (46 - d) * 7; }
    for (const q of run.strikes) if (hypot(q.x - X, q.y - Y) < q.r + 22) v -= 900; for (const q of run.mines) if (hypot(q.x - X, q.y - Y) < q.r + 26) v -= q.t > 0 ? 900 : 200; if (run.whirl) { const d = hypot(run.whirl.x - X, run.whirl.y - Y); if (d < 320) v -= (320 - d) * 3; } for (const q of run.slime) if (hypot(q.x - X, q.y - Y) < q.r) v -= 40;
    if (w && !run.inGap(X, Y, -10)) { const L = FA.WAVE.lane, c = FA.WAVE.gap / 2, q = (((-X * w.uy + Y * w.ux + w.off) % L) + L) % L; v -= 700 + min(abs(q - c), abs(q - c - L)) * 2; }
    if (go && D > go[3]) v -= hypot(go[0] - X, go[1] - Y) * go[2] * (hurt ? .5 : D > 420 ? 1.2 : D > 200 ? .75 : .45);
    v += (cos(a) * p.fx + sin(a) * p.fy) * 5 * m; if (v > bv) { bv = v; bx = m * cos(a); by = m * sin(a); }
  }
  p.dx = bx; p.dy = by; const mad = close.length >= 9 || close.some(e => e.elite) || boss;
  if (p.dcd <= 0 && ((bv < -500 && Math.random() < .45) || (hurt && D > 260 && Math.random() < .2))) run.dashNow(p); if (p.ult >= 1 && mad) run.ultNow(p);
  if (p.gad.cd <= 0 && !run.rest) { const id = p.gad.id, low = live.concat(p).some(q => !q.down && q.hp < q.mhp * .55 && away(q, p) < 170); if (id === "spring" ? low : id === "call" ? run.t > 600 && Math.random() < .1 : id === "slip" ? close.length >= 7 && Math.random() < .3 : id === "lock" ? close.length >= 8 && pal && far < 120 : id === "flare" ? mad : close.length >= 6) run.gadgetNow(p); }
}
// says: is this really one of its lines? Other screens only show those, so nobody can put words in a bot's mouth
FA.BOTS = { make, think, says: (i, t) => !!WHO[i] && Object.values(WHO[i].say).some(l => l.includes(t)), as: i => ({ bot: true, who: i % WHO.length, is: WHO[i % WHO.length].is }), WHO, NAMES: WHO.map(w => w.name) };
})(typeof window !== "undefined" ? window : globalThis);
