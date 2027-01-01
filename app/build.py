#!/usr/bin/env python3
"""Duel as an app of its own: puts duel.html and everything it needs into one file, so the game is inside the app and starts without internet.

  python3 app/build.py <folder with the three firebase-*-compat.js files> <output.html>

The page is the same one as on the site. Only three things are different: window.NOVA_APP is true (no way back to the Nova page, no site chat), there is
no build stamp (so it never looks for updates of the site), and files are written into the page instead of being loaded.
"""
import base64, os, re, sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
FB, OUT = sys.argv[1], sys.argv[2]
TYPES = {".woff2": "font/woff2", ".mp3": "audio/mpeg", ".png": "image/png", ".webp": "image/webp"}

def text(*p):
    with open(os.path.join(*p), encoding="utf-8") as h:
        return h.read()

def data(name):
    with open(os.path.join(ROOT, name), "rb") as h:
        return f"data:{TYPES[os.path.splitext(name)[1]]};base64," + base64.b64encode(h.read()).decode()

def css(t):
    return re.sub(r"url\((?!data:)[\"']?([^)\"'?]+)[^)]*\)", lambda m: f"url({data(m.group(1))})", t)

def script(t):  # nothing inside may end the script block early
    return "<script>" + re.sub(r"</(script)", r"<\\/\1", t, flags=re.I) + "\n</script>"

page = text(ROOT, "duel.html")
page = re.sub(r'<meta name="nova-build"[^>]*>\n', "", page)
page = re.sub(r'<link rel="(?:manifest|apple-touch-icon|icon)"[^>]*>\n', "", page)
page = re.sub(r"<style>(.*?)</style>", lambda m: "<style>" + css(m.group(1)) + "</style>", page, flags=re.S)
page = re.sub(r'<link rel="stylesheet" href="([^"?]+)[^"]*">', lambda m: "<style>" + css(text(ROOT, m.group(1))) + "</style>", page)

def load(m):
    src = m.group(1).split("?")[0]
    if "gstatic.com" in src:
        return script(re.sub(r"//# sourceMappingURL=.*", "", text(FB, os.path.basename(src))))
    t = text(ROOT, src)
    if src == "music.js":  # the song of this game comes along. (The web view can't fetch a data: address everywhere, so it's unpacked by hand)
        song = data("music/du.mp3").split(",")[1]
        old = "fetch(`${HERE}music/${name}.mp3?v=${V}`).then(r => { if (!r.ok) throw 0; return r.arrayBuffer(); })"
        assert t.count(old) == 1, "music.js loads its songs in another way now"
        t = t.replace(old, 'Promise.resolve(Uint8Array.from(atob(window.NOVA_SONG), c => c.charCodeAt(0)).buffer)')
        t = f'window.NOVA_SONG = "{song}";\n' + t
    return script(t)

page = re.sub(r'<script src="([^"]+)"></script>', load, page)
page = page.replace("<head>\n", "<head>\n<script>window.NOVA_APP = true;</script>\n", 1)
left = [u for u in re.findall(r'(?:src|href)="([^"#]+)"', re.sub(r"<script>.*?</script>", "", page, flags=re.S)) if not u.startswith("data:")]
assert not left, "still loaded from outside: " + ", ".join(left)
os.makedirs(os.path.dirname(os.path.abspath(OUT)), exist_ok=True)
with open(OUT, "w", encoding="utf-8") as h:
    h.write(page)
print(OUT, round(len(page.encode()) / 1e6, 2), "MB")
