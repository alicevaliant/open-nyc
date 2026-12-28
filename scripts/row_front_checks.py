"""Checks for row_front homography and projection."""

import json
import unittest
from pathlib import Path

import numpy as np

import row_front

# Skewed quad (TL TR BR BL, image pixels) from a known wall-to-image homography.
QUAD = [
    [34.090909, 34.090909],
    [135.416667, 15.625],
    [101.851852, 97.222222],
    [10.0, 120.0],
]
WALL_CORNERS = [[0, 1], [1, 1], [1, 0], [0, 0]]


class RowFrontHomographyTest(unittest.TestCase):
    def test_maps_skewed_quad_to_unit_wall(self):
        matrix = row_front.homography(QUAD)
        self.assertIsInstance(matrix, np.ndarray)
        self.assertEqual(matrix.shape, (3, 3))
        for corner, wall in zip(QUAD, WALL_CORNERS):
            np.testing.assert_allclose(list(row_front.project(matrix, corner)), wall, atol=1e-4)

    def test_interior_point_and_inverse(self):
        matrix = row_front.homography(QUAD)
        # Interior point from the same wall-to-image homography.
        image = [49.180328, 81.454918]
        point = row_front.project(matrix, image)
        np.testing.assert_allclose(list(point), [0.3, 0.4], atol=1e-4)
        back = row_front.project(np.linalg.inv(matrix), point)
        np.testing.assert_allclose(list(back), image, atol=1e-3)
        # Diagonal intersection always lands at the wall centre.
        diag = [71.428571, 68.877551]
        np.testing.assert_allclose(list(row_front.project(matrix, diag)), [0.5, 0.5], atol=1e-4)

    def test_rejects_bad_corners(self):
        tl, tr, br, bl = QUAD
        cases = {
            'reversed winding': [bl, br, tr, tl],
            'concave': [[0, 0], [10, 0], [4, 4], [0, 10]],
            'duplicate': [tl, tl, br, bl],
            'nan': [tl, [float('nan'), tr[1]], br, bl],
            'inf': [tl, [float('inf'), tr[1]], br, bl],
        }
        for name, corners in cases.items():
            with self.subTest(name):
                with self.assertRaises(ValueError):
                    row_front.homography(corners)


class RowFrontProfileTest(unittest.TestCase):
    root = Path(__file__).resolve().parents[1]

    def setUp(self):
        self.spec = json.loads((self.root / 'surveys/sylvan-front.json').read_text())

    def test_reading_reproduces_bundled_profile(self):
        accepted = json.loads((self.root / 'src/studies/sylvan-front.json').read_text())
        self.assertEqual(row_front.profile(self.spec), accepted)

    def test_rejects_misplaced_door(self):
        self.spec['door'] = self.spec['windows'][0]
        with self.assertRaises(ValueError):
            row_front.profile(self.spec)

    def test_rejects_overlapping_windows(self):
        self.spec['upper'][1] = self.spec['upper'][0]
        with self.assertRaisesRegex(ValueError, 'overlap'):
            row_front.profile(self.spec)


if __name__ == '__main__':
    unittest.main()
