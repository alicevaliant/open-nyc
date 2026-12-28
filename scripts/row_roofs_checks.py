"""Synthetic offline checks for row_roofs.py; no tile cache or network needed."""

import unittest

import numpy as np

from row_roofs import UNIT, house, roof, sidewalk


class RowTests(unittest.TestCase):
    def test_grade_follows_sidewalk_not_lower_road_or_end_steps(self):
        row = [dict(number=i, ring=[[i + 12, 0], [i, 0]]) for i in range(0, 120, 12)]
        t = np.arange(0, 120 * UNIT, 0.5)
        walk = np.column_stack((t, -np.ones_like(t)))
        street = walk - [0, 2]
        h = 52 + 0.03 * t
        h[:2] -= 2
        grade = sidewalk(row, np.vstack((walk, street)), np.r_[h, h - 0.15])
        for i, value in grade.items():
            self.assertAlmostEqual(value, 52 + 0.03 * (i + 6) * UNIT)
        with self.assertRaisesRegex(ValueError, 'Sparse sidewalk'):
            sidewalk(row, street, h)

    def test_whole_depth_band_held_out_including_high_returns(self):
        x = np.tile(np.arange(1.5, 5, 0.5), 20)
        t = np.repeat(np.linspace(1.1, 6.9, 20), 7)
        h = 9.8 - 0.05 * t
        h[(t < 2.2) & (x < 2.5)] += 1.5
        front, fit = roof(x, t, h, 6, 8)
        self.assertEqual((front, fit['rearHeight']), (9.8, 9.4))
        self.assertEqual(fit['heldOut'], 140)
        self.assertEqual(fit['withinHalfMetre'], round(132 / 140, 3))
        with self.assertRaisesRegex(ValueError, 'Unsupported roof band'):
            roof(x, t, np.where(t < 2.2, 11.5, h), 6, 8)
        with self.assertRaisesRegex(ValueError, 'Sparse roof'):
            roof(x * 0.5, t, h, 6, 8)
        with self.assertRaisesRegex(ValueError, 'Unsupported roof'):
            roof(x, t, np.where(x < 3, 10, 7), 6, 8)

    def test_low_extension_not_averaged_into_main_plane(self):
        lot = dict(number=11, ring=[[0, 0], [13, 0], [13, -24], [5, -24], [5, -18], [0, -18]])
        x, y = np.meshgrid(np.arange(13), np.arange(24))
        xy = np.column_stack((x.ravel(), -y.ravel())) * UNIT
        z = 53 + np.where(xy[:, 1] < -18 * UNIT, 2.8, 9.5)
        record = house(lot, xy, z, 53)
        self.assertEqual(record['ring'], lot['ring'])
        self.assertEqual(record['height'], 9.5)
        self.assertEqual(record['fit']['rearHeight'], 9.5)
        self.assertEqual(record['fit']['extensionHeight'], 2.8)
        with self.assertRaisesRegex(ValueError, 'extension'):
            house(lot, xy[z > 60], z[z > 60], 53)


if __name__ == '__main__':
    unittest.main()
