// Everything you hear in Depth: the weapons, the water, a heartbeat.
// DEPTH_SOUND(N) gives { on(e) one thing that happened, mood(n) 0 calm, 1 early, 2 busy, 3 boss, low(yes) health is low, start(), stop(), hush(yes) while paused }
// Off when Nova's sound is off (msMuted). The music itself is in music.js.
(function () {
"use strict";
window.DEPTH_SOUND = function (N) {
  const { load } = N, { min, max, pow, random } = Math, last = {}, hz = n => 55 * pow(2, n / 12);
  let c = null, bus, wet, hiss = null, on = false, timer = 0, feel = 1, heart = false, beatAt = 0, gems = 0, quiet = false;
  const SCALE = [0, 3, 5, 7, 10]; // A minor, like the music, so picking up pearls always fits
  function ready() {
    if (load("msMuted", false)) return false; const a = N.audio(); if (!a) return false; if (a.state === "suspended") a.resume().catch(() => {}); if (c) return true; c = a;
    const lim = c.createDynamicsCompressor(); lim.threshold.value = -15; lim.knee.value = 12; lim.ratio.value = 7; lim.attack.value = .004; lim.release.value = .2; lim.connect(c.destination); // so a big fight never gets louder than one big hit
    bus = c.createGain(); bus.gain.value = .95; bus.connect(lim);
    hiss = c.createBuffer(1, c.sampleRate * 2, c.sampleRate); const d = hiss.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = random() * 2 - 1;
    const room = c.createBuffer(2, c.sampleRate * 2.4, c.sampleRate); for (let k = 0; k < 2; k++) { const q = room.getChannelData(k); let s = 0; for (let i = 0; i < q.length; i++) { s += ((random() * 2 - 1) - s) * .22; q[i] = s * pow(1 - i / q.length, 2.6); } } // a big dark space
    const conv = c.createConvolver(); conv.buffer = room; wet = c.createGain(); wet.gain.value = .9; wet.connect(conv).connect(lim); return true;
  }
  const out = (g, o) => { g.connect(o.to || bus); if (o.wet) { const w = c.createGain(); w.gain.value = o.wet; g.connect(w).connect(wet); } };
  // a note that slides from f0 to f1. o: type, at, a = seconds to swell up, lp = [from, to] a filter that closes, wet = echo
  function tone(f0, f1, len, vol, o = {}) {
    const t = (o.t || c.currentTime) + (o.at || 0), s = c.createOscillator(), g = c.createGain(); s.type = o.type || "sine"; s.frequency.setValueAtTime(f0, t); s.frequency.exponentialRampToValueAtTime(max(1, f1), t + len); g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + (o.a || .004)); g.gain.exponentialRampToValueAtTime(.0001, t + len + (o.a || 0));
    if (o.lp) { const b = c.createBiquadFilter(); b.type = "lowpass"; b.Q.value = o.q || 1; b.frequency.setValueAtTime(o.lp[0], t); b.frequency.exponentialRampToValueAtTime(o.lp[1], t + len); s.connect(b).connect(g); } else s.connect(g); out(g, o); s.start(t); s.stop(t + len + (o.a || 0) + .02);
  }
  // a rush of water or air: noise through a filter that moves from f0 to f1
  function air(f0, f1, len, vol, o = {}) {
    const t = (o.t || c.currentTime) + (o.at || 0), s = c.createBufferSource(), b = c.createBiquadFilter(), g = c.createGain(); s.buffer = hiss; s.loop = true; b.type = o.type || "bandpass"; b.Q.value = o.q || .8; b.frequency.setValueAtTime(f0, t); b.frequency.exponentialRampToValueAtTime(f1, t + len); g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + (o.a || .006)); g.gain.exponentialRampToValueAtTime(.0001, t + len); s.connect(b).connect(g); out(g, o); s.start(t, random() * 1.5); s.stop(t + len + .02);
  }
  const bell = (n, vol, at = 0, o = {}) => { const f = hz(n); tone(f, f, .7, vol, { at, wet: .5, ...o }); tone(f * 2.76, f * 2.76, .22, vol * .35, { at, ...o }); }, chord = (ns, vol, gap, o) => ns.forEach((n, i) => bell(n, vol, i * gap, o)), any = (a, b) => a + random() * (b - a);
  const FIRE = { // [shortest time between two, the sound]
    harpoon: [90, () => { air(3400, 900, .09, .11); tone(any(520, 600), 190, .07, .05, { type: "triangle" }); }], sonar: [280, () => { tone(840, 815, .7, .07, { wet: .8 }); tone(1680, 1640, .25, .015, { wet: .5 }); }], eel: [150, () => { for (let i = 0; i < 3; i++) air(any(3500, 6500), 2000, .04, .1, { at: i * .035, q: 3 }); tone(1500, 180, .11, .025, { type: "sawtooth" }); }],
    anchor: [240, () => { tone(148, 140, .5, .07, { type: "triangle", wet: .3 }); tone(397, 390, .3, .025, { wet: .3 }); air(300, 900, .4, .06); }], torpedo: [160, () => { air(260, 1400, .4, .1); tone(90, 170, .3, .05, { type: "sawtooth", lp: [300, 900] }); }], buoy: [120, () => { tone(290, 150, .06, .06, { type: "square", lp: [1400, 300] }); air(1800, 700, .05, .05); }], vortex: [350, () => { air(300, 1100, .9, .1, { a: .3, q: 2 }); tone(70, 130, .8, .05, { a: .2 }); }],
    saw: [200, () => { tone(310, 240, .28, .035, { type: "sawtooth", lp: [2600, 700] }); air(5200, 3300, .22, .045, { q: 3 }); }], frost: [260, () => { air(7200, 3000, .4, .06, { a: .06, wet: .4 }); tone(2300, 2900, .2, .012, { wet: .6 }); }], spine: [200, () => tone(240, 330, .05, .035, { type: "triangle" })], charges: [200, () => tone(200, 110, .1, .05)],
    scatter: [110, () => { air(2600, 300, .2, .24, { type: "lowpass" }); air(5200, 1800, .07, .1); tone(150, 48, .16, .16); }], rivet: [70, () => { tone(any(330, 380), 120, .05, .07, { type: "triangle" }); air(2900, 1300, .045, .1); }], thumper: [200, () => { tone(120, 38, .26, .24); air(700, 120, .24, .2, { type: "lowpass", wet: .3 }); }],
    whip: [200, () => { air(900, 5200, .13, .1, { a: .07 }); air(6500, 2500, .05, .16, { at: .12, q: 2 }); }], bell: [250, () => { for (const [k, v, l] of [[1, .13, 1.9], [2.02, .07, 1.3], [2.76, .06, .9], [5.4, .025, .4]]) tone(147 * k, 146 * k, l, v, { wet: .6 }); tone(70, 40, .3, .16); }],
  };
  const GEAR = {
    snap: () => { air(9000, 1500, .6, .16, { wet: .7 }); chord([48, 53, 58], .05, .03); tone(160, 60, .3, .12); }, decoy: () => { tone(300, 620, .1, .07, { type: "triangle" }); tone(620, 420, .12, .06, { type: "triangle", at: .1 }); }, spring: () => { for (let i = 0; i < 5; i++) tone(any(260, 420), any(600, 900), .12, .04, { at: i * .08, wet: .4 }); air(600, 1600, .8, .06, { a: .2 }); }, slip: () => { air(700, 5200, .28, .2); tone(140, 420, .22, .08, { type: "sawtooth", lp: [600, 2400] }); },
    lock: () => { tone(90, 88, .5, .16, { type: "square", lp: [700, 120] }); tone(520, 500, .5, .04, { at: .06, wet: .6 }); air(400, 150, .4, .12); }, net: () => { for (let i = 0; i < 6; i++) air(any(2500, 7000), 1500, .05, .11, { at: i * .05, q: 4 }); tone(900, 120, .4, .05, { type: "sawtooth", lp: [3000, 400] }); }, flare: () => { air(900, 6500, .5, .14); tone(330, 1320, .45, .05, { type: "triangle", wet: .5 }); chord([43, 47, 50], .04, .05); }, tide: () => { air(200, 1500, .9, .26, { a: .12 }); tone(62, 38, .8, .2); },
  };
  const DO = {
    tick: [90, () => { for (let i = 0; i < 4; i++) tone(1250, 1240, .05, .05, { type: "square", at: i * .16 }); }], strike: [120, () => { air(3600, 900, .12, .2); air(420, 90, .6, .24, { at: .03, type: "lowpass", wet: .5 }); tone(98, 34, .45, .2); }], place: [0, () => { for (const n of [9, 16]) tone(hz(n), hz(n), 2.4, .085, { type: "sawtooth", a: .45, lp: [200, 700], wet: .5 }); air(180, 500, 2.2, .14, { a: .7 }); }],
    ult: [0, () => { tone(70, 280, .28, .14, { type: "sawtooth", lp: [300, 3000] }); air(500, 4000, .3, .14, { a: .2 }); tone(110, 40, .7, .26, { at: .24 }); air(2400, 200, .7, .24, { at: .24, wet: .6 }); }], whirl: [0, () => { tone(48, 92, 1.9, .16, { a: .4 }); air(240, 900, 2, .16, { a: .6, q: 2 }); }], open: [0, () => { tone(180, 120, .12, .12, { type: "square", lp: [900, 200] }); chord([36, 40, 43, 48, 52], .07, .07, { }); }], safe: [500, () => { bell(43, .06); bell(48, .05, .16); }],
    siren: [0, () => { for (let i = 0; i < 2; i++) { tone(210, 330, .8, .08, { type: "sawtooth", lp: [500, 1500], at: i * 1.35, a: .1, wet: .4 }); tone(330, 210, .5, .07, { type: "sawtooth", lp: [1500, 500], at: .85 + i * 1.35, wet: .4 }); } }], wave: [0, () => { air(160, 700, 2.8, .34, { a: .5 }); air(2600, 900, 2.4, .12, { a: .7 }); tone(56, 31, 2.4, .24, { a: .2 }); }], dash: [60, () => { air(900, 3800, .16, .14); air(3800, 700, .22, .07, { at: .1 }); }], rode: [0, () => { bell(43, .06); bell(50, .06, .09); }],
    boom: [80, () => { tone(130, 32, .4, .2); air(900, 120, .4, .17, { type: "lowpass", wet: .35 }); }], hurt: [140, () => { tone(190, 48, .22, .24, { type: "triangle" }); air(700, 160, .2, .2, { type: "lowpass" }); tone(95, 70, .14, .09, { type: "square", lp: [900, 200] }); }], level: [100, () => chord([36, 40, 43, 48], .075, .055)], evo: [0, () => { tone(55, 110, .7, .14, { type: "sawtooth", lp: [200, 2400] }); chord([31, 36, 40, 43, 48, 55], .08, .075); air(3000, 9000, .9, .06, { at: .3, wet: .6 }); }], crate: [0, () => { tone(160, 100, .1, .14, { type: "square", lp: [800, 200] }); chord([36, 43, 48], .07, .08); }],
    boss: [0, () => { for (const [f, a] of [[55, 0], [82.4, .08], [58.3, .16]]) tone(f, f * .94, 2.3, .13, { type: "sawtooth", lp: [180, 900], a: .25, at: a, wet: .7 }); tone(42, 30, 1.6, .28); air(120, 340, 2, .2, { a: .4 }); }], elite: [0, () => { tone(82, 60, 1.1, .16, { type: "sawtooth", lp: [240, 800], a: .1, wet: .6 }); tone(123, 87, 1.1, .09, { type: "sawtooth", lp: [240, 800], a: .1, at: .1 }); }], school: [0, () => { for (let i = 0; i < 3; i++) tone(180, 260, .16, .07, { type: "triangle", at: i * .2, wet: .3 }); }],
    down: [0, () => { tone(290, 52, 1.1, .17, { type: "triangle", wet: .5 }); air(700, 120, 1, .1); }], up: [0, () => { bell(36, .07); bell(43, .07, .1); bell(48, .07, .2); }], quake: [0, () => { tone(82, 25, .8, .32); air(340, 70, .9, .3, { type: "lowpass" }); }], windup: [200, () => tone(110, 220, .45, .07, { type: "sawtooth", lp: [300, 1100], a: .2 })], won: [0, () => { tone(110, 28, 1.6, .3); air(1800, 90, 1.7, .26, { type: "lowpass", wet: .8 }); chord([36, 40, 43, 48, 52, 55, 60], .08, .1, { }); }], deeper: [0, () => { air(1600, 140, 2, .22, { a: .3 }); tone(220, 55, 1.9, .12, { a: .15, wet: .5 }); }],
    aim: [160, () => tone(620, 980, .3, .028, { type: "triangle", a: .12 })], coin: [60, () => { tone(1180, 1190, .07, .035, { type: "triangle" }); tone(1770, 1780, .16, .035, { type: "triangle", at: .05, wet: .3 }); }], thunder: [0, () => { air(300, 60, 2.2, .24, { type: "lowpass", a: .1, wet: .9 }); tone(52, 28, 1.6, .14); }], back: [0, () => { bell(40, .06); bell(47, .06, .1); }], vote: [40, () => bell(43, .06)],
    kill: [45, () => { const f = any(240, 380); tone(f, f * any(2.2, 3), .07, .06); }], mag: [0, () => { tone(200, 900, .4, .07, { wet: .4 }); }],
  };
  DO.air = DO.revive = DO.up; DO.pack = [0, () => { for (let i = 0; i < 4; i++) air(1400, 4200, .11, .1, { at: i * .1, q: 3 }); tone(140, 210, .5, .08, { type: "triangle" }); }]; DO.medusa = [0, () => { bell(33, .05); bell(39, .05, .14); tone(180, 170, .9, .05, { a: .2, wet: .7 }); }]; DO.gold = [0, () => chord([48, 52, 55, 60], .045, .06)]; DO["gold got"] = DO.crate; DO["gold gone"] = [0, () => { bell(43, .05); bell(38, .05, .12); }];
  function say(k, gap, f) { const t = performance.now(); if (t - (last[k] || -1e9) < gap || !ready()) return; last[k] = t; try { f(); } catch (e) { console.warn(e); } }
  function hear(e) {
    if (e.k === "fire") { const f = FIRE[e.id]; if (f) say("f" + e.id, f[0], f[1]); } else if (e.k === "gadget") { if (GEAR[e.id]) say("gadget", 40, GEAR[e.id]); }
    else if (e.k === "gem") { const t = performance.now(); if (t - (last.gem || 0) < 55) return; gems = t - (last.gem || 0) > 600 ? 0 : min(17, gems + 1); say("gem", 0, () => { const n = 36 + SCALE[gems % 5] + 12 * Math.floor(gems / 5); tone(hz(n), hz(n), .1, .03, { type: "triangle", wet: .15 }); }); }
    else if (e.k === "kill" && (e.boss || e.big > 1.5)) say("big", 200, () => { tone(160, 36, .5, .2); air(1200, 140, .5, .16, { type: "lowpass", wet: .4 }); }); else if (e.k === "kill" && e.quiet) say("kill", 45, DO.kill[1]); else if (DO[e.k]) say(e.k, DO[e.k][0], DO[e.k][1]);
  }

  // ----- the music is in music.js: the boat's tune, "dive" and "boss". Here is only when each one plays, a heartbeat when you're nearly out of health and, now and then, something far away -----
  const tune = () => { if (!on) return; const M = N.music; M.track(feel === 3 ? "boss" : feel === 0 ? "fa" : "dive", feel === 3); M.mood(quiet || feel === 0 ? 0 : feel > 1 ? 2 : 1); };
  function run() { if (!on || quiet || !ready()) return; const t = c.currentTime;
    if (heart && t > beatAt) { beatAt = t + .95; tone(62, 44, .13, .2, {}); tone(58, 40, .14, .15, { at: .2 }); } if (feel < 3 && random() < .004) { const f = any(70, 150); tone(f, f * any(.6, 1.5), 1.8, .035, { type: "sawtooth", lp: [260, 420], a: .6, wet: 1.4 }); }
  }
  return { on: hear, start() { on = true; quiet = false; feel = 1; clearInterval(timer); timer = setInterval(run, 110); tune(); }, stop() { on = false; heart = false; clearInterval(timer); N.music.track("fa"); }, hush(q) { quiet = q; tune(); }, low(q) { heart = q; }, mood(n) { if (n !== feel) { feel = n; tune(); } } };
};
})();
