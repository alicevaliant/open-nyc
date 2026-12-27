"""python3 scripts/district-areas.py — NYC DCP 2020 Neighborhood Tabulation Areas.
https://data.cityofnewyork.us/d/9nt8-h7nd
"""
import json
import math
from pathlib import Path
from urllib.parse import urlencode
from urllib.request import urlopen

# These are statistical boundaries. Include all three residential West Harlem
# NTAs (Morningside Heights, Manhattanville, Hamilton Heights-Sugar Hill),
# both Central Harlem NTAs and both East Harlem NTAs, not Randall's Island.
DISTRICTS = {
    'bushwick': ['BK0401', 'BK0402'],
    'ridgewood': ['QN0502'],
    'harlem': ['MN0901', 'MN0902', 'MN0903', 'MN1001', 'MN1002', 'MN1101', 'MN1102'],
}
TILE = 40075016.686 * math.cos(math.radians(40.72)) / 16384


def project(lon, lat):
    # src/geo.js, keeping every vertex (some edges are just 2 cm long).
    if not (-74.3 < lon < -73.6 and 40.4 < lat < 41):
        raise ValueError('Expected NYC longitude and latitude')
    x = ((lon + 180) / 360 * 16384 - 4824) * TILE
    z = ((1 - math.asinh(math.tan(math.radians(lat))) / math.pi) * 8192 - 6160) * TILE
    return [round(x, 3), round(z, 3)]


def rings(geom):
    if geom['type'] != 'MultiPolygon' or not geom['coordinates']:
        raise ValueError('Missing NTA polygons')
    for polygon in geom['coordinates']:
        if not polygon:
            raise ValueError('Empty NTA polygon')
        for ring in polygon:
            if len(ring) < 4 or ring[0] != ring[-1]:
                raise ValueError('Expected closed NTA ring')
            yield [project(*point) for point in ring]


def main():
    codes = sorted(code for group in DISTRICTS.values() for code in group)
    query = urlencode({
        '$select': 'nta2020,the_geom',
        '$where': 'nta2020 in (' + ','.join(f"'{code}'" for code in codes) + ')',
        '$order': 'nta2020',
        '$limit': len(codes) + 1,
    })
    with urlopen('https://data.cityofnewyork.us/resource/9nt8-h7nd.json?' + query, timeout=30) as res:
        rows = json.load(res)
    if [row['nta2020'] for row in rows] != codes:
        raise ValueError('Missing or duplicate neighborhood tabulation areas')
    polygons = {row['nta2020']: list(rings(row['the_geom'])) for row in rows}
    data = {name: [ring for code in group for ring in polygons[code]]
            for name, group in DISTRICTS.items()}
    Path('src/district-areas.json').write_text(json.dumps(data, separators=(',', ':')) + '\n')


if __name__ == '__main__':
    main()
