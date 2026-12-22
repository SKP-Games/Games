#!/usr/bin/env python3
"""Who Stole Christmas?: makes its own pages from The Shadows' pages.

Who Stole Christmas? is its own game, but it runs on The Shadows' engine: each of its pages is a copy of
a Shadows page, with its own name, addresses, icons and saved games, dressed for Christmas (xmas.js, xmas.css).
Run this after changing any Shadows page, and commit what it writes (a check on GitHub fails if they're out of step):

    python3 tools/christmas.py          (writes the Christmas pages)
    python3 tools/christmas.py --check  (only checks they're up to date)
"""
import json, os, re, sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
# The Shadows' page, and the Christmas page made from it
PAGES = {"shadows.html": "christmas-play.html", "shadows-host.html": "christmas-host.html", "shadows-show.html": "christmas-tv.html",
         "shadows-video.html": "christmas-video.html", "shadows-3d.html": "christmas-3d.html"}
# Every address in a Christmas page that would lead back to The Shadows
LINKS = {**PAGES, "shadows-live.html": "xmas.html", "shadows-home.html": "xmas.html",
         "shadows.webmanifest": "christmas.webmanifest", "shadows-host.webmanifest": "christmas-host.webmanifest"}
MANIFESTS = {"shadows.webmanifest": ("christmas.webmanifest", "Who Stole Christmas?", "Who Stole Christmas?",
                                     "Christmas Eve in Santa's Workshop: find the Humbugs hiding amongst the Elves."),
             "shadows-host.webmanifest": ("christmas-host.webmanifest", "Who Stole Christmas?: Host", "Christmas Host",
                                          "Host a game of Who Stole Christmas?.")}
NOTE = "<!-- Made by tools/christmas.py from {src}: change that page, then run the tool. Don't change this one. -->\n"


def christmas(src, text):
    t = text
    # Its own saved games (the host's list of games, and the game this device plays in)
    # (and the game the TV screen last showed)
    t = t.replace('"shd-host-games"', '"xms-host-games"').replace('"shd-player-game"', '"xms-player-game"').replace('"shd-show-code"', '"xms-show-code"')
    for a, b in LINKS.items():
        t = re.sub(r'(?<![\w-])' + re.escape(a), b, t)
    t = t.replace("img/shadows-icon-", "img/xmas-icon-").replace("img/shadows-logo.webp", "img/xmas-logo.webp")
    t = t.replace("img/title-the-shadows.webp", "img/title-who-stole-christmas.webp")
    t = re.sub(r"<title>([^<]*)</title>", lambda m: "<title>" + re.sub(r"^The Shadows( Live)?", "Who Stole Christmas?", m.group(1)).replace("Hollow Hall", "Santa's Workshop") + "</title>", t, count=1)
    t = t.replace('content="#120708"', 'content="#06130c"')
    # Dressed for Christmas from the very start
    t = re.sub(r"<html([^>]*)>", lambda m: "<html" + m.group(1) + ' class="xmas">', t, count=1)
    t = re.sub(r'(<script src="xmas-words\.js)', '<script>window.XMAS_PAGE = true;</script>\n\\1', t, count=1)
    if "window.XMAS_PAGE = true" not in t:
        sys.exit(f"{src}: no xmas-words.js script to put the Christmas flag before")
    return re.sub(r"^(<!doctype html>\n)", lambda m: m.group(1) + NOTE.format(src=src), t, count=1, flags=re.I)


def outputs():
    out = {}
    for src, dst in PAGES.items():
        out[dst] = christmas(src, open(os.path.join(ROOT, src), encoding="utf-8").read())
    for src, (dst, name, short, desc) in MANIFESTS.items():
        m = json.load(open(os.path.join(ROOT, src), encoding="utf-8"))
        m.update(name=name, short_name=short, description=desc, background_color="#06130c", theme_color="#06130c")
        for i in m.get("icons", []):
            i["src"] = i["src"].replace("img/shadows-icon-", "img/xmas-icon-")
        out[dst] = json.dumps(m, indent=2, ensure_ascii=False) + "\n"
    # The notification server's copy of the Christmas words
    out["functions/xmas-words.js"] = "// A copy of xmas-words.js, made by tools/christmas.py: change that one, then run the tool.\n" + open(os.path.join(ROOT, "xmas-words.js"), encoding="utf-8").read()
    return out


def main():
    check = "--check" in sys.argv
    stale = []
    for name, text in outputs().items():
        path = os.path.join(ROOT, name)
        old = open(path, encoding="utf-8").read() if os.path.exists(path) else None
        if old != text:
            stale.append(name)
            if not check:
                open(path, "w", encoding="utf-8").write(text)
    if check and stale:
        print("Out of step with The Shadows' pages (run: python3 tools/christmas.py):", ", ".join(stale))
        sys.exit(1)
    print(("Up to date" if check else "Written: " + (", ".join(stale) or "nothing changed")))


if __name__ == "__main__":
    main()
