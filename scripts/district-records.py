"""Refresh public/records/districts.gz after district-areas.py and records.py.

Use the same NYC Building Footprints, Address Points and PLUTO fields as nyc.gz.
This supplement never overrides a BIN already in the base inventory.
"""

import gzip
import json
import math
from itertools import accumulate, pairwise

from records import TARGET as BASE, records

TARGET = BASE.with_name('districts.gz')
AREAS = BASE.parents[2] / 'src' / 'district-areas.json'
TILE = 40075016.686 * math.cos(math.radians(40.72)) / 16384
DISTRICTS = {'bushwick': (3, 'BK'), 'ridgewood': (4, 'QN')}


def queries(rings, number, borough):
    # Pad the NTA bounds beyond the retained fringe to include entire
    # footprints, nearby address points and lot centroids. src/geo.js inverse.
    xs, zs = zip(*(p for ring in rings for p in ring))
    west, east = [((x / TILE + 4824) * 360 / 16384 - 180)
                  for x in (min(xs) - 300, max(xs) + 300)]
    north, south = [math.degrees(math.atan(math.sinh(math.pi * (1 - (z / TILE + 6160) / 8192))))
                    for z in (min(zs) - 300, max(zs) + 300)]
    # Exclude borough placeholders (e.g. 4000000), not individual BINs.
    region = (f'bin between {number}000001 and {number}999999 and '
              f'within_box(the_geom,{north:.7f},{west:.7f},{south:.7f},{east:.7f})')
    lots = (f"borough='{borough}' and latitude between {south:.7f} and {north:.7f} "
            f'and longitude between {west:.7f} and {east:.7f}')
    return region, lots


def near_ring(x, z, radius, ring):
    inside = False
    for (a, b), (c, d) in pairwise(ring):
        dx, dz = c - a, d - b
        if (b > z) != (d > z) and x < a + (z - b) * dx / dz:
            inside = not inside
        if not (min(a, c) - radius <= x <= max(a, c) + radius and
                min(b, d) - radius <= z <= max(b, d) + radius):
            continue
        # Closest point along this edge; some rings can repeat a vertex.
        length2 = dx * dx + dz * dz
        t = min(1, max(0, ((x - a) * dx + (z - b) * dz) / length2)) if length2 else 0
        if math.hypot(x - a - t * dx, z - b - t * dz) <= radius:
            return True
    return inside


def in_district(row, rings):
    # Conservatively include edge-crossing buildings and one street beyond.
    # The bounding circle encloses even a footprint with its centre outside.
    xs = list(accumulate(row[7::2]))
    zs = list(accumulate(row[8::2]))
    unit = TILE / 4096
    left, right, top, bottom = min(xs), max(xs), min(zs), max(zs)
    x = (left + right) * unit / 2
    z = (top + bottom) * unit / 2
    radius = 60 + math.hypot(right - left, bottom - top) * unit / 2
    return any(near_ring(x, z, radius, ring) for ring in rings)


def supplement(areas, existing):
    data = {}
    for district, borough in DISTRICTS.items():
        rings = areas[district]
        before = len(data)
        overlap = 0
        for row in records(*queries(rings, *borough)):
            if not in_district(row, rings):
                continue
            bid = row[0]
            if bid in existing:
                overlap += 1
            elif data.setdefault(bid, row) != row:
                raise ValueError(f'Conflicting footprints for BIN {bid}')
        if len(data) == before:
            raise ValueError(f'No new buildings for {district}')
        print(f'{district}: {len(data) - before} new, {overlap} already in nyc.gz')
    return sorted(data.values(), key=lambda row: row[0])


if __name__ == '__main__':
    base = {row[0] for row in json.loads(gzip.decompress(BASE.read_bytes()))}
    rows = supplement(json.loads(AREAS.read_text()), base)
    raw = json.dumps(rows, separators=(',', ':')).encode()
    TARGET.write_bytes(gzip.compress(raw, mtime=0))
    print(f'{len(rows)} buildings, {TARGET.stat().st_size:,} bytes')
