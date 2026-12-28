// Every theme, for the Nova page (index.html, the Locker) and Sweepverse (sweepverse.html). The other games only read the finished colors from localStorage msThemeCss (nova.js).
// msTheme = the theme somebody picked. Nothing there = never picked one = START. Add a theme at the end of its group; never rename a key.
(function () {
"use strict";
const START = "dark";
// board colors, plus the panel colors (css) of the themes you unlock
const THEMES = {
  classic: { label: "Classic", bg: "#c0c0c0", hidden: "#c0c0c0", light: "#fff", shade: "#808080", open: "#e0e0e0", grid: "#808080", start: "#66cc66", pole: "#000",
    nums: ["", "#0000ff", "#007b00", "#ff0000", "#00007b", "#7b0000", "#007b7b", "#000000", "#7b7b7b"] },
  dark: { label: "Dark", bg: "#222", hidden: "#444", light: "#666", shade: "#1a1a1a", open: "#2b2b2b", grid: "#1a1a1a", start: "#2e7d32", pole: "#ddd",
    nums: ["", "#6ea8ff", "#6fd66f", "#ff6b6b", "#b39dff", "#ffab66", "#55d6d6", "#ffffff", "#aaaaaa"] },
  future: { label: "Futuristic", bg: "#0f172a", hidden: "#475569", open: "#e2e8f0", grid: "#0f172a", start: "#22c55e", pole: "#e2e8f0", round: true,
    nums: ["", "#2563eb", "#15803d", "#dc2626", "#6d28d9", "#b45309", "#0e7490", "#111827", "#6b7280"] },
  // [key, label, points needed, covered, light, shade, open, panel, text, accent, dark?]
  ...Object.fromEntries([
    ["xmas", "🎄 Christmas", 0, "#b91c1c", "#ef4444", "#7f1d1d", "#f0fdf4", "#14532d", "#ffffff", "#dc2626"],
    ["sakura", "🌸 Sakura", 2500, "#f472b6", "#fbcfe8", "#9d174d", "#fff1f2", "#831843", "#fff1f2", "#db2777"],
    ["forest", "Forest", 5000, "#3f6212", "#65a30d", "#1a2e05", "#ecfccb", "#1c2b12", "#ecfccb", "#4d7c0f"],
    ["blueprint", "Blueprint", 7500, "#2563eb", "#60a5fa", "#1e3a8a", "#0f1f52", "#0b1740", "#dbeafe", "#2563eb", true],
    ["desert", "Desert", 10000, "#d4a35f", "#f3d9a4", "#8a5a1f", "#fbf1dc", "#5c3d14", "#fbf1dc", "#c2410c"],
    ["ocean", "Ocean", 15000, "#0369a1", "#38bdf8", "#0c4a6e", "#e0f2fe", "#082f49", "#e0f2fe", "#0284c7"],
    ["arctic", "❄️ Arctic", 25000, "#cbd5e1", "#f8fafc", "#64748b", "#f1f5f9", "#334155", "#f8fafc", "#0ea5e9"],
    ["sunset", "Sunset", 35000, "#c2410c", "#fb923c", "#7c2d12", "#ffedd5", "#431407", "#ffedd5", "#db2777"],
    ["ember", "🔥 Ember", 50000, "#44403c", "#78716c", "#1c1917", "#292524", "#1c1917", "#fed7aa", "#ea580c", true],
    ["matrix", "Matrix", 75000, "#052e16", "#16a34a", "#000000", "#d1fae5", "#000000", "#4ade80", "#15803d"],
    ["obsidian", "Obsidian", 100000, "#27272a", "#52525b", "#09090b", "#18181b", "#09090b", "#fde68a", "#d97706", true],
    ["gold", "Solid Gold", 150000, "#ca8a04", "#fde047", "#713f12", "#fef9c3", "#422006", "#fef9c3", "#a16207"],
    ["solarflare", "☀️ Solar Flare", 0, "#d97706", "#fde68a", "#78350f", "#fffbeb", "#7c2d12", "#fffbeb", "#ea580c", false, 5000],
    ["supernova", "✨ Supernova", 0, "#1e293b", "#475569", "#020617", "#0b1020", "#020617", "#e0f2fe", "#22d3ee", true, 40000],
    ["neon", "Neon Grid", 0, "#0b1220", "#1e3a5f", "#030712", "#111c33", "#030712", "#a5f3fc", "#22d3ee", true, 2500],
    ["aurora", "Aurora", 0, "#115e59", "#5eead4", "#042f2e", "#ecfeff", "#042f2e", "#ccfbf1", "#10b981", false, 10000],
    ["candy", "Candy", 0, "#f9a8d4", "#fce7f3", "#be185d", "#fff7ed", "#9d174d", "#fff1f2", "#fb7185", false, 25000],
    ["void", "Void", 0, "#18181b", "#3f3f46", "#000000", "#09090b", "#000000", "#e4e4e7", "#f43f5e", true, 60000],
    ["coral", "🪸 Coral Reef", 0, "#fb7185", "#fecdd3", "#9f1239", "#fff1f2", "#881337", "#fff1f2", "#f43f5e", false, 3500],
    ["mint", "Mint", 0, "#6ee7b7", "#d1fae5", "#047857", "#f0fdf4", "#064e3b", "#ecfdf5", "#10b981", false, 6000],
    ["midnight", "Midnight", 0, "#172554", "#1e40af", "#020617", "#0b1230", "#020617", "#bfdbfe", "#60a5fa", true, 12500],
    ["copper", "Copper", 0, "#b45309", "#fdba74", "#431407", "#ffedd5", "#451a03", "#ffedd5", "#ea580c", false, 20000],
    ["rosewood", "Rosewood", 0, "#4c0519", "#9f1239", "#1c0209", "#2a0a12", "#1c0209", "#fecdd3", "#fb7185", true, 45000],
    ["frost", "🧊 Frostbite", 0, "#0c4a6e", "#7dd3fc", "#082f49", "#082f49", "#082f49", "#e0f2fe", "#38bdf8", true, 90000],
    ["casino", "🎰 Casino", 0, "#047857", "#34d399", "#022c22", "#064e3b", "#022c22", "#fef3c7", "#f59e0b", true, 130000],
    ["redline", "Redline", 0, "#7f1d1d", "#ef4444", "#1c0606", "#1f0a0a", "#1c0606", "#fee2e2", "#f97316", true, 250000],
    ["platinum", "Platinum", 0, "#9ca3af", "#f3f4f6", "#4b5563", "#f9fafb", "#374151", "#f9fafb", "#06b6d4", false, 400000],
    ["inferno", "🔥 Inferno", 0, "#7c2d12", "#fb923c", "#431407", "#2a0f05", "#1c0a03", "#ffedd5", "#facc15", true, 700000],
    ["abyss", "Abyss", 0, "#0c4a6e", "#0ea5e9", "#020617", "#031525", "#020b17", "#cffafe", "#22d3ee", true, 1100000],
    ["aurora2", "Aurora Night", 0, "#134e4a", "#5eead4", "#042f2e", "#052e2b", "#042f2e", "#ccfbf1", "#a3e635", true, 1800000],
    ["sunset2", "Sunset Blaze", 0, "#9a3412", "#fdba74", "#431407", "#3b0a0a", "#2a0a0a", "#ffedd5", "#fb7185", true, 2500000],
    ["glacier", "Glacier", 0, "#bae6fd", "#f0f9ff", "#0369a1", "#e0f2fe", "#e0f2fe", "#0c4a6e", "#0284c7", false, 3500000],
    // Overhaul Pass themes: the last number is the pass level that unlocks them
    ["overhaul", "🛠️ Overhaul", 0, "#64748b", "#cbd5e1", "#334155", "#f1f5f9", "#1e293b", "#f8fafc", "#f59e0b", false, 0, 3],
    ["lagoon", "Lagoon", 0, "#0d9488", "#5eead4", "#134e4a", "#f0fdfa", "#134e4a", "#f0fdfa", "#14b8a6", false, 0, 8],
    ["lavender", "Lavender", 0, "#a78bfa", "#ddd6fe", "#5b21b6", "#f5f3ff", "#4c1d95", "#f5f3ff", "#8b5cf6", false, 0, 15],
    ["neonpulse", "⚡ Neon Pulse", 0, "#1e1b4b", "#6d28d9", "#0b0820", "#100c2a", "#0b0820", "#f5d0fe", "#e879f9", true, 0, 25],
    ["royal", "👑 Royal", 0, "#1e3a8a", "#fcd34d", "#0b1a45", "#eff6ff", "#172554", "#fef3c7", "#f59e0b", false, 0, 40],
    ["prism", "🌈 Prism", 0, "#7c3aed", "#f0abfc", "#312e81", "#fdf4ff", "#1e1b4b", "#fdf4ff", "#ec4899", false, 0, 50],
    ["starfield", "🌌 Starfield", 0, "#0f172a", "#334155", "#020617", "#0b1120", "#020617", "#e0e7ff", "#818cf8", true, 0, 60],
    // Shop themes: the last number is the price in coins
    ["bubblegum", "🍭 Bubblegum", 0, "#f472b6", "#fbcfe8", "#be185d", "#fdf2f8", "#831843", "#fdf2f8", "#ec4899", false, 0, 0, 500],
    ["volcano", "🌋 Volcano", 0, "#292524", "#57534e", "#0c0a09", "#1c1917", "#0c0a09", "#fed7aa", "#ef4444", true, 0, 0, 800],
    ["cosmic", "🪐 Cosmic", 0, "#312e81", "#6366f1", "#1e1b4b", "#0f0d2e", "#0a0820", "#e0e7ff", "#a855f7", true, 0, 0, 1200],
    ["jade", "🐉 Jade Dragon", 0, "#065f46", "#34d399", "#022c22", "#ecfdf5", "#022c22", "#d1fae5", "#10b981", false, 0, 0, 1800],
    // Nova themes: unlocked by Nova Level (the account level across every game)
    ["nova", "✦ Nova", 0, "#4338ca", "#818cf8", "#1e1b4b", "#16133a", "#1e1b4b", "#e0e7ff", "#818cf8", true, 0, 0, 0, 4],
    ["nebula", "🌌 Nebula", 0, "#7e22ce", "#c084fc", "#3b0764", "#1f0a3a", "#2e1065", "#f3e8ff", "#c026d3", true, 0, 0, 0, 8],
    ["starfall", "🌠 Starfall", 0, "#1e3a8a", "#3b82f6", "#0b1437", "#0f1a40", "#0b1437", "#dbeafe", "#facc15", true, 0, 0, 0, 12],
    ["eclipse", "🌑 Eclipse", 0, "#27272a", "#52525b", "#09090b", "#18181b", "#09090b", "#fde68a", "#f59e0b", true, 0, 0, 0, 18],
    ["prism", "🌈 Prism", 0, "#0891b2", "#67e8f9", "#155e75", "#ffffff", "#ecfeff", "#164e63", "#d946ef", false, 0, 0, 0, 24],
    ["supernova", "💫 Supernova", 0, "#9a3412", "#fb923c", "#431407", "#24100a", "#1c0a04", "#ffedd5", "#f97316", true, 0, 0, 0, 35],
  ].map(([key, label, need, hidden, light, shade, open, panel, text, accent, dark, abil, pl, shop, nv]) => [key, {
    label, need, abil: abil || 0, pl: pl || 0, shop: shop || 0, nv: nv || 0, hidden, light, shade, open, grid: shade, bg: panel, start: "#22c55e", pole: dark ? "#e7e5e4" : "#000",
    css: [panel, panel, text, light, accent],
    nums: dark ? ["", "#6ea8ff", "#6fd66f", "#ff6b6b", "#b39dff", "#ffab66", "#55d6d6", "#ffffff", "#aaaaaa"]
      : ["", "#1d4ed8", "#15803d", "#dc2626", "#6d28d9", "#92400e", "#0e7490", "#111827", "#4b5563"],
  }])),
};
// ambient particles per theme: [characters, how many, motion (fall, sway, up, twinkle, rain, drift), colors, smallest size in px]
const THEME_FX = {
  nova: ["✦", 18, "twinkle", ["#a5b4fc", "#e0e7ff"]], nebula: ["✧", 16, "drift", ["#e9d5ff", "#f0abfc"]], starfall: ["★✦", 16, "fall", ["#facc15", "#fde68a"]],
  eclipse: ["✦", 14, "twinkle", ["#fde68a", "#f59e0b"]], prism: ["◆", 16, "sway", ["#22d3ee", "#d946ef", "#facc15"]], supernova: ["•", 26, "up", ["#fbbf24", "#f97316", "#fde68a"]],
  xmas: ["❄", 25, "fall"], arctic: ["❄", 18, "fall"], glacier: ["❄✦", 16, "fall", ["#7dd3fc", "#0ea5e9"]], frost: ["❄", 18, "sway", ["#7dd3fc", "#e0f2fe"]],
  sakura: ["🌸", 16, "sway"], rosewood: ["❀", 12, "sway", ["#fb7185", "#fecdd3"]], lavender: ["✿", 14, "sway", ["#8b5cf6", "#c4b5fd"]], candy: ["●", 16, "fall", ["#fb7185", "#f9a8d4", "#fde047", "#86efac"]],
  bubblegum: ["○", 18, "up", ["#ec4899", "#f472b6"]], forest: ["🍃", 12, "sway"], mint: ["•", 16, "up", ["#10b981", "#6ee7b7"]], jade: ["✦", 18, "twinkle", ["#34d399", "#6ee7b7"]],
  ember: ["•", 22, "up", ["#fb923c"]], inferno: ["•", 30, "up", ["#facc15", "#fb923c", "#ef4444"]], volcano: ["•", 28, "up", ["#ef4444", "#f97316", "#fbbf24"]], redline: ["•", 20, "up", ["#ef4444", "#f97316"]],
  solarflare: ["✦", 18, "up", ["#fbbf24"]], sunset: ["•", 12, "up", ["#fb923c", "#fdba74"]], sunset2: ["•", 16, "up", ["#fdba74", "#fb7185"]], copper: ["✦", 12, "twinkle", ["#fdba74"]],
  supernova: ["✦", 24, "fall", ["#67e8f9"]], starfield: ["✦·", 44, "twinkle", ["#e0e7ff", "#a5b4fc", "#ffffff"]], cosmic: ["✦·✧", 36, "twinkle", ["#c4b5fd", "#e0e7ff", "#f0abfc"]],
  midnight: ["·✦", 28, "twinkle", ["#bfdbfe", "#ffffff"]], void: ["·", 22, "twinkle", ["#f43f5e", "#e4e4e7"]], obsidian: ["◆", 10, "twinkle", ["#fde68a"]],
  ocean: ["○", 16, "up", ["#0284c7", "#38bdf8"]], abyss: ["○", 22, "up", ["#67e8f9", "#22d3ee"]], lagoon: ["○", 14, "up", ["#14b8a6", "#5eead4"]], coral: ["○", 14, "up", ["#f43f5e", "#fb7185"]],
  matrix: ["01アカサタナハマヤラ", 26, "rain", ["#4ade80", "#22c55e"]], desert: ["·", 28, "drift", ["#c2410c", "#d4a35f"]],
  casino: ["♠♥♦♣", 14, "fall", ["#fef3c7", "#f59e0b", "#ef4444"], 16], gold: ["✦", 18, "twinkle", ["#facc15", "#ca8a04"]], royal: ["♛✦", 12, "twinkle", ["#f59e0b", "#fcd34d"]],
  platinum: ["✦", 14, "twinkle", ["#06b6d4", "#9ca3af"]], prism: ["◆", 16, "fall", ["#f472b6", "#60a5fa", "#4ade80", "#facc15", "#a78bfa"], 12],
  aurora: ["✦", 10, "twinkle", ["#10b981", "#5eead4"]], aurora2: ["✦·", 22, "twinkle", ["#a3e635", "#5eead4"]], neonpulse: ["+", 16, "twinkle", ["#e879f9", "#22d3ee"]],
  neon: ["+", 14, "twinkle", ["#22d3ee", "#a5f3fc"]], blueprint: ["+", 18, "twinkle", ["#93c5fd"]], overhaul: ["⚙", 8, "fall", ["#64748b"]],
};
function colors(name) { // what a theme looks like outside the board: nova.css reads these on the game pages
  const T = THEMES[name], base = { classic: ["#c0c0c0", "#c0c0c0", "#111111", "#ffffff", "#000080"], dark: ["#222222", "#333333", "#eeeeee", "#555555", "#6ea8ff"], future: ["#0f172a", "#1e293b", "#e2e8f0", "#334155", "#38bdf8"] };
  const [bg, panel, text, light, accent] = T.css || base[name] || base.dark, long = h => (h.length === 4 ? "#" + [...h.slice(1)].map(x => x + x).join("") : h);
  const m = /^#([0-9a-f]{6})$/i.exec(panel), v = m ? parseInt(m[1], 16) : 0xffffff, lum = ((v >> 16) * .3 + ((v >> 8) & 255) * .59 + (v & 255) * .11) / 255;
  const [edge, shade] = NOVA_SHARE.bevel(panel, long(light), name === "dark" ? "#111111" : name === "future" ? "#0b1220" : long(T.shade), long(text));
  return { n: name, bg, panel, text, edge, accent, shade, hid: T.hidden, open: T.open, dark: lum < .45, fx: THEME_FX[name] || null };
}
const read = k => { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } };
window.NOVA_THEMES = { THEMES, THEME_FX, START, colors,
  now() { const n = read("msTheme"); return typeof n === "string" && Object.hasOwn(THEMES, n) ? n : START; },
  // put a theme on the page: body[data-theme], the colors of an unlocked theme on body[data-custom], and a copy for the other games
  wear(name) {
    const c = colors(name), B = document.body; B.dataset.theme = name; try { localStorage.setItem("msThemeCss", JSON.stringify(c)); } catch (e) {}
    if (THEMES[name].css) { B.dataset.custom = ""; for (const k of ["bg", "panel", "text", "edge", "accent"]) B.style.setProperty("--" + k, c[k]); } else delete B.dataset.custom;
    return c;
  } };
})();
