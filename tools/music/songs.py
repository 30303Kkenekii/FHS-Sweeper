"""The music of Nova, written out by hand. Every game has its own little band. `python3 songs.py sv du` renders those songs, no names = all of them.
Writes ../../music/<song>.mp3 and prints the length of the loop in seconds (it belongs in LOOPS in music.js)."""
import sys, os
from concurrent.futures import ProcessPoolExecutor
from studio import *
LINT = []
def lead(s, p, t, text, chords, v=78, up=0, beats=4, unit=1., legato=.96):  # a melody; also notes where it rubs against the chord
    for i, x in enumerate(text.replace("|", " ").split()):
        a, _, d = x.partition("/"); d = float(d or 1) * unit
        if a != "r" and d >= 1 and chords:
            b = min(len(chords) - 1, int((t0 := (sum(float((y.partition("/")[2]) or 1) * unit for y in text.replace("|", " ").split()[:i]))) // beats)); cs = chords[b]; c = cs[min(len(cs) - 1, int((t0 % beats) / beats * len(cs)))]; pc = n(a) % 12
            if any((pc - c.root - k) % 12 == 1 for k in c.iv) and (pc - c.root) % 12 not in [k % 12 for k in c.iv]: LINT.append((a, c.name, "bar", b + 1, "beat", t0 % beats))
    return p.tune(t, text, v, up, legato, unit)
def each(ch, t, beats=4):  # (time, length, chord) for a list of bars
    for b, cs in enumerate(ch):
        for j, c in enumerate(cs): yield t + b * beats + j * beats / len(cs), beats / len(cs), c
def pad(p, ch, t, lo=48, v=52, beats=4, k=None):
    for a, d, c in each(ch, t, beats): [p.add(a, x, d * 1.02, v) for x in c.close(lo, k)]
def hits(p, note, t, text, v, step=.25):  # "x.o." = loud, soft, nothing
    for i, x in enumerate(text.replace(" ", "")):
        if x != ".": p.add(t + i * step, note, step * .9, {"x": v, "o": v * .62, "g": v * .38, "X": min(127, v * 1.2)}[x])

def sv():  # Sweepverse, "Watch Your Step": a piano trio on tiptoe. Upright bass, brushes, a jazz guitar that answers
    s = Song(126, 31, swing=.3, grid=.5); P = s.part(0, 1., -.12, .22, hi=5200, wide=.15, late=.006); L = s.part(0, .8, -.2, .2, hi=3200); B = s.part(32, 1.08, .05, .08, hi=1900, late=.007); D = s.part(40, .74, .1, .22, drums=True, hi=9500, late=.005); G = s.part(26, .92, .3, .28, hi=3400, late=.01); V = s.part(11, .5, .4, .5, hi=4200)
    A = bars("Dm6 | Em7b5 A7b9 | Dm6 | Em7b5 A7b9 | Gm7 | C9 | Fmaj7 | Em7b5 A7b9"); A2 = bars("Dm6 | Em7b5 A7b9 | Dm6 | Em7b5 A7b9 | Bbmaj7 | Em7b5 A7b9 | Dm6 | Dm6"); Q = bars("Gm7 | C9 | Fmaj7 | D7b9 | Gm7 | C9 | Fmaj7 | Em7b5 A7b9")
    def walk(ch, t, v=76, two=False):  # a walking bass: root, two notes of the chord, a step into the next root
        seq = list(each(ch, t))
        for k, (a, d, c) in enumerate(seq):
            r = c.bass(31); nx = (seq[k + 1][2] if k + 1 < len(seq) else ch[0][0]).bass(31); f = r + (6 if 6 in c.iv else 7); th = r + c.iv[1]
            if two: B.add(a, r, d * .45, v); (B.add(a + 2, f if f < 44 else f - 12, 1.7, v - 8) if d > 3 else 0); continue
            into = nx + (1 if (k % 2 == 0) == (nx < 40) else -1); line = [r, into] if d < 3 else [[r, th, f, into], [r, f, th, into], [r, r + 12 if r < 36 else f, f, into]][k % 3]
            for i, y in enumerate(line): B.add(a + i, y, .92, v + (4 if i == 0 else -2 if i % 2 else 0))
            if k % 5 == 3: B.add(a + d - .5, line[-1], .3, v - 22)
    def brush(t, k, ride=False, lift=True):
        for b in range(k):
            a = t + b * 4; hits(D, 40, a, "x.......x.......", 34); hits(D, 38, a, "....x.......x...", 40); hits(D, 44, a, "....x.......x...", 40); (hits(D, 51, a, "x...x.o.x...x.o.", 34) if ride else hits(D, 38, a, "x.....o.x.....o.", 24)); hits(D, 36, a, "x.......o.......", 26)
            if lift and b % 8 == 7: hits(D, 38, a, "........o.x.x.x.", 40)
    def comp(ch, t, v=46, p=0):  # the left hand says little
        for k, (a, d, c) in enumerate(each(ch, t)):
            q = c.close(50, 4, True)[:3]
            for o, l in ([(0, .3), (1.5, .9)] if d > 3 and (k + p) % 2 == 0 else [(.5 * 3, .3), (2.5 + .5, .6)] if d > 3 else [(.5, .8)]): [L.add(a + o + u * .004, y, l, v + (3 if o else 0)) for u, y in enumerate(q)]
    h1 = "r/.5 A4/.5 C#5/.5 D5/.5 F5/.6 r/1.4 | r/.5 D5/.5 E5/.5 G5/.5 Bb4/.6 r/1.4 | r/.5 A4/.5 C#5/.5 D5/.5 A5/.6 r/1.4 | G5/.5 F5/.5 E5/.5 D5/.5 C#5/1 r/1 | r/.5 D5/.5 F5/.5 G5/.5 Bb5/1 A5/.5 G5/.5 | E5/1.5 D5/.5 C5/1 r/1 | r/.5 C5/.5 E5/.5 G5/.5 A5/1 G5/.5 E5/.5 | D5/.5 Bb4/.5 G4/.5 Bb4/.5 A4/1 r/1"
    h2 = " | ".join(h1.split(" | ")[:4]) + " | r/.5 D5/.5 F5/.5 A5/.5 D6/1 A5/1 | G5/.5 E5/.5 D5/1 C#5/.5 E5/.5 G5/1 | F5/.5 E5/.5 D5/1.5 r/1.5 | r/1.5 A4/.5 F4/.5 E4/.5 D4/.6 r/.4"
    b1 = "Bb4/1.5 D5/.5 F5/1 D5/1 | E5/1.5 D5/.5 Bb4/1 G4/1 | A4/1.5 C5/.5 E5/1 C5/1 | F#5/1 Eb5/1 C5/1 A4/1 | Bb4/1.5 D5/.5 F5/1 A5/1 | G5/1.5 E5/.5 D5/1 Bb4/1 | A4/1 C5/1 E5/1 G5/1 | Bb5/.5 G5/.5 E5/1 C#5/.5 Bb4/.5 A4/1"
    g1 = "r/1 A4/.5 B4/.5 D5/1 F5/.5 E5/.5 | D5/.5 Bb4/.5 G4/1 r/.5 C#5/.5 E5/1 | F5/1.5 D5/.5 A4/1 r/1 | r/.5 G4/.5 Bb4/.5 D5/.5 C#5/.5 Bb4/.5 G4/1 | F4/.5 G4/.5 Bb4/.5 D5/.5 F5/1 D5/1 | E5/.5 D5/.5 C5/.5 Bb4/.5 G4/1 r/1 | A4/.5 C5/.5 E5/1 G5/.5 E5/.5 C5/1 | Bb4/1 G4/1 C#5/1 E5/1"
    g2 = "D5/1.5 A4/.5 F4/1 r/1 | r/.5 E4/.5 G4/.5 Bb4/.5 C#5/1 A4/1 | B4/.5 D5/.5 F5/1 A5/1.5 F5/.5 | E5/.5 D5/.5 Bb4/1 A4/.5 G4/.5 E4/1 | F4/.5 A4/.5 D5/.5 F5/.5 A5/1 F5/1 | E5/.5 G5/.5 E5/.5 D5/.5 C#5/1 Bb4/1 | A4/2 F4/1 D4/1 | r/4"
    p1 = "r/.5 G5/.5 F5/.5 D5/.5 Bb4/1 r/1 | r/.5 E5/.5 D5/.5 Bb4/.5 G4/1 C5/1 | E5/.5 G5/.5 A5/.5 C6/.5 A5/1 r/1 | F#5/.5 A5/.5 Eb5/.5 C5/.5 A4/1 r/1 | D5/1 F5/.5 G5/.5 Bb5/1 G5/1 | E5/.5 G5/.5 D5/.5 E5/.5 C5/2 | A5/1.5 G5/.5 E5/1 C5/1 | D5/.5 E5/.5 G5/1 E5/.5 C#5/.5 A4/1"
    def answer(t):  # the guitar fills the holes of the tune
        for a, x in ((2.5, "A3 D4 F4"), (6.5, "C#4 G4"), (10.5, "D4 F4 A4"), (14.5, "G3 C#4 E4")): [G.add(t + a + i * .5, n(y), .4, 56) for i, y in enumerate(x.split())]
    t = 0; walk(A[:4], t, 74, True); brush(t, 4); answer(t); t += 16
    walk(A, t, 74, True); brush(t, 8); comp(A, t, 42); lead(s, P, t, h1, A, 74, legato=.8); t += 32
    walk(A2, t); brush(t, 8); comp(A2, t, 44, 1); lead(s, P, t, h2, A2, 78, legato=.8); answer(t); t += 32
    walk(Q, t); brush(t, 8, True); comp(Q, t, 42); lead(s, P, t, b1, Q, 74); lead(s, G, t, b1, Q, 50, -12); t += 32
    walk(A2, t); brush(t, 8, True); comp(A2, t, 42, 1); lead(s, P, t, h2, A2, 76, legato=.8); answer(t); t += 32
    walk(A, t); brush(t, 8, True); comp(A, t, 38); lead(s, G, t, g1, A, 78, legato=.9); t += 32
    walk(A2, t); brush(t, 8, True); comp(A2, t, 40, 1); lead(s, G, t, g2, A2, 80, legato=.9); t += 32
    walk(Q, t); brush(t, 8, True); comp(Q, t, 42); lead(s, P, t, p1, Q, 78, legato=.88); [V.add(a, y, d * .9, 40) for a, d, c in each(Q, t) for y in c.close(65, 4, True)[:2]]; t += 32
    walk(A2, t, 72, True); brush(t, 8); comp(A2, t, 40); lead(s, P, t, h2, A2, 70, legato=.8); answer(t); [V.add(t + 28 + i * .5, n(x), 2.5, 44) for i, x in enumerate(["A4", "D5", "F5", "A5"])]
    return s, t + 32, dict(room=1.1, bright=5600)

def qs():  # Quicksand, "Caravan of Glass": an oud, a frame drum and a reed flute in the desert mode Hijaz
    s = Song(88, 5); O = s.part(24, 1.05, -.18, .3, hi=4200, late=.012); O2 = s.part(25, .75, .3, .3, hi=3800); N = s.part(77, .46, .2, .65, hi=4200); D = s.part(48, 1., 0, .3, drums=True, hi=6500); K = s.part(42, .67, .05, .4, hi=1600); Z = s.part(15, 1.34, .4, .5, hi=5000); X = s.part(0, 1.59, .3, .4, drums=True, lo=2000, hi=9000)
    t = 0; r1 = "D3/.5 D4/.25 Eb4/.25 F#4/.5 G4/.5 F#4/.25 Eb4/.25 D4/.5 C4/.5 D4/.5 | D3/.5 A3/.25 D4/.25 Eb4/.5 F#4/.5 Eb4/.5 D4/1 r/.5"
    r2 = "G3/.5 G4/.25 A4/.25 Bb4/.5 A4/.5 G4/.25 F#4/.25 G4/.5 A4/.5 G4/.5 | F#4/.5 Eb4/.25 F#4/.25 G4/.5 F#4/.5 Eb4/.5 D4/1 r/.5"
    r3 = "C4/.5 C4/.25 D4/.25 Eb4/.5 G4/.5 F#4/.5 Eb4/.5 D4/.5 C4/.5 | D3/.5 A3/.5 D4/1.5 A3/.5 F#3/.5 A3/.5"
    def drum(t, k, full):
        for b in range(k):
            a = t + b * 4; hits(D, 64, a, "x..... ..x...o...", 84); hits(D, 62, a, "..o...x.....x.o.", 62 if full else 44)
            if full: hits(D, 60, a, "...g.g...g.g...g", 60); hits(X, 54, a, "..o...x...o...x.", 30)
            if b % 4 == 3: hits(D, 63, a + 3, "xoxo", 58)
    def drone(t, k, root="D2"): [(K.add(t + i * 8, n(root), 8.1, 58), K.add(t + i * 8, n(root) + 7, 8.1, 46), K.swell(t + i * 8, 8, 60, 92, 60)) for i in range(k)]
    f1 = "A4/2 Bb4/.5 A4/.5 G4/1 | F#4/1.5 G4/.5 A4/2 | D5/1.5 C5/.5 Bb4/1 A4/1 | G4/.5 F#4/.5 Eb4/1 D4/2 | r/1 D4/.5 Eb4/.5 F#4/1 G4/1 | A4/2.5 Bb4/.5 C5/.5 Bb4/.5 | A4/1 G4/.5 F#4/.5 G4/1 Eb4/1 | D4/4"
    f2 = "D5/2 Eb5/.5 D5/.5 C5/1 | Bb4/1 A4/1 G4/2 | A4/1.5 Bb4/.5 C5/1 D5/1 | Bb4/.5 A4/.5 G4/1 A4/2 | G4/1 A4/.5 Bb4/.5 A4/1 G4/1 | F#4/2 Eb4/1 F#4/1 | G4/1 F#4/.5 Eb4/.5 F#4/1 Eb4/1 | D4/4"
    drone(t, 4); [O.tune(t + i * 8, r1, 80 - 6 * (i % 2)) for i in range(2)]; drum(t + 8, 6, False); O.tune(t + 16, r2, 80); O.tune(t + 24, r1, 78); t += 32
    drone(t, 4); drum(t, 8, True); [O.tune(t + i * 8, r, 70) for i, r in enumerate([r1, r1, r2, r3])]; N.tune(t, f1, 80); t += 32
    drone(t, 2, "G2"); drone(t + 16, 2); drum(t, 8, True); [O.tune(t + i * 8, r, 72) for i, r in enumerate([r2, r2, r3, r1])]; N.tune(t, f2, 84); [O2.tune(t + i * 8, r, 60, 12) for i, r in enumerate([r2, r2, r3, r1])]; t += 32
    drone(t, 4); drum(t, 6, False); [O.tune(t + i * 8, r, 74) for i, r in enumerate([r1, r2, r3, r1])]; [O2.tune(t + i * 16, "r/4 | r/2 A4/.25 Bb4/.25 A4/.25 G4/.25 F#4/1 | r/4 | r/2 D5/.25 C5/.25 Bb4/.25 A4/.25 G4/1", 58) for i in range(2)]; [Z.tune(t + 6 + i * 8, x, 48) for i, x in enumerate(["D5/.5 A4/1.5", "G4/.5 D5/1.5", "Eb5/.5 C5/1.5", "A4/.5 D5/1.5"])]
    return s, t + 32, dict(room=2.0, bright=3800)

def sk():  # Skyhook, "Last Bus Home": a lazy beat, an electric piano, an upright bass
    s = Song(82, 7, swing=.2, grid=.25); E = s.part(4, .9, -.12, .24, hi=2700, wide=.25, late=.014); B = s.part(32, .91, 0, .06, hi=1500, late=.01); D = s.part(8, .60, 0, .1, drums=True, hi=6200, soft=.12, late=.006); G = s.part(26, .98, .28, .32, hi=3000, late=.016); T = s.part(59, .53, -.3, .5, hi=3400); V = s.part(11, .95, .4, .5, hi=4000)
    A = bars("Dm9 | G13 | Cmaj9 | Am9"); Q = bars("Fmaj9 | Em7 A7b9 | Dm9 | G13"); W = bars("Dm9 | G13 | Em7 A7b9 | Dm9 G13")
    def keys(ch, t, v=54):
        for a, d, c in each(ch, t):
            q = c.close(53, None, True); [E.add(a + i * .015, x, min(1.6, d - .2), v) for i, x in enumerate(q)]; [E.add(a + 1.75 + i * .012, x, .5, v - 12) for i, x in enumerate(q)] if d > 3 else 0; [E.add(a + 2.5 + i * .012, x, 1.3, v - 6) for i, x in enumerate(q)] if d > 3 else 0
    def bass(ch, t):
        for a, d, c in each(ch, t): r = c.bass(31); B.add(a, r, 1.3, 84); B.add(a + 1.5, r + (7 if r < 38 else -5), .4, 62); (B.add(a + 2.5, r, .9, 72), B.add(a + 3.5, r + 12 if r < 33 else r + 7, .4, 60)) if d > 3 else 0
    def beat(t, k, full=True):
        for b in range(k):
            a = t + b * 4; hits(D, 36, a, "x......o..x....." if b % 2 == 0 else "x......o..x..o..", 92); hits(D, 38, a, "....x.......x..g" if b % 4 == 3 else "....x..g....x...", 74)
            if full: hits(D, 42, a, "x.o.x.ogx.o.x.o.", 46)
            if b % 8 == 7: D.add(a + 3.5, 46, .4, 40)
    g1 = "A4/.75 C5/.25 D5/.5 C5/.5 A4/.5 G4/1.5 | r/.5 E4/.5 G4/.5 A4/.5 B4/2 | r/.5 G4/.5 B4/.5 D5/.5 E5/.75 D5/.25 B4/1 | C5/.5 B4/.5 G4/.5 E4/2.5"
    g2 = "A4/.5 C5/.5 E5/1 D5/.5 C5/1.5 | B4/.5 G4/.5 E4/1 G4/.5 A4/1.5 | F4/.5 A4/.5 C5/.5 E5/.5 D5/2 | B4/.5 A4/.5 G4/.5 E4/.5 D4/2"
    t = 0; keys(A * 2, t); beat(t + 16, 4, False); bass(A, t + 16); t += 32
    keys(A * 2, t); bass(A * 2, t); beat(t, 8); lead(s, G, t, g1, A, 74); lead(s, G, t + 16, g1.replace("E4/2.5", "G4/.5 A4/2"), A, 70); t += 32
    keys(Q + W, t, 56); bass(Q + W, t); beat(t, 8); lead(s, G, t, g2, Q, 72); lead(s, T, t + 16, "r/1 F5/1 E5/.5 D5/1.5 | B4/1 D5/1 E5/2 | r/1 D5/.5 B4/.5 C#5/2 | D5/1.5 C5/.5 B4/2", W, 66); t += 32
    keys(A * 2, t, 50); bass(A * 2, t); beat(t, 7); [V.tune(t + i * 16, "r/2 C5/.5 E5/.5 A5/1 | r/2 B5/.5 A5/.5 E5/1 | r/2 D5/.5 G5/.5 B5/1 | r/2 C6/.5 B5/.5 G5/1", 56) for i in range(2)]; lead(s, G, t + 16, g1, A, 62)
    return s, t + 32, dict(room=1.3, bright=3600)

def du():  # Duel, "Two at the Rail": a shanty in 6/8 with squeezebox, fiddle, banjo and boots on a deck
    s = Song(276, 9); A = s.part(21, .60, -.25, .25, hi=4200); F = s.part(110, .79, .25, .4, hi=5500); J = s.part(105, .38, .38, .2, hi=5000); G = s.part(25, .62, -.35, .2, hi=5200); B = s.part(32, .53, 0, .1, hi=1600); K = s.part(0, .87, 0, .35, drums=True, hi=5200, late=.012); W = s.part(72, .25, .1, .5, hi=6000)
    V = bars("Dm | C | Dm | Am | Dm | C | F C | Dm"); R = bars("F | C | Dm | Am | Bb | F | C | Dm")
    def band(ch, t, full):
        for i, (a, d, c) in enumerate(each(ch, t, 6)):
            r = c.bass(36); B.add(a, r, 2.4, 86); B.add(a + 3, r + (7 if r < 42 else -5), 2.2, 72) if d > 3 else 0; q = c.close(50)
            for h in range(int(d / 3)): [G.add(a + h * 3 + u * .05, x, 1.6, 62) for u, x in enumerate(c.close(48) + [c.close(48)[0] + 12])]; [G.add(a + h * 3 + 2 + u * .04, x, .8, 46) for u, x in enumerate(c.close(55))]
            [A.add(a, x, d * .93, 52) for x in c.close(57)]
            if full: arp = c.close(62) + [c.close(62)[0] + 12]; [J.add(a + h, arp[[0, 2, 3, 1, 2, 3][h]], .9, 58 + 8 * (h % 3 == 0)) for h in range(int(d))]
    def boots(t, k, full):
        for b in range(k):
            a = t + b * 6; hits(K, 36, a, "x.....", 88, 1); hits(K, 41, a, "x..o..", 52, 1); hits(K, 39 if full else 37, a, "...x..", 40, 1)
            if full: hits(K, 54, a, "o.gx.g", 34, 1)
    m1 = "D5/2 E5/1 F5/2 E5/1 | C5/2 D5/1 E5/3 | D5/1 A4/1 D5/1 F5/2 D5/1 | E5/3 A4/3 | D5/2 E5/1 F5/2 G5/1 | E5/2 C5/1 G4/3 | A4/1 C5/1 F5/1 E5/2 C5/1 | D5/6"
    m2 = "A5/2 G5/1 F5/2 A5/1 | G5/2 E5/1 C5/3 | F5/2 E5/1 D5/2 F5/1 | E5/3 C5/3 | D5/1 F5/1 Bb5/1 A5/2 F5/1 | A5/2 F5/1 C5/3 | E5/2 F5/1 G5/2 E5/1 | D5/6"
    t = 0; band(V, t, False); boots(t, 8, False); lead(s, A, t, m1, V, 78, beats=6); t += 48
    band(V, t, True); boots(t, 8, True); lead(s, F, t, m1, V, 76, beats=6); t += 48
    band(R, t, True); boots(t, 8, True); lead(s, F, t, m2, R, 80, beats=6); lead(s, W, t, m2, R, 62, beats=6); t += 48
    band(R, t, False); boots(t, 8, False); lead(s, A, t, m2, R, 74, beats=6); t += 48
    band(V, t, True); boots(t, 8, True); lead(s, F, t, m1, V, 78, beats=6); lead(s, F, t, "F4/6 | E4/6 | F4/6 | C5/6 | A4/6 | G4/6 | C5/3 G4/3 | F4/6", None, 56); t += 48
    band(V, t, False); lead(s, W, t, m1, V, 66, beats=6); boots(t, 7, False)
    return s, t + 48, dict(room=1.4, bright=4600)

def bx():  # Boxed In, "Margins": plucked strings and a clarinet, passing notes in the back row
    s = Song(116, 11); Z = s.part(45, 1.15, -.15, .35, hi=5200); C = s.part(71, .52, .15, .4, hi=4200); B = s.part(32, .60, 0, .15, hi=1500); G = s.part(9, .80, .4, .6); M = s.part(12, .55, -.35, .35, hi=4000); H = s.part(70, .3, .3, .35, hi=2400)
    A = bars("G | Em7 | Am7 | D7 | G/B | C | Am7 D7 | G"); Q = bars("C | D/C | Bm7 | Em7 | Am7 | D7 | Gmaj7 | D7sus D7")
    def oom(ch, t, v=66):
        for a, d, c in each(ch, t, 3):
            Z.add(a, c.bass(43), .5, v + 8); B.add(a, c.bass(31), min(d, 1.6), 74); q = c.close(55, 3)
            for h in ((1, 2) if d > 2 else (1,)): [Z.add(a + h, x, .4, v - 12) for x in q] if a + h < a + d + .1 else 0
    m1 = "D5/2 B4/1 | G4/1 B4/1 E5/1 | D5/1 C5/1 A4/1 | F#4/2 A4/1 | B4/1 D5/1 G5/1 | E5/2 C5/1 | E5/.5 D5/.5 C5/.5 A4/.5 F#4/1 | G4/3"
    m2 = "E5/2 G5/1 | F#5/2 D5/1 | D5/1 F#5/1 B5/1 | G5/2 E5/1 | C5/1 E5/1 A5/1 | F#5/2 D5/1 | B4/1 D5/1 F#5/1 | G5/1 F#5/1 D5/1"
    t = 0; oom(A, t); lead(s, M, t, m1, A, 72, beats=3); t += 24; oom(A, t); lead(s, C, t, m1, A, 74, beats=3); t += 24
    oom(Q, t); lead(s, C, t, m2, Q, 78, beats=3); lead(s, H, t, "G3/3 | A3/3 | F#3/3 | G3/3 | E3/3 | F#3/3 | F#3/3 | G3/2 F#3/1", Q, 66, beats=3); t += 24; oom(A, t); lead(s, C, t, m1, A, 72, beats=3)
    for a, d, c in each(A, t, 3): [M.add(a + i * .5, (c.close(60) + [c.close(60)[0] + 12] * 3)[[0, 1, 2, 3, 2, 1][i]], .5, 48) for i in range(int(d * 2))]
    t += 24; oom(Q, t, 60); lead(s, M, t, m2, Q, 66, beats=3); [G.add(t + i * 6 + 2, n(x), 2, 44) for i, x in enumerate(["G6", "B6", "E6", "D6"])]; t += 24
    oom(A, t); lead(s, C, t, m1, A, 74, beats=3); lead(s, H, t, "B3/3 | B3/3 | C4/3 | A3/3 | G3/3 | G3/3 | A3/1.5 F#3/1.5 | G3/3", A, 62, beats=3); t += 24
    for a, d, c in each(A, t, 3): [Z.add(a + i * .5, (c.close(55) + [c.close(55)[0] + 12] * 3)[[0, 1, 2, 3, 2, 1][i]], .4, 58) for i in range(int(d * 2))]; B.add(a, c.bass(31), d * .8, 66)
    [G.add(t + i * 3, n(x), 2, 42) for i, x in enumerate(["D6", "G6", "E6", "F#6", "G6", "E6", "D6", "G6"])]
    return s, t + 24, dict(room=1.5, bright=4400)

def gp():  # Gridpaint, "Wet Paint": a small bossa with nylon guitar, vibraphone and flute
    s = Song(124, 13); G = s.part(24, .85, -.28, .22, hi=5000, late=.01); V = s.part(11, 1.00, .3, .4, hi=5000); F = s.part(73, .45, .1, .5, hi=5200); B = s.part(32, .66, 0, .08, hi=1500); D = s.part(40, .79, .1, .2, drums=True, hi=9000, late=.005); E = s.part(4, .38, -.05, .35, hi=2400)
    A = bars("Fmaj9 | Fmaj9 | G13 | G13 | Gm9 | C9 | Fmaj9 | Gm9 C9"); Q = bars("Bbmaj7 | Bbm6 | Am7 | D7b9 | Gm9 | C9 | Fmaj9 | Gm9 C9")
    def gtr(ch, t, v=56):
        for b, cs in enumerate(ch):
            for h, st in enumerate(["x..x..x.", "..x..x.."] if 1 else 0): pass
            for i, x in enumerate("x..x..x...x..x.." if b % 2 == 0 else "..x...x...x..x.."):
                if x == "x": c = cs[min(len(cs) - 1, i // 8 if len(cs) > 1 else 0)]; [G.add(t + b * 4 + i * .25 + u * .008, y, .55, v + (6 if i % 4 == 0 else 0)) for u, y in enumerate(c.close(52, None, True)[:4])]
        for a, d, c in each(ch, t): r = c.bass(33); f = r + (7 if r < 40 else -5); B.add(a, r, 1.3, 78); (B.add(a + 1.5, f, .4, 60), B.add(a + 2, f, 1.3, 72), B.add(a + 3.5, r, .4, 58)) if d > 3 else 0
    def kit(t, k):
        for b in range(k): a = t + b * 4; hits(D, 70, a, "xoxoxoxoxoxoxoxo", 34); hits(D, 37, a, "x.....x.....x..." if b % 2 == 0 else "....x.....x.....", 46); hits(D, 36, a, "x.....oxx.....o.", 44)
    m1 = "C5/1.5 A4/.5 G4/2 | r/1 A4/.5 C5/.5 E5/1 D5/1 | B4/1.5 A4/.5 E5/2 | r/1 D5/.5 B4/.5 A4/2 | Bb4/1.5 A4/.5 D5/2 | E5/1 D5/.5 Bb4/.5 G4/2 | A4/1.5 G4/.5 C5/2 | D5/1 Bb4/1 E4/2"
    m2 = "D5/1.5 F5/.5 A5/2 | G5/1.5 F5/.5 Db5/2 | C5/1.5 E5/.5 G5/2 | F#5/1.5 Eb5/.5 C5/2 | D5/1.5 Bb4/.5 A4/2 | G4/1 Bb4/1 D5/1 E5/1 | C5/2 A4/2 | r/1 D5/1 Bb4/1 G4/1"
    t = 0; gtr(A, t); kit(t + 16, 4); t += 32; gtr(A, t); kit(t, 8); lead(s, V, t, m1, A, 70); t += 32
    gtr(Q, t); kit(t, 8); lead(s, F, t, m2, Q, 78); pad(E, Q, t, 53, 40); t += 32; gtr(A, t); kit(t, 8); lead(s, F, t, m1, A, 72); [V.add(a + 2.5 + i * .5, x, 1.5, 48) for a, d, c in each(A, t) if d > 3 for i, x in enumerate(c.close(65)[1:4])]; t += 32
    gtr(Q, t); kit(t, 8); lead(s, V, t, m2, Q, 72); pad(E, Q, t, 53, 42); t += 32; gtr(A, t, 50); kit(t, 6); lead(s, V, t + 16, " | ".join(m1.split(" | ")[4:]), A[4:], 62)
    return s, t + 32, dict(room=1.5, bright=5200)

def c9():  # Cloud Nine, "Above the Weather": harp, thumb piano, soft voices, a flute that takes its time
    s = Song(66, 15); H = s.part(46, .95, -.2, .5, hi=6000); K = s.part(108, .71, .32, .5, hi=5200); S = s.part(49, .53, 0, .75, hi=3200); O = s.part(52, .41, .05, .85, hi=2600); F = s.part(73, .3, .12, .75, hi=4200); G = s.part(8, .80, -.4, .8); B = s.part(43, .4, 0, .4, hi=900)
    A = bars("Ebmaj9 | Bb/D | Cm9 | Abmaj7 | Eb/G | Abmaj9 | Fm9 | Bb7sus Bb"); Q = bars("Abmaj9 | Gm7 | Fm9 | Ebmaj9 | Abmaj9 | Bb | Cm9 | Bb7sus")
    def harp(ch, t, dens=1):
        for a, d, c in each(ch, t):
            q = c.spread(39); q = q + [x + 12 for x in q[1:]]; pat = [0, 1, 2, 3, 4, 5, 4, 3]; k = int(d * 2)
            for i in range(k): H.add(a + i * .5, q[pat[i % 8] % len(q)], 2.4, (62 if i == 0 else 46) * dens)
    m1 = "G5/3 F5/1 | D5/3 Bb4/1 | Eb5/2 D5/1 G4/1 | C5/4 | Bb4/2 Eb5/1 G5/1 | Eb5/3 C5/1 | Ab5/2 G5/1 C5/1 | Eb5/2 D5/2"
    m2 = "C5/1 Eb5/1 G5/2 | F5/2 D5/2 | Ab5/2 G5/1 F5/1 | G5/3 D5/1 | C5/1 Eb5/1 Bb5/2 | F5/2 D5/2 | G5/2 Eb5/1 D5/1 | F5/4"
    t = 0; harp(A, t); pad(S, A, t, 51, 40, k=3); [K.add(t + 2 + i * 4 + j * .5, n(x), 1, 52) for i in range(8) for j, x in enumerate([["G5", "Bb5", "D6"], ["F5", "Bb5", "D6"], ["G5", "D6", "Eb6"], ["G5", "C6", "Eb6"]][i % 4])] ; t += 32
    harp(A, t); pad(S, A, t, 51, 48); lead(s, F, t, m1, A, 72); [B.add(a, c.bass(27), d, 56) for a, d, c in each(A, t)]; t += 32
    harp(Q, t); pad(S, Q, t, 53, 52); pad(O, Q, t, 60, 46, k=3); lead(s, K, t, m2, Q, 74); [B.add(a, c.bass(27), d, 60) for a, d, c in each(Q, t)]; t += 32
    harp(A, t, .9); pad(S, A, t, 51, 44); pad(O, A, t, 60, 42, k=3); lead(s, K, t, m1, A, 64); [G.add(t + 3 + i * 8, n(x), 3, 42) for i, x in enumerate(["Bb6", "G6", "Eb6", "F6"])]
    return s, t + 32, dict(room=3.4, bright=3800)

def dw():  # Duckworks, "Payday at the Pond": a tuba that means well, plucked strings, a bassoon, a marimba and a clock that keeps the shift
    s = Song(112, 23, swing=.12, grid=.5); T = s.part(58, .62, -.05, .2, hi=1500, late=.012); Z = s.part(45, 1.05, .22, .3, hi=5000); F = s.part(70, .52, -.22, .35, hi=3200); M = s.part(12, .74, .35, .35, hi=4600); C = s.part(71, .42, .15, .45, hi=4200); K = s.part(0, .62, .1, .3, drums=True, hi=6500, late=.005); H = s.part(60, .22, -.3, .6, hi=2000)
    A = bars("G6 | G6 | Am7 | D7 | G6 | E7 | Am7 D7 | G6"); Q = bars("C6 | Cm6 | G6 | E7 | Am7 | D7 | G6 | Am7 D7"); R = bars("Em | B7 | Em | A7 | C6 | Cm6 | G6 E7 | Am7 D7")
    def oom(ch, t, v=70, full=True):
        for a, d, c in each(ch, t):
            r = c.bass(31); f = r + (7 if r < 38 else -5); T.add(a, r, .7, v); (T.add(a + 2, f, .7, v - 8) if d > 3 else 0)
            for o in ([1, 3] if d > 3 else [1]): [Z.add(a + o + u * .006, y, .4, 58 + 3 * full) for u, y in enumerate(c.close(57, 3, True))]
    def clock(t, k, big=True):
        for b in range(k): a = t + b * 4; hits(K, 76, a, "x...o...x...o...", 40); hits(K, 77, a, "..o...o...o...o.", 32); (hits(K, 69, a, "..x...x...x...xo", 28), hits(K, 36, a, "x.......x.......", 42)) if big else 0; (hits(K, 81, a + 3, "x...", 26) if b % 8 == 7 else 0)
    def mar(ch, t, v=50):
        for a, d, c in each(ch, t): q = c.close(67, 4); [M.add(a + i * .5, q[[0, 2, 1, 3, 2, 1, 2, 0][i % 8] % len(q)], .45, v + (6 if i % 4 == 0 else 0)) for i in range(int(d * 2)) if i % 8 != 6]
    m1 = "D3/1 G3/.5 B3/.5 E4/1 D4/1 | B3/.5 D4/.5 B3/.5 G3/.5 E3/1 r/1 | C4/1 E4/.5 C4/.5 A3/1 G3/1 | F#3/.5 A3/.5 C4/1 A3/1 r/1 | D3/1 G3/.5 B3/.5 E4/1 D4/1 | B3/.5 D4/.5 E4/.5 D4/.5 B3/1 G#3/1 | A3/.5 C4/.5 E4/1 D4/.5 C4/.5 A3/1 | G3/2 r/2"
    m2 = "E5/1.5 D5/.5 C5/1 A4/1 | G4/1 A4/.5 C5/.5 Eb5/2 | D5/1.5 E5/.5 D5/1 B4/1 | G#4/1 B4/1 E5/2 | C5/1 E5/.5 C5/.5 A4/1 G4/1 | F#4/1 A4/1 D5/2 | B4/.5 D5/.5 B4/.5 G4/.5 E4/1 D4/1 | E4/1 A4/1 F#4/2"
    m3 = "G4/2 B4/1 E5/1 | D#5/2 B4/2 | E5/1 G5/1 E5/1 B4/1 | C#5/2 A4/2 | C5/1 E5/1 G5/1 E5/1 | Eb5/2 C5/2 | B4/1 D5/1 G#4/1 B4/1 | A4/1 C5/1 A4/2"
    t = 0; oom(A, t, 62, False); clock(t, 8, False); t += 32
    oom(A, t); clock(t, 8); lead(s, F, t, m1, A, 80, legato=.8); t += 32
    oom(Q, t); clock(t, 8); lead(s, C, t, m2, Q, 74, legato=.88); mar(Q, t, 42); t += 32
    oom(A, t); clock(t, 8); lead(s, F, t, m1, A, 78, legato=.8); [M.add(t + 14 + b * 16 + i * .5, n(x), .5, 56) for b in range(2) for i, x in enumerate(["D5", "F#5", "A5"] if b == 0 else ["G5", "D5", "G5"])]; t += 32
    oom(R, t, 64); clock(t, 8, False); lead(s, C, t, m3, R, 72); pad(H, R, t, 50, 46, k=3); mar(R, t, 40); t += 32
    oom(A, t, 72); clock(t, 8); lead(s, M, t, m1, A, 70, 24, legato=.8); lead(s, F, t + 16, " | ".join(m1.split(" | ")[4:]), A[4:], 66, legato=.8)
    return s, t + 32, dict(room=1.3, bright=5200)

# Depth: one tune for the whole game. On the boat a cello plays it alone, in the water it gets a pulse, against a boss it's all brass and drums.
DA = bars("Am | F | C/G | Em | Am | Dm | F | E7sus E"); DB = bars("F | G | Am | Am/G | F | C/E | Dm | E")
THEME = "A3/3 B3/1 | C4/3 A3/1 | G3/2 E4/2 | B3/4 | A3/2 C4/1 E4/1 | F4/3 D4/1 | C4/2 A3/2 | A3/2 G#3/2"
TURN = "C4/2 F4/2 | D4/3 B3/1 | C4/2 E4/2 | A4/4 | A4/2 G4/1 F4/1 | E4/2 G4/2 | F4/2 D4/2 | E4/4"
def fa():
    s = Song(63, 17); C = s.part(42, .75, .1, .5, hi=4200); L = s.part(49, .55, 0, .7, hi=2000); H = s.part(46, .87, -.3, .55, hi=4200); O = s.part(68, .28, .3, .7, hi=3600); P = s.part(0, 1.00, -.1, .6, hi=1700); B = s.part(43, .6, 0, .4, hi=800); Q = s.part(21, .40, .35, .6, hi=2600)
    def arp(ch, t, v=46):
        for a, d, c in each(ch, t): q = c.spread(45); [H.add(a + i, q[[0, 2, 1, 3][i % 4] % len(q)], 3, v + 8 * (i == 0)) for i in range(int(d))]; B.add(a, c.bass(28), d, 60)
    t = 0; arp(DA, t); pad(L, DA, t, 45, 44, k=3); [P.add(t + 2 + i * 8 + j * 1.5, n(x), 4, 44) for i in range(4) for j, x in enumerate([["E5", "C5"], ["G5", "E5"], ["C5", "A4"], ["A4", "G4"]][i])]; t += 32
    arp(DA, t); pad(L, DA, t, 45, 50, k=3); lead(s, C, t, THEME, DA, 80); [C.swell(t + i * 8, 8, 60, 108, 62) for i in range(4)]; t += 32
    arp(DB, t); pad(L, DB, t, 45, 54); lead(s, C, t, TURN, DB, 84); [C.swell(t + i * 8, 8, 64, 112, 66) for i in range(4)]; lead(s, O, t + 16, " | ".join(TURN.split(" | ")[4:]), DB[4:], 62, 12); t += 32
    arp(DA, t, 42); pad(L, DA, t, 45, 46, k=3); lead(s, Q, t, THEME, DA, 58, 12)
    return s, t + 32, dict(room=3.2, bright=2800)
def dive(boss):
    s = Song(132 if boss else 104, 19); L = s.part(48, 1.56, -.2, .3, hi=3400); L2 = s.part(48, 1.38, .25, .3, hi=3000); Z = s.part(45, .99, -.3, .35, hi=3600); B = s.part(43, .85, 0, .2, hi=1400); H = s.part(60, .5, .2, .55, hi=2400); T = s.part(47, .7, .0, .5, hi=2600); K = s.part(116, .85, 0, .45, hi=2200); W = s.part(49, .63, 0, .7, hi=2200); C = s.part(42, .53, .15, .5, hi=3600); R = s.part(57, .34, -.15, .5, hi=2200); X = s.part(0, 4.00, .2, .4, drums=True, lo=300, hi=7000); P = s.part(0, .84, -.1, .6, hi=1800)
    def pulse(p, ch, t, v, lo=45, pat="x.oxo.xo", st=.5):
        for a, d, c in each(ch, t):
            q = c.close(lo, 3)
            for i in range(int(d / st)):
                x = pat[(i + int((a - t) / st)) % len(pat)]
                if x != ".": p.add(a + i * st, q[0] if x == "x" else q[1 + (i // 2) % 2], st * .55, v if x == "x" else v - 16)
    def low(ch, t, v=70, eighth=False):
        for a, d, c in each(ch, t): r = c.bass(28); [B.add(a + i * .5, r, .42, v - (0 if i % 4 == 0 else 14)) for i in range(int(d * 2))] if eighth else (B.add(a, r, d * .96, v))
    def drum(t, k, big):
        for b in range(k):
            a = t + b * 4; hits(K, 45, a, "x...o.x...x.o..." if not big else "x.ox..x.o.x.x.oo", 88 if big else 66); hits(X, 70, a, "o.g.o.g.o.g.o.g." if not big else "ogogogogogogogog", 40)
            if b % 4 == 3: hits(K, 52, a + 2, "o.oxo.xx" if big else "....o.x.", 74)
            if big and b % 8 == 0: T.add(a, 33, 3, 86); X.add(a, 49, 3, 40)
    t = 0
    if not boss:
        pulse(Z, DA, t, 64); low(DA, t); pad(W, DA, t, 48, 40, k=3); drum(t + 16, 4, False); t += 32
        pulse(Z, DA, t, 68); pulse(L, DA, t, 46, 57, "o.x.o.x."); low(DA, t); drum(t, 8, False); lead(s, C, t, THEME, DA, 78); pad(W, DA, t, 48, 42, k=3); t += 32
        pulse(Z, DB, t, 70); pulse(L, DB, t, 52, 57, "xoxoxoxo"); low(DB, t, 74, True); drum(t, 8, False); lead(s, H, t, TURN, DB, 74); pad(W, DB, t, 48, 46, k=3); t += 32
        pulse(Z, DA, t, 60); low(DA, t); drum(t, 6, False); [P.add(t + i * 4 + j, x, 3, 44) for i, cs in enumerate(DA) for j, x in enumerate([y + 12 for y in cs[0].close(57)][:3])]; lead(s, C, t + 16, " | ".join(THEME.split(" | ")[4:]), DA[4:], 70); t += 32
        pulse(Z, DB, t, 70); pulse(L2, DB, t, 50, 57, "xoxoxoxo"); low(DB, t, 74, True); drum(t, 8, False); lead(s, C, t, TURN, DB, 80); lead(s, H, t, "A3/4 | G3/4 | A3/4 | A3/4 | C4/4 | G3/4 | A3/4 | G#3/4", DB, 58)
    else:
        pulse(L, DA, t, 76, 45, "xoxxoxxo"); low(DA, t, 80, True); drum(t, 8, True); t += 32
        for ch, m, up in ((DA, THEME, 0), (DB, TURN, 0), (DA, THEME, 0), (DB, TURN, 0)):
            pulse(L, ch, t, 76, 45, "xoxxoxxo"); pulse(L2, ch, t, 60, 57, "xoxoxoxoxoxoxoxo", .25 if m is TURN else .5); low(ch, t, 84, True); drum(t, 8, True); lead(s, H, t, m, ch, 90); lead(s, R, t, m, ch, 74 if m is TURN else 60, up); pad(W, ch, t, 48, 56, k=3); t += 32
        t -= 32
    return s, t + 32, dict(room=2.2, bright=3000)
def fa_dive(): return dive(False)
def fa_boss(): return dive(True)
ALL = dict(sv=sv, qs=qs, sk=sk, du=du, bx=bx, gp=gp, c9=c9, dw=dw, fa=fa, dive=fa_dive, boss=fa_boss)
def make(k):
    LINT.clear(); s, beats, o = ALL[k](); L, g = s.render(beats, out=os.path.join(os.environ.get("OUT", "/tmp"), k), **o); return k, round(L, 3), round(g, 1), list(LINT)
if __name__ == "__main__":
    with ProcessPoolExecutor(3) as ex:
        for r in ex.map(make, sys.argv[1:] or ALL): print(*r)
