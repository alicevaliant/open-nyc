"""Refresh public/records/exteriors.gz with Python 3.10+ (no dependencies).

Sources: NYC Open Data's LPC Individual Landmark and Historic District Building
Database (gpmc-yuvp) and DOB NOW: Safety – Facades Compliance Filings (xubg-57si).
Only building identifiers and designated columns are fetched from those sources.
"""

import csv
import gzip
import io
import json
import re
from datetime import datetime
from pathlib import Path
from urllib.parse import urlencode
from urllib.request import urlopen

LPC = 'gpmc-yuvp'
DOB = 'xubg-57si'
LPC_FIELDS = ('bin', 'mat_prim', 'mat_sec', 'style_prim', 'build_type', 'hist_dist')
DOB_FIELDS = ('bin', 'submitted_on', 'filing_status', 'exterior_wall_material_s_',
              'exterior_wall_type_s_')
TARGET = Path(__file__).resolve().parents[1] / 'public' / 'records' / 'exteriors.gz'
PAGE_SIZE = 20000
PLACEHOLDERS = {'', '0', '-', '--', 'n/a', 'na', 'none', 'not applicable', 'null',
                'unknown', 'not determined', 'unspecified', 'not specified', 'other'}
FILED_STATUSES = {'SAFE', 'SWARMP', 'UNSAFE'}


def rows(dataset, fields):
    # Stable ordering across pages; a short page marks the end of this dataset.
    offset = 0
    while True:
        params = {'$select': ','.join(fields), '$order': ':id ASC',
                  '$limit': PAGE_SIZE, '$offset': offset}
        url = f'https://data.cityofnewyork.us/resource/{dataset}.csv?' + urlencode(params)
        with urlopen(url, timeout=90) as response:
            reader = csv.reader(io.TextIOWrapper(response, encoding='utf-8', newline=''))
            if tuple(next(reader, ())) != fields:
                raise ValueError(f'{dataset}: unexpected CSV header')
            count = 0
            for row in reader:
                if len(row) != len(fields):
                    raise ValueError(f'{dataset}: malformed CSV row at {offset + count + 1}')
                count += 1
                yield row
        if count < PAGE_SIZE:
            return
        offset += count


def building_id(value):
    value = value.strip()
    # The all-zero sequence is the borough placeholder, not a real building.
    if re.fullmatch(r'[1-5][0-9]{6}', value) and value[1:] != '000000':
        return int(value)
    return None


def label(value):
    value = ' '.join(value.split())
    return '' if value.casefold() in PLACEHOLDERS else value


def choices(value):
    # The source order is not a ranking. Do not choose a primary value.
    return '; '.join(dict.fromkeys(v.upper() for part in value.split(';') if (v := label(part))))


def choice_set(value):
    return frozenset(value.split('; '))


def consensus(existing, incoming, key):
    """Blank means no assertion; None means two useful assertions disagree."""
    if existing is None or not incoming:
        return existing
    if not existing:
        return incoming
    return min(existing, incoming) if key(existing) == key(incoming) else None


def landmark_records(source):
    records = {}
    for bin_value, *values in source:
        bid = building_id(bin_value)
        if bid is None:
            continue
        existing = records.setdefault(bid, [''] * 5)
        for i, value in enumerate(values):
            # Repeated BINs can describe multiple features. Do not guess between
            # distinct populated values, and preserve the source case when they agree.
            existing[i] = consensus(existing[i], label(value), str.casefold)
    return records


def facade_records(source):
    records = {}
    for bin_value, submitted_on, filing_status, material_value, type_value in source:
        bid = building_id(bin_value)
        if bid is None or filing_status.strip().upper() not in FILED_STATUSES:
            continue
        try:
            submitted = datetime.fromisoformat(submitted_on)
        except ValueError:
            continue
        if submitted.tzinfo is not None:  # Source schema is a floating timestamp.
            continue
        old = records.get(bid)
        if old is not None and submitted < old[0]:
            continue
        materials, types = choices(material_value), choices(type_value)
        # Use the latest actual filing even if its selections are missing. Do not
        # silently backfill older survey selections or blend conflicting ties.
        if old is not None and submitted == old[0]:
            materials = consensus(old[1], materials, choice_set)
            types = consensus(old[2], types, choice_set)
        records[bid] = submitted, materials, types
    return records


def records(landmark_source, facade_source):
    landmarks = landmark_records(landmark_source)
    facades = facade_records(facade_source)
    for bid in sorted(landmarks.keys() | facades.keys()):
        primary, secondary, style, build_type, district = (
            value or '' for value in landmarks.get(bid, [''] * 5)
        )
        submitted, materials, types = facades.get(bid, (None, '', ''))
        if any((primary, secondary, style, build_type, district, materials, types)):
            yield [bid, primary, secondary, style, build_type, materials or '', types or '',
                   submitted.year if submitted and (materials or types) else 0, district]


def main():
    data = list(records(rows(LPC, LPC_FIELDS), rows(DOB, DOB_FIELDS)))
    if {row[0] // 1000000 for row in data} != {1, 2, 3, 4, 5}:
        raise ValueError('Expected building records from all five boroughs')
    raw = json.dumps(data, ensure_ascii=False, separators=(',', ':')).encode('utf-8')
    TARGET.parent.mkdir(parents=True, exist_ok=True)
    TARGET.write_bytes(gzip.compress(raw, mtime=0))
    print(f'{len(data):,} buildings, {TARGET.stat().st_size:,} bytes')


if __name__ == '__main__':
    main()
