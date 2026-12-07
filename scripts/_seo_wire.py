# -*- coding: utf-8 -*-
"""Canonical + GA4 consent snippet + basic robots for public HTML."""
from __future__ import annotations

import re
from datetime import date
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
GA = "G-Q4SCHBR4QM"
TODAY = date.today().isoformat()

SKIP_DIRS = {
    "node_modules",
    "admin-api",
    "pk-studio",
    ".git",
    "briefs",
    "antigravity",
    "wp-content",
    "scripts",
}

GA_BLOCK = f"""<!-- GA4 + Consent Mode v2 -->
<script>
  window.dataLayer = window.dataLayer || [];
  function gtag(){{dataLayer.push(arguments);}}
  gtag('consent', 'default', {{
    'ad_storage': 'denied',
    'ad_user_data': 'denied',
    'ad_personalization': 'denied',
    'analytics_storage': 'denied',
    'functionality_storage': 'granted',
    'security_storage': 'granted',
    'wait_for_update': 500,
    'region': ['AT','BE','BG','HR','CY','CZ','DK','EE','FI','FR','DE','GR','HU','IE','IT','LV','LT','LU','MT','NL','PL','PT','RO','SK','SI','ES','SE','GB','CH','NO','IS','LI']
  }});
  gtag('consent', 'default', {{
    'ad_storage': 'denied',
    'ad_user_data': 'denied',
    'ad_personalization': 'denied',
    'analytics_storage': 'granted',
    'functionality_storage': 'granted',
    'security_storage': 'granted'
  }});
  try {{
    var saved = JSON.parse(localStorage.getItem('pk_consent') || 'null');
    if (saved && saved.analytics_storage) gtag('consent', 'update', saved);
  }} catch (e) {{}}
  gtag('js', new Date());
  gtag('config', '{GA}', {{ anonymize_ip: true, send_page_view: true }});
</script>
<script async src="https://www.googletagmanager.com/gtag/js?id={GA}"></script>
"""


def public_url(path: Path) -> str | None:
    rel = path.relative_to(ROOT).as_posix()
    if rel == "index.html":
        return "https://pickora.shop/"
    if rel.endswith("/index.html"):
        slug = rel[: -len("index.html")]
        return f"https://pickora.shop/{slug}"
    if rel == "404.html":
        return None
    return None


def should_skip(path: Path) -> bool:
    return any(part in SKIP_DIRS for part in path.parts)


def insert_after_head(text: str, block: str) -> str:
    m = re.search(r"<head[^>]*>", text, re.I)
    if not m:
        return text
    at = m.end()
    cm = re.search(r"<meta[^>]+charset=[^>]*>", text[at : at + 500], re.I)
    if cm:
        at = at + cm.end()
    return text[:at] + "\n" + block + text[at:]


def main() -> None:
    n = 0
    for path in ROOT.rglob("*.html"):
        if should_skip(path):
            continue
        url = public_url(path)
        text = path.read_text(encoding="utf-8")
        orig = text

        # 404 stays noindex, still gets GA so we can see dead-end traffic
        if path.name == "404.html" and path.parent == ROOT:
            if GA not in text:
                text = insert_after_head(text, GA_BLOCK)
            if text != orig:
                path.write_text(text, encoding="utf-8")
                n += 1
                print("ga", path.relative_to(ROOT).as_posix())
            continue

        if url is None:
            continue

        # articles hub is a redirect stub: keep its own canonical/noindex
        if "articles/index.html" in path.relative_to(ROOT).as_posix().replace("\\", "/"):
            if GA not in text:
                text = insert_after_head(text, GA_BLOCK)
            if text != orig:
                path.write_text(text, encoding="utf-8")
                n += 1
                print("ga-redirect", path.as_posix())
            continue

        if 'rel="canonical"' not in text and "rel='canonical'" not in text:
            text = insert_after_head(
                text,
                f'<link rel="canonical" href="{url}" />\n'
                f'<meta name="robots" content="index, follow, max-image-preview:large" />\n'
                f'<meta property="og:url" content="{url}" />',
            )
        if GA not in text:
            text = insert_after_head(text, GA_BLOCK)

        if path.relative_to(ROOT).as_posix() == "index.html" and "schema.org" not in text:
            ld = """<script type="application/ld+json">
{"@context":"https://schema.org","@graph":[{"@type":"WebSite","@id":"https://pickora.shop/#website","url":"https://pickora.shop/","name":"Pickora","description":"Independent Amazon buying guides for home, kitchen, tech, fitness, and pets.","publisher":{"@id":"https://pickora.shop/#org"}},{"@type":"Organization","@id":"https://pickora.shop/#org","name":"Pickora","url":"https://pickora.shop/","email":"Pickora@proton.me","logo":"https://pickora.shop/apple-touch-icon.png"}]}
</script>
"""
            text = insert_after_head(text, ld)

        if text != orig:
            path.write_text(text, encoding="utf-8")
            n += 1
            print("seo", path.relative_to(ROOT).as_posix())
    print("files", n)

    sm = ROOT / "sitemap.xml"
    if sm.exists():
        xml = sm.read_text(encoding="utf-8")
        xml = re.sub(r"<lastmod>[^<]+</lastmod>", f"<lastmod>{TODAY}</lastmod>", xml)
        sm.write_text(xml, encoding="utf-8")
        print("sitemap lastmod", TODAY)


if __name__ == "__main__":
    main()
