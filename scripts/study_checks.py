"""Offline tests for the optional reconstruction environment, no network or photos."""

import unittest
import hashlib
import tempfile
from pathlib import Path
from PIL import Image
import numpy as np
from reconstruct import project, rectify, roof, facade


class StudyTests(unittest.TestCase):
    def test_oblique_photo(self):
        matrix = rectify([[10, 20], [130, 10], [130, 140], [10, 120]], 12, 10)
        # Diagonal intersection maps to the metric centre.
        np.testing.assert_allclose(
            project(matrix, [10 + 120 * 10 / 23, 20 + 120 * 10 / 23]), [6, 5]
        )

    def test_changed_photo_and_repeated_window_are_rejected(self):
        with tempfile.TemporaryDirectory() as folder:
            root = Path(folder)
            file = root / 'reference.png'
            Image.new('RGB', (120, 120)).save(file)
            ref = dict(corners=[[0, 0], [120, 0], [120, 120], [0, 120]], size=[120, 120], sha256='')
            window = ['window', 10, 35, 20, 65]
            spec = dict(
                photo=ref,
                levels=[[0, 80, 120, 80], [0, 30, 120, 30], [0, 20, 120, 20]],
                holdout=[[60, 80], [60, 30], [60, 20]],
                openings=[window, window],
            )
            with self.assertRaisesRegex(ValueError, 'revision'):
                facade(spec, 12, 12, file, root)
            ref['sha256'] = hashlib.sha256(file.read_bytes()).hexdigest()
            with self.assertRaisesRegex(ValueError, 'Overlapping'):
                facade(spec, 12, 12, file, root)
            spec['openings'].pop()
            boxes, _, errors = facade(spec, 12, 12, file, root)
            self.assertEqual(boxes, [['window', 1, 5.5, 2, 8.5]])
            self.assertEqual(errors, [0, 0, 0])

    def test_clutter_above_rear_roof_does_not_tilt_it(self):
        t = np.arange(0.01, 20, 0.025)
        h = np.where(t < 12, 16 + t * 0.35, 6.0)
        h[::13] += 5
        planes, scores = roof(20, t, h)
        np.testing.assert_allclose(planes, [[0, 12, 16, 20.2], [12, 20, 6, 6]], atol=0.04)
        self.assertEqual(scores['heldOut'], 160)

    def test_missing_depth_cannot_silently_extend_a_roof(self):
        t = np.arange(0.01, 10, 0.025)
        with self.assertRaisesRegex(ValueError, 'Sparse roof'):
            roof(20, t, np.full_like(t, 6.0))

    def test_two_elevations_across_the_width_require_review(self):
        t = np.arange(0.01, 20, 0.025)
        with self.assertRaises(ValueError):
            roof(20, t, np.where(np.arange(len(t)) % 2, 11.0, 17.0))


if __name__ == '__main__':
    unittest.main()
