#!/usr/bin/env python3
"""Builds ../../index.html: every view of views.md in a grid, by platform and by section.

Reads the tree under "Views" in views.md, in its order, so a new view shows up once it has its
line there. A line gives two marks before its file, mobile first and web (web-tablet/, or web/ for
the views only the browser has) second: ✓ drawn, · not
drawn yet, — not on that platform. Each drawn file gets one cell in its platform; each of its hash
variants, written in brackets after the file ("(#taken)", "(#menu, #deleted)"), gets a cell of its
own. Run it again after adding a view:

    python3 docs/UI/views/shared/assets/build-index.py
"""
import html
import re
from pathlib import Path

HERE = Path(__file__).resolve().parent
VIEWS = HERE.parent.parent
TREE = (VIEWS / "views.md").read_text(encoding="utf-8")

# Each platform: its folders, its title, the size of its artboard and the scale of its cells. The
# key is the platform's mark in the tree of views.md; the web's views are in web-tablet/, as the
# tablet apps will draw them too (ADR-0042), and those only the web app in a browser has, which the
# tablet apps will not draw, in web/. A file is looked for in each folder, in that order.
PLATFORMS = {
    "mobile": {"folders": ["mobile"], "title": "Mobile", "w": 390, "h": 844, "scale": 1, "cols": 3},
    "web": {"folders": ["web-tablet", "web"], "title": "Web and tablet", "w": 1440, "h": 900, "scale": 0.5, "cols": 2},
}

# Hashes a line abbreviates ("#panning … #strength"): the full list, from the view's own comment,
# by platform and file. The web has no vibration, so its 5.2.8 has #panning alone; its 1 has the
# tempo slider open and the tempo being typed, which the mobile view has no need of; its 5.2.3
# names no output, so it shows #playing in place of #bluetooth (ADR-0040 item 10).
SPELLED_OUT = {
    ("mobile", "5.2.8-Menu-Preferences-choice.html"): ["#panning", "#vibration", "#strength"],
    ("web", "5.2.8-Menu-Preferences-choice.html"): ["#panning"],
    ("web", "1-Main.html"): ["#slider", "#typing"],
    ("web", "5.2.3-Menu-Preferences-latency.html"): ["#playing"],
}

SECTIONS = {
    "1": "1 · Metronome tab",
    "2": "2 · Pattern tab",
    "3": "3 · Sheets",
    "4": "4 · Library",
    "5": "5 · Menu",
    "6": "6 · Onboarding",
    "7": "7 · System",
    "8": "8 · Layouts",
}

# A view drawn at another size than its platform's says it in the style of its outer box, as the
# short screens (1.16) and the wide windows (8.2) do; its cell takes that size.
SIZE = re.compile(r"id='bmiyk' style=\"[^\"]*?width: (\d+)px; height: (\d+)px")


def size_of(platform, src):
    p = PLATFORMS[platform]
    m = SIZE.search((VIEWS / src.split("#")[0]).read_text(encoding="utf-8"))
    return (int(m.group(1)), int(m.group(2))) if m else (p["w"], p["h"])

# "├── 1.4  counters and animation ..... ✓ · 1.4-Main-counters.html"
MARKS = re.compile(r"^(?P<label>.*?)\s(?P<mobile>[✓·—])\s(?P<web>[✓·—])\s(?P<rest>.*)$")


def tree_lines():
    block = re.search(r"^```\nViews\n(.*?)^```", TREE, re.S | re.M).group(1)
    return block.splitlines()


def files_of(rest):
    files = re.findall(r"[\w.\-]+\.html", rest)
    if " to " in rest and len(files) == 2:  # "6-Onboarding-1.html to 6-Onboarding-4.html"
        stem = files[0].rsplit("-", 1)[0]
        first, last = (int(f.rsplit("-", 1)[1].split(".")[0]) for f in files)
        files = [f"{stem}-{n}.html" for n in range(first, last + 1)]
    return files


def cells(platform):
    """(section, title, src) for every view and hash variant drawn for a platform, in the tree's order."""
    out, seen = [], set()
    for line in tree_lines():
        m = MARKS.match(line)
        if not m or m.group(platform) != "✓":
            continue
        label = re.sub(r"^[│├└─\s]+", "", m.group("label")).rstrip(" .")
        bracket = re.search(r"\(([^)]*)\)\s*$", m.group("rest"))
        hashes = re.findall(r"#[\w.-]+", bracket.group(1)) if bracket else []
        for f in files_of(m.group("rest")):
            folder = next((d for d in PLATFORMS[platform]["folders"] if (VIEWS / d / f).exists()), None)
            if f in seen or folder is None:
                continue
            seen.add(f)
            section = f.split("-")[0].split(".")[0]
            src = f"{folder}/{f}"
            out.append((section, label, src))
            for h in SPELLED_OUT.get((platform, f), hashes):
                out.append((section, label, src + h))
    return out


def platform_block(platform):
    p = PLATFORMS[platform]
    by_section = {}
    for section, label, src in cells(platform):
        by_section.setdefault(section, []).append((label, src))
    total = sum(len(v) for v in by_section.values())
    links = " · ".join(
        f"<a href='#{platform}{s}'>{html.escape(SECTIONS.get(s, s))}</a>" for s in by_section
    ) or "<span>none drawn yet</span>"
    nav = f"<div><b><a href='#{platform}'>{p['title']}</a></b> <span>{p['w']} × {p['h']}</span> {links}</div>"
    body = [f"<h1 id='{platform}'>{p['title']} <span>{total} views and variants, {p['w']} × {p['h']}</span></h1>"]
    if not by_section:
        body.append(f"<p class='none'>None drawn yet: the files go in <code>{p['folders'][0]}/</code>.</p>")
    for s, items in by_section.items():
        # A section with a view wider than the platform's artboard has fewer, wider columns.
        widest = max(max(size_of(platform, src)[0] for _, src in items), p["w"])
        cols = p["cols"] if widest == p["w"] else max(1, p["cols"] - 1)
        cw = round(widest * p["scale"])
        body.append(
            f"<h2 id='{platform}{s}'>{html.escape(SECTIONS.get(s, s))} <span>{len(items)}</span></h2>"
            f"<div class='grid' style='grid-template-columns:repeat({cols},{cw}px)'>"
        )
        for label, src in items:
            w, h = size_of(platform, src) if widest != p["w"] else (p["w"], p["h"])
            frame = (
                f"<iframe src='{html.escape(src)}' width='{w}' height='{h}' loading='lazy' "
                f"title='{html.escape(src)}'"
            )
            if p["scale"] != 1:
                frame = (
                    f"<div class='scaled' style='width:{round(w * p['scale'])}px;height:{round(h * p['scale'])}px'>{frame} "
                    f"style='transform:scale({p['scale']});transform-origin:0 0'></iframe></div>"
                )
            else:
                frame += "></iframe>"
            body.append(
                f"<figure><figcaption><b>{html.escape(label)}</b><a href='{html.escape(src)}' target='_blank'>{html.escape(src)}</a></figcaption>"
                f"{frame}</figure>"
            )
        body.append("</div>")
    return nav, "".join(body), total


def page():
    blocks = [platform_block(p) for p in PLATFORMS]
    nav = "".join(b[0] for b in blocks)
    body = "".join(b[1] for b in blocks)
    total = sum(b[2] for b in blocks)
    return f"""<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<title>All views</title>
<!-- Built by shared/assets/build-index.py from the tree in views.md; run it again after adding a view. -->
<style>
body{{margin:0;padding:24px 32px 64px;background:#151514;color:#e8e8e8;font-family:'Rubik',system-ui,sans-serif}}
h1{{margin:48px 0 6px;font-size:26px;scroll-margin-top:80px}}
h1 span,h2 span,nav span{{font-size:14px;color:#8a8987;font-weight:400}}
nav{{position:sticky;top:0;z-index:2;margin:0 -32px;padding:8px 32px;background:#151514ee;border-bottom:1px solid #2c2b29;font-size:15px;line-height:1.7}}
nav b{{display:inline-block;min-width:64px}}
a{{color:#7cc4e4;text-decoration:none}}
a:hover{{text-decoration:underline}}
h2{{margin:40px 0 16px;font-size:22px;scroll-margin-top:80px}}
.grid{{display:grid;gap:40px 32px}}
.none{{color:#a9a8a5}}
figure{{margin:0}}
figcaption{{display:flex;flex-direction:column;gap:2px;min-height:44px;margin-bottom:8px;font-size:13px;color:#a9a8a5}}
figcaption b{{font-size:15px;color:#e8e8e8;font-weight:500}}
iframe{{display:block;border:1px solid #3a3936;border-radius:4px;background:#282725}}
.scaled{{overflow:hidden;border-radius:4px}}
</style>
</head>
<body>
<h1 style="margin-top:0">All views</h1>
<p style="margin:0 0 12px;color:#a9a8a5">{total} views and variants, by platform, in the order of the tree in <a href="views.md">views.md</a>. The file name above each opens it alone.</p>
<nav>{nav}</nav>
{body}
</body>
</html>
"""


if __name__ == "__main__":
    (VIEWS / "index.html").write_text(page(), encoding="utf-8")
    print(", ".join(f"{p}: {len(cells(p))} cells" for p in PLATFORMS))
