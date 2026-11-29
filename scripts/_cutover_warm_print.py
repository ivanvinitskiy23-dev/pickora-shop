# -*- coding: utf-8 -*-
"""Cutover: homepage-build Warm Print → pickora-siteV1. Run once from repo root."""
from __future__ import annotations

import json
import re
import shutil
from datetime import date
from pathlib import Path

REPO = Path(__file__).resolve().parents[1]
LAB = Path(r"C:\Users\Qwiqly\Documents\pickora-design-lab\homepage-build")
TODAY = date.today().isoformat()

# Lab folders / files to copy into repo root
COPY_ROOT_FILES = [
    "index.html",
    "404.html",
]

COPY_DIRS = [
    "css",
    "js",
    "guides",
    "ideas",
    "about",
    "products",
    "affiliate-disclosure",
    "privacy-policy",
    "terms-of-service",
    "contact",
    "consumer-electronics",
    "home-kitchen",
    "fitness-health",
    "pet-supplies",
]

# Guide / content page folders present in lab (slug dirs with index.html)
SKIP_DIR_NAMES = {
    "css",
    "js",
    "guides",
    "ideas",
    "about",
    "products",
    "affiliate-disclosure",
    "privacy-policy",
    "terms-of-service",
    "contact",
    "consumer-electronics",
    "home-kitchen",
    "fitness-health",
    "pet-supplies",
    "assets",
    "content",
    "scripts",
    "sources",
    "node_modules",
    ".git",
}

# Delete leftover WP / Elementor / junk (keep wp-content/uploads + admin-api + pk-studio)
DELETE_PATHS = [
    "wp-includes",
    "category",
    "author",
    "_preview",
    "automation-plan.html",
    "Планверсия2.html",
    "articles",  # replaced by guides + redirect stub
]

ARTICLES_REDIRECT = """<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8" />
<meta http-equiv="refresh" content="0; url=/guides/" />
<link rel="canonical" href="https://pickora.shop/guides/" />
<title>Guides — Pickora</title>
<meta name="robots" content="noindex, follow" />
<script>location.replace("/guides/");</script>
</head>
<body>
<p>Guides moved to <a href="/guides/">https://pickora.shop/guides/</a>.</p>
</body>
</html>
"""


def copytree(src: Path, dst: Path) -> None:
    if dst.exists():
        shutil.rmtree(dst)
    shutil.copytree(
        src,
        dst,
        ignore=shutil.ignore_patterns(
            "node_modules",
            ".git",
            "*.md",
            "package.json",
            "package-lock.json",
        ),
    )


def copy_file(src: Path, dst: Path) -> None:
    dst.parent.mkdir(parents=True, exist_ok=True)
    shutil.copy2(src, dst)


def main() -> None:
    if not LAB.is_dir():
        raise SystemExit(f"Lab not found: {LAB}")

    # 1) Root files
    for name in COPY_ROOT_FILES:
        copy_file(LAB / name, REPO / name)
        print("file", name)

    # 2) Core dirs
    for name in COPY_DIRS:
        src = LAB / name
        if not src.is_dir():
            print("SKIP missing", name)
            continue
        copytree(src, REPO / name)
        print("dir", name)

    # 3) Assets: merge lab assets into repo assets (keep existing repo assets too)
    lab_assets = LAB / "assets"
    repo_assets = REPO / "assets"
    repo_assets.mkdir(exist_ok=True)
    if lab_assets.is_dir():
        for child in lab_assets.iterdir():
            dest = repo_assets / child.name
            if child.is_dir():
                if dest.exists():
                    shutil.rmtree(dest)
                shutil.copytree(child, dest)
            else:
                shutil.copy2(child, dest)
            print("assets", child.name)

    # 4) All guide slug pages from lab
    for child in LAB.iterdir():
        if not child.is_dir():
            continue
        if child.name in SKIP_DIR_NAMES:
            continue
        if child.name.startswith(".") or child.name.startswith("_"):
            continue
        index = child / "index.html"
        if not index.is_file():
            continue
        # Heuristic: content pages
        copytree(child, REPO / child.name)
        print("slug", child.name)

    # 5) Delete leftovers
    for rel in DELETE_PATHS:
        p = REPO / rel
        if p.is_dir():
            shutil.rmtree(p)
            print("deleted dir", rel)
        elif p.is_file():
            p.unlink()
            print("deleted file", rel)

    # 6) articles → guides redirect stub (keep URL for old bookmarks)
    articles = REPO / "articles"
    articles.mkdir(parents=True, exist_ok=True)
    (articles / "index.html").write_text(ARTICLES_REDIRECT, encoding="utf-8")
    print("wrote articles → guides redirect")

    # 7) Rebuild sitemap from shipped HTML pages
    urls = ["https://pickora.shop/"]
    skip_sitemap = {
        "articles",  # redirect only
        "pk-studio",
        "admin-api",
        "wp-content",
        "wp-includes",
        "briefs",
        "content",
        "scripts",
        "tools",
        "covers-inbox",
        "ideas-inbox",
        "pins-inbox",
        "antigravity",
        "pickora-agents",
        "_preview",
        "node_modules",
        "assets",
        "css",
        "js",
        "sources",
    }
    for child in sorted(REPO.iterdir(), key=lambda p: p.name.lower()):
        if not child.is_dir() or child.name in skip_sitemap or child.name.startswith("."):
            continue
        if (child / "index.html").is_file():
            urls.append(f"https://pickora.shop/{child.name}/")

    # Ensure guides hub present
    if "https://pickora.shop/guides/" not in urls:
        urls.append("https://pickora.shop/guides/")

    # Keep categories if present
    if (REPO / "categories" / "index.html").is_file():
        if "https://pickora.shop/categories/" not in urls:
            urls.append("https://pickora.shop/categories/")

    body = [
        '<?xml version="1.0" encoding="UTF-8"?>',
        '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
    ]
    for u in urls:
        body.append("  <url>")
        body.append(f"    <loc>{u}</loc>")
        body.append(f"    <lastmod>{TODAY}</lastmod>")
        body.append("  </url>")
    body.append("</urlset>")
    body.append("")
    (REPO / "sitemap.xml").write_text("\n".join(body), encoding="utf-8")
    print("sitemap urls", len(urls))

    # 8) Soft-touch robots if needed
    robots = REPO / "robots.txt"
    if robots.is_file():
        txt = robots.read_text(encoding="utf-8")
        if "Sitemap:" not in txt:
            txt = txt.rstrip() + "\n\nSitemap: https://pickora.shop/sitemap.xml\n"
            robots.write_text(txt, encoding="utf-8")

    print("DONE cutover")


if __name__ == "__main__":
    main()
