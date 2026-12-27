// Duel's pixel art, all of it painted by code: the fighters, their swords and the nine arenas. Used by duel.html, the card on the Nova page and the Locker.
// One pixel here is one pixel of the arena (256 x 144 for two people, up to 384 x 216 for four; m is always what DUEL.arena gives). Backgrounds are painted on bigger paper (384 x 216) and every arena shows a piece of it (at). Fighters and blades are in the same order as NOVA_SHARE.DUELISTS and BLADES: only add at the end.
window.DUELART = (() => {
  const W = 384, H = 216, VW = 256, { floor, sin, cos, abs, max, min, round, PI } = Math;
  const PAL = { k: "#17131f", w: "#fdf6e3", g: "#b9c0cc", G: "#5d6478", s: "#f2bb8c", y: "#ffd23f", r: "#e5483b", b: "#2c5fb8", B: "#1c3f86", c: "#9fe8ff", n: "#8a5a34", N: "#4f3222", l: "#7fc24a", L: "#4a8a35", o: "#f08a2c", p: "#7a4fc0", P: "#ff8fb0", t: "#e6c77d", T: "#c49a4e" };
  const SEATS = [["#3d8bff", "#2560c4"], ["#e5483b", "#a82a26"], ["#3fb868", "#26834a"], ["#ffb52e", "#c57d12"]]; // the color of each seat: [cloth, shade]

  // ===== heads, looking right =====
  const HEADS = [
    ["....kkkkkk....", "...kwwwwwwk...", "..kwwwwwwwwk..", "..kwwGgGgGgk..", "..kwgGgGgGgk..", "..kwwGgGgGgk..", "..kwwgGgGgk...", "...kwwwwwwk...", "....kCCCCk...."],
    ["..........wwk.", "...kkkkk.wwk..", "..kpppppkwk...", "..kppppppkk...", "kkkyyyyyykkkk.", "kppppppppppppk", ".kkkkkkkkkkkk.", "..knssskskk...", "..knssssssk...", "..knnsnnnk....", "...kksnkk....."],
    [".......k......", ".....kktkk....", "...kkttttTkk..", ".kkttTtttTttkk", "kttttttttttttk", ".kkkkkkkkkkkk.", "..kNssskskk...", "..kNssssssk...", "...kssssskk..."],
    [".....CCC......", "....CCCCCC....", "...kkkkkCCC...", "..kgwgggkCD...", ".kgwgggggkD...", ".kggkkkkkkk...", ".kgkkwkkwkk...", ".kggkkkkkkk...", ".kGggkgkgkk...", "..kkkkkkkk...."],
    ["..kkk..kkk....", ".klwwkklwwk...", ".klwkllllwkk..", ".kllllllllllk.", "kllllllllllllk", "kLlkkkkkkkkklk", "kLLllllllllllk", ".kkLLLLLLLLkk."],
    ["...kkkkkk.....", "..kwwwwwwkk...", ".kwwwwgwwwwk..", ".kwwgwwwgwwk..", "..kwwwwwwwk...", "..kgggggggk...", "..kossskskk...", "..kossssssk...", "..ksNNNNNsk...", "...ksssssk...."],
    ["....kkkkkk....", "...kGGGGGGk...", "..kGGGGGGGGk..", "CCkCCCCCCCCk..", ".DkGssskskGk..", "D.kGGGGGGGGk..", "..kGGGGGGGGk..", "...kkkkkkkk..."],
    ["...kkkkkkk....", "..kwwwwwwwk...", ".kwwwwwwwwwk..", ".kwwkkwwkkwk..", ".kwwkrwwkrwk..", ".kgwwwwkwwwk..", "..kwkwkwkwk...", "..kgwwwwwwk...", "...kkkkkkk...."],
    ["...kkkkkkk....", "..kwwwwwwwk...", ".kwwkkkkkkkk..", ".kwkbbbbcckk..", ".kwkbbbbbckk..", ".kgkBbbbbbkk..", ".kgwkkkkkkkk..", "..kgwwwwwwk...", "...kkkkkkk...."],
    ["......PP......", ".....PyPP.....", "....kkPkkk....", "...kllLlllk...", ".k.klLlllLk...", "klkklllklkk.k.", "klllLllllllklk", ".kkklLllLllllk", "...kllklllkkk.", "...klLlllLk..."],
    ["....kkkkk.....", "...kwwwwwk....", "..kwwwwkwk....", "..kwwwwwwoook.", "..kgwwwwoook..", "...kwwwwkkk...", "...kgwwk......", "...kgwwk......", "...kgwwwk....."],
    [".......kkk....", ".....kkppk....", "....kppppk....", "....kpyppk....", "...kpppppk....", "..kpppypppk...", "kkpppppppppkk.", ".kkkkkkkkkkk..", "..kwssskskk...", "..kwssssssk...", "..kwwwwwwwk...", "...kwwwwwk....", "....kkwkk....."],
    [".....ry.......", "......k.......", "..kkkkkkkkk...", ".kggggggggGk..", ".kgkkkkkkkkk..", ".kgkckkkkckk..", ".kgkkkkkkkkk..", ".kggkgkgkgGk..", "..kkkkkkkkk..."],
    ["..y..y..y.....", "..yy.y.yy.....", "..yryyyry.....", "..kkkkkkkk....", "..kwssskskk...", "..kwssssssk...", "..kwwwwwwwk...", "...kwwwwwk....", "....kkwkk....."],
    [".....kk.......", "....kyyk......", "...kyyyyk.....", "kkkkyyyykkkkk.", "kyyyyyyyyyyyk.", ".kyyykyykyyk..", "..kyyyyyyyk...", "..kyyykkyyk...", ".kyyyyyyyyyk..", ".kyykkkkkyyk..", "..kk.....kk..."],
  ];
  const LEGS = ["#2b2a3a", "#4f3222", "#38424f", "#7b8496", "#4a8a35", "#fdf6e3", "#2f3242", "#fdf6e3", "#d5dbe6", "#4a8a35", "#f08a2c", "#4a2f86", "#5d6478", "#7a2c3c", "#ffb52e"]; // trousers

  // ===== swords, pointing right: the grip is the left end =====
  const SWORDS = [
    ["...y............", "...yyyggggggg...", "nnnywwwwwwwwwww.", "...yyywwwwwww...", "...y............"],
    ["..yyy...........", ".y..y...........", "nnnnywwwwwwwwwww", ".y..y...........", "..yyy..........."],
    ["................", "....y.......www.", "rnrnywwwwwwwwww.", "....yggggggg....", "................"],
    ["ww...........ww.", "gwwwwwwwwwwwwww.", ".gwwwwwwwwwwww..", "gwwggggggggggww.", "ww...........gg."],
    ["................", "..TttTttTttTtt..", ".Ttttttttttttttt", "..nTTnTTnTTnTT..", "................"],
    ["................", ".w..cccccccc....", "wbbccwwccccccccc", ".w..cccccccc....", "................"],
    ["........bb......", ".b...bbbbbbbb...", ".bbbbbgggggbkbbb", ".b...wwwwwwww...", "........bb......"],
    ["................", ".ryyyyyyyyyytt..", ".rooooooooootttk", ".ryyyyyyyyyytt..", "................"],
    [".n..............", "n.pppppppppp....", "n..PPPPPPPPPPggg", "...pppppppppp...", "................"],
    ["................", "...Grrrrrrrrrrr.", "GgGGwwwwwwwwwwwr", "...Grrrrrrrrrrr.", "................"],
    ["....y....y......", "...yywwwwywww...", "nnyyywwwwwwwwwyy", "...yywwwwywww...", "....y....y......"],
  ];
  const cache = {};
  function sprite(rows, seat, key) { // the picture of one text sprite
    const k = key + "." + seat; if (cache[k]) return cache[k];
    const cv = document.createElement("canvas"); cv.width = rows[0].length; cv.height = rows.length; const c = cv.getContext("2d");
    rows.forEach((r, y) => { for (let x = 0; x < r.length; x++) { const p = r[x]; if (p === ".") continue; c.fillStyle = p === "C" ? SEATS[seat][0] : p === "D" ? SEATS[seat][1] : PAL[p]; c.fillRect(x, y, 1, 1); } });
    return (cache[k] = cv);
  }
  const R = (c, col, x, y, w, h) => { c.fillStyle = col; c.fillRect(x, y, w, h); };
  const head = (f, seat) => sprite(HEADS[f] || HEADS[0], seat, "h" + f), blade = b => sprite(SWORDS[b] || SWORDS[0], 0, "b" + b);
  // a sword at x y: the middle, or the grip when held
  function sword(c, b, x, y, a, grip, z = 1) { const s = blade(b); c.save(); c.translate(round(x), round(y)); c.rotate(a); if (cos(a) < 0) c.scale(1, -1); c.scale(z, z); c.drawImage(s, grip ? -2 : -8, -2.5); c.restore(); }

  // a fighter standing at x y. o = { f who, seat, d facing, walk phase, air, sq squash -1 to 1, b blade or -1, a angle it's held at (up is minus), hat false: bare, z size, rot, blink, arms up }
  function fighter(c, x, y, o) {
    const seat = SEATS[o.seat || 0], z = o.z || 1, sq = o.sq || 0, d = o.d < 0 ? -1 : 1; c.save(); c.translate(round(x), round(y)); if (o.rot) { c.translate(0, -8 * z); c.rotate(o.rot); c.translate(0, 8 * z); } if (z !== 1) c.scale(z, z);
    c.save(); c.scale(d, 1); const st = o.air ? 9 : floor(((o.walk || 0) % 1 + 1) % 1 * 4), pan = LEGS[o.f] || LEGS[0], dip = sq > .25 ? 1 : 0, up = o.air ? 0 : st & 1; // legs: four steps, or tucked in the air
    const legs = o.air ? [[-5, -3], [2, -4]] : st === 0 ? [[-5, -2], [2, -2]] : st === 2 ? [[-3, -2], [0, -2]] : st === 1 ? [[-4, -3], [1, -2]] : [[-4, -2], [1, -3]];
    for (const [lx, ly] of legs) { R(c, "#17131f", lx - 1, ly - 2, 5, 4 + (ly < -2 ? 0 : 0)); R(c, pan, lx, ly - 2, 3, 2); }
    const by = -9 + dip - up; R(c, "#17131f", -5, by, 10, 7 - dip); R(c, seat[0], -4, by + 1, 8, 4 - dip); R(c, seat[1], -4, by + 1, 2, 4 - dip); R(c, "#ffd23f", -4, by + 5 - dip, 8, 1); R(c, "#17131f", 1, by + 5 - dip, 1, 1);
    const ah = o.arms ? by - 3 : by + 2; R(c, "#17131f", 3, ah - 1, 4, 4); R(c, seat[0], 3, ah, 2, 2); R(c, o.f === 4 || o.f === 9 ? "#7fc24a" : o.f === 7 ? "#fdf6e3" : "#f2bb8c", 5, ah, 1, 2);
    const h = head(o.f, o.seat || 0); c.drawImage(h, -7, by - h.height + 2 + (sq < -.4 ? -1 : 0)); if (o.blink && ![0, 3, 12].includes(o.f)) R(c, "#00000033", 0, by - 3, 4, 1); c.restore();
    if (o.b >= 0) { const a = o.a === undefined ? -.9 : o.a, hx = cos(a) * 5, hy = -7 + sin(a) * 4; sword(c, o.b, hx, hy, a, true); R(c, "#17131f", round(hx) - 2, round(hy) - 2, 4, 4); R(c, o.f === 4 || o.f === 9 ? "#7fc24a" : "#f2bb8c", round(hx) - 1, round(hy) - 1, 2, 2); }
    c.restore();
  }

  // ===== arenas =====
  const hash = (x, y) => { let n = Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263); n = Math.imul(n ^ (n >>> 13), 1274126177); return ((n ^ (n >>> 16)) >>> 0) / 4294967296; };
  const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
  function sky(c, cols, y0 = 0, y1 = H) { // bands of color that melt into each other in a checkered pattern, the old console way
    for (let y = y0; y < y1; y++) { const v = (y - y0) / (y1 - y0) * (cols.length - 1), i = min(cols.length - 2, floor(v)), f = v - i; R(c, cols[i], 0, y, W, 1); c.fillStyle = cols[i + 1]; for (let x = 0; x < 4; x++) if (f > (BAYER[(y & 3) * 4 + x] + .5) / 16) for (let k = x; k < W; k += 4) c.fillRect(k, y, 1, 1); }
  }
  const disc = (c, col, x, y, r) => { c.fillStyle = col; for (let j = -r; j <= r; j++) { const w = floor(Math.sqrt(r * r - j * j + r * .6)); c.fillRect(x - w, y + j, w * 2 + 1, 1); } };
  const line = (c, col, x0, y0, x1, y1, t = 1) => { const n = max(abs(x1 - x0), abs(y1 - y0), 1); c.fillStyle = col; for (let i = 0; i <= n; i++) c.fillRect(round(x0 + (x1 - x0) * i / n), round(y0 + (y1 - y0) * i / n), t, t); };
  // a block of ground. p = [outline, body, light top, shade, mark]; look draws what's on its side
  function block(c, r, p, look, W1 = W, H1 = H) {
    const [x, y, w, hh] = r, h = min(hh, H1 - y + 2), L = x <= 0, Q = x + w >= W1; R(c, p[0], x + (L ? 0 : 1), y, w - (L ? 0 : 1) - (Q ? 0 : 1), h); R(c, p[0], x, y + 1, w, h - 1); const bx = L ? x : x + 1, bw = w - (L ? 0 : 1) - (Q ? 0 : 1); R(c, p[1], bx, y + 1, bw, h - 2); if (look) { c.save(); c.beginPath(); c.rect(bx, y + 4, bw, h - 5); c.clip(); look(c, bx, y + 4, bw, h - 5, p); c.restore(); }
    R(c, p[3], bx, y + h - 3, bw, 2); if (!Q) R(c, p[3], x + w - 3, y + 3, 2, h - 4); R(c, p[2], bx, y + 1, bw, 2); c.fillStyle = p[2]; for (let i = 0; i < bw; i++) if (hash(x + floor(i / 3), y) > .55) c.fillRect(bx + i, y + 3, 1, hash(x + floor(i / 3), y + 5) > .6 ? 2 : 1);
  }
  function rock(c, [x, y, w], p, look, m) { const h = m.fl - y; block(c, [x, y, w, h + 1], p, look, m.w, m.h); c.globalAlpha = .2; R(c, p[0], x, y + 6, w, h - 6); c.globalAlpha = 1; }
  function plank(c, [x, y, w], p, look) { R(c, p[0], x + 1, y, w - 2, 7); R(c, p[0], x, y + 1, w, 4); R(c, p[1], x + 1, y + 1, w - 2, 4); R(c, p[2], x + 1, y + 1, w - 2, 2); R(c, p[3], x + 2, y + 5, w - 4, 1); if (look) look(c, x, y, w, p); }
  const strata = (c, x, y, w, h, p) => { for (let j = 0; j < h; j += 9) { c.fillStyle = p[3]; for (let i = 0; i < w; i++) if (hash(floor((x + i) / 7), y + j) > .25) c.fillRect(x + i, y + j + 5 + floor(sin((x + i) * .06 + j) * 1.5), 1, 1); } for (let i = 0; i < w * h / 160; i++) { const a = x + floor(hash(i, x + y) * w), b = y + floor(hash(i + 9, x) * h); R(c, p[4], a, b, 4, 1); R(c, p[3], a + 1, b + 1, 4, 1); } };
  const brick = (c, x, y, w, h, p) => { for (let j = 0; j < h; j += 6) { R(c, p[3], x, y + j + 5, w, 1); for (let i = (j / 6 & 1) * 6; i < w; i += 12) R(c, p[3], x + i, y + j, 1, 5); } for (let i = 0; i < w * h / 200; i++) R(c, p[4], x + floor(hash(i, x) * w / 12) * 12 + 2, y + floor(hash(i, y + 3) * h / 6) * 6 + 1, 6, 1); };
  const boards = (c, x, y, w, h, p) => { for (let j = 0; j < h; j += 7) { R(c, p[3], x, y + j + 6, w, 1); for (let i = 0; i < w; i += 46) { const a = x + floor(i + hash(i, j) * 30); R(c, p[3], a, y + j, 1, 6); R(c, p[0], a - 3, y + j + 2, 1, 1); R(c, p[0], a + 3, y + j + 2, 1, 1); } } };
  const facets = (c, x, y, w, h, p) => { for (let i = 0; i < w + h; i += 15) { line(c, p[4], x + i, y, x + i - h, y + h); if (i % 30) line(c, "#ffffff", x + i + 3, y + 2, x + i - 5, y + 10); } };
  const plates = (c, x, y, w, h, p) => { for (let i = 0; i < w; i += 28) { R(c, p[3], x + i, y, 1, h); for (let j = 3; j < h; j += 12) { R(c, p[4], x + i + 3, y + j, 2, 2); R(c, p[0], x + i + 4, y + j + 1, 1, 1); } } };
  const craters = (c, x, y, w, h, p) => { for (let i = 0; i < w * h / 220; i++) { const a = x + floor(hash(i, x + 2) * w), b = y + floor(hash(i, y + 8) * h), z = 2 + floor(hash(i, 4) * 5); R(c, p[3], a, b, z * 2, 1); R(c, p[3], a - 1, b + 1, z * 2 + 2, max(1, z >> 1)); R(c, p[2], a, b + 1 + max(1, z >> 1), z * 2, 1); } };
  const tuft = (c, x, y, a, b) => { R(c, b, x + 1, y - 2, 7, 2); for (const [i, j] of [[0, -4], [1, -3], [3, -5], [4, -4], [4, -3], [6, -5], [7, -4], [8, -3], [2, -2], [6, -2]]) R(c, a, x + i, y + j, 1, 1); };
  const skyline = (c, col, y, lo, hi, step, k, lit) => { for (let x = -4; x < W; x += step) { const w = step - 1 + floor(hash(x, k) * 5), h = lo + floor(hash(x, k + 1) * (hi - lo)); R(c, col, x, y - h, w, h + 100); if (hash(x, k + 2) > .7) R(c, col, x + (w >> 1), y - h - 7, 1, 7); if (lit) for (let j = 4; j < h; j += 6) for (let i = 3; i < w - 3; i += 5) if (hash(x + i, j + k) > .68) R(c, lit, x + i, y - h + j, 2, 3); } };
  const ridge = (c, col, y, a, f, k) => { c.fillStyle = col; for (let x = 0; x < W; x++) { const v = round(y + (abs((x * f + k * 37) % 60 - 30) / 30 * a) + sin(x * .05 + k) * a * .3 + hash(floor(x / 3), k) * 2); c.fillRect(x, v, 1, H - v); } };
  function gear(c, col, hole, x, y, r, a) { c.save(); c.translate(x, y); c.fillStyle = col; const n = max(6, round(r / 2.6)); for (let i = 0; i < n; i++) { c.save(); c.rotate(a + i / n * PI * 2); c.fillRect(-2, -r - 3, 4, 5); c.restore(); } c.restore(); disc(c, col, round(x), round(y), r); disc(c, hole, round(x), round(y), round(r * .55)); c.save(); c.translate(round(x), round(y)); c.rotate(a); R(c, col, -r + 2, -1, r * 2 - 4, 3); R(c, col, -1, -r + 2, 3, r * 2 - 4); c.restore(); }

  // each arena: back (painted once), p + look for the ground, pl + plook for the platforms, top (painted once, after the ground), mid (moves, behind the ground), over (moves, in front)
  const A = [
    { // Quarry
      at: [[52, 30], [0, 0], [60, 40]],
      back(c) { sky(c, ["#f7a35c", "#f9c27a", "#fbe0a6", "#fdeec8"]); disc(c, "#fff6d8", 286, 70, 19); ridge(c, "#eeb87a", 122, 26, .5, 2); ridge(c, "#d99663", 142, 18, .8, 5); const x = 74; R(c, "#b87750", x, 44, 4, 130); R(c, "#b87750", x - 26, 44, 92, 3); R(c, "#b87750", x + 1, 32, 2, 12); line(c, "#b87750", x + 2, 32, x + 60, 44); line(c, "#b87750", x + 2, 32, x - 24, 44); for (let j = 48; j < 160; j += 8) line(c, "#c98a5e", x - 1, j, x + 4, j + 7); R(c, "#b87750", x - 26, 47, 11, 8); line(c, "#b87750", x + 54, 47, x + 54, 78); R(c, "#a8653f", x + 47, 78, 15, 10); },
      p: ["#3c1a1e", "#b4503a", "#ffc27a", "#8a3530", "#d8714a"], look: strata, pl: ["#3c1a1e", "#b4503a", "#ffc27a", "#7a2d2b"],
      top(c, m) { const [a, b] = m.rock, x = floor(m.w * .2745), y = m.fl - 10; tuft(c, b[0] + 14, b[1], "#c7e05a", "#5f7f2a"); tuft(c, a[0] + 30, a[1], "#c7e05a", "#5f7f2a"); tuft(c, floor(m.w * .477), m.fl, "#c7e05a", "#5f7f2a"); R(c, "#3c1a1e", x, y, 17, 10); R(c, "#f0b83c", x + 1, y + 1, 15, 6); for (let i = 0; i < 4; i++) R(c, "#3c1a1e", x + 3 + i * 4, y + 1, 2, 6); },
      over(c, t) { for (let i = 0; i < 12; i++) R(c, "#fff3cf", floor((hash(i, 1) * W + t * (.12 + hash(i, 2) * .2)) % W), floor(60 + hash(i, 3) * 120 + sin(t * .02 + i) * 5), 1, 1); } },
    { // Rooftops
      at: [[60, 20], [122, 20], [0, 0]], big: (m, x, y) => [[x, y], [356 - m.rock[1][0] - 48, 104 - m.rock[1][1]], [x, y]], // the smoke has to come out of the chimney
      back(c) { sky(c, ["#141b3a", "#1e2b57", "#38427a", "#6a5a94", "#b9789a"]); disc(c, "#fdf3d0", 92, 44, 15); disc(c, "#e8d9b0", 88, 40, 3); disc(c, "#e8d9b0", 97, 49, 2); for (let i = 0; i < 60; i++) R(c, i % 4 ? "#7c86bb" : "#fdf6e3", floor(hash(i, 1) * W), floor(hash(i, 2) * 100), 1, 1); skyline(c, "#2b3166", 170, 30, 92, 26, 3); skyline(c, "#1f2550", 200, 26, 84, 32, 8, "#e9b45a"); },
      p: ["#120d1c", "#8a3b45", "#c9ced8", "#662a37", "#a5505a"], look: brick, pl: ["#120d1c", "#4c5a78", "#e8ecf2", "#333e58"], plook: (c, x, y, w) => { for (let i = 4; i < w - 3; i += 8) R(c, "#120d1c", x + i, y + 3, 1, 2); },
      top(c, m) { for (const [x, y, w] of m.rock) for (let i = 0; i < floor((w + 1) / 22); i++) { const X = x + 8 + i * 22; R(c, "#120d1c", X, y + 10, 13, 17); R(c, i === 1 ? "#ffd98a" : i === 2 ? "#6f5b80" : "#ffc35a", X + 1, y + 11, 11, 15); R(c, "#120d1c", X + 6, y + 11, 1, 15); R(c, "#120d1c", X + 1, y + 18, 11, 1); } const x = m.rock[1][0] + 44, y = m.rock[1][1], X = m.rock[0][0], Y = m.rock[0][1]; R(c, "#120d1c", x, y - 20, 12, 20); R(c, "#662a37", x + 1, y - 19, 10, 19); R(c, "#120d1c", x - 2, y - 22, 16, 4); R(c, "#c9ced8", x - 1, y - 21, 14, 2); line(c, "#120d1c", X + 14, Y, X + 14, Y - 26); line(c, "#120d1c", X + 7, Y - 22, X + 21, Y - 22); line(c, "#120d1c", X + 9, Y - 17, X + 19, Y - 17); },
      mid(c, t) { for (let i = 0; i < 5; i++) { const y = 80 - ((t * .18 + i * 13) % 58); R(c, "#8f86b0", floor(356 + sin(y * .1 + i) * 4), floor(y), 3, 3); } if (t % 900 < 70) { const k = t % 900; line(c, "#fff7d8", 300 - k * 3, 12 + k, 312 - k * 3, 8 + k); } } },
    { // Galleon
      at: [[64, 26], [69, 26], [40, 66]], big: (m, x, y) => [[x, y], [x, y], [x, y - 6]],
      back(c) { sky(c, ["#3a7ca8", "#69acc4", "#a9d8cf", "#f6e7b8"]); disc(c, "#fffbe0", 92, 78, 15); for (const [x, y, w] of [[20, 40, 60], [230, 44, 74], [140, 70, 40], [330, 74, 50]]) { R(c, "#eaf6ee", x, y, w, 5); R(c, "#eaf6ee", x + 8, y - 4, w - 24, 4); R(c, "#eaf6ee", x + 18, y - 7, w - 46, 3); R(c, "#c3e4e0", x + 3, y + 5, w - 10, 2); } R(c, "#5fa39a", 262, 126, 84, 20); R(c, "#6fb3a4", 276, 118, 50, 8); R(c, "#6fb3a4", 288, 112, 20, 6); },
      mid(c, t) { R(c, "#2f7f8e", 0, 140, W, 80); for (let j = 0; j < 5; j++) for (let x = -20; x < W; x += 26) R(c, j & 1 ? "#4fa3a8" : "#256b7c", floor(x + ((t * (.1 + j * .06) + j * 11) % 26)), 146 + j * 11, 12, 1); R(c, "#5a3824", 194, 30, 6, 186); R(c, "#5a3824", 130, 40, 134, 4); const b = round(sin(t * .03) * 2); R(c, "#17131f", 139, 44, 116, 62); R(c, "#f7ecd0", 140, 44, 114, 58 + b); R(c, "#e2d0a6", 140, 96 + b, 114, 5); for (const x of [168, 197, 226]) R(c, "#e2d0a6", x, 44, 1, 56 + b); R(c, "#c23b34", 140, 60, 114, 9); R(c, "#c23b34", 140, 80, 114, 9); const f = floor(t / 9) & 1; R(c, "#17131f", 200, 18, 1, 14); R(c, "#e5483b", 201, 18 + f, 14, 5); R(c, "#e5483b", 215, 19 - f + 1, 6, 4); },
      p: ["#2b1610", "#8c5a34", "#e0a860", "#5f3a22", "#a87044"], look: boards, pl: ["#2b1610", "#8c5a34", "#e0a860", "#5f3a22"],
      top(c, m) { const f = m.fl, b = floor(m.w * .6955); for (let x = 62; x <= m.w - 66; x += 32) { R(c, "#2b1610", x, f + 8, 11, 9); R(c, "#17131f", x + 2, f + 10, 7, 5); } R(c, "#ffd23f", 0, f + 4, m.w, 1); R(c, "#2b1610", b, f - 14, 12, 14); R(c, "#a87044", b + 1, f - 13, 10, 12); R(c, "#5d6478", b + 1, f - 10, 10, 1); R(c, "#5d6478", b + 1, f - 5, 10, 1); },
      over(c, t) { for (let x = -30; x < W; x += 1) { const y = round(203 + sin(x * .09 + t * .035) * 2 + sin(x * .04 - t * .02) * 2); R(c, "#e8fbf2", x, y, 1, 1); R(c, "#3f97a2", x, y + 1, 1, H - y); } } },
    { // Clock tower
      at: [[64, 34], [64, 34], [0, 0]],
      back(c) { R(c, "#2a2233", 0, 0, W, H); for (let j = 0; j < H; j += 12) for (let i = (j / 12 & 1) * 12; i < W; i += 24) { R(c, hash(i, j) > .6 ? "#362c42" : "#312739", i + 1, j + 1, 22, 10); } disc(c, "#17121d", 192, 96, 83); disc(c, "#c98f3c", 192, 96, 80); disc(c, "#f2dca6", 192, 96, 74); disc(c, "#f9ebc4", 186, 88, 58); for (let i = 0; i < 60; i++) { const a = i * PI / 30, b = i % 5 === 0; line(c, "#6b4a2a", round(192 + cos(a) * 70), round(96 + sin(a) * 70), round(192 + cos(a) * (b ? 60 : 67)), round(96 + sin(a) * (b ? 60 : 67)), b ? 3 : 1); } },
      mid(c, t) { gear(c, "#4c3f55", "#2a2233", 80, 58, 22, t * .006); gear(c, "#5b4a60", "#2a2233", 98, 146, 12, -t * .012 + .2); gear(c, "#4c3f55", "#2a2233", 306, 60, 24, -t * .005); gear(c, "#5b4a60", "#2a2233", 288, 144, 13, t * .0107); const a = floor(t / 60) * PI / 30 - PI / 2, b = t * .0004 + 1; line(c, "#3b2a22", 192, 96, round(192 + cos(b) * 34), round(96 + sin(b) * 34), 4); line(c, "#3b2a22", 192, 96, round(192 + cos(a) * 56), round(96 + sin(a) * 56), 2); disc(c, "#a82a26", 193, 97, 4); },
      p: ["#17121d", "#6a5a78", "#ffd07a", "#483c56", "#82708f"], look: brick, pl: ["#17121d", "#b77a2e", "#ffd98a", "#7a4d1c"], plook: (c, x, y, w) => { for (let i = 5; i < w - 4; i += 10) R(c, "#7a4d1c", x + i, y + 3, 2, 2); } },
    { // Glacier
      at: [[60, 40], [60, 14], [0, 0]],
      back(c) { sky(c, ["#0d2745", "#15486b", "#2f7c93", "#8fc9c9", "#dff1ea"]); for (let i = 0; i < 40; i++) R(c, "#d7f3f0", floor(hash(i, 5) * W), floor(hash(i, 6) * 70), 1, 1); ridge(c, "#5b9db0", 118, 34, .42, 3); ridge(c, "#86bfc8", 140, 26, .7, 9); },
      mid(c, t) { for (let x = 0; x < W; x += 2) { const y = 34 + sin(x * .021 + t * .008) * 13 + sin(x * .05 - t * .006) * 5, h = 20 + sin(x * .03 + t * .01) * 9; c.globalAlpha = .34; R(c, "#6ff0b4", x, round(y), 2, round(h)); c.globalAlpha = .2; R(c, "#a6f7dd", x, round(y + h), 2, 9); } c.globalAlpha = 1; },
      p: ["#123049", "#79c3de", "#ffffff", "#4b93b8", "#a9e0ee"], look: facets, pl: ["#123049", "#a9dcec", "#ffffff", "#5ea6c6"], plook: (c, x, y, w) => { for (let i = 4; i < w - 5; i += 7) { const h = 2 + floor(hash(x + i, 3) * 5); R(c, "#123049", x + i - 1, y + 6, 4, h); R(c, "#cdeef6", x + i, y + 6, 2, h - 1); } },
      over(c, t) { for (let i = 0; i < 46; i++) R(c, "#ffffff", floor(((hash(i, 1) * W - t * (.2 + hash(i, 4) * .3)) % W + W) % W), floor((hash(i, 2) * H + t * (.3 + hash(i, 3) * .5)) % H), i % 5 ? 1 : 2, i % 5 ? 1 : 2); } },
    { // Toadstools
      at: [[40, 62], [0, 0], [0, 40]],
      back(c) { sky(c, ["#0f2f33", "#17504a", "#2f7a55", "#7fb35a"]); for (let i = 0; i < 9; i++) { const x = floor(i * 46 + hash(i, 1) * 20), w = 8 + floor(hash(i, 2) * 9); R(c, "#124140", x, 0, w, H); R(c, "#1a504a", x + 2, 0, 2, H); } for (let i = 0; i < 6; i++) { const x = floor(20 + i * 66), y = 92 + floor(hash(i, 7) * 44); R(c, "#2a6b52", x - 3, y, 7, H); c.fillStyle = "#3c8560"; for (let j = 0; j < 12; j++) c.fillRect(x - 6 - j * 2 + (j > 9 ? 2 : 0), y - 11 + j, 13 + j * 4 - (j > 9 ? 4 : 0), 1); } ridge(c, "#1f5f4a", 168, 9, .9, 4); },
      p: ["#1b1522", "#5b3d3a", "#8ed14e", "#41292c", "#75504a"], look: strata, pl: ["#1b1522", "#7a5a3a", "#8ed14e", "#4c3424"], plook: (c, x, y, w) => { for (let i = 3; i < w - 3; i += 6) R(c, "#5da336", x + i, y + 4, 2, 2 + floor(hash(x, i) * 5)); },
      top(c, m) { for (const [x, y] of [[m.plat[0][0] + 8, m.plat[0][1]], [m.plat[3][0] + 18, m.plat[3][1]], [floor(m.w * .344), m.fl], [floor(m.w * .891), m.fl]]) tuft(c, x, y, "#b8ec6a", "#2f6a34"); },
      over(c, t) { for (let i = 0; i < 14; i++) if (sin(t * .05 + i * 2) > -.3) R(c, "#f4ffa0", floor(hash(i, 1) * W + sin(t * .011 + i) * 18), floor(30 + hash(i, 2) * 140 + sin(t * .017 + i * 2) * 10), 1 + (i & 1), 1 + (i & 1)); } },
    { // Foundry
      at: [[64, 24], [64, 30], [64, 72]],
      back(c) { sky(c, ["#1c1218", "#2c161b", "#5a1f1d", "#a83a1e"]); for (let i = 0; i < 6; i++) { const x = 8 + i * 68; R(c, "#24141a", x, 0, 12, H); R(c, "#33191f", x + 2, 0, 2, H); for (let j = 8; j < 200; j += 22) R(c, "#190e13", x + 7, j, 2, 2); } R(c, "#24141a", 0, 34, W, 9); R(c, "#33191f", 0, 35, W, 1); for (const x of [98, 284]) { for (let j = 0; j < 42; j += 5) { R(c, "#3f2329", x, j, 3, 3); R(c, "#24141a", x + 1, j + 1, 1, 1); } } },
      mid(c, t, g) { for (const [x, k] of [[99, 0], [285, 2]]) { const y = 46 + round(sin(t * .012 + k) * 3); R(c, "#120a0e", x - 15, y, 31, 22); R(c, "#4a2a30", x - 14, y + 1, 29, 18); R(c, "#ffb13d", x - 12, y + 1, 25, 4); R(c, "#fff0a8", x - 8 + floor(sin(t * .03 + k) * 3), y + 1, 12, 2); } for (let x = 0; x < W; x += 3) { const h = 5 + sin(x * .11 + t * .05) * 3 + sin(x * .05 - t * .03) * 3; R(c, "#e85d22", x, round(g - 2 - h), 3, 40); } },
      p: ["#120b10", "#4b4552", "#ff9a3d", "#322d39", "#6c6474"], look: plates, pl: ["#120b10", "#5d5665", "#c9c2cf", "#38323f"], plook: (c, x, y, w) => { for (let i = 0; i < w - 6; i += 10) line(c, "#38323f", x + 3 + i, y + 5, x + 7 + i, y + 2); },
      top(c, m) { for (const [x, w] of m.vent) { R(c, "#120b10", x - 1, m.fl - 2, w + 2, 5); for (let i = 0; i < w; i += 4) R(c, "#8a8494", x + i, m.fl - 1, 2, 3); } },
      over(c, t) { for (let i = 0; i < 26; i++) { const y = 206 - ((t * (.4 + hash(i, 1) * .7) + hash(i, 2) * 200) % 200); R(c, y > 120 ? "#ffd36a" : "#ff8a3a", floor(hash(i, 3) * W + sin(y * .06 + i) * 6), floor(y), 1, 1); } } },
    { // Moon
      at: [[64, 20], [0, 0], [0, 0]],
      back(c) { sky(c, ["#05070f", "#0a1022", "#141d3a"]); for (let i = 0; i < 130; i++) R(c, i % 7 ? "#8f9bc4" : "#ffffff", floor(hash(i, 1) * W), floor(hash(i, 2) * 180), i % 23 ? 1 : 2, i % 23 ? 1 : 2); disc(c, "#1c56a8", 278, 52, 25); disc(c, "#2f7bd0", 275, 49, 21); for (const [x, y, w] of [[262, 38, 15], [258, 41, 21], [262, 45, 12], [280, 56, 14], [277, 60, 20], [283, 65, 10]]) R(c, "#5cb35c", x, y, w, 4); for (const [x, y, w] of [[268, 34, 20], [262, 53, 13], [284, 49, 14]]) R(c, "#e9f4ff", x, y, w, 2); c.fillStyle = "#05070fa0"; for (let j = -25; j <= 25; j++) { const w = floor(Math.sqrt(640 - j * j)); c.fillRect(278 + floor(w * .35), 52 + j, w - floor(w * .35) + 1, 1); } ridge(c, "#39405c", 122, 16, .35, 6); },
      p: ["#10121d", "#9aa0b4", "#eef0f8", "#6d7389", "#b6bccd"], look: craters, pl: ["#10121d", "#8d93a8", "#eef0f8", "#5c6278"],
      top(c, m) { const x = m.rock[1][0] + 26, y = m.rock[1][1] - 23, X = floor(m.w * .47), Y = m.fl - 10; R(c, "#c9cede", x, y, 1, 23); R(c, "#e5483b", x + 1, y, 13, 8); R(c, "#ffd23f", x + 5, y + 2, 4, 4); R(c, "#10121d", X, Y, 16, 10); R(c, "#c9a23a", X + 1, Y + 1, 14, 6); R(c, "#eef0f8", X + 4, Y - 3, 8, 4); R(c, "#10121d", X, Y + 9, 3, 1); } },
    { // Night train
      at: [[86, 14], [60, 50], [0, 0]],
      back(c) { sky(c, ["#101734", "#1f2c58", "#3e4d84", "#8a6f95", "#e19a83"]); disc(c, "#fff1cf", 306, 40, 13); for (let i = 0; i < 50; i++) R(c, "#a9b2dc", floor(hash(i, 1) * W), floor(hash(i, 2) * 90), 1, 1); },
      mid(c, t, g) { for (const [col, y, a, f, v] of [["#33406f", 116, 30, .4, .25], ["#28335c", 140, 22, .7, .7]]) { c.fillStyle = col; for (let x = 0; x < W; x++) { const q = x + t * v, yy = round(y + abs((q * f) % 60 - 30) / 30 * a + sin(q * .05) * a * .3); c.fillRect(x, yy, 1, H - yy); } } for (let i = 0; i < 9; i++) { const x = floor(((i * 53 - t * 2.4) % 477 + 477) % 477) - 40, h = 22 + floor(hash(i, 3) * 20); R(c, "#141b34", x + 5, g + 8 - h, 3, h); for (let j = 0; j < h; j += 3) R(c, "#141b34", x + 6 - (j >> 2), g + 4 - h + j, (j >> 1) + 1, 3); } },
      p: ["#0f0d18", "#2f6b62", "#f2d08a", "#1e4a48", "#418a7c"], look: null, pl: ["#0f0d18", "#6a3f36", "#f2d08a", "#4a2928"],
      top(c, m) { const f = m.fl; for (const [x, w] of m.w < 300 ? [[0, 82], [88, 80], [174, 82]] : m.w < 350 ? [[0, 104], [110, 100], [216, 104]] : [[0, 92], [98, 91], [195, 91], [292, 92]]) { R(c, "#0f0d18", x + w, f, 6, 12); R(c, "#0f0d18", x + 4, f + 5, w - 8, 8); for (let k = 0; k < floor((w - 8) / 12); k++) R(c, (k * 7 + x) % 5 === 3 ? "#5b4a60" : "#ffd98a", x + 6 + k * 12, f + 6, 9, 6); } for (const [x, y, w] of m.rock) for (let k = 0; k < floor((w - 6) / 10); k++) R(c, "#ffd98a", x + 5 + k * 10, y + 6, 7, 6); },
      flat: 1, over(c, t, m) { const f = m.fl, w = m.w; R(c, "#2a2338", 0, f + 15, w, 5); for (let x = -20; x < w; x += 18) R(c, "#5a3f38", floor(x - (t * 5) % 18 + 18), f + 17, 9, 3); R(c, "#b9b3c4", 0, f + 16, w, 1); for (const x of w < 300 ? [12, 30, 62, 98, 116, 148, 186, 204, 238] : w < 350 ? [12, 30, 86, 122, 140, 192, 228, 246, 304] : [12, 30, 76, 110, 128, 172, 207, 225, 270, 304, 322, 368]) { disc(c, "#0f0d18", x, f + 13, 4); disc(c, "#8a8494", x, f + 13, 2); const a = t * .4 + x; R(c, "#0f0d18", round(x + cos(a) * 2), round(f + 13 + sin(a) * 2), 1, 1); } } },
    { // Shrine
      at: [[64, 40], [64, 40], [0, 30]],
      back(c) { sky(c, ["#5b3a6e", "#a9527c", "#e8877f", "#f9c99a", "#fdeccb"]); disc(c, "#fff3d6", 192, 104, 34); ridge(c, "#a8668a", 128, 34, .38, 4); ridge(c, "#7d4a78", 150, 22, .62, 7);
        for (const [x, y, z] of [[70, 150, 1], [306, 146, 1.2]]) { const w = round(26 * z); for (let k = 0; k < 4; k++) { const Y = y - k * 14, u = w - k * 5; R(c, "#4b2a52", x - u, Y, u * 2, 3); R(c, "#4b2a52", x - u - 3, Y - 1, 5, 2); R(c, "#4b2a52", x + u - 2, Y - 1, 5, 2); R(c, "#6a3d63", x - u + 7, Y + 3, u * 2 - 14, 11); R(c, "#ffd98a", x - 2, Y + 6, 4, 5); } R(c, "#4b2a52", x - 1, y - 60, 2, 18); }
        for (const [x, y, w] of [[150, 40, 60], [250, 60, 46], [96, 70, 40]]) { R(c, "#ffdcc0", x, y, w, 3); R(c, "#ffdcc0", x + 9, y - 3, w - 26, 3); } },
      mid(c, t, g) { const x = 192, y = g; R(c, "#7d2c4b", x - 47, y - 92, 7, 92); R(c, "#7d2c4b", x + 40, y - 92, 7, 92); R(c, "#a13a55", x - 47, y - 92, 4, 92); R(c, "#a13a55", x + 40, y - 92, 4, 92); R(c, "#7d2c4b", x - 56, y - 80, 112, 6); R(c, "#a13a55", x - 56, y - 80, 112, 3); R(c, "#2a1626", x - 66, y - 100, 132, 5); R(c, "#a13a55", x - 62, y - 95, 124, 7); R(c, "#2a1626", x - 70, y - 103, 9, 4); R(c, "#2a1626", x + 61, y - 103, 9, 4); for (let i = 0; i < 9; i++) { const a = round(sin(t * .03 + i) * 1.4), X = x - 32 + i * 8; R(c, "#fdf6e3", X + a, y - 73, 3, 6 + (i % 2) * 2); } },
      p: ["#2a1626", "#7c6a72", "#f6b8c4", "#574853", "#978490"], look: brick, pl: ["#2a1626", "#c8323a", "#ff8f7a", "#8a1f2c"], plook: (c, x, y, w) => { for (let i = 6; i < w - 5; i += 11) R(c, "#ffd23f", x + i, y + 3, 2, 2); },
      top(c, m) { for (const [x, y, d] of [[m.rock[0][0] + 14, m.rock[0][1], 1], [m.rock[1][0] + m.rock[1][2] - 16, m.rock[1][1], -1]]) { R(c, "#2a1626", x, y - 26, 4, 26); line(c, "#2a1626", x + 1, y - 18, x + 1 + d * 9, y - 28, 2); for (const [a, b, z] of [[1, -32, 10], [d * 11, -31, 8], [-d * 9, -27, 7]]) { disc(c, "#e58aa6", x + a, y + b, z); disc(c, "#ffc2d2", x + a - 2, y + b - 2, z - 4); } }
        for (const X of [floor(m.w * .4), floor(m.w * .6) - 9]) { const f = m.fl; R(c, "#2a1626", X, f - 12, 10, 12); R(c, "#978490", X + 1, f - 5, 8, 5); R(c, "#ffd98a", X + 2, f - 10, 6, 4); R(c, "#2a1626", X - 2, f - 14, 14, 3); } },
      over(c, t) { for (let i = 0; i < 30; i++) { const y = (hash(i, 2) * H + t * (.22 + hash(i, 3) * .3)) % H, x = (hash(i, 1) * W + t * (.18 + hash(i, 4) * .2) + sin(t * .02 + i) * 8) % W; R(c, i % 3 ? "#ffc2d2" : "#ff9db8", floor(x), floor(y), i % 4 ? 2 : 1, 1); } } },
    { // Sunken ship
      at: [[64, 30], [64, 30], [64, 30]],
      back(c) { sky(c, ["#2f9fa8", "#1b7690", "#12506f", "#0c3352", "#08233b"]); c.globalAlpha = .13; for (let i = 0; i < 6; i++) { c.fillStyle = "#d8fff2"; for (let j = 0; j < 150; j++) c.fillRect(floor(30 + i * 66 + j * .45), j, 13 + floor(j * .11), 1); } c.globalAlpha = 1; ridge(c, "#0f4763", 156, 20, .45, 3); ridge(c, "#0b3850", 172, 14, .8, 8);
        c.save(); c.translate(110, 168); c.rotate(-.13); R(c, "#0a2c42", -70, -26, 150, 34); for (let i = 0; i < 9; i++) R(c, "#0f4763", -62 + i * 16, -14, 7, 6); R(c, "#0a2c42", -10, -86, 5, 62); R(c, "#0a2c42", 34, -70, 5, 46); R(c, "#0a2c42", -34, -68, 54, 3); c.globalAlpha = .6; R(c, "#134f68", -30, -65, 40, 26); c.globalAlpha = 1; c.restore(); },
      mid(c, t, g) { for (const [k, y, v, n, col] of [[0, 62, .35, 7, "#ffb45a"], [1, 98, -.25, 6, "#7fe0d0"]]) { const X = ((t * v + k * 200) % 460 + 460) % 460 - 40; for (let i = 0; i < n; i++) { const x = floor(X + i * 13 + hash(i, k) * 7), Y = floor(y + hash(i, k + 5) * 30 + sin(t * .05 + i) * 2), d = v > 0 ? 1 : -1; R(c, col, x, Y, 6, 3); R(c, col, x - d * 3 + (d < 0 ? 3 : 0), Y - 1, 3, 5); R(c, "#08233b", x + (d > 0 ? 4 : 1), Y, 1, 1); } }
        for (let i = 0; i < 15; i++) { const x = floor(8 + i * 26 + hash(i, 9) * 12), h = 16 + floor(hash(i, 4) * 30); for (let j = 0; j < h; j += 2) R(c, i % 3 ? "#17614f" : "#1f7a56", x + round(sin(t * .025 + i + j * .09) * j * .1), g - j, 3, 2); } },
      p: ["#071c2e", "#5a4a3c", "#e2c98f", "#3d3230", "#77634c"], look: boards, pl: ["#071c2e", "#d0687a", "#ffb3b8", "#8f3f58"], plook: (c, x, y, w) => { for (let i = 3; i < w - 4; i += 6) { const h = 2 + floor(hash(x + i, 8) * 4); R(c, "#071c2e", x + i - 1, y + 6, 4, h); R(c, "#ff9aa6", x + i, y + 6, 2, h - 1); } },
      top(c, m) { const f = m.fl, X = floor(m.w * .3); R(c, "#071c2e", X, f - 11, 20, 11); R(c, "#8a5a2e", X + 1, f - 6, 18, 6); R(c, "#b57a3c", X + 1, f - 10, 18, 3); R(c, "#ffd23f", X + 3, f - 7, 14, 2); R(c, "#ffd23f", X + 9, f - 5, 3, 3); for (const [x, y, w] of m.rock) for (let k = 0; k < floor(w / 24); k++) { disc(c, "#071c2e", x + 14 + k * 24, y + 15, 5); disc(c, "#7fd4d0", x + 14 + k * 24, y + 15, 3); } for (const [a, b] of [[.12, 7], [.55, 9], [.66, 6]]) { const x = floor(m.w * a); for (const [q, h] of [[0, b], [4, b + 4], [-4, b - 2]]) R(c, q ? "#d0687a" : "#ff9aa6", x + q, f - h, 3, h); } },
      over(c, t) { for (let i = 0; i < 26; i++) { const y = H - ((t * (.3 + hash(i, 1) * .5) + hash(i, 2) * H) % H), z = 1 + (i % 4 === 0 ? 2 : i % 2); c.globalAlpha = .6; R(c, "#d8fff2", floor(hash(i, 3) * W + sin(y * .05 + i) * 5), floor(y), z, z); } c.globalAlpha = 1; } },
  ];
  const still = {}, make = (f, w = W, h = H) => { const cv = document.createElement("canvas"); cv.width = w; cv.height = h; f(cv.getContext("2d")); return cv; };
  const cutout = (c, [x, y], f) => { c.save(); c.translate(-x, -y); f(); c.restore(); };
  // which piece of the paper shows, for [back, mid, over]: at for the small arena; the big ones show the whole paper, with their floor at 196 on it
  const spots = (i, m) => { const a = A[i]; if (m.w <= VW) return a.at; const x = (W - m.w) / 2, y = H - m.h; return a.big ? a.big(m, x, y) : [[x, y], [x, y], [x, y]]; };
  function paint(i, m) { // the parts of an arena that never move, painted once. m = what DUEL.arena(i, people) gives
    const key = i + "_" + m.w; if (still[key]) return still[key]; const a = A[i], at = spots(i, m); return (still[key] = { at, back: make(c => c.drawImage(make(a.back), -at[0][0], -at[0][1]), m.w, m.h), front: make(c => { (m.rock || []).forEach(r => rock(c, r, a.p, a.look, m)); m.solid.forEach(r => block(c, r, a.p, a.look, m.w, m.h)); m.plat.forEach(r => plank(c, r, a.pl, a.plook)); if (a.top) a.top(c, m); }, m.w, m.h) });
  }
  // behind(c, i, m, t, moving) and front: everything around the fighters. x = { movers: [[x, y]], vents: [on], press: how squashed each toadstool is }
  function behind(c, i, m, t, x) {
    const a = A[i], s = paint(i, m); c.drawImage(s.back, 0, 0); if (a.mid) cutout(c, s.at[1], () => a.mid(c, t, m.fl + s.at[1][1])); c.drawImage(s.front, 0, 0);
    if (m.move) m.move.forEach((r, k) => { const [X, Y] = x.movers[k]; R(c, "#17121d", round(X + r[2] / 2) - 1, 0, 2, r[4] ? round(Y) : 0); plank(c, [round(X), round(Y), r[2]], a.pl, a.plook); });
    if (m.bouncy) m.bouncy.forEach((r, k) => toad(c, r, x.press ? x.press[k] || 0 : 0, m.fl));
    if (m.vent) m.vent.forEach(([X, w], k) => { const on = x.vents[k]; for (let j = 0; j < (on ? 26 : 3); j++) { const v = (t * (on ? 2.6 : .6) + j * 47 % 84) % (on ? 84 : 14), z = on ? 2 + (j % 3) + floor(v / 40) : 2; c.globalAlpha = on ? .75 * (1 - v / 100) : .3; R(c, "#fbeedd", floor(X + hash(j, 2) * (w - 4) + sin(v * .1 + j) * 2), floor(m.fl - 4 - v), z, z); } c.globalAlpha = 1; });
  }
  function toad(c, [x, y, w], sq, GY) { const d = round(sq * 4), mid = x + (w >> 1); R(c, "#1b1522", mid - 6, y + 8, 13, GY - y - 7); R(c, "#f5e6c8", mid - 5, y + 8, 11, GY - y - 8); R(c, "#d3bd97", mid - 5, y + 8, 3, GY - y - 8); const rows = [w - 18, w - 10, w - 4, w - 2, w, w, w, w - 2, w - 6]; rows.forEach((r, j) => { const Y = y + d + j; R(c, "#1b1522", mid - (r >> 1) - 1, Y, r + 2, 1); if (j) R(c, j > 6 ? "#96241f" : j < 3 ? "#ff7a5c" : "#e5483b", mid - (r >> 1), Y, r, 1); }); R(c, "#1b1522", mid - ((w - 10) >> 1), y + d + 9, w - 10, 1); for (const [a, b, z] of [[-13, 3, 5], [-2, 1, 6], [10, 4, 4]]) R(c, "#fdf6e3", mid + a, y + d + b, z, 3); }
  // the wardrobe: buttons with every fighter and blade. have = { f, b, wins }, pick(kind "f" or "b", index). Used by duel.html and the Locker
  function wardrobe(el, lists, have, pick) {
    return ["f", "b"].map(k => { const box = el("div", "du-pick"); lists[k].forEach(([name, need], i) => {
      const ok = have.wins >= need, b = el("button", "du-it" + (have[k] === i ? " on" : "") + (ok ? "" : " lock")), cv = el("canvas"); cv.width = 24; cv.height = 24; cv.setAttribute("aria-hidden", "true"); const c = cv.getContext("2d");
      if (k === "f") fighter(c, 12, 22, { f: i, seat: 0, d: 1, walk: .1, b: -1 }); else sword(c, i, 12, 12, -PI / 4); b.append(cv, el("small", "", ok ? name : `${need} win${need > 1 ? "s" : ""}`)); b.title = ok ? name : `${name}: win ${need} match${need > 1 ? "es" : ""}`; b.setAttribute("aria-label", b.title); b.setAttribute("aria-pressed", String(have[k] === i)); b.disabled = !ok; b.onclick = () => pick(k, i); box.append(b); }); return box; });
  }
  const over = (c, i, t, m) => { if (A[i].over) cutout(c, A[i].flat ? [0, 0] : paint(i, m).at[2], () => A[i].over(c, t, m)); };
  const backdrop = i => make(A[i].back), ground = (c, i, r) => block(c, r, A[i].p, A[i].look);
  return { W, H, SEATS, backdrop, ground, PAL, HEADS, SWORDS, R, head, blade, sword, fighter, behind, over, wardrobe, hash, disc, line };
})();
