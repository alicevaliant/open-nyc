"""python3 scripts/plaza.py map.osm > src/plaza.json

© OpenStreetMap contributors, ODbL. One saved OSM XML map extract:
https://api.openstreetmap.org/api/0.6/map?bbox=-74.01429,40.71027,-74.01204,40.71286
Crop by the memorial outline (not the bbox), project to src/geo.js metres.
"""
import json
import math
import sys
from itertools import pairwise
import xml.etree.ElementTree as ET

TILE = 40075016.686 * math.cos(math.radians(40.72)) / 16384


def project(node):
    lon, lat = float(node.get('lon')), math.radians(float(node.get('lat')))
    x = ((lon + 180) / 360 * 16384 - 4824) * TILE
    z = ((1 - math.asinh(math.tan(lat)) / math.pi) * 8192 - 6160) * TILE
    return [round(x, 2), round(z, 2)]


def tags(e):
    return {t.get('k'): t.get('v') for t in e.findall('tag')}


def corners(path):
    # Drop intermediate nodes on shared edges, retaining the curved street corners.
    assert path[0] == path[-1]
    ring = path[:-1]
    for i in reversed(range(len(ring))):
        a, b = ring[i - 1]
        x, z = ring[i]
        c, d = ring[(i + 1) % len(ring)]
        if abs((x - a) * (d - b) - (z - b) * (c - a)) < .05 * math.hypot(c - a, d - b):
            ring.pop(i)
    assert len(ring) >= 3
    return ring


def extract(root):
    points = {n.get('id'): project(n) for n in root.findall('node')}
    ways = {w.get('id'): w for w in root.findall('way')}

    def path(way):
        return [points[n.get('ref')] for n in way.findall('nd')]

    border = path(ways['129835611'])

    def inside(x, z, ring=border):
        return sum((b > z) != (d > z) and x < a + (z-b)*(c-a)/(d-b)
                   for (a, b), (c, d) in pairwise(ring)) % 2

    result = dict(border=corners(border), lawns=[], gardens=[], oaks=[], benches=[], lamps=[])
    for n in root.findall('node'):
        p, t = points[n.get('id')], tags(n)
        if not inside(*p):
            continue
        if t.get('species') == 'Quercus bicolor':
            result['oaks'].append(p)
        elif t.get('name') == 'Survivor Tree':
            result['pear'] = p
        elif t.get('amenity') == 'bench':
            result['benches'].append(p)
        elif t.get('highway') == 'street_lamp':
            result['lamps'].append(p)
        elif t.get('man_made') == 'flagpole':
            result['pole'] = p
    for w in ways.values():
        t = tags(w)
        if t.get('landuse') == 'grass' or t.get('leisure') == 'garden':
            line = path(w)
            if all(inside(*p) for p in line):
                result['lawns' if t.get('landuse') == 'grass' else 'gardens'].append(corners(line))
    # Only exposed tree pits in the paving need grates.
    beds = [r + r[:1] for r in result['gardens'] + result['lawns']]
    result['grates'] = [i for i, p in enumerate(result['oaks'])
                        if not any(inside(*p, ring) for ring in beds)]
    assert all(result.values()) and 'pear' in result and 'pole' in result
    return result


if __name__ == '__main__':
    print(json.dumps(extract(ET.parse(sys.argv[1])), separators=(',', ':')))
