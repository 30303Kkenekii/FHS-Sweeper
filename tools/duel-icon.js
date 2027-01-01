// the app's icon, made with the game's own knights (duelart.js): node tools/duel-icon.js <file.png> = a look at it, node tools/duel-icon.js write = app/icon-*.png
const { chromium } = require("playwright"), fs = require("fs"), R = __dirname + "/../";
const draw = ({ z, N = 38, at = .285 }) => {
  const box = n => { const c = document.createElement("canvas"); c.width = c.height = n; const g = c.getContext("2d", { willReadFrequently: true }); g.imageSmoothingEnabled = false; return [c, g]; }, [pix, c] = box(N);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const d = x + y - (N - 1), e = Math.abs(d); c.fillStyle = e < 1.5 ? "#fdf6e3" : d < 0 ? "#2560c4" : "#c0352c"; c.fillRect(x, y, 1, 1); }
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
