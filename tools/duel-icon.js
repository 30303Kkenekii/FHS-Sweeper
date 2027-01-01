// the app's icon: node tools/duel-icon.js <file.png> = a look at it, node tools/duel-icon.js write = app/icon-*.png
const { chromium } = require("playwright"), fs = require("fs"), R = __dirname + "/../";
const draw = ({ z, up, y0, x0 = 3 }) => {
  const N = 64, K = "#17131f", at = (a, x, y, k) => { if (x >= 0 && y >= 0 && x < N && y < N) a[y * N + x] = k; }, sheet = () => new Array(N * N).fill(null);
  const poly = (a, k, ...p) => { for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { let hit = false; const X = x + .5, Y = y + .5; for (let i = 0, j = p.length - 1; i < p.length; j = i++) { const [xi, yi] = p[i], [xj, yj] = p[j]; if ((yi > Y) !== (yj > Y) && X < (xj - xi) * (Y - yi) / (yj - yi) + xi) hit = !hit; } if (hit) at(a, x, y, typeof k === "function" ? k(x, y) : k); } };
  const edge = a => { const o = a.slice(); for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) if (!a[y * N + x]) for (const [i, j] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const X = x + i, Y = y + j; if (X >= 0 && Y >= 0 && X < N && Y < N && a[Y * N + X]) { o[y * N + x] = K; break; } } return o; };
  const rect = (a, x, y, w, h, k) => { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) at(a, x + i, y + j, k); };
  const pic = sheet(), over = (a, flip, dy) => a.forEach((k, i) => { if (k) { const y = (i / N | 0) + dy, x = i % N; at(pic, flip ? N - 1 - x : x, y, k); } });
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const d = x + y - (N - 1), e = Math.abs(d), t = (x + y) % 2 === 0; at(pic, x, y, e < 2.2 ? "#fdf6e3" : e < 3.4 ? K : d < 0 ? (d > -13 || (d > -20 && t) ? "#3b7ce0" : "#2560c4") : d < 13 || (d < 20 && t) ? "#dc4b3b" : "#bb2f29"); }
  const knight = (c, C, L, f, dy) => { const P = (...p) => p.map(([x, y]) => [x + x0, y + y0]), X = x0, Y = y0;
    const plume = sheet(); poly(plume, (x, y) => (x + y < X + Y + 9 ? L : x < X + 4 && y > Y + 7 ? C : c), ...P([14, 6], [17, 0], [13, -4], [7, -5], [2, -2], [-1, 5], [-1, 14], [2, 20], [4, 13], [8, 6])); over(edge(plume), f, dy);
    const a = sheet(); poly(a, x => (x < X + 6 ? "#8f99ad" : x < X + 8 ? "#c3cad8" : "#fdf6e3"), ...P([4, 27], [4, 11], [7, 6], [11, 4], [15, 5], [19, 9], [20, 27]));
    poly(a, (x, y) => (y > Y + 27 ? "#6c768a" : "#a7b0c2"), ...P([4, 25], [20, 25], [22, 30], [2, 30])); rect(a, X + 4, Y + 25, 16, 1, "#ffd23f");
    const s = sheet(); poly(s, (x, y) => (y > Y + 20 ? "#8f99ad" : y > Y + 17 ? "#c3cad8" : "#fdf6e3"), ...P([10, 10], [18, 9], [25, 16], [21, 23], [11, 23])); edge(s).forEach((k, i) => { if (k) a[i] = k; });
    rect(a, X + 12, Y + 13, 10, 2, K); for (const [x, y] of [[14, 18], [17, 18], [20, 18], [14, 20], [17, 20], [20, 20]]) at(a, X + x, Y + y, K); rect(a, X + 9, Y + 15, 3, 3, "#ffd23f"); at(a, X + 10, Y + 16, "#b87d14"); rect(a, X + 9, Y + 7, 7, 1, "#ffd23f"); over(edge(a), f, dy); };
  knight("#4a98ff", "#1b4aa0", "#a5d0ff", false, -up); knight("#ff5a45", "#8f211f", "#ffb09e", true, up);
  const pix = document.createElement("canvas"); pix.width = pix.height = N; const c = pix.getContext("2d"); pic.forEach((k, i) => { c.fillStyle = k; c.fillRect(i % N, i / N | 0, 1, 1); });
  const big = document.createElement("canvas"); big.width = big.height = 1024; let g = big.getContext("2d"); g.imageSmoothingEnabled = false; g.drawImage(pix, 0, 0, 1024, 1024); if (z === 1024) return big.toDataURL("image/png");
  const o = document.createElement("canvas"); o.width = o.height = z; g = o.getContext("2d"); g.imageSmoothingEnabled = z % N !== 0; g.imageSmoothingQuality = "high"; g.drawImage(z % N ? big : pix, 0, 0, z, z); return o.toDataURL("image/png"); };
(async () => { const b = await chromium.launch(), p = await b.newPage(), pic = async z => Buffer.from((await p.evaluate(draw, { z, up: 9, y0: 19 })).split(",")[1], "base64");
  if (process.argv[2] === "write") for (const z of [1024, 512, 192, 180]) fs.writeFileSync(`${R}app/icon-${z}.png`, await pic(z)); else fs.writeFileSync(process.argv[2], await pic(1024));
  await b.close(); })();
