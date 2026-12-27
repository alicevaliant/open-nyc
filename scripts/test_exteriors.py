import gzip
import json
import unittest

from exteriors import TARGET, building_id, records


class ExteriorRecordsTest(unittest.TestCase):
    def test_building_ids(self):
        for value in ('', '0', '9999999', '1000000', '5000000', '1015862.0', '10158620'):
            with self.subTest(value=value):
                self.assertIsNone(building_id(value))
        self.assertEqual(building_id(' 1015862 '), 1015862)

    def test_landmark_disagreements_do_not_overwrite_agreed_fields(self):
        source = [
            ('1015862', 'Brick', '0', 'Art Deco', 'Office Building', 'Individual Landmark'),
            ('1015862', 'Stone', 'Indiana  Limestone', 'Not determined', 'Office Building', 'Other'),
            ('1015862', 'Brick', 'Unknown', 'Art Deco', 'Office Building', ''),
            ('2000000', 'Brick', '', 'Other', '', ''),
        ]
        expected = [[1015862, '', 'Indiana Limestone', 'Art Deco', 'Office Building',
                     '', '', 0, 'Individual Landmark']]
        self.assertEqual(list(records(source, [])), expected)
        self.assertEqual(list(records(reversed(source), [])), expected)

    def test_latest_submitted_filing_and_same_time_conflicts(self):
        source = [
            ('1015862', '2023-03-01T00:00:00.000', 'SWARMP', 'STONE', 'STEEL FRAME'),
            ('1015862', '2024-03-01T00:00:00.000', 'SAFE', 'OTHER; masonry; METAL', 'OTHER'),
            ('1015862', '2024-03-01T00:00:00.000', 'UNSAFE', 'METAL; MASONRY', 'STEEL FRAME'),
            ('1015862', '2024-03-01T00:00:00.000', 'SAFE', 'MASONRY; METAL; MASONRY', 'CURTAIN WALL'),
            ('1015862', '2026-03-01T00:00:00.000', 'No Report Filed', 'GLASS', 'CURTAIN WALL'),
            ('3000059', '2024-03-01T00:00:00.000', 'SAFE', 'STONE', 'STEEL FRAME'),
            ('3000059', '2025-03-01T00:00:00.000', 'SAFE', 'OTHER', 'UNKNOWN'),
            ('4000012', '', 'SAFE', 'GLASS', 'CURTAIN WALL'),
        ]
        expected = [[1015862, '', '', '', '', 'MASONRY; METAL', '', 2024, '']]
        self.assertEqual(list(records([], source)), expected)
        self.assertEqual(list(records([], reversed(source))), expected)

    def test_shipped_data(self):
        compressed = TARGET.read_bytes()
        self.assertEqual(compressed[3:8], bytes(5))  # No filename or timestamp.
        data = json.loads(gzip.decompress(compressed))
        by_bin = {row[0]: row for row in data}
        self.assertEqual(list(by_bin), sorted(row[0] for row in data))
        self.assertEqual({bid // 1000000 for bid in by_bin}, {1, 2, 3, 4, 5})
        self.assertGreater(len(by_bin), 40000)
        self.assertEqual(by_bin[1015862][1:5], ['Brick', 'Indiana Limestone', 'Art Deco', 'Office Building'])
        self.assertEqual(by_bin[3000059][1:5], ['Brick', 'Wood', '', 'Row House with Commercial'])
        self.assertEqual(by_bin[3000059][8], 'Vinegar Hill Historic District')


if __name__ == '__main__':
    unittest.main()
