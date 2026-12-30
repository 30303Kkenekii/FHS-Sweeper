#!/usr/bin/env python3
"""Stamps the Nova pages with a build id so open pages can tell when a newer version is live.

The id is a hash of the site files (with old stamps blanked out), so it changes whenever the
content does. It goes into version.json, a <meta name="nova-build"> tag on each page, and a
?b=<id> on the shared files (so browsers fetch the new copies instead of cached ones).

  python3 tools/stamp.py          update the stamps
  python3 tools/stamp.py --check  fail if a stamp is missing or out of date (the GitHub check runs this)
"""
import hashlib, json, os, re, sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PAGES = ["index.html", "sweepverse.html", "duckworks.html", "boxedin.html", "gridpaint.html", "skyhook.html", "quicksand.html", "depth.html", "cloudnine.html", "duel.html"]
SHARED = ["shared.js", "themes.js", "news.js", "duckworks.js", "duckart.js", "duckfloor.js", "duckisle.js", "ducktech.js", "music.js", "nova.js", "nova.css", "skyhook.js", "skylook.js", "divelook.js", "boxeval.js", "quicksand.js", "quicksand-bots.js", "depthfish.js", "depthfish2.js", "depthart.js", "depthart2.js", "depthmore.js", "depthmoreart.js", "depthabyss.js", "depthabyssart.js", "depth.js", "depth-bots.js", "depthsound.js", "party.js", "lapse.js", "race.js", "play.css", "kites.js", "cloudnine.js", "duel.js", "duelart.js", "hubcards.js"]
META = re.compile(r'<meta name="nova-build" content="[^"]*">\n')
REF = re.compile(r'((?:src|href)="(?:%s))(?:\?b=[0-9a-f]*)?(")' % "|".join(re.escape(f) for f in SHARED))

def read(f):
    with open(os.path.join(ROOT, f), encoding="utf-8") as h:
        return h.read()

def blank(text):  # the content without any stamp, so the hash only depends on real changes
    return REF.sub(r"\1\2", META.sub("", text))

def build_id():
    h = hashlib.sha256()
    for f in PAGES + SHARED:
        h.update(f.encode() + b"\0" + blank(read(f)).encode("utf-8") + b"\0")
    return h.hexdigest()[:12]

def stamped(text, b):
    text = blank(text).replace('<meta charset="utf-8">\n', f'<meta charset="utf-8">\n<meta name="nova-build" content="{b}">\n', 1)
    return REF.sub(lambda m: f"{m.group(1)}?b={b}{m.group(2)}", text)

def main():
    b = build_id()
    want = {f: stamped(read(f), b) for f in PAGES}
    want["version.json"] = json.dumps({"b": b}) + "\n"
    if "--check" in sys.argv:
        bad = [f for f, t in want.items() if not os.path.exists(os.path.join(ROOT, f)) or read(f) != t]
        if bad:
            print("Out of date build stamp in: " + ", ".join(bad) + "\nRun: python3 tools/stamp.py")
            sys.exit(1)
        print("Build stamp OK:", b)
        return
    for f, t in want.items():
        with open(os.path.join(ROOT, f), "w", encoding="utf-8") as h:
            h.write(t)
    print("Stamped build", b)

if __name__ == "__main__":
    main()
