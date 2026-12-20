"""Rebuild the small, on-demand maps from the explorer's existing imagery."""

import re
from pathlib import Path

from PIL import Image


ROOT = Path(__file__).resolve().parents[1]
TEXTURES = ROOT / "textures"


def main():
    source = (ROOT / "main.js").read_text(encoding="utf-8")
    maps = re.findall(r"'textures/((?:moon_[\w]+|2k_moon)\.(?:jpg|webp))'", source)
    output = TEXTURES / "previews"
    output.mkdir(exist_ok=True)
    for name in maps:
        with Image.open(TEXTURES / name) as original:
            preview = original.resize((1024, 512), Image.Resampling.LANCZOS)
            preview.save(output / (Path(name).stem + ".webp"), quality=78, method=6)
    print(f"Built {len(maps)} moon previews.")


if __name__ == "__main__":
    main()
