"""Refresh src/maria.json from XML on stdin. © OpenStreetMap contributors, ODbL.
https://api.openstreetmap.org/api/0.6/map?bbox=-73.92536,40.70206,-73.92238,40.70432
Only geometry and fixture types are kept. Tree placement is illustrative.
"""
import json
import math
from pathlib import Path
import random
import sys
import xml.etree.ElementTree as ET

root = ET.parse(sys.stdin.buffer)
tile = 40075016.686 * math.cos(math.radians(40.72)) / 16384


def project(node):
    lon, lat = float(node.get('lon')), math.radians(float(node.get('lat')))
    x = ((lon + 180) / 360 * 16384 - 4824) * tile - 6753
    z = ((1 - math.asinh(math.tan(lat)) / math.pi) * 8192 - 6160) * tile - 1200
    return round(x, 2), round(z, 2)


points = {n.get('id'): project(n) for n in root.iter('node')}
ways = {int(w.get('id')): [points[r.get('ref')] for r in w.iter('nd')] for w in root.iter('way')}
park = ways[154374795]
loop = ways[308825964]
spokes = [ways[k] for k in [271280682, 271280716, 271280768, 271280781]]
beds = [ways[k] for k in [1156145919, 1158022356, 1158022827, 1158202603]]
fields = [ways[k] for k in [308825965, 308825966, 308825967, 308825968, 271280201]]
data = dict(park=park, loop=loop, spokes=spokes, beds=beds, turf=fields[0], play=fields[1],
            dogs=fields[4], gym=ways[1113140292], arc=ways[1158023070])


def inside(p, ring):
    x, z = p
    return sum((v > z) != (b > z) and x < u + (a-u)*(z-v)/(b-v)
               for (u, v), (a, b) in zip(ring, ring[1:])) % 2


def nearest(p, line):
    x, z = p
    best = math.inf
    for (a, b), (c, d) in zip(line, line[1:]):
        u, v = c-a, d-b
        t = max(0, min(1, ((x-a)*u + (z-b)*v) / (u*u + v*v)))
        dist = math.hypot(x-a-t*u, z-b-t*v)
        if dist < best:
            best = dist
            angle = math.atan2(v, u) + (math.pi if (b-z)*u < (a-x)*v else 0)
    return best, round(math.degrees(angle)) % 360


for kind in ['bench', 'street_lamp', 'waste_basket', 'drinking_water']:
    data[kind] = []
    for n in root.iter('node'):
        if not any(t.get('v') == kind and t.get('k') in ('amenity', 'highway') for t in n.iter('tag')):
            continue
        p = points[n.get('id')]
        if inside(p, park):
            data[kind].append(p)


# Width limited by adjacent mapped seats. Plaza seating follows the circle.
seats = []
for p in data['bench']:
    x, z = p
    if math.hypot(x, z) < 26:
        angle = round(math.degrees(math.atan2(z+.5, x-.9)) + 90)
    else:
        _, angle = min(nearest(p, line) for line in [loop, *spokes, *fields])
    width = min(2.2, min(math.dist(p, q) for q in data['bench'] if q != p) - .1)
    seats.append([x, z, angle, round(width, 2)])
data['bench'] = seats

# Thin groves outside the playing surfaces and paths. Keep the plaza, dog
# runs, volleyball circle and southwest lawn open for activities.
rng = random.Random(154374795)
trees = []
for _ in range(3000):
    x, z = p = (rng.randrange(-112, 112), rng.randrange(-118, 118))
    if not inside(p, park) or math.hypot(x, z) < 32 or math.hypot(x-16, z-50) < 15:
        continue
    if math.hypot(x+46, z+8) < 17 or nearest(p, park)[0] < 2:
        continue
    if any(math.dist(p, q) < 9.8 for q in trees):
        continue
    if any(inside(p, path) or nearest(p, path)[0] < 2 for path in fields):
        continue
    if min(nearest(p, line)[0] for line in [loop, *spokes, data['arc']]) < 4.3:
        continue
    if any(math.dist(p, q[:2]) < 2 for q in seats + data['street_lamp']):
        continue
    trees.append(p)
data['trees'] = trees
out = Path(__file__).resolve().parents[1] / 'src/maria.json'
out.write_text(json.dumps(data, separators=(',', ':')) + '\n')
