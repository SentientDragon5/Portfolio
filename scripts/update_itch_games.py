"""Read the public itch.io profile page and write games.json for the "More Games" strip.

itch.io does not let browsers fetch a user's game list directly (no CORS),
so run this by hand after publishing a new game, then commit games.json.

Usage: python scripts/update_itch_games.py
"""
import html
import json
import re
import urllib.request
from pathlib import Path

PROFILE_URL = "https://sentientdragon5gamedev.itch.io/"
OUT = Path(__file__).resolve().parent.parent / "games.json"


def fetch(url: str) -> str:
    req = urllib.request.Request(url, headers={"User-Agent": "portfolio-games-updater"})
    with urllib.request.urlopen(req, timeout=30) as resp:
        return resp.read().decode("utf-8")


def text(pattern: str, chunk: str) -> str:
    m = re.search(pattern, chunk, re.S)
    return html.unescape(m.group(1)).strip() if m else ""


def parse(page: str) -> list[dict]:
    games = []
    cells = re.split(r'(?=<div data-game_id=")', page)[1:]
    for cell in cells:
        url = text(r'<a href="([^"]+)"[^>]*class="title game_link"', cell)
        title = text(r'class="title game_link"[^>]*>(.*?)</a>', cell)
        if not url or not title or any(g["url"] == url for g in games):
            continue
        games.append({
            "title": title,
            "url": url,
            "cover": text(r'data-lazy_src="([^"]+)"', cell),
            "tagline": text(r'<div class="game_text"[^>]*>(.*?)</div>', cell),
            "genre": text(r'<div class="game_genre">(.*?)</div>', cell),
            "web": "web_flag" in cell,
        })
    return games


def main() -> None:
    games = parse(fetch(PROFILE_URL))
    if not games:
        raise SystemExit("No games found; the itch.io page layout may have changed. Leaving games.json as is.")
    OUT.write_text(json.dumps(games, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
    print(f"Wrote {len(games)} games to {OUT}")


if __name__ == "__main__":
    main()
