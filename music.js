// The background music of every Nova game: recordings in music/, one per game (Depth has three). The notes are written in tools/music/songs.py, which also makes the files.
// NOVA_MUSIC(game, ctx) gives { mood(n), track(name), duck(seconds), on(), set(yes), vol(), level(0 to 100), slider(), draw }. ctx() returns the page's AudioContext, or null when it can't.
// mood: -1 silent, 0 a menu (softer, as if from the next room), 1 playing, 2 it's getting tense. The switch and the slider are one for all games: localStorage msMusic and msMusicVol. slider() makes the switch with its slider, for any menu. Silent too when Nova's sound is off (msMuted) or the page is hidden.
(function () {
"use strict";
const LOOPS = { sv: 103.784, qs: 87.273, sk: 93.659, du: 62.609, bx: 86.897, gp: 92.903, c9: 116.364, dw: 102.857, fa: 121.905, dive: 92.308, boss: 72.727 }; // seconds until a song starts over; its last notes ring on underneath
const V = 1, TOP = .5, USUAL = 50, HERE = document.currentScript && document.currentScript.src ? document.currentScript.src.replace(/[^/]*$/, "") : ""; // V: raise it when the files change. TOP: the slider all the way up. USUAL: where it starts
const CSS = `.nv-mus{display:flex;align-items:center;gap:10px}.nv-mus button{flex:none;margin:0;min-width:6.6em;white-space:nowrap}.nv-mus input{-webkit-appearance:none;appearance:none;flex:1;width:120px;min-width:0;height:34px;margin:0;padding:0;border:0;background:none;box-shadow:none;color:inherit;cursor:pointer;touch-action:none}.nv-mus input::-webkit-slider-runnable-track{width:100%;height:6px;background:linear-gradient(currentColor,currentColor) 0/var(--v) 100% no-repeat,color-mix(in srgb,currentColor 28%,transparent)}.nv-mus input::-moz-range-track{width:100%;height:6px;background:linear-gradient(currentColor,currentColor) 0/var(--v) 100% no-repeat,color-mix(in srgb,currentColor 28%,transparent)}.nv-mus input::-webkit-slider-thumb{-webkit-appearance:none;margin-top:-8px;box-sizing:border-box;width:16px;height:22px;border:0;border-radius:2px;background:currentColor}.nv-mus input::-moz-range-thumb{box-sizing:border-box;width:16px;height:22px;border:0;border-radius:2px;background:currentColor}.nv-mus input:focus-visible{outline:2px solid currentColor;outline-offset:2px}.nv-mus output{flex:none;width:2.9em;text-align:right;font-variant-numeric:tabular-nums}.nv-mus.off input,.nv-mus.off output{opacity:.45}`;
const read = (k, d) => { try { const v = localStorage.getItem(k); return v === null ? d : JSON.parse(v); } catch (e) { return d; } };
window.NOVA_MUSIC = function (game, ctx) {
  let c = null, knob, soft, now = LOOPS[game] ? game : "sv", mood = -1, quiet = 0, shown = "", swift = 0, awake = !!(navigator.userActivation && navigator.userActivation.hasBeenActive); const decks = {};
  const vol = () => { const v = Number(read("msMusicVol", USUAL)); return v >= 0 && v <= 100 ? v : USUAL; }, loud = () => TOP * (vol() / 100) ** 2; // squared: ears hear it as even steps
  const on = () => vol() > 0 && read("msMusic", read("faMusic", true)) !== false && !read("msMuted", false); // faMusic: Depth had its own switch for a day
  const wants = () => awake && mood >= 0 && !document.hidden && on();
  function deck(name) { // one song. It's unpacked at 32 kHz, which is all these files hold and saves a third of the memory. (Not an <audio> tag: on phones that would stop the player's own music)
    if (decks[name]) return decks[name]; const d = decks[name] = { L: LOOPS[name], at: 0, on: false, next: 0, src: [], used: 0, buf: null, g: c.createGain() }; d.g.gain.value = 0; d.g.connect(soft); d.tries = 0;
    d.get = () => { d.wait = true; fetch(`${HERE}music/${name}.mp3?v=${V}`).then(r => { if (!r.ok) throw 0; return r.arrayBuffer(); }).then(a => { let o = c; try { o = new (window.OfflineAudioContext || window.webkitOfflineAudioContext)(2, 1, 32000); } catch (e) {} return new Promise((ok, no) => { const p = o.decodeAudioData(a, ok, no); if (p && p.catch) p.catch(no); }); }).then(b => { d.buf = b; d.wait = false; run(); }).catch(() => { d.wait = ++d.tries > 3; }); }; return d;
  }
  function play(d, at, from) { const s = c.createBufferSource(); s.buffer = d.buf; s.connect(d.g); s.start(at, from); d.src.push(s); s.onended = () => { d.src = d.src.filter(x => x !== s); }; d.next = at - from + d.L; }
  function stop(d, slow) { const t = c.currentTime; d.at = Math.max(0, (t - (d.next - d.L)) % d.L) || 0; d.on = false; d.used = t; d.g.gain.cancelScheduledValues(t); d.g.gain.setTargetAtTime(0, t, slow / 3); for (const s of d.src) try { s.stop(t + slow * 2); } catch (e) {} d.src = []; }
  function run(quick) {
    const yes = wants(), look = `${on()} ${vol()}`; if (look !== shown) { shown = look; show(); } if (!yes) { if (c) for (const k in decks) if (decks[k].on) stop(decks[k], .5); return; }
    if (!c) { try { c = ctx(); } catch (e) { c = null; } if (!c) return; knob = c.createGain(); knob.gain.value = loud(); soft = c.createBiquadFilter(); soft.type = "lowpass"; soft.Q.value = .3; soft.frequency.value = 1500; soft.connect(knob).connect(c.destination); }
    if (c.state !== "running") { c.resume().catch(() => {}); return; }
    const t = c.currentTime, d = deck(now); if (quick === true) swift = t + .4; /* the slider: follow the finger */ if (!d.buf) { if (!d.wait) d.get(); }
    else { // the song before keeps playing until the new one is ready
      for (const k in decks) if (decks[k] !== d) { if (decks[k].on) stop(decks[k], 1.6); else if (t - decks[k].used > 40 && decks[k].buf) delete decks[k]; }
      if (!d.on) { d.on = true; d.g.gain.cancelScheduledValues(t); d.g.gain.setValueAtTime(0, t); d.g.gain.setTargetAtTime(1, t, .6); play(d, t + .03, d.at); }
      while (d.next < t + 1.2) play(d, Math.max(t, d.next), 0);
    }
    knob.gain.setTargetAtTime(loud() * (mood > 1 ? 1.2 : mood ? 1 : .8) * (t < quiet ? .2 : 1), t, t < swift ? .03 : t < quiet ? .12 : .8); soft.frequency.setTargetAtTime(mood ? 15000 : 1500, t, .5);
  }
  setInterval(run, 250); document.addEventListener("visibilitychange", run); for (const k of ["pointerdown", "keydown", "touchend"]) addEventListener(k, () => { if (!awake || (c && c.state !== "running")) { awake = true; run(); } }, { capture: true, passive: true }); // browsers only allow sound after the first tap or key
  const save = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }, show = () => { me.draw(); for (const e of document.querySelectorAll(".nv-mus")) if (e.draw) e.draw(); };
  function slider() {
    if (!document.getElementById("nv-mus-css")) { const s = document.createElement("style"); s.id = "nv-mus-css"; s.textContent = CSS; document.head.append(s); }
    const w = document.createElement("div"), b = document.createElement("button"), i = document.createElement("input"), o = document.createElement("output"); w.className = "nv-mus"; b.type = "button"; i.type = "range"; i.min = 0; i.max = 100; i.step = 5; i.setAttribute("aria-label", "Music volume"); w.append(b, i, o);
    w.draw = () => { const yes = on(); w.classList.toggle("off", !yes); b.textContent = `Music ${yes ? "on" : "off"}`; b.setAttribute("aria-pressed", String(yes)); i.value = vol(); i.style.setProperty("--v", `calc(8px + (100% - 16px) * ${vol() / 100})`); o.textContent = vol() + "%"; }; w.draw();
    b.onclick = e => { me.set(!on()); if (e.detail) b.blur(); }; i.oninput = () => me.level(+i.value); i.onpointerup = () => i.blur(); // give the keys back to the game
    w.onkeydown = e => { if (e.key !== "Escape") e.stopPropagation(); }; return w;
  }
  const me = { on, vol, slider, level(v) { save("msMusicVol", v); if (v && !on()) { save("msMusic", true); save("msMuted", false); } run(true); show(); }, draw() {}, mood(m) { mood = m; run(); }, track(name, fresh) { if (!LOOPS[name] || name === now) return; now = name; if (fresh && decks[name]) decks[name].at = 0; run(); }, duck(s) { if (c) { quiet = c.currentTime + s; run(); } }, set(yes) { save("msMusic", yes); if (yes) { save("msMuted", false); if (!vol()) save("msMusicVol", USUAL); } run(); show(); }, get playing() { return !!(c && decks[now] && decks[now].on); }, get song() { return now; } };
  return me;
};
NOVA_MUSIC.LOOPS = LOOPS;
})();
