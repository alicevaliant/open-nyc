"""Measure Columbus Circle roof plateaus from NY_NewYorkCity (not a viewer model).

python3 -B scripts/circle_heights.py surveys/circle-parts.json SCRATCH [--fetch]
Keep SCRATCH outside the checkout. Print candidate observations for review.

One record per BIN. Full-part samples use a 0.7 m inset, including concave
corners; site samples further restrict that area to the given box. Overlapping
samples are not independent and counts must not be added. p10_50_90 are
metres above the local class-2 frontage median; ground itself is EPT Z.
class17 counts the subset of shots coded 17 rather than 1; e.g. the Century
tower probes have only class 1. Do not assume independent strip coverage.

The five-fold test leaves out whole 2 m squares and predicts all retained
returns once per region using the training median. 'level' requires at least
50 shots, >=3 in every fold, median absolute error <=0.25 m and >=75% within
0.5 m. 'mixed' retains wall returns, equipment, occlusion and multiple roof
levels; even a strong withinThreeMetres score is not a flat roof fit. 'sparse'
is descriptive only. The separate above200 counts test the mapped extent of
the twin towers, not the exact parapet or the shape of the glass crowns.
"""

import argparse
from concurrent.futures import ThreadPoolExecutor
import json
from pathlib import Path
from urllib.request import urlopen

import laspy
import numpy as np

from reconstruct import ORIGIN, S, TILE, URL, cached

# Survey axes are east along W 59th, south down Eighth. The tile coordinates
# in circle-parts.json already include the offset from the origin tile.
CENTER = np.array([1857, -6025.85])
ROTATE = np.array([[0.87462, -0.4848], [0.4848, 0.87462]])
UNIT = TILE * S / 4096


def nodes(root, fetch, lo, hi, key='0-0-0-0'):
    path = root / (key + '.json')
    if not path.exists() and fetch:
        with urlopen(URL + 'ept-hierarchy/' + path.name, timeout=45) as response:
            path.write_bytes(response.read())
    for name, count in json.loads(path.read_text()).items():
        depth, i, j, k = map(int, name.split('-'))
        # Fixed cubic bounds from NY_NewYorkCity/ept.json. Each node
        # contributes its own points, even when it also has children.
        side = 62980 / 2**depth
        corner = [-8267099, 4937860, -31153] + side * np.array([i, j, k])
        if np.any(corner > hi) or np.any(corner + side < lo):
            continue
        if count == -1:
            yield from nodes(root, fetch, lo, hi, name)
        elif count > 0:
            yield name + '.laz'


def cloud(parts, root, fetch):
    xy = np.concatenate([part['r'] for part in parts]) * UNIT
    box = np.array([xy.min(axis=0) - 8, xy.max(axis=0) + 8])
    bounds = (box / S + ORIGIN) * [1, -1]
    lo, hi = np.r_[bounds.min(axis=0), 0], np.r_[bounds.max(axis=0), 300]
    names = sorted(nodes(root, fetch, lo, hi))
    with ThreadPoolExecutor(max_workers=4) as pool:
        paths = list(pool.map(lambda name: cached(root, name, fetch), names))
    points = []
    for path in paths:
        f = laspy.read(path)
        xy = (np.column_stack((f.x, -np.asarray(f.y))) - ORIGIN) * S
        z = np.asarray(f.z)
        keep = np.all((xy >= box[0]) & (xy <= box[1]), axis=1) & (z > 0) & (z < 300)
        points.append(
            np.column_stack(((xy[keep] - CENTER) @ ROTATE, z[keep], f.classification[keep]))
        )
    return np.concatenate(points)


# Local boxes [west, north, east, south] in metres. Street strips reference
# one entrance/frontage, not a shared grade across these sloping blocks.
SIDEWALKS = {
    82: (-68, -11, -64, 11),
    34: (17, 78, 44, 81),
    170: (-16, -131, -13, -106),
    113: (-14, -222, -11, -162),
    134: (-13, -304, -10, -242),
}

# Probe interiors read from a preliminary plan of binned returns. They are
# not fitted boundaries. Holdouts test level consistency *given* the boxes,
# not discovery of the boxes, the size of a setback or unseen elevations.
PROBES = {
    17: {'west strip': (-164, -35, -161, 35)},
    28: {'north apron': (-145, -58, -90, -55), 'south apron': (-145, 68, -60, 70)},
    33: {'atrium': (-95, -10, -74, 10), 'northeast': (-82, -37, -70, -23)},
    43: {'south podium': (-135, 56, -70, 64)},
    48: {'north ledge': (-136, -52, -96, -50)},
    56: {'south ledge': (-150, 46, -106, 53)},
    57: {'north inner': (-118, -45, -100, -35)},
    58: {'north west': (-155, -29, -149, -17)},
    60: {'south west': (-151, 18, -130, 40)},
    80: {'south shoulder': (-96, 45, -79, 47)},
    81: {'north shoulder': (-148, -48, -132, -46)},
    83: {'south crown': (-105, 22, -96, 36)},
    84: {'north crown': (-138, -34, -130, -21)},
    34: {
        'upper': (27, 68, 40, 75),
        'north ledge': (30, 58, 36, 60),
    },
    170: {
        'east roof': (-24, -135, -20, -101),
        'south projection': (-38, -98, -27, -92),
        'mechanical': (-38, -130, -26, -116),
    },
    113: {
        'north ledge': (-38, -223, -20, -221),
        'east terrace': (-21, -209, -19, -177),
        'east inner terrace': (-23, -211, -21, -175),
        'roof': (-38, -198, -25, -187),
        'north cap': (-38, -207, -28, -201),
        'south cap': (-38, -185, -28, -179),
    },
    134: {
        'north rear': (-83, -299, -71, -295),
        'south rear': (-83, -251, -71, -247),
        'north wing': (-59, -297, -53, -285),
        'south wing': (-59, -261, -53, -248),
        'north machinery': (-52, -296, -46, -293),
        'south machinery': (-52, -254, -46, -250),
        'north tower': (-33, -295, -19, -285),
        'south tower': (-33, -260, -19, -250),
        'between towers': (-31, -275, -21, -267),
        'east ledge': (-20, -276, -18, -267),
        'outer ledge': (-18, -276, -16, -267),
    },
}


def inside(xy, box):
    return np.all((xy >= box[:2]) & (xy < box[2:]), axis=1)


def grade(points, box):
    # Class 2 alone covers these frontage strips. Do not assume that class
    # 18 (overlap ground in parts of this collection) is always usable.
    walk = points[inside(points[:, :2], box) & (points[:, 3] == 2)]
    axis = 0 if box[2] - box[0] > box[3] - box[1] else 1
    coverage = np.histogram(walk[:, axis], 4, (box[axis], box[axis + 2]))[0]
    if len(walk) < 30 or coverage.min() < 2:
        raise ValueError('Sparse frontage ground')
    low, mid, high = np.quantile(walk[:, 2], [0.1, 0.5, 0.9])
    if high - low > 0.4:
        raise ValueError('Uneven frontage ground')
    return mid, dict(
        box=box,
        returns=len(walk),
        ground=round(float(mid), 3),
        spread90minus10=round(float(high - low), 3),
    )


def inset(xy, ring, margin=0.7):
    # Even-odd crossings handle the curved and recessed (nonconvex) fronts.
    if not np.array_equal(ring[0], ring[-1]):
        raise ValueError('Expected a closed part ring')
    x, y = xy.T
    keep = np.zeros(len(x), dtype=bool)
    near = np.zeros_like(keep)
    for a, b in zip(ring, ring[1:]):
        dx, dy = b - a
        if dy:
            crosses = (a[1] > y) != (b[1] > y)
            keep ^= crosses & (x < a[0] + (y - a[1]) * dx / dy)
        if margin and (dx or dy):
            u, v = x - a[0], y - a[1]
            t = np.clip((dx * u + dy * v) / (dx * dx + dy * dy), 0, 1)
            near |= (u - t * dx) ** 2 + (v - t * dy) ** 2 < margin**2
    return keep & ~near


def plateau(points, datum):
    # Fit a constant on four folds and predict the fifth. Hold out whole
    # 2 m squares; grade is independent. Keep outliers in the test counts.
    x, y, z, cls = points.T
    h = z - datum
    fit = dict(returns=len(h), class17=int(np.sum(cls == 17)))
    if not len(h):
        return dict(fit, status='sparse')
    fit['p10_50_90'] = np.quantile(h, [0.1, 0.5, 0.9]).round(2).tolist()
    fold = (np.floor(x / 2) + 2 * np.floor(y / 2)) % 5
    if len(h) < 50 or np.bincount(fold.astype(int), minlength=5).min() < 3:
        return dict(fit, status='sparse')
    errors = np.empty(len(h))
    for i in range(5):
        test = fold == i
        errors[test] = np.abs(h[test] - np.median(h[~test]))
    median, fraction = np.median(errors), np.mean(errors <= 0.5)
    return dict(
        fit,
        medianError=round(float(median), 3),
        withinHalfMetre=round(float(fraction), 3),
        withinThreeMetres=round(float(np.mean(errors <= 3)), 3),
        status='level' if median <= 0.25 and fraction >= 0.75 else 'mixed',
    )


def survey(parts, points):
    rings = {p['part']: (np.array(p['r']) * UNIT - CENTER) @ ROTATE for p in parts}
    ground = points[points[:, 3] == 2]
    # Local above-ground codes, not roof labels. Retain walls and clutter
    # rather than silently discarding points far from the expected height.
    high = points[np.isin(points[:, 3], [1, 17])]
    records = []
    for main, box in SIDEWALKS.items():
        bin_id = next(p['bin'] for p in parts if p['part'] == main)
        datum, sidewalk = grade(ground, box)
        ring = rings[main]
        bounds = np.r_[ring.min(axis=0) - 2, ring.max(axis=0) + 2]
        near = high[inside(high[:, :2], bounds) & (high[:, 2] > datum + 2)]
        regions = []
        # Take one complete outline per BIN rather than clipped tile copies.
        # At 25 Columbus Circle also test each mapped sub-part independently.
        ids = [main] if main != 82 else [p['part'] for p in parts if p['bin'] == bin_id]
        for part in ids:
            roof = near[inset(near[:, :2], rings[part])]
            region = dict(part=part, **plateau(roof, datum))
            if part in (82, 83, 84):
                outside = np.ones(len(roof), dtype=bool)
                if part == 82:
                    for tower in (83, 84):
                        outside &= ~inset(roof[:, :2], rings[tower], margin=0)
                region['towerTest'] = dict(
                    excluding=[83, 84] if part == 82 else [],
                    returns=int(outside.sum()),
                    above200=int(np.sum(roof[outside, 2] > datum + 200)),
                )
            regions.append(region)
            for name, probe in PROBES.get(part, {}).items():
                sample = roof[inside(roof[:, :2], probe)]
                regions.append(dict(part=part, site=name, box=probe, **plateau(sample, datum)))
        records.append(dict(bin=bin_id, sidewalk=sidewalk, regions=regions))
    return records


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('parts', type=Path)
    parser.add_argument('scratch', type=Path)
    parser.add_argument('--fetch', action='store_true', help='download missing USGS nodes')
    args = parser.parse_args()
    args.scratch.mkdir(parents=True, exist_ok=True)
    parts = json.loads(args.parts.read_text())
    result = dict(
        source=URL + 'ept.json',
        method='scripts/circle_heights.py',
        units='Metres above frontage ground (ground is EPT Z). Boxes: west, north, east, south in the Circle frame.',
        limits='Overlapping samples. Holdouts test levels within selected areas, not setback edges. Mixed and sparse are not flat fits.',
        buildings=survey(parts, cloud(parts, args.scratch, args.fetch)),
    )
    print(json.dumps(result, indent=2, allow_nan=False))
