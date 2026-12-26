"""Turns written-out notes into a finished recording: real instrument samples (MuseScore General, MIT license), a room, a mix.
Needs: apt-get install fluidsynth musescore-general-soundfont-lossless ffmpeg, pip install numpy scipy mido. See songs.py for the music."""
import os, re, random, subprocess, tempfile, numpy as np, mido
from scipy.io import wavfile
from scipy.signal import butter, sosfilt, fftconvolve
SR, FONT = 44100, "/usr/share/sounds/sf2/MuseScore_General_Full.sf2"
NOTE = dict(C=0, D=2, E=4, F=5, G=7, A=9, B=11)
def n(name):  # "F#4" -> 66
    m = re.match(r"([A-G])([#b]*)(-?\d)$", name); return 12 * (int(m[3]) + 1) + NOTE[m[1]] + m[2].count("#") - m[2].count("b")
KIND = {"": [0, 4, 7], "m": [0, 3, 7], "7": [0, 4, 7, 10], "m7": [0, 3, 7, 10], "maj7": [0, 4, 7, 11], "maj9": [0, 4, 7, 11, 14], "m9": [0, 3, 7, 10, 14], "9": [0, 4, 7, 10, 14], "13": [0, 4, 10, 14, 21], "add9": [0, 4, 7, 14], "sus": [0, 5, 7], "7sus": [0, 5, 7, 10], "6": [0, 4, 7, 9], "m6": [0, 3, 7, 9], "dim": [0, 3, 6, 9], "m7b5": [0, 3, 6, 10], "7b9": [0, 4, 7, 10, 13], "5": [0, 7, 12], "7#9": [0, 4, 10, 15]}
class Chord:
    def __init__(s, t):
        m = re.match(r"([A-G][#b]?)([^/]*)(?:/([A-G][#b]?))?$", t); s.name = t; s.root = n(m[1] + "0") % 12; s.iv = KIND[m[2]]; s.low = n((m[3] or m[1]) + "0") % 12
    def bass(s, lo=28): return lo + (s.low - lo) % 12
    def close(s, lo, k=None, skip_root=False):  # the chord packed closely together, from lo upward
        pcs = [(s.root + i) % 12 for i in s.iv]; pcs = pcs[1:] if skip_root and len(pcs) > 3 else pcs; v = sorted(lo + (p - lo) % 12 for p in pcs); return v[:k] if k else v
    def spread(s, lo): v = [s.bass(lo)]; [v.append(v[-1] + 1 + ((s.root + i) % 12 - v[-1] - 1) % 12) for i in (7 if 7 in s.iv else s.iv[2], s.iv[1], *s.iv[3:], 0)]; return v
def bars(t): return [[Chord(c) for c in b.split()] for b in t.split("|") if b.strip()]
class Part:
    def __init__(s, prog, vol=1., pan=0., room=.25, bank=0, drums=False, lo=30, hi=16000, soft=0, late=.008, wide=0): s.__dict__.update(prog=prog, vol=vol, pan=pan, room=room, bank=bank, drums=drums, lo=lo, hi=hi, soft=soft, late=late, wide=wide, ev=[], cc=[])
    def add(s, t, note, d, v=80): s.ev.append((t, int(note), d, v)); return s
    def tune(s, t, text, v=78, up=0, legato=.96, unit=1., shape=True):  # "D5/1.5 E5/.5 r/1 F#5": note/length in beats. Phrases rise a little and fall away
        toks = [x for x in text.replace("|", " ").split()]; k = 0
        for i, x in enumerate(toks):
            a, _, d = x.partition("/"); d = float(d or 1) * unit
            if a != "r": s.add(t, n(a) + up, d * legato, v + (6 * np.sin(np.pi * i / max(1, len(toks) - 1)) if shape else 0) + (4 if abs(t % 1) < .01 else -3))
            t += d
        return t
    def swell(s, t, d, a=60, b=110, c=60): s.cc += [(t + d * i / 12, 11, a + (b - a) * min(1, i / 6) if i <= 6 else b + (c - b) * (i - 6) / 6) for i in range(13)]; return s
    def pedal(s, t, d): s.cc += [(t + .02, 64, 127), (t + d - .06, 64, 0)]; return s
class Song:
    def __init__(s, bpm, seed=1, swing=0., grid=.5): s.bpm, s.parts, s.swing, s.grid = bpm, [], swing, grid; s.R = random.Random(seed)
    def part(s, *a, **k): p = Part(*a, **k); s.parts.append(p); return p
    def at(s, t): g = s.grid; q = t / g; return t + (s.swing * g if abs(q - round(q)) < .02 and round(q) % 2 else 0)
    def stem(s, p, secs):
        mf, tr = mido.MidiFile(ticks_per_beat=960), mido.MidiTrack(); mf.tracks.append(tr); ch = 9 if p.drums else 0; tr.append(mido.MetaMessage("set_tempo", tempo=int(6e7 / s.bpm)))
        tr.append(mido.Message("control_change", channel=ch, control=0, value=p.bank)); tr.append(mido.Message("program_change", channel=ch, program=p.prog)); evs = [(max(0, t), 0, mido.Message("control_change", channel=ch, control=c, value=int(max(0, min(127, v))))) for t, c, v in p.cc]
        for t, note, d, v in p.ev:
            j = s.R.gauss(0, p.late) * s.bpm / 60; a = max(0, s.at(t) + j); vel = int(max(1, min(127, v + s.R.gauss(0, 3.5)))); evs += [(a, 2, mido.Message("note_on", channel=ch, note=note, velocity=vel)), (a + max(.04, d), 1, mido.Message("note_off", channel=ch, note=note))]
        evs.sort(key=lambda e: (e[0], e[1])); last = 0
        for t, _, m in evs: k = int(t * 960); tr.append(m.copy(time=k - last)); last = k
        with tempfile.TemporaryDirectory() as d:
            mf.save(d + "/a.mid"); subprocess.run(["fluidsynth", "-ni", "-q", "-R", "0", "-C", "0", "-g", "0.6", "-r", str(SR), "-F", d + "/a.wav", FONT, d + "/a.mid"], check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); x = wavfile.read(d + "/a.wav")[1].astype(np.float32) / 32768
        N = int(secs * SR); x = np.pad(x, ((0, max(0, N - len(x))), (0, 0)))[:N]
        if p.lo > 30: x = sosfilt(butter(2, p.lo, "high", fs=SR, output="sos"), x, axis=0)
        if p.hi < 16000: x = sosfilt(butter(2, p.hi, "low", fs=SR, output="sos"), x, axis=0)
        if p.soft: x = np.tanh(x * (1 + p.soft * 4)) / (1 + p.soft * 2)
        if p.wide: k = int(.011 * SR); x[k:, 1] = x[k:, 1] * (1 - p.wide) + x[:-k, 0] * p.wide
        a = (p.pan + 1) * np.pi / 4; return x * np.array([np.cos(a), np.sin(a)]) * 1.41 * p.vol
    def render(s, beats, room=1.8, tail=5., bright=5200, wet=1., db=-23., out="x"):
        length = beats * 60 / s.bpm; secs = length + tail; dry = np.zeros((int(secs * SR), 2)); send = dry.copy()
        for p in s.parts:
            if p.ev: x = s.stem(p, secs); dry += x; send += x * p.room
        r = np.random.default_rng(5); m = int(room * 1.4 * SR); t = np.arange(m) / SR; ir = r.normal(size=(m, 2)) * np.exp(-6.9 * t / room)[:, None]; ir[:int(.004 * SR)] = 0; ir = sosfilt(butter(1, bright, "low", fs=SR, output="sos"), ir, axis=0); ir = sosfilt(butter(1, 180, "high", fs=SR, output="sos"), ir, axis=0); ir /= np.sqrt((ir ** 2).sum(0)); pre = int(.018 * SR); send = np.pad(send, ((pre, 0), (0, 0)))[:len(dry)]
        x = dry + wet * np.stack([fftconvolve(send[:, c], ir[:, c])[:len(dry)] for c in (0, 1)], 1); x = sosfilt(butter(2, 32, "high", fs=SR, output="sos"), x, axis=0)
        e = np.sqrt(sosfilt(butter(1, 4, "low", fs=SR, output="sos"), (x ** 2).mean(1)).clip(1e-9)); ref = np.percentile(e, 70); x *= (np.maximum(e / ref, 1) ** -.45)[:, None]; x *= .5 / np.percentile(np.abs(x), 99.9); x = np.tanh(x * 1.1) / 1.1; f = int(.8 * SR); x[-f:] *= np.linspace(1, 0, f)[:, None]
        w = out + ".wav"; wavfile.write(w, SR, (np.clip(x, -1, 1) * 32000).astype(np.int16)); q = subprocess.run(["ffmpeg", "-hide_banner", "-i", w, "-af", "ebur128", "-f", "null", "-"], capture_output=True, text=True).stderr; lufs = float(re.findall(r"I:\s+(-?[\d.]+) LUFS", q)[-1]); g = db - lufs
        subprocess.run(["ffmpeg", "-y", "-hide_banner", "-loglevel", "error", "-i", w, "-af", f"volume={g}dB,alimiter=limit=0.9:level=0", "-c:a", "libmp3lame", "-b:a", "96k", "-map_metadata", "-1", out + ".mp3"], check=True); return length, g
