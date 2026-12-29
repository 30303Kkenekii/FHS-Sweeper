// Everything that lives in Depth: 52 kinds, each with its own way of moving and four colors to find. No drawing (depthart.js) and no network. Loaded before depth.js, which runs it.
// Two sorts: the swarm (goes after you, you find a color by defeating one) and the wild animals (leave you alone, you find a color by swimming up to one, and each does something for you).
// SAVES USE THE PLACE IN THIS LIST and the place of a color: only add at the end, never reorder.
(function (root) {
"use strict";
const { min, max, floor, sqrt, sin, cos, atan2, abs, random, PI } = Math, TAU = PI * 2, clamp = (v, a, b) => (v < a ? a : v > b ? b : v), len = (x, y) => sqrt(x * x + y * y) || 1;

// colors: [name, hue it is moved to (null = as it is), saturation, lightness, pattern, color of the pattern]. The first is how it's painted, the last is the rarest and glows in the color of its pattern
// patterns: b bands, s spots, l a line along the side, h front half, m marble, t stars, k belly, r rings
const LIST = [
  // ----- the swarm. n = health, speed, damage, size, experience. h = the hue it's painted in. pack = how many come together
  { id: "minnow", name: "Ember Minnow", n: [8, 1.5, 6, 11, 1], h: 14, does: "Swims straight at you, never alone.", c: [["Ember"], ["Sky", 205, .9, 1.1], ["Lime Stripe", 85, 1, 1, "l", "#f4ffc9"], ["Royal", 275, 1.1, .8, "t", "#ffd54a"]] },
  { id: "crab", name: "Rust Crab", n: [24, .85, 10, 16, 2], h: 357, does: "Slow, hard and stubborn.", c: [["Rust"], ["Blue Claw", 212, .95, .95], ["Moss Back", 105, .7, .8, "s", "#d8e88a"], ["Porcelain", 210, .25, 1.6, "m", "#2f6fff"]] },
  { id: "jelly", name: "Violet Jelly", n: [15, 1, 8, 15, 1], h: 268, does: "Comes in pushes: rest, then a jump.", c: [["Violet"], ["Peach", 18, 1, 1.05], ["Sea Glass", 165, .9, 1], ["Aurora", 140, 1.2, .95, "l", "#ff8bf0"]] },
  { id: "eel", name: "Grass Eel", n: [20, 1.75, 9, 13, 2], h: 135, does: "Winds from side to side, so shots miss it.", c: [["Grass"], ["Copper", 24, 1, .9], ["Tiger", 38, 1.2, 1, "b", "#2a1505"], ["Live Wire", 215, 1.3, .75, "l", "#7df3ff"]] },
  { id: "puffer", name: "Spike Puffer", n: [42, .8, 11, 19, 3], h: 40, does: "Its spines fly off when it pops.", c: [["Honey"], ["Mint", 158, .8, 1], ["Leopard", 28, 1, .9, "s", "#3a1c08"], ["Party", 320, 1.1, 1.05, "s", "#6ff7ff"]] },
  { id: "urchin", name: "Night Urchin", n: [34, .3, 9, 17, 3], h: 256, does: "Hardly moves. Shoots a spine at a time.", c: [["Night"], ["Wine", 345, .9, .9], ["Pine", 160, .8, .8], ["Sunburst", 44, 1.4, 1.25, "r", "#fff3b0"]] },
  { id: "angler", name: "Lantern Angler", n: [70, 1, 15, 22, 5], h: 195, does: "Waits a moment, then snaps forward.", c: [["Abyss"], ["Mud", 32, .7, .8], ["Bruise", 285, .9, .9, "s", "#d58bff"], ["Ghostlight", 175, .3, 1.7, "k", "#4ffbe0"]] },
  { id: "turtle", name: "Iron Turtle", n: [140, .6, 14, 27, 8], h: 45, does: "Takes a beating and keeps coming.", c: [["Old Iron"], ["Jade", 150, 1, 1], ["Lava", 8, 1.3, .8, "m", "#ff9a3d"], ["Map Back", 40, .8, 1.35, "m", "#1f6f8f"]] },
  { id: "ray", name: "Blue Ray", n: [55, 1.35, 12, 22, 4], h: 213, does: "Glides in on a wide curve.", c: [["Blue"], ["Sand", 38, .6, 1.05], ["Eagle", 230, .7, .5, "s", "#ffffff"], ["Sunset", 12, 1.2, 1, "h", "#ffcf5c"]] },
  { id: "squid", name: "Rose Squid", n: [46, 1.15, 11, 18, 4], h: 340, does: "Keeps its distance and shoots three at once.", c: [["Rose"], ["Plum", 290, .8, .85], ["Lemon", 52, 1, 1.1, "s", "#8a4b00"], ["Ink Heart", 220, .9, .45, "t", "#ff5c9a"]] },
  { id: "barracuda", name: "Barracuda", n: [26, 7.4, 13, 15, 3], h: 195, does: "A pack lines up, then races straight through.", c: [["Steel"], ["Bronze", 32, .9, .85], ["Zebra", 200, .1, 1.35, "b", "#0b1218"], ["Redline", 200, .3, .5, "l", "#ff3d3d"]] },
  { id: "medusa", name: "Medusa", n: [64, .8, 9, 21, 7], h: 148, odd: 1, does: "Heals everything in its green circle.", c: [["Healer"], ["Coral Crown", 10, 1, 1], ["Deep Crown", 225, 1.1, .85], ["Snow Queen", 190, .3, 1.35, "l", "#9fe8ff"]] },
  { id: "shark", name: "Reef Shark", n: [92, 1.35, 15, 22, 6], h: 205, does: "Circles you, stops, then charges.", c: [["Slate"], ["Sandbar", 36, .9, 1], ["Tiger Shark", 200, .6, .85, "b", "#101a22"], ["Bloodmoon", 355, 1.8, .7, "k", "#ffd9d9"]] },
  { id: "nautilus", name: "Cannon Nautilus", n: [88, .75, 12, 20, 6], h: 32, does: "Fires four shots in a row.", c: [["Cream"], ["Slate Shell", 215, .7, .75], ["Raspberry", 335, 1, .9], ["Mother of Pearl", 190, .5, 1.12, "r", "#ffb0ec"]] },
  { id: "gulper", name: "Gulper", n: [125, .95, 16, 25, 8], h: 275, does: "Opens wide and sucks you in.", c: [["Grape"], ["Swamp", 95, .8, .8], ["Black Hole", 250, .5, .4, "r", "#8d7bff"], ["Candy", 330, 1.4, 1.2, "b", "#fff0f8"]] },
  { id: "krill", name: "Krill Cloud", n: [4.5, 1.45, 5, 7, .3], h: 8, pack: 8, does: "A whole cloud that turns as one.", c: [["Shrimp Pink"], ["Glass", 190, .4, 1.25], ["Paprika", 20, 1.4, .8], ["Spark", 55, 1.5, 1.1, "t", "#ffffff"]] },
  { id: "flyer", name: "Flying Fish", n: [17, 1.3, 7, 13, 2], h: 200, does: "Leaps over you. Nothing can hit it in the air.", c: [["Silver Wing"], ["Flame Wing", 16, 1.3, .95], ["Dragonfly", 165, 1.2, .9, "l", "#e8ff9a"], ["Night Glider", 245, 1, .5, "t", "#bcd7ff"]] },
  { id: "lion", name: "Lionfish", n: [58, .9, 11, 19, 4], h: 6, does: "Fans out five slow spines.", c: [["Red Mane"], ["Black Mane", 260, .3, .5], ["Tangerine", 28, 1.2, 1.1, "b", "#fff4e0"], ["King", 46, 1.4, 1.1, "t", "#fff7c2"]] },
  { id: "hermit", name: "Hermit Crab", n: [48, .7, 11, 17, 3], h: 22, does: "Break its shell and it runs at you, furious.", c: [["Brown Spiral"], ["Blueberry", 225, .9, .9], ["Peppermint", 350, .9, 1.15, "b", "#ffffff"], ["Teacup", 195, .4, 1.4, "s", "#3a63d8"]] },
  { id: "star", name: "Starfish", n: [40, .75, 9, 18, 2], h: 24, does: "Falls apart into two smaller ones.", c: [["Orange"], ["Purple", 285, .9, .9], ["Rainforest", 120, 1, .85, "s", "#ffe45c"], ["Shooting Star", 210, .4, 1.4, "t", "#fff27a"]] },
  { id: "mantis", name: "Mantis Shrimp", n: [64, 1.05, 17, 16, 5], h: 150, does: "Winds up, then punches you across the screen.", c: [["Peacock"], ["Red Fist", 0, 1.1, .95], ["Prism", 190, 1.3, 1.05, "b", "#ff9d3d"], ["Champion", 48, 1.5, 1.05, "l", "#ff4a3d"]] },
  { id: "octo", name: "Octopus", n: [78, 1.1, 12, 20, 5], h: 352, does: "Squirts ink and turns up on your other side.", c: [["Brick"], ["Blue Ring", 48, .9, 1.05, "r", "#2f7bff"], ["Mimic", 30, .5, .75, "b", "#f4ead2"], ["Galaxy", 262, 1, .6, "t", "#ffc9f6"]] },
  { id: "snake", name: "Sea Snake", n: [15, 1.7, 8, 12, 1], h: 50, pack: 5, does: "Follows the one in front. Break the chain.", c: [["Banded Yellow"], ["Coral Snake", 2, 1.1, .95, "b", "#14070a"], ["Mamba", 130, 1.1, .6], ["White Fang", 210, .15, 1.35, "l", "#ff5cc0"]] },
  { id: "cuttle", name: "Cuttlefish", n: [52, 1.2, 13, 18, 4], h: 30, does: "Almost invisible until it's close.", c: [["Dune"], ["Seaweed", 110, .8, .8], ["Hypno", 200, 1, 1, "b", "#ffffff"], ["Neon", 300, 1.6, 1.05, "l", "#3dfff0"]] },
  { id: "hammer", name: "Hammerhead", n: [105, 1.5, 16, 23, 7], h: 210, does: "Circles closer and closer.", c: [["Gunmetal"], ["Clay", 20, 1.1, .95], ["Storm", 225, .8, .6, "l", "#cfe0ff"], ["Gold Hammer", 45, 3, 1.05, "k", "#fff6cf"]] },
  { id: "sword", name: "Swordfish", n: [62, 1.25, 12, 19, 5], h: 225, does: "Takes aim along a red line, then shoots across.", c: [["Navy"], ["Teal Blade", 178, 1, .95], ["Duelist", 345, 1, .85, "l", "#ffffff"], ["Excalibur", 200, .35, 1.45, "l", "#ffe27a"]] },
  { id: "torpedo", name: "Shock Ray", n: [70, .8, 14, 20, 5], h: 28, does: "Charges up, then shocks everything around it.", c: [["Mud Ray"], ["Violet Coil", 270, 1.1, 1], ["Target", 200, .5, 1.1, "r", "#ff5a4a"], ["Tesla", 230, 1, .5, "r", "#8ffcff"]] },
  { id: "viper", name: "Viperfish", n: [66, 1.35, 17, 19, 6], h: 190, does: "Stops while you point at it. Look away and it comes.", c: [["Midnight"], ["Rust Fang", 12, 1, .85], ["Toxic", 88, 1.4, .85, "s", "#eaff9a"], ["Moonlit", 215, .25, 1.6, "l", "#7d9bff"]] },
  { id: "isopod", name: "Giant Isopod", n: [120, .7, 15, 21, 7], h: 260, does: "Armored. Rolls up and bowls you over.", c: [["Lilac Plate"], ["Bone", 40, .5, 1.25], ["Oil Slick", 170, 1.1, .6, "b", "#ff8bf0"], ["Royal Guard", 350, 1.6, .7, "b", "#ffcf5c"]] },
  { id: "thief", name: "Cookiecutter", n: [36, 1.7, 7, 13, 4], h: 24, does: "Eats your pearls. Catch it and get twice as many back.", c: [["Cocoa"], ["Mint Chip", 160, .9, 1.1, "s", "#3d2314"], ["Strawberry", 345, 1.3, 1.25], ["Golden Cookie", 42, 1.8, 1.25, "s", "#7a4310"]] },
  { id: "blob", name: "Blobfish", n: [150, .5, 12, 24, 6], h: 345, does: "Bounces off everything and leaves slime behind.", c: [["Pink"], ["Gravel", 210, .3, .8], ["Slime Green", 105, 1.3, .95], ["Jelly Bean", 280, 1.4, 1.05, "t", "#d6ffe9"]] },
  // ----- wild animals. w = size, speed, how many come (from, to), how often
  { id: "clown", name: "Clownfish", w: [12, 1.1, 4, 6, 10], h: 22, does: "A family. Each one heals you a little.", c: [["Classic"], ["Tomato", 2, 1.1, .85], ["Midnight", 240, .5, .4], ["Sugar", 325, .9, 1.25, "s", "#ffffff"]] },
  { id: "seahorse", name: "Seahorse", w: [17, .7, 1, 2, 8], h: 45, does: "Tags along. You fire faster while it's with you.", c: [["Mustard"], ["Lavender", 265, .7, 1.1], ["Coral", 8, 1, 1, "b", "#ffe3bd"], ["Rainbow", 190, 1.2, 1.05, "l", "#ff7ad9"]] },
  { id: "dolphin", name: "Dolphin", w: [34, 3, 2, 3, 6], h: 208, does: "Races along. Your dash comes back twice as fast.", c: [["Bay"], ["Pink River", 340, 1, 1.25], ["Hourglass", 205, .5, .75, "k", "#f3e2b8"], ["Starlight", 235, 1.1, .7, "t", "#ffffff"]] },
  { id: "whale", name: "Blue Whale", w: [165, 1.05, 1, 1, 2.6], h: 212, does: "Its song brings you every pearl around.", c: [["Blue"], ["Old Grey", 210, .25, .95], ["Humpback", 215, .5, .45, "k", "#e9f3f5"], ["Moby", 205, .12, 1.7, "m", "#9fd8ff"]] },
  { id: "whaleshark", name: "Whale Shark", w: [120, 1.2, 1, 1, 3], h: 205, does: "Swallows the small ones on its way.", c: [["Checkerboard"], ["Teal Giant", 175, 1.1, 1], ["Dusk", 285, .8, .9], ["Night Sky", 235, 1.1, .55, "t", "#fff2b0"]] },
  { id: "manta", name: "Manta", w: [62, 1.7, 1, 2, 5], h: 220, does: "Swim under its wing and it carries you.", c: [["Shadow"], ["Chalk", 210, .1, 1.7], ["Ocean", 190, 1.5, 1.2, "h", "#eafcff"], ["Pink Manta", 340, 2, 1.7, "k", "#ffe0ee"]] },
  { id: "sunfish", name: "Sunfish", w: [58, .55, 1, 1, 5], h: 205, does: "Big and calm. Shots can't get past it.", c: [["Moon"], ["Pebble", 40, .5, .9, "s", "#fff6de"], ["Mirror", 200, .1, 1.35, "b", "#5f8fa8"], ["Sunrise", 30, 1.8, 1.1, "h", "#fff0a0"]] },
  { id: "seal", name: "Seal", w: [30, 2.6, 1, 2, 6], h: 210, does: "Plays around you and brings you salvage.", c: [["Harbor"], ["Chocolate", 22, 1.6, .7], ["Dalmatian", 210, .1, 1.45, "s", "#1a2228"], ["Snow Pup", 200, .2, 1.65, "t", "#9fe8ff"]] },
  { id: "tuna", name: "Bluefin Tuna", w: [22, 5.4, 6, 9, 6], h: 218, does: "A school that rams right through the swarm.", c: [["Bluefin"], ["Yellowfin", 48, 1.1, 1.1], ["Skipjack", 200, .5, 1, "l", "#10202c"], ["Rocket", 0, 1.6, .9, "l", "#ffd54a"]] },
  { id: "sardine", name: "Sardine", w: [8, 1.8, 18, 24, 8], h: 200, does: "A shining ball that opens up around you. Full of pearls.", c: [["Tin"], ["Rosy", 350, 1.2, 1.05], ["Green Back", 140, 1.3, .9], ["Solid Gold", 45, 3, 1.05, "t", "#fff9d0"]] },
  { id: "parrot", name: "Parrotfish", w: [22, 1, 1, 3, 8], h: 168, does: "Nibbles on coral and leaves pearls.", c: [["Turquoise"], ["Bubblegum", 325, 1, 1.05], ["Mango", 34, 1.2, 1.05, "h", "#ff5a7a"], ["Macaw", 215, 1.3, .95, "l", "#ffe45c"]] },
  { id: "cleaner", name: "Cleaner Wrasse", w: [12, 1.9, 1, 2, 9], h: 210, does: "Swims to whoever is hurt and patches them up.", c: [["Doctor"], ["Nurse", 345, .9, 1.1], ["Lemon Aid", 55, 1.3, 1.1], ["Angel", 190, .3, 1.35, "l", "#ffd6fb"]] },
  { id: "moonjelly", name: "Moon Jelly", w: [20, .5, 4, 7, 8], h: 200, does: "Soft light. Stuns enemies that touch it.", c: [["Moon"], ["Rose Moon", 335, 1.1, 1], ["Amber Moon", 36, 1.4, .95], ["Eclipse", 260, 1.2, .55, "r", "#ffb35c"]] },
  { id: "orca", name: "Orca", w: [66, 3, 1, 2, 3.4], h: 210, does: "Hunts the biggest enemy around.", c: [["Orca"], ["Iceberg", 200, 1.6, 1.8], ["Rust Fin", 14, 3, 1.3], ["Old Captain", 220, 1, 1.1, "m", "#ffcf5c"]] },
  { id: "oarfish", name: "Oarfish", w: [70, .9, 1, 1, 2.6], h: 205, does: "A ribbon as long as a boat. Brings up salvage.", c: [["Ribbon"], ["Mercury", 210, .1, .85], ["Tiger Ribbon", 42, 1.2, 1.05, "b", "#20140a"], ["Sea Serpent", 140, 1.8, .7, "l", "#ffe45c"]] },
  { id: "coel", name: "Coelacanth", w: [42, .6, 1, 1, 1.6], h: 222, does: "Older than the dinosaurs. Gives you a free upgrade.", c: [["Living Fossil"], ["Bronze Age", 34, 1.1, .95], ["Ashen", 220, .15, 1.2, "s", "#ffffff"], ["Amber", 38, 1.9, 1.15, "m", "#fff0b0"]] },
  { id: "firefly", name: "Firefly Squid", w: [12, 1.3, 7, 10, 7], h: 348, does: "Blue lights that charge your big move.", c: [["Bluelight"], ["Greenlight", 120, .9, .8], ["Candle", 40, 1.2, 1], ["Disco", 285, 1.4, 1.1, "t", "#fff27a"]] },
  { id: "vampire", name: "Vampire Squid", w: [26, .9, 1, 1, 4.4], h: 356, does: "Wraps you in its cloak. The swarm loses you.", c: [["Count"], ["Nightshade", 275, .9, .8], ["Ghoul", 100, .8, .9, "s", "#e8ffc2"], ["Pale Count", 200, .15, 1.8, "k", "#ff3d55"]] },
  { id: "dumbo", name: "Dumbo Octopus", w: [24, .8, 1, 3, 6], h: 28, does: "Shy. Gives you a handful of pearls.", c: [["Apricot"], ["Bluebell", 225, .9, 1], ["Clover", 135, .8, .95, "s", "#f0ffd6"], ["Cotton Candy", 320, 1.1, 1.12, "k", "#a9ecff"]] },
  { id: "dragon", name: "Leafy Seadragon", w: [28, .5, 1, 1, 4], h: 75, does: "Looks like a weed. Worth a lot of experience.", c: [["Leaf"], ["Autumn", 18, 1.1, .9], ["Frost Leaf", 185, .6, 1.25], ["Phoenix", 4, 1.6, 1, "t", "#ffe45c"]] },
  { id: "comb", name: "Comb Jelly", w: [22, .6, 2, 4, 6], h: 185, does: "Ripples in every color. Your gadget is ready again.", c: [["Prism"], ["Ruby Comb", 350, 1.6, .9], ["Emerald Comb", 140, 1.5, .9], ["Nebula", 275, 1.6, .75, "t", "#8ffcff"]] },
];
const AT = {}, KIND = {}; LIST.forEach((f, i) => { AT[f.id] = i; KIND[f.id] = f; });
const RATE = { swarm: [.97838, .02, .0015, .00012], odd: [.8, .16, .034, .006] }, RARITY = ["Common", "Uncommon", "Rare", "Legendary"];
const coat = f => { let r = random(); const p = f.w || f.odd ? RATE.odd : RATE.swarm; for (let i = 3; i > 0; i--) if ((r -= p[i]) < 0) return i; return 0; };
const girth = () => (random() < .035 ? 1.42 + random() * .2 : .8 + random() * .4); // no two are the same size, and now and then there's a whopper

// what a dive's three places are home to. Order for the swarm: what comes first to what comes last
const HOME = [
  { foes: ["minnow", "crab", "jelly", "flyer", "puffer", "star", "hermit", "lion", "ray"], wild: ["clown", "parrot", "seahorse", "sardine", "dolphin", "cleaner", "sunfish", "manta"] },
  { foes: ["minnow", "eel", "krill", "jelly", "snake", "urchin", "cuttle", "octo", "turtle"], wild: ["seahorse", "dragon", "seal", "sardine", "parrot", "cleaner", "moonjelly"] },
  { foes: ["minnow", "squid", "flyer", "eel", "thief", "puffer", "sword", "ray"], wild: ["tuna", "dolphin", "seal", "sardine", "whaleshark", "cleaner"] },
  { foes: ["jelly", "eel", "krill", "ray", "torpedo", "squid", "hammer", "angler"], wild: ["manta", "moonjelly", "orca", "tuna", "whale", "sunfish"] },
  { foes: ["minnow", "ray", "star", "puffer", "snake", "sword", "turtle", "squid"], wild: ["whaleshark", "tuna", "sunfish", "dolphin", "whale", "seal"] },
  { foes: ["krill", "angler", "jelly", "urchin", "viper", "cuttle", "squid", "turtle"], wild: ["moonjelly", "firefly", "dumbo", "vampire", "orca"] },
  { foes: ["ray", "angler", "eel", "hammer", "viper", "squid", "torpedo", "turtle"], wild: ["whale", "orca", "oarfish", "coel", "comb", "firefly"] },
  { foes: ["jelly", "urchin", "krill", "nautilus", "eel", "mantis", "octo", "angler"], wild: ["firefly", "comb", "moonjelly", "dumbo", "dragon", "vampire"] },
  { foes: ["crab", "eel", "hermit", "shark", "thief", "mantis", "octo", "turtle", "nautilus"], wild: ["cleaner", "coel", "oarfish", "dumbo", "manta", "seal"] },
  { foes: ["minnow", "shark", "puffer", "isopod", "sword", "squid", "blob", "gulper"], wild: ["tuna", "orca", "vampire", "firefly", "sunfish", "whaleshark"] },
  { foes: ["urchin", "nautilus", "isopod", "shark", "torpedo", "lion", "angler", "gulper"], wild: ["dumbo", "coel", "comb", "vampire", "cleaner"] },
  { foes: ["shark", "squid", "viper", "isopod", "gulper", "blob", "nautilus", "turtle"], wild: ["oarfish", "coel", "whale", "vampire", "firefly"] },
];
const homes = id => (id === "barracuda" || id === "medusa" ? null : HOME.map((h, i) => (h.foes.includes(id) || h.wild.includes(id) ? i : -1)).filter(i => i >= 0)); // null = everywhere

// ===== how the new ones of the swarm move. R the run, e the creature, p who it's after, D how far away, (ux, uy) the way there, v its speed. Gives back its speed. The first fifteen are in depth.js =====
// e.warn = [radius, 0..1] a red circle that fills up, e.line = 0..1 a red line along (e.cx, e.cy), e.air = in the air, e.al = how well you can see it, e.look2 = its other picture
const MOVE = {
  krill(R, e, p, D, ux, uy, v) { const q = sin(e.t * .055 + (e.flock || 0)) * 1.2; return [ux * v - uy * v * q, uy * v + ux * v * q]; },
  flyer(R, e, p, D, ux, uy, v) { const c = e.t % 118; if (c === 0) { const a = atan2(uy, ux) + (random() - .5) * .5; e.cx = cos(a); e.cy = sin(a); } if (c < 36 && e.cx) { e.air = sin(c / 36 * PI); return [e.cx * v * 3.5, e.cy * v * 3.5]; } e.air = 0; return [ux * v * .7, uy * v * .7]; },
  lion(R, e, p, D, ux, uy, v) { if (R.aims(e, D, 370)) for (const a of [-.56, -.28, 0, .28, .56]) R.shoot(e, atan2(uy, ux) + a, 1.45, .45, 150); const s = e.id % 2 ? 1 : -1; return D < 210 ? [-uy * v * s, ux * v * s] : [ux * v - uy * v * .4 * s, uy * v + ux * v * .4 * s]; },
  hermit(R, e, p, D, ux, uy, v) { if (!e.look2 && e.hp < e.mhp * .5) { e.look2 = 1; e.sp *= 2.3; e.stun = 16; R.ev.push({ k: "shell", x: e.x, y: e.y }); } return [ux * v, uy * v]; },
  star(R, e, p, D, ux, uy, v) { e.spin = (e.spin || 0) + .035; const k = .6 + .6 * max(0, sin(e.t * .05)); return [ux * v * k, uy * v * k]; },
  mantis(R, e, p, D, ux, uy, v) {
    if (e.cool > 0) e.cool--; if (e.wound > 0) { e.warn = [125, 1 - e.wound / 34]; if (--e.wound === 0) { e.warn = null; e.cool = 130; R.ev.push({ k: "punch", x: e.x, y: e.y }); for (const q of R.players) if (q.local && !q.down && !q.gone && q.inv <= 0 && len(q.x - e.x, q.y - e.y) < 135) { const l = len(q.x - e.x, q.y - e.y); R.bite(q, e.dmg * 1.15, e, e.kind); q.vx += (q.x - e.x) / l * 21; q.vy += (q.y - e.y) / l * 21; } } return [0, 0]; }
    if (D < 112 && !(e.cool > 0)) { e.wound = 34; return [0, 0]; } return e.cool > 60 ? [-ux * v * .6, -uy * v * .6] : [ux * v, uy * v]; },
  octo(R, e, p, D, ux, uy, v) { if (!e.inked && e.hp < e.mhp * .62) { e.inked = true; R.clouds.push({ x: e.x, y: e.y, r: 92, t: 170, n: 170 }); R.ev.push({ k: "squirt", x: e.x, y: e.y }); const d = max(170, D); e.x = p.x + ux * d; e.y = p.y + uy * d; } const q = .5 + .9 * max(0, sin(e.t * .075)); return [ux * v * q, uy * v * q]; },
  snake(R, e, p, D, ux, uy, v) { const h = e.head; if (h && h.hp > 0) { const dx = h.x - e.x, dy = h.y - e.y, l = len(dx, dy), k = l > 22 ? min(v * 1.8, (l - 20) * .3) : 0; return [dx / l * k, dy / l * k]; } e.head = null; const q = sin(e.t * .07) * 1.3; return [ux * v - uy * v * q, uy * v + ux * v * q]; },
  cuttle(R, e, p, D, ux, uy, v) { const to = D < 185 || e.hit ? 1 : .13; e.al = (e.al ?? .13) + (to - (e.al ?? .13)) * .07; const k = D < 185 ? 1.35 : .85; return [ux * v * k, uy * v * k]; },
  hammer(R, e, p, D, ux, uy, v) { const s = e.id % 2 ? 1 : -1, c = e.t % 330, want = 330 - c; if (c > 285) { if (c === 286) { e.cx = ux; e.cy = uy; } return [(e.cx || ux) * v * 2.7, (e.cy || uy) * v * 2.7]; } const pull = clamp((D - want) / 60, -1, 1); return [(ux * pull - uy * s * 1.15) * v, (uy * pull + ux * s * 1.15) * v]; },
  sword(R, e, p, D, ux, uy, v) { let c = e.t % 240; if (c === 130) { if (D > 520 || R.t < (R.lance || 0)) { e.t -= 30; c = 100; } else R.lance = R.t + 60; } e.line = 0; if (c < 130) return D < 250 ? [-uy * v, ux * v] : [ux * v, uy * v]; if (c < 178) { if (c < 160) { e.cx = ux; e.cy = uy; } e.line = (c - 129) / 49; e.face = e.cx > 0 ? 1 : -1; return [0, 0]; } return c < 206 && e.cx !== undefined ? [e.cx * 11, e.cy * 11] : [0, 0]; }, // one at a time takes aim
  torpedo(R, e, p, D, ux, uy, v) { const c = e.t % 210; if (c > 158) { e.warn = [112, (c - 158) / 51]; if (c === 209) { e.warn = null; R.ev.push({ k: "shock", x: e.x, y: e.y }); R.fx.push({ k: "ring", x: e.x, y: e.y, r: 118, t: 16, n: 16 }); for (const q of R.players) if (q.local && !q.down && !q.gone && q.inv <= 0 && len(q.x - e.x, q.y - e.y) < 118) R.bite(q, e.dmg * 1.1, e, e.kind); } return [ux * v * .3, uy * v * .3]; } e.warn = null; const q = sin(e.t * .03) * .7; return [ux * v - uy * v * q, uy * v + ux * v * q]; },
  viper(R, e, p, D, ux, uy, v) { const av = p.av === undefined ? 0 : p.av, dot = -(cos(av) * ux + sin(av) * uy), lit = p.av !== undefined && D < 560 && dot > .87; e.al = (e.al ?? 1) + ((lit ? 1 : .55) - (e.al ?? 1)) * .1; return lit ? [0, 0] : [ux * v * 1.45, uy * v * 1.45]; },
  isopod(R, e, p, D, ux, uy, v) { const c = e.t % 250; if (c < 130) { e.look2 = 0; e.hard = 1; return [ux * v, uy * v]; } if (c < 160) { e.look2 = 1; e.cx = ux; e.cy = uy; return [0, 0]; } e.hard = 0; e.spin = (e.spin || 0) + .22 * (e.cx > 0 ? 1 : -1); return [e.cx * v * 5, e.cy * v * 5]; },
  thief(R, e, p, D, ux, uy, v) {
    if ((e.ate | 0) >= 12) { if (D > 720) { e.hp = 0; return [0, 0]; } return [-ux * v * 1.35, -uy * v * 1.35]; } if (e.t % 12 === 0 || (e.gem && e.gem.gone)) { let b = null, bd = 460 * 460; for (const g of R.gems) if (g.k === "xp" && !g.to && !g.gone) { const d = (g.x - e.x) ** 2 + (g.y - e.y) ** 2; if (d < bd) { bd = d; b = g; } } e.gem = b; }
    const g = e.gem; if (!g || g.gone || g.to) return [ux * v * .8, uy * v * .8]; const dx = g.x - e.x, dy = g.y - e.y, l = len(dx, dy); if (l < 16) { g.gone = true; e.loot = (e.loot || 0) + g.v; e.ate = (e.ate | 0) + 1; e.r *= 1.03; e.big *= 1.03; e.gem = null; } return [dx / l * v * 1.5, dy / l * v * 1.5]; },
  blob(R, e, p, D, ux, uy, v) { const q = .7 + .3 * sin(e.t * .05); return [ux * v * q, uy * v * q]; },
};

// ===== wild animals. They live in run.wild, not in the swarm: weapons don't see them. w.met = somebody got close. lead = who they swim with =====
const EVERY = 7.5, CLOSE = 26; // seconds between arrivals, ticks you have to stay close
const steer = (w, x, y, k = .06) => { w.vx += (x - w.vx) * k; w.vy += (y - w.vy) * k; };
const WILD = { // what each one does while it's here. p = the closest diver on this screen
  clown(R, w, p, D, ux, uy) { const quick = p && len(p.vx, p.vy) > 1.6; if (p && D < 170 && !w.met) steer(w, quick ? -ux * 2.6 : ux * .9, quick ? -uy * 2.6 : uy * .9, .1); else roam(w, R, .8); },
  seahorse(R, w, p, D, ux, uy) { if (w.met && w.pal > 0) { w.pal--; const q = w.met; q.beat = 2; const a = w.id * 2 + w.t * .02, x = q.x + cos(a) * 46 - w.x, y = q.y - 26 + sin(a) * 14 - w.y; w.x += x * .07; w.y += y * .07; w.vx = q.vx || 0; w.vy = 0; } else roam(w, R, 1, .7); },
  dolphin(R, w, p, D, ux, uy) { if (p && D < 620 && w.stay > 0) { w.stay--; const a = w.id * 2.4 + w.t * .021, x = p.x + p.vx * 30 + cos(a) * 150 - w.x, y = p.y + p.vy * 30 + sin(a * 2) * 90 - w.y, l = len(x, y), v = min(6.2, l * .05 + 1.4); steer(w, x / l * v, y / l * v, .08); if (D < 230) p.quick = 2; } else roam(w, R, 1.3); },
  whale(R, w) { roam(w, R, 1, .3); if (w.t % 4 === 0) R.near(w.x, w.y, w.r * 1.05, (e, dx, dy) => { if (e.boss) return; const l = len(dx, dy); e.kx += dx / l * 2.2; e.ky += dy / l * 2.2; }); if (w.met && w.t % 300 === 0 || w.song) { w.song = false; R.ev.push({ k: "song", x: w.x, y: w.y }); R.fx.push({ k: "ring", x: w.x, y: w.y, r: 420, t: 40, n: 40 }); for (const g of R.gems) if ((g.k === "xp" || g.k === "sal") && !g.to) g.to = w.met; } },
  whaleshark(R, w) { roam(w, R, 1, .3); if (w.t % 3 === 0) { const mx = w.x + w.face * w.r * .95; R.near(mx, w.y, 62, (e, dx, dy) => { if (e.boss || e.elite || e.r > 17) return; if (dx * dx + dy * dy < 34 * 34) { R.ev.push({ k: "gulp", x: e.x, y: e.y }); R.kill(e, R.players.find(q => q.local) || R.players[0]); } else { const l = len(dx, dy); e.kx -= dx / l * 1.8; e.ky -= dy / l * 1.8; } }); } },
  manta(R, w, p, D) { roam(w, R, 1, .4); if (p && D < w.r * .95 && !p.busy) { p.x += w.vx * .8; p.y += w.vy * .8; p.ride = 3; } },
  sunfish(R, w) { roam(w, R, 1, .25); for (const b of R.bullets) if ((b.x - w.x) ** 2 + (b.y - w.y) ** 2 < (w.r * 1.05) ** 2) b.t = min(b.t, 1); },
  seal(R, w, p, D) { if (p && w.stay > 0 && D < 640) { w.stay--; const a = w.t * .045 + w.id, r = 120 + 50 * sin(w.t * .017), x = p.x + cos(a) * r - w.x, y = p.y + sin(a) * r * .8 - w.y, l = len(x, y), v = min(5, l * .08); steer(w, x / l * v, y / l * v, .12); if (w.met && w.t % 260 === 0) R.gems.push({ k: "sal", v: (1.5 + random() * 1.5) * R.pays(), x: w.x, y: w.y, t: 0 }); } else roam(w, R, 1); },
  tuna(R, w) { roam(w, R, 1, .1); if (w.t % 3 === 0) R.near(w.x, w.y, w.r * .8, (e, dx, dy) => { if (e.boss || (e.im.tuna || 0) > R.t) return; e.im.tuna = R.t + 30; e.kx += w.vx * 1.6; e.ky += w.vy * 1.6; e.stun = max(e.stun || 0, 24); R.hurt(e, (w.pow || 9) * R.might(), R.players.find(q => q.local) || R.players[0], "tuna"); }); },
  sardine(R, w, p, D, ux, uy) { roam(w, R, 1); if (p && D < 120) { const k = (120 - D) / 120 * 4.4; w.x -= ux * k; w.y -= uy * k; } },
  parrot(R, w) { const c = w.t % 210; if (c < 120) roam(w, R, 1); else steer(w, 0, 0, .1); if (c === 170) R.gems.push({ k: "xp", v: (w.met ? 5 : 2.5) * (1 + R.heat() * .4), x: w.x - w.face * 18, y: w.y + 8, t: 0 }); },
  cleaner(R, w) { let q = null, low = .82; for (const p of R.players) if (p.local && !p.down && !p.gone && p.hp / p.mhp < low && len(p.x - w.x, p.y - w.y) < 700) { low = p.hp / p.mhp; q = p; } if (q && (w.gave | 0) < 14) { const x = q.x + cos(w.t * .09) * 26 - w.x, y = q.y + sin(w.t * .13) * 22 - w.y, l = len(x, y), v = min(4.6, l * .14); steer(w, x / l * v, y / l * v, .16); if (l < 46 && w.t % 26 === 0) { w.gave = (w.gave | 0) + 1; q.hp = min(q.mhp, q.hp + q.mhp * .012); R.ev.push({ k: "patch", x: q.x, y: q.y, p: q.i }); } } else roam(w, R, 1); },
  moonjelly(R, w) { const q = .4 + 1.3 * max(0, sin(w.t * .045 + w.id)); roam(w, R, q); if (w.t % 5 === 0) R.near(w.x, w.y, w.r * .8, e => { if (e.boss || e.elite || (e.im.moon || 0) > R.t) return; e.im.moon = R.t + 200; e.stun = max(e.stun || 0, 70); }); },
  orca(R, w, p, D) { if (w.stay > 0) { w.stay--; if (!w.go || w.go.hp <= 0 || w.t % 90 === 0) { let b = null, bs = 0; for (const e of R.foes) if (e.hp > 0 && !e.air && len(e.x - w.x, e.y - w.y) < 560) { const s = e.boss ? 1e12 : e.hp; if (s > bs) { bs = s; b = e; } } w.go = b; } const e = w.go; if (e) { const x = e.x - w.x, y = e.y - w.y, l = len(x, y); steer(w, x / l * 5.4, y / l * 5.4, .07); if (l < e.r + 40 && !(w.bite > w.t)) { w.bite = w.t + 46; R.ev.push({ k: "chomp", x: e.x, y: e.y }); R.hurt(e, e.boss ? 40 * R.might() : min(e.mhp * .3, 90 * R.might()), R.players.find(q => q.local) || R.players[0], "orca", x / l * 6, y / l * 6); } return; } } roam(w, R, 1); },
  oarfish(R, w) { roam(w, R, 1, .2); },
  coel(R, w) { roam(w, R, .6 + .5 * sin(w.t * .03), .2); },
  firefly(R, w, p, D, ux, uy) { roam(w, R, .6 + .8 * max(0, sin(w.t * .06 + w.id))); },
  vampire(R, w) { roam(w, R, 1, .5); w.look2 = w.met ? 1 : 0; },
  dumbo(R, w, p, D, ux, uy) { if (p && D < 150 && !w.met) steer(w, -ux * 1.15, -uy * 1.15, .05); else roam(w, R, .5 + .7 * max(0, sin(w.t * .07))); },
  dragon(R, w, p, D) { roam(w, R, .7, .3); w.al = (w.al ?? .4) + ((D < 230 || w.met ? 1 : .4) - (w.al ?? .4)) * .05; },
  comb(R, w) { roam(w, R, 1, .4); },
};
function roam(w, R, k = 1, turn = 1) { // wander along, more or less the way it was going
  const L = w.lead; if (L && !L.off) { const x = L.x + w.ox + sin(w.t * .031 + w.id) * 9 - w.x, y = L.y + w.oy + cos(w.t * .027 + w.id * 2) * 9 - w.y; steer(w, L.vx + x * .05, L.vy + y * .05, .14); return; }
  w.a += sin(w.t * .013 + w.id) * .006 * turn; steer(w, cos(w.a) * w.sp * k, sin(w.a) * w.sp * k * .7, .05);
}
const GIFT = { // the moment you've met one. p = who did
  clown(R, w, p) { heal(p, .03); }, seahorse(R, w) { w.pal = 25 * 60; }, whale(R, w) { w.song = true; }, sardine(R, w, p) { R.gems.push({ k: "xp", v: 1 + R.heat() * .3, x: w.x, y: w.y, t: 0, to: p }); },
  oarfish(R, w, p) { spill(R, w, 7, 2.4); }, coel(R, w, p) { for (const q of R.players) if (q.local && !q.gone) q.picks++; R.ev.push({ k: "old one" }); }, firefly(R, w, p) { p.ult = min(1, p.ult + .06); },
  vampire(R, w, p) { p.cloak = R.t + 270; R.ev.push({ k: "cloak", p: p.i }); }, dumbo(R, w, p) { for (let i = 0; i < 6; i++) R.gems.push({ k: "xp", v: 2 + R.heat() * .6, x: w.x + cos(i) * 24, y: w.y + sin(i) * 24, t: 0, to: p }); },
  dragon(R, w, p) { for (let i = 0; i < 5; i++) R.gems.push({ k: "xp", v: 7 + R.heat() * 2.4, x: w.x + cos(i * 1.3) * 30, y: w.y + sin(i * 1.3) * 30, t: 0, to: p }); }, comb(R, w, p) { p.gad.cd = max(0, p.gad.cd - (p.gad.n || 0) * .5); }, seal(R, w) { w.stay = max(w.stay, 900); },
};
const heal = (p, k) => { p.hp = min(p.mhp, p.hp + p.mhp * k); }, spill = (R, w, n, v) => { for (let i = 0; i < n; i++) R.gems.push({ k: "sal", v: (v + random() * v) * R.pays(), x: w.x + (i - n / 2) * 16, y: w.y + sin(i * 2) * 26, t: 0 }); };
let uid = 1;
function arrive(R, id, near) { // one animal, or a group, swims into view. near = someone called it
  const f = KIND[id], [size, sp, a, b] = f.w, list = R.players.filter(p => !p.gone && !p.down), p = near || list[floor(random() * list.length)] || R.players[0], n = a + floor(random() * (b - a + 1)), side = random() * TAU, [w, h] = R.view, d = hyp(w / 2, h / 2, side) + size * 1.7 + 50, x = p.x + cos(side) * d, y = p.y + sin(side) * d * (id === "whale" ? .7 : 1), tint = coat(f), go = side + PI + (random() - .5) * (near ? .3 : .9), out = []; let lead = null;
  for (let i = 0; i < n; i++) { const g = id === "whale" || id === "whaleshark" ? .85 + random() * .35 : girth(), ring = i ? size * (id === "sardine" ? 1.1 + sqrt(i) * 1.15 : 1.6 + i * .55) : 0, q = i * 2.4 + random(), o = { id: uid++, kind: id, wild: true, x: x + cos(q) * ring, y: y + sin(q) * ring, ox: cos(q) * ring, oy: sin(q) * ring * .8, r: size * g, big: g, c: tint, a: go, sp: sp * (.9 + random() * .2), vx: cos(go) * sp, vy: sin(go) * sp * .7, t: floor(random() * 200), age: 0, near: 0, met: null, stay: 1100 + floor(random() * 500), face: cos(go) > 0 ? 1 : -1, lead }; if (!i) lead = o; R.wild.push(o); out.push(o); }
  return out;
}
const hyp = (a, b, s) => { const c = abs(cos(s)) || 1e-6, d = abs(sin(s)) || 1e-6; return min(a / c, b / d); }; // from the middle of the screen to its edge
function wild(R) { // once a tick
  const L = R.wild, here = R.players.filter(p => p.local && !p.gone && !p.down); let more = 0; for (const p of here) more = max(more, p.s.wild || 0);
  if ((R.wildT -= 1 + more) <= 0) { R.wildT = EVERY * 60 * (.7 + random() * .6); if (L.length < 30 && !R.boss) { const l = R.zone.wild.filter(id => (KIND[id].w[2] === 1 && KIND[id].w[0] > 50 ? !L.some(w => w.kind === id) : true)); let r = random() * l.reduce((a, id) => a + KIND[id].w[4], 0); const id = l.find(id => (r -= KIND[id].w[4]) <= 0) || l[0]; if (id) arrive(R, id); } }
  const far = max(1150, R.view[0] * .5 + 520);
  for (let i = L.length - 1; i >= 0; i--) {
    const w = L[i]; w.t++; w.age++; let p = null, D = 1e9; for (const q of here) { const d = len(q.x - w.x, q.y - w.y); if (d < D) { D = d; p = q; } } let all = 1e9; for (const q of R.players) if (!q.gone) all = min(all, len(q.x - w.x, q.y - w.y)); if ((w.age > 300 && all > far + w.r) || w.age > 5400) { w.off = true; L[i] = L[L.length - 1]; L.pop(); continue; }
    WILD[w.kind](R, w, p, D, p ? (p.x - w.x) / (D || 1) : 0, p ? (p.y - w.y) / (D || 1) : 0); w.x += w.vx; w.y += w.vy; if (abs(w.vx) > .12) w.face = w.vx > 0 ? 1 : -1;
    if (!w.met) { let q = null; for (const o of here) if ((!o.bot || o.friend) && len(o.x - w.x, o.y - w.y) < w.r + (w.r > 50 ? 30 : 58)) q = o; w.near = q ? w.near + 1 : max(0, w.near - .5); if (w.near >= (w.kind === "sardine" || w.kind === "tuna" ? 5 : CLOSE)) { w.met = q; if (!w.lead) R.greets = (R.greets | 0) + 1; if (GIFT[w.kind]) GIFT[w.kind](R, w, q); R.ev.push({ k: "met", kind: w.kind, c: w.c, x: w.x, y: w.y, p: q.i }); R.find(w.kind, w.c, w.x, w.y); } }
  }
  for (const p of here) { if (p.beat > 0) p.beat--; if (p.quick > 0) { p.quick--; if (p.dcd > 0) p.dcd--; } if (p.ride > 0) p.ride--; }
}
// ===== the book: which colors you've found. In a save it's one text, a hex digit per kind (1, 2, 4, 8 = its four colors) =====
const has = (t, k, c) => (parseInt((t || "")[AT[k]] || "0", 16) >> c & 1) === 1, count = t => { let n = 0; for (const ch of t || "") { const v = parseInt(ch, 16) || 0; n += (v & 1) + (v >> 1 & 1) + (v >> 2 & 1) + (v >> 3 & 1); } return n; };
const tidy = t => { let o = ""; for (let i = 0; i < LIST.length; i++) o += /^[0-9a-f]$/.test((t || "")[i] || "") ? t[i] : "0"; return o; }, join = (a, b) => { a = tidy(a); b = tidy(b); let o = ""; for (let i = 0; i < LIST.length; i++) o += (parseInt(a[i], 16) | parseInt(b[i], 16)).toString(16); return o; };
const mark = (t, k, c) => { t = tidy(t); const i = AT[k]; return t.slice(0, i) + (parseInt(t[i], 16) | 1 << c).toString(16) + t.slice(i + 1); }, kinds = t => [...(t || "")].filter(c => c !== "0").length, sets = t => [...(t || "")].filter(c => c === "f").length;
const PAYS = [0, 0, 1, 3]; // cores for a color you didn't have yet
// Now and then a lot of them come at once: [what the dive calls it, who]
const MOMENTS = [["Whale migration", ["whale", "whale"], 0], ["Manta parade", ["manta", "manta", "manta"], 0], ["Dolphin race", ["dolphin", "dolphin", "tuna"], 0], ["Feeding time", ["sardine", "sardine", "tuna", "seal"], 0], ["Jelly bloom", ["moonjelly", "moonjelly", "comb", "moonjelly"], 1], ["Night lights", ["firefly", "firefly", "comb", "firefly"], 1], ["Orca hunt", ["orca", "orca"], 1], ["Reef rush hour", ["clown", "parrot", "seahorse", "cleaner", "sardine"], 0]];
root.FISH = { has, count, tidy, join, mark, kinds, sets, PAYS, MOMENTS, TOTAL: LIST.length * 4, LIST, AT, KIND, HOME, MOVE, RATE, RARITY, coat, girth, homes, arrive, wild, WILD };
})(typeof window !== "undefined" ? window : globalThis);
