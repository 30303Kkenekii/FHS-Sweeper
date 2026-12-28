// The timelapse player, shared by Sweepverse (sweepverse.html) and Gridpaint (gridpaint.html).
// NOVA_SHARE.lapse({ title, note, w, h, back, grid, start: [[cell, color]], cells: [cell...] in the order they were filled, color: cell => "#rrggbb",
//   time: position => ms (0 = not recorded), legend: [[color, text]], pick: { list: [[value, label]], now, go(value) },
//   who: cell => player number (0 = nobody knows), people: [null, { color, name? }...], name: number => Promise(name), flag: cell => true if it holds a flag, verb: "dug",
//   glyph: cell => what to draw on a filled square when it's big enough (0 = nothing), sprite(ctx, glyph, size) draws one, cover(ctx, size) draws an empty square })
(function () {
"use strict";
const css = `.lapse{position:fixed;inset:0;z-index:70;display:grid;place-items:center;background:#0b0d14cc;padding:12px;opacity:1;transition:opacity 200ms cubic-bezier(.23,1,.32,1)}
.lapse .lp{box-sizing:border-box;width:min(1060px,100%);max-height:100%;overflow:auto;background:#171a24;color:#f2f3f7;border-radius:8px;padding:14px 16px 16px;font-family:Tahoma,Verdana,sans-serif;text-align:left;transition:transform 200ms cubic-bezier(.23,1,.32,1)}
.lapse .lb{display:grid;grid-template-columns:minmax(0,1fr) 270px;gap:18px;align-items:start}.lapse .lb.solo{grid-template-columns:1fr}.lapse .lb.solo .lr{display:none}
.lapse .lt{display:flex;align-items:center;gap:8px;margin-bottom:10px}.lapse h2{flex:1;margin:0;font-size:18px;color:inherit}
.lapse .lv{position:relative;margin:0 auto;width:min(100%,calc(100vh - 190px));min-width:200px}.lapse canvas{display:block;width:100%;height:auto;aspect-ratio:1;border-radius:4px;cursor:grab}.lapse canvas:active{cursor:grabbing}
.lapse .lz{position:absolute;right:8px;top:8px;display:flex;gap:4px}.lapse .lz button{width:36px;height:36px;padding:0;font-size:18px;background:#171a24e6}
.lapse h3{margin:0 0 8px;font-size:14px;color:inherit}.lapse .lq{position:relative;height:calc(var(--n) * 38px)}
.lapse .li{position:absolute;left:0;right:0;top:0;height:34px;opacity:0;transition:transform 260ms cubic-bezier(.23,1,.32,1),opacity 200ms ease}
.lapse .li b,.lapse .li span{font-size:13px;line-height:18px;white-space:nowrap}.lapse .li b{position:absolute;left:0;right:104px;overflow:hidden;text-overflow:ellipsis}.lapse .li span{position:absolute;right:0;color:#c4c8d6;font-variant-numeric:tabular-nums}
.lapse .li i{position:absolute;left:0;right:0;bottom:3px;height:11px;border-radius:2px;transform-origin:0 50%;transition:transform 140ms linear}
.lapse .lc{display:flex;align-items:center;gap:8px;margin-top:12px}
.lapse button,.lapse select{font:bold 14px Tahoma,Verdana,sans-serif;color:#f2f3f7;background:#2a2f3f;border:0;border-radius:5px;padding:9px 12px;margin:0;cursor:pointer;transition:background-color 120ms ease}
.lapse .play{background:#4f5bd5;min-width:82px}.lapse button:focus-visible,.lapse input:focus-visible,.lapse select:focus-visible{outline:3px solid #ffe14d;outline-offset:2px}
.lapse input{flex:1;min-width:0;padding:0;border:0;background:none;accent-color:#8b95ff;height:24px}
.lapse p{margin:9px 0 0;font-size:13px;line-height:1.45;color:#c4c8d6}.lapse .lw{font-size:14px;font-weight:bold;color:#f2f3f7;font-variant-numeric:tabular-nums}
.lapse .lg{display:flex;flex-wrap:wrap;gap:4px 14px}.lapse .lg i{display:inline-block;width:11px;height:11px;border-radius:2px;margin-right:6px;vertical-align:-1px}
@media (hover:hover) and (pointer:fine){.lapse button:hover{background:#3a4157}.lapse .play:hover{background:#6470ea}}
@starting-style{.lapse{opacity:0}.lapse .lp{transform:scale(.96)}}
@media (max-width:820px){.lapse .lb,.lapse .lb.solo{grid-template-columns:minmax(0,1fr);gap:12px}.lapse .lv{width:min(100%,calc(100vh - 330px))}.lapse .lq{height:calc(var(--n) * 30px)}.lapse .li{height:28px}.lapse .li i{height:7px;bottom:2px}}
@media (prefers-reduced-motion:reduce){.lapse .lp,.lapse .li,.lapse .li i{transition:none}}`;
const calm = matchMedia("(prefers-reduced-motion: reduce)");
const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
const rgb = h => { const v = parseInt(h.slice(1), 16); return (255 << 24 | (v & 255) << 16 | (v & 0xff00) | v >> 16) >>> 0; }; // #rrggbb as one canvas pixel
const lit = c => (0xff000000 | (((c >> 16 & 255) + 255 * 2) / 3 | 0) << 16 | (((c >> 8 & 255) + 255 * 2) / 3 | 0) << 8 | (((c & 255) + 255 * 2) / 3 | 0)) >>> 0; // just filled: nearly white
let stop = null, tmp = null;
// Draws a picture that has one pixel per square at any size with clean, even squares: blown up by a whole number first, then shrunk smoothly to fit.
// vx, vy: the square in the top left corner, s: canvas pixels per square. No wavy patterns, whatever the zoom.
NOVA_SHARE.crisp = function (c, src, vx, vy, s) {
  const x0 = Math.max(0, Math.floor(vx)), y0 = Math.max(0, Math.floor(vy)), w = Math.min(src.width, Math.ceil(vx + c.canvas.width / s)) - x0, h = Math.min(src.height, Math.ceil(vy + c.canvas.height / s)) - y0, k = Math.max(1, Math.ceil(s - .001));
  if (w <= 0 || h <= 0) return;
  tmp = tmp || document.createElement("canvas"); if (tmp.width < w * k) tmp.width = w * k; if (tmp.height < h * k) tmp.height = h * k;
  const t = tmp.getContext("2d"); t.imageSmoothingEnabled = false; t.drawImage(src, x0, y0, w, h, 0, 0, w * k, h * k);
  c.imageSmoothingEnabled = true; c.imageSmoothingQuality = "high"; c.drawImage(tmp, 0, 0, w * k, h * k, (x0 - vx) * s, (y0 - vy) * s, w * s, h * s);
};
const PAL = ["#4f8ef7", "#f2a33a", "#43b581", "#e0609a", "#9b7bea", "#2bb7c4", "#d9c13b", "#e06a4a", "#7aa63c", "#b08968"];
NOVA_SHARE.hue = i => { // a color for the i-th player: ten picked by hand, then evenly spread ones
  if (i < PAL.length) return PAL[i];
  const h = i * 137.5 % 360, f = n => { const k = (n + h / 30) % 12; return Math.round(255 * (.62 - .24 * Math.max(-1, Math.min(k - 3, 9 - k, 1)))).toString(16).padStart(2, "0"); };
  return "#" + f(0) + f(8) + f(4);
};
NOVA_SHARE.lapse = function (o) {
  if (stop) stop();
  if (!document.getElementById("lapse-css")) { const s = el("style"); s.id = "lapse-css"; s.textContent = css; document.head.append(s); }
  const n = o.cells.length, back = document.activeElement, col = new Uint32Array(n);
  for (let i = 0; i < n; i++) col[i] = rgb(o.color(o.cells[i]));
  const box = el("div", "lapse"), p = el("div", "lp"), top = el("div", "lt"), h = el("h2", "", o.title), x = el("button", "", "Close"), cv = el("canvas"), ctl = el("div", "lc"), play = el("button", "play"), bar = el("input"), spd = el("button"), when = el("p", "lw");
  box.setAttribute("role", "dialog"); box.setAttribute("aria-modal", "true"); box.setAttribute("aria-label", o.title);
  bar.type = "range"; bar.min = 0; bar.max = 1000; bar.value = 0; bar.setAttribute("aria-label", "Position in the timelapse"); cv.setAttribute("role", "img"); cv.setAttribute("aria-label", "The board filling in");
  top.append(h); if (o.pick) { const s = el("select"); s.setAttribute("aria-label", "Which board"); for (const [v, t] of o.pick.list) { const q = el("option", "", t); q.value = v; q.selected = v === o.pick.now; s.append(q); } s.onchange = () => o.pick.go(s.value); top.append(s); }
  const race = !!(o.who && o.people.length > 1), view = el("div", "lv"), zb = el("div", "lz"), zi = el("button", "", "+"), zo = el("button", "", "−"), left = el("div"), right = el("div", "lr"), body = el("div", "lb" + (race ? "" : " solo")), list = el("div", "lq"), rest = el("p");
  zi.setAttribute("aria-label", "Zoom in"); zo.setAttribute("aria-label", "Zoom out"); zb.append(zo, zi); view.append(cv, zb); left.append(view, ctl, when);
  if (race) right.append(el("h3", "", `Who ${o.verb || "dug"} the most so far`), list, rest);
  body.append(left, right); top.append(x); ctl.append(play, bar, spd); p.append(top, body);
  if (o.legend && o.legend.length) { const g = el("p", "lg"); for (const [c, t] of o.legend) { const s = el("span"), i = el("i"); i.style.background = c; s.append(i, t); g.append(s); } (race ? right : left).append(g); }
  if (o.note) (race ? right : left).append(el("p", "", o.note));
  box.append(p); document.body.append(box);
  // base has one pixel per square and only its newest squares change, so even the hard map plays smoothly. The canvas you see is drawn from it, with tiles on top
  const c = cv.getContext("2d"), base = el("canvas"); base.width = o.w; base.height = o.h; const bc = base.getContext("2d"), img = bc.createImageData(o.w, o.h), px = new Uint32Array(img.data.buffer), empty = rgb(o.back);
  let at = 0, glow = 0, pos = 0, on = false, speed = 1, last = 0, raf = 0, dead = false;
  const LEN = Math.max(5000, Math.min(16000, 4000 + n * 4)), TAIL = Math.max(1, Math.round(n * .012));
  const full = new Uint8Array(o.w * o.h), cnt = new Uint32Array(race ? o.people.length : 1), flags = new Uint32Array(cnt.length);
  const clear = () => { full.fill(0); cnt.fill(0); flags.fill(0); px.fill(empty); for (const [i, k] of o.start || []) { px[i] = rgb(k); full[i] = 1; } at = glow = 0; };
  function draw(shine) {
    const to = Math.round(pos * n); if (to < at) clear();
    for (let i = glow; i < at; i++) px[o.cells[i]] = col[i]; // the last glow goes back to its color
    for (let i = at; i < to; i++) { const q = o.cells[i]; px[q] = col[i]; full[q] = 1; if (race) { const w = o.who(q); cnt[w]++; if (o.flag && o.flag(q)) flags[w]++; } }
    at = to; glow = shine && pos < 1 ? Math.max(0, to - TAIL) : to; for (let i = glow; i < to; i++) px[o.cells[i]] = lit(col[i]);
    bc.putImageData(img, 0, 0); show(); chart(!on);
    const t = to ? o.time(to - 1) : 0;
    when.textContent = `${to.toLocaleString()} of ${n.toLocaleString()} squares` + (!n ? "" : t ? " · " + new Date(t).toLocaleString([], { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" }) : to ? " · before recording started" : "");
  }
  // ----- the board you see: zoom with the wheel or the buttons, drag to move -----
  let z = 1, vx = 0, vy = 0, sprites = new Map(), spS = 0;
  const S = () => cv.width / o.w * z, fit = () => { const v = o.w / z; vx = Math.max(0, Math.min(o.w - v, vx)); vy = Math.max(0, Math.min(o.h - v, vy)); cv.style.touchAction = z > 1 ? "none" : "pan-y"; };
  const zoomTo = (q, mx, my) => { const top = Math.max(1, 30 * o.w / (cv.clientWidth || 300)), a = vx + mx * o.w / z, b = vy + my * o.h / z; z = Math.max(1, Math.min(top, q)); vx = a - mx * o.w / z; vy = b - my * o.h / z; fit(); show(); }; // mx, my: 0..1 across the canvas, that spot stays put
  function sprite(key, size) {
    let e = sprites.get(key); if (e) return e;
    e = el("canvas"); e.width = e.height = size; const q = e.getContext("2d"); if (key === "cover") o.cover(q, size); else o.sprite(q, key, size); sprites.set(key, e); return e;
  }
  function show() {
    const s = S(), W = cv.width; if (!W) return;
    c.fillStyle = o.back; c.fillRect(0, 0, W, W); NOVA_SHARE.crisp(c, base, vx, vy, s);
    const x0 = Math.floor(vx), y0 = Math.floor(vy), x1 = Math.min(o.w, Math.ceil(vx + W / s)), y1 = Math.min(o.h, Math.ceil(vy + W / s)), X = i => Math.round((i - vx) * s), Y = i => Math.round((i - vy) * s);
    if (s >= 9 && (o.sprite || o.cover)) { // big enough to see what's on each square
      const size = Math.ceil(s); if (size !== spS) { sprites.clear(); spS = size; }
      for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) { const i = y * o.w + x, k = full[i] ? o.glyph && o.glyph(i) : o.cover && "cover"; if (k) c.drawImage(sprite(k, size), X(x), Y(y)); }
    }
    c.fillStyle = o.grid || "#0b0d14"; // the lines between the squares, or every tenth one when the squares are tiny
    const step = s >= 3 ? 1 : 10, t = s >= 3 ? Math.max(1, Math.round(s * .07)) : 1; c.globalAlpha = s >= 3 ? Math.min(1, .3 + (s - 3) * .12) : .4;
    for (let x = Math.ceil(x0 / step) * step; x <= x1; x += step) c.fillRect(X(x), 0, t, W);
    for (let y = Math.ceil(y0 / step) * step; y <= y1; y += step) c.fillRect(0, Y(y), W, t);
    c.globalAlpha = 1;
  }
  const spot = e => { const b = cv.getBoundingClientRect(); return [(e.clientX - b.left) / b.width, (e.clientY - b.top) / b.height]; };
  zi.onclick = () => zoomTo(z * 1.6, .5, .5); zo.onclick = () => zoomTo(z / 1.6, .5, .5);
  view.addEventListener("wheel", e => { e.preventDefault(); e.stopPropagation(); zoomTo(z * Math.exp(-Math.max(-60, Math.min(60, e.deltaY)) * .004), ...spot(e)); }, { passive: false });
  const fing = new Map(); // one finger or the mouse drags, two fingers zoom
  cv.onpointerdown = e => { fing.set(e.pointerId, spot(e)); cv.setPointerCapture(e.pointerId); };
  cv.onpointermove = e => {
    const was = fing.get(e.pointerId); if (!was) return; const now = spot(e);
    if (fing.size === 2) { const o2 = [...fing].find(([id]) => id !== e.pointerId)[1], d0 = Math.hypot(was[0] - o2[0], was[1] - o2[1]) || .01, d1 = Math.hypot(now[0] - o2[0], now[1] - o2[1]) || .01; zoomTo(z * d1 / d0, (now[0] + o2[0]) / 2, (now[1] + o2[1]) / 2); }
    else if (z > 1) { vx -= (now[0] - was[0]) * o.w / z; vy -= (now[1] - was[1]) * o.h / z; fit(); show(); }
    fing.set(e.pointerId, now);
  };
  cv.onpointerup = cv.onpointercancel = e => fing.delete(e.pointerId);
  const size = () => { const w = Math.round(cv.clientWidth * Math.min(2, devicePixelRatio || 1)); if (w && w !== cv.width) { cv.width = cv.height = w; show(); } };
  const eye = new ResizeObserver(size); eye.observe(cv);
  // ----- who has the most right now: rows trade places as the board fills -----
  const rows = new Map(), LIM = innerWidth <= 820 ? 5 : 8, high = innerWidth <= 820 ? 30 : 38, vis = Math.min(LIM, Math.max(1, o.people ? o.people.length - 1 : 1)); let charted = 0;
  list.style.setProperty("--n", vis);
  function chart(now) {
    if (!race || (!now && performance.now() - charted < 110)) return; charted = performance.now();
    const best = []; for (let w = 1; w < cnt.length; w++) if (cnt[w]) best.push(w);
    best.sort((a, b) => cnt[b] - cnt[a] || a - b); best.length = Math.min(best.length, LIM);
    for (const [w, e] of rows) if (!best.includes(w)) e.row.style.opacity = 0;
    best.forEach((w, i) => {
      let e = rows.get(w);
      if (!e) { const row = el("div", "li"), nm = el("b", "", o.people[w].name || "…"), v = el("span"), b = el("i"); b.style.background = o.people[w].color; b.style.transform = "scaleX(0)"; row.style.transform = `translateY(${vis * high}px)`; row.append(nm, v, b); list.append(row); rows.set(w, e = { row, v, b }); row.offsetWidth; if (!o.people[w].name) Promise.resolve(o.name(w)).then(n => { nm.textContent = o.people[w].name = n; }, () => { nm.textContent = "player"; }); }
      e.row.style.opacity = 1; e.row.style.transform = `translateY(${i * high}px)`; e.b.style.transform = `scaleX(${Math.max(.004, cnt[w] / cnt[best[0]])})`;
      e.v.textContent = cnt[w].toLocaleString() + (flags[w] ? ` · 🚩${flags[w].toLocaleString()}` : "");
    });
    rest.textContent = cnt[0] ? `${cnt[0].toLocaleString()} more squares: nobody noted down who` : "";
  }
  const label = () => { play.textContent = on ? "Pause" : pos >= 1 ? "Replay" : "Play"; spd.textContent = speed + "×"; spd.setAttribute("aria-label", `Speed ${speed} times. Change`); };
  function tick(t) { if (dead || !on) return; pos = Math.min(1, pos + (last ? Math.min(100, t - last) : 0) / LEN * speed); last = t; bar.value = Math.round(pos * 1000); if (pos >= 1) on = false; draw(on && !calm.matches); label(); if (on) raf = requestAnimationFrame(tick); }
  const run = v => { if (v && pos >= 1) pos = 0; on = v && n > 0; last = 0; cancelAnimationFrame(raf); label(); if (on) raf = requestAnimationFrame(tick); };
  play.onclick = () => run(!on); play.disabled = !n;
  bar.oninput = () => { run(false); pos = bar.value / 1000; draw(false); label(); };
  spd.onclick = () => { speed = speed === 1 ? 2 : speed === 2 ? 4 : speed === 4 ? .5 : 1; label(); };
  const key = e => { if (e.key === "Escape") { e.stopImmediatePropagation(); shut(); } else if (e.key === "Tab") { const f = [...box.querySelectorAll("button:not(:disabled),select,input")], i = f.indexOf(document.activeElement), j = e.shiftKey ? (i <= 0 ? f.length - 1 : i - 1) : i === f.length - 1 || i < 0 ? 0 : i + 1; e.preventDefault(); f[j].focus(); } else e.stopPropagation(); }; // keys stay in here, not in the game behind
  const shut = () => { if (dead) return; dead = true; cancelAnimationFrame(raf); eye.disconnect(); removeEventListener("keydown", key, true); box.remove(); stop = null; if (back && back.isConnected) back.focus({ preventScroll: true }); };
  stop = shut; x.onclick = shut; box.addEventListener("pointerdown", e => { e.stopPropagation(); if (e.target === box) shut(); }); addEventListener("keydown", key, true);
  size(); clear(); draw(false); label(); play.focus({ preventScroll: true });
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
