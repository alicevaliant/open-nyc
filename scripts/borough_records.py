"""Build public/records/bins after records.py and district-records.py (Python 3.10+).

Run with --cache DIR to resume the same refresh after a network interruption.
Use a fresh directory for a new snapshot. No credentials or third-party modules.
"""

import argparse
import csv
import gzip
import hashlib
import http.client
import json
import math
import re
import shutil
import tempfile
import time
import urllib.parse
import urllib.request
from collections import defaultdict
from itertools import accumulate, chain, dropwhile, groupby
from pathlib import Path

from records import TARGET as BASE, outline

TARGET = BASE.with_name('bins')
INDEX = BASE.parents[2] / 'src' / 'bin-tiles.json'
BOROUGHS = ('MN', 'BX', 'BK', 'QN', 'SI')
LIMIT = 500000
EXTENT = 4096
TILE = 40075016.686 * math.cos(math.radians(40.72)) / 16384
BUFFER = math.ceil(15 * EXTENT / TILE)


def queries(number, borough):
    region = f'bin between {number}000001 and {number}999999'
    active = 'address_status is null and house_number is not null and full_street_name is not null'
    return (
        ('5zhs-2jue', 'bin,base_bbl,mappluto_bbl,construction_year,height_roof,name,the_geom',
         region, 'bin'),
        ('uf93-f8nk', 'bin,house_number,house_number_suffix,full_street_name,special_condition,validation',
         active + ' and ' + region, 'bin,objectid'),
        ('64uk-42ks', 'bbl,address,numfloors,yearbuilt,numbldgs',
         f"borough='{borough}' and numbldgs=1", 'bbl'),
    )


def source(cache, dataset, fields, where, order):
    params = {'$select': fields, '$where': where, '$order': order, '$limit': LIMIT}
    url = f'https://data.cityofnewyork.us/resource/{dataset}.csv?' + urllib.parse.urlencode(params)
    key = hashlib.sha256(url.encode()).hexdigest()[:16]
    path = cache / f'{dataset}-{key}.csv'
    if not path.exists():
        print('Fetching', dataset, where, flush=True)
        request = urllib.request.Request(url, headers={'Accept-Encoding': 'gzip'})
        partial = path.with_suffix('.partial')
        for attempt in range(3):
            try:
                with urllib.request.urlopen(request, timeout=120) as response, partial.open('wb') as out:
                    stream = response
                    if response.getheader('Content-Encoding') == 'gzip':
                        stream = gzip.GzipFile(fileobj=response)
                    shutil.copyfileobj(stream, out)
                partial.replace(path)
                break
            except (OSError, EOFError, http.client.HTTPException):
                partial.unlink(missing_ok=True)
                if attempt == 2:
                    raise
                time.sleep(2 ** (attempt + 1))
    with path.open(encoding='utf-8', newline='') as data:
        reader = csv.reader(data, strict=True)
        columns = fields.split(',')
        if next(reader, None) != columns:
            raise ValueError(f'Unexpected {dataset} columns')
        count = 0
        for count, row in enumerate(reader, 1):
            if len(row) != len(columns):
                raise ValueError(f'Malformed {dataset} row {count}')
            yield row
        if not count or count >= LIMIT:
            raise ValueError(f'{dataset} empty or potentially truncated ({count} rows)')


def addresses(rows):
    # Same entrance preference as records.addresses, streamed in BIN order.
    for bid, group in groupby(rows, lambda row: int(row[0])):
        _, number, suffix, street, _, _ = min(group, key=lambda r: (
            r[4] != 'P', r[5] != '2', bool(r[2]), not r[3].endswith(' AVE')))
        yield bid, ' '.join(f'{number}{suffix} {street}'.split())


def supplement(footprints, points, lots, existing):
    # Only one-building lots qualify for PLUTO fallback. Read one borough at a time.
    by_lot = {int(float(bbl)): (parcel, count, built)
              for bbl, parcel, count, built, buildings in lots if buildings == '1'}
    entrances = addresses(points)
    current = next(entrances, None)
    previous = 0
    for bid, base, pluto, year, feet, name, geom in footprints:
        bid = int(bid)
        if bid <= previous or not 1000000 < bid < 6000000 or not bid % 1000000:
            raise ValueError('Invalid, repeated or out-of-order BIN')
        previous = bid
        if bid in existing:
            continue
        while current and current[0] < bid:
            current = next(entrances, None)
        address = current[1] if current and current[0] == bid else None
        floors = None
        bbl = int(pluto or base or 0)
        if bbl in by_lot:
            parcel, count, built = by_lot[bbl]
            floors = float(count or 0) or None
            year = year or built
            if not address and re.match(r'\d', parcel):
                address = parcel
        height = round(float(feet or 0) * 3.048)
        if floors and height and height / floors < 20:
            floors = None
        if not re.search('[a-zA-Z]', name):
            name = None
        yield [bid, bbl, int(year or 0), height, floors, address, name, *outline(geom)]
    # Finish the address stream to check its source row limit too.
    for _ in entrances:
        pass


def tile_keys(row):
    # Bbox in the same z14, 4096-unit frame as src/records.js, including a
    # fringe on all sides for near-edge lookups and tile-clipped polygons.
    xs = list(accumulate(row[7::2]))
    ys = list(accumulate(row[8::2]))
    for x in range((min(xs) - BUFFER) // EXTENT, (max(xs) + BUFFER) // EXTENT + 1):
        for y in range((min(ys) - BUFFER) // EXTENT, (max(ys) + BUFFER) // EXTENT + 1):
            yield f'{4824 + x},{6160 + y}'


def city_rows(cache):
    existing = {row[0] for path in (BASE, BASE.with_name('districts.gz'))
                for row in json.loads(gzip.decompress(path.read_bytes()))}
    for number, borough in enumerate(BOROUGHS, 1):
        footprints, points, lots = (source(cache, *args) for args in queries(number, borough))
        # Manhattan may already be complete; only download enrichment when needed.
        missing = dropwhile(lambda row: int(row[0]) in existing, footprints)
        first = next(missing, None)
        if first is None:
            continue
        count = 0
        for row in supplement(chain([first], missing), points, lots, existing):
            count += 1
            yield row
        print(f'{borough}: {count:,} new BINs', flush=True)


def write_tiles(rows, directory, index):
    # Inputs are sorted across boroughs. Keep encoded bytes, not a million
    # expanded Python lists; finish consuming all sources before replacing data.
    tiles = defaultdict(bytearray)
    count = 0
    for count, row in enumerate(rows, 1):
        encoded = json.dumps(row, separators=(',', ':')).encode()
        for key in tile_keys(row):
            tile = tiles[key]
            tile.extend(b',' if tile else b'[')
            tile.extend(encoded)
    if not count:
        raise ValueError('Empty supplement')
    directory.mkdir(exist_ok=True)
    names = set()
    size = 0
    for key, tile in sorted(tiles.items()):
        tile.extend(b']')
        data = gzip.compress(tile, compresslevel=9, mtime=0)
        path = directory / (key.replace(',', '-') + '.gz')
        path.write_bytes(data)
        names.add(path)
        size += len(data)
    index.write_text(json.dumps(sorted(tiles), separators=(',', ':')) + '\n')
    for path in directory.glob('*.gz'):
        if path not in names and re.fullmatch(r'\d{4}-\d{4}', path.stem):
            path.unlink()
    print(f'{count:,} buildings in {len(names)} tiles, {size:,} bytes')


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--cache', type=Path, help='Retain public source CSVs for this snapshot')
    args = parser.parse_args()
    csv.field_size_limit(4 * 1024 * 1024)
    if args.cache:
        args.cache.mkdir(exist_ok=True, parents=True)
        write_tiles(city_rows(args.cache), TARGET, INDEX)
    else:
        with tempfile.TemporaryDirectory() as directory:
            write_tiles(city_rows(Path(directory)), TARGET, INDEX)
