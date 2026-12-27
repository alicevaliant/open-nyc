import gzip
import json
import tempfile
import unittest
from pathlib import Path
from unittest.mock import patch

import borough_records as bins


class BoroughRecordsTest(unittest.TestCase):
    def test_buffered_tiles(self):
        # A corner straddled in x, just inside the 15m fringe in y.
        row = [None] * 7 + [-10, 32, 20, 0, 0, 10, -20, 0]
        self.assertEqual(set(bins.tile_keys(row)),
                         {'4823,6159', '4823,6160', '4824,6159', '4824,6160'})
        row[8] = 36
        self.assertEqual(set(bins.tile_keys(row)), {'4823,6160', '4824,6160'})
        # A long polygon with no vertices inside the intermediate tile.
        row[9] = 4200
        self.assertIn('4824,6160', bins.tile_keys(row))
        self.assertIn('4825,6160', bins.tile_keys(row))

    def test_single_lot_and_address_priority(self):
        geom = 'MULTIPOLYGON (((-74 40.72,-74.001 40.72,-74.001 40.721,-74 40.72)))'
        footprints = [
            ['2000001', '1', '', '1910', '35', '', geom],
            ['2000002', '1', '2', '', '35', '123', geom],
            ['2000003', '3', '', '1960', '10', '', geom],
            ['2000004', '4', '', '', '10', '', geom],
        ]
        points = [
            ['2000001', '1', '', 'SKIPPED', '', ''],
            ['2000002', '2', '', 'SECONDARY', '', '2'],
            ['2000002', '3', '', 'MAIN PLAZA', 'P', '2'],
        ]
        lots = [
            ['2.0', '1 MAIN', '3', '1950', '1'],
            ['3', '2 MAIN', '8', '1910', '1'],
            ['4', '3 MAIN', '1', '1910', '2'],
        ]
        rows = list(bins.supplement(footprints, points, lots, {2000001}))
        self.assertEqual([r[:7] for r in rows], [
            [2000002, 2, 1950, 107, 3, '3 MAIN PLAZA', None],
            [2000003, 3, 1960, 30, None, '2 MAIN', None],
            [2000004, 4, 0, 30, None, None, None],
        ])
        with self.assertRaises(ValueError):
            list(bins.supplement(footprints * 2, [], [], set()))

    def test_source_limit_prevents_partial_refresh(self):
        with tempfile.TemporaryDirectory() as tmp, patch.object(bins, 'LIMIT', 1):
            target = Path(tmp) / 'tiles.json'
            target.write_text('[]')
            def incomplete():
                for _ in bins.source(Path(tmp), 'test', 'bin', 'true', 'bin'):
                    yield [2000001] + [None] * 6 + [40, 40, 30, 0, 0, 30]

            with patch.object(bins.urllib.request, 'urlopen') as get:
                get.return_value.__enter__.return_value.read.side_effect = [b'bin\n2000001\n', b'']
                with self.assertRaisesRegex(ValueError, 'truncated'):
                    bins.write_tiles(incomplete(), Path(tmp), target)
            self.assertFalse(list(Path(tmp).glob('*.gz')))
            self.assertEqual(target.read_text(), '[]')

    def test_snapshot(self):
        keys = json.loads(bins.INDEX.read_text())
        shards = sorted(bins.TARGET.glob('*.gz'))
        self.assertEqual(keys, [path.stem.replace('-', ',') for path in shards])
        self.assertLess(sum(path.stat().st_size for path in shards), 100_000_000)
        excluded = {row[0] for path in (bins.BASE, bins.BASE.with_name('districts.gz'))
                    for row in json.loads(gzip.decompress(path.read_bytes()))}
        boroughs = set()
        for key, path in zip(keys, shards, strict=True):
            data = path.read_bytes()
            self.assertEqual(data[3:8], bytes(5))
            rows = json.loads(gzip.decompress(data))
            bids = [r[0] for r in rows]
            self.assertEqual(bids, sorted(set(bids)))
            self.assertTrue(excluded.isdisjoint(bids))
            boroughs.update(bid // 1000000 for bid in bids)
            self.assertTrue(all(len(r) >= 13 and len(r) % 2 and r[0] % 1000000 for r in rows))
            for row in (rows[0], rows[-1]):
                self.assertIn(key, bins.tile_keys(row))
        self.assertTrue({2, 3, 4, 5}.issubset(boroughs))


if __name__ == '__main__':
    unittest.main()
