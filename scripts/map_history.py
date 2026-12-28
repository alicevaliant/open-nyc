"""Rebuild the 1898 layer: python scripts/map_history.py CACHE_DIR

Requires rasterio, numpy and Pillow. Only Web Mercator display tiles are
published. Keep USGS GeoTIFFs in a separate cache outside the checkout.
"""
import math
import sys
from pathlib import Path
from urllib.parse import unquote
from urllib.request import urlretrieve

import numpy as np
import rasterio
from PIL import Image
from rasterio.transform import from_bounds
from rasterio.warp import reproject, transform, Resampling

ROOT = 'https://prd-tnm.s3.amazonaws.com/StagedProducts/Maps/HistoricalTopo/GeoTIFF/'
# West and south edges of the 15-minute quadrangles, in NAD27.
SHEETS = [
    ('NY/NY_Brooklyn_139309_1898_62500_geo.tif', -74.0, 40.5),
    ('NY/NY_Harlem_139657_1898_62500_geo.tif', -74.0, 40.75),
    ('NJ/NJ_Paterson_255300_1898_62500_geo.tif', -74.25, 40.75),
    ('NY/NJ_Staten%20Island_255388_1898_62500_geo.tif', -74.25, 40.5),
]
OUT = Path(__file__).resolve().parents[1] / 'public' / 'layers' / '1898'
SIZE = 512
WORLD = math.pi * 6378137


def pixel(lon, lat):
    # Transform sheet edges, not the scanned page (which includes margins).
    x, y = transform('EPSG:4267', 'EPSG:3857', [lon], [lat])
    return tuple(round((1 + n / WORLD) * 2**21) for n in (x[0], -y[0]))


def build(cache):
    cache.mkdir(parents=True, exist_ok=True)
    OUT.mkdir(parents=True, exist_ok=True)
    # One edge per column / row; variation in datum shift along an edge
    # is below a pixel here. Crop just beyond NYC in the north.
    left, top = pixel(-74.25, 40.93)
    right, bottom = pixel(-73.75, 40.5)
    mosaic = Image.new('RGBA', (right-left, bottom-top))
    step = 2 * WORLD / 2**22
    for name, west, south in SHEETS:
        path = cache / unquote(name.split('/')[1])
        if not path.exists():
            urlretrieve(ROOT + name, path)
        x0, y0 = pixel(west, min(40.93, south+.25))
        x1, y1 = pixel(west+.25, south)
        dst = np.empty((3, y1-y0, x1-x0), dtype=np.uint8)
        bounds = (x0*step-WORLD, WORLD-y1*step, x1*step-WORLD, WORLD-y0*step)
        with rasterio.open(path) as sheet:
            reproject(rasterio.band(sheet, [1, 2, 3]), dst, dst_crs='EPSG:3857',
                      dst_transform=from_bounds(*bounds, x1-x0, y1-y0),
                      resampling=Resampling.bilinear)
        mosaic.paste(Image.fromarray(dst.transpose(1, 2, 0)), (x0-left, y0-top))
    for z in range(14, 9, -1):
        stride = SIZE * 2**(14-z)
        for x in range(left//stride, math.ceil(right/stride)):
            for y in range(top//stride, math.ceil(bottom/stride)):
                u, v = x*stride-left, y*stride-top
                tile = mosaic.crop((u, v, u+stride, v+stride)) if stride == SIZE else downsample(
                    mosaic, u, v, stride)
                tile.save(OUT / f'{z}-{x}-{y}.webp', quality=85)


def downsample(image, u, v, stride):
    # Resize only the intersection rather than allocating an 8192² tile.
    scale = stride // SIZE
    l, t = max(0, -u), max(0, -v)
    r, b = min(stride, image.width-u), min(stride, image.height-v)
    patch = image.crop((u+l, v+t, u+r, v+b))
    tile = Image.new('RGBA', (SIZE, SIZE))
    tile.paste(patch.resize((round(r/scale)-round(l/scale), round(b/scale)-round(t/scale)),
                            Image.Resampling.LANCZOS), (round(l/scale), round(t/scale)))
    return tile


if __name__ == '__main__':
    build(Path(sys.argv[1]))
