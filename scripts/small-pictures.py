"""Makes the small copies of the product pictures that the wardrobe shows while it moves. Run after adding to src/starters.ts."""
import re
from pathlib import Path
import imagequant  # pip install pillow imagequant
from PIL import Image

root = Path(__file__).resolve().parent.parent
names = re.findall(r"^  '([\w-]+)': require", (root / 'src/starters.ts').read_text(), re.M)
folder = root / 'assets/garments/small'
folder.mkdir(exist_ok=True)
for name in names:
    picture = Image.open(root / f'assets/garments/{name}.png').convert('RGBA')
    # Scaled with premultiplied colours, so no dark rim appears around the cloth.
    small = picture.convert('RGBa').resize((360, round(360 * picture.height / picture.width)), Image.LANCZOS).convert('RGBA')
    imagequant.quantize_pil_image(small, dithering_level=.8, max_colors=256).save(folder / f'{name}.png', optimize=True)
lines = ''.join(f"  '{name}': require('../assets/garments/small/{name}.png'),\n" for name in names)
(root / 'src/small-pictures.ts').write_text(f'/** Written by scripts/small-pictures.py: a small copy of every picture in starters.ts, quick to open while the wardrobe moves. */\nexport const SMALL: Record<string, number> = {{\n{lines}}};\n')
