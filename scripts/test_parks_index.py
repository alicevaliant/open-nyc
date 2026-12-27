import gzip
import json
import runpy
import unittest
from pathlib import Path

parks = runpy.run_path(str(Path(__file__).with_name('parks-index.py')))
records = parks['records']

# GeoJSON exterior counterclockwise; the local z axis flips winding.
OUTER = [[-74, 40.75], [-73.999, 40.75], [-73.999, 40.751], [-74, 40.751], [-74, 40.75]]
HOLE = [[-73.9999, 40.7501], [-73.9999, 40.7502], [-73.9998, 40.7502], [-73.9999, 40.7501]]
PART = [[-74, 40.74], [-73.9999997, 40.74], [-74, 40.7400003], [-74, 40.74]]
PROPERTY = {
    'gispropnum': 'M001', 'signname': 'Park', 'typecategory': 'Strip', 'acres': '0.25',
    'multipolygon': {'type': 'MultiPolygon', 'coordinates': [[OUTER, HOLE], [PART]]},
}


class ParksIndexTest(unittest.TestCase):
    def test_projection_and_open_rings(self):
        row, = records([{**PROPERTY, 'unused': 'ignore'}])
        key, name, kind, (first, second), acres = row
        self.assertEqual((key, name, kind, acres), ('M001', 'Park', 'Strip', 0.25))
        exterior, hole = first
        self.assertEqual(exterior[:2], [329.6, -4013.1])  # src/geo.js project(-74, 40.75)
        self.assertEqual(len(exterior), 8)
        self.assertEqual(len(hole), 6)
        tiny, = second
        self.assertEqual(len(set(zip(tiny[::2], tiny[1::2]))), 3)

    def test_reject_duplicate_id_or_incomplete_geometry(self):
        with self.assertRaises(ValueError):
            records([PROPERTY, PROPERTY])
        for bad in ([], [[]], [[OUTER[:-1]]], [[OUTER, []]], [[OUTER[:1] * 4]]):
            with self.subTest(bad=bad), self.assertRaises(ValueError):
                records([{**PROPERTY, 'multipolygon': {'type': 'MultiPolygon', 'coordinates': bad}}])

    def test_shipped_inventory(self):
        compressed = parks['TARGET'].read_bytes()
        self.assertEqual(compressed[3:8], bytes(5))  # No filename or timestamp.
        data = json.loads(gzip.decompress(compressed))
        by_id = {row[0]: row for row in data}
        self.assertEqual([row[0] for row in data], sorted(by_id))
        self.assertGreater(len(data), 2000)
        self.assertEqual({key[0] for key in by_id}, set('BMQRX'))
        self.assertEqual(by_id['B017'][1], 'Bushwick Playground')
        self.assertEqual(by_id['B310'][1], 'Bushwick Playground')
        self.assertEqual(by_id['B094'][4], 0.001)  # Sgt. Joyce Kilmer Square
        self.assertEqual(by_id['M058'][1], 'Marcus Garvey Park')
        self.assertTrue(any(len(p) > 1 for p in by_id['Q099'][3]))  # Flushing Meadows
        self.assertGreater(len(by_id['X039'][3]), 1)  # Pelham Bay includes slivers.
        for key, name, kind, polygons, acres in data:
            self.assertTrue(name and kind and polygons, key)
            for polygon in polygons:
                self.assertTrue(polygon, key)
                for i, ring in enumerate(polygon):
                    self.assertEqual(len(ring) % 2, 0, key)
                    pts = list(zip(ring[::2], ring[1::2]))
                    self.assertGreaterEqual(len(pts), 3, key)
                    self.assertNotEqual(pts[0], pts[-1], key)
                    area2 = sum(x*v - z*u for (x, z), (u, v) in zip(pts, pts[1:] + pts[:1]))
                    self.assertGreater(area2 if i else -area2, 0, key)


if __name__ == '__main__':
    unittest.main()
