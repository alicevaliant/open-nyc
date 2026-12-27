import gzip
import json
import unittest
from importlib import import_module

# The refresh command uses a hyphenated filename like district-areas.py.
districts = import_module('district-records')


class DistrictRecordsTest(unittest.TestCase):
    def test_bounded_sources(self):
        areas = json.loads(districts.AREAS.read_text())
        for district, (number, code) in districts.DISTRICTS.items():
            region, lots = districts.queries(areas[district], number, code)
            self.assertIn(f'bin between {number}000001 and {number}999999', region)
            self.assertIn(f"borough='{code}'", lots)
            north, west, south, east = map(float, region.split('the_geom,')[1][:-1].split(','))
            self.assertTrue(40.67 < south < north < 40.72)
            self.assertTrue(-73.95 < west < east < -73.88)

    def test_boundary_fringe(self):
        ring = [(0, 0), (500, 0), (500, 500), (0, 500), (0, 0)]
        self.assertTrue(districts.near_ring(250, 250, 0, ring))
        self.assertTrue(districts.near_ring(-30, -40, 50, ring))
        self.assertFalse(districts.near_ring(-40, -40, 50, ring))
        # A long outline crossing an edge despite its centre being >60m away.
        row = [None] * 7 + [-400, 500, 420, 0, 0, 10, -420, 0]
        self.assertTrue(districts.in_district(row, [ring]))
        row[7] -= 600
        self.assertFalse(districts.in_district(row, [ring]))

    def test_shipped_data(self):
        compressed = districts.TARGET.read_bytes()
        self.assertEqual(compressed[3:8], bytes(5))
        data = json.loads(gzip.decompress(compressed))
        base = {row[0] for row in json.loads(gzip.decompress(districts.BASE.read_bytes()))}
        by_bin = {row[0]: row for row in data}
        self.assertEqual([row[0] for row in data], sorted(by_bin))
        self.assertTrue(base.isdisjoint(by_bin))
        self.assertIn(3043688, base)  # Wonderville remains in nyc.gz.
        for borough in (3, 4):
            rows = [row for row in data if row[0] // 1000000 == borough]
            self.assertGreater(len(rows), 8000)
            self.assertGreater(sum(bool(row[4]) for row in rows), 4500)
            self.assertGreater(sum(bool(row[5]) for row in rows), 6500)
        for row in data:
            self.assertTrue(3000000 < row[0] < 5000000 and row[0] != 4000000)
            self.assertGreaterEqual(len(row), 13)
            self.assertEqual(len(row) % 2, 1)
            self.assertTrue(all(isinstance(n, int) for n in row[7:]))

        # One decoded footprint in each of BK0401, BK0402 and QN0502.
        areas = json.loads(districts.AREAS.read_text())
        for bid, ring in zip((3075700, 3401032, 4083323), areas['bushwick'] + areas['ridgewood'], strict=True):
            self.assertTrue(districts.in_district(by_bin[bid], [ring]))


if __name__ == '__main__':
    unittest.main()
