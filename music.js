// Quiet background music for every Nova game, played by code: no sound files. (Depth's music while you dive is in depthsound.js.)
// NOVA_MUSIC(game, ctx) gives { mood(n), duck(seconds), on(), set(yes), draw }. ctx() returns the page's AudioContext, or null when it can't.
// mood: -1 silent, 0 a menu (fewer instruments), 1 playing, 2 it's getting tense. The switch is one for all games: localStorage msMusic. Silent too when Nova's sound is off (msMuted) or the page is hidden.
// A song is SONGS[game] = { bpm, beats, vol, lp (how dull: a low-pass in Hz), chords: one list of midi notes per bar, bar(b) }. bar(b) writes one bar: b.n which bar, b.i the bar of the eight, b.part 0 to 3 (which eight bars: the arrangement goes round), b.m the mood,
// b.c(k) the k-th note of the chord (k past the end = an octave up), and the instruments. Times are in beats, notes are midi numbers. Bars come out the same every time except where b.any() is used.
(function () {
"use strict";
const { floor, pow, max, min, random } = Math, hz = n => 440 * pow(2, (n - 69) / 12);

function band(c, to) { // the instruments, all playing into one volume knob
  const out = c.createGain(), echo = c.createDelay(1), back = c.createGain(), soft = c.createBiquadFilter(), send = c.createGain(); echo.delayTime.value = .34; back.gain.value = .36; soft.type = "lowpass"; soft.frequency.value = 1700; send.connect(echo).connect(soft).connect(back).connect(echo); soft.connect(out); out.connect(to);
  const hiss = c.createBuffer(1, c.sampleRate, c.sampleRate), d = hiss.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = random() * 2 - 1;
  const env = (t, a, len, v, wet) => { const g = c.createGain(); g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(v, t + a); g.gain.exponentialRampToValueAtTime(.0001, t + a + len); g.connect(out); if (wet) { const w = c.createGain(); w.gain.value = wet; g.connect(w).connect(send); } return g; };
  const osc = (type, f, t, end, to, det = 0) => { const o = c.createOscillator(); o.type = type; o.frequency.value = f; o.detune.value = det; o.connect(to); o.start(t); o.stop(end + .03); return o; }, lp = (f, to, q = .6) => { const b = c.createBiquadFilter(); b.type = "lowpass"; b.frequency.value = f; b.Q.value = q; b.connect(to); return b; };
  return {
    out,
    pad(t, ns, len, v, bright = 800) { const a = min(1.6, len * .4), g = c.createGain(); g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(v, t + a); g.gain.setValueAtTime(v, t + len * .75); g.gain.linearRampToValueAtTime(.0001, t + len + .9); g.connect(out); const f = lp(bright, g); for (const n of ns) { osc("triangle", hz(n), t, t + len + .9, f, -5); osc("sawtooth", hz(n), t, t + len + .9, lp(bright * .5, f), 6); } },
    pluck(t, n, len, v, bright = 2200, wet = .25) { const g = env(t, .004, len, v, wet), f = lp(bright, g, 1.5); f.frequency.setValueAtTime(bright, t); f.frequency.exponentialRampToValueAtTime(max(200, hz(n)), t + len * .7); osc("sawtooth", hz(n), t, t + len, f); osc("triangle", hz(n), t, t + len, g); },
    mallet(t, n, v, wet = .2) { osc("sine", hz(n), t, t + .5, env(t, .003, .48, v, wet)); osc("sine", hz(n) * 3.98, t, t + .09, env(t, .002, .08, v * .3)); },
    bell(t, n, v, len = 1.6, wet = .5) { osc("sine", hz(n), t, t + len, env(t, .004, len, v, wet)); osc("sine", hz(n) * 2.99, t, t + len * .3, env(t, .003, len * .3, v * .18, wet)); },
    keys(t, ns, len, v) { ns.forEach((n, i) => { const s = t + i * .012; osc("sine", hz(n), s, s + len, env(s, .008, len, v, .12)); osc("sine", hz(n) * 2, s, s + len * .5, env(s, .006, len * .5, v * .22)); osc("triangle", hz(n), s, s + .12, env(s, .003, .11, v * .3)); }); },
    chip(t, n, len, v) { const g = env(t, .006, len, v, .16), f = lp(1900, g); osc("square", hz(n), t, t + len, f); },
    bass(t, n, len, v, type = "triangle") { osc(type, hz(n), t, t + len, lp(420, env(t, .012, len, v))); },
    drum(t, f0, f1, len, v) { const o = osc("sine", f0, t, t + len, env(t, .003, len, v)); o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + len * .7); },
    tick(t, f, len, v, q = 1.2, wet = 0) { const s = c.createBufferSource(), b = c.createBiquadFilter(); s.buffer = hiss; b.type = "bandpass"; b.frequency.value = f; b.Q.value = q; s.connect(b).connect(env(t, .002, len, v, wet)); s.start(t, random() * .5); s.stop(t + len + .03); },
    wind(t, len, v, f = 500) { const s = c.createBufferSource(), b = c.createBiquadFilter(), g = c.createGain(); s.buffer = hiss; s.loop = true; b.type = "bandpass"; b.Q.value = .9; b.frequency.setValueAtTime(f, t); b.frequency.linearRampToValueAtTime(f * 1.9, t + len * .5); b.frequency.linearRampToValueAtTime(f * .8, t + len); g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(v, t + len * .5); g.gain.linearRampToValueAtTime(.0001, t + len); s.connect(b).connect(g).connect(out); s.start(t); s.stop(t + len); },
  };
}

// ===== the songs. A tune is a list of [beat, which note of the chord, how many beats] =====
const D_DORIAN = [0, 2, 3, 5, 7, 9, 10], step = (root, sc, k) => root + sc[((k % sc.length) + sc.length) % sc.length] + 12 * floor(k / sc.length);
const SONGS = {
  sv: { // Sweepverse: slow and wide open, for hours of digging. D major
    bpm: 66, beats: 4, vol: .36, lp: 2600, chords: [[50, 57, 61, 64, 66], [50, 57, 61, 64, 69], [47, 57, 62, 66, 69], [47, 54, 57, 62, 66], [43, 57, 59, 62, 66], [43, 54, 57, 59, 62], [40, 55, 59, 62, 66], [45, 55, 59, 62, 64]],
    tune: [[[0, 3, 2], [2.5, 4, 1.5]], [[1, 2, 3]], [[0, 4, 1.5], [1.5, 3, 2.5]], [], [[0, 2, 1], [1, 3, 1], [2, 4, 2]], [[2, 1, 2]], [[0, 3, 3]], [[1, 2, 1], [2, 4, 2]]],
    bar(b) { if (b.i % 2 === 0) b.pad(0, [b.c(0), b.c(1), b.c(2), b.c(3)], 8, .034, 620); b.bass(0, b.c(0) - 12, 3.4, .06, "sine"); if (b.part !== 2) for (const [k, j] of [[.5, 1], [2, 2], [3.5, 3]]) if (b.any() < .55) b.pluck(k, b.c(j) + 12, 1.6, .017, 1500, .4); if (b.part % 2) for (const [t, k, l] of this.tune[b.i]) b.bell(t, b.c(k) + 12, .034, l + 1.2); if (b.part === 2 && b.i % 4 === 3) b.bell(3, b.c(4) + 24, .012, 2.4); } },
  qs: { // Quicksand: a lute and a hand drum in the heat
    bpm: 92, beats: 4, vol: .62, lp: 3000, chords: [[50, 57, 62, 66, 69], [50, 57, 62, 66, 69], [51, 58, 63, 67, 70], [50, 57, 62, 66, 69], [55, 58, 62, 67, 70], [48, 55, 63, 67, 72], [51, 58, 63, 67, 70], [50, 57, 62, 66, 69]],
    riff: [[0, 1], [.75, 2], [1.5, 3], [2, 2], [2.75, 1], [3.25, 2]], tune: [[[0, 4, 1], [1, 3, .5], [1.5, 4, 1.5]], [[.5, 3, .5], [1, 2, 2]], [[0, 3, .75], [.75, 4, .75], [1.5, 3, 1.5]], [[0, 2, 3]], [[0, 4, 1], [1.5, 3, .5], [2, 4, 1.5]], [[0, 3, .5], [.5, 4, .5], [1, 3, 2]], [[0, 4, .5], [.5, 3, .5], [1, 2, .5], [1.5, 3, 2]], [[0, 2, 3]]],
    bar(b) { b.bass(0, b.c(0) - 12, 2.6, .07); b.pad(0, [b.c(0), b.c(1)], 4, .017, 420); for (const [t, k] of this.riff) if (b.part !== 3 || t % 1.5 === 0) b.pluck(t, b.c(k), .5, .026, 1700, .16); if (b.part % 2) for (const [t, k, l] of this.tune[b.i]) { b.pluck(t, b.c(k) + 12, l * .6 + .25, .026, 2600, .34); }
      if (b.m > 0) { b.drum(0, 118, 62, .3, .11); b.drum(2.5, 112, 62, .26, .075); for (const t of [1, 1.75, 3, 3.5]) b.tick(t, 2300, .045, .028, 2); } if (b.m > 1) for (let i = 0; i < 8; i++) b.tick(i * .5 + .25, 6400, .03, .013); } },
  sk: { // Skyhook: a slow beat for the court. F minor
    bpm: 84, beats: 4, swing: .16, vol: .75, lp: 3200, chords: [[41, 56, 60, 63, 67], [41, 56, 60, 63, 65], [37, 56, 60, 65, 68], [37, 53, 56, 60, 63], [46, 56, 61, 65, 68], [46, 53, 56, 61, 65], [44, 55, 60, 63, 67], [36, 55, 58, 62, 65]],
    tune: [[[.5, 4, .5], [1, 3, 1]], [[2.5, 2, .5], [3, 3, 1]], [[.5, 4, 1.5]], [], [[.5, 3, .5], [1, 4, .5], [1.5, 3, 1]], [[2, 2, 1.5]], [[.5, 4, .5], [1.5, 3, .5], [2, 2, 1.5]], []],
    bar(b) { b.keys(0, [b.c(1), b.c(2), b.c(3), b.c(4)], 1.9, .023); if (b.i % 2) b.keys(2.5, [b.c(1), b.c(2), b.c(3)], .9, .017); b.bass(0, b.c(0), 1.1, .1); b.bass(1.5, b.c(0), .5, .07); if (b.i % 4 === 3) b.bass(3, b.c(0) + 7, .8, .07); if (b.part % 2) for (const [t, k, l] of this.tune[b.i]) b.mallet(t, b.c(k) + 12, .034, .45);
      for (let i = 0; i < 8; i++) b.tick(i * .5, 8200, .03, i % 2 ? .008 : .012); if (b.m > 0) { b.drum(0, 110, 48, .2, .15); b.drum(2.5, 110, 48, .18, .11); for (const t of [1, 3]) b.tick(t, 1700, .11, .045, .8, .12); if (b.m > 1 || b.i % 4 === 3) b.tick(3.75, 1900, .06, .02); } } },
  du: { // Duel: a sea shanty on a very old console. D dorian, 6/8 (six beats a bar)
    bpm: 268, beats: 6, vol: .85, lp: 3400, chords: [[50, 57, 62, 65, 69], [48, 55, 60, 64, 67], [50, 57, 62, 65, 69], [45, 57, 60, 64, 69], [50, 57, 62, 65, 69], [53, 57, 60, 65, 69], [48, 55, 60, 64, 67], [50, 57, 62, 65, 69]],
    a: [[[0, 0, 2], [2, 2, 1], [3, 4, 2], [5, 3, 1]], [[0, 3, 2], [2, 1, 1], [3, -1, 2], [5, 1, 1]], [[0, 0, 2], [2, 2, 1], [3, 4, 2], [5, 5, 1]], [[0, 6, 2], [2, 5, 1], [3, 4, 3]], [[0, 7, 2], [2, 6, 1], [3, 4, 2], [5, 2, 1]], [[0, 4, 2], [2, 2, 1], [3, 4, 2], [5, 6, 1]], [[0, 5, 1], [1, 4, 1], [2, 3, 1], [3, 1, 2], [5, -1, 1]], [[0, 0, 4]]],
    b: [[[0, 7, 3], [3, 4, 3]], [[0, 6, 2], [2, 5, 1], [3, 3, 3]], [[0, 4, 2], [2, 5, 1], [3, 7, 3]], [[0, 6, 3], [3, 4, 3]], [[0, 7, 3], [3, 9, 2], [5, 7, 1]], [[0, 6, 2], [2, 4, 1], [3, 2, 3]], [[0, 3, 2], [2, 3, 1], [3, 1, 2], [5, -1, 1]], [[0, 0, 4]]],
    bar(b) { b.bass(0, b.c(0) - (b.c(0) > 47 ? 12 : 0), 2.2, .085); b.bass(3, b.c(1) - 12, 1.6, .055); for (const t of [1, 2, 4, 5]) if (b.m > 0 || t % 3 === 2) b.chip(t, b.c(2 + t % 2), .6, .0085); const tune = b.part === 0 ? null : b.part === 2 ? this.b : this.a; if (tune && (b.m > 0 || b.part === 1)) for (const [t, k, l] of tune[b.i]) { b.chip(t, step(62, D_DORIAN, k), l * .85, .02); if (b.part === 3) b.chip(t + .06, step(62, D_DORIAN, k + 2), l * .7, .008); }
      if (b.m > 0) { b.drum(0, 130, 55, .5, .085); b.tick(3, 1500, .35, .022, .7); for (const t of [2, 5]) b.tick(t, 7000, .12, .008); } if (b.m > 1) for (const t of [0, 1, 3, 4]) b.tick(t, 7000, .1, .007); } },
  bx: { // Boxed In: a small waltz out of a music box. C major
    bpm: 98, beats: 3, vol: 1.15, lp: 3600, chords: [[48, 60, 64, 67, 72], [45, 60, 64, 69, 72], [41, 60, 65, 69, 72], [43, 59, 62, 67, 71], [48, 60, 64, 67, 72], [52, 59, 64, 67, 71], [41, 60, 65, 69, 74], [43, 59, 65, 67, 74]],
    tune: [[[0, 3, 1], [1, 4, 2]], [[0, 4, 1], [1, 3, 1], [2, 2, 1]], [[0, 3, 2], [2, 4, 1]], [[0, 3, 3]], [[0, 4, 1], [1, 3, 1], [2, 4, 1]], [[0, 3, 1], [1, 2, 2]], [[0, 4, 1.5], [1.5, 3, .5], [2, 2, 1]], [[0, 3, 2.5]]],
    bar(b) { b.mallet(0, b.c(0), .055, .1); for (const t of [1, 2]) { b.mallet(t, b.c(1), .016); b.mallet(t, b.c(2), .016); } if (b.part % 2 || b.part === 2 && b.i > 3) for (const [t, k, l] of this.tune[b.i]) b.bell(t, b.c(k) + 12, .024, l * .5 + .9, .34); if (b.part === 2 && b.i < 4) for (let i = 0; i < 6; i++) b.bell(i * .5, b.c(1 + (i * 2 + b.i) % 4) + 12, .011, .7, .4);
      if (b.m > 0) { b.tick(0, 3100, .05, .012, 1.4); b.tick(2, 3900, .04, .008, 1.4); if (b.i % 4 === 3) for (let i = 0; i < 3; i++) b.tick(1 + i * .25, 3500, .06, .007); } } },
  gp: { // Gridpaint: marimba with paint on its shoes. G major
    bpm: 108, beats: 4, vol: .9, lp: 3400, chords: [[43, 59, 62, 66, 69], [43, 59, 62, 66, 71], [40, 59, 62, 66, 71], [40, 59, 62, 64, 67], [45, 60, 64, 67, 71], [45, 57, 60, 64, 67], [38, 57, 60, 64, 66], [38, 57, 60, 62, 66]],
    tune: [[[0, 4, .5], [.75, 3, .5], [1.5, 4, 1]], [[2, 2, .5], [2.75, 3, .5]], [[0, 4, .5], [.75, 3, .5], [1.5, 2, 1]], [], [[0, 3, .5], [.75, 4, .5], [1.5, 3, .5], [2.5, 4, 1]], [[1, 3, .5], [1.75, 2, .5]], [[0, 4, .5], [.75, 2, .5], [1.5, 3, 1]], [[2.5, 2, .5], [3, 3, .5], [3.5, 4, .5]]],
    bar(b) { for (const t of [0, 1.5, 3]) { b.mallet(t, b.c(1), .02); b.mallet(t, b.c(3), .02); } for (const t of [.75, 2.25]) b.mallet(t, b.c(2), .016); b.bass(0, b.c(0), .8, .085, "sine"); b.bass(1.5, b.c(0) + 7, .4, .05, "sine"); b.bass(2, b.c(0) + 12, .7, .055, "sine"); if (b.part % 2) for (const [t, k] of this.tune[b.i]) b.mallet(t, b.c(k) + 12, .036, .4); if (b.part === 2 && b.i % 2) for (let i = 0; i < 4; i++) b.bell(2 + i * .25, b.c(1 + i) + 24, .008, .5, .4);
      if (b.m > 0) { for (let i = 0; i < 8; i++) b.tick(i * .5, 6800, .035, i % 2 ? .012 : .007); b.tick(1, 2700, .03, .014, 5); b.tick(2.5, 2700, .03, .011, 5); } if (b.m > 1) b.drum(0, 100, 50, .18, .08); } },
  c9: { // Cloud Nine: nothing but air, chords and a few bells. F, with the raised fourth
    bpm: 58, beats: 4, vol: .42, lp: 2800, chords: [[41, 57, 60, 64, 67], [41, 57, 60, 64, 67], [43, 59, 62, 65, 69], [43, 59, 62, 67, 69], [45, 57, 60, 64, 71], [45, 57, 60, 64, 67], [43, 59, 62, 65, 69], [48, 55, 60, 64, 71]],
    bar(b) { b.pad(0, [b.c(1), b.c(2), b.c(3)], 4, .03, 760); b.bass(0, b.c(0), 3.2, .05, "sine"); if (b.i % 4 === 0) b.wind(1, 9, .02, 420); const n = b.part === 3 ? 1 : 3; for (let i = 0; i < n; i++) if (b.any() < .7) b.bell([.5, 1.75, 3][i], b.c(1 + floor(b.any() * 4)) + 12 + (b.any() < .25 ? 12 : 0), .021, 2.6, .7); if (b.part === 1) for (let i = 0; i < 4; i++) b.pluck(i, b.c(1 + (i * 3 + b.i) % 4), 1.4, .012, 1100, .4); } },
  fa: { // Depth, on the boat: dark water below. While you dive, depthsound.js plays
    bpm: 52, beats: 4, vol: .42, lp: 1900, chords: [[38, 57, 62, 65, 69], [38, 57, 62, 64, 69], [34, 58, 62, 65, 69], [34, 58, 62, 65, 67], [31, 58, 62, 67, 70], [31, 55, 58, 62, 69], [33, 57, 61, 64, 67], [33, 57, 62, 64, 67]],
    bar(b) { if (b.i % 2 === 0) b.pad(0, [b.c(0) + 12, b.c(1), b.c(2), b.c(3)], 8, .026, 460); b.bass(0, b.c(0), 3.6, .085, "sine"); if (b.any() < .7) b.bell(1 + floor(b.any() * 4) * .5, b.c(3) + 12, .022, 3, .8); if (b.part % 2) b.bell(3, b.c(1 + b.i % 4) + 12, .014, 3, .8); if (b.i % 4 === 2) b.wind(0, 8, .02, 200); } },
};

function writeBar(song, inst, t0, n, mood) { // puts bar n into the band's hands, starting at t0. Gives back how long it is
  const beat = 60 / song.bpm, i = n % 8, ch = song.chords[i], at = t => t0 + (song.swing && (t * 2) % 2 === 1 ? t + song.swing * .5 : t) * beat, b = { n, i, part: floor(n / 8) % 4, m: mood, any: random, c: k => ch[k % ch.length] + 12 * floor(k / ch.length) };
  b.pad = (t, ns, l, v, br) => inst.pad(at(t), ns, l * beat, v, br); b.bass = (t, n, l, v, y) => inst.bass(at(t), n, l * beat, v, y); b.wind = (t, l, v, f) => inst.wind(at(t), l * beat, v, f); b.chip = (t, n, l, v) => inst.chip(at(t), n, l * beat, v); b.pluck = (t, n, l, v, br, w) => inst.pluck(at(t), n, max(.18, l * beat), v, br, w); b.keys = (t, ns, l, v) => inst.keys(at(t), ns, l * beat, v);
  b.mallet = (t, n, v, w) => inst.mallet(at(t), n, v, w); b.bell = (t, n, v, l, w) => inst.bell(at(t), n, v, l, w); b.drum = (t, ...a) => inst.drum(at(t), ...a); b.tick = (t, ...a) => inst.tick(at(t), ...a); song.bar(b); return song.beats * beat;
}

const read = (k, d) => { try { const v = localStorage.getItem(k); return v === null ? d : JSON.parse(v); } catch (e) { return d; } };
window.NOVA_MUSIC = function (game, ctx) {
  const song = SONGS[game]; let c = null, knob, inst, mood = -1, next = 0, n = 0, quiet = 0, awake = !!(navigator.userActivation && navigator.userActivation.hasBeenActive);
  const on = () => read("msMusic", read("faMusic", true)) !== false && !read("msMuted", false); // faMusic: Depth had its own switch for a day
  const wants = () => awake && mood >= 0 && !document.hidden && on();
  function run() { // looks a little ahead, so a slow frame can't make it stumble
    if (!song) return; if (!wants()) { if (c && next) { knob.gain.cancelScheduledValues(c.currentTime); knob.gain.setTargetAtTime(0, c.currentTime, .18); next = 0; } return; }
    if (!c) { try { c = ctx(); } catch (e) { c = null; } if (!c) return; knob = c.createGain(); knob.gain.value = 0; const f = c.createBiquadFilter(); f.type = "lowpass"; f.frequency.value = song.lp; f.Q.value = .4; f.connect(knob).connect(c.destination); inst = band(c, f); }
    if (c.state !== "running") { c.resume().catch(() => {}); return; }
    const t = c.currentTime; if (!next || next < t - .5) { next = t + .15; if (n % 8) n += 8 - n % 8; } knob.gain.setTargetAtTime(song.vol * (t < quiet ? .2 : 1), t, t < quiet ? .12 : .9);
    while (next < t + .7) next += writeBar(song, inst, next, n++, mood);
  }
  setInterval(run, 250); document.addEventListener("visibilitychange", run); for (const k of ["pointerdown", "keydown", "touchend"]) addEventListener(k, () => { if (!awake) { awake = true; run(); } }, { capture: true, passive: true }); // browsers only allow sound after the first tap or key
  const me = { on, draw() {}, mood(m) { mood = m; run(); }, duck(s) { if (c) { quiet = c.currentTime + s; run(); } }, set(yes) { try { localStorage.setItem("msMusic", JSON.stringify(yes)); if (yes) localStorage.setItem("msMuted", "false"); } catch (e) {} run(); me.draw(); }, get playing() { return next > 0; } };
  return me;
};
NOVA_MUSIC.test = { SONGS, band, writeBar }; // for listening tests without speakers
})();
