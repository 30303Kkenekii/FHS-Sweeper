// The timelapse player, shared by Sweepverse (index.html) and Gridpaint (gridpaint.html).
// NOVA_SHARE.lapse({ title, note, w, h, back, start: [[cell, color]], cells: [cell...] in the order they were filled, color: cell => "#rrggbb",
//   time: position => ms (0 = not recorded), legend: [[color, text]], pick: { list: [[value, label]], now, go(value) } })
(function () {
"use strict";
const css = `.lapse{position:fixed;inset:0;z-index:70;display:grid;place-items:center;background:#0b0d14cc;padding:12px;opacity:1;transition:opacity 200ms cubic-bezier(.23,1,.32,1)}
.lapse .lp{box-sizing:border-box;width:min(640px,100%);max-height:100%;overflow:auto;background:#171a24;color:#f2f3f7;border-radius:8px;padding:14px 16px 16px;font-family:Tahoma,Verdana,sans-serif;text-align:left;transition:transform 200ms cubic-bezier(.23,1,.32,1)}
.lapse .lt{display:flex;align-items:center;gap:8px;margin-bottom:10px}.lapse h2{flex:1;margin:0;font-size:18px;color:inherit}
.lapse canvas{display:block;margin:0 auto;width:min(100%,calc(100vh - 270px));min-width:200px;height:auto;image-rendering:pixelated;border-radius:4px}
.lapse .lc{display:flex;align-items:center;gap:8px;margin-top:12px}
.lapse button,.lapse select{font:bold 14px Tahoma,Verdana,sans-serif;color:#f2f3f7;background:#2a2f3f;border:0;border-radius:5px;padding:9px 12px;margin:0;cursor:pointer;transition:background-color 120ms ease}
.lapse .play{background:#4f5bd5;min-width:82px}.lapse button:focus-visible,.lapse input:focus-visible,.lapse select:focus-visible{outline:3px solid #ffe14d;outline-offset:2px}
.lapse input{flex:1;min-width:0;padding:0;border:0;background:none;accent-color:#8b95ff;height:24px}
.lapse p{margin:9px 0 0;font-size:13px;line-height:1.45;color:#c4c8d6}.lapse .lw{font-size:14px;font-weight:bold;color:#f2f3f7;font-variant-numeric:tabular-nums}
.lapse .lg{display:flex;flex-wrap:wrap;gap:4px 14px}.lapse .lg i{display:inline-block;width:11px;height:11px;border-radius:2px;margin-right:6px;vertical-align:-1px}
@media (hover:hover) and (pointer:fine){.lapse button:hover{background:#3a4157}.lapse .play:hover{background:#6470ea}}
@starting-style{.lapse{opacity:0}.lapse .lp{transform:scale(.96)}}
@media (prefers-reduced-motion:reduce){.lapse .lp{transition:none}}`;
const calm = matchMedia("(prefers-reduced-motion: reduce)");
const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
const rgb = h => { const v = parseInt(h.slice(1), 16); return (255 << 24 | (v & 255) << 16 | (v & 0xff00) | v >> 16) >>> 0; }; // #rrggbb as one canvas pixel
const lit = c => (0xff000000 | (((c >> 16 & 255) + 255 * 2) / 3 | 0) << 16 | (((c >> 8 & 255) + 255 * 2) / 3 | 0) << 8 | (((c & 255) + 255 * 2) / 3 | 0)) >>> 0; // just filled: nearly white
let stop = null;
NOVA_SHARE.lapse = function (o) {
  if (stop) stop();
  if (!document.getElementById("lapse-css")) { const s = el("style"); s.id = "lapse-css"; s.textContent = css; document.head.append(s); }
  const n = o.cells.length, back = document.activeElement, col = new Uint32Array(n);
  for (let i = 0; i < n; i++) col[i] = rgb(o.color(o.cells[i]));
  const box = el("div", "lapse"), p = el("div", "lp"), top = el("div", "lt"), h = el("h2", "", o.title), x = el("button", "", "Close"), cv = el("canvas"), ctl = el("div", "lc"), play = el("button", "play"), bar = el("input"), spd = el("button"), when = el("p", "lw");
  box.setAttribute("role", "dialog"); box.setAttribute("aria-modal", "true"); box.setAttribute("aria-label", o.title);
  bar.type = "range"; bar.min = 0; bar.max = 1000; bar.value = 0; bar.setAttribute("aria-label", "Position in the timelapse"); cv.setAttribute("role", "img"); cv.setAttribute("aria-label", "The board filling in");
  top.append(h); if (o.pick) { const s = el("select"); s.setAttribute("aria-label", "Which board"); for (const [v, t] of o.pick.list) { const q = el("option", "", t); q.value = v; q.selected = v === o.pick.now; s.append(q); } s.onchange = () => o.pick.go(s.value); top.append(s); }
  top.append(x); ctl.append(play, bar, spd); p.append(top, cv, ctl, when);
  if (o.legend && o.legend.length) { const g = el("p", "lg"); for (const [c, t] of o.legend) { const s = el("span"), i = el("i"); i.style.background = c; s.append(i, t); g.append(s); } p.append(g); }
  if (o.note) p.append(el("p", "", o.note));
  box.append(p); document.body.append(box);
  // one canvas pixel per square; only the newest squares are redrawn, so even the hard map plays smoothly
  cv.width = o.w; cv.height = o.h; const c = cv.getContext("2d"), img = c.createImageData(o.w, o.h), px = new Uint32Array(img.data.buffer), empty = rgb(o.back);
  let at = 0, glow = 0, pos = 0, on = false, speed = 1, last = 0, raf = 0, dead = false;
  const LEN = Math.max(5000, Math.min(16000, 4000 + n * 4)), TAIL = Math.max(1, Math.round(n * .012));
  const clear = () => { px.fill(empty); for (const [i, k] of o.start || []) px[i] = rgb(k); at = glow = 0; };
  function draw(shine) {
    const to = Math.round(pos * n); if (to < at) clear();
    for (let i = glow; i < at; i++) px[o.cells[i]] = col[i]; // the last glow goes back to its color
    for (let i = at; i < to; i++) px[o.cells[i]] = col[i];
    at = to; glow = shine && pos < 1 ? Math.max(0, to - TAIL) : to; for (let i = glow; i < to; i++) px[o.cells[i]] = lit(col[i]);
    c.putImageData(img, 0, 0);
    const t = to ? o.time(to - 1) : 0;
    when.textContent = `${to.toLocaleString()} of ${n.toLocaleString()} squares` + (!n ? "" : t ? " · " + new Date(t).toLocaleString([], { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" }) : to ? " · before recording started" : "");
  }
  const label = () => { play.textContent = on ? "Pause" : pos >= 1 ? "Replay" : "Play"; spd.textContent = speed + "×"; spd.setAttribute("aria-label", `Speed ${speed} times. Change`); };
  function tick(t) { if (dead || !on) return; pos = Math.min(1, pos + (last ? Math.min(100, t - last) : 0) / LEN * speed); last = t; bar.value = Math.round(pos * 1000); if (pos >= 1) on = false; draw(on && !calm.matches); label(); if (on) raf = requestAnimationFrame(tick); }
  const run = v => { if (v && pos >= 1) pos = 0; on = v && n > 0; last = 0; cancelAnimationFrame(raf); label(); if (on) raf = requestAnimationFrame(tick); };
  play.onclick = () => run(!on); play.disabled = !n;
  bar.oninput = () => { run(false); pos = bar.value / 1000; draw(false); label(); };
  spd.onclick = () => { speed = speed === 1 ? 2 : speed === 2 ? 4 : speed === 4 ? .5 : 1; label(); };
  const key = e => { if (e.key === "Escape") { e.stopImmediatePropagation(); shut(); } else if (e.key === "Tab") { const f = [...box.querySelectorAll("button:not(:disabled),select,input")], i = f.indexOf(document.activeElement), j = e.shiftKey ? (i <= 0 ? f.length - 1 : i - 1) : i === f.length - 1 || i < 0 ? 0 : i + 1; e.preventDefault(); f[j].focus(); } else e.stopPropagation(); }; // keys stay in here, not in the game behind
  const shut = () => { if (dead) return; dead = true; cancelAnimationFrame(raf); removeEventListener("keydown", key, true); box.remove(); stop = null; if (back && back.isConnected) back.focus({ preventScroll: true }); };
  stop = shut; x.onclick = shut; box.addEventListener("pointerdown", e => { e.stopPropagation(); if (e.target === box) shut(); }); addEventListener("keydown", key, true);
  clear(); draw(false); label(); play.focus({ preventScroll: true });
  if (!calm.matches) setTimeout(() => { if (!dead && !on && pos === 0) run(true); }, 260); else { pos = 1; bar.value = 1000; draw(false); label(); } // reduced motion: shows the finished picture, plays only if you ask
  return shut;
};
// Squares nobody has a recorded time for: a fair guess, spreading outward from where the board starts
NOVA_SHARE.spread = function (w, h, has, sx, sy) { // has: Uint8Array of filled squares. Returns them in order
  const seen = new Uint8Array(w * h), out = [], left = [];
  const flood = q => { for (let a = 0; a < q.length; a++) { const i = q[a], x = i % w, y = (i - x) / w; out.push(i); for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const X = x + dx, Y = y + dy, j = Y * w + X; if (X >= 0 && Y >= 0 && X < w && Y < h && has[j] && !seen[j]) { seen[j] = 1; q.push(j); } } } };
  for (let i = 0; i < w * h; i++) if (has[i]) left.push(i);
  const far = i => Math.max(Math.abs(i % w - sx), Math.abs(Math.floor(i / w) - sy)); left.sort((a, b) => far(a) - far(b) || a - b);
  for (const i of left) if (!seen[i]) { seen[i] = 1; flood([i]); }
  return out;
};
})();
