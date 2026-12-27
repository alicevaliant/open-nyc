"""Refresh public/records/parks.gz with Python 3.10+ (no dependencies).

NYC Parks Properties: https://data.cityofnewyork.us/d/enfh-gkve
Each row is [gispropnum, signname, typecategory, polygons, source acres].
Each polygon is [exterior, ...holes]; rings are flat [x, z, ...] without
repeating the first vertex. Management boundaries do not imply public
access or a particular surface. Keep all active properties, not just those
marked for display on the Parks website, and never merge by name.
"""

import gzip
import json
import math
import re
import urllib.parse
import urllib.request
from itertools import pairwise
from pathlib import Path

SOURCE = 'https://data.cityofnewyork.us/resource/enfh-gkve.json'
TARGET = Path(__file__).resolve().parents[1] / 'public' / 'records' / 'parks.gz'
TILE = 40075016.686 * math.cos(math.radians(40.72)) / 16384
LIMIT = 10000


def fetch(fields):
    params = {'$select': fields, '$where': 'retired = false', '$limit': LIMIT}
    with urllib.request.urlopen(SOURCE + '?' + urllib.parse.urlencode(params), timeout=90) as response:
        return json.load(response)


def project(lon, lat):
    # Match src/geo.js: local meters, x east and z south.
    if not (-74.27 <= lon <= -73.69 and 40.49 <= lat <= 40.93):
        raise ValueError(f'Outside NYC: {lon}, {lat}')
    x = ((lon + 180) / 360 * 16384 - 4824) * TILE
    z = ((1 - math.asinh(math.tan(math.radians(lat))) / math.pi) * 8192 - 6160) * TILE
    return x, z


def ring(coords, hole):
    if len(coords) < 4 or coords[0] != coords[-1]:
        raise ValueError('Expected a closed GeoJSON ring')
    points = [project(*p) for p in coords]
    # Decimeter snapping collapses some small components (even an Alley
    # Pond Park hole). Extra digits preserve geometry, not survey accuracy.
    # Some sliver triangles have long edges but sub-centimeter altitude.
    fine = len(coords) == 4 or any(math.dist(a, b) < 0.2 for a, b in pairwise(points))
    digits = 3 if fine else 1
    rounded = [(round(x, digits), round(z, digits)) for x, z in points]
    # Source winding flips under projection: negative exterior, positive hole.
    area2 = sum(x * v - z * u for (x, z), (u, v) in pairwise(rounded))
    if area2 == 0 or (area2 > 0) != hole or any(a == b for a, b in pairwise(rounded)):
        raise ValueError('Collapsed or reversed park ring')
    return [value for point in rounded[:-1] for value in point]


def records(rows):
    by_id = {}
    for row in rows:
        key = row['gispropnum']
        if not re.fullmatch('[BMQRX][A-Z0-9]+', key) or key in by_id:
            raise ValueError(f'Invalid or duplicate park ID: {key}')
        name, kind = row['signname'].strip(), row['typecategory'].strip()
        acres = float(row['acres']) if row.get('acres') is not None else None
        if not name or not kind or (acres is not None and not 0 <= acres < math.inf):
            raise ValueError(f'Invalid park metadata: {key}')
        geom = row['multipolygon']
        if geom['type'] != 'MultiPolygon' or not geom['coordinates'] or not all(geom['coordinates']):
            raise ValueError(f'Expected nonempty MultiPolygon: {key}')
        polygons = [[ring(r, i > 0) for i, r in enumerate(poly)] for poly in geom['coordinates']]
        by_id[key] = [key, name, kind, polygons, acres]
    return [by_id[key] for key in sorted(by_id)]


if __name__ == '__main__':
    count = int(fetch('count(*)')[0]['count'])
    rows = fetch('gispropnum,signname,typecategory,acres,multipolygon')
    if len(rows) != count or count >= LIMIT or {row['gispropnum'][0] for row in rows} != set('BMQRX'):
        raise ValueError(f'Incomplete NYC Parks inventory: {len(rows)} of {count} properties')
    data = records(rows)
    raw = json.dumps(data, separators=(',', ':'), ensure_ascii=False).encode()
    TARGET.parent.mkdir(exist_ok=True)
    TARGET.write_bytes(gzip.compress(raw, mtime=0))
    polygons = [polygon for row in data for polygon in row[3]]
    holes = sum(len(polygon) - 1 for polygon in polygons)
    print(f'{count} properties, {len(polygons)} polygons, {holes} holes, {TARGET.stat().st_size:,} bytes')
