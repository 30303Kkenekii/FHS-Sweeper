// the app's icon, made with the game's own knights (duelart.js): node tools/duel-icon.js <file.png> = a look at it, node tools/duel-icon.js write = app/icon-*.png
const { chromium } = require("playwright"), fs = require("fs"), R = __dirname + "/../";
// N = pixels across, at = where the middle of a knight is (part of the picture), spark = size of the clash in the middle
const draw = ({ z, N = 37, at = .262, spark = 7 }) => {
  const box = n => { const c = document.createElement("canvas"); c.width = c.height = n; const g = c.getContext("2d", { willReadFrequently: true }); g.imageSmoothingEnabled = false; return [c, g]; }, [pix, c] = box(N), C = (N - 1) / 2, INK = "#17131f";
  const dot = (col, x, y) => { c.fillStyle = col; c.fillRect(Math.round(x), Math.round(y), 1, 1); }, BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5], HALF = [["#1d4fa6", "#2560c4", "#3d86f2"], ["#9e2826", "#c0352c", "#ee5a44"]]; // dark, normal, bright
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const d = x + y - (N - 1), e = Math.abs(d), ray = Math.floor((Math.atan2(y - C, x - C) / Math.PI + 1) * 8 + 1) & 1, lit = Math.hypot(x - C, y - C) / N < .34 - BAYER[(y & 3) * 4 + (x & 3)] / 100; // rays from the middle, brighter where the swords meet
    dot(e < 1.5 ? "#fdf6e3" : e < 3.1 ? INK : HALF[d < 0 ? 0 : 1][ray + (lit ? 1 : 0)], x, y); }
  const star = (r, col) => { for (let y = -r; y <= r; y++) for (let x = -r; x <= r; x++) { const a = Math.abs(x), b = Math.abs(y); if ((a * b <= r * .45 && a + b <= r + 1) || a + b < r * .6) dot(col, C + x, C + y); } }; star(spark + 2, INK); star(spark, "#ffd23f"); star(Math.round(spark * .55), "#fff");
  // the left knight on a sheet of its own (the right one is the same, mirrored), then its middle goes to the middle of its half
  const M = 64, knight = seat => { const [l, g] = box(M); DUELART.fighter(g, 32, 40, { f: 0, b: -1, seat, d: 1, walk: 0 });
    const p = g.getImageData(0, 0, M, M); let x0 = M, x1 = 0, y0 = M, y1 = 0; for (let i = 0; i < M * M; i++) { const on = p.data[i * 4 + 3] > 110; p.data[i * 4 + 3] = on ? 255 : 0; if (on) { const x = i % M, y = i / M | 0; x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); } } g.putImageData(p, 0, 0); return [l, x0, y0, x1 - x0 + 1, y1 - y0 + 1]; };
  [0, 1].forEach(seat => { const [l, x0, y0, w, h] = knight(seat), mid = N * at, x = Math.round(mid - w / 2), y = Math.round(mid - h / 2); if (!seat) c.drawImage(l, x0, y0, w, h, x, y, w, h); else { c.save(); c.translate(N, 0); c.scale(-1, 1); c.drawImage(l, x0, y0, w, h, x, N - y - h, w, h); c.restore(); } });
  const [big, b] = box(1024); b.drawImage(pix, 0, 0, 1024, 1024); if (z === 1024) return big.toDataURL("image/png");
  const [o, g] = box(z); g.imageSmoothingEnabled = z % N !== 0; g.imageSmoothingQuality = "high"; g.drawImage(z % N ? big : pix, 0, 0, z, z); return o.toDataURL("image/png"); };
(async () => { const b = await chromium.launch(), p = await b.newPage(); await p.setContent("<p>"); for (const f of ["shared.js", "duel.js", "duelart.js"]) await p.addScriptTag({ path: R + f });
  const pic = async o => Buffer.from((await p.evaluate(draw, o)).split(",")[1], "base64"), to = process.argv[2];
  if (to === "write") for (const z of [1024, 512, 192, 180]) fs.writeFileSync(`${R}app/icon-${z}.png`, await pic({ z })); else fs.writeFileSync(to, await pic({ z: 1024, ...JSON.parse(process.argv[3] || "{}") }));
  await b.close(); })();
