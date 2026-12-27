import json
import unittest
from datetime import date, timedelta

from inspections import AS_OF, START, TARGET, candidates


class InspectionTest(unittest.TestCase):
    def test_latest_per_bin_name_address(self):
        early = START.isoformat()
        late = AS_OF.isoformat()
        records = [
            ('1001234', 'Green Bean', '42', 'MAIN ST', early),
            ('1001234', ' Green Bean ', '42', 'MAIN   ST', late + 'T00:00:00.000'),
            ('1001234', 'Rice', '42', 'MAIN ST', early),
            ('1001234', 'Green Bean', '43', 'MAIN ST', early),
            ('1001235', 'Green Bean', '42', 'MAIN ST', early),
        ]
        expected = [
            dict(bin=1001234, name='Green Bean', address='42 MAIN ST', date=late),
            dict(bin=1001234, name='Green Bean', address='43 MAIN ST', date=early),
            dict(bin=1001234, name='Rice', address='42 MAIN ST', date=early),
            dict(bin=1001235, name='Green Bean', address='42 MAIN ST', date=early),
        ]
        self.assertEqual(candidates(records + records), expected)
        self.assertEqual(candidates(reversed(records)), expected)

    def test_skip_undated_stale_future_and_incomplete(self):
        row = ['1001234', 'Green Bean', '42', 'MAIN ST', AS_OF.isoformat()]
        for i, value in [(0, '1000000'), (0, 'X'), (1, ' '), (2, ''), (3, ''), (4, ''),
                         (4, '1900-01-01'), (4, (START - timedelta(days=1)).isoformat()),
                         (4, (AS_OF + timedelta(days=1)).isoformat())]:
            self.assertEqual(candidates([row[:i] + [value] + row[i+1:]]), [])

    def test_shipped_candidates(self):
        data = json.loads(TARGET.read_text(encoding='utf-8'))
        self.assertTrue(data)
        keys = []
        for row in data:
            self.assertEqual(set(row), {'bin', 'name', 'address', 'date'})
            self.assertTrue(1000000 < row['bin'] < 2000000)
            self.assertTrue(START <= date.fromisoformat(row['date']) <= AS_OF)
            keys.append((row['bin'], row['name'], row['address']))
        self.assertEqual(keys, sorted(set(keys)))
