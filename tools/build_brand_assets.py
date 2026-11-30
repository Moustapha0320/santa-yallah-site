#!/usr/bin/env python3
"""Génère les icônes et l'image de partage du site à partir de assets/brand/.

Sources (fournies par le client) :
    assets/brand/symbole-petit.svg              symbole dessiné pour 16–32 px
    assets/brand/icone-app.svg                  icône d'application (tuile vert foncé)
    assets/brand/logo-horizontal-fond-sombre.svg  logo horizontal (pour l'image de partage)

Fichiers générés à la racine du site :
    favicon.svg            symbole-petit, avec une variante pour les onglets sombres
    favicon.ico            16, 32 et 48 px (symbole-petit sur la tuile de icone-app)
    apple-touch-icon.png   180 px, carré plein (iOS arrondit lui-même les coins)
    icon-192.png           icone-app, coins arrondis transparents
    icon-512.png           icone-app, coins arrondis transparents
    icon-maskable-512.png  carré plein, symbole dans la zone sûre de 80 %
    site.webmanifest       nom, couleurs et icônes
    og-image.jpg           1200 × 630, logo + slogan (nécessite Google Chrome)

Utilisation (depuis la racine du site) :
    python3 -m pip install cairosvg Pillow     # une seule fois
    python3 tools/build_brand_assets.py
    python3 tools/build_brand_assets.py --skip-og   # sans l'image de partage
"""

from __future__ import annotations

import argparse
import io
import json
import math
import os
import re
import shutil
import subprocess
import sys
import tempfile
from pathlib import Path

try:
    import cairosvg
    from PIL import Image
except ImportError:  # pragma: no cover - message d'aide uniquement
    sys.exit("Modules requis : python3 -m pip install cairosvg Pillow")

ROOT = Path(__file__).resolve().parent.parent
BRAND = ROOT / "assets" / "brand"

LEAF_900 = "#0c2f20"   # vert foncé
LEAF_500 = "#2f8052"   # vert feuille
RIPE = "#f6c91c"       # jaune
PAPER = "#f4f7ee"      # blanc cassé
SLOGAN_HTML = "Des bananes nées de <em>notre&nbsp;terre</em>, pour un avenir meilleur."
MASKABLE_SCALE = 0.9   # marge supplémentaire dans la zone sûre


def read(name: str) -> str:
    return (BRAND / name).read_text(encoding="utf-8")


def paths(svg: str) -> list[str]:
    return re.findall(r"<path\b[^>]*/>", svg)


def view_box(svg: str) -> str:
    return re.search(r'viewBox="([^"]+)"', svg).group(1)


def render(svg: str, size: int) -> Image.Image:
    data = cairosvg.svg2png(bytestring=svg.encode("utf-8"), output_width=size, output_height=size)
    return Image.open(io.BytesIO(data)).convert("RGBA")


def opaque(image: Image.Image, color: str = LEAF_900) -> Image.Image:
    background = Image.new("RGBA", image.size, color)
    background.alpha_composite(image)
    return background.convert("RGB")


def recolor(path: str, old: str, new: str) -> str:
    return path.replace(f'fill="{old}"', f'fill="{new}"')


# ---------- Compositions SVG ----------

def favicon_svg() -> str:
    """symbole-petit tel quel, plus une variante claire pour les onglets sombres."""
    src = read("symbole-petit.svg")
    body = "".join(
        p.replace(f'fill="{LEAF_900}"', 'class="s"').replace(f'fill="{LEAF_500}"', 'class="f"')
        for p in paths(src)
    )
    return (
        f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="{view_box(src)}">'
        f"<style>.s{{fill:{LEAF_900}}}.f{{fill:{LEAF_500}}}"
        f"@media (prefers-color-scheme:dark){{.s{{fill:{PAPER}}}.f{{fill:{RIPE}}}}}</style>"
        f"{body}</svg>\n"
    )


def tile_svg() -> str:
    """symbole-petit (lisible en 16 px) posé sur la tuile et les couleurs de icone-app."""
    src = read("symbole-petit.svg")
    body = "".join(recolor(recolor(p, LEAF_900, PAPER), LEAF_500, RIPE) for p in paths(src))
    return (
        f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32">'
        f'<rect width="32" height="32" rx="6" fill="{LEAF_900}"/>{body}</svg>'
    )


def app_svg(full_bleed: bool = False, scale: float = 1.0) -> str:
    """icone-app.svg, éventuellement en carré plein et avec le symbole réduit."""
    src = read("icone-app.svg")
    size = float(view_box(src).split()[2])
    rect = f'<rect width="{size:g}" height="{size:g}" fill="{LEAF_900}"/>' if full_bleed \
        else re.search(r"<rect\b[^>]*/>", src).group(0)
    body = "".join(paths(src))
    if scale != 1.0:
        c = size / 2
        body = f'<g transform="translate({c:g} {c:g}) scale({scale:g}) translate({-c:g} {-c:g})">{body}</g>'
    return f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {size:g} {size:g}">{rect}{body}</svg>'


def safe_zone_ratio(svg: str, size: int = 512) -> float:
    """Distance max du symbole au centre, en % du rayon (doit rester ≤ 80 %)."""
    symbol_only = re.sub(r"<rect\b[^>]*/>", "", svg)
    alpha = render(symbol_only, size).getchannel("A").load()
    c = size / 2
    dmax = max(
        (math.hypot(x - c, y - c) for y in range(size) for x in range(size) if alpha[x, y] > 8),
        default=0,
    )
    return dmax / c * 100


# ---------- Image de partage ----------

def find_chrome() -> str | None:
    candidates = [
        os.environ.get("CHROME", ""),
        "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
        "/Applications/Chromium.app/Contents/MacOS/Chromium",
        r"C:\Program Files\Google\Chrome\Application\chrome.exe",
        r"C:\Program Files (x86)\Google\Chrome\Application\chrome.exe",
    ]
    for name in ("google-chrome", "google-chrome-stable", "chromium", "chromium-browser"):
        found = shutil.which(name)
        if found:
            candidates.append(found)
    return next((c for c in candidates if c and Path(c).exists()), None)


def og_html() -> str:
    logo = read("logo-horizontal-fond-sombre.svg")
    logo_paths = "".join(paths(logo))
    mark = "".join(paths(read("symbole-blanc.svg")))
    return f"""<!doctype html><html lang="fr"><head><meta charset="utf-8">
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Bricolage+Grotesque:opsz,wght@12..96,700&display=block">
<style>
html,body{{margin:0;width:1200px;height:630px;overflow:hidden}}
body{{position:relative;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:40px;
  background:{LEAF_900};
  background-image:radial-gradient(760px 460px at 12% 0%,rgba(47,128,82,.38),transparent 70%),
                   radial-gradient(640px 420px at 100% 100%,rgba(23,80,58,.75),transparent 70%);
  color:{PAPER};font-family:"Bricolage Grotesque",Arial,sans-serif}}
.mark{{position:absolute;right:-110px;bottom:-150px;width:560px;height:560px;opacity:.05}}
.logo{{position:relative;display:block;width:740px;height:auto}}
.rule{{width:72px;height:5px;border-radius:5px;background:{RIPE}}}
p{{position:relative;margin:0;max-width:24ch;font-size:50px;font-weight:700;line-height:1.1;
  letter-spacing:-.015em;text-align:center;text-wrap:balance}}
em{{font-style:normal;color:{RIPE}}}
</style></head><body>
<svg class="mark" viewBox="0 0 1000 1000" aria-hidden="true">{mark.replace('fill="#ffffff"', f'fill="{PAPER}"')}</svg>
<svg class="logo" viewBox="{view_box(logo)}" role="img" aria-label="Santa Yallah">{logo_paths}</svg>
<div class="rule"></div>
<p>{SLOGAN_HTML}</p>
</body></html>"""


def build_og(chrome: str, dest: Path) -> None:
    with tempfile.TemporaryDirectory() as tmp:
        page = Path(tmp) / "og.html"
        shot = Path(tmp) / "og.png"
        page.write_text(og_html(), encoding="utf-8")
        subprocess.run(
            [chrome, "--headless=new", "--disable-gpu", "--hide-scrollbars", "--no-first-run",
             "--force-device-scale-factor=1", "--window-size=1200,630",
             "--virtual-time-budget=15000", f"--screenshot={shot}", page.as_uri()],
            check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL, timeout=120,
        )
        image = Image.open(shot).convert("RGB")
        if image.size != (1200, 630):
            image = image.crop((0, 0, 1200, 630))
        image.save(dest, "JPEG", quality=88, optimize=True, progressive=True)


# ---------- Programme principal ----------

def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument("--skip-og", action="store_true", help="ne pas régénérer og-image.jpg")
    args = parser.parse_args()

    for name in ("symbole-petit.svg", "icone-app.svg", "logo-horizontal-fond-sombre.svg", "symbole-blanc.svg"):
        if not (BRAND / name).exists():
            print(f"Fichier manquant : assets/brand/{name}", file=sys.stderr)
            return 1

    (ROOT / "favicon.svg").write_text(favicon_svg(), encoding="utf-8")

    tile = tile_svg()
    frames = [render(tile, s) for s in (16, 32, 48)]
    frames[-1].save(ROOT / "favicon.ico", format="ICO", sizes=[(16, 16), (32, 32), (48, 48)],
                    append_images=frames[:-1])

    opaque(render(app_svg(full_bleed=True), 180)).save(ROOT / "apple-touch-icon.png", optimize=True)
    render(app_svg(), 192).save(ROOT / "icon-192.png", optimize=True)
    render(app_svg(), 512).save(ROOT / "icon-512.png", optimize=True)
    maskable = app_svg(full_bleed=True, scale=MASKABLE_SCALE)
    opaque(render(maskable, 512)).save(ROOT / "icon-maskable-512.png", optimize=True)

    manifest = {
        "name": "Santa Yallah",
        "short_name": "Santa Yallah",
        "lang": "fr",
        "start_url": "./",
        "scope": "./",
        "theme_color": LEAF_900,
        "background_color": LEAF_900,
        "icons": [
            {"src": "icon-192.png", "sizes": "192x192", "type": "image/png", "purpose": "any"},
            {"src": "icon-512.png", "sizes": "512x512", "type": "image/png", "purpose": "any"},
            {"src": "icon-maskable-512.png", "sizes": "512x512", "type": "image/png", "purpose": "maskable"},
        ],
    }
    (ROOT / "site.webmanifest").write_text(json.dumps(manifest, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")

    print("favicon.svg, favicon.ico, apple-touch-icon.png, icon-192.png, icon-512.png,")
    print("icon-maskable-512.png et site.webmanifest générés.")
    print(f"Icône maskable : le symbole occupe {safe_zone_ratio(maskable):.1f} % du rayon (zone sûre : 80 %).")

    if args.skip_og:
        return 0
    chrome = find_chrome()
    if not chrome:
        print("og-image.jpg non régénérée : Google Chrome introuvable (variable CHROME pour indiquer son chemin).")
        return 0
    build_og(chrome, ROOT / "og-image.jpg")
    print("og-image.jpg générée (1200 × 630).")
    return 0


if __name__ == "__main__":
    sys.exit(main())
