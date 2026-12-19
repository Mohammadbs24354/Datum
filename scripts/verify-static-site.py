#!/usr/bin/env python3
"""Verify that every local HTML asset reference exists in the staged Pages site."""
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import urlsplit
import re
import sys

ROOT = Path(sys.argv[1] if len(sys.argv) > 1 else "public").resolve()
REQUIRED = [
    "index.html", "weather.html", "world.html", "calendar.html",
    "workspace.html", "travel.html", "main.css", "main.js", "sw.js",
    "manifest.webmanifest", "js/network.js", "js/weather.js",
    "js/city-watchlist.js", "travel/css/styles.css",
    "travel/js/app.js", "travel/js/weather-sync.js",
    "travel/js/sections/map.js", "travel/js/sections/pdfExport.js",
]
missing = [item for item in REQUIRED if not (ROOT / item).is_file()]

# Cache.addAll() rejects duplicate request URLs; verify the complete PWA shell.
worker = ROOT / "sw.js"
if worker.is_file():
    source = worker.read_text(encoding="utf-8")
    match = re.search(r"const APP_SHELL\\s*=\\s*\\[(.*?)\\];", source, re.S)
    if not match:
        missing.append("sw.js -> APP_SHELL array not found")
    else:
        assets = re.findall(r"""["']([^"']+)["']""", match.group(1))
        duplicates = sorted({asset for asset in assets if assets.count(asset) > 1})
        for asset in duplicates:
            missing.append(f"sw.js -> duplicate APP_SHELL URL: {asset}")
        for asset in assets:
            parsed = urlsplit(asset)
            if parsed.scheme or parsed.netloc:
                continue
            asset_path = parsed.path
            if asset_path in ("", "./"):
                asset_path = "index.html"
            target = (ROOT / asset_path).resolve()
            if target.is_dir():
                target = target / "index.html"
            if not target.is_file():
                missing.append(f"sw.js -> missing APP_SHELL asset: {asset}")

class AssetParser(HTMLParser):
    def __init__(self, source):
        super().__init__(convert_charrefs=True)
        self.source = source
        self.refs = []
    def handle_starttag(self, tag, attrs):
        attrs = dict(attrs)
        for key in ("src", "href"):
            value = attrs.get(key)
            if value:
                self.refs.append(value)

for html in sorted(ROOT.rglob("*.html")):
    parser = AssetParser(html)
    parser.feed(html.read_text(encoding="utf-8"))
    for ref in parser.refs:
        ref = ref.strip()
        if not ref or ref.startswith(("#", "//")):
            continue
        parsed = urlsplit(ref)
        if parsed.scheme or parsed.netloc:
            continue
        path = parsed.path
        if not path:
            continue
        target = (html.parent / path).resolve()
        if not target.is_file():
            missing.append(f"{html.relative_to(ROOT)} -> {ref}")

if missing:
    print("Static site verification failed:")
    for item in sorted(set(missing)):
        print(f" - Missing: {item}")
    sys.exit(1)
print(f"Static site verification passed: {len(list(ROOT.rglob('*.html')))} HTML pages and all local src/href assets exist.")
