"""Offline checks for the Circle measurements. No network or laser cache needed."""

import json
from pathlib import Path
import tempfile
import unittest

import numpy as np

from circle_heights import CENTER, ROTATE, UNIT, grade, inset, nodes, plateau


class CircleHeights(unittest.TestCase):
    def test_two_vertical_nodes_and_hierarchy_page(self):
        # Same horizontal footprint, split at ~91 m. The sibling page is
        # outside the query and deliberately absent from the cache.
        with tempfile.TemporaryDirectory() as folder:
            root = Path(folder)
            (root / '0-0-0-0.json').write_text(
                json.dumps(
                    {
                        '0-0-0-0': 1,
                        '6-31-41-31': -1,
                        '6-32-41-31': -1,
                    }
                )
            )
            (root / '6-31-41-31.json').write_text(
                json.dumps(
                    {
                        '6-31-41-31': 1,
                        '8-127-164-126': 12,
                        '8-127-164-127': 6,
                        '8-127-164-125': 7,
                        '9-254-328-253': 0,
                    }
                )
            )
            xy = [-8267099, 4937860] + np.array([127.2, 164.2]) * (62980 / 256)
            found = set(nodes(root, False, np.r_[xy, 0], np.r_[xy + 5, 300]))
            self.assertEqual(
                found, {'0-0-0-0.laz', '6-31-41-31.laz', '8-127-164-126.laz', '8-127-164-127.laz'}
            )

    def test_no_second_tile_offset_or_convex_hull(self):
        corner = (np.array([4401, -13917]) * UNIT - CENTER) @ ROTATE
        np.testing.assert_allclose(corner, [-14, -304], atol=0.5)
        ring = np.array([[0, 0], [6, 0], [6, 2], [2, 2], [2, 6], [0, 6], [0, 0]])
        xy = np.array([[1, 1], [1, 4], [4, 1], [4, 4], [1.7, 1.7], [-1, 4]])
        for shape in (ring, ring[::-1]):
            np.testing.assert_array_equal(inset(xy, shape), [1, 1, 1, 0, 0, 0])

    def test_grade_rejects_sparse_or_uneven_ground(self):
        walk = np.array([[i / 4, 1, 24, 2] for i in range(40)])
        road = walk + [0, 2, -0.15, 0]
        clutter = walk + [0, 0, 40, 16]
        box = (0, 0, 10, 2)
        datum, record = grade(np.vstack((walk, road, clutter)), box)
        self.assertEqual((datum, record['returns']), (24, 40))
        with self.assertRaisesRegex(ValueError, 'Sparse'):
            grade(walk[:30], box)
        walk[:10, 2] += 1
        with self.assertRaisesRegex(ValueError, 'Uneven'):
            grade(walk, box)

    def test_hold_out_squares_not_individual_shots(self):
        points = np.array([[2 * i, 0, 100 + i, 1] for i in range(5) for _ in range(15)])
        fit = plateau(points, 23)
        self.assertEqual(fit['status'], 'mixed')
        self.assertEqual(fit['medianError'], 1.5)
        self.assertEqual(fit['withinHalfMetre'], 0.2)
        self.assertEqual(plateau(points[:60], 23)['status'], 'sparse')
        points[:60, 2] = 100
        fit = plateau(points, 23)
        self.assertEqual((fit['status'], fit['withinHalfMetre']), ('level', 0.8))
        self.assertEqual(fit['p10_50_90'], [77, 77, 81])

    def test_observed_setbacks(self):
        folder = Path(__file__).resolve().parents[1] / 'surveys'
        buildings = json.loads((folder / 'circle-heights.json').read_text())['buildings']
        regions = {(p['part'], p.get('site')): p for b in buildings for p in b['regions']}
        for part in (82, 83, 84):
            test = regions[part, None]['towerTest']
            fraction = test['above200'] / test['returns']
            if part == 82:
                self.assertEqual(test['excluding'], [83, 84])
                self.assertLess(fraction, 0.02)
            else:
                self.assertGreater(fraction, 0.6)
        gap = regions[134, 'between towers']
        self.assertEqual(gap['status'], 'level')
        for site in ('north tower', 'south tower'):
            top = regions[134, site]
            self.assertGreater(top['p10_50_90'][0] - gap['p10_50_90'][2], 40)
            self.assertGreater(top['withinThreeMetres'], 0.95)


if __name__ == '__main__':
    unittest.main()
