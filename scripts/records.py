"""Refresh public/records/nyc.gz with Python 3.10+ (no dependencies)."""

import argparse
import csv
import gzip
import io
import json
import math
import re
import urllib.parse
import urllib.request
from pathlib import Path

MANHATTAN = "bin between 1000000 and 1999999"
BROOKLYN = "bin between 3000000 and 3999999 and within_box(the_geom,40.709,-74.006,40.676,-73.969)"
LOT_BK = "borough='BK' and latitude between 40.675 and 40.710 and longitude between -74.007 and -73.968"
WONDERVILLE = "bin between 3000000 and 3999999 and within_circle(the_geom,40.6924,-73.92746,650)"
LOT_WONDERVILLE = "borough='BK' and latitude between 40.686 and 40.699 and longitude between -73.936 and -73.919"
TARGET = Path(__file__).resolve().parents[1] / 'public' / 'records' / 'nyc.gz'


def rows(dataset, select, where, order=None):
    params = {'$select': select, '$where': where, '$limit': 100000}
    if order:
        params['$order'] = order
    url = f'https://data.cityofnewyork.us/resource/{dataset}.csv?' + urllib.parse.urlencode(params)
    with urllib.request.urlopen(url, timeout=90) as response:
        reader = csv.reader(io.TextIOWrapper(response, encoding='utf-8'))
        next(reader)
        yield from reader
        if reader.line_num > 100000:
            raise ValueError(f'{dataset} may be truncated')


def addresses(region):
    # Some BINs have multiple valid entrances. Prefer named plazas and
    # standard unsuffixed avenue addresses over service / side entrances.
    best = {}
    fields = 'bin,house_number,house_number_suffix,full_street_name,special_condition,validation'
    criteria = 'address_status is null and house_number is not null and full_street_name is not null'
    for bid, number, suffix, street, special, validation in rows(
        'uf93-f8nk', fields, criteria + ' and ' + region, 'bin,objectid'
    ):
        priority = (special != 'P', validation != '2', bool(suffix), not street.endswith(' AVE'))
        address = ' '.join(f'{number}{suffix} {street}'.split())
        if bid not in best or priority < best[bid][0]:
            best[bid] = priority, address
    return {bid: addr for bid, (_, addr) in best.items()}


def xy(pair):
    # z14, 4096 map units/tile (about 45 cm here), relative to tile 4824,6160.
    lon, lat = map(float, pair.split())
    x = (lon + 180) * 16384 / 360
    y = (1 - math.asinh(math.tan(math.radians(lat))) / math.pi) * 8192
    return round((x - 4824) * 4096), round((y - 6160) * 4096)


def outline(wkt):
    # A coarse exterior is sufficient for spatial matching. Do not render it.
    ring = wkt.split('(((')[1].split(')')[0].split(',')
    points = [xy(pair) for pair in ring[:-1]]
    coords = []
    x = y = 0
    for u, v in points:
        coords.extend((u - x, v - y))
        x, y = u, v
    return coords


def records(region, lots):
    by_bin = addresses(region)
    by_lot = {int(float(bbl)): data for bbl, *data in rows(
        '64uk-42ks', 'bbl,address,numfloors,yearbuilt,numbldgs', lots
    )}
    names = {bid: name for bid, name in rows('5zhs-2jue', 'bin,name', f'name is not null and ({region})')
             if re.search('[a-zA-Z]', name)}
    fields = 'bin,base_bbl,mappluto_bbl,construction_year,height_roof,the_geom'
    for bid, base, pluto, year, feet, geom in rows('5zhs-2jue', fields, region):
        bbl = int(pluto or base or 0)
        address = by_bin.get(bid)
        floors = None
        if bbl in by_lot:
            parcel, count, built, buildings = by_lot[bbl]
            # Don't apply the tallest building's floor count to the whole lot.
            if buildings == '1':
                floors = float(count or 0) or None
                year = year or built
                if not address and re.match(r'\d', parcel):
                    address = parcel
        height = round(float(feet or 0) * 3.048)  # feet to decimeters
        if floors and height and height / floors < 20:
            floors = None  # lot may also contain a low ancillary structure
        yield [int(bid), bbl, int(year or 0), height, floors, address, names.get(bid), *outline(geom)]


def additional_footprints(data):
    # Outside the detailed extract, fetch only footprints that can carry
    # a facade record. Never transfer a material by lot or street address.
    exterior = json.loads(gzip.decompress(TARGET.with_name('exteriors.gz').read_bytes()))
    bins = sorted({row[0] for row in exterior} - {row[0] for row in data})
    fields = 'bin,base_bbl,mappluto_bbl,construction_year,height_roof,name,the_geom'
    for start in range(0, len(bins), 500):
        where = 'bin in (' + ','.join(map(str, bins[start:start+500])) + ')'
        for bid, base, pluto, year, feet, name, geom in rows('5zhs-2jue', fields, where):
            height = round(float(feet or 0) * 3.048)
            yield [int(bid), int(pluto or base or 0), int(year or 0), height,
                   None, None, name or None, *outline(geom)]


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    mode = parser.add_mutually_exclusive_group()
    mode.add_argument('--extend', action='store_true', help='Only add missing exterior footprints')
    mode.add_argument('--wonderville', action='store_true', help='Only refresh buildings within 650 m of Wonderville')
    args = parser.parse_args()
    if args.extend or args.wonderville:
        data = json.loads(gzip.decompress(TARGET.read_bytes()))
    else:
        data = [*records(MANHATTAN, "borough='MN'"), *records(BROOKLYN, LOT_BK)]
    if not args.extend:
        # Replace sparse exterior-only rows with detailed records for the same BIN.
        by_bin = {row[0]: row for row in data}
        for row in records(WONDERVILLE, LOT_WONDERVILLE):
            by_bin[row[0]] = row
        data = list(by_bin.values())
    if not args.wonderville:
        data.extend(list(additional_footprints(data)))
    data.sort(key=lambda row: row[0])
    TARGET.parent.mkdir(exist_ok=True)
    raw = json.dumps(data, separators=(',', ':')).encode()
    TARGET.write_bytes(gzip.compress(raw, mtime=0))
    print(f'{len(data)} buildings, {TARGET.stat().st_size:,} bytes')
