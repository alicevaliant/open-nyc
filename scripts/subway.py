"""Rebuild public/subway/network.gz from MTA GTFS and NY State open data.

Run from the repo root: python3 scripts/subway.py [local-gtfs.zip]
Use --stations and --entrances to pin the two corresponding JSON downloads.
"""

import argparse
from collections import Counter, defaultdict
import csv
import gzip
import io
import json
import math
from pathlib import Path
from statistics import median
from tempfile import TemporaryDirectory
from urllib.request import urlopen
from zipfile import ZipFile


GTFS = 'https://rrgtfsfeeds.s3.amazonaws.com/gtfs_subway.zip'
STATIONS = 'https://data.ny.gov/resource/39hk-dx4f.json?$limit=5000'
ENTRANCES = 'https://data.ny.gov/resource/i9wp-a4ja.json?$limit=5000'
METERS = 111195
LON_SCALE = math.cos(math.radians(40.72))


def rows(zip_file, table):
    with zip_file.open(f'{table}.txt') as raw, io.TextIOWrapper(raw, encoding='utf-8-sig', newline='') as text:
        yield from csv.DictReader(text)


def seconds(value):
    hours, minutes, seconds = map(int, value.split(':'))
    return hours * 3600 + minutes * 60 + seconds


def projections(shape, station):
    """Give each edge's closest point as (edge index + fraction, squared error, point)."""
    lon, lat = station
    for i, ((a, b), (c, d)) in enumerate(zip(shape, shape[1:])):
        dx, dy = (c - a) * LON_SCALE, d - b
        length2 = dx * dx + dy * dy
        if not length2:
            continue
        t = max(0.0, min(1.0, ((lon - a) * LON_SCALE * dx + (lat - b) * dy) / length2))
        x, y = a + (c - a) * t, b + dy * t
        error = ((x - lon) * LON_SCALE) ** 2 + (y - lat) ** 2
        yield i + t, error, (x, y)


def align(shape, stations):
    """Match ordered stops to the directed shape, including on self-crossing tracks."""
    candidates = [list(projections(shape, station)) for station in stations]
    nearest = [min(options, key=lambda x: x[1]) for options in candidates]
    if all(a[0] < b[0] for a, b in zip(nearest, nearest[1:])):
        return nearest

    # At a loop the nearest crossing can be the wrong occurrence. For each
    # candidate keep the cheapest strictly earlier candidate of the prior stop.
    costs = [x[1] for x in candidates[0]]
    parents = []
    for prior, current in zip(candidates, candidates[1:]):
        links, new_costs = [], []
        j, best, cost = 0, -1, math.inf
        for pos, error, _point in current:
            while j < len(prior) and prior[j][0] < pos:
                if costs[j] < cost:
                    best, cost = j, costs[j]
                j += 1
            links.append(best)
            new_costs.append(cost + error)
        costs = new_costs
        parents.append(links)
    j = min(range(len(costs)), key=costs.__getitem__)
    if not math.isfinite(costs[j]):
        raise ValueError('no ordered shape match')
    result = [candidates[-1][j]]
    for options, links in zip(reversed(candidates[:-1]), reversed(parents)):
        j = links[j]
        result.append(options[j])
    return result[::-1]


def clip(shape, start, stop, start_station, stop_station):
    a, _err, start_point = start
    b, _err, stop_point = stop
    points = [start_station, start_point, *shape[math.floor(a) + 1:math.ceil(b)], stop_point, stop_station]
    rounded = [points[0], *((round(x, 6), round(y, 6)) for x, y in points[1:-1]), points[-1]]
    return [value for i, point in enumerate(rounded) if i == 0 or point != rounded[i - 1] for value in point]


def schedule(zip_file, platforms, allowed):
    trips = {r['trip_id']: (r['route_id'], r['shape_id']) for r in rows(zip_file, 'trips') if r['route_id'] != 'SI'}
    calls = defaultdict(list)
    for row in rows(zip_file, 'stop_times'):
        trip = row['trip_id']
        if trip not in trips:
            continue
        parent = platforms[row['stop_id']]
        if parent not in allowed:
            raise ValueError(f'No subway station for {row["stop_id"]} on {trip}')
        calls[trip].append((int(row['stop_sequence']), parent, seconds(row['arrival_time']), seconds(row['departure_time']), row['stop_id'][-1]))

    patterns = Counter()
    times = defaultdict(Counter)
    directions = defaultdict(Counter)
    nonpositive = 0
    for trip, stops in calls.items():
        route, shape = trips[trip]
        stops.sort()
        pattern = tuple(stop[1] for stop in stops)
        if len(pattern) < 2:
            continue
        patterns[route, shape, pattern] += 1
        for (_, a, _, departure, direction), (_, b, arrival, _, _) in zip(stops, stops[1:]):
            directions[route, a, b][direction] += 1
            duration = arrival - departure
            if a != b and duration > 0:
                times[route, a, b][duration] += 1
            elif a != b:
                nonpositive += 1
    return patterns, times, directions, nonpositive


def build(zip_file, station_rows, entrance_rows):
    metadata = {r['gtfs_stop_id']: r for r in station_rows}
    platforms, stations, coords = {}, {}, {}
    for row in rows(zip_file, 'stops'):
        sid = row['stop_id']
        parent = row['parent_station'] or sid
        platforms[sid] = parent
        info = metadata.get(sid, {})
        if row['location_type'] != '1' or info.get('borough') == 'SI':
            continue
        loc = (float(row['stop_lon']), float(row['stop_lat']))
        coords[sid] = loc
        stations[sid] = [row['stop_name'], *loc, info.get('structure', ''), info.get('daytime_routes', ''), info.get('borough', '')]

    patterns, times, directions, nonpositive = schedule(zip_file, platforms, stations)
    served = {stop for _, _, pattern in patterns for stop in pattern}
    stations = {sid: station for sid, station in stations.items() if sid in served}
    entrances = sorted({(r['gtfs_stop_id'], float(r['entrance_longitude']), float(r['entrance_latitude']), r['entrance_type'])
                        for r in entrance_rows if r['gtfs_stop_id'] in stations})

    used_shapes = {shape for _, shape, _ in patterns}
    shape_rows = defaultdict(list)
    for row in rows(zip_file, 'shapes'):
        if row['shape_id'] in used_shapes:
            shape_rows[row['shape_id']].append((int(row['shape_pt_sequence']), float(row['shape_pt_lon']), float(row['shape_pt_lat'])))
    shapes = {key: [(lon, lat) for _, lon, lat in sorted(points)] for key, points in shape_rows.items()}

    geometry_counts = defaultdict(Counter)
    matched = {}
    max_alignment_error = 0.0
    for (route, sid, pattern), count in patterns.items():
        key = (sid, pattern)
        if key not in matched:
            try:
                matched[key] = align(shapes[sid], [coords[p] for p in pattern])
            except (KeyError, ValueError) as error:
                raise ValueError(f'Could not align {route} shape {sid}: {pattern}') from error
        alignments = matched[key]
        max_alignment_error = max(max_alignment_error, *(math.sqrt(row[1]) * METERS for row in alignments))
        for a, b, start, stop in zip(pattern, pattern[1:], alignments, alignments[1:]):
            if a != b:
                geometry_counts[route, a, b][sid, start, stop] += count

    segments = []
    for key, options in sorted(geometry_counts.items()):
        route, a, b = key
        # Prefer the path with the most scheduled trips; stable tiebreak across input orders.
        sid, start, stop = min(options, key=lambda candidate: (-options[candidate], candidate))
        points = clip(shapes[sid], start, stop, coords[a], coords[b])
        # The travel estimate uses time from departure to arrival, without station dwell.
        if not times[key]:
            raise ValueError(f'No positive runtime on {key}')
        duration = round(median(times[key].elements()))
        direction = directions[key].most_common(1)[0][0]
        segments.append([route, a, b, points, duration, direction])

    network = {'stations': dict(sorted(stations.items())), 'entrances': entrances, 'segments': segments}
    stats = {'patterns': len(patterns), 'shapes': len(shapes), 'nonpositive_times': nonpositive,
             'max_shape_alignment_error_m': round(max_alignment_error, 1), 'missing_station_metadata': sorted(stations.keys() - metadata.keys())}
    return network, stats


def read_source(path, url):
    if path is not None:
        return path.read_bytes()
    with urlopen(url, timeout=45) as response:
        return response.read()


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('gtfs', type=Path, nargs='?')
    parser.add_argument('--stations', type=Path)
    parser.add_argument('--entrances', type=Path)
    parser.add_argument('--output', type=Path, default=Path('public/subway/network.gz'))
    args = parser.parse_args()
    gtfs_input = args.gtfs if args.gtfs is not None else io.BytesIO(read_source(None, GTFS))
    with ZipFile(gtfs_input) as archive:
        network, stats = build(archive, json.loads(read_source(args.stations, STATIONS)),
                               json.loads(read_source(args.entrances, ENTRANCES)))
    args.output.parent.mkdir(parents=True, exist_ok=True)
    with TemporaryDirectory(dir=args.output.parent) as scratch:
        temp = Path(scratch) / args.output.name
        with temp.open('wb') as raw, gzip.GzipFile(filename='', mode='wb', fileobj=raw, mtime=0) as packed:
            packed.write(json.dumps(network, ensure_ascii=False, separators=(',', ':'), allow_nan=False).encode('utf-8'))
        temp.replace(args.output)
    print(json.dumps({**{key: len(value) for key, value in network.items()}, **stats}))


if __name__ == '__main__':
    main()
