import json
import unittest

if __package__:
    from . import map_boundaries as layers
else:
    import map_boundaries as layers

geo = layers.boroughs


def polygons(feature):
    for poly in feature['geometry']['coordinates']:
        yield [[layers.project(*p) for p in ring[:-1]] for ring in poly]


def matches(rows, lon, lat):
    point = layers.project(lon, lat)
    return [row['properties']['id'] for row in rows if any(
        geo.clearance(point, (e for ring in poly for e in geo.edges(ring))) > 0
        for poly in polygons(row))]


class MapBoundariesTest(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.data = {k: json.loads((layers.TARGET / f'{k}.geojson').read_bytes())
                    for k in ('zip', 'community', 'council')}

    def test_partial_zctas(self):
        # Same total ZCTA area, two clipped footprints on either side of 2%.
        def feature(code, width):
            ring = [[-74, 40.7], [-74 + width, 40.7], [-74 + width, 40.701],
                    [-74, 40.701], [-74, 40.7]]
            return {'properties': dict(zcta5=code, arealand='400000', areawater='100000'),
                    'geometry': {'type': 'MultiPolygon', 'coordinates': [[ring]]}}

        tiny, kept = feature('00001', .001), feature('00002', .002)
        result, = layers.collection('zip', [tiny, kept])['features']
        self.assertEqual(result['properties'], {'id': '00002', 'name': '00002'})
        with self.assertRaises(ValueError):
            layers.collection('zip', [kept, kept])
        kept['geometry']['coordinates'][0][0].pop()
        with self.assertRaises(ValueError):
            layers.collection('zip', [kept])

    def test_shipped_inventory(self):
        ids = {}
        for k, data in self.data.items():
            self.assertEqual(data['type'], 'FeatureCollection')
            keys = []
            for row in data['features']:
                self.assertEqual(row['type'], 'Feature')
                props = row['properties']
                self.assertEqual(set(props), {'id', 'name'})
                self.assertTrue(props['name'] and isinstance(props['name'], str))
                self.assertRegex(props['id'], r'^\d+$')
                keys.append(props['id'])
            ids[k] = set(keys)
            self.assertEqual(keys, sorted(ids[k], key=int))
        self.assertEqual(len(ids['zip']), 213)
        self.assertNotIn('07305', ids['zip'])
        self.assertTrue({'11001', '11040'} <= ids['zip'])
        self.assertEqual(ids['council'], {str(i) for i in range(1, 52)})
        districts = {str(100 * b + i) for b, n in enumerate((12, 12, 18, 14, 3), 1)
                     for i in range(1, n + 1)}
        self.assertEqual(ids['community'], districts | layers.JOINT.keys())
        self.assertLess(sum((layers.TARGET / f'{k}.geojson').stat().st_size for k in ids), 2_000_000)

    def test_shipped_topology(self):
        for k, counts in {'zip': (228, 9), 'community': (188, 2), 'council': (184, 1)}.items():
            rings = []
            parts = 0
            for row in self.data[k]['features']:
                geom = row['geometry']
                self.assertEqual(geom['type'], 'MultiPolygon')
                self.assertTrue(geom['coordinates'])
                for poly, coords in zip(polygons(row), geom['coordinates']):
                    self.assertTrue(poly)
                    parts += 1
                    for i, ring in enumerate(poly):
                        self.assertEqual(coords[i][0], coords[i][-1])
                        self.assertEqual(len(ring), len(set(ring)))
                        self.assertGreater(geo.area(ring) * (-1 if i else 1), 0)
                        if i:
                            self.assertGreater(geo.clearance(ring[0], geo.edges(poly[0])), 0)
                        rings.append(ring)
            self.assertEqual((parts, len(rings) - parts), counts)
            self.assertFalse(geo.crossings(rings), k)

    def test_public_landmarks(self):
        for lon, lat, zcta, district, council in [
            (-73.98566, 40.74844, '10001', '105', '4'),  # Empire State Building
            (-73.9654, 40.7829, '10024', '164', '6'),   # Central Park (JIA)
            (-73.9264, 40.8296, '10451', '204', '16'),  # Yankee Stadium
            (-73.9899, 40.6925, '11201', '302', '33'),  # Brooklyn Borough Hall
            (-73.8458, 40.7547, '11368', '481', '21'),  # Flushing Meadows (JIA)
            (-74.0766, 40.6435, '10301', '501', '49'),  # St. George
        ]:
            for k, expected in [('zip', zcta), ('community', district), ('council', council)]:
                self.assertEqual(matches(self.data[k]['features'], lon, lat), [expected])


if __name__ == '__main__':
    unittest.main()
