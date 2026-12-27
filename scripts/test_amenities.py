import gzip
import json
import unittest

import amenities


def point(lon, lat=40.75):
    return {'type': 'Point', 'coordinates': [lon, lat]}


# Local x,z rings, negative exterior/positive hole as in parks.gz.
OUTER = [300, -4040, 300, -3890, 500, -3890, 500, -4040]
HOLE = [400, -4020, 450, -4020, 450, -4000, 400, -4000]
PART = [300, -4140, 300, -4100, 340, -4100, 340, -4140]
PARK = ['M001', 'Park', 'Strip', [[OUTER, HOLE], [PART]], 1.0]


class AmenitiesTest(unittest.TestCase):
    def test_outdoor_points_and_types(self):
        p = point(-74)
        tap = dict(gispropnum='M001', the_geom=p, fountainty='D', fountainco='1')
        fountains = [tap, dict(tap, position='Indoor'), dict(tap, fountainty='Food Prep Sink'),
                     dict(tap, fountainty='Bottle Filler Wall'), dict(tap, position='On wall'),
                     dict(tap, fountainty='E and Dog', fountainco='2'),
                     dict(tap, fountainty='Bottle Filler High Low', fountainco='3')]
        seats = [dict(the_geom=p, asset_subtype=s) for s in
                 ('BACKED 2.0', 'BACKLESS 1.0', 'LEANING BAR', 'UNKNOWN BENCH')]
        actual = list(amenities.fixtures(fountains, [{'point': p}], seats))
        self.assertEqual(actual, [(p, 'fountainD', 'M001'), (p, 'dog2', 'M001'),
                                  (p, 'bottle3', 'M001'), (p, 'bin', None),
                                  (p, 'bench', None), (p, 'backless', None)])

    def test_property_join(self):
        tap = (point(-74), 'fountain', 'M001')
        seat = (point(-74, 40.751), 'bench', None)  # second component
        inside = amenities.records([PARK], [tap, seat])
        self.assertEqual(inside, {'4824,6157': [(329.6, -4124.5, 'bench', 1.571, 'M001'),
                                                (329.6, -4013.1, 'fountain', 0.0, 'M001')]})
        extra = [(point(-73.999), 'bin', None),  # hole
                 (point(-74, 40.7505), 'bin', None),  # between components
                 (point(-74), 'fountain', 'M999')]  # wrong property
        self.assertEqual(amenities.records([PARK], [seat, tap, tap, *extra]), inside)
        overlap = ['M002', *PARK[1:]]
        self.assertFalse(amenities.records([PARK, overlap], [seat]))
        self.assertEqual(amenities.tile(-0.1, -0.1), (4823, 6159))

    def test_rounding_cannot_move_a_point_into_or_out_of_a_park(self):
        # x = 329.569... rounds to 329.6. Neither side of this line owns both.
        for a, b in [(300, 329.58), (329.58, 350)]:
            outer = [a, -4040, a, -3890, b, -3890, b, -4040]
            park = ['M001', 'Park', 'Strip', [[outer]], 1.0]
            self.assertFalse(amenities.records([park], [(point(-74), 'bin', None)]))

    def test_malformed_geometry(self):
        for geom in (point(0), {'type': 'LineString', 'coordinates': []}):
            with self.subTest(geom=geom), self.assertRaises(ValueError):
                amenities.records([PARK], [(geom, 'bin', None)])

    def test_shipped_data(self):
        compressed = amenities.TARGET.read_bytes()
        self.assertEqual(compressed[3:8], bytes(5))
        tiles = json.loads(gzip.decompress(compressed))
        parks = json.loads(gzip.decompress(amenities.parks.TARGET.read_bytes()))
        polygons = {row[0]: row[3] for row in parks}
        ids, kinds, points = set(), set(), set()
        for key, rows in tiles.items():
            self.assertEqual(rows, sorted(rows))
            for x, z, kind, angle, park in rows:
                self.assertEqual(amenities.tile(x, z), tuple(map(int, key.split(','))))
                self.assertLessEqual(abs(angle), 3.142)
                self.assertNotIn((x, z), points)
                points.add((x, z))
                ids.add(park)
                kinds.add(kind)
                self.assertTrue(any(amenities.inside(x, z, outline) and
                                    not any(amenities.inside(x, z, h) for h in holes)
                                    for outline, *holes in polygons[park]), (park, x, z))
        self.assertGreater(len(points), 3500)
        self.assertGreater(len(ids), 900)
        self.assertEqual({key[0] for key in ids}, set('BMQRX'))
        self.assertEqual(kinds, {'fountain', 'fountainA', 'fountainB', 'fountainC', 'fountainD',
                                 'fountain2', 'dog2', 'dog3', 'bottle1', 'bottle2', 'bottle3',
                                 'bin', 'bench', 'backless'})


if __name__ == '__main__':
    unittest.main()
