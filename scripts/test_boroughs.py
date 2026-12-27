import json
import runpy
import unittest
from collections import Counter
from pathlib import Path

nta = runpy.run_path(str(Path(__file__).with_name('boroughs.py')))


def unpack(ring):
    return [complex(x, z) for x, z in zip(ring[::2], ring[1::2])]


class BoroughsTest(unittest.TestCase):
    def test_target_avoids_hole_in_largest_component(self):
        island = [[-74, 40.75], [-74, 40.75003], [-73.99995, 40.75], [-74, 40.75]]
        exterior = [[-74, 40.76], [-74, 40.77], [-73.99, 40.77], [-73.99, 40.76], [-74, 40.76]]
        hole = [[-73.998, 40.763], [-73.992, 40.763], [-73.992, 40.767], [-73.998, 40.767], [-73.998, 40.763]]
        feature = {
            'properties': dict(nta2020='MN0101', ntaname='Test', boroname='Manhattan', ntatype='9'),
            'geometry': {'type': 'MultiPolygon', 'coordinates': [[island], [exterior, hole]]},
        }
        row, = nta['records']([feature])
        _, _, _, _, x, z, radius, ((tiny,), (outer, inner)) = row
        self.assertEqual(tiny[:2], [329.6, -4013.1])  # src/geo.js project(-74, 40.75)
        self.assertEqual(len(tiny), 6)
        self.assertGreater(radius, 160)
        self.assertGreater(nta['clearance'](complex(x, z), nta['edges'](unpack(outer))), 0)
        self.assertLess(nta['clearance'](complex(x, z), nta['edges'](unpack(inner))), 0)
        with self.assertRaises(ValueError):
            nta['records']([feature, feature])
        for bad in ([], [[]], [[exterior[:-1]]], [[island[:1]*4]], [[exterior, []]]):
            feature['geometry']['coordinates'] = bad
            with self.subTest(bad=bad), self.assertRaises(ValueError):
                nta['records']([feature])

    def test_shared_edge_simplifies_from_both_sides(self):
        # Both arcs start mid-border; a sub-tolerance wiggle should disappear
        # without opening a seam or removing junctions at either end.
        west = [40+20j, 39+30j, 40+40j, 40j, 0j, 40+0j, 41+10j]
        east = [39+30j, 40+20j, 41+10j, 40+0j, 80+0j, 80+40j, 40+40j]
        a, b = nta['simplify']([west, east])
        self.assertIn((40+0j, 40+40j), nta['edges'](a))
        self.assertIn((40+40j, 40+0j), nta['edges'](b))
        self.assertEqual(nta['area'](a) + nta['area'](b), 3200)

    def test_shipped_inventory(self):
        raw = nta['TARGET'].read_bytes()
        self.assertLess(len(raw), 350000)
        rows = json.loads(raw)
        areas = {row[0]: row for row in rows}
        self.assertEqual([row[0] for row in rows], sorted(areas))
        self.assertEqual(Counter(row[2] for row in rows), {
            'Brooklyn': 69, 'The Bronx': 50, 'Manhattan': 38, 'Queens': 82, 'Staten Island': 23,
        })
        self.assertEqual(Counter(row[3] for row in rows), {'0': 197, '5': 1, '6': 8, '7': 14, '8': 2, '9': 40})
        self.assertEqual(areas['QN0151'][1:3], ['Rikers Island', 'The Bronx'])
        self.assertEqual(areas['MN6491'][1:4], ['Central Park', 'Manhattan', '9'])
        self.assertEqual(areas['QN8081'][1:4], ['LaGuardia Airport', 'Queens', '8'])
        self.assertEqual(len(areas['SI9591'][-1]), 2)  # Hoffman & Swinburne Islands
        self.assertEqual(sum(len(row[-1]) for row in rows), 399)
        self.assertTrue(any(len(p) > 1 for p in areas['MN0203'][-1]))  # West Village

    def test_shipped_geometry_and_clearance(self):
        rings = []
        for key, name, _, _, x, z, radius, polygons in json.loads(nta['TARGET'].read_bytes()):
            self.assertTrue(name and polygons, key)
            self.assertTrue(50 < radius < 2000, key)
            components = []
            for polygon in polygons:
                self.assertTrue(polygon, key)
                component = []
                for i, ring in enumerate(polygon):
                    points = unpack(ring)
                    self.assertEqual(len(ring), 2 * len(set(points)), key)
                    self.assertGreaterEqual(len(points), 3, key)
                    self.assertTrue(all(-22000 < p.real < 26000 and -23000 < p.imag < 25000 for p in points), key)
                    self.assertGreater(nta['area'](points) * (-1 if i else 1), 0, key)
                    rings.append(points)
                    component.append(points)
                components.append(component)
            largest = max(components, key=lambda p: sum(map(nta['area'], p)))
            segments = (e for ring in largest for e in nta['edges'](ring))
            d = nta['clearance'](complex(x, z), segments)
            self.assertGreaterEqual(d, radius, key)
            self.assertLess(d - radius, 10, key)
        self.assertEqual(len(rings), 400)
        self.assertFalse(nta['crossings'](rings))


if __name__ == '__main__':
    unittest.main()
