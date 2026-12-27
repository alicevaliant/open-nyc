import gzip
import json
import unittest

from uses import TARGET, use


class LotUseTest(unittest.TestCase):
    def test_mixed_requires_retail_and_housing(self):
        # Land use 4 alone doesn't establish a storefront.
        self.assertEqual(use('4', 'S2', '891', '1809', '2', '0'), 'mixed')
        self.assertEqual(use('4', 'S2', '0', '2808', '2', '936'), 'house')
        self.assertEqual(use('4', 'D7', '0', '19084', '18', '1700'), 'apartment')
        self.assertEqual(use('4', 'K4', '2500', '0', '0', '0'), 'retail')
        self.assertEqual(use('3', 'D4', '1200', '30000', '42', '0'), 'mixed')
        self.assertEqual(use('3', 'H6', '2500', '0', '0', '0'), 'retail')

    def test_commercial_and_institutional(self):
        self.assertEqual(use('5', 'O2', '0', '0', '0', '13856'), 'office')
        self.assertEqual(use('5', 'O6', '1200', '0', '0', '50000'), 'retail')
        self.assertEqual(use('5', 'K1', '', '', '', ''), 'retail')
        self.assertEqual(use('5', 'H3', '', '', '', ''), 'other')
        self.assertEqual(use('8', 'W1', '200', '0', '0', '500'), 'other')

    def test_unknown_and_vacant(self):
        self.assertIsNone(use('', 'Z9', '', '', '', ''))
        self.assertIsNone(use('11', 'V1', '', '', '', ''))
        self.assertIsNone(use('4', 'K4', '0', '0', '0', '0'))

    def test_shipped_data(self):
        data = json.loads(gzip.decompress(TARGET.read_bytes()))
        lots = dict(data)
        self.assertEqual([lot for lot, code in data], sorted(lots))
        self.assertGreater(len(lots), 60000)
        self.assertEqual(set(lots.values()), {'house', 'apartment', 'mixed', 'retail', 'office', 'other'})
        self.assertEqual(lots[1009200045], 'apartment')  # 232 East 40th, also office space
        self.assertEqual(lots[3004290065], 'house')  # 377 Union St, Brooklyn
        # 1186 Broadway's BIN 3043688 occupies the lot listed as 1182 in PLUTO.
        self.assertEqual(lots[3016130009], 'retail')
        self.assertEqual(lots[3016130012], 'mixed')  # 1190 Broadway


if __name__ == '__main__':
    unittest.main()
