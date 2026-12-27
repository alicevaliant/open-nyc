"""Refresh public/records/amenities.gz after parks-index.py (Python 3.10+).

NYC Open Data sources:
  https://data.cityofnewyork.us/d/qnv7-p7a2  Parks drinking fountains
  https://data.cityofnewyork.us/d/8znf-7b2c  DSNY litter baskets (Parks only)
  https://data.cityofnewyork.us/d/esmy-s8q5  DOT seating, not a Parks bench census

Each z14 tile holds [x, z, kind, angle, gispropnum] rows. Points are approximate,
not evidence of present-day operation. Facing is illustrative: align local +x
with the closest park edge (radians east toward south), +z toward the interior.
"""

import gzip
import json
import math
import urllib.parse
import urllib.request
from collections import Counter, defaultdict
from importlib import import_module

# Use precisely the projection and bounds used by the park polygon exporter.
parks = import_module('parks-index')
TILE = parks.TILE
TARGET = parks.TARGET.with_name('amenities.gz')


def fetch(dataset, fields, where):
    params = {'$select': fields, '$where': where, '$limit': 10000}
    url = f'https://data.cityofnewyork.us/resource/{dataset}.json?' + urllib.parse.urlencode(params)
    with urllib.request.urlopen(url, timeout=60) as response:
        rows = json.load(response)
    if not rows or len(rows) >= params['$limit']:
        raise ValueError(f'Missing or truncated {dataset} inventory')
    return rows


def fixtures(fountains, baskets, seats):
    for row in fountains:
        model = row.get('fountainty', '')
        location = row.get('position', '').lower()
        if (not model or model == 'Dog Fountain' or
                any(word in location for word in ('indoor', 'attached', 'wall')) or
                any(word in model for word in ('Indoor', 'Wall', 'Sink', 'Cooler'))):
            continue
        # One point may represent several connected outlets on the same post.
        count = row['fountainco']
        if model.startswith('Bottle Filler') and count in ('1', '2', '3'):
            kind = 'bottle' + count
        elif model.endswith('and Dog') and count in ('2', '3'):
            kind = 'dog' + count
        elif count == '2':
            kind = 'fountain2'
        elif count == '1':
            kind = 'fountain' + (model if model in ('A', 'B', 'C', 'D') else '')
        else:
            raise ValueError(f'Unexpected fountain outlet count: {model} / {count}')
        yield row['the_geom'], kind, row['gispropnum']
    for row in baskets:
        yield row['point'], 'bin', None
    for row in seats:
        subtype = row['asset_subtype']
        if subtype.startswith(('BACKED ', 'BACKLESS ')) or subtype == 'WORLDS FAIR':
            yield row['the_geom'], 'backless' if subtype.startswith('BACKLESS') else 'bench', None


def tile(x, z):
    return math.floor(x / TILE) + 4824, math.floor(z / TILE) + 6160


def index(properties):
    by_tile = defaultdict(list)
    for key, _, _, polygons, _ in properties:
        for polygon in polygons:
            xs, zs = polygon[0][::2], polygon[0][1::2]
            left, top, right, bottom = min(xs), min(zs), max(xs), max(zs)
            i, j = tile(left, top)
            u, v = tile(right, bottom)
            for x in range(i, u + 1):
                for z in range(j, v + 1):
                    by_tile[x, z].append((key, left, top, right, bottom, polygon))
    return by_tile


def inside(x, z, ring):
    odd = False
    a, b = ring[-2:]
    for i in range(0, len(ring), 2):
        u, v = ring[i], ring[i + 1]
        if (v > z) != (b > z) and x < a + (z - b) * (u - a) / (v - b):
            odd = not odd
        a, b = u, v
    return odd


def facing(x, z, ring):
    best = math.inf
    a, b = ring[-2:]
    for i in range(0, len(ring), 2):
        u, v = ring[i], ring[i + 1]
        dx, dz = u - a, v - b
        t = max(0, min(1, ((x - a) * dx + (z - b) * dz) / (dx * dx + dz * dz)))
        distance = math.hypot(x - a - t * dx, z - b - t * dz)
        if distance < best:
            # parks.gz exteriors have negative signed area in x,z.
            angle = math.atan2(-dz, -dx)
            best = distance
        a, b = u, v
    return round(angle, 3)


def records(properties, points):
    polygons = index(properties)
    tiles = defaultdict(set)
    for point, kind, expected in points:
        if point['type'] != 'Point':
            raise ValueError('Expected a GeoJSON Point')
        raw = parks.project(*point['coordinates'])
        x, z = (round(n, 1) for n in raw)
        i, j = tile(x, z)
        matches = {}
        for key, left, top, right, bottom, polygon in polygons.get((i, j), ()):
            if expected is not None and expected != key:
                continue
            if not (left <= x <= right and top <= z <= bottom):
                continue
            # Require both source and exported points to be on park property.
            if all(inside(*p, polygon[0]) and not any(inside(*p, h) for h in polygon[1:])
                   for p in (raw, (x, z))):
                matches[key] = polygon[0]
        if len(matches) == 1:
            key, ring = matches.popitem()
            tiles[f'{i},{j}'].add((x, z, kind, facing(x, z, ring), key))
    return {key: sorted(tiles[key]) for key in sorted(tiles)}


def refresh(fountains, baskets, seats):
    properties = json.loads(gzip.decompress(parks.TARGET.read_bytes()))
    data = records(properties, fixtures(fountains, baskets, seats))
    rows = [r for group in data.values() for r in group]
    ids = {r[4] for r in rows}
    counts = Counter(r[2] for r in rows)
    if (len(ids) < 900 or {key[0] for key in ids} != set('BMQRX') or
            not all(counts[kind] for kind in ('bin', 'bench', 'backless', 'fountain'))):
        raise ValueError('Incomplete park fixture inventory')
    raw = json.dumps(data, separators=(',', ':')).encode()
    TARGET.write_bytes(gzip.compress(raw, mtime=0))
    print(f'{len(rows)} points, {len(ids)} parks, {len(data)} tiles, {TARGET.stat().st_size:,} bytes')
    print(dict(counts))


if __name__ == '__main__':
    fountains = fetch('qnv7-p7a2', 'gispropnum,fountainty,position,fountainco,the_geom',
                      "featuresta = 'Active'")
    baskets = fetch('8znf-7b2c', 'point', "baskettype = 'Parks Basket'")
    seats = fetch('esmy-s8q5', 'the_geom,asset_subtype', "asset_subtype != 'LEANING BAR'")
    refresh(fountains, baskets, seats)
