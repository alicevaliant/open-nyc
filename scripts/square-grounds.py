"""Compile saved Overpass out geom JSON for Washington Square. OSM contributors, ODbL.
First file also feeds square-seats.py; second supplies gates and lawns.
[out:json][timeout:30];(nwr[amenity](40.72925,-73.99985,40.7324,-73.99515);way[barrier](40.72925,-73.99985,40.7324,-73.99515);way[highway=footway](40.72925,-73.99985,40.7324,-73.99515);way[building](40.72925,-73.99985,40.7324,-73.99515);nwr[leisure](40.72925,-73.99985,40.7324,-73.99515);nwr[sport](40.72925,-73.99985,40.7324,-73.99515););out geom;
[out:json][timeout:25];(node[barrier](40.72925,-73.99985,40.7324,-73.99515);way[landuse](40.72925,-73.99985,40.7324,-73.99515);way[natural](40.72925,-73.99985,40.7324,-73.99515);way["area:highway"](40.72925,-73.99985,40.7324,-73.99515);way[highway=pedestrian](40.72925,-73.99985,40.7324,-73.99515);node[man_made](40.72925,-73.99985,40.7324,-73.99515););out geom;
"""
import json
from itertools import pairwise
from pathlib import Path
import sys


def extract(survey, landscape):
    features = survey['elements'] + landscape['elements']
    ways = {e['id']: e for e in features if e['type'] == 'way'}
    gates = {e['id'] for e in features if e.get('tags', {}).get('barrier') == 'gate'}

    def points(way):
        return [[p['lon'], p['lat']] for p in way['geometry']]

    border = points(ways[22899302])

    def inside(x, z):
        return sum((b > z) != (d > z) and x < a + (z-b)*(c-a)/(d-b)
                   for (a, b), (c, d) in pairwise(border)) % 2

    grounds = {'border': border, 'grass': [], 'gardens': [], 'fences': []}
    for key, way in ways.items():
        tags = way['tags']
        line = points(way)
        if not any(inside(*p) for p in line):
            continue
        if tags.get('barrier') == 'fence' and key not in (1232818474, 1232818506):
            # The two runs provide their own railings. Preserve footpath entrances.
            openings = [i for i, node in enumerate(way['nodes']) if node in gates]
            grounds['fences'].append([line, int(tags['height']), openings])
        if line[0] != line[-1]:
            continue
        if tags.get('leisure') == 'garden':
            grounds['gardens'].append(line)
        elif tags.get('landuse') == 'grass':
            grounds['grass'].append(line)
    return grounds


if __name__ == '__main__':
    result = extract(*(json.loads(Path(path).read_text()) for path in sys.argv[1:]))
    path = Path(__file__).resolve().parents[1] / 'src/square-grounds.json'
    path.write_text(json.dumps(result, separators=(',', ':')) + '\n')
