// Everything that lives in Depth: 52 kinds, each with its own way of moving and four colors to find. No drawing (depthart.js) and no network. Loaded before depth.js, which runs it.
// All of them go after you, and you find a color by defeating one. Six kinds glow (gift): beating one gives a buff. Four are giants (giant): one at a time, with a lot of health and a big warned attack.
// SAVES USE THE PLACE IN THIS LIST and the place of a color: only add at the end, never reorder.
(function (root) {
"use strict";
const { min, max, floor, sqrt, sin, cos, atan2, abs, random, PI } = Math, TAU = PI * 2, clamp = (v, a, b) => (v < a ? a : v > b ? b : v), len = (x, y) => sqrt(x * x + y * y) || 1;

// colors: [name, hue it is moved to (null = as it is), saturation, lightness, pattern, color of the pattern]. The first is how it's painted, the last is the rarest and glows in the color of its pattern
// patterns: b bands, s spots, l a line along the side, h front half, m marble, t stars, k belly, r rings
const LIST = [
  // ----- n = health, speed, damage, size, experience. h = the hue it's painted in. pack = how many come together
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
  { id: "clown", name: "Clownfish", n: [14, 1.55, 6, 11, 1.2], h: 22, pack: 4, does: "A family. They circle you and take turns nipping.", c: [["Classic"], ["Tomato", 2, 1.1, .85], ["Midnight", 240, .5, .4], ["Sugar", 325, .9, 1.25, "s", "#ffffff"]] },
  { id: "seahorse", name: "Seahorse", n: [45, .9, 8, 17, 4], h: 45, gift: "Fires faster", does: "Hovers around you and spits bubbles.", c: [["Mustard"], ["Lavender", 265, .7, 1.1], ["Coral", 8, 1, 1, "b", "#ffe3bd"], ["Rainbow", 190, 1.2, 1.05, "l", "#ff7ad9"]] },
  { id: "dolphin", name: "Dolphin", n: [62, 1.6, 12, 25, 6], h: 208, gift: "Quick dashes", does: "Leaps at you out of nowhere.", c: [["Bay"], ["Pink River", 340, 1, 1.25], ["Hourglass", 205, .5, .75, "k", "#f3e2b8"], ["Starlight", 235, 1.1, .7, "t", "#ffffff"]] },
  { id: "whale", name: "Blue Whale", n: [1000, .8, 21, 112, 50], h: 212, giant: 1, does: "Slaps its tail and throws you far away.", c: [["Blue"], ["Old Grey", 210, .25, .95], ["Humpback", 215, .5, .45, "k", "#e9f3f5"], ["Moby", 205, .12, 1.7, "m", "#9fd8ff"]] },
  { id: "whaleshark", name: "Whale Shark", n: [850, .95, 19, 92, 42], h: 205, giant: 1, does: "Opens its huge mouth and sucks you in.", c: [["Checkerboard"], ["Teal Giant", 175, 1.1, 1], ["Dusk", 285, .8, .9], ["Night Sky", 235, 1.1, .55, "t", "#fff2b0"]] },
  { id: "manta", name: "Manta", n: [85, 2.3, 13, 38, 6], h: 220, does: "Sweeps past, turns around and comes back.", c: [["Shadow"], ["Chalk", 210, .1, 1.7], ["Ocean", 190, 1.5, 1.2, "h", "#eafcff"], ["Pink Manta", 340, 2, 1.7, "k", "#ffe0ee"]] },
  { id: "sunfish", name: "Sunfish", n: [210, .62, 14, 38, 11], h: 205, does: "Slow, but it takes forever to bring down.", c: [["Moon"], ["Pebble", 40, .5, .9, "s", "#fff6de"], ["Mirror", 200, .1, 1.35, "b", "#5f8fa8"], ["Sunrise", 30, 1.8, 1.1, "h", "#fff0a0"]] },
  { id: "seal", name: "Seal", n: [48, 1.5, 8.5, 21, 4], h: 210, does: "Rushes to where you're going, not where you are.", c: [["Harbor"], ["Chocolate", 22, 1.6, .7], ["Dalmatian", 210, .1, 1.45, "s", "#1a2228"], ["Snow Pup", 200, .2, 1.65, "t", "#9fe8ff"]] },
  { id: "tuna", name: "Bluefin Tuna", n: [24, 1.45, 7, 16, 1.8], h: 218, pack: 5, does: "The whole school lines up and rams you.", c: [["Bluefin"], ["Yellowfin", 48, 1.1, 1.1], ["Skipjack", 200, .5, 1, "l", "#10202c"], ["Rocket", 0, 1.6, .9, "l", "#ffd54a"]] },
  { id: "sardine", name: "Sardine", n: [4, 1.7, 4, 8, .3], h: 200, pack: 10, does: "A shining ring that closes in around you.", c: [["Tin"], ["Rosy", 350, 1.2, 1.05], ["Green Back", 140, 1.3, .9], ["Solid Gold", 45, 3, 1.05, "t", "#fff9d0"]] },
  { id: "parrot", name: "Parrotfish", n: [44, .95, 10, 18, 3], h: 168, does: "Bites off coral and spits it at you.", c: [["Turquoise"], ["Bubblegum", 325, 1, 1.05], ["Mango", 34, 1.2, 1.05, "h", "#ff5a7a"], ["Macaw", 215, 1.3, .95, "l", "#ffe45c"]] },
  { id: "cleaner", name: "Cleaner Wrasse", n: [20, 1.9, 5, 12, 3], h: 210, gift: "+ Health", does: "Tiny, quick and hard to hit.", c: [["Doctor"], ["Nurse", 345, .9, 1.1], ["Lemon Aid", 55, 1.3, 1.1], ["Angel", 190, .3, 1.35, "l", "#ffd6fb"]] },
  { id: "moonjelly", name: "Moon Jelly", n: [16, 1, 6, 16, 1.2], h: 200, pack: 4, does: "Its sting slows you down.", c: [["Moon"], ["Rose Moon", 335, 1.1, 1], ["Amber Moon", 36, 1.4, .95], ["Eclipse", 260, 1.2, .55, "r", "#ffb35c"]] },
  { id: "orca", name: "Orca", n: [430, 1.6, 19, 52, 26], h: 210, giant: 1, does: "Circles you, then charges along a red line.", c: [["Orca"], ["Iceberg", 200, 1.6, 1.8], ["Rust Fin", 14, 3, 1.3], ["Old Captain", 220, 1, 1.1, "m", "#ffcf5c"]] },
  { id: "oarfish", name: "Oarfish", n: [520, 1.1, 15, 52, 30], h: 205, giant: 1, does: "A ribbon as long as a boat. Throws rings of sparks.", c: [["Ribbon"], ["Mercury", 210, .1, .85], ["Tiger Ribbon", 42, 1.2, 1.05, "b", "#20140a"], ["Sea Serpent", 140, 1.8, .7, "l", "#ffe45c"]] },
  { id: "coel", name: "Coelacanth", n: [190, .8, 15, 32, 9], h: 222, gift: "+ Upgrade", does: "Older than the dinosaurs, and just as stubborn.", c: [["Living Fossil"], ["Bronze Age", 34, 1.1, .95], ["Ashen", 220, .15, 1.2, "s", "#ffffff"], ["Amber", 38, 1.9, 1.15, "m", "#fff0b0"]] },
  { id: "firefly", name: "Firefly Squid", n: [13, 1.4, 6, 12, 1.2], h: 348, pack: 5, gift: "+ Big move", does: "They blink out and pop up closer.", c: [["Bluelight"], ["Greenlight", 120, .9, .8], ["Candle", 40, 1.2, 1], ["Disco", 285, 1.4, 1.1, "t", "#fff27a"]] },
  { id: "vampire", name: "Vampire Squid", n: [62, 1.2, 13, 21, 5], h: 356, does: "Fades into the dark, then opens its cloak at you.", c: [["Count"], ["Nightshade", 275, .9, .8], ["Ghoul", 100, .8, .9, "s", "#e8ffc2"], ["Pale Count", 200, .15, 1.8, "k", "#ff3d55"]] },
  { id: "dumbo", name: "Dumbo Octopus", n: [48, 1, 13, 19, 4], h: 28, does: "Flaps up high and drops on you.", c: [["Apricot"], ["Bluebell", 225, .9, 1], ["Clover", 135, .8, .95, "s", "#f0ffd6"], ["Cotton Candy", 320, 1.1, 1.12, "k", "#a9ecff"]] },
  { id: "dragon", name: "Leafy Seadragon", n: [56, 1.75, 12, 21, 5], h: 75, does: "Looks like a weed until you're close.", c: [["Leaf"], ["Autumn", 18, 1.1, .9], ["Frost Leaf", 185, .6, 1.25], ["Phoenix", 4, 1.6, 1, "t", "#ffe45c"]] },
  { id: "comb", name: "Comb Jelly", n: [42, .9, 9, 19, 4], h: 185, gift: "+ Gadget", does: "Drifts in on waves of light.", c: [["Prism"], ["Ruby Comb", 350, 1.6, .9], ["Emerald Comb", 140, 1.5, .9], ["Nebula", 275, 1.6, .75, "t", "#8ffcff"]] },
];
const X = root.FISH2; LIST.push(...X.LIST); // 75 more, from the deep half (depthfish2.js)
const AT = {}, KIND = {}; LIST.forEach((f, i) => { AT[f.id] = i; KIND[f.id] = f; });
const RATE = { swarm: [.97838, .02, .0015, .00012], odd: [.8, .16, .034, .006] }, RARITY = ["Common", "Uncommon", "Rare", "Legendary"];
const coat = f => { let r = random(); const p = f.gift || f.giant || f.odd ? RATE.odd : RATE.swarm; for (let i = 3; i > 0; i--) if ((r -= p[i]) < 0) return i; return 0; };
const girth = () => (random() < .035 ? 1.42 + random() * .2 : .8 + random() * .4); // no two are the same size, and now and then there's a whopper

// what a dive's three places are home to. foes = the swarm, what comes first to what comes last. glow = who carries a buff there, big = its giants
const HOME = [
  { foes: ["minnow", "clown", "crab", "sardine", "jelly", "flyer", "parrot", "puffer", "star", "hermit", "lion", "ray", "manta"], glow: ["seahorse", "cleaner", "dolphin"], big: ["whaleshark"] },
  { foes: ["minnow", "eel", "clown", "krill", "jelly", "sardine", "snake", "urchin", "parrot", "seal", "cuttle", "dragon", "octo", "turtle"], glow: ["seahorse", "cleaner"], big: ["whaleshark"] },
  { foes: ["minnow", "sardine", "squid", "tuna", "flyer", "eel", "thief", "puffer", "seal", "sword", "ray"], glow: ["dolphin", "cleaner"], big: ["whaleshark", "whale"] },
  { foes: ["jelly", "eel", "krill", "moonjelly", "ray", "tuna", "torpedo", "squid", "hammer", "manta", "angler", "sunfish"], glow: ["dolphin", "firefly"], big: ["orca", "whale"] },
  { foes: ["minnow", "ray", "star", "tuna", "puffer", "snake", "seal", "sword", "manta", "sunfish", "turtle", "squid"], glow: ["dolphin", "seahorse"], big: ["whale", "orca"] },
  { foes: ["krill", "moonjelly", "angler", "jelly", "urchin", "dumbo", "viper", "cuttle", "vampire", "squid", "turtle"], glow: ["firefly", "comb"], big: ["oarfish", "orca"] },
  { foes: ["ray", "angler", "eel", "moonjelly", "hammer", "viper", "vampire", "squid", "torpedo", "manta", "turtle"], glow: ["comb", "coel", "firefly"], big: ["whale", "oarfish"] },
  { foes: ["jelly", "urchin", "krill", "moonjelly", "dumbo", "nautilus", "eel", "mantis", "dragon", "octo", "angler"], glow: ["firefly", "comb"], big: ["oarfish"] },
  { foes: ["crab", "eel", "hermit", "shark", "thief", "dumbo", "mantis", "octo", "dragon", "turtle", "nautilus"], glow: ["cleaner", "coel"], big: ["oarfish", "whaleshark"] },
  { foes: ["minnow", "tuna", "shark", "puffer", "isopod", "vampire", "sword", "squid", "blob", "sunfish", "gulper"], glow: ["firefly", "coel"], big: ["orca", "whale"] },
  { foes: ["urchin", "dumbo", "nautilus", "isopod", "shark", "torpedo", "vampire", "lion", "angler", "gulper"], glow: ["comb", "coel", "cleaner"], big: ["oarfish", "orca"] },
  { foes: ["shark", "squid", "viper", "vampire", "isopod", "gulper", "blob", "nautilus", "turtle"], glow: ["coel", "firefly"], big: ["whale", "oarfish", "orca"] },
];
const homes = id => (id === "barracuda" || id === "medusa" ? null : HOME.map((h, i) => ([...h.foes, ...h.glow, ...h.big].includes(id) ? i : -1)).filter(i => i >= 0)); // null = everywhere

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
  isopod(R, e, p, D, ux, uy, v) { const c = e.t % 250; if (e.cx === undefined) { e.cx = ux; e.cy = uy; } if (c < 130) { e.look2 = 0; e.hard = 1; return [ux * v, uy * v]; } if (c < 160) { e.look2 = 1; e.cx = ux; e.cy = uy; return [0, 0]; } e.hard = 0; e.spin = (e.spin || 0) + .22 * (e.cx > 0 ? 1 : -1); return [e.cx * v * 5, e.cy * v * 5]; },
  thief(R, e, p, D, ux, uy, v) {
    if ((e.ate | 0) >= 12) { if (D > 720) { e.hp = 0; return [0, 0]; } return [-ux * v * 1.35, -uy * v * 1.35]; } if (e.t % 12 === 0 || (e.gem && e.gem.gone)) { let b = null, bd = 460 * 460; for (const g of R.gems) if (g.k === "xp" && !g.to && !g.gone) { const d = (g.x - e.x) ** 2 + (g.y - e.y) ** 2; if (d < bd) { bd = d; b = g; } } e.gem = b; }
    const g = e.gem; if (!g || g.gone || g.to) return [ux * v * .8, uy * v * .8]; const dx = g.x - e.x, dy = g.y - e.y, l = len(dx, dy); if (l < 16) { g.gone = true; e.loot = (e.loot || 0) + g.v; e.ate = (e.ate | 0) + 1; e.r *= 1.03; e.big *= 1.03; e.gem = null; } return [dx / l * v * 1.5, dy / l * v * 1.5]; },
  blob(R, e, p, D, ux, uy, v) { const q = .7 + .3 * sin(e.t * .05); return [ux * v * q, uy * v * q]; },
  clown(R, e, p, D, ux, uy, v) { const c = (e.t + e.id * 31) % 170; if (c < 118) return ring(e, D, ux, uy, v, 135, .95); if (c === 118 || e.cx === undefined) { e.cx = ux; e.cy = uy; } return [e.cx * v * 2.2, e.cy * v * 2.2]; },
  parrot(R, e, p, D, ux, uy, v) { if (R.aims(e, D, 370)) for (const a of [-.13, .13]) R.shoot(e, atan2(uy, ux) + a, 1.8, .55); return D < 190 ? [-ux * v * .6, -uy * v * .6] : [ux * v, uy * v]; },
  sardine(R, e, p, D, ux, uy, v) { return ring(e, D, ux, uy, v, 250 - e.t % 300 * .75, 1.15, (e.flock || 0) > PI ? 1 : -1); },
  seal(R, e, p, D, ux, uy, v) { const c = e.t % 190; if (c < 118) return ring(e, D, ux, uy, v, 230, .9); if (c < 140 || e.cx === undefined) { const x = p.x + (p.vx || 0) * 38 - e.x, y = p.y + (p.vy || 0) * 38 - e.y, l = len(x, y); e.cx = x / l; e.cy = y / l; return [0, 0]; } return [e.cx * v * 3, e.cy * v * 3]; },
  manta(R, e, p, D, ux, uy, v) { const to = atan2(uy, ux); if (e.a === undefined) e.a = to; const d = atan2(sin(to - e.a), cos(to - e.a)); e.a += clamp(d, -.024, .024); return [cos(e.a) * v, sin(e.a) * v]; },
  sunfish(R, e, p, D, ux, uy, v) { const q = .85 + .25 * sin(e.t * .04); return [ux * v * q, uy * v * q]; },
  tuna(R, e, p, D, ux, uy, v) { // the whole school goes the same way at the same moment
    const c = e.t % 270; e.line = 0; if (c < 150) return D < 270 ? ring(e, D, ux, uy, v, 270, .6, (e.flock || 0) > PI ? 1 : -1) : [ux * v, uy * v]; if (c === 150 || e.cx === undefined) { const r = R.ram; if (r && r.f === e.flock && R.t - r.t < 3) { e.cx = r.x; e.cy = r.y; } else { e.cx = ux; e.cy = uy; R.ram = { f: e.flock, t: R.t, x: ux, y: uy }; } }
    if (c < 194) { e.line = (c - 149) / 45; e.face = e.cx > 0 ? 1 : -1; return [0, 0]; } return c < 236 ? [e.cx * 7.6, e.cy * 7.6] : [e.cx, e.cy]; },
  moonjelly(R, e, p, D, ux, uy, v) { const q = .3 + 1.35 * max(0, sin(e.t * .05 + e.id)); return [ux * v * q, uy * v * q]; },
  dragon(R, e, p, D, ux, uy, v) { if (!e.woke && (D < 230 || e.hp < e.mhp)) e.woke = true; e.al = (e.al ?? .4) + ((e.woke ? 1 : .4) - (e.al ?? .4)) * .08; if (!e.woke) return [ux * v * .4, uy * v * .4]; const q = sin(e.t * .06) * .7; return [ux * v - uy * v * q, uy * v + ux * v * q]; },
  vampire(R, e, p, D, ux, uy, v) { const open = D < 235; e.look2 = open ? 1 : 0; e.al = (e.al ?? .2) + ((open || e.hit ? 1 : .2) - (e.al ?? .2)) * .07; const k = open ? 1.45 : .95; return [ux * v * k, uy * v * k]; },
  dumbo(R, e, p, D, ux, uy, v) { // up it goes, over you, and down. The circle shows where
    const c = e.t % 215; if (c < 125) return [ux * v * .8, uy * v * .8]; if (c === 125 && D > 330) { e.t -= 40; return [ux * v, uy * v]; } if (c < 172) { e.air = min(1, (c - 124) / 14); if (c < 158) { const k = min(v * 4, D * .1); return [ux * k, uy * k]; } }
    if (c < 186) { e.air = c < 172 ? 1 : (186 - c) / 14; e.warn = [80, (c - 157) / 28]; if (c === 185) { e.air = 0; e.warn = null; slam(R, e, 88, 7, 1); } return [0, 0]; } e.air = 0; e.warn = null; return [0, 0]; },
  // giants
  whale(R, e, p, D, ux, uy, v) { const c = e.t % 300; if (c === 215 && D > 330) { e.t -= 30; return [ux * v, uy * v]; } if (c > 215 && c < 285) { e.warn = [235, (c - 215) / 69]; if (c === 284) { e.warn = null; slam(R, e, 245, 24, 1.1); } return [0, 0]; } e.warn = null; return [ux * v, uy * v]; },
  whaleshark(R, e, p, D, ux, uy, v) { const c = e.t % 280; e.suck = 0; if (c > 120 && D < 520) { e.suck = min(1, (c - 120) / 40); for (const q of R.players) if (q.local && !q.down && !q.gone && !q.busy && !(q.dash > 0)) { const x = q.x - e.x, y = q.y - e.y, l = len(x, y); if (l < 440) { const k = 1.25 * e.suck * (1 - l / 520); q.x -= x / l * k; q.y -= y / l * k; } } return [ux * v * .5, uy * v * .5]; } return [ux * v, uy * v]; },
  orca(R, e, p, D, ux, uy, v) { let c = e.t % 290; if (c === 180) { if (D > 540 || R.t < (R.lance || 0)) { e.t -= 30; c = 150; } else R.lance = R.t + 90; } e.line = 0; if (c < 180) return ring(e, D, ux, uy, v, 290, 1.1); if (c < 236) { if (c < 214) { e.cx = ux; e.cy = uy; } e.line = (c - 179) / 57; e.face = e.cx > 0 ? 1 : -1; return [0, 0]; } return c < 272 && e.cx !== undefined ? [e.cx * 10.5, e.cy * 10.5] : [0, 0]; },
  oarfish(R, e, p, D, ux, uy, v) { if (R.aims(e, D, 460)) for (let i = 0; i < 10; i++) R.shoot(e, i / 10 * TAU + e.id, 1.7, .55, 210); const q = sin(e.t * .035) * 1.1; return D < 210 ? ring(e, D, ux, uy, v, 230, 1) : [ux * v - uy * v * q, uy * v + ux * v * q]; },
  // the ones that glow
  seahorse(R, e, p, D, ux, uy, v) { if (R.aims(e, D, 360)) R.shoot(e, atan2(uy, ux), 1.75, .6); return ring(e, D, ux, uy, v, 200, .5); },
  dolphin(R, e, p, D, ux, uy, v) { const c = e.t % 150; if (c === 0 || e.cx === undefined) { e.cx = ux; e.cy = uy; } if (c < 46) { e.air = sin(c / 46 * PI); return [e.cx * v * 3.2, e.cy * v * 3.2]; } e.air = 0; return [ux * v * .75, uy * v * .75]; },
  cleaner(R, e, p, D, ux, uy, v) { const q = sin(e.t * .11 + e.id) * 1.5; return [ux * v - uy * v * q, uy * v + ux * v * q]; },
  comb(R, e, p, D, ux, uy, v) { const k = .5 + .8 * max(0, sin(e.t * .05)), q = sin(e.t * .02) * .8; return [(ux - uy * q) * v * k, (uy + ux * q) * v * k]; },
  firefly(R, e, p, D, ux, uy, v) { const c = (e.t + e.id * 17) % 125, on = c < 46; e.al = (e.al ?? 1) + ((on ? 1 : .3) - (e.al ?? 1)) * .15; return on ? [ux * v * .7, uy * v * .7] : [ux * v * 1.5, uy * v * 1.5]; },
  coel(R, e, p, D, ux, uy, v) { const k = e.hp < e.mhp * .5 ? 1.7 : 1, q = sin(e.t * .03) * .5; return [(ux - uy * q) * v * k, (uy + ux * q) * v * k]; },
};
const ring = (e, D, ux, uy, v, r, turn = 1, s = e.id % 2 ? 1 : -1) => { const k = clamp((D - r) / 55, -1, 1); return [(ux * k - uy * s * turn) * v, (uy * k + ux * s * turn) * v]; }; // around you, r away
function slam(R, e, r, push, k) { R.ev.push({ k: e.heavy ? "quake" : "slam", x: e.x, y: e.y, r }); R.fx.push({ k: "ring", x: e.x, y: e.y, r, t: 18, n: 18 }); for (const q of R.players) if (q.local && !q.down && !q.gone && q.inv <= 0) { const x = q.x - e.x, y = q.y - e.y, l = len(x, y); if (l < r) { R.bite(q, e.dmg * k, e, e.kind); q.vx += x / l * push; q.vy += y / l * push; } } }

// ===== friends: animals you called yourself (Fish Call, Whistle, Stampede). They live in run.wild, not in the swarm: weapons don't see them. lead = who they swim with =====
const steer = (w, x, y, k = .06) => { w.vx += (x - w.vx) * k; w.vy += (y - w.vy) * k; };
const PALS = { orca: [66, 3, 1, 1], tuna: [22, 5.4, 6, 9], dolphin: [34, 3, 2, 3], cleaner: [12, 1.9, 1, 2], whaleshark: [120, 1.2, 1, 1], seahorse: [17, .7, 1, 2] }; // size, speed, how many (from, to)
const PAL = { // what each one does while it's here. p = the closest diver on this screen
  seahorse(R, w, p) { const q = w.met; if (q && !q.gone && w.stay-- > 0) { q.beat = max(q.beat || 0, 2); const a = w.id * 2 + w.t * .02, x = q.x + cos(a) * 46 - w.x, y = q.y - 26 + sin(a) * 14 - w.y, l = len(x, y), v = min(9, l * .08); w.vx = x / l * v; w.vy = y / l * v; } else roam(w, 4); },
  dolphin(R, w, p, D) { if (p && D < 620 && w.stay-- > 0) { const a = w.id * 2.4 + w.t * .021, x = p.x + p.vx * 30 + cos(a) * 150 - w.x, y = p.y + p.vy * 30 + sin(a * 2) * 90 - w.y, l = len(x, y), v = min(6.2, l * .05 + 1.4); steer(w, x / l * v, y / l * v, .08); if (D < 230) p.quick = max(p.quick || 0, 2); } else roam(w, 1.3); },
  whaleshark(R, w) { roam(w, 1, .3); if (w.t % 3 === 0) { const mx = w.x + w.face * w.r * .95; R.near(mx, w.y, 62, (e, dx, dy) => { if (e.boss || e.elite || e.r > 17) return; if (dx * dx + dy * dy < 34 * 34) { R.ev.push({ k: "gulp", x: e.x, y: e.y }); R.kill(e, R.players.find(q => q.local) || R.players[0]); } else { const l = len(dx, dy); e.kx -= dx / l * 1.8; e.ky -= dy / l * 1.8; } }); } },
  tuna(R, w) { roam(w, 1, .1); if (w.t % 3 === 0) R.near(w.x, w.y, w.r * .8, e => { if (e.boss || (e.im.tuna || 0) > R.t) return; e.im.tuna = R.t + 30; e.kx += w.vx * 1.6; e.ky += w.vy * 1.6; e.stun = max(e.stun || 0, 24); R.hurt(e, (w.pow || 9) * R.might(), R.players.find(q => q.local) || R.players[0], "tuna"); }); },
  cleaner(R, w) { let q = null, low = .82; for (const p of R.players) if (p.local && !p.down && !p.gone && p.hp / p.mhp < low && len(p.x - w.x, p.y - w.y) < 700) { low = p.hp / p.mhp; q = p; } if (q && (w.gave | 0) < 14) { const x = q.x + cos(w.t * .09) * 26 - w.x, y = q.y + sin(w.t * .13) * 22 - w.y, l = len(x, y), v = min(4.6, l * .14); steer(w, x / l * v, y / l * v, .16); if (l < 46 && w.t % 26 === 0) { w.gave = (w.gave | 0) + 1; q.hp = min(q.mhp, q.hp + q.mhp * .012); R.ev.push({ k: "patch", x: q.x, y: q.y, p: q.i }); } } else roam(w, 1); },
  orca(R, w) { if (w.stay > 0) { w.stay--; if (!w.go || w.go.hp <= 0 || w.t % 90 === 0) { let b = null, bs = 0; for (const e of R.foes) if (e.hp > 0 && !e.air && len(e.x - w.x, e.y - w.y) < 560) { const s = e.boss ? 1e12 : e.hp; if (s > bs) { bs = s; b = e; } } w.go = b; } const e = w.go; if (e) { const x = e.x - w.x, y = e.y - w.y, l = len(x, y); steer(w, x / l * 5.4, y / l * 5.4, .07); if (l < e.r + 40 && !(w.bite > w.t)) { w.bite = w.t + 46; R.ev.push({ k: "chomp", x: e.x, y: e.y }); R.hurt(e, e.boss ? 40 * R.might() : min(e.mhp * .3, 90 * R.might()), R.players.find(q => q.local) || R.players[0], "orca", x / l * 6, y / l * 6); } return; } } roam(w, 1); },
};
function roam(w, k = 1, turn = 1) { // wander along, more or less the way it was going
  const L = w.lead; if (L && !L.off) { const x = L.x + w.ox + sin(w.t * .031 + w.id) * 9 - w.x, y = L.y + w.oy + cos(w.t * .027 + w.id * 2) * 9 - w.y; steer(w, L.vx + x * .05, L.vy + y * .05, .14); return; }
  w.a += sin(w.t * .013 + w.id) * .006 * turn; steer(w, cos(w.a) * w.sp * k, sin(w.a) * w.sp * k * .7, .05);
}
let uid = 1;
function arrive(R, id, p) { // a friend, or a school of them, comes to help p
  const [size, sp, a, b] = PALS[id], n = a + floor(random() * (b - a + 1)), side = random() * TAU, [w, h] = R.view, d = hyp(w / 2, h / 2, side) + size * 1.7 + 50, x = p.x + cos(side) * d, y = p.y + sin(side) * d, tint = coat(KIND[id]), go = side + PI + (random() - .5) * .3, out = []; let lead = null;
  for (let i = 0; i < n; i++) { const g = girth(), ring = i ? size * (1.6 + i * .55) : 0, q = i * 2.4 + random(), o = { id: uid++, kind: id, x: x + cos(q) * ring, y: y + sin(q) * ring, ox: cos(q) * ring, oy: sin(q) * ring * .8, r: size * g, big: g, c: tint, a: go, sp: sp * (.9 + random() * .2), vx: cos(go) * sp, vy: sin(go) * sp * .7, t: floor(random() * 200), age: 0, met: p, stay: 1100 + floor(random() * 500), face: cos(go) > 0 ? 1 : -1, lead }; if (!i) lead = o; R.wild.push(o); out.push(o); }
  return out;
}
const hyp = (a, b, s) => { const c = abs(cos(s)) || 1e-6, d = abs(sin(s)) || 1e-6; return min(a / c, b / d); }; // from the middle of the screen to its edge
// ===== who comes besides the swarm: every now and then one that glows, and later a giant =====
const GLOW = { every: 18, most: 8 }, GIANT = { first: 125, every: 75 }, OFTEN = { cleaner: 9, seahorse: 8, dolphin: 6, comb: 6, firefly: 7, coel: 2 }; // seconds, how many glow at once
function comes(R, id) { // one, or its whole pack, in one color
  const [x, y] = R.spot(); if (!KIND[id].gift && !KIND[id].giant) return R.bunch(id, x, y); const n = KIND[id].pack || 1, c = coat(KIND[id]); let first = null; for (let i = 0; i < n; i++) { const e = R.add(id, x + (i ? random() - .5 : 0) * 90, y + (i ? random() - .5 : 0) * 90, { c, set: KIND[id].giant ? { heavy: true, t: 0 } : {} }); if (!first) (first = e).lead = true; } if (KIND[id].giant) R.ev.push({ k: "giant", kind: id }); return first;
}
function wild(R) { // once a tick
  const here = R.players.filter(p => p.local && !p.gone && !p.down), calm = R.rest || R.boss; let more = 0; for (const p of here) more = max(more, p.s.wild || 0);
  if (!calm && (R.wildT -= 1 + more) <= 0) { R.wildT = GLOW.every * 60 * (.75 + random() * .5); if (R.foes.reduce((n, e) => n + (KIND[e.kind].gift ? 1 : 0), 0) < GLOW.most) { const l = R.zone.glow; let r = random() * l.reduce((a, id) => a + OFTEN[id], 0); comes(R, l.find(id => (r -= OFTEN[id]) <= 0) || l[0]); } }
  if (!calm && R.secs() > (R.leg ? 20 : R.dare(5) ? 45 : GIANT.first) && --R.giantT <= 0) { R.giantT = GIANT.every * (R.dare(5) ? 30 : 60); if (!R.foes.some(e => KIND[e.kind].giant)) comes(R, R.zone.big[floor(random() * R.zone.big.length)]); }
  const L = R.wild, far = max(1150, R.view[0] * .5 + 520);
  for (let i = L.length - 1; i >= 0; i--) {
    const w = L[i]; w.t++; w.age++; let p = null, D = 1e9; for (const q of here) { const d = len(q.x - w.x, q.y - w.y); if (d < D) { D = d; p = q; } } let all = 1e9; for (const q of R.players) if (!q.gone) all = min(all, len(q.x - w.x, q.y - w.y)); if ((w.age > 300 && all > far + w.r) || w.age > 3600) { w.off = true; L[i] = L[L.length - 1]; L.pop(); continue; }
    PAL[w.kind](R, w, p, D); w.x += w.vx; w.y += w.vy; if (abs(w.vx) > .12) w.face = w.vx > 0 ? 1 : -1;
  }
  for (const p of here) { if (p.beat > 0) p.beat--; if (p.quick > 0) { p.quick--; if (p.dcd > 0) p.dcd--; } if (p.numb > 0) p.numb--; }
}
Object.assign(MOVE, X.MOVE({ ring, slam })); Object.assign(OFTEN, X.OFTEN);
const LAST = 600; // how long a buff lasts, in ticks
function gift(R, e) { // a glowing one is beaten: everybody on this screen gets its buff
  const l = R.players.filter(p => p.local && !p.gone && !p.down), k = e.kind; if (e.lead || !KIND[k].pack) R.greets = (R.greets | 0) + 1;
  for (const p of l) { if (k === "cleaner") p.hp = min(p.mhp, p.hp + p.mhp * .12); else if (k === "seahorse") p.beat = max(p.beat || 0, LAST); else if (k === "dolphin") p.quick = max(p.quick || 0, LAST); else if (k === "comb") p.gad.cd = max(0, p.gad.cd - (p.gad.n || 0) * .6); else if (k === "firefly") p.ult = min(1, p.ult + .04); else if (k === "coel") p.picks++; else if (k === "axolotl") p.ward = 1; }
  if (k === "visitor" && l.length) for (const g of R.gems) if (g.k === "xp" || g.k === "sal") g.to = l[0];
  if (k === "coel") R.ev.push({ k: "old one" }); R.ev.push({ k: "buff", kind: k, x: e.x, y: e.y, p: l.length ? l[0].i : 0 });
}
// ===== the book: which colors you've found. In a save it's one text, a hex digit per kind (1, 2, 4, 8 = its four colors) =====
const has = (t, k, c) => (parseInt((t || "")[AT[k]] || "0", 16) >> c & 1) === 1, count = t => { let n = 0; for (const ch of t || "") { const v = parseInt(ch, 16) || 0; n += (v & 1) + (v >> 1 & 1) + (v >> 2 & 1) + (v >> 3 & 1); } return n; };
const tidy = t => { let o = ""; for (let i = 0; i < LIST.length; i++) o += /^[0-9a-f]$/.test((t || "")[i] || "") ? t[i] : "0"; return o; }, join = (a, b) => { a = tidy(a); b = tidy(b); let o = ""; for (let i = 0; i < LIST.length; i++) o += (parseInt(a[i], 16) | parseInt(b[i], 16)).toString(16); return o; };
const mark = (t, k, c) => { t = tidy(t); const i = AT[k]; return t.slice(0, i) + (parseInt(t[i], 16) | 1 << c).toString(16) + t.slice(i + 1); }, kinds = t => [...(t || "")].filter(c => c !== "0").length, sets = t => [...(t || "")].filter(c => c === "f").length;
const PAYS = [0, 0, 1, 3]; // cores for a color you didn't have yet
// Now and then a lot of them come at once: [what the dive calls it, who, 0 = light places, 1 = dark ones, not before this second]
const MOMENTS = [["Sardine storm", ["sardine", "sardine", "sardine", "sardine"], 0, 0], ["Tuna run", ["tuna", "tuna", "tuna"], 0, 100], ["Manta parade", ["manta", "manta", "manta", "manta"], 0, 0], ["Family trouble", ["clown", "clown", "clown", "clown"], 0, 0], ["Orca hunt", ["orca", "orca"], 0, 200], ["Jelly bloom", ["moonjelly", "moonjelly", "moonjelly", "moonjelly", "comb"], 1, 0], ["Night lights", ["firefly", "firefly", "firefly"], 1, 0], ["Things in the dark", ["vampire", "vampire", "vampire", "vampire"], 1, 0], ["Orca hunt", ["orca", "orca"], 1, 200], ...X.MOMENTS]; // some have a fifth part: only in these places
root.FISH = { TOUCH: X.TOUCH, DIES: X.DIES, has, count, tidy, join, mark, kinds, sets, PAYS, MOMENTS, TOTAL: LIST.length * 4, LIST, AT, KIND, HOME, MOVE, RATE, RARITY, coat, girth, homes, arrive, wild, comes, gift, LAST };
})(typeof window !== "undefined" ? window : globalThis);
