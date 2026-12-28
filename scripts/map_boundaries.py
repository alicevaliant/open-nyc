"""python3 scripts/map_boundaries.py — NYC Open Data boundaries for the flat map.

US Census Bureau ZCTAs via NYC OTI (35j5-n34v, rows updated 2026-04-10)
are statistical approximations, NOT USPS delivery boundaries. The City clips
geometry at its edge but reports whole-ZCTA land and water areas. Omit rows
with <2% of that total in the extract: eight fringe fragments (0.02–1.22%,
including 07305), keeping substantive Queens portions of 11040 and 11001
(3.47% and 11.75%). This is a display rule, not a postal assignment.

NYC Department of City Planning, 26c (rows updated 2026-11-02): shoreline-
clipped Community Districts including 12 separate Joint Interest Areas (JIAs),
and City Council Districts. JIA labels follow DCP CDTA names (xn3r-zk6y);
geometry is from the district layer, not the statistical approximations.
"""

import json
import re
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
from urllib.request import urlopen

if __package__:
    from . import boroughs
else:
    import boroughs

TARGET = Path(__file__).resolve().parents[1] / 'public' / 'layers'
SOURCES = {
    'zip': ('35j5-n34v', 'zcta5'),
    'community': ('5crt-au7u', 'boro_cd'),
    'council': ('872g-cjhh', 'coundist'),
}
BOROUGHS = ('Manhattan', 'Bronx', 'Brooklyn', 'Queens', 'Staten Island')
JOINT = {
    '164': 'Central Park', '226': 'Van Cortlandt Park', '227': 'Bronx Park',
    '228': 'Pelham Bay Park', '355': 'Prospect Park', '356': 'Jamaica Bay (West)',
    '480': 'LaGuardia Airport', '481': 'Flushing Meadows-Corona Park',
    '482': 'Forest Park', '483': 'JFK International Airport',
    '484': 'Jamaica Bay (East)', '595': 'Great Kills Park-Fort Wadsworth',
}


def name(layer, key):
    if layer == 'zip':
        return key
    if layer == 'council':
        return f'Council {key}'
    if key in JOINT:
        return f'{JOINT[key]} (JIA)'
    return f'{BOROUGHS[int(key[0]) - 1]} {int(key[1:])}'


def project(lon, lat):
    # Local meters per degree at NYC latitude. An affine transform keeps
    # straight GeoJSON segments straight on the return trip.
    if not (-74.27 <= lon <= -73.69 and 40.49 <= lat <= 40.93):
        raise ValueError('Expected NYC longitude and latitude')
    return complex((lon + 74) * 84000, (lat - 41) * 111000)


def coordinates(ring, hole):
    # RFC 7946: closed, counterclockwise shell and clockwise interior rings.
    if (boroughs.area(ring) < 0) != hole:
        ring = ring[::-1]
    points = [[round(p.real / 84000 - 74, 7), round(p.imag / 111000 + 41, 7)] for p in ring]
    return points + points[:1]


def collection(layer, features):
    by_id = {}
    seen = set()
    for feature in features:
        properties = feature['properties']
        key = properties[SOURCES[layer][1]]
        if not re.fullmatch('[0-9]+', key) or key in seen:
            raise ValueError(f'Invalid or duplicate {layer} ID: {key}')
        seen.add(key)
        geom = feature['geometry']
        if geom['type'] != 'MultiPolygon' or not geom['coordinates'] or not all(geom['coordinates']):
            raise ValueError(f'Expected nonempty MultiPolygon: {key}')
        polygons = []
        for polygon in geom['coordinates']:
            rings = []
            for points in polygon:
                if len(points) < 4 or points[0] != points[-1]:
                    raise ValueError(f'Expected closed ring: {key}')
                rings.append([project(*point) for point in points[:-1]])
            polygons.append(rings)
        if layer == 'zip':
            total = float(properties['arealand']) + float(properties['areawater'])
            clipped = sum(abs(boroughs.area(r)) * (-1 if i else 1)
                          for poly in polygons for i, r in enumerate(poly))
            if clipped < 0.02 * total:
                continue
        by_id[key] = polygons

    # Reuse the NTA simplifier: 0.1 m snapping, shared junctions, 8 m
    # Douglas-Peucker tolerance, restoring arcs where shortcuts cross.
    keys = sorted(by_id, key=int)
    rings = [r for k in keys for poly in by_id[k] for r in poly]
    simplified = boroughs.simplify(rings)
    if any(boroughs.area(a) * boroughs.area(b) <= 0 for a, b in zip(rings, simplified)):
        raise ValueError(f'Collapsed {layer} boundary')
    outlines = iter(simplified)
    result = []
    for key in keys:
        polygons = [[coordinates(next(outlines), i > 0) for i in range(len(poly))] for poly in by_id[key]]
        result.append({
            'type': 'Feature', 'properties': {'id': key, 'name': name(layer, key)},
            'geometry': {'type': 'MultiPolygon', 'coordinates': polygons},
        })
    return {'type': 'FeatureCollection', 'features': result}


def fetch(layer):
    dataset, _ = SOURCES[layer]
    with urlopen(f'https://data.cityofnewyork.us/resource/{dataset}.geojson', timeout=90) as response:
        return json.load(response)['features']


if __name__ == '__main__':
    with ThreadPoolExecutor(max_workers=3) as pool:
        layers = {k: collection(k, rows) for k, rows in zip(SOURCES, pool.map(fetch, SOURCES))}
    if {k: len(data['features']) for k, data in layers.items()} != {'zip': 213, 'community': 71, 'council': 51}:
        raise ValueError('Incomplete or changed district inventory')
    TARGET.mkdir(parents=True, exist_ok=True)
    for layer, data in layers.items():
        path = TARGET / f'{layer}.geojson'
        path.write_text(json.dumps(data, separators=(',', ':')) + '\n', encoding='utf-8')
        print(f"{layer}: {len(data['features'])} features, {path.stat().st_size:,} bytes")
