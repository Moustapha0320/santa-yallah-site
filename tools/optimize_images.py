#!/usr/bin/env python3
"""Génère les images WebP optimisées du site Santa Yallah.

Lit chaque photo de img/src/ (jpg, jpeg, png, webp, tif, tiff) et écrit,
pour une photo « nom.jpg » :

    img/nom-640.webp   img/nom-1280.webp   img/nom-1920.webp

Règles :
- une photo n'est jamais agrandie : si l'original fait 1400 px de large,
  « nom-1920.webp » fera 1400 px. Les 3 fichiers sont toujours créés pour
  que le HTML les trouve ;
- l'orientation EXIF est appliquée, puis les métadonnées sont retirées ;
- un fichier déjà à jour (plus récent que sa source) n'est pas recalculé,
  sauf avec --force.

Utilisation (depuis la racine du site) :

    python3 -m pip install Pillow      # une seule fois
    python3 tools/optimize_images.py
    python3 tools/optimize_images.py --force --quality 80
"""

from __future__ import annotations

import argparse
import re
import sys
from pathlib import Path

try:
    from PIL import Image, ImageOps
except ImportError:  # pragma: no cover - message d'aide uniquement
    sys.exit("Pillow est requis : python3 -m pip install Pillow")

ROOT = Path(__file__).resolve().parent.parent
SRC_DIR = ROOT / "img" / "src"
OUT_DIR = ROOT / "img"
WIDTHS = (640, 1280, 1920)
EXTENSIONS = {".jpg", ".jpeg", ".png", ".webp", ".tif", ".tiff"}
RECOMMENDED_MIN_WIDTH = 2000
NAME_PATTERN = re.compile(r"^[a-z0-9]+(?:-[a-z0-9]+)*$")


def load(path: Path) -> Image.Image:
    image = Image.open(path)
    image = ImageOps.exif_transpose(image)
    if image.mode not in ("RGB", "RGBA"):
        image = image.convert("RGBA" if "A" in image.getbands() else "RGB")
    return image


def export(image: Image.Image, target_width: int, dest: Path, quality: int) -> tuple[int, int]:
    width, height = image.size
    if target_width < width:
        new_height = round(height * target_width / width)
        image = image.resize((target_width, new_height), Image.LANCZOS)
    image.save(dest, "WEBP", quality=quality, method=6)
    return image.size


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument("--force", action="store_true", help="recalcule toutes les images")
    parser.add_argument("--quality", type=int, default=76, help="qualité WebP de 1 à 100 (défaut : 76)")
    args = parser.parse_args()

    if not SRC_DIR.is_dir():
        print(f"Dossier introuvable : {SRC_DIR}", file=sys.stderr)
        return 1

    sources = sorted(p for p in SRC_DIR.iterdir() if p.is_file() and p.suffix.lower() in EXTENSIONS)
    if not sources:
        print(f"Aucune photo dans {SRC_DIR}", file=sys.stderr)
        return 1

    seen: dict[str, Path] = {}
    warnings: list[str] = []
    written = skipped = 0

    for src in sources:
        stem = src.stem
        if stem in seen:
            warnings.append(f"{src.name} ignoré : {seen[stem].name} porte déjà le nom « {stem} ».")
            continue
        seen[stem] = src
        if not NAME_PATTERN.match(stem):
            warnings.append(f"{src.name} : préférez un nom en minuscules, chiffres et tirets.")

        targets = [OUT_DIR / f"{stem}-{w}.webp" for w in WIDTHS]
        src_mtime = src.stat().st_mtime
        if not args.force and all(t.exists() and t.stat().st_mtime >= src_mtime for t in targets):
            skipped += 1
            continue

        try:
            image = load(src)
        except Exception as exc:  # fichier illisible ou corrompu
            warnings.append(f"{src.name} illisible : {exc}")
            continue

        width, height = image.size
        sizes = []
        for target_width, dest in zip(WIDTHS, targets):
            out_w, out_h = export(image, target_width, dest, args.quality)
            sizes.append(f"{out_w}×{out_h} ({dest.stat().st_size // 1024} Ko)")
        written += 1
        print(f"{src.name} ({width}×{height}) → " + ", ".join(sizes))

        if width < RECOMMENDED_MIN_WIDTH:
            warnings.append(
                f"{src.name} ne fait que {width} px de large (2000 px conseillés) : "
                f"les versions plus larges que {width} px gardent sa taille d'origine."
            )
        ratio = width / height
        if abs(ratio - 1.5) > 0.08:
            warnings.append(
                f"{src.name} est au format {width}×{height} : le site l'affiche recadré en 3:2 (ou 4:3 dans la galerie)."
            )

    expected = {f"{stem}-{w}.webp" for stem in seen for w in WIDTHS}
    orphans = sorted(p.name for p in OUT_DIR.glob("*.webp") if p.name not in expected)

    print(f"\n{written} photo(s) traitée(s), {skipped} déjà à jour.")
    if orphans:
        print("\nFichiers WebP sans photo source (à supprimer s'ils ne servent plus) :")
        for name in orphans:
            print(f"  - img/{name}")
    if warnings:
        print("\nÀ vérifier :")
        for message in warnings:
            print(f"  - {message}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
