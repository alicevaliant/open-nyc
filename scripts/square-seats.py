"""Washington Square seating. Input: saved Overpass out geom JSON.
Coordinates © OpenStreetMap contributors, ODbL 1.0. Dimensions and angles inferred.
"""
import cmath
from itertools import pairwise
import json
import math
from pathlib import Path
import sys


# East + south in metres from the fountain, for fitting only.
def xy(p):
    return complex((p['lon'] + 73.99745165) * 84350, (40.7308228 - p['lat']) * 111320)


def point(q):
    return [round(q.real / 84350 - 73.99745165, 8), round(40.7308228 - q.imag / 111320, 8)]


def unit(v):
    return v / abs(v)


def angle(tangent):
    return round(math.degrees(cmath.phase(tangent)), 1)


def closest(q, segments):
    # Vector to nearest point; projection onto segment a..a+v is Re((q-a)/v).
    return min((a - q + v * min(1, max(0, ((q - a) / v).real)) for a, v in segments), key=abs)


def extract(data):
    if 'remark' in data:
        raise ValueError(data['remark'])
    ways = {w['id']: w for w in data['elements'] if w['type'] == 'way'}
    border = list(map(xy, ways[22899302]['geometry']))

    def inside(q):
        return sum(1 for a, b in pairwise(border) if (a.imag > q.imag) != (b.imag > q.imag)
                   and a.real + (b.real - a.real) * (q.imag - a.imag) / (b.imag - a.imag) > q.real) % 2

    def segments(key, value):
        return [(a, b-a) for w in ways.values() if w.get('tags', {}).get(key) == value
                for a, b in pairwise(map(xy, w['geometry'])) if a != b]

    paths = segments('highway', 'footway')
    beds = segments('leisure', 'garden')
    nodes = {xy(p): p.get('tags', {}) for p in data['elements'] if p['type'] == 'node' and inside(xy(p))}
    seats = [q for q, t in nodes.items() if t.get('amenity') == 'bench']
    tables = [q for q, t in nodes.items() if t.get('leisure') == 'picnic_table']
    chess = [q for q in tables if nodes[q].get('sport') == 'chess']
    picnic = [q for q in tables if q not in chess]
    granite = [[point(xy(p)) for p in w['geometry']] for w in ways.values()
               if w.get('tags', {}).get('amenity') == 'bench' and w['tags'].get('material') == 'granite'
               and inside(xy(w['geometry'][0]))]
    if not all((paths, beds, seats, chess, picnic, granite)):
        raise ValueError('Incomplete park survey')

    benches = []
    for q in seats:
        # Rows follow the planting beds; prefer their tangent over a distant path
        # at junctions. Smooth around bends with the adjacent seat on each side.
        garden = closest(q, beds)
        front = -garden if abs(garden) < 1.15 else closest(q, paths)
        tangent = -1j * unit(front)
        axis = tangent
        near = sorted((p-q for p in seats if p != q), key=abs)
        along = [v / tangent for v in near if abs(v) < 4.2]
        for side in (-1, 1):
            for v in along:
                if side * v.real > abs(v.imag):
                    axis += tangent * side * unit(v)
                    break
        if 32 < abs(q) < 35:
            axis = 1j * q  # inward-facing plaza ring
        # Circumscribed clearance includes the rearward rake of the back.
        width = min(2, math.sqrt((abs(near[0]) - .06)**2 - .7**2))
        benches.append(point(q) + [angle(axis), 'brown', round(width, 2), nodes[q].get('backrest') != 'no', False])

    # Chess tables and opposing players lie on radii, picnic rows in pairs.
    center = sum(chess) / len(chess)
    return dict(benches=benches, granite=granite,
                chess=[point(q) + [angle(1j * (q-center))] for q in chess],
                picnic=[point(q) + [angle(min((p-q for p in picnic if p != q), key=abs))] for q in picnic])


if __name__ == '__main__':
    result = extract(json.loads(Path(sys.argv[1]).read_text()))
    target = Path(__file__).resolve().parents[1] / 'src/square-seats.json'
    target.write_text(json.dumps(result, separators=(',', ':')) + '\n')
    print({key: len(rows) for key, rows in result.items()})
