import unittest

import numpy as np

from west_roofs import screen


class BlockScreen(unittest.TestCase):
    def setUp(self):
        self.ring = np.array([[0, 0], [12, 0], [12, 12], [0, 12], [0, 0]])
        self.ground = np.array([[i / 5, -2, 8, 2] for i in range(60)])
        self.roof = np.array([[i / 2, j / 2, 24, 1] for i in range(3, 22) for j in range(3, 22)])

    def fit(self):
        return screen(self.ring, np.vstack([self.ground, self.roof]))

    def test_level_and_perimeter(self):
        self.roof = np.vstack([self.roof, [[0.5, 2, 100, 17], [0.1, 6, 10, 1]]])
        fit = self.fit()
        self.assertEqual(fit['returns'], 361)
        self.assertEqual(fit['status'], 'level')
        self.assertEqual(fit['p10_50_90'], [16, 16, 16])

    def test_noisy_or_missing_ground(self):
        self.ground[::2, 2] += 1
        self.assertEqual(self.fit()['status'], 'slope')
        self.ground[:, 1] = -9
        self.assertEqual(self.fit()['status'], 'ground')

    def test_rear_ground_excluded_by_address_street(self):
        yard = self.ground + [0, 16, 3, 0]
        points = np.vstack([yard, self.ground, self.roof])
        self.assertEqual(screen(self.ring, points)['status'], 'slope')
        self.assertEqual(screen(self.ring, points, np.array([6, -8]))['ground'], 8)
        self.assertEqual(screen(self.ring, points, np.array([6, 20]))['ground'], 11)

    def test_two_levels(self):
        self.roof[:180, 2] += 5
        self.assertEqual(self.fit()['status'], 'mixed')

    def test_only_one_wing(self):
        self.roof = self.roof[:140]
        self.assertEqual(self.fit()['status'], 'partial')
        self.roof = self.roof[:40]
        self.assertEqual(self.fit()['status'], 'sparse')


if __name__ == '__main__':
    unittest.main()
