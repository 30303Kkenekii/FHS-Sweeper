// Duckworks: the factory's numbers. No drawing, no network, no clock of its own: the page (duckworks.html) hands in the time.
// S is a save. Machines make bread every second, outfits and rare ducks multiply it, a flood starts over for golden feathers.
// Saves use the places in MACHINES, OUTFITS, PERKS, GOALS and in BOOK (duckart.js): only add at the end, never reorder.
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
const num = (v, d = 0) => (typeof v === "number" && v >= 0 && v < 1e300 ? v : d);
const fresh = () => ({ v: 1, n: 0, b: 0, run: 0, all: 0, d: 0, m: MACHINES.map(() => 0), o: "", w: {}, h: 0, f: 0, p: "", bk: "", c: 0, z: 0, g: 0, t: 0, ot: 0, x: "", xn: 0 });
// b bread now, run bread since the last flood, all bread ever, d ducks ever, m machines, o outfits owned (letters), w what the ducks wear, h press upgrades, f feathers ever, p perks (letters), bk rare ducks caught (letters), c catches, z floods, g goals done, t last seen, ot when overtime is ready
const at = i => String.fromCharCode(65 + i), has = (t, i) => t.includes(at(i)), perk = (S, k) => has(S.p, PERKS.findIndex(p => p[0] === k)), letters = (t, n) => (typeof t === "string" ? [...new Set(t)].filter(c => c.charCodeAt(0) - 65 >= 0 && c.charCodeAt(0) - 65 < n).join("") : "");
function mend(o) { // any save, old or broken, becomes one that works
  const S = fresh(); if (!o || typeof o !== "object") return S;
  for (const k of ["n", "b", "run", "all", "d", "f", "c", "z", "t", "ot", "xn"]) S[k] = num(o[k]); S.f = Math.floor(S.f); S.g = Math.min(GOALS.length, Math.floor(num(o.g))); S.h = Math.min(PRESS.length, Math.floor(num(o.h)));
  S.m = MACHINES.map((_, i) => Math.floor(num(Array.isArray(o.m) ? o.m[i] : 0))); S.o = letters(o.o, OUTFITS.length); S.p = letters(o.p, PERKS.length); S.bk = letters(o.bk, 60); S.x = typeof o.x === "string" ? o.x.slice(0, 10) : "";
  if (o.w && typeof o.w === "object") for (const k of ["hat", "eyes", "neck", "back", "fin"]) if (OUTFITS.some((x, i) => x[1] === k && x[2] === o.w[k] && has(S.o, i))) S.w[k] = o.w[k]; return S;
}
const doubled = n => STEPS.filter(s => n >= s).length, next = n => STEPS.find(s => s > n) || 0;
const cost = (S, i, k = 1) => MACHINES[i][2] * (perk(S, "deal") ? .8 : 1) * Math.pow(GROW, S.m[i]) * (Math.pow(GROW, k) - 1) / (GROW - 1);
function most(S, i) { return Math.max(0, Math.floor(Math.log(S.b * (GROW - 1) / cost(S, i, 1) + 1 + 1e-9) / Math.log(GROW))); } // how many you can pay for
const all = S => OUTFITS.reduce((k, o, i) => (has(S.o, i) ? k * o[4] : k), 1) * (1 + S.f * FEATHER) * (1 + S.bk.length * CATCH) * (perk(S, "egg") ? 3 : 1);
const each = (S, i) => MACHINES[i][3] * Math.pow(2, doubled(S.m[i])) * all(S); // bread a second from one of them
const press = (S, r = rate(S)) => PRESS.slice(0, S.h).reduce((k, p) => k * p[1], 1) * all(S) + r * (perk(S, "hand") ? .04 : .01); // bread for one press
const rate = S => { let r = 0; const k = all(S); for (let i = 0; i < 12; i++) if (S.m[i]) r += S.m[i] * MACHINES[i][3] * Math.pow(2, doubled(S.m[i])) * k; return r; }, flow = S => { const r = rate(S); return r + (perk(S, "auto") ? press(S, r) * 4 : 0); }; // flow: with the foot pedal
const earn = (S, v) => { S.b = Math.min(1e299, S.b + v); S.run = Math.min(1e299, S.run + v); S.all = Math.min(1e299, S.all + v); return v; };
function buy(S, i, k = 1) { const c = cost(S, i, k); if (!(k > 0) || c > S.b * (1 + 1e-12)) return false; S.b = Math.max(0, S.b - c); S.m[i] += k; return true; }
function dress(S, i) { const o = OUTFITS[i]; if (!o || has(S.o, i) || o[3] > S.b) return false; S.b -= o[3]; S.o += at(i); S.w[o[1]] = o[2]; return true; }
function grip(S) { const p = PRESS[S.h]; if (!p || p[0] > S.b) return false; S.b -= p[0]; S.h++; return true; }
const spent = S => PERKS.reduce((k, p, i) => k + (has(S.p, i) ? p[3] : 0), 0), left = S => S.f - spent(S);
function learn(S, i) { if (!PERKS[i] || has(S.p, i) || PERKS[i][3] > left(S)) return false; S.p += at(i); return true; }
const due = S => Math.max(0, Math.floor(Math.pow(S.all / FIRST, ROOT)) - S.f); // feathers a flood would bring right now
const until = S => FIRST * Math.pow(S.f + due(S) + 1, 1 / ROOT) - S.all; // bread to the next feather
function flood(S) { const f = due(S); if (!f) return 0; S.f += f; S.z++; S.b = S.run = 0; S.h = 0; S.m = S.m.map((n, i) => (perk(S, "start") ? Math.min(n, [15, 10][i] || 0) : 0)); if (!perk(S, "keep")) { S.o = ""; S.w = {}; } S.ot = 0; return f; }
const over = S => ({ t: OVER.t * (perk(S, "ot") ? 2 : 1), rest: OVER.rest, x: perk(S, "crew") ? 5 : OVER.x });
function away(S, now) { // now in ms. What the factory made while nobody was looking
  const s = S.t ? Math.min((now - S.t) / 1000, perk(S, "week") ? 86400 : AWAY) : 0; S.t = now; if (!(s > 60)) { if (s > 0) earn(S, rate(S) * s); return null; } const v = rate(S) * s * (perk(S, "night") ? 1 : .5); earn(S, v); return v > 0 ? { s, v } : null;
}
// rare ducks. book = how many pages the duck book has; two more open with the bread you've made
const chapter = (S, pages) => Math.min(pages, 6 + 2 * Math.max(0, Math.floor(Math.log10(Math.max(1, S.all)) - 3))), wait = S => (perk(S, "eye") ? 35 : 70); // seconds between two, on average
function rare(S, pages, r1, r2) { const open = chapter(S, pages), miss = []; for (let i = 0; i < open; i++) if (!has(S.bk, i)) miss.push(i); return miss.length && r1 < .5 ? miss[Math.floor(r2 * miss.length)] : Math.floor(r2 * open); } // mostly ones you don't have yet
function grab(S, id) { const isNew = !has(S.bk, id); S.c++; const v = earn(S, Math.max(press(S) * 15, flow(S) * 150) * (perk(S, "luck") ? 3 : 1)); if (isNew) S.bk += at(id); return { isNew, v }; }
const GOALS = [ // text, is it done, Nova XP. One at a time, in this order
  ["Press 15 ducks", S => S.d >= 15, 10], ["Buy a Mold", S => S.m[0] >= 1 || S.z, 10], ["Own 5 Molds", S => S.m[0] >= 5 || S.z, 10], ["Buy a Squeaker bench", S => S.m[1] >= 1 || S.z, 10], ["Give the ducks a bow tie", S => S.o.length >= 1 || S.z, 15], ["Own 10 Molds: they double", S => S.m[0] >= 10 || S.z, 15],
  ["Catch a rare duck", S => S.bk.length >= 1, 20], ["Open a Paint booth", S => S.m[2] >= 1 || S.z, 15], ["Fill a Test tub", S => S.m[3] >= 1 || S.z, 20], ["Own 3 outfits", S => S.o.length >= 3 || S.z, 20], ["Send out a Duck truck", S => S.m[4] >= 1 || S.z, 25], ["Catch 5 different rare ducks", S => S.bk.length >= 5, 30],
  ["Open a Corner shop", S => S.m[5] >= 1 || S.z, 30], ["Dig a Pond", S => S.m[6] >= 1 || S.z, 30], ["Bake a billion bread", S => S.all >= 1e9, 40], ["Launch a Barge", S => S.m[7] >= 1 || S.z, 40], ["Let the flood in", S => S.z >= 1, 80], ["Learn 2 tricks with golden feathers", S => S.p.length >= 2, 40],
  ["Catch 12 different rare ducks", S => S.bk.length >= 12, 50], ["Open a Water park", S => S.m[8] >= 1, 50], ["Build a Duck tower", S => S.m[9] >= 1, 60], ["Earn 50 golden feathers", S => S.f >= 50, 80], ["Launch a Rocket", S => S.m[10] >= 1, 80], ["Catch 25 different rare ducks", S => S.bk.length >= 25, 80],
  ["Dig a pond on the Moon", S => S.m[11] >= 1, 100], ["Own 100 of one machine", S => S.m.some(n => n >= 100), 80], ["Flood the place 5 times", S => S.z >= 5, 100], ["Earn 500 golden feathers", S => S.f >= 500, 120], ["Fill the duck book", S => S.bk.length >= 40, 200], ["Wear the Halo", S => has(S.o, 15), 200],
];
const UNITS = ["", "K", "M", "B", "T", "Qa", "Qi", "Sx", "Sp", "Oc", "No", "Dc", "UDc", "DDc", "TDc"];
function say(v) { if (!(v > 0)) return "0"; if (v < 10) return String(Math.round(v * 10) / 10); if (v < 1000) return String(Math.floor(v)); let e = Math.floor(Math.log10(v) / 3); if (e >= UNITS.length) return v.toExponential(2).replace("e+", "e"); let x = v / Math.pow(1000, e); if (x >= 999.5 && e + 1 < UNITS.length) { x /= 1000; e++; } return (x < 10 ? (Math.floor(x * 100) / 100).toFixed(2) : x < 100 ? (Math.floor(x * 10) / 10).toFixed(1) : Math.floor(x)) + UNITS[e]; }
root.DW = { MACHINES, OUTFITS, PRESS, PERKS, GOALS, STEPS, FEATHER, CATCH, fresh, mend, has, perk, doubled, next, cost, most, each, press, rate, flow, all, earn, buy, dress, grip, spent, left, learn, due, until, flood, over, away, chapter, wait, rare, grab, say };
})(typeof window !== "undefined" ? window : globalThis);
