// Depth's rules, with no drawing and no network (depth.html does those). The game was called Fathom until Dec 24, 2026: `fa` paths and `FA` are the same thing.
// FA.Run is one dive: players, the swarm, weapons, pickups. FA.META is everything you keep: gear, dock upgrades, divers, logbook.
(function (root) {
"use strict";
const TAU = Math.PI * 2, { min, max, floor, sqrt, sin, cos, atan2, abs } = Math, TICK = 60;
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const rng = seed => { let a = seed >>> 0; return () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; };

// ===== weapons. Every list has 7 numbers: levels 1 to 6, then the evolved version =====
const WEAPONS = {
  // gun: the one you carry and aim. Everybody has exactly one, it takes no weapon slot, and only guns and the searchlight follow your aim
  harpoon: { gun: 1, n: "Harpoon Gun", evo: "Kraken Lance", need: "weights", d: "Long spears that go through several enemies.", dmg: [13, 16, 19, 22, 26, 30, 42], cnt: [1, 1, 2, 2, 3, 3, 4], cd: [48, 45, 45, 41, 38, 34, 26], prc: [1, 2, 2, 3, 3, 4, 99] },
  scatter: { gun: 1, n: "Scattergun", evo: "Nailstorm", need: "barb", d: "A wide blast of nails. Get close.", dmg: [9, 11, 14, 18, 23, 29, 46], cnt: [5, 5, 6, 7, 8, 9, 14], cd: [54, 52, 50, 47, 44, 40, 31], prc: [0, 0, 1, 1, 1, 2, 4] },
  rivet: { gun: 1, n: "Rivet Gun", evo: "Chain Gun", need: "coil", d: "Small shots, one right after the other.", dmg: [7, 9, 11, 13, 16, 19, 29], cnt: [1, 1, 1, 2, 2, 2, 3], cd: [17, 16, 15, 16, 14, 12, 7], prc: [0, 0, 0, 0, 1, 1, 2] },
  thumper: { gun: 1, n: "Thumper", evo: "Hull Breaker", need: "plate", d: "Slow, heavy shells that burst.", dmg: [27, 34, 42, 51, 61, 74, 100], cnt: [1, 1, 1, 1, 2, 2, 3], cd: [76, 72, 68, 64, 62, 56, 42], rad: [58, 62, 66, 70, 75, 80, 106] },
  bubbles: { n: "Bubble Ring", evo: "Maelstrom", need: "tank", d: "Heavy bubbles circle you and pop whatever they touch.", dmg: [42, 52, 64, 78, 95, 115, 160], cnt: [2, 3, 3, 4, 5, 6, 9], cd: [1, 1, 1, 1, 1, 1, 1] },
  sonar: { n: "Sonar", evo: "Whale Song", need: "lens", d: "A pulse all around you that hurts and pushes away.", dmg: [24, 31, 39, 49, 61, 76, 96], cnt: [1, 1, 1, 1, 1, 1, 1], cd: [146, 140, 133, 126, 118, 110, 92], rad: [115, 126, 140, 155, 170, 190, 280] },
  charges: { n: "Depth Charges", evo: "Seaquake", need: "shell", d: "Sinks charges into the thickest part of the swarm.", dmg: [42, 52, 64, 78, 94, 114, 150], cnt: [1, 1, 2, 2, 3, 3, 6], cd: [125, 120, 116, 110, 104, 96, 74], rad: [62, 66, 70, 75, 80, 86, 112] },
  eel: { n: "Shock Eel", evo: "Storm Eel", need: "coil", d: "Lightning that jumps from enemy to enemy.", dmg: [18, 23, 29, 36, 44, 54, 72], cnt: [3, 4, 5, 6, 7, 8, 16], cd: [84, 80, 76, 72, 66, 60, 36] },
  anchor: { n: "Anchor", evo: "Leviathan Anchor", need: "plate", d: "Swings out, crushes everything on its way and comes back.", dmg: [38, 48, 59, 73, 90, 110, 155], cnt: [1, 1, 1, 2, 2, 2, 4], cd: [118, 114, 110, 106, 98, 90, 68] },
  remora: { n: "Remora", evo: "Shark Pack", need: "magnet", d: "Loyal fish that hunt on their own.", dmg: [21, 27, 34, 42, 52, 63, 88], cnt: [1, 2, 2, 3, 3, 4, 7], cd: [1, 1, 1, 1, 1, 1, 1] },
  ink: { n: "Ink Trail", evo: "Black Tide", need: "fins", d: "You leave ink behind that slows and burns.", dmg: [9, 11, 14, 18, 23, 29, 42], cnt: [1, 1, 1, 1, 1, 1, 1], cd: [40, 38, 35, 32, 29, 26, 20], rad: [46, 50, 55, 60, 65, 71, 98] },
  torpedo: { n: "Torpedo", evo: "Warhead", need: "scope", d: "Homes in on the toughest enemy around.", dmg: [52, 65, 80, 97, 116, 140, 165], cnt: [1, 1, 1, 2, 2, 3, 4], cd: [160, 152, 146, 138, 126, 114, 82], rad: [52, 55, 58, 62, 66, 70, 96] },
  lamp: { n: "Searchlight", evo: "Lighthouse", need: "kelp", d: "A burning beam that sweeps where you're heading.", dmg: [9, 11, 13, 15, 18, 21, 22], cnt: [1, 1, 1, 1, 1, 1, 2], cd: [10, 10, 10, 9, 9, 8, 7], rad: [190, 205, 220, 238, 256, 278, 370] },
  buoy: { n: "Sentry Buoy", evo: "Battle Station", need: "barb", d: "Drops a buoy that stays put and shoots whatever comes close.", dmg: [12, 15, 19, 24, 30, 37, 54], cnt: [1, 1, 2, 2, 3, 3, 4], cd: [150, 144, 138, 130, 122, 112, 84], rad: [215, 222, 230, 240, 250, 262, 330] },
  vortex: { n: "Vortex Jar", evo: "The Drain", need: "chart", d: "Opens a whirlpool in the swarm that drags enemies together and grinds them down.", dmg: [6, 7, 9, 11, 13, 15, 16], cnt: [1, 1, 1, 2, 2, 2, 3], cd: [190, 182, 174, 166, 156, 144, 112], rad: [85, 92, 100, 108, 118, 128, 180] },
  saw: { n: "Buzz Saw", evo: "Butcher's Wheel", need: "plate", d: "A blade that jumps from enemy to enemy.", dmg: [16, 20, 24, 29, 34, 39, 39], cnt: [1, 1, 2, 2, 3, 3, 5], cd: [112, 108, 104, 98, 90, 82, 62], prc: [5, 6, 7, 8, 10, 12, 22] },
  frost: { n: "Frost Breath", evo: "Ice Age", need: "lens", d: "Cold that slows enemies down and freezes them solid.", dmg: [25, 31, 39, 48, 59, 72, 82], cnt: [1, 1, 1, 1, 1, 1, 1], cd: [74, 70, 66, 61, 56, 50, 40], rad: [150, 160, 172, 185, 200, 216, 250] },
  spine: { n: "Spine Traps", evo: "Needle Garden", need: "weights", d: "Leaves spiky traps behind you that burst when something touches them.", dmg: [38, 48, 59, 73, 90, 110, 138], cnt: [3, 4, 5, 6, 8, 9, 16], cd: [78, 74, 70, 65, 60, 54, 30], rad: [66, 70, 74, 79, 84, 90, 116] },
  whip: { n: "Kelp Whip", evo: "Strangler", need: "fins", d: "Lashes the closest enemies, then whatever is behind you.", dmg: [30, 37, 46, 56, 69, 84, 72], cnt: [1, 1, 1, 1, 1, 1, 1], cd: [58, 55, 52, 48, 44, 40, 30], rad: [135, 145, 156, 168, 182, 198, 250] },
  bell: { n: "Sunken Bell", evo: "Cathedral", need: "shell", d: "A ship's bell drops into the crowd and stuns it.", dmg: [42, 52, 64, 78, 92, 110, 114], cnt: [1, 1, 1, 1, 2, 2, 3], cd: [176, 168, 160, 150, 142, 130, 98], rad: [84, 90, 96, 103, 111, 120, 165] },
}, GUNS = Object.keys(WEAPONS).filter(k => WEAPONS[k].gun);
// gadgets: every diver takes one along (Q). name, what it does, seconds until the next use, the dive that has to be open. Level-ups can raise it to GMAX
const GADGETS = {
  snap: ["Cold Snap", "Freezes everything close to you and shatters shots", 22, 1], decoy: ["Dummy Diver", "The swarm goes after a dummy, and then it blows up", 24, 1], spring: ["Hot Spring", "Heals everyone who stays in it", 34, 1], slip: ["Slipstream", "Shoot forward, straight through the swarm", 11, 2],
  lock: ["Air Lock", "A dome that enemies and shots can't get into", 30, 3], net: ["Shock Net", "Drags enemies into one spot and shocks them", 20, 4], flare: ["Flare Gun", "Everyone hits 40% harder while it burns", 32, 5], tide: ["Riptide", "Sweeps away everything in front of you", 17, 6], call: ["Fish Call", "An animal comes and fights for you right away", 26, 2],
}, GMAX = 5;
// what a level-up gives once there's nothing left to raise: these never run out
const PLUS = { dmg: ["Sharper Still", "+8% damage", { dmg: .08 }], hpp: ["Tougher Still", "+10% max health", { hpp: .1 }], cdr: ["Faster Still", "Weapons fire 5% faster", { cdr: .05 }], area: ["Wider Still", "+6% weapon size", { area: .06 }], armor: ["Harder Still", "Take 2 less damage per hit", { armor: 2 }] };
// a weapon at level 6 takes up to FMAX fittings, each one once. Saves and other players see them as letters (their place in FITS): only add at the end
const FITS = {
  heavy: ["Heavier", "+35% damage"], quick: ["Faster", "+28% fire rate"], big: ["Bigger", "+25% size"], hunter: ["Boss Hunter", "+60% damage to bosses and big ones"], fire: ["Burning", "Sets enemies on fire"], cold: ["Chilling", "Slows what it hits"],
  burst: ["Bursting", "What it defeats blows up"], leech: ["Hungry", "Every kill heals you a little"], crit: ["Sharp", "+20% critical hits"], twin: ["Twin", "1 in 4 shots comes twice"],
}, FMAX = 3, FITK = Object.keys(FITS), NOFIT = { bubbles: ["quick", "twin"], remora: ["quick", "twin"], lamp: ["twin"], frost: ["cold"], ink: ["cold", "twin"] };
// Treasures: pick one of three each time you sink deeper, and in the second crate of those depths. Every one changes how you play, and you find each only once a run. Stats go in the third place, the rest is where p.has[...] is asked
const RELICS = {
  pearl: ["Black Pearl", "Every 30 pearls set off a blast around you"], crown: ["Drowned Crown", "+10% damage for every depth you sink in this run"], skin: ["Second Skin", "Every 20 seconds one hit does nothing"], storm: ["Storm in a Bottle", "Lightning hits something close to you every second"], jaw: ["Shark Jaw", "+60% damage to anything below a third of its health"],
  glass: ["Hourglass", "Your big move charges twice as fast"], dice: ["Loaded Dice", "+10% critical hits, +80% critical damage", { crit: .1, critd: .8 }], flip: ["Razor Flippers", "Dash is ready 40% sooner, and cuts what you pass"], medal: ["Spotless Medal", "+35% damage while you're above 90% health"], heart: ["Siren's Heart", "Every 60 kills heal a tenth of your health"],
  wind: ["Wind-up Key", "Your gadget is ready 35% sooner, and hits 60% harder"], mirror: ["Mirror Shard", "Your gun also shoots behind you"], eye: ["Giant's Eye", "+40% weapon size", { area: .4 }], cold: ["Cold Current", "Everything close to you is slowed"], map: ["Treasure Map", "+60% salvage, +2 crates if you win"], ring: ["Life Ring", "+1 second life, full health now"],
  sail: ["Silk Sail", "+20% swim speed, Double pickup range", { spd: .2, mag: 1 }], crust: ["Barnacle Coat", "Take 4 less damage per hit, +30% max health", { armor: 4, hpp: .3 }], box: ["Music Box", "Weapons fire 25% faster", { cdr: .25 }], arms: ["Spare Tentacle", "+1 to weapons that shoot", { cnt: 1 }], fly: ["Jar of Fireflies", "Combos hit 60% harder still"], tooth: ["Whale Tooth", "+50% gun damage", { gun: .5 }],
  nest: ["Crow's Nest", "See 25% further, +15% damage", { view: .25, dmg: .15 }], song: ["Whistle", "Every 30 seconds an animal comes to help"], scale: ["Rainbow Scale", "+1% damage for every glowing fish you beat in this run"], cage: ["Lobster Pot", "Glowing fish come twice as often, +20% experience", { wild: 1, xp: .2 }],
};
const PASSIVES = { // name, what it does, stat per level
  weights: ["Lead Weights", "+10% damage", { dmg: .1 }], tank: ["Spare Tank", "+6% max health, Ink and buoys last 15% longer", { dur: .15, hpp: .06 }], lens: ["Fresnel Lens", "+10% weapon size", { area: .1 }], shell: ["Nautilus Shell", "+15% max health", { hpp: .15 }], coil: ["Copper Coil", "Weapons fire 7% faster", { cdr: .07 }],
  plate: ["Hull Plate", "Take 1.5 less damage per hit", { armor: 1.5 }], magnet: ["Magnetite", "+28% pickup range, +4% experience", { mag: .28, xp: .04 }], fins: ["Long Fins", "+8% swim speed", { spd: .08 }], scope: ["Brass Scope", "+8% critical hits", { crit: .08 }], kelp: ["Healing Kelp", "Heal 0.5 health a second", { regen: .5 }],
  barb: ["Barbed Line", "+6% damage, +20% critical damage", { dmg: .06, critd: .2 }], chart: ["Sea Chart", "+8% experience, +4% swim speed", { xp: .08, spd: .04 }],
  glasses: ["Field Glasses", "See 8% further", { view: .08 }], food: ["Fish Food", "+30% glowing fish, +5% experience", { wild: .3, xp: .05 }],
};
const PMAX = 5, WMAX = 6;

// ===== enemies =====
const F = root.FISH, FOES = Object.fromEntries(F.LIST.filter(f => f.n).map(f => [f.id, f.n])); // everything that lives down there is in depthfish.js
// The places. LINE is their order from the surface down (new ones go at the end of ZONES, so numbers never change). A dive sinks through three of them. haz = what the water does there:
// stream (lanes that carry you), strike (marked spots that get hit), wave (a wall of water with gaps), whirl (pulls everything in), mine (old sea mines: come close and they go off)
const ZONES = [
  { n: "Sunlit Reef", haz: [] },
  { n: "Kelp Drop", haz: ["stream"] },
  { n: "The Squall", haz: ["stream", "strike"] },
  { n: "Thunderhead", haz: ["strike"] },
  { n: "The Monsoon", haz: ["wave", "stream"] },
  { n: "Black Water", haz: ["strike"], dark: true },
  { n: "The Eye", haz: ["whirl", "strike"], dark: true },
  { n: "Glow Garden", haz: ["stream", "strike"], dark: true },
  { n: "The Drowned City", haz: ["wave"], dark: true },
  { n: "The Minefield", haz: ["mine", "stream"], dark: true },
  { n: "Boiling Trench", haz: ["strike", "mine"], dark: true },
  { n: "The Crush", haz: ["wave", "mine", "whirl"], dark: true },
].map((z, i) => ({ ...z, ...F.HOME[i] }));
const LINE = [0, 1, 2, 3, 4, 5, 7, 8, 9, 10, 11, 6];
const BOSSES = [["King Crab", "crab", ["charge", "ring", "call"]], ["Old Moray", "eel", ["charge", "charge", "spiral"]], ["The Wrecker", "squid", ["ring", "call", "spiral"]], ["Stormwing", "ray", ["charge", "spiral", "ring"]], ["Vent Tortoise", "turtle", ["ring", "quake", "charge"]], ["Lantern Mother", "angler", ["spiral", "call", "charge", "ring"]], ["Grandfather Shell", "nautilus", ["spiral", "ring", "quake"]], ["The Pale Widow", "shark", ["charge", "call", "charge", "ring"]], ["Swallow-All", "gulper", ["quake", "charge", "spiral", "call"]], ["The Old Storm", "jelly", ["quake", "spiral", "call", "ring", "charge"]]];
// which three places a dive goes through: the first ten sink steadily down LINE to the Eye at 2,500 m. Past that is "below the map": the deep places in every mix, harder and harder
const DEEP = 10, MIX = [[8, 10, 6], [7, 9, 11], [5, 11, 6], [10, 8, 9], [9, 7, 6], [11, 5, 10], [8, 9, 6]];
const LAST = 60, tripOf = d => d <= DEEP ? LINE.slice(d - 1, d + 2) : MIX[(d - DEEP - 1) % 7], zoneOf = d => ZONES[tripOf(d)[0]], bossOf = d => BOSSES[(d - 1) % BOSSES.length], LEG = 250, meters = d => d * LEG; // every dive is 250 m
const ELITES = [85, 170, 255, 320], BOSS = 350, STAGE = [0, 116, 236]; // seconds
const SITE = { at: [38, 150, 275], r: 118, need: 6.5 * TICK, life: 48 * TICK };
// How one depth goes. After a boss you can keep sinking in the same run: those depths are shorter, skip the first place (you just came through it) and start where the last one stopped.
// heat = how many minutes further along the swarm already is
const FIRST = { stage: STAGE, elites: ELITES, boss: BOSS, sites: SITE.at, skip: 0, heat: 0, hp: 1 }, NEXT = { stage: [0, 78], elites: [36, 112], boss: 168, sites: [62], skip: 1, heat: 4.2, hp: 1.9 };
// A wall of water crosses the screen. It has gaps, always in the same places for everyone in a dive.
const WAVE = { first: 14, every: 44, warn: 4.5 * TICK, v: 9.5, deep: 105, start: 1000, lane: 800, gap: 230 };
const STREAM = { lane: 860, wide: 250, v: 1.55 }, STRIKE = { every: 2.7, warn: 66, r: 84 }, WHIRL = { first: 10, every: 27, last: 13, r: 430 }, MINE = { every: 3.4, near: 88, fuse: 48, r: 112, life: 26 * TICK };
// bargains between two places: something good, something bad. s = your stats, m = what changes for everyone
const PACTS = {
  greed: ["Heavy Pockets", "+70% salvage from this dive", "Enemies have 30% more health", {}, { sal: 1.7, hp: 1.3 }], crowd: ["Dinner Bell", "+35% experience", "A third more enemies", { xp: .35 }, { n: 1.35 }], glass: ["Cracked Visor", "+35% damage", "Hits hurt you 40% more", { dmg: .35 }, { hurt: 1.4 }],
  haste: ["Cold Blood", "Weapons fire 20% faster", "Enemies swim 15% faster", { cdr: .2 }, { sp: 1.15 }], lone: ["Cut the Line", "+15% critical hits", "Your pickup range shrinks by half", { crit: .15, mag: -.5 }, {}], split: ["Split Barrel", "+1 to weapons that shoot", "25% less max health", { cnt: 1, hpp: -.25 }, {}], tempest: ["Open the Sluice", "+2 crates if you win", "The water attacks twice as often", {}, { haz: 2, box: 2 }],
  chum: ["Blood in the Water", "Heal 1.2 health a second", "Enemies swim 20% faster", { regen: 1.2 }, { sp: 1.2 }], iron: ["Iron Coat", "Take 6 less damage per hit", "You swim 14% slower", { armor: 6, spd: -.14 }, {}], wide: ["Fisheye", "+35% weapon size", "Your weapons fire 12% slower", { area: .35, cdr: -.12 }, {}], bounty: ["Bounty Poster", "+1 crate if you win, +25% salvage", "Enemies hit 25% harder", {}, { box: 1, sal: 1.25, hurt: 1.25 }],
};
// weapons that work together: hits by one leave a mark, and the others hit marked enemies harder
const COMBO = { bubbles: ["soaked", 150], sonar: ["soaked", 150], ink: ["oiled", 90], anchor: ["cracked", 180], charges: ["cracked", 120], lamp: ["lit", 90], vortex: ["soaked", 120], frost: ["cracked", 150], bell: ["cracked", 180] };
const COMBO_ON = { eel: ["soaked", 1.7, "Shocks soaked enemies 70% harder"], torpedo: ["oiled", 1.7, "Sets oiled enemies on fire"], charges: ["oiled", 1.7, "Sets oiled enemies on fire"], harpoon: ["cracked", 1.6, "Pierces cracked enemies 60% harder"], remora: ["lit", 1.6, "Hunts enemies in the light 60% harder"], bubbles: ["lit", 1.4, "Pops enemies in the light 40% harder"], anchor: ["soaked", 1.4, "Crushes soaked enemies 40% harder"], buoy: ["cracked", 1.5, "Shoots cracked enemies 50% harder"], saw: ["soaked", 1.5, "Cuts soaked enemies 50% harder"], spine: ["lit", 1.5, "Hits enemies in the light 50% harder"], vortex: ["oiled", 1.6, "Sets oiled enemies on fire"], scatter: ["lit", 1.4, "Tears into enemies in the light 40% harder"], rivet: ["soaked", 1.4, "Punches through soaked enemies 40% harder"], thumper: ["oiled", 1.6, "Sets oiled enemies on fire"], whip: ["soaked", 1.5, "Whips soaked enemies 50% harder"] };
const MOVES = [ // big moves (E): you take one along. Saves use the position, so add new ones at the end
  ["Broadside", "24 harpoons in every direction"], ["Glass Shell", "Nothing can hurt you for 4 seconds"], ["Foghorn", "Stuns and throws back everything near you"], ["Carpet", "16 depth charges at once"], ["Overload", "All weapons fire three times as fast for 5 seconds"], ["Shipwreck", "8 anchors swing around you"], ["Feeding Time", "Pulls in every pearl and heals a quarter of your health"], ["Blackout", "Freezes the swarm for 4 seconds"], ["Salvo", "12 torpedoes for the toughest enemies"], ["Sunrise", "Burns away a third of everyone's health"], ["Garrison", "6 buoys at once, for 12 seconds"], ["Pull the Plug", "One giant whirlpool that drags in the whole swarm"], ["Kraken Arms", "Six huge arms smash everything around you for 6 seconds"], ["Double", "A second you fights beside you for 10 seconds"], ["Stampede", "Four schools of tuna race through the swarm"],
];
// Online the dive goes on while somebody picks an upgrade, so they sit in a bubble: nothing chases them, moves them or gets in. When it closes, everything close is thrown back
const CALM = { r: 135, wait: 10 * TICK, inv: 90, push: 250 };
// Enemy shots. Only one creature at a time gets to aim (gap = frames until the next one may), it glows while it does, and the shot is smaller than it looks
const SHOT = { r: 12, aim: 38, gap: 86, life: 230, max: 90 };
const AIM = { far: 640, bonus: .2, help: .13, thumb: .27 }; // shots you aim yourself hit 20% harder, and bend to an enemy that's nearly in line (more under a thumb)
// things that come by once in a while: a pack that races across, a medusa that heals the swarm (from the third dive on), and a golden ray that runs from you
const PACK = { every: 42, off: 24, warn: 62, v: 7.4 }, MEDUSA = { every: 54, r: 190, heal: .055 }, GOLD = { at: 0.52, life: 21 * TICK };
const GLIDE = .3; // how quickly you get going and stop
const DASH = { t: 11, v: 9.5, inv: 20, cd: 150 };
// how hard it is. HARD is for every dive, the rest is how fast it climbs: steeply down to 2,500 m, then slower
const VER = 10; // raise it when dives with an older page can't work together with this one
// how a dive gets harder by the minute (m): health and damage of the swarm, how many there can be at once, how many arrive a second. Measured so that it climbs steadily (see CLAUDE.md)
const CURVE = { hp: m => 1.05 + m * .36 + m * m * .085, dmg: m => 1 + m * .11, cap: m => 60 + m * 21, flow: m => 3.8 + m * .8, sp: m => 1.2 + m * .015 };
const HARD = { hp: 1.3, dmg: 1.68, n: 1.3, boss: 1.6 }, LEGS = { hp: l => Math.pow(1.44, l) * (1 + l * .6), dmg: l => 1 + l * .24 + l * l * .03, sp: l => 1 + .85 * (1 - Math.pow(.82, l)), n: l => 1 + min(l, 8) * .11 }, climb = (d, a, b, c) => Math.pow(a, min(d, DEEP) - 1) * Math.pow(b, clamp(d - DEEP, 0, 10)) * Math.pow(c, max(0, d - 20));
const foeHp = d => climb(d, 1.39, 1.1, 1.105), foeDmg = d => climb(d, 1.15, 1.035, 1.04), foeV = d => 1 + min(d - 1, 12) * .018, pay = d => climb(d, 1.34, 1.15, 1.15);

const BASE = { hp: 100, hpp: 0, dmg: 0, area: 0, cdr: 0, spd: 0, armor: 0, regen: 0, crit: .05, critd: 0, cnt: 0, mag: 0, xp: 0, sal: 0, luck: 0, dur: 0, rev: 0, rr: 1, boss: 0, slots: 5, gun: 0, hand: 0, rage: 0, view: 0, wild: 0 }, FAR = .8; // FAR: see at most this much further
const needXp = l => floor(1 + l * 4 + l * l * .66);
let uid = 1;
const letters = w => (w.fit || []).map(k => String.fromCharCode(97 + FITK.indexOf(k))).join(""), unletter = t => [...new Set(String(t || ""))].map(c => FITK[c.charCodeAt(0) - 97]).filter(Boolean).slice(0, FMAX); // fittings as text

const body = p => (p.bot ? BOTN : 1), BOTN = 1.6; // a bot brings more of the swarm along than a person, because part of it goes after the bot instead of you. The boss counts it as half a person
class Run {
  // players: [{ name, diver, start weapon, stats, local, look }]; seats keep their number for the whole dive
  constructor(o) {
    Object.assign(this, { dive: 1, online: false, seed: floor(Math.random() * 2147483647) }, o);
    this.R = rng(this.seed); this.t = 0; this.foes = []; this.shots = []; this.bullets = []; this.gems = []; this.pools = []; this.fx = []; this.ev = []; this.grid = new Map(); this.over = ""; this.kills = 0; this.boss = null; this.dealt = 0; this.far = {}; this.spawnAcc = 0; this.elite = 0; this.salvage = 0; this.crates = 0; this.box = {}; this.wave = null; this.waves = 0; this.wild = []; this.wildT = 600; this.giantT = 1; this.greets = 0; this.finds = []; this.book = F.tidy(this.book); this.slime = []; this.clouds = []; this.trip = tripOf(this.dive); this.stage = 0; this.stageT = -999; this.zone = ZONES[this.trip[0]]; this.water(); this.mod = { hp: 1, n: 1, sp: 1, hurt: 1, sal: 1, haz: 1, box: 0 }; this.strikes = []; this.strikeN = 0; this.mines = []; this.whirl = null; this.site = null; this.sites = 0; this.downAll = 0; this.leg = 0; this.from = this.dive; this.t0 = 0; this.plan = FIRST; this.rest = 0; this.volley = 0; this.pop = 0; this.props = []; this.domes = []; this.flare = 0; this.booms = []; this.near1 = 1; this.fat = 40; this.view = [860, 600];
    this.players = o.players.map((p, i) => this.addPlayer(p, i));
  }
  addPlayer(o, i) {
    const p = { ...o, i, x: (i - (this.players0 || 0)) * 60, y: 0, dx: 0, dy: 0, fx: 1, fy: 0, face: 1, w: [], pa: {}, lv: 1, xp: 0, picks: 0, choices: null, inv: 60, down: false, help: 0, kills: 0, did: {}, moved: 0, hurt: 0, dash: 0, dcd: 0, ult: 0, over: 0, pacts: 0, deal: {}, took: [], swept: 0, vx: 0, vy: 0, hand: false, hx: 1, hy: 0, aa: 0, av: 0, kick: 0, drones: [], gone: false, busy: false, by: {}, gad: { id: GADGETS[o.gad] ? o.gad : "snap", lv: 1, cd: 0 }, relics: 0, rel: [], has: {}, fit: {}, meta: { ...BASE, ...o.stats } };
    p.rev = p.meta.rev; p.rr = p.meta.rr; this.learn(p, GUNS.includes(p.gun) ? p.gun : "harpoon"); if (WEAPONS[p.start] && !WEAPONS[p.start].gun) this.learn(p, p.start); for (const w of p.w) w.lv = min(WMAX, 1 + (p.meta.deep | 0)); this.sum(p); p.hp = p.mhp; if (p.local) for (let k = 0; k < (p.meta.head | 0); k++) p.picks++; return p;
  }
  sum(p) { // everything that makes this diver stronger, added up
    const s = { ...p.meta }; for (const id in p.pa) { const e = PASSIVES[id][2]; for (const k in e) s[k] = (s[k] || 0) + e[k] * p.pa[id]; } for (const k in p.deal) s[k] = (s[k] || 0) + p.deal[k]; p.has = {}; for (const id of p.rel) { p.has[id] = true; const e = RELICS[id][2]; for (const k in e) s[k] = (s[k] || 0) + e[k]; } p.fit = {}; for (const w of p.w) if (w.fit && w.fit.length) { const f = p.fit[w.id] = {}; for (const k of w.fit) f[k] = true; }
    const was = p.mhp || 0; p.s = s; p.mhp = Math.max(20, Math.round(s.hp * (1 + s.hpp))); if (was && p.mhp > was) p.hp += p.mhp - was; if (p.hp > p.mhp) p.hp = p.mhp; p.cd = 1 / (1 + s.cdr); p.speed = 2.35 * (1 + min(.6, s.spd)); p.reach = 74 * max(.4, 1 + s.mag);
  }
  learn(p, id) { const w = p.w.find(w => w.id === id); if (w) w.lv = min(WMAX, w.lv + 1); else p.w.push({ id, lv: 1, evo: false, t: 20, a: 0 }); }
  num(w, k) { return WEAPONS[w.id][k][w.evo ? 6 : w.lv - 1]; }

  room() { return min(3, this.leg); } // every depth you sink further there's room for one more weapon and one more tool
  // ----- choosing upgrades -----
  treasures(p) { const left = Object.keys(RELICS).filter(k => !p.rel.includes(k) && !(p.bot && (k === "map" || k === "ring"))), out = []; while (out.length < 3 && left.length) out.push({ k: "rel", id: left.splice(floor(Math.random() * left.length), 1)[0] }); return out; }
  offer(p) { // three things to pick from; an evolution always shows up first
    const out = [], evo = p.w.filter(w => !w.evo && w.lv === WMAX && p.pa[WEAPONS[w.id].need]).map(w => ({ k: "evo", id: w.id })); out.push(...evo.slice(0, 3));
    const pool = []; for (const w of p.w) if (!w.evo && w.lv < WMAX) pool.push([{ k: "w", id: w.id, lv: w.lv + 1 }, 3]); for (const id in p.pa) if (p.pa[id] < PMAX) pool.push([{ k: "p", id, lv: p.pa[id] + 1 }, 2.4]);
    if (p.w.filter(w => !WEAPONS[w.id].gun).length < p.s.slots + this.room()) for (const id in WEAPONS) if (!WEAPONS[id].gun && !p.w.some(w => w.id === id)) pool.push([{ k: "w", id, lv: 1 }, .9 + p.s.luck]);
    if (Object.keys(p.pa).length < 5 + this.room()) for (const id in PASSIVES) if (!p.pa[id]) pool.push([{ k: "p", id, lv: 1 }, p.w.some(w => WEAPONS[w.id].need === id) ? 1.7 : .7]);
    if (p.gad.lv < GMAX) pool.push([{ k: "g", id: p.gad.id, lv: p.gad.lv + 1 }, 1.5]);
    for (const w of p.w) if (w.lv === WMAX && (w.fit || []).length < FMAX) { const l = FITK.filter(k => !(w.fit || []).includes(k) && !(NOFIT[w.id] || []).includes(k)); pool.push([{ k: "fit", id: w.id, f: l[floor(Math.random() * l.length)], lv: (w.fit || []).length + 1 }, 1.7]); }
    while (out.length < 3 && pool.length) { let r = Math.random() * pool.reduce((a, x) => a + x[1], 0), i = 0; while (i < pool.length - 1 && (r -= pool[i][1]) > 0) i++; out.push(pool.splice(i, 1)[0][0]); }
    const more = Object.keys(PLUS); while (out.length < 3) out.push({ k: "plus", id: more.splice(floor(Math.random() * more.length), 1)[0] }); return out;
  }
  bargains(p) { const left = Object.keys(PACTS).filter(k => !p.took.includes(k)), out = []; while (out.length < 2 && left.length) out.push({ k: "pact", id: left.splice(floor(Math.random() * left.length), 1)[0] }); return [...out, { k: "calm" }]; }
  open(p) { if (p.pacts > 0 && !p.choices) { p.choices = this.bargains(p); p.wait = 0; p.dealing = true; return p.choices; } if (p.relics > 0 && !p.choices) { const l = this.treasures(p); if (l.length) { p.choices = l; p.wait = 0; p.finding = true; return l; } p.picks += p.relics; p.relics = 0; } if (p.picks > 0 && !p.choices) { p.choices = this.offer(p); p.wait = 0; } return p.choices; }
  reroll(p) { if (p.choices && !p.dealing && p.rr > 0) { p.rr--; p.choices = p.finding ? this.treasures(p) : this.offer(p); return true; } return false; }
  pick(p, i) {
    const c = p.choices && p.choices[i]; if (!c) return; p.choices = null; if (p.dealing) { p.dealing = false; p.pacts--; if (c.k === "calm") p.hp = min(p.mhp, p.hp + p.mhp * .35); else { const D = PACTS[c.id]; p.took.push(c.id); for (const k in D[3]) p.deal[k] = (p.deal[k] || 0) + D[3][k]; for (const k in D[4]) if (k === "box") this.mod.box += D[4][k]; else this.mod[k] *= D[4][k]; } this.sum(p); p.inv = max(p.inv, 50); this.calmEnd(p); return; }
    if (p.finding) { p.finding = false; p.relics--; p.rel.push(c.id); if (c.id === "map") { this.mod.sal *= 1.6; this.mod.box += 2; } this.sum(p); if (c.id === "ring") { p.rev++; p.hp = p.mhp; } p.inv = max(p.inv, 50); this.ev.push({ k: "relic", p: p.i, id: c.id }); this.calmEnd(p); return; } p.picks--;
    if (c.k === "evo") { p.w.find(w => w.id === c.id).evo = true; this.ev.push({ k: "evo", p: p.i, id: c.id }); } else if (c.k === "w") this.learn(p, c.id); else if (c.k === "p") p.pa[c.id] = (p.pa[c.id] || 0) + 1; else if (c.k === "fit") { const w = p.w.find(w => w.id === c.id); w.fit = [...(w.fit || []), c.f]; } else if (c.k === "g") p.gad.lv = min(GMAX, p.gad.lv + 1); else if (c.k === "plus") { const D = PLUS[c.id][2]; for (const k in D) p.deal[k] = (p.deal[k] || 0) + D[k]; }
    this.sum(p); p.inv = max(p.inv, 40); this.calmEnd(p);
  }
  calmEnd(p) { // the bubble bursts, unless there's more to pick
    if (!this.online || p.bot || p.picks > 0 || p.pacts > 0 || p.relics > 0) return; p.busy = false; p.inv = max(p.inv, CALM.inv); this.fx.push({ k: "ring", x: p.x, y: p.y, r: CALM.push, t: 26, n: 26 });
    for (const e of this.foes) { if (e.boss) continue; const dx = e.x - p.x, dy = e.y - p.y, l = sqrt(dx * dx + dy * dy) || 1; if (l < CALM.push) { const k = 24 * (1 - l / CALM.push * .6); e.kx = dx / l * k; e.ky = dy / l * k; e.stun = max(e.stun || 0, e.elite ? 20 : 40); } }
  }
  prey() { return this.players.filter(p => !p.down && !p.gone && !p.busy); } // who the sea goes after
  gain(n) { for (const p of this.players) if (p.local && !p.gone) { p.xp += n * (1 + p.s.xp); while (p.xp >= needXp(p.lv)) { p.xp -= needXp(p.lv); p.lv++; p.picks++; this.ev.push({ k: "level", p: p.i }); } } }

  // ----- the sea -----
  dashCd(p) { return DASH.cd * max(.66, p.cd) * (p.has.flip ? .6 : 1); } // firing speed helps dash and gadgets only so far, or nothing could ever touch you
  dashNow(p) { // a quick burst that nothing can hurt, not even the wave
    if (p.down || p.gone || p.dcd > 0 || p.choices) return false; p.dash = DASH.t; p.dcd = this.dashCd(p); p.inv = max(p.inv, DASH.inv); p.ax = p.fx; p.ay = p.fy; this.ev.push({ k: "dash", p: p.i, x: p.x, y: p.y }); return true;
  }
  inGap(x, y, spare = 0) { const w = this.wave, m = (((-x * w.uy + y * w.ux + w.off) % WAVE.lane) + WAVE.lane) % WAVE.lane; return m > -spare && m < WAVE.gap + spare || m > WAVE.lane - spare; }
  front() { const w = this.wave; return w.c - WAVE.start + (w.t - WAVE.warn) * WAVE.v; } // how far the wall has come, measured along its way
  water() { const R = rng(this.seed + this.stage * 104729 + this.leg * 15485863), a = R() * TAU; this.flow = { ux: cos(a), uy: sin(a), a, off: R() * STREAM.lane }; this.cast = this.lineup(); } // which way the streams run in this place, and who lives there today
  lineup() { // six of the kinds a place is home to, so no two dives meet the same ones. Weak ones first
    const l = this.zone.foes, R = rng(this.seed + this.stage * 7753 + this.leg * 32452843 + 11), rest = l.map((k, i) => i).slice(1); while (rest.length > 5) rest.splice(floor(R() * rest.length), 1); return [l[0], ...rest.map(i => l[i])];
  }
  sight(p) { return 1 + min(FAR, p.s.view); } // how much further this diver sees
  pays() { return pay(this.dive); }
  find(kind, c, x, y) { if (F.has(this.book, kind, c)) return; this.book = F.mark(this.book, kind, c); this.finds.push(F.AT[kind] * 4 + c); this.ev.push({ k: "find", kind, c, x, y }); } // a color you didn't have yet
  life() { // friends, fish that glow, giants, slime on the ground and ink in the water
    F.wild(this); const L = (l) => { for (let i = l.length - 1; i >= 0; i--) if (--l[i].t <= 0) l.splice(i, 1); }; L(this.slime); L(this.clouds); const s = this.secs(), n = (this.leg ? [44] : [58, 176, 292])[this.moments | 0]; if (!this.rest && !this.boss && n && s >= n) { this.moments = (this.moments | 0) + 1; const dark = this.zone.dark ? 1 : 0, l = F.MOMENTS.filter(m => m[2] === dark && (this.leg || s >= m[3])), m = l[floor(Math.random() * l.length)]; for (const id of m[1]) F.comes(this, id); this.ev.push({ k: "moment", n: m[0] }); }
  }
  has(h) { return this.zone.haz.includes(h); }
  inStream(x, y) { const f = this.flow, m = (((-x * f.uy + y * f.ux + f.off) % STREAM.lane) + STREAM.lane) % STREAM.lane; return m < STREAM.wide; }
  mid() { const live = this.players.filter(p => !p.gone), n = live.length || 1; return [live.reduce((q, p) => q + p.x, 0) / n, live.reduce((q, p) => q + p.y, 0) / n]; }
  secs() { return max(0, this.t - this.t0) / TICK; } // since this depth began
  heat() { return this.plan.heat + this.secs() / 60; } // how far along the swarm is, in minutes
  crew() { return this.near1; } // how many divers the swarm counts with
  sink() { // on to the next place
    const s = this.secs(); if (this.stage < this.plan.stage.length - 1 && s >= this.plan.stage[this.stage + 1]) { this.stage++; this.stageT = this.t; this.waves = 0; this.wave = null; this.whirl = null; this.strikes.length = 0; this.mines.length = 0; this.last = this.zone; this.zone = ZONES[this.trip[this.stage]]; this.water(); this.ev.push({ k: "place", n: this.zone.n }); for (const p of this.players) if (p.local && !p.gone && !p.down) p.pacts++; }
  }
  weather() {
    const s = this.secs() - this.plan.stage[this.stage], h = this.mod.haz;
    if (this.has("stream")) { const f = this.flow; for (const p of this.players) if (p.local && !p.down && !p.gone && !p.busy && this.inStream(p.x, p.y)) { p.x += f.ux * STREAM.v; p.y += f.uy * STREAM.v; } for (const e of this.foes) if (!e.boss && this.inStream(e.x, e.y)) { e.x += f.ux * STREAM.v * .7; e.y += f.uy * STREAM.v * .7; } }
    if (this.has("strike") && s > 5 && this.t % floor(STRIKE.every * TICK / h) === 0) { // two are thrown about, every third one is meant for you
      const list = this.prey(), p = list[floor(Math.random() * list.length)]; if (p) { const near = ++this.strikeN % 3 === 0, a = Math.random() * TAU, d = near ? 20 : 120 + Math.random() * 240; this.strikes.push({ x: p.x + cos(a) * d + (near ? p.dx * 90 : 0), y: p.y + sin(a) * d * .8 + (near ? p.dy * 90 : 0), t: 0, r: STRIKE.r }); } }
    for (let i = this.strikes.length - 1; i >= 0; i--) { const q = this.strikes[i]; if (++q.t < STRIKE.warn) continue; if (q.t === STRIKE.warn) { this.ev.push({ k: "strike", x: q.x, y: q.y, r: q.r }); const me = this.players.find(p => p.local);
        this.near(q.x, q.y, q.r, e => { e.hit = 6; if (e.boss) return; e.hp -= e.mhp * (e.elite ? .08 : .7); if (e.hp <= 0) this.kill(e, me); }); for (const p of this.players) if (p.local && !p.down && !p.gone && p.inv <= 0 && (p.x - q.x) ** 2 + (p.y - q.y) ** 2 < (q.r + 6) ** 2) this.bite(p, p.mhp * .17 + p.s.armor); }
      if (q.t > STRIKE.warn + 14) this.strikes.splice(i, 1); }
    if (this.has("mine") && s > 4 && this.mines.length < 14 && this.t % floor(MINE.every * TICK / h) === 0) { const p = this.prey().find(p => p.local); if (p) { const a = Math.atan2(p.dy, p.dx) + (Math.random() - .5) * (p.dx || p.dy ? 2.6 : TAU), d = 330 + Math.random() * 190; this.mines.push({ x: p.x + cos(a) * d, y: p.y + sin(a) * d * .85, t: 0, age: 0, r: MINE.r }); } }
    for (let i = this.mines.length - 1; i >= 0; i--) { const q = this.mines[i]; q.age++; q.y += sin(q.age * .03 + q.x) * .12; if (!q.t) { if (q.age > 30 && this.players.some(p => p.local && !p.down && !p.gone && !p.busy && (p.x - q.x) ** 2 + (p.y - q.y) ** 2 < MINE.near ** 2)) { q.t = 1; this.ev.push({ k: "tick" }); } else if (q.age > MINE.life) this.mines.splice(i, 1); continue; } // it hurts the swarm even more
      if (++q.t < MINE.fuse) continue; this.mines.splice(i, 1); this.fx.push({ k: "boom", x: q.x, y: q.y, r: q.r, t: 20, n: 20, evo: true }); this.ev.push({ k: "strike", x: q.x, y: q.y, r: q.r }); const me = this.players.find(p => p.local); this.near(q.x, q.y, q.r, e => { e.hit = 6; if (e.boss) return; e.hp -= e.mhp * (e.elite ? .12 : .85); if (e.hp <= 0) this.kill(e, me); });
      for (const o of this.mines) if (!o.t && (o.x - q.x) ** 2 + (o.y - q.y) ** 2 < (q.r + 40) ** 2) o.t = MINE.fuse - 14; for (const p of this.players) if (p.local && !p.down && !p.gone && p.inv <= 0 && (p.x - q.x) ** 2 + (p.y - q.y) ** 2 < (q.r + 6) ** 2) this.bite(p, p.mhp * .24 + p.s.armor); }
    if (this.has("whirl")) { const n = floor((s - WHIRL.first) / (WHIRL.every / h)); if (!this.whirl && n >= 0 && this.whirlN !== n) { this.whirlN = n; const R = rng(this.seed + n * 7919 + 31 + this.leg * 104729), a = R() * TAU, [x, y] = this.mid(); this.whirl = { x: x + cos(a) * 330, y: y + sin(a) * 260, t: 0 }; this.ev.push({ k: "whirl" }); }
      const w = this.whirl; if (w) { if (++w.t > WHIRL.last * TICK) this.whirl = null; else { const pw = min(1, w.t / 90), pull = (o, k) => { const dx = w.x - o.x, dy = w.y - o.y, l = sqrt(dx * dx + dy * dy) || 1; if (l > WHIRL.r) return l; const v = k * pw * (1.25 - l / WHIRL.r); o.x += (dx / l + dy / l * .75) * v; o.y += (dy / l - dx / l * .75) * v; return l; };
        for (const e of this.foes) if (!e.boss) { if (pull(e, 2.6) < 46 && this.t % 12 === 0) { e.hp -= e.mhp * .2; e.hit = 6; if (e.hp <= 0) this.kill(e, this.players.find(p => p.local)); } } for (const g of this.gems) pull(g, 1.6); for (const p of this.players) if (p.local && !p.down && !p.gone && !p.busy && pull(p, 1.7) < 46 && p.inv <= 0 && pw === 1) this.bite(p, p.mhp * .12 + p.s.armor); } } }
  }
  wreck() { // a sunken safe: stay close until it opens
    const s = this.secs(); if (!this.site && this.sites < this.plan.sites.length && s >= this.plan.sites[this.sites]) { const p = this.alive().find(p => p.local); if (p) { const a = Math.random() * TAU; this.sites++; this.site = { x: p.x + cos(a) * 430, y: p.y + sin(a) * 340, t: 0, age: 0 }; this.ev.push({ k: "safe" }); } }
    const q = this.site; if (!q) return; const on = this.players.some(p => p.local && !p.down && !p.gone && (p.x - q.x) ** 2 + (p.y - q.y) ** 2 < SITE.r ** 2); q.on = on; q.t = max(0, q.t + (on ? 1 : -.35)); if (!on && ++q.age > SITE.life) { this.site = null; this.ev.push({ k: "lost safe" }); return; }
    if (q.t >= SITE.need) { this.site = null; for (const p of this.players) if (p.local && !p.gone) { p.picks++; p.hp = min(p.mhp, p.hp + p.mhp * .15); } for (let i = 0; i < 7; i++) { const a = i / 7 * TAU; this.gems.push({ k: "sal", v: (2 + Math.random() * 3) * pay(this.dive), x: q.x + cos(a) * 46, y: q.y + sin(a) * 40, t: 0 }); } this.ev.push({ k: "open", x: q.x, y: q.y }); }
  }
  ultNow(p) { // the big move you took along
    if (p.down || p.gone || p.ult < 1 || p.choices) return false; const i = p.move | 0, s = p.s, pw = this.might(), id = "move"; p.ult = 0; p.inv = max(p.inv, 40); this.ev.push({ k: "ult", p: p.i, i, x: p.x, y: p.y }); const ring = (r, n = 34) => this.fx.push({ k: "ring", x: p.x, y: p.y, r, t: n, n, evo: true, p }), all = (r, f) => this.near(p.x, p.y, r, (e, dx, dy) => { const l = sqrt(dx * dx + dy * dy) || 1; f(e, dx / l, dy / l); });
    if (i === 0) for (let k = 0; k < 24; k++) { const b = k / 24 * TAU; this.shots.push({ k: "harpoon", evo: true, x: p.x, y: p.y, vx: cos(b) * 9, vy: sin(b) * 9, r: 13, dmg: 78 * pw, prc: 99, t: 70, p, seen: [] }); }
    else if (i === 1) { p.inv = 240; p.shell = 240; } else if (i === 2) { ring(460); all(460, (e, x, y) => { this.hurt(e, 44 * pw, p, id, x * 26, y * 26); e.stun = 130; }); }
    else if (i === 3) for (let k = 0; k < 16; k++) { const b = k * 2.4, d = 50 + k * 19; this.shots.push({ k: "charges", evo: true, x: p.x, y: p.y, sx: p.x, sy: p.y, tx: p.x + cos(b) * d, ty: p.y + sin(b) * d * .85, t: 30 + k * 3, n: 30 + k * 3, r: 92, dmg: 55 * pw, p }); }
    else if (i === 4) p.over = 300; else if (i === 5) for (let k = 0; k < 8; k++) this.shots.push({ k: "anchor", evo: true, x: p.x, y: p.y, a: k / 8 * TAU, d: 0, r: 34, dmg: 42 * pw, t: 100, n: 100, far: 330, p, im: {} });
    else if (i === 6) { for (const g of this.gems) if (g.k === "xp" || g.k === "sal") g.to = p; p.hp = min(p.mhp, p.hp + p.mhp * .25); } else if (i === 7) { ring(520, 44); all(560, e => { e.stun = e.boss ? 60 : 240; }); }
    else if (i === 8) { const list = this.foes.filter(e => e.hp > 0 && (e.x - p.x) ** 2 + (e.y - p.y) ** 2 < 560 ** 2).sort((a, b) => b.hp - a.hp); for (let k = 0; k < 12; k++) { const b = k / 12 * TAU; this.shots.push({ k: "torpedo", evo: true, x: p.x, y: p.y, vx: cos(b) * 5, vy: sin(b) * 5, go: list[k % (list.length || 1)] || null, r: 84, dmg: 85 * pw, t: 170, p }); } }
    else if (i === 10) for (let k = 0; k < 6; k++) this.shots.push(this.buoy(p, p.x + cos(k / 6 * TAU) * 120, p.y + sin(k / 6 * TAU) * 120, 24 * pw, 300, 720, true)); else if (i === 11) this.shots.push({ k: "vortex", evo: true, x: p.x, y: p.y, r: 430, dmg: 11 * pw, t: 240, n: 240, pull: 3.4, p });
    else if (i === 12) this.props.push({ k: "kraken", x: p.x, y: p.y, t: 360, n: 360, r: 300, dmg: 24 * pw, p, arms: Array.from({ length: 6 }, (_, k) => ({ a: k / 6 * TAU, x: p.x + cos(k / 6 * TAU) * 190, y: p.y + sin(k / 6 * TAU) * 160, w: 0 })) });
    else if (i === 14) { for (let k = 0; k < 4; k++) for (const w of F.arrive(this, "tuna", p)) { w.pow = 26; w.sp *= 1.25; } }
    else if (i === 13) this.props.push({ k: "double", x: p.x + 40, y: p.y, t: 600, n: 600, r: 40, dmg: 38 * pw, p, look: p.look, a: 0, face: p.face });
    else { ring(620, 50); all(620, e => this.hurt(e, e.boss ? 160 * pw : e.mhp * (e.elite ? .2 : .34) + 12 * pw, p, id)); }
    return true;
  }
  might() { return foeHp(this.dive) * LEGS.hp(this.leg) * (1 + this.heat() * .45); } // what big moves and gadgets hit for, so they stay worth it all the way down
  gadgetNow(p) {
    const g = p.gad; if (p.down || p.gone || g.cd > 0 || p.choices) return false; const id = g.id, up = g.lv - 1, pw = this.might() * (1 + up * .25) * (p.has.wind ? 1.6 : 1), D = GADGETS[id], L = (dx, dy) => sqrt(dx * dx + dy * dy) || 1; g.n = g.cd = D[2] * TICK * max(.62, p.cd) * (1 - up * .06) * (p.has.wind ? .65 : 1); p.inv = max(p.inv, 24); this.ev.push({ k: "gadget", p: p.i, id, x: p.x, y: p.y });
    const prop = (o, t) => this.props.push({ k: id, x: p.x, y: p.y, t, n: t, lv: g.lv, p, ...o });
    if (id === "snap") { const r = 250 + up * 22; this.fx.push({ k: "ring", x: p.x, y: p.y, r, t: 30, n: 30, cold: true }); this.near(p.x, p.y, r, e => { e.stun = max(e.stun || 0, e.boss ? 40 : 140 + up * 22); this.hurt(e, 26 * pw, p, id); }); this.bullets = this.bullets.filter(b => (b.x - p.x) ** 2 + (b.y - p.y) ** 2 > r * r); }
    else if (id === "decoy") prop({ x: p.x - p.fx * 30, y: p.y - p.fy * 30, face: p.face, look: p.look, r: 150 + up * 14, dmg: 70 * pw }, 290 + up * 40); else if (id === "spring") prop({ r: 112 + up * 10, heal: .065 + up * .013 }, 360); else if (id === "lock") prop({ r: 128 + up * 9 }, 250 + up * 34);
    else if (id === "slip") { const x = p.x, y = p.y, far = 290 + up * 22; for (let d = 0; d <= far; d += 40) this.near(x + p.fx * d, y + p.fy * d, 46, (e, dx, dy) => { if (e.im.slip > this.t) return; e.im.slip = this.t + 5; const l = L(dx, dy); this.hurt(e, 80 * pw, p, id, dx / l * 9, dy / l * 9); }); p.x += p.fx * far; p.y += p.fy * far; p.inv = max(p.inv, 45); this.fx.push({ k: "slip", x, y, x2: p.x, y2: p.y, t: 20, n: 20 }); }
    else if (id === "net") { const e = this.closest(p.x + p.fx * 120, p.y + p.fy * 120, 330) || { x: p.x + p.fx * 190, y: p.y + p.fy * 190 }; prop({ x: e.x, y: e.y, r: 190 + up * 16, dmg: 11 * pw }, 120); } else if (id === "call") { this.helper(p); if (g.lv >= 3) this.helper(p); if (g.lv >= 5) this.helper(p); } else if (id === "flare") { this.flare = max(this.flare, 480 + up * 60); this.hot = 1.4 + up * .06; prop({}, 480 + up * 60); }
    else { const r = 400 + up * 30; this.fx.push({ k: "tide", x: p.x, y: p.y, a: atan2(p.fy, p.fx), r, t: 34, n: 34 }); this.near(p.x, p.y, r, (e, dx, dy) => { const l = L(dx, dy); if ((dx * p.fx + dy * p.fy) / l < .25 && l > 70) return; e.stun = max(e.stun || 0, e.boss ? 0 : 50); this.hurt(e, 42 * pw, p, id, p.fx * 34, p.fy * 34); }); this.bullets = this.bullets.filter(b => { const dx = b.x - p.x, dy = b.y - p.y, l = L(dx, dy); return l > r || (dx * p.fx + dy * p.fy) / l < .25; }); }
    return true;
  }
  helper(p) { const l = ["orca", "tuna", "dolphin", "cleaner", "whaleshark", "seahorse"], id = l[floor(Math.random() * l.length)]; F.arrive(this, id, p); this.ev.push({ k: "helper", kind: id, p: p.i }); }
  moveProps() { // gadgets that stay in the water for a while
    if (this.flare > 0) this.flare--; for (let i = this.props.length - 1; i >= 0; i--) { const q = this.props[i]; q.t--;
      if (q.k === "spring") { for (const p of this.players) if (p.local && !p.down && !p.gone && (p.x - q.x) ** 2 + (p.y - q.y) ** 2 < q.r * q.r) p.hp = min(p.mhp, p.hp + p.mhp * q.heal / TICK); }
      else if (q.k === "net") this.near(q.x, q.y, q.r, (e, dx, dy) => { const l = sqrt(dx * dx + dy * dy) || 1; if (!e.boss && l > 12) { const v = min(l, e.elite ? 1 : 4.2) / l; e.x -= dx * v; e.y -= dy * v; } if (q.t % 14 === 0) this.hurt(e, q.dmg, q.p, "net"); });
      else if (q.k === "kraken") { for (const m of q.arms) if (--m.w <= 0) { if (m.go) { m.go = false; this.blast(m.x, m.y, 92, q.dmg, q.p, "move", true); } const list = this.foes.filter(e => e.hp > 0 && (e.x - q.p.x) ** 2 + (e.y - q.p.y) ** 2 < 380 ** 2), e = list[floor(Math.random() * list.length)]; m.a = Math.random() * TAU; m.x = e ? e.x : q.p.x + cos(m.a) * 200; m.y = e ? e.y : q.p.y + sin(m.a) * 170; m.w = 34 + floor(Math.random() * 16); m.n = m.w; m.go = q.t > 40; } }
      else if (q.k === "double") { const e = this.closest(q.x, q.y, 480), o = q.p; q.x += (o.x - cos(o.av) * 62 - q.x) * .06; q.y += (o.y - 34 - q.y) * .06; if (e) { q.a = atan2(e.y - q.y, e.x - q.x); q.face = cos(q.a) > 0 ? 1 : -1; if (q.t % 15 === 0) this.shots.push({ k: "harpoon", evo: true, x: q.x, y: q.y, vx: cos(q.a) * 9, vy: sin(q.a) * 9, r: 10, dmg: q.dmg, prc: 3, t: 62, p: o, seen: [] }); } }
      if (q.t <= 0) { this.props.splice(i, 1); if (q.k === "decoy") this.blast(q.x, q.y, q.r, q.dmg, q.p, "decoy", true); } }
    this.domes = [...this.players.filter(p => p.busy && !p.gone && !p.down).map(p => ({ x: p.x, y: p.y, r: CALM.r, me: true })), ...this.props.filter(q => q.k === "lock").map(q => ({ x: q.x, y: q.y, r: q.r }))];
  }
  sea() {
    const s = this.secs() - this.plan.stage[this.stage]; if (!this.wave && this.has("wave") && s >= WAVE.first + this.waves * WAVE.every / this.mod.haz) {
      const R = rng(this.seed + this.waves * 7919 + this.stage + this.leg * 104729), a = R() * TAU, ux = cos(a), uy = sin(a), [mx, my] = this.mid(); this.waves++;
      this.wave = { a, ux, uy, t: 0, off: R() * WAVE.lane, c: mx * ux + my * uy, hit: new Set() }; this.ev.push({ k: "siren", n: this.waves }); }
    const w = this.wave; if (!w) return; if (++w.t < WAVE.warn) return; if (w.t === WAVE.warn) this.ev.push({ k: "wave" }); const F = this.front();
    for (const e of this.foes) { if (e.boss || e.hp <= 0) continue; const d = F - (e.x * w.ux + e.y * w.uy); if (d < -e.r || d > WAVE.deep || this.inGap(e.x, e.y)) continue; if (!e.elite) { e.x += w.ux * 6; e.y += w.uy * 6; }
      if (!w.hit.has(e.id)) { w.hit.add(e.id); e.hit = 6; e.hp -= e.mhp * (e.elite ? .06 : .55); if (e.hp <= 0) this.kill(e, this.players.find(p => p.local)); } } // it hits the swarm just as hard
    for (const p of this.players) { if (!p.local || p.down || p.gone || w.hit.has(p)) continue; const d = F - (p.x * w.ux + p.y * w.uy); if (d < -8 || d > WAVE.deep) continue; if (this.inGap(p.x, p.y, 12)) { if (d > WAVE.deep - 20 && !p.rode) { p.rode = true; this.ev.push({ k: "rode", p: p.i }); } continue; }
      if (p.inv > 0) continue; w.hit.add(p); p.swept = 40; this.bite(p, p.mhp * .3 + p.s.armor); this.ev.push({ k: "swept", p: p.i }); }
    if (F > w.c + WAVE.start) { for (const p of this.alive()) if (p.local) for (let i = 0; i < 2; i++) { const a = Math.random() * TAU; this.gems.push({ k: "sal", v: (2 + Math.random() * 2) * pay(this.dive), x: p.x + cos(a) * 190, y: p.y + sin(a) * 150, t: 0 }); } for (const p of this.players) p.rode = false; this.wave = null; } // the sea leaves something behind
  }

  // ----- the swarm -----
  alive() { return this.players.filter(p => !p.down && !p.gone); }
  near(x, y, r, f) { // every enemy within r of a spot
    const g = this.grid; const o = this.fat; for (let gy = floor((y - r - o) / 80), y1 = floor((y + r + o) / 80); gy <= y1; gy++) for (let gx = floor((x - r - o) / 80), x1 = floor((x + r + o) / 80); gx <= x1; gx++) { const c = g.get(gx * 4096 + gy); if (c) for (const e of c) if (e.hp > 0 && !(e.air > .25)) { const dx = e.x - x, dy = e.y - y, d = r + e.r; if (dx * dx + dy * dy < d * d && f(e, dx, dy) === false) return; } }
  }
  closest(x, y, r, skip) { let best = null, bd = r * r; const seek = e => { if (skip && skip(e)) return; const d = (e.x - x) ** 2 + (e.y - y) ** 2; if (d < bd) { bd = d; best = e; } }; for (const q of [min(r, 180), r]) { this.near(x, y, q, seek); if (best) break; } return best; }
  spot(far = 0) { const list = this.alive(), p = list[floor(Math.random() * list.length)] || this.players[0], a = Math.random() * TAU, r = far + Math.random() * 80, [w, h] = this.view; let vx = p.dx * 90, vy = p.dy * 90; return [p.x + cos(a) * (max(500, w / 2 + 70) + r) + vx, p.y + sin(a) * (max(410, h / 2 + 70) + r) + vy]; } // just outside of what you can see
  add(kind, x, y, o = {}) {
    const f = FOES[kind], m = this.heat(), n = (1 + (this.crew() - 1) * .22) * this.mod.hp, big = o.size || 1, kin = F.KIND[kind], g = o.size > 2 ? 1 : kin.giant ? .92 + Math.random() * .2 : F.girth(), hp = f[0] * Math.pow(g, 1.4) * CURVE.hp(m) * HARD.hp * LEGS.hp(this.leg) * foeHp(this.dive) * n * (o.hp || 1);
    const e = { id: uid++, kind, x, y, hp, mhp: hp, sp: f[1] / Math.pow(g, .35) * foeV(this.dive) * CURVE.sp(m) * LEGS.sp(this.leg) * this.mod.sp * (o.sp || 1) * (.9 + Math.random() * .2), dmg: f[2] * CURVE.dmg(m) * HARD.dmg * LEGS.dmg(this.leg) * foeDmg(this.dive) * (o.dmg || 1), r: f[3] * big * g, big, c: o.c ?? (o.size > 2 ? 3 : o.size > 1.5 ? max(1, F.coat({ odd: 1 })) : F.coat(kin)), xp: f[4] * (o.xp || 1) * g, im: {}, kx: 0, ky: 0, slow: 0, hit: 0, t: floor(Math.random() * 200), face: 1, mode: 0, ...o.set }; this.foes.push(e); return e;
  }
  bunch(kind, x, y) { // some kinds come together: a cloud, or a chain where everyone follows the one in front
    const n = F.KIND[kind].pack; if (!n) { this.add(kind, x, y); return 1; } const flock = Math.random() * TAU, a = Math.random() * TAU; let head = null; for (let i = 0; i < n; i++) { const e = kind === "snake" ? this.add(kind, x + cos(a) * i * 20, y + sin(a) * i * 20, { set: { head } }) : this.add(kind, x + (Math.random() - .5) * 90, y + (Math.random() - .5) * 90, { set: { flock, t: 0 } }); head = e; } return n * .4;
  }
  director() {
    const s = this.secs(), P = this.plan, n = this.crew(), h = this.heat(), mult = (1 + (n - 1) * .5) * this.mod.n * HARD.n * LEGS.n(this.leg), cap = min(230, CURVE.cap(h) * mult), z = this.cast, open = min(z.length, 2 + this.stage + (this.leg ? 1 : 0) + floor((s - P.stage[this.stage]) / 34)), strong = z.filter(k => !F.KIND[k].pack && k !== "thief" && k !== "flyer" && k !== "dumbo");
    if (!this.boss) this.spawnAcc += CURVE.flow(h) * mult / TICK; else this.spawnAcc += 1.1 * mult / TICK;
    while (this.spawnAcc >= 1) { this.spawnAcc--; if (this.foes.length >= cap) continue; const i = min(open - 1, floor(Math.pow(Math.random(), 1.35) * open)); this.spawnAcc -= this.bunch(z[i], ...this.spot()) - 1; }
    if ((this.t - this.t0) % (42 * TICK) === 0 && s > 5 && !this.boss) { // a school closes in from every side
      const list = this.prey(), p = list[floor(Math.random() * list.length)], k = min(56, 18 + floor(h * 6)), [w, H] = this.view; if (p) { for (let i = 0; i < k; i++) this.add(z[0], p.x + cos(i / k * TAU) * max(560, w / 2 + 60), p.y + sin(i / k * TAU) * max(470, H / 2 + 60), { xp: .6 }); this.ev.push({ k: "school" }); } }
    if (this.elite < P.elites.length && s >= P.elites[this.elite]) { const e = this.add(strong[min(strong.length - 1, 1 + this.elite)], ...this.spot(), { size: 1.9, hp: 15 + this.elite * 5, dmg: 1.4, sp: .9, xp: 8, set: { elite: true } }); this.elite++; this.ev.push({ k: "elite", kind: e.kind }); }
    const every = (n, off) => s > 8 && !this.boss && (this.t - this.t0) % (n * TICK) === off * TICK, mark = this.prey()[0];
    if (mark && (this.dive > 1 || s > 60) && every(PACK.every, PACK.off)) { const a = Math.random() * TAU, ux = cos(a), uy = sin(a), k = 6 + min(5, floor(h)), [w, H] = this.view, d = max(620, w / 2 + 90, H / 2 + 90); for (let i = 0; i < k; i++) { const o = (i - (k - 1) / 2) * 44, b = abs(i - (k - 1) / 2) * 26; this.add("barracuda", mark.x - ux * (d + b) - uy * o, mark.y - uy * (d + b) + ux * o, { xp: .7, sp: 1, set: { wait: PACK.warn, ux, uy, went: 0, sp: PACK.v } }); } this.ev.push({ k: "pack" }); }
    if (mark && (this.dive > 2 || this.leg) && every(MEDUSA.every, 33)) { this.add("medusa", ...this.spot(), {}); this.ev.push({ k: "medusa" }); }
    if (mark && !this.gold && !this.boss && s >= P.boss * GOLD.at) { this.gold = true; const a = Math.random() * TAU; this.add("ray", mark.x + cos(a) * 380, mark.y + sin(a) * 300, { size: 1.35, hp: 7, dmg: .5, sp: 1.9, xp: 5, c: 0, set: { gold: GOLD.life } }); this.ev.push({ k: "gold" }); }
    if (!this.boss && s >= P.boss) {
      const [name, kind, moves] = bossOf(this.dive), p = this.alive()[0] || this.players[0]; this.boss = this.add(kind, p.x + 420, p.y - 120, { size: 3.1, hp: 1, dmg: 1.5, sp: 1.05, xp: 30, set: { boss: true, moves, mv: -1, mt: 150 } });
      const b = this.boss; b.hp = b.mhp = 5200 * HARD.boss * P.hp * LEGS.hp(this.leg) * this.mod.hp * foeHp(this.dive) * (1 + (this.players.reduce((a, p) => a + (p.gone ? 0 : p.bot ? .5 : 1), 0) - 1) * .75); b.r = 58; b.sp = 1.15 * foeV(this.dive) * LEGS.sp(this.leg); this.ev.push({ k: "boss", n: name }); }
  }
  hurt(e, dmg, p, id, kx = 0, ky = 0) {
    if (e.hp <= 0) return; if (e.hard && !(e.stun > 0)) dmg *= .5; if (p.has.scale) dmg *= 1 + .01 * min(100, this.greets); const on = COMBO_ON[id]; const f = p.fit[id], h = p.has; if (on && (e.im[on[0]] || 0) > this.t) { dmg *= on[1] + (h.fly ? .6 : 0); if (on[0] === "oiled" && !(e.fire > 0)) { e.fire = 150; e.fd = dmg * .12; e.fp = p; } if (Math.random() < .3) this.fx.push({ k: "c", x: e.x, y: e.y, t: 16, n: 16, m: on[0] }); } const mk = COMBO[id]; if (mk) e.im[mk[0]] = this.t + mk[1]; if (f) { if (f.hunter && (e.boss || e.elite)) dmg *= 1.6; if (f.fire && !(e.fire > 0)) { e.fire = 120; e.fd = dmg * .1; e.fp = p; } if (f.cold) e.slow = max(e.slow, 50); }
    if (h.crown) dmg *= 1 + .1 * this.leg; if (h.jaw && e.hp < e.mhp * .34) dmg *= 1.6; if (h.medal && p.hp > p.mhp * .9) dmg *= 1.35; const s = p.s, crit = Math.random() < s.crit + (f && f.crit ? .2 : 0); if (s.rage) dmg *= 1 + s.rage * (1 - clamp(p.hp / p.mhp, 0, 1)); let d = dmg * (this.flare > 0 ? this.hot : 1) * (1 + s.dmg) * (crit ? 1.8 + s.critd : 1) * (e.boss || e.elite ? 1 + s.boss : 1);
    if (e.boss && this.online) { if (!p.local) return; this.dealt += d; }
    d = min(d, e.hp + 1); e.hp -= d; e.hit = 6; p.did[id] = (p.did[id] || 0) + d; if (!e.boss) { const k = e.heavy ? .06 : e.elite ? .15 : 1 / e.big; e.kx += kx * k; e.ky += ky * k; }
    if (this.fx.length < 90 && p.local) this.fx.push({ k: "n", x: e.x, y: e.y - e.r, v: d, c: crit, t: 34 });
    if (e.hp <= 0) { if (f && f.leech && p.local && !p.down) p.hp = min(p.mhp, p.hp + p.mhp * .0015); if (f && f.burst && this.t >= (p.burst || 0)) { p.burst = this.t + 10; this.booms.push([e.x, e.y, dmg * .7, p]); } this.kill(e, p); }
  }
  kill(e, p) {
    e.hp = 0; this.kills++; p.kills++; p.ult = min(1, p.ult + (e.elite ? .25 : .0035) * (p.has.glass ? 2 : 1)); if (p.has.heart && p.local && !p.down && p.kills % 60 === 0) p.hp = min(p.mhp, p.hp + p.mhp * .1); this.ev.push({ k: "kill", x: e.x, y: e.y, kind: e.kind, big: e.big, boss: e.boss, r: e.r, c: e.c }); if (!e.gold && !e.small) this.find(e.kind, e.c, e.x, e.y); if (F.KIND[e.kind].gift && !e.boss) F.gift(this, e); if (e.heavy) { p.ult = min(1, p.ult + .12); for (let i = 0; i < 6; i++) this.gems.push({ k: "sal", v: (2 + Math.random() * 3) * pay(this.dive), x: e.x + cos(i) * 46, y: e.y + sin(i) * 40, t: 0 }); this.gems.push({ k: "air", x: e.x, y: e.y + 20, t: 0 }); }
    if (e.loot) this.gems.push({ k: "xp", v: e.loot + min(e.loot, 14 * (1 + this.heat() * .4)), x: e.x, y: e.y + 10, t: 0 }); if (e.kind === "star" && !e.small && !e.boss && !this.rest) for (const d of [-1, 1]) { const q = this.add("star", e.x + d * 16, e.y, { hp: .3, xp: .4, c: e.c, set: { small: true } }); q.r = e.r * .62; q.sp *= 1.25; q.kx = d * 7; }
    let xp = e.xp * (1 + this.heat() * .1), m = this.gems.length > 260 ? this.gems[floor(Math.random() * 200)] : null; if (m && m.k === "xp") m.v += xp; else this.gems.push({ k: "xp", v: xp, x: e.x, y: e.y, t: 0 });
    const r = Math.random(); if (r < .035) this.gems.push({ k: "sal", v: (2 + Math.random() * 3) * pay(this.dive), x: e.x + 8, y: e.y, t: 0 }); else if (r < .0395) this.gems.push({ k: "air", x: e.x, y: e.y, t: 0 }); else if (r < .0415) this.gems.push({ k: "mag", x: e.x, y: e.y, t: 0 });
    if (e.gold) { for (let i = 0; i < 9; i++) this.gems.push({ k: "sal", v: (3 + Math.random() * 3) * pay(this.dive), x: e.x + cos(i * .7) * 40, y: e.y + sin(i * .7) * 34, t: 0 }); for (const q of this.players) if (q.local && !q.gone) q.picks++; this.golds = (this.golds | 0) + 1; this.ev.push({ k: "gold got" }); }
    if (e.elite) this.gems.push({ k: "crate", x: e.x, y: e.y, t: 0, rel: this.leg > 0 && this.elite >= this.plan.elites.length }); if (e.kind === "puffer" && !e.boss && this.t >= this.pop && !this.rest) { this.pop = this.t + 40; for (let i = 0; i < 6; i++) this.shoot(e, i / 6 * TAU, 1.5, .45, 62); } // its spines fly a short way
    if (e.boss && !this.rest) this.clear();
  }
  clear() { // the boss is down: the water calms and you choose. deeper() sinks on, surface() goes home
    if (this.rest || this.over) return; this.rest = 1; this.crates += 2 + this.mod.box; this.box[this.dive] = (this.box[this.dive] || 0) + 2 + this.mod.box; this.mod.box = 0; this.salvage += 60 * pay(this.dive) * (1 + this.leg * .25); this.bullets.length = this.strikes.length = this.mines.length = 0; this.wave = this.whirl = this.site = null; for (const e of this.foes) { if (!e.boss && e.hp > 0 && this.ev.length < 60) this.ev.push({ k: "kill", x: e.x, y: e.y, kind: e.kind, big: e.big, quiet: true }); e.hp = 0; }
    for (const p of this.players) if (p.local && !p.gone) { if (p.down) { p.down = false; p.hp = 0; } p.hp = min(p.mhp, p.hp + p.mhp * .4); p.inv = 120; for (const g of this.gems) if (!g.to) g.to = p; } this.ev.push({ k: "won", leg: this.leg, dive: this.dive });
    if (this.dive >= LAST) this.over = "won";
  }
  surface() { if (this.rest && !this.over) this.over = "won"; }
  deeper(at = this.t) { // the next 250 m. at = the tick it starts at, the same for everyone in the dive
    if (this.over) return; if (!this.rest) this.clear(); if (this.over) return; this.leg++; this.dive++; this.t0 = at; this.plan = NEXT; this.trip = tripOf(this.dive).slice(NEXT.skip); this.stage = 0; this.stageT = this.t; this.last = this.zone; this.zone = ZONES[this.trip[0]]; this.water();
    Object.assign(this, { rest: 0, gold: false, elite: 0, sites: 0, waves: 0, whirlN: undefined, spawnAcc: 0, boss: null, dealt: 0, far: {}, foes: [], volley: this.t + 240, moments: 0, slime: [], clouds: [] }); for (const p of this.players) { p.ult = max(p.ult, .5); if (p.local && !p.gone) p.relics++; } this.ev.push({ k: "deeper", dive: this.dive }, { k: "place", n: this.zone.n });
  }
  // ----- coming back to a dive: after a reload, or when a phone closed the page -----
  keep() { // everything about this run that can't be worked out again
    return { v: VER, dive: this.dive, leg: this.leg, from: this.from, t: this.t, t0: this.t0, seed: this.seed, rest: this.rest ? 1 : 0, pd: this.paid | 0, pt: this.paidT | 0, kills: this.kills, sal: Math.round(this.salvage), cr: this.crates, box: this.box, mod: this.mod, st: this.stage, gd: this.golds | 0, g1: this.gold ? 1 : 0, fi: this.finds, gr: this.greets,
      p: this.players.filter(p => p.local).map(p => ({ i: p.i, n: p.name, mv: p.move | 0, lk: p.look, tr: p.trail | 0, lv: p.lv, xp: Math.round(p.xp), pk: p.picks, pc: p.pacts, w: p.w.map(w => [w.id, w.lv, w.evo ? 1 : 0, letters(w)]), re: p.rel, rl: p.relics, bt: p.bot ? 1 : 0, wh: p.bot ? p.who | 0 : undefined, sg: p.gun, pa: p.pa, dl: p.deal, tk: p.took, hp: Math.round(p.hp), dn: p.down ? 1 : 0, rv: p.rev, rr: p.rr, ul: +p.ult.toFixed(2), g: [p.gad.id, p.gad.lv], did: Object.fromEntries(Object.entries(p.did).map(([k, v]) => [k, Math.round(v)])), by: p.by, k: p.kills, m: p.meta })) };
  }
  back(o, t = o.t) { // o: what keep() gave. t: the tick to go on from (online the dive went on without you). The swarm comes back by itself
    Object.assign(this, { dive: o.dive, leg: o.leg, from: o.from, t, t0: o.t0, seed: o.seed, kills: o.kills, salvage: o.sal, crates: o.cr, box: o.box || {}, mod: { ...this.mod, ...o.mod }, golds: o.gd | 0, gold: !!o.g1, paid: o.pd | 0, paidT: o.pt | 0 }); this.greets = o.gr | 0; this.finds = Array.isArray(o.fi) ? o.fi.filter(n => F.LIST[n >> 2]) : []; for (const n of this.finds) this.book = F.mark(this.book, F.LIST[n >> 2].id, n & 3); this.plan = this.leg ? NEXT : FIRST; this.trip = tripOf(this.dive).slice(this.plan.skip); this.stage = clamp(o.st | 0, 0, this.trip.length - 1);
    for (const q of o.p) { const p = this.players.find(p => p.local && p.i === q.i); if (!p) continue; Object.assign(p, { lv: q.lv, xp: q.xp, picks: q.pk, pacts: q.pc, w: q.w.filter(w => WEAPONS[w[0]]).map(([id, lv, e, f]) => ({ id, lv, evo: !!e, fit: unletter(f), t: 20, a: 0 })), rel: (q.re || []).filter(k => RELICS[k]), relics: q.rl | 0, pa: q.pa, deal: q.dl, took: q.tk, did: q.did, by: q.by || {}, kills: q.k, move: q.mv | 0, look: q.lk || p.look, rev: q.rv, rr: q.rr, ult: q.ul, meta: { ...BASE, ...q.m }, down: !!q.dn, inv: 200 }); { const g = p.w.find(w => WEAPONS[w.id].gun); if (g) p.gun = g.id; else this.learn(p, p.gun = GUNS.includes(p.gun) ? p.gun : "harpoon"); } if (GADGETS[q.g[0]]) p.gad = { id: q.g[0], lv: q.g[1], cd: 0 }; this.sum(p); p.hp = clamp(q.hp, p.down ? 0 : 1, p.mhp); }
    this.sync(); if (o.rest) { this.rest = 1; this.ev.push({ k: "won", leg: this.leg, dive: this.dive, again: true }); }
  }
  jump(t) { // go on from tick t without playing what was missed (a phone that was locked for a minute)
    if (t <= this.t) return; this.t = t; if (this.rest) return; this.sync(); this.wave = this.whirl = null; this.strikes.length = this.mines.length = this.bullets.length = 0; for (const p of this.players) if (p.local) p.inv = 150;
  }
  sync() { // set everything that depends on the time, without what you missed
    const s = this.secs(), P = this.plan, n = P.stage.length; while (this.stage < n - 1 && s >= P.stage[this.stage + 1]) { this.stage++; for (const p of this.players) if (p.local && !p.gone) p.pacts++; } this.zone = ZONES[this.trip[this.stage]]; this.last = null; this.stageT = -999; this.water();
    this.elite = P.elites.filter(x => x < s).length; this.sites = P.sites.filter(x => x < s).length; this.moments = (this.leg ? [44] : [58, 176, 292]).filter(x => x < s).length; const z = s - P.stage[this.stage]; this.waves = max(0, floor((z - WAVE.first) / (WAVE.every / this.mod.haz)) + 1); this.volley = this.t + 200;
  }
  shoot(e, a, v, k = .8, t = SHOT.life) { if (this.bullets.length < SHOT.max) { v *= min(1.5, 1 + this.leg * .07); this.bullets.push({ x: e.x, y: e.y, vx: cos(a) * v, vy: sin(a) * v, d: e.dmg * k, t, r: 7, by: e.boss ? "boss" : e.kind }); } }
  aims(e, D, far) { // true in the moment it shoots
    if (e.aim > 0) return --e.aim === 0; if (D < far && D > 70 && this.t >= this.volley && !this.rest) { e.aim = SHOT.aim; this.ev.push({ k: "aim" }); this.volley = this.t + max(40, SHOT.gap - min(12, this.dive) * 2.2 - this.heat() * 3 - this.leg * 5) * (this.boss ? 2 : 1); } return false;
  }
  moveFoes() {
    const live = this.prey(), calm = this.domes; this.out = max(1050, this.view[0] / 2 + 340); for (const q of this.props) if (q.k === "decoy") live.push({ x: q.x, y: q.y, fake: true }); this.grid.clear(); this.fat = 40; // fat = how big the biggest one is, so that near() looks far enough
    for (let i = this.foes.length - 1; i >= 0; i--) { const e = this.foes[i]; if (e.hp <= 0) { this.foes[i] = this.foes[this.foes.length - 1]; this.foes.pop(); continue; } if (e.r > this.fat) this.fat = e.r; const k = floor(e.x / 80) * 4096 + floor(e.y / 80), c = this.grid.get(k); if (c) c.push(e); else this.grid.set(k, [e]); }
    for (const e of this.foes) {
      if (e.ux !== undefined) { // a barracuda: waits in line, then goes straight through
        e.t++; if (e.hit) e.hit--; if (e.fire > 0 && --e.fire % 15 === 0) { this.hurt(e, e.fd, e.fp, "fire"); if (e.hp <= 0) continue; } if (e.stun > 0) { e.stun--; continue; } e.face = e.ux > 0 ? 1 : -1; if (e.wait > 0) { e.wait--; continue; } e.x += e.ux * e.sp + e.kx; e.y += e.uy * e.sp + e.ky; e.kx *= .8; e.ky *= .8; if ((e.went += e.sp) > 2100) { e.hp = 0; continue; }
        for (const q of live) if (q.local && q.inv <= 0 && (q.x - e.x) ** 2 + (q.y - e.y) ** 2 < (e.r * .8 + 11) ** 2) this.bite(q, e.dmg, e, e.kind); continue; }
      let p = null, bd = 1e9; for (const q of live) { const d = (q.x - e.x) ** 2 + (q.y - e.y) ** 2, f = q.fake ? d > 560 * 560 || e.boss ? 9 : .1 : 1; if (d * f < bd) { bd = d * f; p = q; } } if (p) bd = (p.x - e.x) ** 2 + (p.y - e.y) ** 2; e.t++; if (e.hit) e.hit--; if (e.slow) e.slow--; if (e.fire > 0 && --e.fire % 15 === 0) { this.hurt(e, e.fd, e.fp, "fire"); if (e.hp <= 0) continue; } if (e.stun > 0) { e.stun--; e.x += e.kx; e.y += e.ky; e.kx *= .82; e.ky *= .82; continue; }
      let near = false; if (!e.boss) for (const q of calm) { const dx = e.x - q.x, dy = e.y - q.y, l = sqrt(dx * dx + dy * dy) || 1, d = q.r + e.r - l; if (q.me && l < 1050) near = true; if (d > 0) { const v = min(7, 1.5 + d * .12); e.x += dx / l * v; e.y += dy / l * v; } }
      if (!p) { e.x += cos(e.id) * .4 + e.kx; e.y += sin(e.id) * .4 + e.ky; e.kx *= .82; e.ky *= .82; continue; }
      const D = sqrt(bd) || 1, ux = (p.x - e.x) / D, uy = (p.y - e.y) / D; let v = e.sp * (e.slow ? min(.88, .55 + this.leg * .07) : 1), vx = ux * v, vy = uy * v;
      if (e.boss) [vx, vy] = this.bossTurn(e, p, D, ux, uy, v);
      else if (e.gold) { if (--e.gold <= 0) { e.hp = 0; this.ev.push({ k: "gold gone" }); continue; } const q = sin(e.t * .05) * .9, k = D < 420 ? -1 : D > 560 ? .7 : 0; vx = ux * v * k - uy * v * (k ? q : 1); vy = uy * v * k + ux * v * (k ? q : 1); }
      else if (e.kind === "medusa") { if (D < 300) { vx *= -.7; vy *= -.7; } else if (D < 380) { vx = -uy * v; vy = ux * v; } if (e.t % 30 === 0) this.near(e.x, e.y, MEDUSA.r, o => { if (o !== e && !o.boss && o.hp < o.mhp) o.hp = min(o.mhp, o.hp + o.mhp * MEDUSA.heal * (o.elite ? .4 : 1)); }); }
      else if (e.kind === "jelly") { const q = .35 + 1.3 * max(0, sin(e.t * .06)); vx *= q; vy *= q; }
      else if (e.kind === "eel") { const q = sin(e.t * .09) * 1.1; vx += -uy * v * q; vy += ux * v * q; }
      else if (e.kind === "ray") { const q = sin(e.t * .025); vx += -uy * v * q * .9; vy += ux * v * q * .9; }
      else if (e.kind === "urchin") { if (this.aims(e, D, 400)) this.shoot(e, atan2(uy, ux), 1.9, .7); if (D < 230) vx = vy = 0; }
      else if (e.kind === "squid") { if (D < 240) { vx *= -.4; vy *= -.4; } if (this.aims(e, D, 390)) for (const a of [-.3, 0, .3]) this.shoot(e, atan2(uy, ux) + a, 1.65, .55); }
      else if (e.kind === "angler") { const c = e.t % 220; if (c > 170 && c < 190) { vx = vy = 0; if (c === 171) { e.cx = ux; e.cy = uy; } } else if (c >= 190) { vx = (e.cx || ux) * v * 4.2; vy = (e.cy || uy) * v * 4.2; } }
      else if (e.kind === "shark") { const c = e.t % 170; if (c > 118 && c < 136) { vx = vy = 0; e.cx = ux; e.cy = uy; } else if (c >= 136) { vx = (e.cx || ux) * v * 4; vy = (e.cy || uy) * v * 4; } else { vx += -uy * v * .5; vy += ux * v * .5; } }
      else if (e.kind === "nautilus") { if (D < 260) { vx *= -.3; vy *= -.3; } if (this.aims(e, D, 400)) { e.burst = 4; e.ba = atan2(uy, ux); } if (e.burst > 0 && e.t % 9 === 0) this.shoot(e, e.ba + (--e.burst - 1.5) * .22, 1.75, .5); }
      else if (e.kind === "gulper") { if (D < 270) for (const q of live) if (q.local && q === p && q.dash <= 0) { const k = .75 * (1 - D / 330); q.x -= ux * k; q.y -= uy * k; } }
      else if (F.MOVE[e.kind]) { [vx, vy] = F.MOVE[e.kind](this, e, p, D, ux, uy, v); if (e.kind === "blob" && e.t % 46 === 0 && this.slime.length < 40) this.slime.push({ x: e.x, y: e.y + e.r * .4, r: e.r * 1.25, t: 420, n: 420 }); }
      if (bd > this.out ** 2 && !e.boss && !near) { [e.x, e.y] = this.spot(); continue; } if (e.boss && bd > 900 * 900) { e.x += ux * 6; e.y += uy * 6; }
      e.x += vx + e.kx; e.y += vy + e.ky; e.kx *= .82; e.ky *= .82; if (abs(vx) > .15) e.face = vx > 0 ? 1 : -1;
      const c = this.grid.get(floor(e.x / 80) * 4096 + floor(e.y / 80)); // they push each other apart a little
      if (c && !e.boss) for (let j = 0, n = min(c.length, 9); j < n; j++) { const o = c[(j + e.id) % c.length]; if (o === e || o.boss) continue; const dx = e.x - o.x, dy = e.y - o.y, q = (e.r + o.r) * .8, dd = dx * dx + dy * dy; if (dd < q * q && dd > .01) { const l = sqrt(dd), f = (q - l) * .08; e.x += dx / l * f; e.y += dy / l * f; } }
      if (!(e.air > .25)) for (const q of live) if (q.local && q.inv <= 0 && (q.x - e.x) ** 2 + (q.y - e.y) ** 2 < (e.r * .8 + 12) ** 2) { this.bite(q, e.dmg, e, e.boss ? "boss" : e.kind); if (e.kind === "moonjelly") q.numb = 80; if (e.kind === "blob") { q.vx += ux * 13; q.vy += uy * 13; e.kx -= ux * 9; e.ky -= uy * 9; } }
    }
  }
  bossTurn(e, p, D, ux, uy, v) { // one move at a time, with a clear windup before each
    if (--e.mt <= 0) { e.mv = (e.mv + 1) % e.moves.length; e.mt = { charge: 190, ring: 170, spiral: 260, call: 150, quake: 210 }[e.moves[e.mv]]; e.cx = 0; this.ev.push({ k: "windup" }); }
    const m = e.mv < 0 ? "" : e.moves[e.mv], T = e.mt, rage = e.hp < e.mhp * .5 ? 1.4 : 1; e.wind = 0;
    if (m === "charge") { const c = T % 95; if (c > 55) { e.wind = (95 - c) / 40; e.cx = ux; e.cy = uy; return [0, 0]; } if (c > 12) return [e.cx * v * 6.4 * rage, e.cy * v * 6.4 * rage]; return [0, 0]; }
    if (m === "ring") { if (T > 120) { e.wind = (170 - T) / 50; return [0, 0]; } if (T % 40 === 0) { const n = 14 + (rage > 1 ? 6 : 0); for (let i = 0; i < n; i++) this.shoot(e, i / n * TAU + T * .02, 2.1, .55); } }
    if (m === "spiral") { if (T > 220) { e.wind = (260 - T) / 40; return [0, 0]; } if (T % (rage > 1 ? 5 : 7) === 0) { this.shoot(e, T * .11, 2.2, .5); this.shoot(e, T * .11 + Math.PI, 2.2, .5); } return [ux * v * .3, uy * v * .3]; }
    if (m === "call") { if (T > 110) { e.wind = (150 - T) / 40; return [0, 0]; } if (T === 100) for (let i = 0; i < 10 * rage; i++) this.add(this.cast[i % 2], e.x + cos(i) * 90, e.y + sin(i) * 90, { xp: .5 }); }
    if (m === "quake") { const c = T % 100; if (c > 40) { e.wind = (100 - c) / 60; e.quake = 230; return [0, 0]; } if (c === 40) { this.ev.push({ k: "quake", x: e.x, y: e.y, r: 230 }); for (const q of this.players) if (q.local && !q.down && q.inv <= 0 && (q.x - e.x) ** 2 + (q.y - e.y) ** 2 < 230 * 230) this.bite(q, e.dmg * 1.3, e, "boss"); } }
    return [ux * v, uy * v];
  }
  bite(p, dmg, e, by = "water") {
    if (p.has.skin && !(p.skin > this.t)) { p.skin = this.t + 1200; p.inv = 46; this.fx.push({ k: "ring", x: p.x, y: p.y, r: 60, t: 18, n: 18, cold: true }); this.ev.push({ k: "skin", p: p.i }); return; }
    const d = max(1, dmg * .25, dmg - p.s.armor) * this.mod.hurt; p.by[by] = Math.round((p.by[by] || 0) + min(d, max(0, p.hp))); p.last = by; p.hp -= d; p.inv = 46; p.hurt = 14; this.ev.push({ k: "hurt", p: p.i, d });
    if (p.hp <= 0) { p.hp = 0; if (p.rev > 0) { p.rev--; p.hp = p.mhp * .6; p.inv = 180; this.fx.push({ k: "ring", x: p.x, y: p.y, r: 260, t: 24, n: 24 }); this.near(p.x, p.y, 260, (e, dx, dy) => { const l = sqrt(dx * dx + dy * dy) || 1; this.hurt(e, 60 * foeHp(this.dive), p, "revive", dx / l * 16, dy / l * 16); }); this.ev.push({ k: "revive", p: p.i }); } else { p.down = true; p.help = 0; p.choices = null; this.ev.push({ k: "down", p: p.i }); } }
  }

  daze(e, n) { if (this.t < (e.wake || 0)) return; e.stun = max(e.stun || 0, n); e.wake = this.t + n + 110; } // weapons can't hold something still forever: it stays awake for a while after
  // ----- weapons -----
  buoy(p, x, y, dmg, r, t, evo) { return { k: "buoy", evo, x, y, r, dmg, t, n: t, a: 0, own: evo && t === 720, p }; }
  fire(p, w) {
    const id = w.id, s = p.s, f = p.fit[id] || 0, A = 1 + s.area + (f.big ? .25 : 0), dmg = this.num(w, "dmg") * (f.heavy ? 1.35 : 1), cnt = this.num(w, "cnt") + (["harpoon", "charges", "anchor", "torpedo", "remora", "bubbles", "buoy", "scatter", "rivet", "thumper"].includes(id) ? s.cnt : 0), rad = WEAPONS[id].rad ? this.num(w, "rad") * A : 0;
    if (id === "bubbles") { w.a += .034 * (1 + s.dur * .4); const R = (88 + (w.evo ? 34 : 0)) * A; for (let i = 0; i < cnt; i++) { const a = w.a + i / cnt * TAU, x = p.x + cos(a) * R, y = p.y + sin(a) * R; this.near(x, y, 15 * A, (e, dx, dy) => { if ((e.im["b" + p.i] || 0) > this.t) return; e.im["b" + p.i] = this.t + 26; this.hurt(e, dmg, p, id, cos(a) * 3, sin(a) * 3); }); } w.R = R; w.n = cnt; w.r = 15 * A; return; }
    if (id === "remora") { while (p.drones.length < cnt) p.drones.push({ x: p.x, y: p.y, a: Math.random() * TAU, vx: 0, vy: 0, cd: 0 }); w.r = 12 * A;
      p.drones.forEach((f, i) => { if (!f.go || f.go.hp <= 0 || (f.go.x - p.x) ** 2 + (f.go.y - p.y) ** 2 > 380 ** 2) f.go = (this.t + i * 7) % 12 ? null : this.closest(p.x + cos(i * 2.4) * 90, p.y + sin(i * 2.4) * 90, 330); const tx = f.go ? f.go.x : p.x + cos(this.t * .03 + i * 1.7) * 60, ty = f.go ? f.go.y : p.y + sin(this.t * .03 + i * 1.7) * 60, dx = tx - f.x, dy = ty - f.y, l = sqrt(dx * dx + dy * dy) || 1, v = w.evo ? 7 : 5.6; f.vx += (dx / l * v - f.vx) * .13; f.vy += (dy / l * v - f.vy) * .13; f.x += f.vx; f.y += f.vy; if ((f.x - p.x) ** 2 + (f.y - p.y) ** 2 > 700 ** 2) { f.x = p.x; f.y = p.y; } if (f.cd > 0) f.cd--; else this.near(f.x, f.y, w.r, e => { this.hurt(e, dmg, p, id, f.vx * .3, f.vy * .3); f.cd = 13 * p.cd; f.go = null; return false; }); }); return; }
    if (id === "lamp") { const tx = p.hand ? p.aa : atan2(p.fy, p.fx) + sin(this.t * .035) * .55; let d = tx - w.a; d = atan2(sin(d), cos(d)); w.a += d * .09; w.rad = rad; w.n = cnt; w.half = (w.evo ? .42 : .3) * sqrt(A); if (--w.t > 0) return; w.t = this.num(w, "cd") * p.cd * (f.quick ? .78 : 1);
      for (let b = 0; b < cnt; b++) { const a = w.a + b * Math.PI, cx = cos(a), cy = sin(a); this.near(p.x + cx * rad * .55, p.y + cy * rad * .55, rad * .62, e => { const dx = e.x - p.x, dy = e.y - p.y, l = sqrt(dx * dx + dy * dy) || 1; if (l < rad + e.r && (dx * cx + dy * cy) / l > cos(w.half + e.r / l)) this.hurt(e, dmg, p, id, dx / l * .7, dy / l * .7); }); } return; }
    if (--w.t > 0) return; let cd = this.num(w, "cd") * p.cd * (f.quick ? .78 : 1);
    if (WEAPONS[id].gun) { // the gun in your hands: where you aim, or at the closest enemy
      const reach = id === "scatter" ? 270 : 470, e = this.closest(p.x, p.y, p.hand ? AIM.far : reach); if (!e && !p.trig) { w.t = 6; return; } if (p.hand) p.aa = this.line(p); else p.aa = atan2(e.y - p.y, e.x - p.x);
      const a = p.aa, hit = dmg * (1 + s.gun) * (p.hand ? 1 + AIM.bonus + s.hand : 1), x = p.x + cos(a) * 20, y = p.y + sin(a) * 20, long = 1 + s.dur * .3; p.kick = id === "rivet" ? 4 : 8;
      for (let j = 0; j < cnt * (p.has.mirror ? 2 : 1); j++) { const i = j % cnt, mid = i - (cnt - 1) / 2, b = a + (j < cnt ? 0 : Math.PI) + (id === "harpoon" ? mid * .16 : id === "scatter" ? mid * .13 + (Math.random() - .5) * .07 : id === "rivet" ? mid * .07 + (Math.random() - .5) * .05 : mid * .24), v = id === "harpoon" ? 9 : id === "scatter" ? 10.5 - Math.random() * 1.6 : id === "rivet" ? 11 : 6.4;
        this.shots.push({ k: id, evo: w.evo, x, y, vx: cos(b) * v, vy: sin(b) * v, r: (id === "harpoon" ? 8 : id === "scatter" ? 7 : id === "rivet" ? 6 : 11) * A, dmg: hit, prc: id === "thumper" ? 0 : this.num(w, "prc"), rad, t: (id === "harpoon" ? 62 : id === "scatter" ? 25 : id === "rivet" ? 48 : 78) * long, p, seen: [] }); } this.ev.push({ k: "fire", id, p: p.i }); }
    else if (id === "sonar") { this.fx.push({ k: "ring", x: p.x, y: p.y, r: rad, t: 24, n: 24, evo: w.evo, p }); this.near(p.x, p.y, rad, (e, dx, dy) => { const l = sqrt(dx * dx + dy * dy) || 1; this.hurt(e, dmg, p, id, dx / l * 7, dy / l * 7); if (w.evo) e.slow = 90; }); this.ev.push({ k: "fire", id, p: p.i }); }
    else if (id === "charges") { for (let i = 0; i < cnt; i++) { let x = p.x + (Math.random() - .5) * 420, y = p.y + (Math.random() - .5) * 340; const e = this.foes.length && this.foes[floor(Math.random() * this.foes.length)]; if (e && (e.x - p.x) ** 2 + (e.y - p.y) ** 2 < 400 ** 2) { x = e.x; y = e.y; } this.shots.push({ k: id, evo: w.evo, x: p.x, y: p.y, sx: p.x, sy: p.y, tx: x, ty: y, t: 44 + i * 5, n: 44 + i * 5, r: rad, dmg, p }); } }
    else if (id === "eel") { let e = this.closest(p.x, p.y, 330); if (!e) { w.t = 8; return; } const seen = new Set(), pts = [p.x, p.y]; for (let i = 0; i < cnt && e; i++) { seen.add(e); pts.push(e.x, e.y); const q = e; this.hurt(q, dmg, p, id); e = this.closest(q.x, q.y, 165 * A, f => seen.has(f)); } this.fx.push({ k: "bolt", pts, t: 13, n: 13, evo: w.evo }); this.ev.push({ k: "fire", id, p: p.i }); }
    else if (id === "anchor") { const a0 = atan2(p.fy, p.fx); for (let i = 0; i < cnt; i++) { const a = a0 + i / cnt * TAU; this.shots.push({ k: id, evo: w.evo, x: p.x, y: p.y, a, d: 0, r: 26 * A, dmg, t: 74, n: 74, far: 250 * (1 + s.area * .5), p, im: {} }); } this.ev.push({ k: "fire", id, p: p.i }); }
    else if (id === "ink") { this.pools.push({ x: p.x, y: p.y, r: rad, dmg, t: 200 * (1 + s.dur), n: 200 * (1 + s.dur), p, evo: w.evo }); if (this.pools.length > 90) this.pools.shift(); }
    else if (id === "torpedo") { const list = this.foes.filter(e => e.hp > 0 && (e.x - p.x) ** 2 + (e.y - p.y) ** 2 < 480 ** 2).sort((a, b) => b.hp - a.hp); if (!list.length) { w.t = 10; return; } for (let i = 0; i < cnt; i++) { const e = list[i % list.length], a = Math.random() * TAU; this.shots.push({ k: id, evo: w.evo, x: p.x, y: p.y, vx: cos(a) * 3, vy: sin(a) * 3, go: e, r: rad, dmg, t: 150, p }); } this.ev.push({ k: "fire", id, p: p.i }); }
    else if (id === "buoy") { const mine = this.shots.filter(q => q.k === "buoy" && q.p === p && !q.own); if (mine.length >= cnt) mine.sort((a, b) => a.t - b.t)[0].t = 1; this.shots.push(this.buoy(p, p.x - p.fx * 20, p.y - p.fy * 20, dmg, rad, 520 * (1 + s.dur), w.evo)); if (mine.length + 1 < cnt) cd *= .4; this.ev.push({ k: "fire", id, p: p.i }); }
    else if (id === "vortex") { let any = 0; for (let i = 0; i < cnt; i++) { const near = this.foes.filter(e => e.hp > 0 && (e.x - p.x) ** 2 + (e.y - p.y) ** 2 < 360 ** 2); if (!near.length) break; const e = near[floor(Math.random() * near.length)], n = 130 * (1 + s.dur * .6); any++; this.shots.push({ k: id, evo: w.evo, x: e.x, y: e.y, r: rad, dmg, t: n, n, pull: w.evo ? 2.6 : 1.8, p }); } if (!any) { w.t = 12; return; } this.ev.push({ k: "fire", id, p: p.i }); }
    else if (id === "saw") { const e = this.closest(p.x, p.y, 420); if (!e) { w.t = 8; return; } const a = atan2(e.y - p.y, e.x - p.x); for (let i = 0; i < cnt; i++) { const b = a + (i - (cnt - 1) / 2) * .5; this.shots.push({ k: id, evo: w.evo, x: p.x, y: p.y, vx: cos(b) * 7.5, vy: sin(b) * 7.5, r: 15 * A, dmg, prc: this.num(w, "prc"), t: 150 * (1 + s.dur * .4), p, hit: 0 }); } this.ev.push({ k: "fire", id, p: p.i }); }
    else if (id === "frost") { const e = this.closest(p.x, p.y, rad); if (!e) { w.t = 8; return; } const a = atan2(e.y - p.y, e.x - p.x), half = w.evo ? Math.PI : .62; this.fx.push({ k: "cone", x: p.x, y: p.y, a, half, r: rad, t: 20, n: 20 }); this.near(p.x, p.y, rad, (q, dx, dy) => { const l = sqrt(dx * dx + dy * dy) || 1; if (!w.evo && (dx * cos(a) + dy * sin(a)) / l < cos(half + q.r / l)) return; q.slow = max(q.slow, 80); q.cold = (q.cold || 0) + 1; if (q.cold >= (q.elite ? 6 : 3) && !q.boss) { q.cold = 0; this.daze(q, w.evo ? 95 : 65); } this.hurt(q, dmg, p, id, dx / l * 2, dy / l * 2); }); this.ev.push({ k: "fire", id, p: p.i }); }
    else if (id === "spine") { const mine = this.shots.filter(q => q.k === "spine" && q.p === p); if (mine.length >= cnt) mine.sort((a, b) => a.t - b.t)[0].t = 1; this.shots.push({ k: id, evo: w.evo, x: p.x - p.fx * 22, y: p.y - p.fy * 22, r: rad, dmg, t: 620 * (1 + s.dur), n: 0, p }); }
    else if (id === "whip") { const e = this.closest(p.x, p.y, rad); if (!e) { w.t = 8; return; } w.a = w.back ? w.a + Math.PI : atan2(e.y - p.y, e.x - p.x); w.back = !w.back; const a = w.a, half = w.evo ? Math.PI : .95; this.fx.push({ k: "lash", x: p.x, y: p.y, a, half, r: rad, t: 16, n: 16, evo: w.evo, p }); this.near(p.x, p.y, rad, (q, dx, dy) => { const l = sqrt(dx * dx + dy * dy) || 1; if (!w.evo && (dx * cos(a) + dy * sin(a)) / l < cos(half + q.r / l)) return; this.hurt(q, dmg, p, id, dx / l * 8, dy / l * 8); }); if (w.back) cd *= .35; else cd *= 1.3; this.ev.push({ k: "fire", id, p: p.i }); }
    else if (id === "bell") { const list = this.foes.filter(e => e.hp > 0 && (e.x - p.x) ** 2 + (e.y - p.y) ** 2 < 390 ** 2); if (!list.length) { w.t = 12; return; } for (let i = 0; i < cnt; i++) { let best = null, top = -1; for (let k = 0; k < 6; k++) { const e = list[floor(Math.random() * list.length)]; let n = e.boss || e.elite ? 4 : 0; this.near(e.x, e.y, rad, () => { n++; }); if (n > top) { top = n; best = e; } } this.shots.push({ k: id, evo: w.evo, x: best.x, y: best.y, r: rad, dmg, t: 40 + i * 14, n: 40 + i * 14, p }); } }
    w.t = f.twin && Math.random() < .25 ? min(cd, 7) : cd;
  }
  line(p) { // where a hand-aimed shot goes: exactly there, or at an enemy that's almost in line
    const a = atan2(p.hy, p.hx); let best = a, off = p.thumb ? AIM.thumb : AIM.help; this.near(p.x, p.y, 470, (e, dx, dy) => { const l = sqrt(dx * dx + dy * dy) || 1; if (l < 30) return; let d = atan2(dy, dx) - a; d = abs(atan2(sin(d), cos(d))) * (.6 + l / 1100); if (d < off) { off = d; best = atan2(dy, dx); } }); return best;
  }
  blast(x, y, r, dmg, p, id, evo) { this.fx.push({ k: "boom", x, y, r, t: 20, n: 20, evo }); this.near(x, y, r, (e, dx, dy) => { const l = sqrt(dx * dx + dy * dy) || 1; this.hurt(e, dmg, p, id, dx / l * 5, dy / l * 5); }); this.ev.push({ k: "boom", x, y }); }
  moveShots() {
    for (let i = this.shots.length - 1; i >= 0; i--) {
      const q = this.shots[i]; q.t--; let gone = q.t <= 0;
      if (q.k === "thumper") { q.x += q.vx; q.y += q.vy; this.near(q.x, q.y, q.r, () => { gone = true; return false; }); if (gone) this.blast(q.x, q.y, q.rad, q.dmg, q.p, q.k, q.evo); }
      else if (q.k === "bell") { if (gone) { this.blast(q.x, q.y, q.r, q.dmg, q.p, "bell", q.evo); this.near(q.x, q.y, q.r, e => { if (!e.boss) this.daze(e, e.elite ? 25 : 70); }); this.ev.push({ k: "fire", id: "bell", p: q.p.i }); } }
      else if (q.k === "harpoon" || q.k === "scatter" || q.k === "rivet") { q.x += q.vx; q.y += q.vy; this.near(q.x, q.y, q.r, e => { if (q.seen.includes(e.id)) return; q.seen.push(e.id); this.hurt(e, q.dmg, q.p, q.k, q.vx * .35, q.vy * .35); if (q.prc-- <= 0) { gone = true; return false; } }); }
      else if (q.k === "charges") { const k = 1 - q.t / q.n; q.x = q.sx + (q.tx - q.sx) * k; q.y = q.sy + (q.ty - q.sy) * k; q.h = sin(k * Math.PI) * 70; if (gone) this.blast(q.x, q.y, q.r, q.dmg, q.p, q.k, q.evo); }
      else if (q.k === "anchor") { const k = 1 - q.t / q.n, d = sin(k * Math.PI) * q.far; q.a += .034; q.x = q.p.x + cos(q.a) * d; q.y = q.p.y + sin(q.a) * d; this.near(q.x, q.y, q.r, (e, dx, dy) => { if ((q.im[e.id] || 0) > this.t) return; q.im[e.id] = this.t + 24; this.hurt(e, q.dmg, q.p, q.k, cos(q.a) * 5, sin(q.a) * 5); }); }
      else if (q.k === "torpedo") { if (!q.go || q.go.hp <= 0) q.go = this.closest(q.x, q.y, 420); if (q.go) { const dx = q.go.x - q.x, dy = q.go.y - q.y, l = sqrt(dx * dx + dy * dy) || 1; q.vx += dx / l * .5; q.vy += dy / l * .5; const v = sqrt(q.vx * q.vx + q.vy * q.vy), m = 7.5; if (v > m) { q.vx *= m / v; q.vy *= m / v; } if (l < q.go.r + 12) gone = true; } q.x += q.vx; q.y += q.vy; if (gone) this.blast(q.x, q.y, q.r, q.dmg, q.p, q.k, q.evo); }
      else if (q.k === "buoy") { if (--q.a <= 0) { const e = this.closest(q.x, q.y, q.r); if (e) { q.a = q.evo ? 14 : 25; q.dir = atan2(e.y - q.y, e.x - q.x); this.fx.push({ k: "tr", x: q.x, y: q.y, x2: e.x, y2: e.y, t: 7, n: 7, evo: q.evo }); this.hurt(e, q.dmg, q.p, "buoy", cos(q.dir) * 2, sin(q.dir) * 2); } else q.a = 5; } }
      else if (q.k === "vortex") { const bite = q.t % 12 < 1; this.near(q.x, q.y, q.r, (e, dx, dy) => { const l = sqrt(dx * dx + dy * dy) || 1; if (!e.boss && !e.elite && l > 10) { const v = min(l, q.pull) / l; e.x -= dx * v; e.y -= dy * v; } if (bite) this.hurt(e, q.dmg, q.p, "vortex"); }); }
      else if (q.k === "saw") { q.x += q.vx; q.y += q.vy; if (q.hit > 0) q.hit--; else this.near(q.x, q.y, q.r, e => { if (e === q.last && !e.boss) return; q.last = e; q.hit = 5; this.hurt(e, q.dmg, q.p, "saw", q.vx * .3, q.vy * .3); if (--q.prc <= 0) { gone = true; return false; } const o = this.closest(q.x, q.y, 300, f => f === e); if (o) { const dx = o.x - q.x, dy = o.y - q.y, l = sqrt(dx * dx + dy * dy) || 1; q.vx = dx / l * 7.5; q.vy = dy / l * 7.5; q.t = max(q.t, 40); } else if (e.boss) { const a = atan2(q.y - e.y, q.x - e.x) + 2.7; q.vx = cos(a) * 7.5; q.vy = sin(a) * 7.5; } return false; }); }
      else if (q.k === "spine") { if (++q.n > 16 && q.n % 3 === 0) this.near(q.x, q.y, 20, () => { gone = true; return false; }); if (gone && q.n > 16) this.blast(q.x, q.y, q.r, q.dmg, q.p, "spine", q.evo); }
      if (gone) { this.shots[i] = this.shots[this.shots.length - 1]; this.shots.pop(); }
    }
    for (let i = this.pools.length - 1; i >= 0; i--) { const q = this.pools[i]; if (--q.t <= 0) { this.pools.splice(i, 1); continue; } if ((this.t + i * 3) % 15 === 0) this.near(q.x, q.y, q.r, e => { e.slow = 24; if ((e.im["i" + q.p.i] || 0) > this.t) return; e.im["i" + q.p.i] = this.t + 14; this.hurt(e, q.dmg, q.p, "ink"); }); }
    for (let i = this.bullets.length - 1; i >= 0; i--) { const b = this.bullets[i]; b.x += b.vx; b.y += b.vy; let gone = --b.t <= 0; for (const q of this.domes) if ((q.x - b.x) ** 2 + (q.y - b.y) ** 2 < q.r ** 2) gone = true; for (const p of this.players) if (p.local && !p.down && !p.gone && (p.x - b.x) ** 2 + (p.y - b.y) ** 2 < SHOT.r ** 2) { if (p.inv <= 0) this.bite(p, b.d, 0, b.by + " shot"); gone = true; } if (gone) { this.bullets[i] = this.bullets[this.bullets.length - 1]; this.bullets.pop(); } }
  }
  pickups() {
    for (let i = this.gems.length - 1; i >= 0; i--) {
      const g = this.gems[i]; g.t++; let gone = false;
      for (const p of this.players) { if (!p.local || p.down || p.gone) continue; const dx = p.x - g.x, dy = p.y - g.y, l = sqrt(dx * dx + dy * dy); if (g.to === p || (!g.to && l < p.reach)) { g.to = p; g.v0 = min(13, (g.v0 || -2) + .55); if (l < 16 + max(0, g.v0)) { gone = true; this.take(g, p); break; } g.x += dx / l * g.v0; g.y += dy / l * g.v0; } }
      if (g.to && (g.to.down || g.to.gone)) g.to = null; if (gone) { this.gems[i] = this.gems[this.gems.length - 1]; this.gems.pop(); }
    }
  }
  take(g, p) {
    if (g.k === "xp") { this.gain(g.v); this.ev.push({ k: "gem", v: g.v }); if (p.has.pearl && (p.pc = (p.pc | 0) + 1) % 30 === 0) this.blast(p.x, p.y, 200, 34 * this.might(), p, "pearl"); } else if (g.k === "sal") { this.salvage += g.v * this.mod.sal; this.ev.push({ k: "coin" }); } else if (g.k === "air") { for (const q of this.players) if (q.local && !q.down) q.hp = min(q.mhp, q.hp + q.mhp * .3); this.ev.push({ k: "air" }); }
    else if (g.k === "mag") { for (const q of this.gems) if (q.k === "xp" || q.k === "sal") q.to = p; this.ev.push({ k: "mag" }); } else if (g.k === "crate") { this.crates++; this.box[this.dive] = (this.box[this.dive] || 0) + 1; for (const q of this.players) if (q.local && !q.gone) { if (g.rel) q.relics++; else q.picks += 2; } this.ev.push({ k: "crate", rel: g.rel }); }
  }
  tick() {
    if (this.over) return; this.t++; const P = this.players;
    for (const p of P) {
      if (p.gone) continue; if (p.bot && p.local) root.FA.BOTS.think(this, p); if (p.local) { p.busy = this.online && !p.down && !!p.choices; if (p.busy) { p.dx = p.dy = p.vx = p.vy = 0; p.swept = 0; } } if (p.inv > 0) p.inv--; if (p.hurt > 0) p.hurt--;
      if (!p.local) { p.x += ((p.tx ?? p.x) + p.dx * p.speed * (p.age || 0) - p.x) * .14; p.y += ((p.ty ?? p.y) + p.dy * p.speed * (p.age || 0) - p.y) * .14; p.age = min(40, (p.age || 0) + 1); }
      if (p.down) { // someone swims over and stays for three seconds
        if (p.local) { p.help = P.some(q => q !== p && !q.down && !q.gone && (q.x - p.x) ** 2 + (q.y - p.y) ** 2 < 95 ** 2) ? p.help + 1 : max(0, p.help - .5); if (p.help >= 180) { p.down = false; p.hp = p.mhp * .4; p.inv = 150; this.ev.push({ k: "up", p: p.i }); } } continue; }
      if (p.dcd > 0) p.dcd--; if (p.gad.cd > 0) p.gad.cd--; if (p.shell > 0) p.shell--; p.ult = min(1, p.ult + (p.has.glass ? 2 : 1) / 4200); if (p.has.storm && this.t % 60 === p.i * 7) { const e = this.closest(p.x, p.y, 430); if (e) { this.fx.push({ k: "bolt", pts: [e.x + 26, e.y - 330, e.x - 14, e.y - 150, e.x, e.y], t: 13, n: 13 }); this.hurt(e, 30 * this.might(), p, "storm"); } } if (p.has.cold && this.t % 15 === 0) this.near(p.x, p.y, 190, e => { e.slow = max(e.slow, 24); }); if (p.has.song && this.t % 1800 === 900 && p.local) this.helper(p); const rush = (p.over > 0 ? (p.over--, 3) : 1) + (p.beat > 0 && this.t % 3 === 0 ? 1 : 0); if (p.dash > 0) { p.dash--; p.x += p.ax * DASH.v; p.y += p.ay * DASH.v; if (p.has.flip) this.near(p.x, p.y, 44, e => { if ((e.im.flip || 0) > this.t) return; e.im.flip = this.t + 14; this.hurt(e, 34 * this.might(), p, "flip"); }); } if (p.swept > 0 && this.wave) { const k = p.swept-- / 40 * 7.5; p.x += this.wave.ux * k; p.y += this.wave.uy * k; }
      if (p.local) { const l = sqrt(p.dx * p.dx + p.dy * p.dy); if (l > .05) { p.fx = p.dx / l; p.fy = p.dy / l; p.moved++; } let go = l > .05 && !(p.dash > 0) ? p.speed * min(1, l) / l : 0; if (go && this.slime.length && this.slime.some(q => (q.x - p.x) ** 2 + (q.y - p.y) ** 2 < q.r * q.r)) go *= .55; if (p.numb > 0) go *= .62; p.vx += (p.dx * go - p.vx) * GLIDE; p.vy += (p.dy * go - p.vy) * GLIDE; p.x += p.vx; p.y += p.vy; p.hp = min(p.mhp, p.hp + p.s.regen / TICK); if (p.busy) { p.inv = max(p.inv, 3); if (++p.wait > CALM.wait) this.pick(p, p.dealing ? 2 : 0); } }
      else if (p.dx || p.dy) { const l = sqrt(p.dx * p.dx + p.dy * p.dy) || 1; p.fx = p.dx / l; p.fy = p.dy / l; }
      if (p.hand) p.aa = atan2(p.hy, p.hx); else if (p.kick <= 0 && (p.dx || p.dy)) p.aa = atan2(p.fy, p.fx); if (p.kick > -40) p.kick--; { const d = p.aa - p.av; p.av += atan2(sin(d), cos(d)) * (p.hand ? .5 : .22); } if (abs(cos(p.av)) > .15) p.face = cos(p.av) > 0 ? 1 : -1; for (const w of p.w) for (let k = 0; k < rush; k++) this.fire(p, w);
    }
    const me = P.find(p => p.local && !p.gone), near = q => !q.gone && !q.down && (!this.online || (q.x - me.x) ** 2 + (q.y - me.y) ** 2 < 700 ** 2), want = me ? max(1, P.reduce((a, q) => a + (q === me && this.online ? 1 : near(q) ? body(q) : 0), 0)) : 1; this.near1 += (want - this.near1) * .008; // friends far away can't help you, so they don't make your swarm bigger
    this.moveProps(); if (this.rest) { this.rest++; this.moveFoes(); this.life(); this.moveShots(); this.pickups(); } else { this.sink(); this.director(); this.moveFoes(); this.life(); this.weather(); this.sea(); this.wreck(); this.moveShots(); this.pickups(); }
    if (this.boss && this.online && !this.rest) { let far = 0; for (const k in this.far) far += this.far[k]; const h = this.boss.mhp - this.dealt - far; if (h < this.boss.hp) this.boss.hp = max(0, h); if (this.boss.hp <= 0 && !this.over) this.kill(this.boss, P.find(p => p.local)); }
    { const l = this.booms; this.booms = []; for (const [x, y, d, p] of l) { this.fx.push({ k: "boom", x, y, r: 74, t: 14, n: 14 }); this.near(x, y, 74, e => this.hurt(e, d, p, "burst")); } }
    for (let i = this.fx.length - 1; i >= 0; i--) if (--this.fx[i].t <= 0) { this.fx[i] = this.fx[this.fx.length - 1]; this.fx.pop(); }
    if (P.every(p => p.down || p.gone)) { if (++this.downAll > (this.online ? P.some(p => p.away) ? 600 : 150 : 50)) { this.over = "lost"; this.ev.push({ k: "lost" }); } } else this.downAll = 0;
  }
  adopt(p, stats) { // from now on this screen plays the bot (whoever did it before is gone)
    const k = p.mhp ? p.hp / p.mhp : 1; Object.assign(p, { local: true, meta: { ...BASE, ...stats }, pa: {}, deal: {}, rel: [], rev: 0, picks: floor(p.lv * .45), pacts: 0, relics: 0, choices: null, busy: false }); this.sum(p); p.hp = p.down ? 0 : max(1, k * p.mhp);
  }
  release(p) { p.local = false; p.choices = null; p.busy = p.finding = p.dealing = false; p.tx = p.x; p.ty = p.y; p.age = 0; }
  // ----- co-op: what one diver tells the others -----
  say(p, full) { let s = [p.x, p.y, p.dx * 9, p.dy * 9, p.hp / p.mhp * 100].map(Math.round).join() + "," + (p.down ? 1 : p.busy ? 2 : 0) + "," + p.lv + "," + (p.hand ? Math.round(atan2(p.hy, p.hx) * 100) : 999); if (full) s += "|" + p.w.map(w => w.id + "." + (w.evo ? 7 : w.lv) + (w.fit && w.fit.length ? "." + letters(w) : "")).join() + "|" + ["dmg", "area", "cdr", "cnt", "dur", "crit", "critd", "spd", "boss"].map(k => +(p.s[k] || 0).toFixed(2)).join(); return s; }
  hear(p, s) { // numbers from another player are checked before they're used
    const [a, w, st] = String(s).split("|"), n = a.split(",").map(Number); if (n.length < 7 || n.some(v => !Number.isFinite(v))) return; const first = p.tx === undefined; p.tx = n[0]; p.ty = n[1]; p.dx = clamp(n[2] / 9, -1, 1); p.dy = clamp(n[3] / 9, -1, 1); p.age = 0; if (first || (p.x - p.tx) ** 2 + (p.y - p.ty) ** 2 > 500 ** 2) { p.x = p.tx; p.y = p.ty; } p.hp = clamp(n[4], 0, 100) / 100 * p.mhp; p.down = n[5] === 1; p.busy = n[5] === 2; p.lv = clamp(n[6] | 0, 1, 999); if (n[7] !== undefined) { p.hand = abs(n[7]) < 400; if (p.hand) { p.hx = cos(n[7] / 100); p.hy = sin(n[7] / 100); } }
    if (w) { const list = w.split(",").map(x => x.split(".")).filter(x => WEAPONS[x[0]]).slice(0, 13); p.fit = {}; for (const [id, l, t] of list) { const lv = clamp(l | 0, 1, 7), fit = unletter(t); let q = p.w.find(x => x.id === id); if (!q) p.w.push(q = { id, t: 20, a: 0 }); q.lv = min(6, lv); q.evo = lv === 7; q.fit = fit; if (fit.length) { p.fit[id] = {}; for (const k of fit) p.fit[id][k] = true; } } p.w = p.w.filter(x => list.some(l => l[0] === x.id)); }
    if (st) { const v = st.split(",").map(Number), top = [40, 3, 6, 6, 4, 1, 6, 1, 6]; ["dmg", "area", "cdr", "cnt", "dur", "crit", "critd", "spd", "boss"].forEach((k, i) => { if (Number.isFinite(v[i])) p.s[k] = clamp(v[i], 0, top[i]); }); p.cd = 1 / (1 + p.s.cdr); p.speed = 2.35 * (1 + min(.6, p.s.spd)); }
  }
}

// ===== everything you keep =====
const RARE = [["Common", "#a9b7bd"], ["Fine", "#5fd08a"], ["Rare", "#4aa8ff"], ["Epic", "#b77bff"], ["Legendary", "#ffb52e"], ["Mythic", "#ff5470"], ["Abyssal", "#4ffbe0"]];
const SLOTS = ["Speargun", "Suit", "Helmet", "Fins", "Tank", "Charm"];
const GEAR = [ // slot, name, main stat, bonus stat (from Rare on, grows with rarity)
  [0, "Twin Barrel", { dmg: .12 }, { cnt: .34 }, "more shots"], [0, "Whaler", { dmg: .16 }, { boss: .1 }, "damage to bosses"], [0, "Needler", { dmg: .11 }, { cdr: .05 }, "firing speed"],
  [1, "Riveted Suit", { hp: 26 }, { armor: 1 }, "armor"], [1, "Wool Lining", { hp: 22 }, { regen: .25 }, "healing"], [1, "Eelskin", { hp: 20 }, { spd: .03 }, "swim speed"],
  [2, "Copper Dome", { area: .04 }, { hpp: .05 }, "max health"], [2, "Headlamp", { area: .05 }, { luck: .12 }, "new weapons turn up more"], [2, "Scholar's Visor", { area: .035 }, { xp: .05 }, "experience"],
  [3, "Racing Fins", { spd: .025 }, { cdr: .03 }, "firing speed"], [3, "Webbed Boots", { spd: .02 }, { armor: .7 }, "armor"], [3, "Current Riders", { spd: .02 }, { mag: .12 }, "pickup range"],
  [4, "Double Tank", { cdr: .035 }, { dur: .08 }, "duration"], [4, "Reactor", { cdr: .045 }, { dmg: .04 }, "damage"], [4, "Rebreather", { cdr: .03 }, { regen: .22 }, "healing"],
  [5, "Shark Tooth", { crit: .02 }, { critd: .12 }, "critical damage"], [5, "Lucky Doubloon", { crit: .015 }, { sal: .08 }, "salvage"], [5, "Mermaid's Purse", { crit: .015 }, { rev: .2 }, "a second life"],
];
const STAT = { hp: ["max health", 0], hpp: ["max health", 1], dmg: ["damage", 1], area: ["area", 1], cdr: ["firing speed", 1], spd: ["swim speed", 1], armor: ["armor", 0], regen: ["health a second", 0], crit: ["critical hits", 1], critd: ["critical damage", 1], cnt: ["extra shots", 0], mag: ["pickup range", 1], xp: ["experience", 1], sal: ["salvage", 1], luck: ["luck", 1], dur: ["duration", 1], rev: ["second life|second lives", 0], rr: ["reroll|rerolls", 0], boss: ["boss damage", 1], slots: ["weapon slot|weapon slots", 0], head: ["starting level|starting levels", 0], gun: ["gun damage", 1], hand: ["damage when you aim yourself", 1], rage: ["damage when you're nearly out of health", 1], view: ["view range", 1], wild: ["glowing fish", 1] };
const DOCK = { // name, stat per level, levels, first price, growth, paid in
  dmg: ["Sharper Tips", { dmg: .04 }, 50, 40, 1.13, "sal"], hp: ["Thicker Hull", { hp: 6 }, 50, 35, 1.125, "sal"], cdr: ["Faster Reload", { cdr: .015 }, 30, 60, 1.17, "sal"], area: ["Wider Lens", { area: .015 }, 30, 60, 1.17, "sal"], armor: ["Plating", { armor: .4 }, 25, 70, 1.2, "sal"], regen: ["Medic Kit", { regen: .08 }, 25, 70, 1.2, "sal"],
  spd: ["Propeller", { spd: .012 }, 15, 90, 1.28, "sal"], mag: ["Pickup Net", { mag: .08 }, 15, 50, 1.25, "sal"], xp: ["Field Notes", { xp: .025 }, 25, 80, 1.2, "sal"], sal: ["Bigger Hold", { sal: .04 }, 25, 80, 1.2, "sal"], crit: ["Weak Spots", { crit: .008 }, 25, 90, 1.21, "sal"], critd: ["Barbed Tips", { critd: .04 }, 25, 90, 1.21, "sal"], boss: ["Big Game", { boss: .04 }, 25, 100, 1.2, "sal"], view: ["Wider Mask", { view: .035 }, 12, 60, 1.38, "sal"],
  rr: ["Second Opinion", { rr: 1 }, 5, 4, 1.9, "core"], rev: ["Emergency Ascent", { rev: 1 }, 2, 12, 4, "core"], head: ["Head Start", { head: 1 }, 5, 6, 1.9, "core"], slots: ["Extra Harness", { slots: 1 }, 1, 30, 1, "core"],
};
// Your diver is put together from parts that have nothing to do with each other: a look, a gun, a first weapon, a trait and a big move (saves use the position: only add at the end).
// Until Dec 26, 2026 each of these came with a person; OLD is who they were, so old saves keep everything they paid for
const TRAITS = [ // name, stats, price in cores
  ["Strong Arm", { dmg: .1 }, 0], ["Big Lungs", { hpp: .25 }, 4], ["Long Reach", { area: .15 }, 5], ["Thick Skin", { armor: 3, spd: -.05 }, 6], ["Quick Hands", { cdr: .12 }, 8], ["Sharp Eye", { crit: .1 }, 10], ["Curious", { xp: .15, mag: .3 }, 12], ["Slippery", { spd: .12, dur: .2 }, 14],
  ["Big Game", { boss: .3, rr: 1 }, 18], ["Old Soul", { regen: 1, luck: .5 }, 22], ["Patient", { dur: .25, dmg: .06 }, 26], ["Tidewise", { area: .12, cdr: .06 }, 30], ["Deadeye", { hand: .25 }, 16], ["Gunsmith", { gun: .3 }, 20], ["Cornered", { rage: .6 }, 24], ["Magpie", { sal: .25, luck: .3 }, 14],
];
const COST = { w: { bubbles: 0, sonar: 4, charges: 6, eel: 9, anchor: 12, whip: 12, remora: 15, spine: 16, ink: 18, saw: 20, frost: 22, torpedo: 24, lamp: 28, buoy: 32, bell: 34, vortex: 40 }, g: { harpoon: 0, scatter: 8, rivet: 14, thumper: 24 }, m: [0, 3, 4, 5, 8, 10, 12, 14, 18, 22, 26, 30, 34, 38, 42] };
const OLD = ["harpoon", "bubbles", "sonar", "charges", "eel", "anchor", "remora", "ink", "torpedo", "lamp", "buoy", "vortex"];
// Rebirth: once you've been to 2,500 m you can start over from the surface. Salvage, the upgrades paid with it and slot levels go; black pearls buy gifts that stay forever
const GIFTS = { // name, stats per level (or what it does), levels, first price in pearls
  dmg: ["Blood Memory", { dmg: .15 }, 20, 1], hp: ["Old Scars", { hpp: .12 }, 20, 1], cdr: ["Steady Pulse", { cdr: .05 }, 15, 1], heal: ["Second Wind", { regen: .4, armor: .8 }, 10, 1], boss: ["Giant Killer", { boss: .12 }, 10, 1], sal: ["Golden Touch", { sal: .3 }, 10, 1],
  deep: ["Muscle Memory", "Your gun and first weapon start a level higher", 4, 3], skip: ["Old Paths", "A new life starts one dive deeper", 5, 2], slots: ["Third Arm", { slots: 1 }, 2, 5], two: ["Two Minds", "Take a second trait along", 1, 8],
};
const REB = { dmg: .06, hpp: .06, sal: .1 }, giftPrice = (k, l) => GIFTS[k][3] + floor(l / 3) * (GIFTS[k][3] > 1 ? 2 : 1), pearls = s => (s.dive > DEEP ? 5 + (s.dive - 1 - DEEP) : 0), gift = (s, k) => min(GIFTS[k][2], s.gift[k] | 0);
function rebirth(s) { // gives back how many pearls you got, 0 if it isn't time yet
  const n = pearls(s); if (!n) return 0; s.deep = max(s.deep, s.dive); s.pearl += n; s.reb++; s.dive = 1 + gift(s, "skip"); s.sal = 0; s.slot = [0, 0, 0, 0, 0, 0]; for (const k in s.dock) if (DOCK[k] && DOCK[k][5] === "sal") delete s.dock[k]; return n;
}
const LOG = [ // id, name, what to do, how far, goal, cores
  ["k1", "First Catch", "Defeat 500 enemies", s => s.st.k, 500, 2], ["k2", "Trawler", "Defeat 10,000 enemies", s => s.st.k, 10000, 6], ["k3", "Exterminator", "Defeat 100,000 enemies", s => s.st.k, 100000, 25], ["k4", "The Quiet Sea", "Defeat 500,000 enemies", s => s.st.k, 500000, 60],
  ["b1", "Crab Dinner", "Beat a boss", s => s.st.b, 1, 3], ["b2", "Trophy Wall", "Beat 10 bosses", s => s.st.b, 10, 8], ["b3", "Apex", "Beat 50 bosses", s => s.st.b, 50, 25], ["b4", "Nothing Left to Fear", "Beat 200 bosses", s => s.st.b, 200, 70],
  ["d1", "Off the Shelf", "Clear dive 3", s => max(s.dive, s.deep) - 1, 3, 4], ["d2", "Past the Light", "Clear dive 5", s => max(s.dive, s.deep) - 1, 5, 6], ["d3", "Into the Eye", "Reach 2,500 m (clear dive 10)", s => max(s.dive, s.deep) - 1, 10, 12], ["d4", "No Light Left", "Clear dive 20", s => max(s.dive, s.deep) - 1, 20, 25], ["d5", "Below the Map", "Clear dive 35", s => max(s.dive, s.deep) - 1, 35, 50], ["d6", "The Bottom", "Clear dive 60", s => max(s.dive, s.deep) - 1, 60, 150],
  ["e1", "Metamorphosis", "Evolve a weapon", s => s.st.e, 1, 3], ["e2", "Natural Selection", "Evolve 25 weapons", s => s.st.e, 25, 10], ["e3", "Full Collection", "Evolve 10 different weapons", s => Object.keys(s.evo).length, 10, 25],
  ["t1", "Sea Legs", "Spend an hour underwater", s => s.st.t / 60, 60, 5], ["t2", "Gills", "Spend 10 hours underwater", s => s.st.t / 60, 600, 30], ["c1", "Buddy System", "Finish 5 dives with someone", s => s.st.c, 5, 5], ["c2", "Dive Club", "Finish 50 dives with someone", s => s.st.c, 50, 25], ["r1", "Lifeguard", "Get teammates back up 10 times", s => s.st.r, 10, 8],
  ["l1", "Keep Sinking", "Clear 3 dives in one run", s => s.st.l, 3, 10], ["l2", "Pressure Suit", "Clear 6 dives in one run", s => s.st.l, 6, 25], ["l3", "All the Way Down", "Go from the surface to 2,500 m in one run", s => s.st.f, 1, 60],
  ["g1", "Blue Glow", "Own a Rare item", s => topRar(s), 2, 3], ["g2", "Purple Reign", "Own an Epic item", s => topRar(s), 3, 8], ["g3", "Golden Age", "Own a Legendary item", s => topRar(s), 4, 20], ["g4", "Mythmaker", "Own a Mythic item", s => topRar(s), 5, 45], ["g5", "Abyssal", "Own an Abyssal item", s => topRar(s), 6, 100], ["v1", "Full Locker", "Own 24 guns, weapons, traits and moves", s => s.own.g.length + s.own.w.length + s.own.t.length + s.own.m.length, 24, 40], ["v2", "Gun Rack", "Own every gun", s => s.own.g.length, 4, 15],
  ["f1", "Fish Watcher", "Find 15 colors", s => F.count(s.fish), 15, 4], ["f2", "Field Guide", "Find 40 colors", s => F.count(s.fish), 40, 10], ["f3", "Marine Biologist", "Find 80 colors", s => F.count(s.fish), 80, 25], ["f4", "Living Library", "Find 130 colors", s => F.count(s.fish), 130, 50], ["f5", "The Whole Ocean", "Find all 208 colors", s => F.count(s.fish), 208, 200], ["f6", "Hello, Everyone", "Meet all 52 kinds", s => F.kinds(s.fish), 52, 40], ["f7", "Four of a Kind", "Find every color of one kind", s => F.sets(s.fish), 1, 8], ["f8", "Good Company", "Beat 100 glowing fish", s => s.st.w || 0, 100, 12],
  ["x1", "Gold Fever", "Catch 10 golden rays", s => s.st.g, 10, 15], ["x2", "Second Life", "Be reborn", s => s.reb, 1, 20], ["x3", "Nine Lives", "Be reborn 9 times", s => s.reb, 9, 120],
];
const TASKS = [["k", "Defeat {n} enemies", [800, 1500, 2500]], ["b", "Beat {n} boss", [1, 2]], ["t", "Spend {n} minutes underwater", [8, 14, 20]], ["e", "Evolve {n} weapons", [1, 2]], ["l", "Reach level {n} in one dive", [20, 26]], ["cr", "Bring up {n} crates", [2, 4]]];
const topRar = s => max(-1, ...Object.keys(s.items).filter(k => s.items[k] > 0).map(k => +k.split(".")[1]), ...s.eq.filter(Boolean).map(k => +k.split(".")[1]));
const fresh = () => ({ v: 1, n: 0, sal: 0, core: 0, parts: 0, rank: 0, dive: 1, best: {}, dock: {}, items: { "0.0": 1, "3.0": 1 }, eq: [null, null, null, null, null, null], slot: [0, 0, 0, 0, 0, 0], own: { g: ["harpoon"], w: ["bubbles"], t: [0], m: [0] }, load: { g: "harpoon", w: "bubbles", t: 0, t2: -1, m: 0 }, look: "", reb: 0, pearl: 0, gift: {}, deep: 1, mast: {}, evo: {}, log: [], st: { k: 0, b: 0, e: 0, t: 0, c: 0, r: 0, n: 0, l: 0, f: 0, g: 0, w: 0 }, fish: "", task: null, shop: null, top: 0, haul: 0, trail: 0, gad: "snap", gs: 0, cr: "" });
function mend(s) { // a save from anywhere: keep what makes sense
  const f = fresh(), o = s && typeof s === "object" ? s : {}; for (const k in f) if (o[k] === undefined || typeof o[k] !== typeof f[k] && f[k] !== null) o[k] = f[k]; for (const k of ["sal", "core", "parts", "rank", "n"]) o[k] = max(0, Number(o[k]) || 0); o.dive = clamp(o.dive | 0, 1, LAST + 1); o.st = { ...f.st, ...o.st }; if (!Array.isArray(o.eq) || o.eq.length !== 6) o.eq = f.eq; if (!Array.isArray(o.slot) || o.slot.length !== 6) o.slot = f.slot; 
  if (Array.isArray(o.divers)) { // a save from when weapon, trait and big move came with a person: you keep all three of everyone you had
    const had = [...new Set([0, ...o.divers])].filter(i => OLD[i]), i = had.includes(o.diver) ? o.diver : 0; o.own = { g: ["harpoon"], w: ["bubbles", ...had.map(k => OLD[k])], t: had, m: had }; o.load = { g: "harpoon", w: i ? OLD[i] : "bubbles", t: i, t2: -1, m: i }; o.look = "p" + i; if (had.includes(1)) o.core += 6; delete o.divers; delete o.diver; }
  for (const k in o.mast) if (/^\d+$/.test(k)) { const id = OLD[k]; if (id) o.mast[id] = (o.mast[id] || 0) + (Number(o.mast[k]) || 0); delete o.mast[k]; } // practice counts for the weapon now
  { const L = (v, ok, base) => [...new Set([base, ...(Array.isArray(v) ? v : [])])].filter(ok), w = o.own, l = o.load; o.own = { g: L(w.g, k => GUNS.includes(k), "harpoon"), w: L(w.w, k => WEAPONS[k] && !WEAPONS[k].gun, "bubbles"), t: L(w.t, i => !!TRAITS[i], 0), m: L(w.m, i => !!MOVES[i], 0) };
    o.load = { g: o.own.g.includes(l.g) ? l.g : "harpoon", w: o.own.w.includes(l.w) ? l.w : "bubbles", t: o.own.t.includes(l.t) ? l.t : 0, t2: o.own.t.includes(l.t2) && l.t2 !== l.t ? l.t2 : -1, m: o.own.m.includes(l.m) ? l.m : 0 }; }
  o.fish = F.tidy(o.fish); for (const k of ["reb", "pearl"]) o[k] = max(0, floor(Number(o[k]) || 0)); for (const k in o.gift) if (!GIFTS[k]) delete o.gift[k]; o.deep = clamp(max(o.deep | 0, o.dive), 1, LAST + 1);
  for (const k in o.items) { const [t, r] = k.split("."); if (!GEAR[t] || !RARE[r] || !(o.items[k] > 0)) delete o.items[k]; } o.eq = o.eq.map((k, i) => (typeof k === "string" && GEAR[k.split(".")[0]] && GEAR[k.split(".")[0]][0] === i && RARE[k.split(".")[1]] ? k : null));
  // you own at most one of each item. Saves from when crates held random items keep the best one, and every spare becomes parts (safe to do again and again)
  let spare = 0; GEAR.forEach((g, t) => { const on = o.eq[g[0]] && +o.eq[g[0]].split(".")[0] === t, all = on ? [+o.eq[g[0]].split(".")[1]] : []; for (let r = 0; r < RARE.length; r++) { const k = `${t}.${r}`; if (o.items[k]) { for (let n = floor(o.items[k]); n > 0; n--) all.push(r); delete o.items[k]; } } if (!all.length) return; const top = max(...all); if (on) o.eq[g[0]] = `${t}.${top}`; else o.items[`${t}.${top}`] = 1; all.splice(all.indexOf(top), 1); for (const r of all) spare += worth(r); }); if (spare) { o.parts += spare; o.swap = (o.swap | 0) + spare; } return o;
}
const slotPrice = l => floor(45 * Math.pow(1.115, l)), dockPrice = (id, l) => Math.ceil(DOCK[id][3] * Math.pow(DOCK[id][4], l));
function gearStats(key, slotLv) { const [t, r] = key.split(".").map(Number), g = GEAR[t], out = {}; for (const k in g[2]) out[k] = g[2][k] * (1 + r * .75) * (1 + slotLv * .045); if (r >= 2) for (const k in g[3]) out[k] = (out[k] || 0) + g[3][k] * (r - 1); return out; }
const mastLv = m => floor(sqrt((m || 0) / 6)); // minutes underwater with one first weapon -> practice level
const FIND = .002; // every color in your fish book: this much more damage and health, for good
function stats(s) { // what you start a dive with
  const o = { ...BASE }, add = e => { for (const k in e) o[k] = (o[k] || 0) + e[k]; };
  for (const id in s.dock) if (DOCK[id]) { const e = DOCK[id][1], l = min(DOCK[id][2], s.dock[id]); for (const k in e) o[k] = (o[k] || 0) + e[k] * l; }
  s.eq.forEach((k, i) => { if (k) add(gearStats(k, s.slot[i])); }); add(TRAITS[s.load.t][1]); if (gift(s, "two") && s.load.t2 >= 0) add(TRAITS[s.load.t2][1]); for (const k in GIFTS) if (typeof GIFTS[k][1] === "object") { const l = gift(s, k); for (const q in GIFTS[k][1]) o[q] = (o[q] || 0) + GIFTS[k][1][q] * l; } for (const k in REB) o[k] += REB[k] * s.reb; { const n = F.count(s.fish) * FIND; o.dmg += n; o.hpp += n; } o.deep = gift(s, "deep"); let m = 0; for (const k in s.mast) m += min(20, mastLv(s.mast[k])); o.dmg += m * .01; o.hp += m * 2; o.cnt = floor(o.cnt + .001); o.rev = floor(o.rev + .001); return o;
}
const power = s => { const o = stats(s); return Math.round(100 * (1 + o.dmg) * (1 + o.cdr) * (1 + o.area * .6) * (1 + o.cnt * .25) * (1 + (o.crit - .05) * (.8 + o.critd)) * sqrt(o.hp * (1 + o.hpp) / 100 * (1 + o.armor * .04))); };
const wants = d => { const w = 230 * climb(d, 1.42, 1.14, 1.12), q = Math.pow(10, floor(Math.log10(w)) - 1); return Math.round(w / q) * q; }; // the power that wins about half the time (measured with simulated dives)
const rankOf = xp => { let l = 1, n = 60; while (xp >= n) { xp -= n; l++; n = 60 + l * 25; } return { lv: l, into: xp, need: n }; };
// Gear has no luck in it: a crate holds a fixed number of parts, and parts build an item or raise it a grade. STEP[r] = the parts to get from grade r-1 to r (0: build it).
// worth(r) = everything that went into an item of grade r, which is also what you get back for taking it apart
const STEP = [10, 15, 50, 150, 450, 1350, 4050], worth = r => STEP.slice(0, r + 1).reduce((a, b) => a + b, 0), crateParts = d => floor(10 + 1.4 * min(9, max(0, d - 1)) + .6 * max(0, d - 10)); // about as fast as the random crates used to be
// ===== a crew: people who share one save (fa/cr/<code> in the database). Two of them can press Buy at the same moment, so nobody writes a whole save:
// blend(was, mine, now) puts what I changed (from was to mine) on top of what the crew has now. null = somebody else got there first, nothing may change
const OWNED = ["look", "load", "gad", "gs", "trail", "dd", "cr", "swap"], shared = s => { const o = { ...s }; for (const k of OWNED) delete o[k]; return o; }; // what stays personal in a crew
function blend(B, M, V) {
  const o = JSON.parse(JSON.stringify(V)), born = M.reb !== B.reb, copy = x => JSON.parse(JSON.stringify(x)); if (born && V.reb !== B.reb) return null;
  for (const k of ["sal", "core", "parts", "rank", "pearl"]) { o[k] = (V[k] || 0) + (M[k] || 0) - (B[k] || 0); if (o[k] < -.5 && M[k] < B[k]) return null; o[k] = max(0, o[k]); } o.fish = F.join(V.fish, M.fish); o.reb = born ? M.reb : V.reb; o.deep = max(V.deep, M.deep); o.dive = born ? M.dive : V.reb !== B.reb ? V.dive : M.dive === B.dive ? V.dive : max(V.dive, M.dive);
  const strict = (b, m, v, set) => { for (const k of new Set([...Object.keys(b || {}), ...Object.keys(m || {})])) { const x = b ? b[k] : undefined, y = m ? m[k] : undefined; if (x === y) continue; if (!born && (v ? v[k] : undefined) !== x) return false; set(k, y); } return true; };
  for (const k of ["dock", "gift", "items", "eq", "slot"]) if (!strict(B[k], M[k], V[k], (i, y) => { if (y === undefined) delete o[k][i]; else o[k][i] = y; })) return null;
  for (const k of ["shop", "haul"]) if (M[k] !== B[k]) { if (V[k] !== B[k]) return null; o[k] = M[k]; }
  for (const [b, m, v] of [[B.log, M.log, o.log], ...["g", "w", "t", "m"].map(k => [B.own[k], M.own[k], o.own[k]])]) for (const x of m) if (!b.includes(x)) { if (v.includes(x)) return null; v.push(x); }
  for (const k in M.st) o.st[k] = k === "l" ? max(V.st[k] || 0, M.st[k] || 0) : (V.st[k] || 0) + (M.st[k] || 0) - (B.st[k] || 0); for (const k in M.best) o.best[k] = max(V.best[k] || 0, M.best[k]); for (const k in M.evo) o.evo[k] = 1; for (const k in M.mast) o.mast[k] = +((V.mast[k] || 0) + M.mast[k] - (B.mast[k] || 0)).toFixed(1);
  const b = B.task, m = M.task, v = o.task; if (m && (!v || v.d !== m.d)) o.task = copy(m); else if (m && b && b.d === m.d) for (let i = 0; i < 3; i++) { if (m.c[i] !== b.c[i]) { if (v.c[i] !== b.c[i]) return null; v.c[i] = m.c[i]; } v.v[i] = +max(m.v[i], v.v[i] + m.v[i] - b.v[i]).toFixed(2); }
  o.n = V.n + 1; return o;
}
root.FA = { FIND, FAR, blend, shared, TICK, LAST, WEAPONS, PASSIVES, PMAX, WMAX, WAVE, DASH, CALM, FOES, ZONES, LINE, DEEP, MIX, BOSSES, tripOf, bossOf, LEG, STREAM, STRIKE, WHIRL, MINE, SITE, PACTS, COMBO, COMBO_ON, MOVES, STAGE, ELITES, BOSS, Run, zoneOf, meters, needXp, pay, VER, RARE, SLOTS, GEAR, STAT, DOCK, GUNS, AIM, PACK, MEDUSA, GOLD, TRAITS, COST, GIFTS, REB, giftPrice, gift, pearls, rebirth, OLD, LOG, TASKS, fresh, mend, stats, power, CURVE, HARD, LEGS, FITS, FMAX, RELICS, BASE, wants, GADGETS, GMAX, PLUS, SHOT, FIRST, NEXT, slotPrice, dockPrice, gearStats, mastLv, rankOf, crateParts, STEP, worth, topRar };
})(typeof window !== "undefined" ? window : globalThis);
