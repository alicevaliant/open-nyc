"""Refresh Village storefront leads: python3 scripts/inspections.py

NYC DOHMH Restaurant Inspection Results, https://data.cityofnewyork.us/d/43nn-pn8j
A DBA may be a cafeteria, an upstairs tenant, or no longer operating. The
inspection date is not confirmation of a storefront or its current status.
"""

import json
import re
from datetime import date, timedelta
from pathlib import Path

from records import rows

TARGET = Path(__file__).resolve().parents[1] / 'city' / 'village' / 'inspections.json'
# Advance deliberately when refreshing. DOHMH may also revise historical rows.
AS_OF = date(2026, 12, 27)
START = AS_OF - timedelta(days=364)
FIELDS = 'bin,dba,building,street,inspection_date'
REGION = 'within_circle(location,40.73082,-73.9972,380)'


def candidates(records):
    latest = {}
    for bid, name, number, street, timestamp in records:
        # Skip missing and borough-only BINs; don't guess by street address.
        if not re.fullmatch(r'[1-5][0-9]{6}', bid) or bid.endswith('000000'):
            continue
        if not (name.strip() and number.strip() and street.strip() and timestamp):
            continue
        day = date.fromisoformat(timestamp[:10])
        if not START <= day <= AS_OF:  # also excludes the uninspected 1900 sentinel
            continue
        address = ' '.join(f'{number} {street}'.split())
        key = int(bid), ' '.join(name.split()), address
        # A single inspection can contribute many rows, one per citation.
        latest[key] = max(day, latest.get(key, day))
    return [dict(bin=bid, name=name, address=address, date=day.isoformat())
            for (bid, name, address), day in sorted(latest.items())]


if __name__ == '__main__':
    where = f"{REGION} and inspection_date between '{START}' and '{AS_OF}' and bin is not null"
    data = candidates(rows('43nn-pn8j', FIELDS, where))
    if not data:
        raise ValueError('No Village inspection candidates; keeping previous snapshot')
    TARGET.parent.mkdir(parents=True, exist_ok=True)
    TARGET.write_text(json.dumps(data, indent=2) + '\n', encoding='utf-8')
    print(f'{len(data)} candidates from {START} through {AS_OF}')
