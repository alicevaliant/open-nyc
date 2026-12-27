"""Run from the project root with Python 3, Pillow and NumPy. Sources: scripts/park.py."""
import gzip
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageFilter

# The survey stores one row per metre toward 110th St; transpose it so
# Columbus Circle sits top left and Fifth Avenue runs along the bottom.
W, L = 864, 4136
SIZE = (L, W)
PAPER = '#f2efdf'


def plate():
    packet = gzip.decompress(Path('public/central-park.gz').read_bytes())
    rows, cols = L // 4 + 1, W // 4 + 1
    field = np.frombuffer(packet, 'u1', rows * cols).reshape(rows, cols).T
    cover = np.frombuffer(packet, 'u1', L * W, field.size).reshape(L, W).T
    trees = np.frombuffer(packet, '<u2', offset=field.size + cover.size).reshape(-1, 3)

    def mask(kind):
        return Image.fromarray((cover == kind).astype('uint8') * 255)

    base = Image.new('RGB', SIZE, '#b8d283')
    base.paste('#86b576', mask=mask(1))
    base.paste('#59956a', mask=mask(2))
    base.paste('#dfb478', mask=mask(4))

    # Shade the four-metre field before interpolating. The survey eases
    # elevations to street level at its edge, so cap the steepest slopes.
    dy, dx = np.gradient(field.astype('float32') / 5, 4)
    light = np.clip(80 * dx + 120 * dy, -40, 32)
    shade = Image.fromarray(light).resize(SIZE, Image.Resampling.BICUBIC)
    rgb = np.asarray(base, dtype='int16') + np.asarray(shade, dtype='int16')[:, :, None]
    base = Image.fromarray(rgb.astype('uint8'))

    # Stipple the estimated canopy as overlapping shadows and sunlit crowns.
    draw = ImageDraw.Draw(base, 'RGBA')
    for y, x, h in trees.tolist():
        r = min(12, 3 + h // 30)
        draw.ellipse((x-r+2, y-r+4, x+r+2, y+r+4), (29, 85, 67, 160))
        draw.ellipse((x-r, y-r, x+r, y+r), (52, 130, 83, 170))
        draw.ellipse((x-r, y-r, x+r-3, y+r-4), (137, 186, 90, 145))

    # Lighter margins delineate the shallows at miniature scale. Broaden
    # narrow paths and the outer footpaths just enough to survive reduction.
    water = mask(5)
    base.paste('#245e68', mask=water.filter(ImageFilter.MaxFilter(5)))
    lake = Image.new('RGB', SIZE, '#a0e1d2')
    lake.paste('#3898ae', mask=water.filter(ImageFilter.GaussianBlur(24)))
    base.paste(lake, mask=water)
    base.paste('#fffbe6', mask=mask(6).filter(ImageFilter.MaxFilter(3)))
    base.paste('#827a68', mask=mask(7))
    building = mask(8)
    base.paste('#8b5c46', mask=building.filter(ImageFilter.MaxFilter(5)))
    base.paste('#cd8f63', mask=building)
    base.paste(PAPER, mask=mask(0))

    return base.resize((1551, 324), Image.Resampling.LANCZOS).quantize(128)


if __name__ == '__main__':
    plate().save('public/park-guide.png', optimize=True)
