"""Refresh mapped Central Park point fixtures, © OpenStreetMap contributors (ODbL 1.0)."""
import itertools
import json
import math
from pathlib import Path
import urllib.parse
import urllib.request

# OSM way 427818536 is the Central Park perimeter. Only node fixtures;
# long benches mapped as ways aren't represented by a single seat.
query = """[out:json][timeout:45];
way(427818536)->.park;
(node[amenity=bench](area.park);node[highway=street_lamp](area.park);
 way[highway~"^(footway|path|pedestrian|steps|cycleway|bridleway|service|residential|unclassified|tertiary)$"](area.park););
out geom;"""
url = 'https://overpass-api.de/api/interpreter?data=' + urllib.parse.quote(query)
req = urllib.request.Request(url, headers={'User-Agent': 'OpenManhattanFixtureExtractor/0.1 (NYC offline map; one-time data download)'})
with urllib.request.urlopen(req, timeout=60) as response:
    data = json.load(response)


def xy(p):
    # Local east and south distances, only used to infer orientation.
    return (p['lon'] + 74) * 84300, (40.8 - p['lat']) * 111200


segments = []
for way in data['elements']:
    if way['type'] == 'way':
        for (x, z), (u, v) in itertools.pairwise(map(xy, way['geometry'])):
            length = math.hypot(u-x, v-z)
            if length:
                segments.append((x, z, (u-x)/length, (v-z)/length, length))


if not segments or 'remark' in data:
    raise ValueError('Incomplete Overpass response')


def facing(p):
    # Orient the seat parallel to the nearest path and facing it.
    x, z = xy(p)
    best = math.inf
    for u, v, dx, dz, length in segments:
        if abs(x-u) > length + best or abs(z-v) > length + best:
            continue
        t = min(length, max(0, (x-u)*dx + (z-v)*dz))
        dist = math.hypot(u + dx*t - x, v + dz*t - z)
        if dist < best:
            best = dist
            angle = math.atan2(dz, dx) + (math.pi if (v-z)*dx < (u-x)*dz else 0)
    return round(math.degrees(angle)) % 360


benches, lamps = [], []
for p in sorted(data['elements'], key=lambda node: node['id']):
    if p['type'] != 'node':
        continue
    tags = p['tags']
    point = [p['lon'], p['lat'], facing(p)]
    if tags.get('amenity') == 'bench':
        tone = 'stone' if tags.get('material') in ('stone', 'granite') else tags.get('colour', 'green')
        seats = tags.get('seats', '')
        width = round(int(seats) * 0.57, 2) if seats.isdigit() and int(seats) else 1.95
        benches.append(point + [tone, width, tags.get('backrest') != 'no',
                                tags.get('armrest') == 'yes'])
    else:
        lamps.append(point + [tags.get('lamp_mount') in ('angled_mast', 'bent_mast')])

if not benches or not lamps:
    raise ValueError('Incomplete Overpass response')

# Fit illustrative widths to tightly spaced rows, without moving nodes.
for seat in benches:
    a = math.radians(seat[2])
    for nearby in benches:
        if seat is nearby:
            continue
        dx = (nearby[0] - seat[0]) * 84300
        dz = (seat[1] - nearby[1]) * 111200
        if abs(dx * math.sin(a) - dz * math.cos(a)) < 0.65:
            gap = math.hypot(dx, dz)
            seat[4] = min(seat[4], max(0.8, round(gap - 0.06, 2)))

print(data['osm3s']['timestamp_osm_base'], len(benches), 'benches,', len(lamps), 'lamps')
target = Path(__file__).resolve().parents[1] / 'src' / 'park-fixtures.json'
target.write_text(json.dumps(dict(benches=benches, lamps=lamps), separators=(',', ':')) + '\n')
