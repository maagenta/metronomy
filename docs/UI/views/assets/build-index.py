#!/usr/bin/env python3
"""Builds ../index.html: every view of views.md in a grid of three, by section.

Reads the tree under "Views" in views.md, in its order, so a new view shows up once it has its
line there. Each file gets one cell; each of its hash variants, written in brackets after the file
("(#taken)", "(#menu, #deleted)"), gets a cell of its own. Run it again after adding a view:

    python3 docs/UI/views/assets/build-index.py
"""
import html
import re
from pathlib import Path

HERE = Path(__file__).resolve().parent
VIEWS = HERE.parent
TREE = (VIEWS / "views.md").read_text(encoding="utf-8")

# Hashes a line abbreviates ("#panning … #tablet"): the full list, from the view's own comment.
SPELLED_OUT = {
    "5.2.8-Menu-Preferences-choice.html": ["#panning", "#vibration", "#strength", "#tablet"],
}

SECTIONS = {
    "1": "1 · Metronome tab",
    "2": "2 · Pattern tab",
    "3": "3 · Sheets",
    "4": "4 · Library",
    "5": "5 · Menu",
    "6": "6 · Onboarding",
    "7": "7 · System",
}


def tree_lines():
    block = re.search(r"^```\nViews\n(.*?)^```", TREE, re.S | re.M).group(1)
    return block.splitlines()


def cells():
    """(section, title, src) for every view and every hash variant, in the tree's order."""
    out, seen = [], set()
    for line in tree_lines():
        if "✓" not in line:
            continue
        label = re.sub(r"^[│├└─\s]+", "", line.split("✓")[0]).rstrip(" .")
        files = re.findall(r"[\w.\-]+\.html", line.split("✓", 1)[1])
        if " to " in line and len(files) == 2:  # "6-Onboarding-1.html to 6-Onboarding-4.html"
            stem = files[0].rsplit("-", 1)[0]
            first, last = (int(f.rsplit("-", 1)[1].split(".")[0]) for f in files)
            files = [f"{stem}-{n}.html" for n in range(first, last + 1)]
        bracket = re.search(r"\(([^)]*)\)\s*$", line)
        hashes = re.findall(r"#[\w.-]+", bracket.group(1)) if bracket else []
        for f in files:
            if f in seen or not (VIEWS / f).exists():
                continue
            seen.add(f)
            section = f.split("-")[0].split(".")[0]
            out.append((section, label, f))
            for h in SPELLED_OUT.get(f, hashes):
                out.append((section, label, f + h))
    return out


def page():
    by_section = {}
    for section, label, src in cells():
        by_section.setdefault(section, []).append((label, src))
    nav = " · ".join(f"<a href='#s{s}'>{html.escape(SECTIONS.get(s, s))}</a>" for s in by_section)
    body = []
    for s, items in by_section.items():
        body.append(f"<h2 id='s{s}'>{html.escape(SECTIONS.get(s, s))} <span>{len(items)}</span></h2><div class='grid'>")
        for label, src in items:
            body.append(
                f"<figure><figcaption><b>{html.escape(label)}</b><a href='{html.escape(src)}' target='_blank'>{html.escape(src)}</a></figcaption>"
                f"<iframe src='{html.escape(src)}' width='390' height='844' loading='lazy' title='{html.escape(src)}'></iframe></figure>"
            )
        body.append("</div>")
    total = sum(len(v) for v in by_section.values())
    return f"""<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<title>All views</title>
<!-- Built by assets/build-index.py from the tree in views.md; run it again after adding a view. -->
<style>
body{{margin:0;padding:24px 32px 64px;background:#151514;color:#e8e8e8;font-family:'Rubik',system-ui,sans-serif}}
h1{{margin:0 0 6px;font-size:26px}}
nav{{position:sticky;top:0;z-index:2;margin:0 -32px;padding:10px 32px;background:#151514ee;border-bottom:1px solid #2c2b29;font-size:15px}}
nav a,figcaption a{{color:#7cc4e4;text-decoration:none}}
nav a:hover,figcaption a:hover{{text-decoration:underline}}
h2{{margin:40px 0 16px;font-size:22px;scroll-margin-top:56px}}
h2 span{{font-size:14px;color:#8a8987;font-weight:400}}
.grid{{display:grid;grid-template-columns:repeat(3,390px);gap:40px 32px}}
figure{{margin:0}}
figcaption{{display:flex;flex-direction:column;gap:2px;min-height:44px;margin-bottom:8px;font-size:13px;color:#a9a8a5}}
figcaption b{{font-size:15px;color:#e8e8e8;font-weight:500}}
iframe{{display:block;border:1px solid #3a3936;border-radius:4px;background:#282725}}
</style>
</head>
<body>
<h1>All views</h1>
<p style="margin:0 0 12px;color:#a9a8a5">{total} views and variants, in the order of the tree in <a href="views.md" style="color:#7cc4e4">views.md</a>. The file name above each opens it alone.</p>
<nav>{nav}</nav>
{''.join(body)}
</body>
</html>
"""


if __name__ == "__main__":
    (VIEWS / "index.html").write_text(page(), encoding="utf-8")
    print(f"index.html: {len(cells())} cells")
