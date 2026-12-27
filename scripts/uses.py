"""Refresh public/records/uses.gz from NYC PLUTO with Python 3.10+.

The use belongs to a tax lot, not a specific wall, entrance or tenant.
This is a storefront cue: even an office tower can contain retail.
"""

import gzip
import json
from collections import Counter
from pathlib import Path

from records import LOT_BK, rows

TARGET = Path(__file__).resolve().parents[1] / 'public' / 'records' / 'uses.gz'
LOT_BROADWAY = ("borough='BK' and latitude between 40.6824 and 40.7024 "
                "and longitude between -73.94046 and -73.91446")
FIELDS = 'bbl,landuse,bldgclass,retailarea,resarea,unitsres,officearea'


def use(landuse, bldgclass, retailarea, resarea, unitsres, officearea):
    land = int(landuse or 0)
    if not 1 <= land <= 10:
        return None  # missing, unknown or vacant
    if land >= 6:
        # Industrial, transportation, institutions, recreation and parking.
        # Ancillary space on e.g. a school campus doesn't identify a shop.
        return 'other'

    # Class 4 includes offices in residences AND stores with offices above.
    # Require evidence for each use instead of assuming both from this code.
    units = int(unitsres or 0)
    residential = int(resarea or 0) > 0 or units > 0
    # DOF store classes can fill a blank area, not override an explicit zero.
    store = bldgclass in ('K1', 'K2', 'K3', 'K4', 'RK')
    if int(retailarea or 0) > 0 or (not retailarea and store):
        return 'mixed' if residential else 'retail'
    if land == 1 or (land == 4 and units in (1, 2)):
        return 'house'
    if land in (2, 3) or (land == 4 and residential):
        return 'apartment'
    if bldgclass.startswith('O') or bldgclass == 'RB' or int(officearea or 0) > 0:
        return 'office'
    return 'other' if land == 5 and not store else None


def records():
    lots = {}
    for region in ("borough='MN'", LOT_BK, LOT_BROADWAY):
        before = len(lots)
        for bbl, *fields in rows('64uk-42ks', FIELDS, region):
            code = use(*fields)
            if code:
                lot = int(float(bbl))  # PLUTO returns e.g. 3016130009.00000000
                if lots.setdefault(lot, code) != code:
                    raise ValueError(f'Conflicting PLUTO uses for lot {lot}')
        if len(lots) == before:
            raise ValueError(f'No PLUTO lots for {region}')
    return sorted(lots.items())


if __name__ == '__main__':
    data = records()
    TARGET.parent.mkdir(exist_ok=True)
    raw = json.dumps(data, separators=(',', ':')).encode()
    TARGET.write_bytes(gzip.compress(raw, mtime=0))
    print(f'{len(data)} tax lots, {TARGET.stat().st_size:,} bytes')
    print(Counter(code for _, code in data))
