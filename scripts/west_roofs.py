"""Screen tax-block plans for a single roof level. Offline review only.

Use the output of node scripts/west-side.js --plans. The city ring is a
bounding hypothesis, not proof of current construction. No automatic edits.
"""

import argparse
from collections import defaultdict
import json
from pathlib import Path

import numpy as np
from scipy.spatial import cKDTree

from circle_heights import CENTER, ROTATE, UNIT, cloud, inset, plateau


def screen(ring, nearby, road=None):
    # Grade proxy: adjacent class-2 shots on dry land. Courtyards and slopes
    # can make the reference ambiguous. Never infer one from PLUTO height.
    ground = nearby[nearby[:, 3] == 2]
    outside = ~inset(ground[:, :2], ring, margin=0)
    x, y = ground[:, :2].T
    distance = np.full(len(x), np.inf)
    for a, b in zip(ring, ring[1:]):
        dx, dy = b - a
        if dx or dy:
            u, v = x - a[0], y - a[1]
            t = np.clip((u * dx + v * dy) / (dx * dx + dy * dy), 0, 1)
            distance = np.minimum(distance, (u - t * dx) ** 2 + (v - t * dy) ** 2)
    candidate = outside & (distance >= 1) & (distance <= 36)
    # Prefer a compact patch on the side facing the address street. Apply
    # the same spread test; do not search for the flattest patch.
    if road is not None and np.any(candidate):
        d = np.linalg.norm(ground[:, :2] - road, axis=1)
        closest = d[candidate].min()
        if closest <= 22:
            candidate &= d <= closest + 5
    z = ground[candidate, 2]
    if len(z) < 30:
        return dict(status='ground', groundCount=len(z))
    low, mid, high = np.quantile(z, [0.1, 0.5, 0.9])
    grade = dict(
        groundCount=len(z), ground=round(float(mid), 2), spread=round(float(high - low), 2)
    )
    if high - low > 0.5:
        return dict(grade, status='slope')
    raised = nearby[np.isin(nearby[:, 3], [1, 17]) & (nearby[:, 2] > mid + 2)]
    sample = raised[inset(raised[:, :2], ring, margin=1)]
    fit = plateau(sample, mid)
    # A single surviving patch is not representative of a whole roof.
    if fit['status'] == 'level':
        centre = (ring.min(axis=0) + ring.max(axis=0)) / 2
        quadrants = (sample[:, 0] >= centre[0]) + 2 * (sample[:, 1] >= centre[1])
        if np.bincount(quadrants, minlength=4).min() < 5:
            fit['status'] = 'partial'
    return dict(grade, **fit)


def audit(blocks, root, fetch):
    # Decode one local group at a time. Shared nodes are cached on disk.
    groups = defaultdict(list)
    for block in blocks:
        for house in block['buildings']:
            plan = np.array(house['ring']).reshape(-1, 2).cumsum(axis=0)
            if len(plan) < 3:
                raise ValueError('Missing city footprint')
            if not np.array_equal(plan[0], plan[-1]):
                plan = np.vstack([plan, plan[0]])
            ring = (plan * UNIT - CENTER) @ ROTATE
            centre = (ring.min(axis=0) + ring.max(axis=0)) / 2
            road = (np.array(house['road']) - CENTER) @ ROTATE if 'road' in house else None
            groups[tuple(np.floor(centre / 320))].append((house['bin'], plan, ring, centre, road))
    result = {}
    for group in groups.values():
        points = cloud([{'r': row[1]} for row in group], root, fetch)
        tree = cKDTree(points[:, :2])
        for bin_id, _, ring, centre, road in group:
            radius = np.max(np.linalg.norm(ring - centre, axis=1)) + 6
            nearby = points[tree.query_ball_point(centre, radius)]
            result[bin_id] = screen(ring, nearby, road)
        del tree, points
    return result


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('plans', type=Path)
    parser.add_argument('scratch', type=Path)
    parser.add_argument('--fetch', action='store_true')
    args = parser.parse_args()
    args.scratch.mkdir(exist_ok=True, parents=True)
    rows = audit(json.loads(args.plans.read_text()), args.scratch, args.fetch)
    print(json.dumps(rows, allow_nan=False, sort_keys=True, separators=(',', ':')))
