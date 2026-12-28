"""Measure the Sylvan Terrace row from the USGS NY_NewYorkCity EPT.

python3 scripts/row_roofs.py surveys/sylvan-lots.json SCRATCH [--fetch]
Print a candidate for review. As in reconstruct.py, cache outside the checkout.
"""

import argparse
import json
from pathlib import Path

import laspy
import numpy as np

from reconstruct import ORIGIN, S, TILE, cached

UNIT = TILE * S / 4096


def cloud(lots, root, fetch):
    grid = np.concatenate([lot['ring'] for lot in lots]) * UNIT
    lo, hi = grid.min(axis=0), grid.max(axis=0)
    bounds = (np.array([lo, hi]) / S + ORIGIN) * [1, -1]
    points = []
    # All twenty houses and both sidewalks fit this single EPT elevation slab.
    for level in range(9):
        side = 62980 / 2**level
        ij = np.floor((bounds - [-8267099, 4937860]) / side).astype(int)
        for i in range(ij[:, 0].min(), ij[:, 0].max() + 1):
            for j in range(ij[:, 1].min(), ij[:, 1].max() + 1):
                name = f'{level}-{i}-{j}-{int(31153 // side)}.laz'
                f = laspy.read(cached(root, name, fetch))
                xy = (np.column_stack((f.x, -np.asarray(f.y))) - ORIGIN) * S
                keep = np.all((xy >= lo) & (xy <= hi), axis=1)
                points.append(np.column_stack((xy, f.z, f.classification))[keep])
    x, y, z, cls = np.concatenate(points).T
    return np.column_stack((x, y)), z, cls


def line(t, h):
    # Median pairwise slope. Skip short baselines dominated by point noise.
    i, j = np.triu_indices(len(t), 1)
    far = abs(t[i] - t[j]) >= 1
    if not far.any():
        raise ValueError('Insufficient baseline')
    slope = np.median((h[i] - h[j])[far] / (t[i] - t[j])[far])
    return slope, np.median(h - slope * t)


def sidewalk(row, xy, z):
    # Share one sloping datum along each sidewalk, never across the road.
    # Exclude the end steps and sample inside the curb, not the cobbles.
    a, b = np.array([row[0]['ring'][1], row[-1]['ring'][0]]) * UNIT
    length = np.linalg.norm(b - a)
    along = (b - a) / length
    t = (xy - a) @ along
    offset = (xy - a) @ [along[1], -along[0]]
    keep = (t > 1) & (t < length - 1) & (offset > 0.5) & (offset < 1.5)
    t, z = t[keep], z[keep]
    if np.histogram(t, 5, (0, length))[0].min() < 4:
        raise ValueError('Sparse sidewalk')
    model = line(t, z)
    if np.quantile(abs(z - np.polyval(model, t)), 0.9) > 0.2:
        raise ValueError('Uneven sidewalk')
    return {
        lot['number']: np.polyval(model, (np.mean(lot['ring'][:2], axis=0) * UNIT - a) @ along)
        for lot in row
    }


def inset(xy, ring, margin):
    inside = np.ones(len(xy), dtype=bool)
    for a, b in zip(ring, np.roll(ring, -1, axis=0)):
        dx, dy = (b - a) / np.linalg.norm(b - a)
        inside &= (xy - a) @ [dy, -dx] >= margin
    return inside


def roof(x, t, h, width, depth):
    # Hold out entire depth bands, not random shots between near neighbours.
    # Each return is scored once; then refit on all observations for display.
    fold = np.digitize(t, np.linspace(1, depth - 1, 6)[1:-1])
    error = np.empty(len(h))
    for band in range(5):
        test = fold == band
        left = x[test] < width / 2
        if min(left.sum(), (~left).sum()) < 3:
            raise ValueError('Sparse roof coverage')
        model = line(t[~test], h[~test])
        error[test] = abs(h[test] - np.polyval(model, t[test]))
        if np.mean(error[test] <= 0.5) <= 0.5:
            raise ValueError('Unsupported roof band')
    median, fraction = np.median(error), np.mean(error <= 0.5)
    if len(h) < 50 or median > 0.25 or fraction < 0.75:
        raise ValueError('Unsupported roof fit')
    slope, height = line(t, h)
    if not (7 < height < 12 and abs(slope) < 0.2):
        raise ValueError('Unexpected roof profile')
    return round(float(height), 2), dict(
        rearHeight=round(float(height + depth * slope), 2),
        heldOut=len(h),
        medianError=round(float(median), 3),
        withinHalfMetre=round(float(fraction), 3),
    )


def house(lot, xy, z, grade):
    ring = np.array(lot['ring']) * UNIT
    a, b = ring[:2]
    fit = dict(ground=round(float(grade), 2))
    if lot['number'] == 11:
        # Split the mapped return at the inside corner. Only enough support
        # for a separate median, not a second plane or a validation claim.
        _, _, c, d, e, f = ring
        corner = c + (b - c) * np.linalg.norm(e - d) / np.linalg.norm(c - b)
        ring = np.array([a, b, corner, f])
        extra = z[inset(xy, np.array([e, corner, c, d]), 0.35)] - grade
        if not (
            len(extra) >= 12
            and 1 < np.median(extra) < 5
            and np.ptp(np.quantile(extra, [0.1, 0.9])) <= 0.75
        ):
            raise ValueError('Check rear extension')
        fit.update(extensionHeight=round(float(np.median(extra)), 2), extensionReturns=len(extra))
    width = np.linalg.norm(b - a)
    along = (b - a) / width
    inward = np.array([along[1], -along[0]])
    depth = (ring[2:].mean(axis=0) - a) @ inward
    # The metre inset excludes party walls and vertical returns on exposed ends.
    keep = inset(xy, ring, 1) & (z > grade + 2)
    offset = xy[keep] - a
    height, stats = roof(offset @ along, offset @ inward, z[keep] - grade, width, depth)
    return dict(lot, height=height, fit={**fit, **stats})


def survey(lots, root, fetch):
    if sorted(lot['number'] for lot in lots) != list(range(1, 21)):
        raise ValueError('Expected both complete rows')
    xy, z, cls = cloud(lots, root, fetch)
    # Local codes: 2 and 18 trace the ground; 1 and 17 include roofs on
    # the two overlapping strips. These are not universal building labels.
    ground = np.isin(cls, [2, 18])
    high = np.isin(cls, [1, 17])
    grades = {}
    for side in (0, 1):
        row = [lot for lot in lots if lot['number'] % 2 == side]
        row.sort(key=lambda lot: lot['number'], reverse=bool(side))
        grades.update(sidewalk(row, xy[ground], z[ground]))
    xy, z = xy[high], z[high]
    records = []
    for lot in lots:
        try:
            records.append(house(lot, xy, z, grades[lot['number']]))
        except ValueError as error:
            raise ValueError(f"BIN {lot['bin']}: {error}") from error
    return records


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('lots', type=Path)
    parser.add_argument('scratch', type=Path)
    parser.add_argument('--fetch', action='store_true', help='download missing USGS nodes')
    args = parser.parse_args()
    args.scratch.mkdir(parents=True, exist_ok=True)
    records = survey(json.loads(args.lots.read_text()), args.scratch, args.fetch)
    print(json.dumps(records, indent=2, allow_nan=False))
