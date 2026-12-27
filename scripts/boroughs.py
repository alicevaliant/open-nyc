"""python3 scripts/boroughs.py — NYC DCP 2020 Neighborhood Tabulation Areas.
https://data.cityofnewyork.us/d/9nt8-h7nd

These are statistical boundaries, including non-residential NTAs, not claims
about local names, public access or ground cover. Each row is [nta2020,
ntaname, borough, ntatype, x, z, clearance, polygons]. Local meters follow
src/geo.js. Each polygon is [exterior, ...holes], each ring [x,z,...] open.
Clearance is an inscribed radius in the largest component, rounded down to
fit both the source and the simplified outline. It does not imply dry land.
"""

import heapq
import json
import math
import re
from collections import Counter, defaultdict
from pathlib import Path
from urllib.request import urlopen

SOURCE = 'https://data.cityofnewyork.us/resource/9nt8-h7nd.geojson?$limit=500'
TARGET = Path(__file__).resolve().parents[1] / 'src' / 'boroughs.json'
COUNTS = {'Brooklyn': 69, 'Bronx': 50, 'Manhattan': 38, 'Queens': 82, 'Staten Island': 23}
TILE = 40075016.686 * math.cos(math.radians(40.72)) / 16384


def project(lon, lat):
    if not (-74.27 <= lon <= -73.69 and 40.49 <= lat <= 40.93):
        raise ValueError('Expected NYC longitude and latitude')
    x = ((lon + 180) / 360 * 16384 - 4824) * TILE
    z = ((1 - math.asinh(math.tan(math.radians(lat))) / math.pi) * 8192 - 6160) * TILE
    return complex(x, z)


def edges(ring):
    return zip(ring, ring[1:] + ring[:1])


def area(ring):
    return sum(a.real * b.imag - a.imag * b.real for a, b in edges(ring)) / 2


def segment_distance(p, a, b):
    # The real component of this quotient projects p onto the directed edge.
    v = b - a
    t = ((p - a) / v).real if v else 0
    return abs(p - (a if t < 0 else b if t > 1 else a + v * t))


def clearance(p, segments):
    inside = False
    d = math.inf
    for a, b in segments:
        v = b - a
        crosses_ray = (a.imag > p.imag) != (b.imag > p.imag)
        if crosses_ray and p.real < a.real + (p.imag - a.imag) * v.real / v.imag:
            inside = not inside
        d = min(d, segment_distance(p, a, b))
    return d if inside else -d


def target(polygon):
    # Best-first subdivision: no point in a square can improve on its center
    # by more than half a diagonal. Stop within 4 m of the inscribed radius.
    segments = [edge for ring in polygon for edge in edges(ring)]
    xs, zs = [p.real for p in polygon[0]], [p.imag for p in polygon[0]]
    best = (-math.inf, 0, 0)
    cells = []

    def test(x, z, h):
        nonlocal best
        d = clearance(complex(x, z), segments)
        best = max(best, (d, x, z))
        heapq.heappush(cells, (-d - h * math.sqrt(2), x, z, h))

    size = max(max(xs) - min(xs), max(zs) - min(zs))
    test((min(xs) + max(xs)) / 2, (min(zs) + max(zs)) / 2, size / 2)
    while cells:
        neg_bound, x, z, h = heapq.heappop(cells)
        if -neg_bound <= best[0] + 4:
            break
        h /= 2
        for dx in (-h, h):
            for dz in (-h, h):
                test(x + dx, z + dz, h)
    x, z = round(best[1]), round(best[2])
    return x, z, math.floor(clearance(complex(x, z), segments))


def crossings(rings):
    # Sweep from west to east. Coincident shared borders and intersections at
    # a common endpoint are intentional; shortcuts across piers are not.
    def turn(a, b, c):
        return ((b - a).conjugate() * (c - a)).imag

    segments = [edge for ring in rings for edge in edges(ring)]
    active = []
    bad = set()
    for a, b in sorted(segments, key=lambda e: min(e[0].real, e[1].real)):
        left = min(a.real, b.real)
        active = [(c, d) for c, d in active if max(c.real, d.real) >= left]
        for c, d in active:
            if a == c or a == d or b == c or b == d:
                continue
            if max(c.imag, d.imag) < min(a.imag, b.imag) or max(a.imag, b.imag) < min(c.imag, d.imag):
                continue
            if turn(a, b, c) * turn(a, b, d) <= 0 and turn(c, d, a) * turn(c, d, b) <= 0:
                bad.update(((a, b), (b, a), (c, d), (d, c)))
        active.append((a, b))
    return bad


def simplify(rings):
    # Snap tiny discrepancies between neighbors before splitting at every
    # junction. Douglas-Peucker then sees the same arcs in either direction.
    snapped = [list(dict.fromkeys(complex(round(p.real, 1), round(p.imag, 1)) for p in r)) for r in rings]
    neighbors = defaultdict(set)
    for ring in snapped:
        for a, b in edges(ring):
            neighbors[a].add(b)
            neighbors[b].add(a)
    blocked = set()

    def arc(points):
        # Return the simplified arc without its last point (next arc's start).
        a, b = points[0], points[-1]
        if len(points) == 2 or (a, b) in blocked:
            return points[:-1]
        i = max(
            range(1, len(points) - 1),
            key=lambda i: (segment_distance(points[i], a, b), points[i].real, points[i].imag),
        )
        if segment_distance(points[i], a, b) <= 8:
            return [a]
        return arc(points[:i+1]) + arc(points[i:])

    def outline(ring):
        cuts = [i for i, p in enumerate(ring) if len(neighbors[p]) > 2] or [0]
        loop = ring + ring[:cuts[0]+1]
        result = []
        for i, j in zip(cuts, cuts[1:] + [len(loop)-1]):
            result.extend(arc(loop[i:j+1]))
        # Keep small islands, even those narrower than the tolerance.
        return result if area(result) * area(ring) > 0 else ring

    while True:
        result = [outline(ring) for ring in snapped]
        bad = crossings(result)
        if not bad:
            return result
        if bad <= blocked:
            raise ValueError('Crossing NTA boundaries after snapping')
        # Restore the original arc wherever a shortcut caused a crossing.
        blocked.update(bad)


def records(features):
    by_id = {}
    for feature in features:
        meta = feature['properties']
        key, name, kind = meta['nta2020'], meta['ntaname'].strip(), meta['ntatype']
        if not re.fullmatch('(BK|BX|MN|QN|SI)[0-9]{4}', key) or key in by_id:
            raise ValueError(f'Invalid or duplicate NTA: {key}')
        # Rikers Island (QN0151) is in the Bronx despite the QN prefix.
        if meta['boroname'] not in COUNTS or not name or kind not in ('0', '5', '6', '7', '8', '9'):
            raise ValueError(f'Invalid NTA metadata: {key}')
        geom = feature['geometry']
        if geom['type'] != 'MultiPolygon' or not geom['coordinates'] or not all(geom['coordinates']):
            raise ValueError(f'Expected nonempty MultiPolygon: {key}')
        polygons = []
        for polygon in geom['coordinates']:
            rings = []
            for coords in polygon:
                if len(coords) < 4 or coords[0] != coords[-1]:
                    raise ValueError(f'Expected closed NTA ring: {key}')
                ring = [project(*p) for p in coords[:-1]]
                if not area(ring):
                    raise ValueError(f'Empty NTA ring: {key}')
                rings.append(ring)
            polygons.append(rings)
        borough = 'The Bronx' if meta['boroname'] == 'Bronx' else meta['boroname']
        by_id[key] = [key, name, borough, kind, polygons]

    # Simplify the coverage together, then reassemble rings in input order.
    outlines = iter(simplify([r for row in by_id.values() for poly in row[-1] for r in poly]))
    rows = []
    for key, name, borough, kind, polygons in by_id.values():
        largest = max(polygons, key=lambda p: abs(sum(map(area, p))))
        x, z, radius = target(largest)
        compact = []
        for poly in polygons:
            rings = [next(outlines) for _ in poly]
            if any(area(a) * area(b) <= 0 for a, b in zip(poly, rings)):
                raise ValueError(f'Collapsed NTA ring: {key}')
            if poly is largest:
                d = clearance(complex(x, z), (e for r in rings for e in edges(r)))
                radius = min(radius, math.floor(d))
                if radius <= 0:
                    raise ValueError(f'Target outside NTA: {key}')
            compact.append([[n for p in ring for n in (p.real, p.imag)] for ring in rings])
        rows.append([key, name, borough, kind, x, z, radius, compact])
    return sorted(rows)


if __name__ == '__main__':
    with urlopen(SOURCE, timeout=90) as response:
        features = json.load(response)['features']
    if Counter(f['properties']['boroname'] for f in features) != COUNTS:
        raise ValueError('Incomplete or changed NYC 2020 NTA inventory')
    rows = records(features)
    TARGET.write_text(json.dumps(rows, separators=(',', ':'), ensure_ascii=False) + '\n', encoding='utf-8')
    print(f'{len(rows)} NTAs, {sum(len(row[-1]) for row in rows)} polygons, {TARGET.stat().st_size:,} bytes')
