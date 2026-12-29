// Duckworks: the factory's numbers. No drawing, no network, no clock of its own: the page (duckworks.html) hands in the time.
// S is a save. Machines make bread every second, outfits and rare ducks multiply it, a flood starts over for golden feathers.
// The belt goes on from island to island (LANDS). Every island has its own machines, its own money and a bridge that has to be paid first; no flood gets there.
// Saves use the places in MACHINES, OUTFITS, PERKS, GOALS, LANDS (and their machines and ups), PRIZES, ORDERS and in BOOK (duckart.js): only add at the end, never reorder.
(function (root) {
"use strict";
const MACHINES = [ // name, what it is, price of the first one, bread a second from each
  ["Mold", "Pours warm yellow rubber.", 15, .2],
  ["Squeaker bench", "Puts the squeak in.", 120, 1.4],
  ["Paint booth", "Beaks orange, eyes black.", 1500, 11],
  ["Test tub", "Does it float? It floats.", 18e3, 78],
  ["Duck truck", "Honks like a goose.", 220e3, 520],
  ["Corner shop", "Sells ducks. Only ducks.", 2.8e6, 3400],
  ["Pond", "Real ducks come to stare.", 38e6, 23e3],
  ["Barge", "Lost a crate at sea. Free ads.", 540e6, 160e3],
  ["Water park", "Every slide ends in ducks.", 8e9, 1.15e6],
  ["Duck tower", "Forty floors, one elevator.", 125e9, 8.6e6],
  ["Rocket", "Somebody up there needs a bath.", 2.5e12, 64e6],
  ["Moon pond", "Low gravity, high quacks.", 60e12, 480e6],
];
const GROW = 1.15, STEPS = [10, 25, 50, 100, 150, 200, 250, 300, 400, 500, 600, 800, 1000]; // owning this many doubles that machine
const OUTFITS = [ // name, slot, id (duckart.js), price, times this much bread. They also show on every duck you make
  ["Bow tie", "neck", "bow", 400, 1.25], ["Party hat", "hat", "party", 4e3, 1.25], ["Racing stripes", "fin", "stripes", 45e3, 1.3], ["Sunglasses", "eyes", "shades", 5e5, 1.3],
  ["Top hat", "hat", "top", 6e6, 1.4], ["Winter scarf", "neck", "scarf", 8e7, 1.4], ["Hero cape", "back", "cape", 1.2e9, 1.5], ["Chrome", "fin", "chrome", 2e10, 1.5],
  ["Monocle", "eyes", "monocle", 3.5e11, 1.5], ["Crown", "hat", "crown", 7e12, 1.75], ["Gold medal", "neck", "medal", 4e14, 1.75], ["Jetpack", "back", "jet", 5e16, 2],
  ["Solid gold", "fin", "gold", 1e19, 2], ["Laser eyes", "eyes", "laser", 3e21, 2], ["Galaxy", "fin", "galaxy", 1e24, 2.5], ["Halo", "hat", "halo", 1e27, 3],
];
const PRESS = [[100, 2], [1200, 2], [20e3, 3], [4e5, 3], [9e6, 4], [2.5e8, 4], [8e9, 5], [3e11, 5], [1.5e13, 6], [1e15, 6]]; // your own hands: price, times
const PERKS = [ // key, name, what it does, golden feathers
  ["start", "Dry shed", "15 Molds and 10 benches survive every flood", 1], ["auto", "Foot pedal", "The press works by itself, 4 times a second", 2], ["night", "Night shift", "Full pay while you're away (was half)", 4], ["ot", "Double time", "Overtime lasts twice as long", 6],
  ["eye", "Bread crumbs", "Rare ducks turn up twice as often", 9], ["week", "Long weekend", "Away for up to 24 hours (was 8)", 12], ["hand", "Iron grip", "Every press adds 4% of a second's bread, not 1%", 18], ["keep", "Dry cleaning", "Outfits survive every flood", 40],
  ["deal", "Bulk rubber", "Machines cost 20% less", 80], ["luck", "Fat ducks", "Rare ducks pay three times as much", 150], ["crew", "Better boots", "Overtime pays 5 times, not 3", 300], ["egg", "Golden egg", "Three times the bread, for good", 700],
];
const FEATHER = .04, FIRST = 3e8, ROOT = .27, AWAY = 8 * 3600, OVER = { t: 45, rest: 240, x: 3 }, CATCH = .03; // feathers: +4% each. A flood pays (bread ever / FIRST) ^ ROOT. CATCH: what every page of the duck book adds
const GATE = 2, STAR = .1, PLANKS = 10; // GATE: what every island the belt reaches does to the bread. STAR: a star = a kind of machine you own on an island, or one of its doublings
const LANDS = [ // name, its money, what the upgrades are called, star (what one star does), plank = [price of the first, times for the next] in the money of the island before, mach = [name, text, price of the first one, made a second], ups = [name, price, color], each doubles the money for good
  { name: "Suds Island", cur: "soap", up: "Scents", star: "10% more bread", plank: [2e9, 4.4], mach: [
    ["Bubble wand", "Dip, wave, repeat.", 25, .1], ["Soap mill", "Cuts bars. Smells great.", 400, .75], ["Foam fountain", "Nobody knows where it ends.", 7e3, 5.5], ["Sponge farm", "They grow back overnight.", 130e3, 42],
    ["Bath bomb cannon", "Fizzy at both ends.", 2.6e6, 330], ["Steam house", "You can't see a thing.", 5.5e7, 2.7e3], ["Toy submarine", "It has never come up.", 1.3e9, 24e3], ["Lighthouse", "Shines for lost ducks.", 3.5e10, 230e3]],
    ups: [["Lemon", 3e3, "#ffe14a"], ["Mint", 2.5e5, "#7ff0c0"], ["Lavender", 2e7, "#c3a2ff"], ["Rose", 2e9, "#ff8fb4"], ["Sea salt", 2.5e11, "#7fd4ff"], ["Midnight", 4e13, "#5b63d6"]] },
  { name: "Snowdrift", cur: "snow", up: "Cocoa", star: "10% more soap and bread", plank: [2e5, 3.2], mach: [
    ["Snow shovel", "Digs itself in, mostly.", 25, .1], ["Cocoa stand", "Extra marshmallows. Always.", 500, .8], ["Ice slide", "Belly first. No exceptions.", 1e4, 6.5], ["Skating pond", "Only figure eights.", 2.2e5, 55], ["Igloo hotel", "Rooms from minus ten.", 5.1e6, 480], ["Frozen ship", "Stuck since last winter.", 1.2e8, 4.4e3]],
    ups: [["Marshmallow", 8e3, "#fff4e6"], ["Cinnamon", 7.2e5, "#e08a4a"], ["Peppermint", 6.5e7, "#ff6b7d"], ["Caramel", 5.8e9, "#e7a93c"], ["Deep dark", 5.2e11, "#6b4030"]] },
  { name: "Ember Rock", cur: "embers", up: "Sauces", star: "Overtime pays 0.1 more", plank: [2e5, 3], mach: [
    ["Campfire", "Toasts yesterday's bread.", 25, .1], ["Coal cart", "Squeaks worse than the ducks.", 575, .85], ["Lava lamp", "You could watch it for hours.", 1.4e4, 7.2], ["Forge", "Everything here comes out flat.", 3.6e5, 64], ["Hot spring", "Forty degrees, no lifeguard.", 9.9e6, 590], ["Dragon", "Was raised by ducks.", 2.9e8, 5.8e3]],
    ups: [["Mild", 1.2e4, "#ffd23c"], ["Smoky", 1.6e6, "#c9713a"], ["Angry", 2e8, "#ff5a2e"], ["Dragon's breath", 2.6e10, "#d11f3f"], ["Core of the Earth", 3.4e12, "#ffef9a"]] },
  { name: "Lost Jungle", cur: "figs", up: "Masks", star: "3% more golden feathers", plank: [4e5, 3.3], mach: [
    ["Fig tree", "Grows back by dinner.", 25, .1], ["Drum circle", "It hasn't stopped since May.", 675, .9], ["Giant flower", "Smells like old towels.", 2e4, 8], ["Waterfall", "Nobody found the top.", 6e5, 75], ["Treehouse", "No grown-ups. No geese.", 2e7, 730], ["Lost temple", "Built for a duck, clearly.", 7.1e8, 7.6e3]],
    ups: [["Leaf", 2e4, "#7fd35a"], ["Clay", 3.8e6, "#d9794a"], ["Jade", 7.2e8, "#38c79a"], ["Bone", 1.4e11, "#f3ead2"], ["Gold", 2.6e13, "#ffcf33"]] },
  { name: "Stardust Bay", cur: "stardust", up: "Sky maps", star: "15% more on every island", plank: [8e5, 3.5], mach: [
    ["Telescope", "Pointed at other ducks.", 25, .1], ["Comet catcher", "It's a very big net.", 775, .95], ["Moon buggy", "Parks anywhere.", 2.6e4, 8.8], ["Satellite dish", "Quack received.", 9.6e5, 86], ["Space station", "The rent is astronomical.", 3.9e7, 880], ["Black hole drain", "So that's where socks go.", 1.7e9, 9.8e3]],
    ups: [["The Bill", 3e4, "#ff9d2e"], ["The Crumb", 8.4e6, "#e8c07a"], ["The Towel", 2.4e9, "#7fd4ff"], ["The Plug", 6.6e11, "#c3a2ff"], ["The Great Duck", 1.8e14, "#ffd034"]] },
];
// things that never run out: orders pay tickets, tickets buy PRIZES level by level. Catching a rare duck again and again brings it to silver, gold and rainbow (TIERS)
const PRIZES = [ // name, what one level does, highest level, tickets for the first level, more for each next one
  ["Hand cream", "20% more bread from every press", 100, 3, 1], ["Belt grease", "5% more bread from everything", 200, 4, 1], ["Taller crates", "Full crates pay 15% more", 60, 3, 1], ["Bird seed", "Rare ducks turn up 2% sooner", 25, 5, 3], ["Rubber boots", "8% more of everything on the islands", 200, 5, 2], ["Longer whistle", "Overtime lasts 2 seconds longer", 45, 4, 2],
];
const TIERS = [5, 20, 60], TIER = .02, BIG = 50, BIGX = 25, CRATE = 30, SLOTS = 3, SWAP = 180;
const ORDERS = [ // what it asks for (n), can it come up, how much (S, 0 to 1), tickets
  [n => `Press ${n} ducks`, () => true, (S, r) => 60 + Math.round(r * 9) * 20, n => (n > 150 ? 2 : 1)], [n => (n > 1 ? `Catch ${n} rare ducks` : "Catch a rare duck"), S => S.d > 60, (S, r) => 1 + Math.floor(r * 3), n => n + 1], [n => `Buy ${n} machines`, S => S.m[1] > 0 || S.z > 0, (S, r) => 10 + Math.round(r * 5) * 5, n => (n > 24 ? 2 : 1)],
  [n => `Make ${say(n)} bread`, S => S.m[1] > 0, (S, r) => nice(Math.max(500, flow(S) * (180 + r * 420))), () => 2], [n => `Ship ${n} full crates`, () => true, (S, r) => 3 + Math.floor(r * 6), n => (n > 5 ? 2 : 1)], [n => (n > 1 ? `Make ${n} giant ducks` : "Make a giant duck"), () => true, (S, r) => 1 + Math.floor(r * 4), n => 1 + (n > 2)],
  [n => `Tap ${n} times on the islands`, S => open(S, 0), (S, r) => 50 + Math.round(r * 5) * 20, n => (n > 100 ? 2 : 1)], [() => "Work an Overtime", S => S.m[1] > 0, () => 1, () => 2],
];
const nice = v => { const p = Math.pow(10, Math.floor(Math.log10(v)) - 1); return Math.ceil(v / p) * p; };
const num = (v, d = 0) => (typeof v === "number" && v >= 0 && v < 1e300 ? v : d);
const land0 = i => ({ b: 0, u: 0, a: 0, m: LANDS[i].mach.map(() => 0), s: "", g: 0 }); // planks laid, money now, money ever, machines, ups bought (letters), goals done
const fresh = () => ({ v: 2, n: 0, b: 0, run: 0, all: 0, d: 0, m: MACHINES.map(() => 0), o: "", w: {}, h: 0, f: 0, p: "", bk: "", bc: [], c: 0, z: 0, g: 0, t: 0, ot: 0, x: "", xn: 0, e: LANDS.map((_, i) => land0(i)), od: [], on: 0, sw: 0, tk: 0, tu: PRIZES.map(() => 0), cr: 0 });
// b bread now, run bread since the last flood, all bread ever, d ducks ever, m machines, o outfits owned (letters), w what the ducks wear, h press upgrades, f feathers ever, p perks (letters), bk rare ducks caught (letters), bc how often each, c catches, z floods, g goals done, t last seen, ot when overtime is ready, e the islands, od orders [kind, how many, done, tickets], on orders filled, sw when the next swap is free, tk tickets, tu levels of PRIZES, cr crates shipped
const at = i => String.fromCharCode(65 + i), has = (t, i) => t.includes(at(i)), perk = (S, k) => has(S.p, PERKS.findIndex(p => p[0] === k)), letters = (t, n) => (typeof t === "string" ? [...new Set(t)].filter(c => c.charCodeAt(0) - 65 >= 0 && c.charCodeAt(0) - 65 < n).join("") : "");
function mend(o) { // any save, old or broken, becomes one that works
  const S = fresh(); if (!o || typeof o !== "object") return S; const whole = (v, d) => Math.floor(num(v, d)), arr = v => (Array.isArray(v) ? v : []);
  for (const k of ["n", "b", "run", "all", "d", "f", "c", "z", "t", "ot", "xn", "on", "sw", "tk", "cr"]) S[k] = num(o[k]); S.f = Math.floor(S.f); S.tk = Math.floor(S.tk); S.g = Math.min(GOALS.length, whole(o.g)); S.h = Math.min(PRESS.length, whole(o.h));
  S.m = MACHINES.map((_, i) => whole(arr(o.m)[i])); S.o = letters(o.o, OUTFITS.length); S.p = letters(o.p, PERKS.length); S.bk = letters(o.bk, 60); S.x = typeof o.x === "string" ? o.x.slice(0, 10) : ""; S.bc = Array.from({ length: 60 }, (_, i) => (has(S.bk, i) ? Math.max(1, whole(arr(o.bc)[i])) : 0)); S.tu = PRIZES.map((p, i) => Math.min(p[2], whole(arr(o.tu)[i])));
  S.e = LANDS.map((L, k) => { const v = Array.isArray(o.e) ? o.e[k] : k ? null : { b: o.br, u: o.u, a: o.ua, m: o.i, s: o.sc, g: o.ig }, q = land0(k); if (!v || typeof v !== "object") return q; return { b: Math.min(PLANKS, whole(v.b)), u: num(v.u), a: num(v.a), m: q.m.map((_, i) => whole(arr(v.m)[i])), s: letters(v.s, L.ups.length), g: Math.min(SHORE[k].length, whole(v.g)) }; }); // saves from before Dec 30 had one island, in fields of its own
  S.od = arr(o.od).filter(q => Array.isArray(q) && ORDERS[q[0]] && num(q[1]) > 0).slice(0, SLOTS).map(q => [q[0], q[1], num(q[2]), Math.max(1, Math.min(9, whole(q[3])))]);
  if (o.w && typeof o.w === "object") for (const k of ["hat", "eyes", "neck", "back", "fin"]) if (OUTFITS.some((x, i) => x[1] === k && x[2] === o.w[k] && has(S.o, i))) S.w[k] = o.w[k]; return S;
}
const doubled = n => STEPS.filter(s => n >= s).length, next = n => STEPS.find(s => s > n) || 0;
const cost = (S, i, k = 1) => MACHINES[i][2] * (perk(S, "deal") ? .8 : 1) * Math.pow(GROW, S.m[i]) * (Math.pow(GROW, k) - 1) / (GROW - 1);
function most(S, i) { return Math.max(0, Math.floor(Math.log(S.b * (GROW - 1) / cost(S, i, 1) + 1 + 1e-9) / Math.log(GROW))); } // how many you can pay for
const open = (S, k) => k < 0 || S.e[k].b >= PLANKS, reach = S => { let k = 0; while (k < LANDS.length && open(S, k)) k++; return k; }, stars = (S, k) => S.e[k].m.reduce((q, n) => q + (n ? 1 + doubled(n) : 0), 0), lvl = (S, i) => S.tu[i] || 0;
const sall = (S, k) => Math.pow(2, S.e[k].s.length) * (k ? 1 + Math.log10(1 + S.f) * .15 : (1 + Math.sqrt(S.f) * .02) * (1 + stars(S, 1) * STAR)) * (1 + stars(S, 4) * .15) * (1 + lvl(S, 4) * .08), srate = (S, k) => S.e[k].m.reduce((r, n, i) => r + (n ? n * LANDS[k].mach[i][3] * Math.pow(2, doubled(n)) : 0), 0) * sall(S, k), pump = (S, k) => sall(S, k) + srate(S, k) * .02; // an island's money a second, and for one tap
const scost = (S, k, i, n = 1) => LANDS[k].mach[i][2] * Math.pow(GROW, S.e[k].m[i]) * (Math.pow(GROW, n) - 1) / (GROW - 1), smost = (S, k, i) => Math.max(0, Math.floor(Math.log(S.e[k].u * (GROW - 1) / scost(S, k, i) + 1 + 1e-9) / Math.log(GROW)));
const foam = (S, k, v) => { const e = S.e[k]; e.u = Math.min(1e299, e.u + v); e.a = Math.min(1e299, e.a + v); return v; };
function sbuy(S, k, i, n = 1) { const c = scost(S, k, i, n), e = S.e[k]; if (!(n > 0) || !open(S, k) || c > e.u * (1 + 1e-12)) return false; e.u = Math.max(0, e.u - c); e.m[i] += n; did(S, 2, n); return true; }
function smell(S, k, i) { const o = LANDS[k].ups[i], e = S.e[k]; if (!o || has(e.s, i) || o[1] > e.u) return false; e.u -= o[1]; e.s += at(i); return true; }
const plank = (S, k) => LANDS[k].plank[0] * Math.pow(LANDS[k].plank[1], S.e[k].b), purse = (S, k) => (k ? S.e[k - 1].u : S.b), near = (S, k) => (k ? open(S, k - 1) : S.z > 0); // the next plank of the bridge to island k, what it's paid from, and can you build there yet
function lay(S, k) { if (!near(S, k) || open(S, k) || plank(S, k) > purse(S, k)) return false; if (k) S.e[k - 1].u -= plank(S, k); else S.b -= plank(S, k); S.e[k].b++; return true; }
const tiers = n => TIERS.filter(v => n >= v).length, shine = S => S.bc.reduce((k, n) => k + tiers(n), 0);
const all = S => OUTFITS.reduce((k, o, i) => (has(S.o, i) ? k * o[4] : k), 1) * (1 + S.f * FEATHER) * (1 + S.bk.length * CATCH + shine(S) * TIER) * (perk(S, "egg") ? 3 : 1) * (1 + stars(S, 0) * STAR) * (1 + stars(S, 1) * STAR) * Math.pow(GATE, reach(S)) * (1 + lvl(S, 1) * .05);
const each = (S, i) => MACHINES[i][3] * Math.pow(2, doubled(S.m[i])) * all(S); // bread a second from one of them
const press = (S, r = rate(S)) => (PRESS.slice(0, S.h).reduce((k, p) => k * p[1], 1) * all(S) + r * (perk(S, "hand") ? .04 : .01)) * (1 + lvl(S, 0) * .2); // bread for one press
const squash = S => { S.d++; did(S, 0, 1); const big = S.d % BIG === 0; if (big) did(S, 5, 1); return { big, v: press(S) * (big ? BIGX : 1) }; }; // every 50th press makes a giant duck
const crate = (S, s) => { S.cr++; did(S, 4, 1); return (press(S) * 10 + rate(S) * Math.min(20, s * .2)) * (1 + lvl(S, 2) * .15); }; // a full crate leaves; s = seconds since the last one
const rate = S => { let r = 0; const k = all(S); for (let i = 0; i < 12; i++) if (S.m[i]) r += S.m[i] * MACHINES[i][3] * Math.pow(2, doubled(S.m[i])) * k; return r; }, flow = S => { const r = rate(S); return r + (perk(S, "auto") ? press(S, r) * 4 : 0); }; // flow: with the foot pedal
const earn = (S, v) => { S.b = Math.min(1e299, S.b + v); S.run = Math.min(1e299, S.run + v); S.all = Math.min(1e299, S.all + v); did(S, 3, v); return v; };
function buy(S, i, k = 1) { const c = cost(S, i, k); if (!(k > 0) || c > S.b * (1 + 1e-12)) return false; S.b = Math.max(0, S.b - c); S.m[i] += k; did(S, 2, k); return true; }
function dress(S, i) { const o = OUTFITS[i]; if (!o || has(S.o, i) || o[3] > S.b) return false; S.b -= o[3]; S.o += at(i); S.w[o[1]] = o[2]; return true; }
function grip(S) { const p = PRESS[S.h]; if (!p || p[0] > S.b) return false; S.b -= p[0]; S.h++; return true; }
const spent = S => PERKS.reduce((k, p, i) => k + (has(S.p, i) ? p[3] : 0), 0), left = S => S.f - spent(S);
function learn(S, i) { if (!PERKS[i] || has(S.p, i) || PERKS[i][3] > left(S)) return false; S.p += at(i); return true; }
const plume = S => 1 + stars(S, 3) * .03, due = S => Math.max(0, Math.floor(Math.pow(S.all / FIRST, ROOT) * plume(S)) - S.f); // feathers a flood would bring right now
const until = S => FIRST * Math.pow((S.f + due(S) + 1) / plume(S), 1 / ROOT) - S.all; // bread to the next feather
function flood(S) { const f = due(S); if (!f) return 0; S.f += f; S.z++; S.b = S.run = 0; S.h = 0; S.m = S.m.map((n, i) => (perk(S, "start") ? Math.min(n, [15, 10][i] || 0) : 0)); if (!perk(S, "keep")) { S.o = ""; S.w = {}; } S.ot = 0; S.od = S.od.map(q => (q[0] === 3 ? null : q)).filter(Boolean); return f; }
const over = S => ({ t: OVER.t * (perk(S, "ot") ? 2 : 1) + lvl(S, 5) * 2, rest: OVER.rest, x: Math.round(((perk(S, "crew") ? 5 : OVER.x) + stars(S, 2) * .1) * 10) / 10 });
function away(S, now) { // now in ms. What the factory made while nobody was looking
  const s = S.t ? Math.min((now - S.t) / 1000, perk(S, "week") ? 86400 : AWAY) : 0, k = s > 60 && !perk(S, "night") ? .5 : 1; S.t = now; if (!(s > 0)) return null; const u = LANDS.map((_, i) => (open(S, i) ? foam(S, i, srate(S, i) * s * k) : 0)), v = earn(S, rate(S) * s * k); return s > 60 && (v > 0 || u.some(Boolean)) ? { s, v, u } : null;
}
// rare ducks. The first 40 pages of the book open with the bread you've made, four more belong to every island and only turn up there
const PAGES = 40, OWN = 4, chapter = S => Math.min(PAGES, 6 + 2 * Math.max(0, Math.floor(Math.log10(Math.max(1, S.all)) - 3))), found = (S, i) => (i < PAGES ? i < chapter(S) : open(S, Math.floor((i - PAGES) / OWN))), wait = S => (perk(S, "eye") ? 35 : 70) * (1 - lvl(S, 3) * .02); // wait: seconds between two, on average
function rare(S, k, r) { const L = []; if (k >= 0 && r() < .6) for (let i = 0; i < OWN; i++) L.push(PAGES + k * OWN + i); else for (let i = 0; i < chapter(S); i++) L.push(i); const miss = L.filter(i => !has(S.bk, i)), Q = miss.length && r() < .5 ? miss : L; return Q[Math.floor(r() * Q.length)]; } // on island k (-1 the factory), mostly ones you don't have yet
function grab(S, id) { const isNew = !has(S.bk, id), was = tiers(S.bc[id] || 0); S.c++; S.bc[id] = (S.bc[id] || 0) + 1; did(S, 1, 1); const v = earn(S, Math.max(press(S) * 15, flow(S) * 150) * (perk(S, "luck") ? 3 : 1)), up = tiers(S.bc[id]); if (isNew) S.bk += at(id); return { isNew, v, tier: up > was ? up : 0 }; }
// orders: three at a time. did() counts, fill() hands one in, deal() hangs up new ones
function did(S, kind, n) { for (const q of S.od) if (q[0] === kind) q[2] = Math.min(q[1], q[2] + n); }
function deal(S, r) { while (S.od.length < SLOTS) { const L = ORDERS.map((_, i) => i).filter(i => ORDERS[i][1](S) && !S.od.some(q => q[0] === i)); if (!L.length) return; const i = L[Math.floor(r() * L.length)], n = ORDERS[i][2](S, r()); S.od.push([i, n, 0, ORDERS[i][3](n)]); } }
function fill(S, i, r) { const q = S.od[i]; if (!q || q[2] < q[1]) return 0; S.tk += q[3]; S.on++; S.od.splice(i, 1); deal(S, r); S.od.splice(i, 0, S.od.pop()); return q[3]; }
function swap(S, i, now, r) { if (!S.od[i] || now < S.sw) return false; const was = S.od.splice(i, 1)[0][0]; deal(S, r); for (let g = 0; g < 9 && S.od[S.od.length - 1][0] === was; g++) { S.od.pop(); deal(S, r); } S.od.splice(i, 0, S.od.pop()); S.sw = now + SWAP * 1000; return true; }
const fee = (S, i) => PRIZES[i][3] + PRIZES[i][4] * lvl(S, i); function prize(S, i) { if (!PRIZES[i] || lvl(S, i) >= PRIZES[i][2] || fee(S, i) > S.tk) return false; S.tk -= fee(S, i); S.tu[i]++; return true; }
const GOALS = [ // text, is it done, Nova XP. One at a time, in this order
  ["Press 15 ducks", S => S.d >= 15, 10], ["Buy a Mold", S => S.m[0] >= 1 || S.z, 10], ["Own 5 Molds", S => S.m[0] >= 5 || S.z, 10], ["Buy a Squeaker bench", S => S.m[1] >= 1 || S.z, 10], ["Give the ducks a bow tie", S => S.o.length >= 1 || S.z, 15], ["Own 10 Molds: they double", S => S.m[0] >= 10 || S.z, 15],
  ["Catch a rare duck", S => S.bk.length >= 1, 20], ["Open a Paint booth", S => S.m[2] >= 1 || S.z, 15], ["Fill a Test tub", S => S.m[3] >= 1 || S.z, 20], ["Own 3 outfits", S => S.o.length >= 3 || S.z, 20], ["Send out a Duck truck", S => S.m[4] >= 1 || S.z, 25], ["Catch 5 different rare ducks", S => S.bk.length >= 5, 30],
  ["Open a Corner shop", S => S.m[5] >= 1 || S.z, 30], ["Dig a Pond", S => S.m[6] >= 1 || S.z, 30], ["Bake a billion bread", S => S.all >= 1e9, 40], ["Launch a Barge", S => S.m[7] >= 1 || S.z, 40], ["Let the flood in", S => S.z >= 1, 80], ["Learn 2 tricks with golden feathers", S => S.p.length >= 2, 40],
  ["Catch 12 different rare ducks", S => S.bk.length >= 12, 50], ["Open a Water park", S => S.m[8] >= 1, 50], ["Build a Duck tower", S => S.m[9] >= 1, 60], ["Earn 50 golden feathers", S => S.f >= 50, 80], ["Launch a Rocket", S => S.m[10] >= 1, 80], ["Catch 25 different rare ducks", S => S.bk.length >= 25, 80],
  ["Dig a pond on the Moon", S => S.m[11] >= 1, 100], ["Own 100 of one machine", S => S.m.some(n => n >= 100), 80], ["Flood the place 5 times", S => S.z >= 5, 100], ["Earn 500 golden feathers", S => S.f >= 500, 120], ["Catch 40 different rare ducks", S => S.bk.length >= 40, 200], ["Wear the Halo", S => has(S.o, 15), 200],
  ["Fill 25 orders", S => S.on >= 25, 100], ["Bring a rare duck to gold", S => S.bc.some(n => tiers(n) >= 2), 120], ["Ship 1,000 crates", S => S.cr >= 1000, 120], ["Fill 250 orders", S => S.on >= 250, 200], ["Fill the duck book", S => S.bk.length >= 60, 250], ["Bring 20 rare ducks to rainbow", S => S.bc.filter(n => tiers(n) >= 3).length >= 20, 300],
];
const the = n => n.toLowerCase(), SHORE = LANDS.map((L, k) => [["Lay the first plank to the next island", S => S.e[k].b >= 1, 40], ["Finish the bridge", S => open(S, k), 150], // the goals of every island, each with a counter of its own (e[k].g)
  ...(k ? [[`Own a ${the(L.mach[0][0])}`, S => S.e[k].m[0] >= 1, 20], [`Own a ${the(L.mach[1][0])}`, S => S.e[k].m[1] >= 1, 30], ["Collect 10 stars here", S => stars(S, k) >= 10, 60], ["Catch a rare duck that only lives here", S => [0, 1, 2, 3].some(i => has(S.bk, PAGES + k * OWN + i)), 60], [`Own a ${the(L.mach[4][0])}`, S => S.e[k].m[4] >= 1, 100], ["Collect 20 stars here", S => stars(S, k) >= 20, 120], [`Own a ${the(L.mach[5][0])}`, S => S.e[k].m[5] >= 1, 150], [`${L.up}: get all five`, S => S.e[k].s.length >= 5, 200], ["Collect 32 stars here", S => stars(S, k) >= 32, 200]]
    : [["Buy a Bubble wand", S => S.e[0].m[0] >= 1, 15], ["Own 10 Bubble wands: they double", S => S.e[0].m[0] >= 10, 20], ["Start a Soap mill", S => S.e[0].m[1] >= 1, 25], ["Mix the first scent", S => S.e[0].s.length >= 1, 30], ["Switch on a Foam fountain", S => S.e[0].m[2] >= 1, 40], ["Plant a Sponge farm", S => S.e[0].m[3] >= 1, 50], ["10 stars on the island", S => stars(S, 0) >= 10, 60], ["Fire a Bath bomb cannon", S => S.e[0].m[4] >= 1, 80], ["Heat a Steam house", S => S.e[0].m[5] >= 1, 100], ["25 stars on the island", S => stars(S, 0) >= 25, 120], ["Launch a Toy submarine", S => S.e[0].m[6] >= 1, 150], ["Light the Lighthouse", S => S.e[0].m[7] >= 1, 200], ["Mix all six scents", S => S.e[0].s.length >= 6, 200]])]);
// one press at a time: a hand does up to about 8 a second. Something that never gets tired (far too fast, or as even as a clock) gets one a second until it stops for three
function hands() { let pool = 5, last = -1e9, tired = false, one = 0, gaps = []; return t => { const gap = t - last; last = t; if (gap > 3000) { tired = false; gaps = []; } else { gaps.push(gap); if (gaps.length > 40) gaps.shift(); if (gaps.length === 40 && !tired) { const m = gaps.reduce((a, b) => a + b) / 40, d = Math.sqrt(gaps.reduce((a, b) => a + (b - m) ** 2, 0) / 40); if (m < 55 || (m < 400 && d < Math.max(1.5, m * .035))) { tired = true; one = t; return "tired"; } } }
  if (tired) { if (t - one < 1000) return ""; one = t; return "ok"; } pool = Math.min(5, pool + gap * .008); if (pool < 1) return ""; pool--; return "ok"; }; }
const UNITS = ["", "K", "M", "B", "T", "Qa", "Qi", "Sx", "Sp", "Oc", "No", "Dc", "UDc", "DDc", "TDc"];
function say(v) { if (!(v > 0)) return "0"; if (v < 10) return String(Math.round(v * 10) / 10); if (v < 1000) return String(Math.floor(v)); let e = Math.floor(Math.log10(v) / 3); if (e >= UNITS.length) return v.toExponential(2).replace("e+", "e"); let x = v / Math.pow(1000, e); if (x >= 999.5 && e + 1 < UNITS.length) { x /= 1000; e++; } return (x < 10 ? (Math.floor(x * 100) / 100).toFixed(2) : x < 100 ? (Math.floor(x * 10) / 10).toFixed(1) : Math.floor(x)) + UNITS[e]; }
root.DW = { MACHINES, OUTFITS, PRESS, PERKS, GOALS, STEPS, FEATHER, CATCH, LANDS, SHORE, PRIZES, ORDERS, TIERS, TIER, PLANKS, STAR, GATE, BIG, CRATE, PAGES, OWN, fresh, mend, has, perk, doubled, next, cost, most, each, press, squash, crate, rate, flow, all, earn, buy, dress, grip, spent, left, learn, due, until, flood, over, away, chapter, found, wait, rare, grab, tiers, shine, say, UNITS, open, reach, near, purse, plank, lay, stars, sall, srate, pump, scost, smost, foam, sbuy, smell, did, deal, fill, swap, fee, prize, lvl, hands };
})(typeof window !== "undefined" ? window : globalThis);
