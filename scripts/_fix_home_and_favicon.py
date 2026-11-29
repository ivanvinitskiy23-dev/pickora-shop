# -*- coding: utf-8 -*-
from __future__ import annotations

import re
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]

# Home links must be clean / — never /index.html
HOME_REPLACEMENTS = [
    (re.compile(r'href="\.\./index\.html"'), 'href="/"'),
    (re.compile(r"href='\.\./index\.html'"), "href='/'"),
    (re.compile(r'href="index\.html"'), 'href="/"'),
    (re.compile(r"href='index\.html'"), "href='/'"),
    (re.compile(r'href="/index\.html"'), 'href="/"'),
    (re.compile(r"href='/index\.html'"), "href='/'"),
    (re.compile(r'href="\./index\.html"'), 'href="/"'),
]

# Cache-bust favicons so Chrome drops the old checkmark
FAV_OLD = [
    (re.compile(r'href="/favicon\.svg"'), 'href="/favicon.svg?v=2"'),
    (re.compile(r'href="/favicon\.ico"'), 'href="/favicon.ico?v=2"'),
    (re.compile(r'href="/apple-touch-icon\.png"'), 'href="/apple-touch-icon.png?v=2"'),
    # already busted once
    (re.compile(r'href="/favicon\.svg\?v=\d+"'), 'href="/favicon.svg?v=2"'),
    (re.compile(r'href="/favicon\.ico\?v=\d+"'), 'href="/favicon.ico?v=2"'),
    (re.compile(r'href="/apple-touch-icon\.png\?v=\d+"'), 'href="/apple-touch-icon.png?v=2"'),
]


def main() -> None:
    n_files = 0
    for path in list(ROOT.rglob("*.html")) + [ROOT / "404.html"]:
        if not path.is_file():
            continue
        if any(p in path.parts for p in ("node_modules", "admin-api", "pk-studio", ".git")):
            continue
        text = path.read_text(encoding="utf-8")
        orig = text
        for rx, rep in HOME_REPLACEMENTS:
            text = rx.sub(rep, text)
        for rx, rep in FAV_OLD:
            text = rx.sub(rep, text)
        if text != orig:
            path.write_text(text, encoding="utf-8")
            n_files += 1
            print("fixed", path.relative_to(ROOT).as_posix())
    print("files", n_files)


if __name__ == "__main__":
    main()
