// How a Skyhook player looks: the choices, the drawing and the editor. Used by skyhook.html (matches) and index.html (the Locker).
// A look is a short text: one letter or digit per choice in FIELDS order, then the two-digit shirt number. Your two players are two looks in a row.
// Saves and matches hold these texts, so only ever add choices at the END of a list, and fields only together with a new text length.
(function () {
"use strict";
const INK = "#1b1626", TEAM = "team";
const COLS = [["Team color", TEAM], ["White", "#f8fafc"], ["Black", "#22242c"], ["Red", "#e23b3b"], ["Orange", "#f5872a"], ["Yellow", "#ffd23f"], ["Green", "#2fa866"], ["Teal", "#19b5b0"], ["Blue", "#3479e8"], ["Purple", "#8a4fe0"], ["Pink", "#f065a6"], ["Gray", "#8b93a5"], ["Brown", "#7c4a2a"]];
// key, label, page of the editor, choices [name, color?, wins needed?]
const FIELDS = [
  ["skin", "Skin", 0, [["Porcelain", "#fbe0c8"], ["Fair", "#f2c79c"], ["Warm", "#e3ab7a"], ["Honey", "#c98f62"], ["Tan", "#b0754a"], ["Bronze", "#8a5636"], ["Umber", "#6f4229"], ["Deep", "#5d3a27"], ["Ebony", "#432919"], ["Rose", "#f0b7a4"]]],
  ["hair", "Hair", 0, [["Flat top"], ["Side part"], ["Bun"], ["Curls"], ["Bald"], ["Buzz cut"], ["Mohawk"], ["Locs"], ["Long"], ["Ponytail"], ["Spikes"], ["Braids"], ["Big afro"], ["Bob"], ["Two buns"], ["Mullet"]]],
  ["hcol", "Hair color", 0, [["Black", "#1c1410"], ["Dark brown", "#3b2417"], ["Brown", "#6b4226"], ["Auburn", "#a4502a"], ["Ginger", "#d9732e"], ["Blond", "#e8bf62"], ["Platinum", "#f2ead4"], ["Gray", "#9aa0ab"], ["Red", "#d6283a"], ["Pink", "#f571b0"], ["Purple", "#8b4fe0"], ["Blue", "#2f74e8"], ["Teal", "#17b8a6"], ["Green", "#4fae4c"]]],
  ["face", "Beard", 0, [["None"], ["Stubble"], ["Goatee"], ["Full beard"], ["Mustache"]]],
  ["eyes", "Eyewear", 1, [["None"], ["Glasses"], ["Goggles"], ["Shades"], ["Eye patch"]]],
  ["hat", "Headwear", 1, [["None"], ["Headband"], ["Cap"], ["Backwards cap"], ["Beanie"], ["Bucket hat"], ["Thin band"], ["Headphones"], ["Party hat", 0, 10], ["Crown", 0, 40], ["Halo", 0, 90]]],
  ["hatc", "Headwear color", 1, COLS],
  ["top", "Jersey", 2, [["Plain"], ["Chest stripe"], ["Pinstripes"], ["Sash"], ["Split"], ["Side panels"], ["Hoops"], ["Bolt"], ["Stars"]]],
  ["shorts", "Shorts", 2, [["Team color"], ["Black"], ["White"], ["Trim color"]]],
  ["arm", "Arms", 2, [["Bare"], ["Wristbands"], ["Arm sleeve"], ["Elbow pads"], ["Undershirt"]]],
  ["armc", "Arm color", 2, COLS],
  ["sock", "Socks", 3, [["Short"], ["High"], ["Striped"], ["Tights"]]],
  ["shoe", "Shoes", 3, COLS],
];
const PAGES = ["Face & hair", "Headwear", "Jersey & arms", "Shoes"], LEN = FIELDS.length + 2;
const START = ["500001000000004", "113001000000011"].map(x => x.padEnd(LEN, "0")), MATE = ["320001000000007", "731201010000030"]; // MATE: the bots' faces
const parseCache = {};
function parse(text, i = 0) { // anything odd in it becomes the first choice
  const t = typeof text === "string" && text.length === LEN * 2 ? text.slice(i * LEN, (i + 1) * LEN) : typeof text === "string" && text.length === LEN ? text : i ? START[1] : START[0];
  if (parseCache[t]) return parseCache[t];
  const o = {}; FIELDS.forEach(([k, , , list], n) => { const v = parseInt(t[n], 36); o[k] = list[v] ? v : 0; });
  const no = t.slice(FIELDS.length); o.no = /^\d\d$/.test(no) ? no : "00"; return parseCache[t] = o;
}
const write = o => FIELDS.map(([k]) => o[k].toString(36)).join("") + o.no;
const both = text => write(parse(text, 0)) + write(parse(text, 1)); // always a well-formed text
const bot = n => [MATE[0], MATE[1], START[0], START[1]][n & 3];
const pickCol = (k, v) => FIELDS.find(f => f[0] === k)[3][v][1];

function rr(c, x, y, w, h, r) { c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); }
function poly(c, col, ...p) { c.fillStyle = col; c.beginPath(); for (let i = 0; i < p.length; i += 2) c.lineTo(p[i], p[i + 1]); c.closePath(); c.fill(); }
function disc(c, col, x, y, r, ry) { c.fillStyle = col; c.beginPath(); c.ellipse(x, y, r, ry || r, 0, 0, 7); c.fill(); }
const limb = (c, col, w, ...p) => { const go = () => { c.beginPath(); c.moveTo(p[0], p[1]); if (p.length > 4) c.quadraticCurveTo(p[2], p[3], p[4], p[5]); else c.lineTo(p[2], p[3]); c.stroke(); }; c.strokeStyle = INK; c.lineWidth = w + 5; go(); c.strokeStyle = col; c.lineWidth = w; go(); };
const bez = (p, t) => { const u = 1 - t; return [u * u * p[0] + 2 * u * t * p[2] + t * t * p[4], u * u * p[1] + 2 * u * t * p[3] + t * t * p[5]]; };
function strip(c, col, w, p, a, b) { c.strokeStyle = col; c.lineWidth = w; c.lineCap = "butt"; c.beginPath(); for (let i = 0; i <= 6; i++) c.lineTo(...bez(p, a + (b - a) * i / 6)); c.stroke(); c.lineCap = "round"; } // part of an arm in another color
function armWear(c, L, col, z, p) {
  if (L.arm === 1) strip(c, col, 13 * z, p, .8, .94); else if (L.arm === 2) strip(c, col, 11 * z, p, .3, .92); else if (L.arm === 3) strip(c, col, 14 * z, p, .42, .64); else if (L.arm === 4) strip(c, col, 11 * z, p, 0, .5);
}
const CURLS = [[-17, -27], [-15, -37], [-6, -43], [5, -43], [14, -38], [17, -28]], AFRO = [[-22, -20], [-24, -32], [-17, -44], [-5, -51], [8, -50], [19, -42], [24, -30], [21, -19]];
function blobs(c, col, list, r) { for (const [x, y] of list) disc(c, col, x, y, r); }
// the head, with its chin at 0,0 looking toward dir. o: { ex, ey (where the eyes look), shut, open (mouth) }
function head(c, L, dir, team, o) {
  const skin = pickCol("skin", L.skin), hair = pickCol("hcol", L.hcol), h = L.hair, hatc = L.hatc ? COLS[L.hatc][1] : team.band, hat = L.hat, tall = hat < 2 || hat === 6 || hat > 6; // hats squash tall hair
  // behind the head
  if (h === 2 && tall) { disc(c, INK, -dir * 9, -42, 10.5); disc(c, hair, -dir * 9, -42, 8); }
  if (h === 14) for (const x of [-14, 14]) { disc(c, INK, x, -38, 10); disc(c, hair, x, -38, 7.6); }
  if (h === 3) blobs(c, INK, CURLS, 10.5); if (h === 12) { blobs(c, INK, AFRO, 13); }
  if (h === 8 || h === 13 || h === 7 || h === 11) { const low = h === 8 ? 12 : h === 13 ? 1 : 9; c.fillStyle = INK; rr(c, -22.5, -38, 45, 38 + low, 13); c.fill(); c.fillStyle = hair; rr(c, -20, -36, 40, 33.5 + low, 11); c.fill();
    if (h === 7 || h === 11) { c.strokeStyle = INK; c.lineWidth = 1.8; for (const x of [-13, -6.5, 6.5, 13]) { c.beginPath(); c.moveTo(x, -20); c.lineTo(x, low - 3); c.stroke(); } if (h === 11) { c.fillStyle = "#ffd23f"; for (const x of [-16.5, 16.5]) c.fillRect(x - 3, low - 9, 6, 3); } } }
  if (h === 9) { c.fillStyle = INK; c.beginPath(); c.ellipse(-dir * 23, -21, 9.5, 17, dir * .35, 0, 7); c.fill(); c.fillStyle = hair; c.beginPath(); c.ellipse(-dir * 23, -21, 7, 14.4, dir * .35, 0, 7); c.fill(); }
  if (h === 15) { c.fillStyle = INK; rr(c, dir > 0 ? -25 : -2, -32, 27, 39, 8); c.fill(); c.fillStyle = hair; rr(c, dir > 0 ? -22.5 : .5, -30, 22, 34.5, 6); c.fill(); }
  if (hat === 10) { c.strokeStyle = INK; c.lineWidth = 7; c.beginPath(); c.ellipse(0, -58, 17, 5.5, 0, 0, 7); c.stroke(); c.strokeStyle = "#ffe14d"; c.lineWidth = 3.6; c.stroke(); }
  // the head itself
  c.fillStyle = INK; rr(c, -19.5, -39, 39, 39, 15); c.fill(); disc(c, INK, -dir * 17, -17, 7); c.fillStyle = skin; rr(c, -17, -36.5, 34, 34, 13); c.fill(); disc(c, skin, -dir * 16.5, -17, 4.6);
  c.save(); rr(c, -17, -36.5, 34, 34, 13); c.clip();
  if (L.face === 1) { c.fillStyle = hair; c.globalAlpha = .28; c.fillRect(-17, -11, 34, 10); c.globalAlpha = 1; }
  if (L.face === 3) { c.fillStyle = hair; c.beginPath(); c.moveTo(-17, -19); c.quadraticCurveTo(-13, -9, dir * 5, -10); c.quadraticCurveTo(13, -9, 17, -19); c.lineTo(17, 0); c.lineTo(-17, 0); c.fill(); }
  if (L.face === 2) { c.fillStyle = hair; rr(c, dir * 5 - 6, -9.5, 12, 9, 4); c.fill(); }
  c.fillStyle = "#00000022"; c.fillRect(dir > 0 ? -17 : 9, -37, 8, 35);
  if (h !== 4) { c.fillStyle = hair;
    if (h === 5) { c.globalAlpha = .75; c.fillRect(-17, -37, 34, 8); c.globalAlpha = 1; }
    else if (h === 6) { c.globalAlpha = .4; c.fillRect(-17, -37, 34, 8); c.globalAlpha = 1; c.fillRect(-5, -37, 10, 11); }
    else if (h === 1) { c.beginPath(); c.moveTo(-17, -25); c.quadraticCurveTo(0, -31, 17, -28); c.lineTo(17, -38); c.lineTo(-17, -38); c.fill(); }
    else if (h === 8 || h === 13) { c.beginPath(); c.moveTo(-17, -18); c.quadraticCurveTo(-dir * 4, -34, dir * 17, -24); c.lineTo(17, -38); c.lineTo(-17, -38); c.fill(); c.fillRect(-17, -37, 34, 8); }
    else c.fillRect(-17, -37, 34, 10); }
  if (hat === 1 || hat === 6) { c.fillStyle = hatc; const w = hat === 1 ? 6.5 : 3; c.fillRect(-17, -29, 34, w); if (hat === 1) { c.fillStyle = "#ffffff38"; c.fillRect(-17, -29, 34, 2); } }
  c.restore();
  // hair on top
  if (tall) {
    if (h === 0) { c.fillStyle = INK; rr(c, -18.5, -51, 37, 17, 5); c.fill(); c.fillStyle = hair; rr(c, -16, -48.5, 32, 16, 3.5); c.fill(); }
    if (h === 1) { c.fillStyle = hair; c.beginPath(); c.moveTo(-dir * 17, -34); c.lineTo(dir * 20, -45); c.lineTo(dir * 15, -31); c.fill(); }
    if (h === 6) { poly(c, INK, -7, -34, -9, -52, -2, -47, 1, -56, 5, -47, 10, -51, 8, -34); poly(c, hair, -5, -34, -6.3, -47, -1.5, -43, 1, -50, 4, -43, 7.3, -46, 6, -34); }
    if (h === 10) { poly(c, INK, -20, -28, -25, -42, -14, -39, -12, -53, -3, -42, 4, -56, 9, -42, 20, -49, 18, -28); poly(c, hair, -17, -30, -20, -38, -11, -35, -9.5, -46, -2.5, -37, 3.6, -48, 8, -37, 16, -42, 15, -30); }
  }
  if (h === 3) blobs(c, hair, CURLS, 8.2); if (h === 12) blobs(c, hair, AFRO, 10.6);
  // hats
  const dome = (y, col) => { c.fillStyle = INK; c.beginPath(); c.moveTo(-20.5, y); c.bezierCurveTo(-21, -56, 21, -56, 20.5, y); c.closePath(); c.fill(); c.fillStyle = col; c.beginPath(); c.moveTo(-18, y - 2.2); c.bezierCurveTo(-18, -52.5, 18, -52.5, 18, y - 2.2); c.closePath(); c.fill(); };
  if (hat === 2 || hat === 3) { const f = hat === 2 ? dir : -dir; dome(-26, hatc); c.fillStyle = INK; rr(c, f > 0 ? 7 : -34, -32, 27, 9, 4); c.fill(); c.fillStyle = hatc; rr(c, f > 0 ? 9 : -31.6, -30, 22.6, 4.8, 2.4); c.fill(); c.fillStyle = "#00000026"; rr(c, f > 0 ? 9 : -31.6, -27.6, 22.6, 2.4, 1.2); c.fill(); disc(c, INK, 0, -48.5, 2.6); }
  if (hat === 4) { dome(-25, hatc); disc(c, INK, 0, -51, 7.4); disc(c, "#fff", 0, -51, 5); c.fillStyle = INK; rr(c, -21, -33, 42, 11, 4); c.fill(); c.fillStyle = hatc; rr(c, -18.8, -30.8, 37.6, 6.6, 2.6); c.fill(); c.fillStyle = "#ffffff40"; for (let x = -16; x < 17; x += 5.4) c.fillRect(x, -30.8, 2, 6.6); }
  if (hat === 5) { poly(c, INK, -28, -21, -18, -49, 18, -49, 28, -21); poly(c, hatc, -24.4, -23.4, -16.2, -46.6, 16.2, -46.6, 24.4, -23.4); poly(c, "#00000030", -24.4, -23.4, -21.4, -31, 21.4, -31, 24.4, -23.4); }
  if (hat === 7) { c.strokeStyle = INK; c.lineWidth = 8; c.beginPath(); c.arc(0, -22, 22, Math.PI * 1.05, -.05 * Math.PI); c.stroke(); c.strokeStyle = hatc; c.lineWidth = 3.4; c.stroke(); disc(c, INK, -dir * 18, -17, 9.5, 11); disc(c, hatc, -dir * 18, -17, 6.8, 8.4); disc(c, INK, -dir * 18, -17, 3); }
  if (hat === 8) { poly(c, INK, -15, -35, 1, -69, 15, -35); poly(c, hatc, -11, -37.5, 1, -62, 11.4, -37.5); disc(c, INK, 1, -66, 6); disc(c, "#ffe14d", 1, -66, 3.7); disc(c, "#fff", -3, -43, 2.4); disc(c, "#fff", 4, -48, 2.2); }
  if (hat === 9) { poly(c, INK, -20, -30, -23, -56, -10, -46, 0, -60, 10, -46, 23, -56, 20, -30); poly(c, "#ffcf3a", -17.4, -32.6, -19.4, -50, -9.6, -42, 0, -54, 9.6, -42, 19.4, -50, 17.4, -32.6); for (const [x, k] of [[-10, "#e23b3b"], [0, "#3479e8"], [10, "#e23b3b"]]) disc(c, k, x, -37, 2.5); }
  // face
  for (const e of [-6.5, 6.5]) { const cx = e + dir * 4.5; if (o.shut) { c.fillStyle = INK; c.fillRect(cx - 4, -15, 8, 2); } else { disc(c, "#fff", cx, -15, 4.7, 5.4); disc(c, INK, cx + o.ex, -15 + o.ey, 2.5, 2.8); } }
  const gx = dir * 4.5;
  if (L.eyes === 1 || L.eyes === 2) { c.strokeStyle = L.eyes === 1 ? INK : hatc === "#22242c" ? "#f8fafc" : INK; c.lineWidth = L.eyes === 1 ? 2.2 : 3.4; for (const e of [-6.6, 6.6]) { rr(c, gx + e - 6, -21.5, 12, 12.5, L.eyes === 1 ? 6 : 4); c.stroke(); } c.beginPath(); c.moveTo(gx - dir * 12.5, -16); c.lineTo(-dir * 17, -17); c.stroke(); if (L.eyes === 2) { c.fillStyle = "#8fe3ff55"; for (const e of [-6.6, 6.6]) { rr(c, gx + e - 5, -20.5, 10, 10.5, 3); c.fill(); } } }
  if (L.eyes === 3) { c.fillStyle = INK; rr(c, gx - 13.5, -21, 27, 5, 2); c.fill(); for (const e of [-6.6, 6.6]) { rr(c, gx + e - 6.2, -21, 12.4, 11.5, 4); c.fill(); } c.fillStyle = "#ffffff55"; poly(c, "#ffffff50", gx - 10, -19, gx - 6, -19, gx - 9, -12, gx - 12, -12); c.fillRect(-dir * 17 - (dir > 0 ? 0 : 6), -18.5, 6, 0); }
  if (L.eyes === 4) { c.strokeStyle = INK; c.lineWidth = 2.4; c.beginPath(); c.moveTo(-17, -26); c.lineTo(17, -13); c.stroke(); disc(c, INK, gx + dir * 6.5, -15.5, 6.6, 6.8); }
  if (L.face === 4 || L.face === 3) { c.fillStyle = hair; c.beginPath(); c.moveTo(dir * 5 - 8, -6); c.quadraticCurveTo(dir * 5 - 4, -11.5, dir * 5, -9); c.quadraticCurveTo(dir * 5 + 4, -11.5, dir * 5 + 8, -6); c.quadraticCurveTo(dir * 5, -8, dir * 5 - 8, -6); c.fill(); }
  c.strokeStyle = L.face === 3 && L.hcol < 3 ? "#f7d9c4" : INK; c.lineWidth = 2.3; if (o.open) disc(c, "#5c1f24", dir * 5, -5.5, 3.8, 3); else { c.beginPath(); c.moveTo(dir * 1, -5.8); c.quadraticCurveTo(dir * 5, -4, dir * 9, -6.4); c.stroke(); }
}
// the whole player. team = { col, trim, band }, q = { x, y (feet), a lean, z size, sq squash, ar arm 0..1, dir, air, vx, fl (free arm), hd head size, sx, sy, gx, gy (shoulder and hand), ex, ey, shut }
function draw(c, L, team, q) {
  const skin = pickCol("skin", L.skin), { x, y, a, z, dir, air } = q, k = 1 - q.sq * .22, armc = L.armc ? COLS[L.armc][1] : team.band, shoe = L.shoe ? COLS[L.shoe][1] : team.band, sockc = "#fff";
  const pants = [team.col, "#22242c", "#f8fafc", team.trim][L.shorts], pantsTrim = L.shorts === 0 ? team.trim : team.col;
  c.lineJoin = c.lineCap = "round";
  c.save(); c.translate(x, y); c.rotate(a); c.scale(z, z);
  const sy = -74 * k, hip = -36 * k, tr = Math.max(-15, Math.min(15, q.vx * 1.5)), fl = q.fl;
  const fa = [-dir * 13, sy + 2, -dir * (22 + 6 * Math.sin(fl)), sy + 18 - 10 * fl, -dir * (20 + 12 * Math.sin(Math.min(1.57, fl))), sy + 34 - 24 * fl]; limb(c, skin, 9, ...fa); armWear(c, L, armc, .95, fa); // free arm
  for (const j of [-1, 1]) { // legs: straight on the ground, trailing in the air
    const fx = j * 9 + (air ? -tr + j * 5 : 0), fy = air ? -1 - (j === dir ? 5 : 0) : -5, kx = (j * 8 + fx) / 2 + dir * (3 + q.sq * 13 + (air ? 5 : 0)), leg = [j * 8, hip, kx, (hip + fy) / 2, fx, fy - 4];
    limb(c, L.sock === 3 ? "#22242c" : skin, 9, ...leg); limb(c, sockc, 9, fx, fy - 9, fx, fy - 5);
    if (L.sock === 1 || L.sock === 2) { strip(c, sockc, 9.4, leg, .5, 1); if (L.sock === 2) { strip(c, team.col, 9.4, leg, .56, .64); strip(c, team.col, 9.4, leg, .7, .78); } }
    const s0 = fx - 9 + dir * 4; c.fillStyle = INK; rr(c, s0 - 2, fy - 8, 22, 13, 5); c.fill(); c.fillStyle = shoe; rr(c, s0, fy - 6, 18, 6, 3); c.fill(); c.fillStyle = "#fff"; c.fillRect(s0, fy, 18, 3); c.fillStyle = "#ffffff66"; c.fillRect(s0 + (dir > 0 ? 9 : 5), fy - 5, 4, 2);
  }
  c.fillStyle = INK; rr(c, -19, hip - 9, 38, 23, 6); c.fill(); c.fillStyle = pants; rr(c, -16.5, hip - 7, 33, 18, 4); c.fill(); c.fillStyle = "#0000002e"; c.fillRect(-16.5, hip + 4, 33, 7); c.fillStyle = INK; c.fillRect(-1.2, hip + 3, 2.4, 9); c.fillStyle = pantsTrim; c.fillRect(dir * -16.5 - (dir < 0 ? 4 : 0), hip - 7, 4, 18); // shorts
  const top = sy - 9, h = hip - top - 1; // jersey
  c.fillStyle = INK; rr(c, -21, top - 2.5, 42, h + 5, 11); c.fill(); c.fillStyle = team.col; rr(c, -18.5, top, 37, h, 9); c.fill();
  c.save(); rr(c, -18.5, top, 37, h, 9); c.clip(); c.fillStyle = team.trim;
  const p = L.top;
  if (p === 1) { c.globalAlpha = .4; c.fillRect(-19, top + h * .28, 38, h * .42); c.globalAlpha = 1; c.fillRect(-19, top + h * .28 - 3, 38, 2.4); c.fillRect(-19, top + h * .7 + 1, 38, 2.4); }
  if (p === 2) { c.globalAlpha = .55; for (let i = -16; i < 19; i += 5.5) c.fillRect(i, top, 1.3, h); c.globalAlpha = 1; }
  if (p === 3) { c.globalAlpha = .5; poly(c, team.trim, -19, top - 2, -7, top - 2, 19, top + h * .8, 19, top + h + 6, 13, top + h + 6, -19, top + 12); c.globalAlpha = 1; }
  if (p === 4) { c.globalAlpha = .5; c.fillRect(dir > 0 ? 0 : -19, top, 19, h); c.globalAlpha = 1; }
  if (p === 5) { poly(c, team.trim, -19, top + 8, -11, top + h, -19, top + h); poly(c, team.trim, 19, top + 8, 11, top + h, 19, top + h); }
  if (p === 6) { c.globalAlpha = .45; for (let i = 0; i < 4; i++) c.fillRect(-19, top + 5 + i * h / 4, 38, h / 8); c.globalAlpha = 1; }
  if (p === 7) { c.globalAlpha = .5; poly(c, team.trim, 6, top - 2, -14, top + h * .56, -3, top + h * .52, -9, top + h + 3, 15, top + h * .38, 3, top + h * .42, 14, top - 2); c.globalAlpha = 1; }
  if (p === 8) { c.globalAlpha = .75; for (const [sx, s2, r] of [[-12, 9, 4], [12, 12, 3], [-13, h - 10, 3], [13, h - 12, 4], [0, h - 3, 2.6]]) { c.beginPath(); for (let i = 0; i < 10; i++) { const R = i % 2 ? r * .42 : r, t = i * .6283 - 1.571; c.lineTo(sx + Math.cos(t) * R, top + s2 + Math.sin(t) * R); } c.fill(); } c.globalAlpha = 1; }
  c.fillStyle = "#0000002b"; c.fillRect(dir > 0 ? -18.5 : 9, top, 9.5, h); if (p !== 6) { c.fillStyle = team.trim; c.fillRect(-18.5, top + h - 6, 37, 3.5); } c.restore();
  c.fillStyle = L.arm === 4 ? armc : skin; c.beginPath(); c.moveTo(-8, top - 1); c.quadraticCurveTo(0, top + 11, 8, top - 1); c.fill(); c.strokeStyle = team.trim; c.lineWidth = 2.6; c.beginPath(); c.moveTo(-8.5, top); c.quadraticCurveTo(0, top + 12, 8.5, top); c.stroke();
  c.font = 'italic 800 21px "Barlow Condensed","Arial Narrow",sans-serif'; c.textAlign = "center"; c.textBaseline = "alphabetic"; const no = String(+L.no); if (p) { c.strokeStyle = team.col; c.lineWidth = 4; c.strokeText(no, -1, top + h * .5 + 11); } c.fillStyle = team.trim; c.fillText(no, -1, top + h * .5 + 11);
  c.translate(dir * 2, top + 2); c.rotate(-a * .35); c.scale(q.hd, q.hd); head(c, L, dir, team, { ex: q.ex, ey: q.ey, shut: q.shut, open: q.ar > .5 });
  c.restore();
  const bend = .2 * dir * (1 - q.ar * .7), mx = (q.sx + q.gx) / 2 - (q.gy - q.sy) * bend, my = (q.sy + q.gy) / 2 + (q.gx - q.sx) * bend, arm = [q.sx, q.sy, mx, my, q.gx, q.gy]; // the shooting arm
  limb(c, skin, 10 * z, ...arm); armWear(c, L, armc, z, arm); limb(c, team.col, 13 * z, q.sx, q.sy, q.sx + (mx - q.sx) * .42, q.sy + (my - q.sy) * .42);
  disc(c, INK, q.gx, q.gy, 9.8 * z); disc(c, skin, q.gx, q.gy, 7.4 * z);
}
// a standing player for the editor and the home page: s = size, ar = how far the arm is up
function pose(c, L, team, x, y, s, o = {}) {
  const a = o.a || 0, dir = o.dir || 1, ar = o.ar == null ? 0 : o.ar, ux = Math.sin(a), uy = -Math.cos(a), sx = x + ux * 74 * s, sy = y + uy * 74 * s, th = a + dir * (2.55 - 2.6 * ar);
  draw(c, L, team, { x, y, a, z: s, sq: 0, ar, dir, air: !!o.air, vx: 0, fl: o.fl == null ? .25 : o.fl, hd: 1, sx, sy, gx: sx + Math.sin(th) * 50 * s, gy: sy - Math.cos(th) * 50 * s, ex: dir * 1.4, ey: 0, shut: !!o.shut });
}

// ===== the editor =====
const CSS = `.skl{display:grid;grid-template-columns:minmax(190px,250px) 1fr;gap:14px;align-items:start;text-align:left}
.skl-l{position:sticky;top:8px}
.skl-cv{width:100%;aspect-ratio:5/6;display:block;border-radius:6px;background:linear-gradient(#36406b 0 72%,#c98a4f 72% 73%,#b87a41 73%)}
.skl-row{display:flex;flex-wrap:wrap;gap:6px;margin:8px 0}.skl-row>button{flex:1 1 auto}
.skl h4{margin:12px 0 6px;font-size:16px;display:flex;justify-content:space-between;gap:8px}.skl h4 span{font-weight:400;opacity:.8}
.skl-g{display:flex;flex-wrap:wrap;gap:6px}
.skl .skl-g button{width:62px;height:62px;padding:0;position:relative;overflow:hidden;display:grid;place-items:center}
.skl .skl-g button.c{width:40px;height:40px}.skl .skl-g button.c i{width:100%;height:100%;display:block}
.skl .skl-g button canvas{width:62px;height:62px;display:block}
.skl .skl-g button.on{outline:3px solid #ffb400;outline-offset:1px;background:transparent}
.skl .skl-g button:disabled canvas{opacity:.3}.skl .skl-g button small{position:absolute;left:0;right:0;bottom:2px;font-size:12px;font-weight:700}
.skl-no{display:flex;align-items:center;gap:6px}.skl-no output{min-width:52px;text-align:center;font:italic 800 30px/1 "Barlow Condensed","Arial Narrow",sans-serif}
@media (max-width:620px){.skl{grid-template-columns:1fr}.skl-l{display:grid;grid-template-columns:130px 1fr;gap:10px;position:static}.skl-l .skl-row{align-content:start}}`;
// o: { get() -> text, set(text), kit: () => [name, color, trim], wins: number }
function editor(box, o) {
  if (!document.getElementById("skl-css")) { const s = document.createElement("style"); s.id = "skl-css"; s.textContent = CSS; document.head.append(s); }
  const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }, calm = matchMedia("(prefers-reduced-motion:reduce)");
  let who = 0, page = 0; const looks = [0, 1].map(i => ({ ...parse(o.get(), i) }));
  const team = () => { const k = o.kit(); return { col: k[1], trim: k[2], band: k[2] }; }, save = () => { o.set(looks.map(write).join("")); paint(); };
  const root = el("div", "skl"), left = el("div", "skl-l"), cv = el("canvas", "skl-cv"), side = el("div"), right = el("div"); cv.width = 500; cv.height = 600; cv.setAttribute("role", "img"); cv.setAttribute("aria-label", "Your player");
  const c = cv.getContext("2d");
  function big(t) { c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, 500, 600); const w = calm.matches ? 0 : t / 1000, me = looks[who], up = (Math.sin(w * 1.1) + 1) / 2; c.fillStyle = "#0004"; c.beginPath(); c.ellipse(250, 520, 100, 16, 0, 0, 7); c.fill(); pose(c, me, team(), 250, 512, 3, { a: Math.sin(w * 1.7) * .12, ar: calm.matches ? .1 : up * up * .85, shut: w % 3.7 > 3.58, fl: .3 + Math.sin(w * 1.7) * .15 }); }
  (function loop(t) { if (!root.isConnected && t > 500 && loop.on) return; if (root.isConnected) loop.on = true; big(t); if (!calm.matches) requestAnimationFrame(loop); })(0);
  function chip(f, v) { // a small picture of you with this choice
    const [k, , pg, list] = f, [name, col, need] = list[v], me = looks[who], b = el("button"), lock = need && o.wins < need; b.type = "button"; b.title = name; b.setAttribute("aria-label", name + (lock ? `, needs ${need} wins` : "")); b.setAttribute("aria-pressed", me[k] === v); if (me[k] === v) b.classList.add("on");
    if (col) { b.classList.add("c"); const i = el("i"); i.style.background = col === TEAM ? `linear-gradient(135deg,${team().band} 50%,${team().col} 50%)` : col; b.append(i); }
    else { const m = el("canvas"), x = m.getContext("2d"), L = { ...me, [k]: v }; m.width = m.height = 124; if (pg < 2) { x.translate(62, 106); x.scale(1.62, 1.62); if (k === "hat" && v > 7) { x.translate(0, 4); x.scale(.86, .86); } head(x, L, 1, team(), { ex: 1, ey: 0, shut: false, open: false }); } else if (pg === 2) pose(x, L, team(), k === "arm" ? 50 : 66, k === "shorts" ? 124 : 172, k === "shorts" ? 1.7 : k === "arm" ? 1.55 : 1.8, { ar: k === "arm" ? .3 : 1 }); else pose(x, L, team(), 62, 112, 2.6, {}); b.append(m); if (lock) { b.disabled = true; b.append(el("small", "", need + " wins")); } }
    b.onclick = () => { me[k] = v; save(); }; return b;
  }
  function paint() {
    const act = document.activeElement, was = act && right.contains(act) ? act.getAttribute("aria-label") : ""; // keep the keyboard where it was
    if (calm.matches) big(0);
    side.replaceChildren(row(["Player 1", "Player 2"], who, i => { who = i; paint(); }), (() => { const r = el("div", "skl-row"), b = el("button", "", "🎲 Surprise me"), d = el("button", "", "Copy to the other one"); b.type = d.type = "button"; b.onclick = () => { const me = looks[who]; for (const [k, , , list] of FIELDS) { let v; do v = Math.floor(Math.random() * list.length); while (list[v][2] > o.wins); me[k] = v; } if (Math.random() < .5) me.hat = 0; if (Math.random() < .6) me.eyes = 0; if (Math.random() < .5) me.face = 0; me.no = String(Math.floor(Math.random() * 100)).padStart(2, "0"); save(); }; d.onclick = () => { looks[1 - who] = { ...looks[who] }; save(); }; r.append(b, d); return r; })());
    const out = [row(PAGES, page, i => { page = i; paint(); })];
    for (const f of FIELDS) if (f[2] === page) { if (f[0] === "hatc" && [0, 9, 10].includes(looks[who].hat) || f[0] === "armc" && !looks[who].arm || f[0] === "hcol" && looks[who].hair === 4 && !looks[who].face) continue; const h = el("h4", "", f[1]), g = el("div", "skl-g"); h.append(el("span", "", f[3][looks[who][f[0]]][0])); f[3].forEach((_, v) => g.append(chip(f, v))); out.push(h, g); }
    if (page === 2) { const h = el("h4", "", "Number"), g = el("div", "skl-no"), n = el("output", "", String(+looks[who].no)); const by = d => { looks[who].no = String((+looks[who].no + d + 100) % 100).padStart(2, "0"); save(); }; for (const [t, d] of [["−10", -10], ["−1", -1], [0, 0], ["+1", 1], ["+10", 10]]) { if (!t) { g.append(n); continue; } const b = el("button", "", t); b.type = "button"; b.setAttribute("aria-label", "Number " + t); b.onclick = () => by(d); g.append(b); } out.push(h, g); }
    right.replaceChildren(...out); if (was) { const e = [...right.querySelectorAll("button")].find(b => b.getAttribute("aria-label") === was); if (e) e.focus({ preventScroll: true }); }
  }
  function row(names, at, go) { const r = el("div", "skl-row"); names.forEach((n, i) => { const b = el("button", i === at ? "on" : "", n); b.type = "button"; b.setAttribute("aria-pressed", i === at); b.onclick = () => go(i); r.append(b); }); return r; }
  left.append(cv, side); root.append(left, right); box.replaceChildren(root); paint();
}
window.SKYLOOK = { FIELDS, LEN: LEN * 2, parse, write, both, bot, draw, pose, head, editor };
})();
