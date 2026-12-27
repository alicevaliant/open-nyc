import gzip
import io
import json
from pathlib import Path
import unittest
from zipfile import ZipFile

from subway import align, build, clip


class SubwayNetworkTest(unittest.TestCase):
    def test_alignment_orders_repeated_crossing(self):
        shape = [(0, 0), (1, 1), (2, 0), (1, 1), (0, 2)]
        result = align(shape, [(0, 0), (1, 1), (2, 0), (1, 1), (0, 2)])
        self.assertEqual([item[0] for item in result], [0, 1, 2, 3, 4])
        self.assertTrue(all(item[1] == 0 for item in result))

    def test_clip_keeps_curves_and_exact_station_endpoints(self):
        shape = [(0, 0), (1, 1), (1, 2), (2, 2)]
        a, b = (0.11234567, 0.1), (1.91234567, 2.1)
        start, stop = align(shape, [a, b])
        flat = clip(shape, start, stop, a, b)
        self.assertEqual(flat[:2], list(a))
        self.assertEqual(flat[-2:], list(b))
        self.assertEqual(list(zip(flat[::2], flat[1::2]))[2:4], [(1, 1), (1, 2)])

    def test_import_prefers_common_shape_and_uses_median_runtime(self):
        with ZipFile(io.BytesIO(), 'w') as zip_file:
            tables = {
                'stops': """stop_id,stop_name,stop_lat,stop_lon,location_type,parent_station
P1,First,0,0,1,
P1N,First,0,0,,P1
P2,Second,2,2,1,
P2N,Second,2,2,,P2
S01,Island,1,1,1,
""",
                'trips': """route_id,trip_id,shape_id
7X,t1,popular
7X,t2,unpopular
7X,t3,popular
SI,t4,sir
""",
                'shapes': """shape_id,shape_pt_sequence,shape_pt_lat,shape_pt_lon
popular,3,2,2
popular,1,0,0
popular,2,1,2
unpopular,1,0,0
unpopular,2,2,2
""",
                'stop_times': """trip_id,stop_id,arrival_time,departure_time,stop_sequence
t1,P2N,24:01:00,24:01:30,2
t2,P1N,08:00:00,08:00:30,1
t3,P1N,10:00:00,10:00:30,1
t1,P1N,23:59:00,23:59:30,1
t3,P2N,10:02:30,10:03:00,2
t2,P2N,08:05:00,08:05:30,2
t4,S01,11:00:00,11:00:00,1
""",
            }
            for name, source in tables.items():
                zip_file.writestr(name + '.txt', source)
            station_rows = [dict(gtfs_stop_id='P1', structure='Elevated', daytime_routes='7', borough='Q'),
                            dict(gtfs_stop_id='P2', structure='Subway', daytime_routes='7', borough='Q'),
                            dict(gtfs_stop_id='S01', structure='At Grade', daytime_routes='SIR', borough='SI')]
            entrance = dict(gtfs_stop_id='P1', entrance_longitude='0.1', entrance_latitude='0.2', entrance_type='Stair')
            network, stats = build(zip_file, station_rows, [entrance, entrance])
        self.assertEqual(network['stations']['P1'], ['First', 0, 0, 'Elevated', '7', 'Q'])
        self.assertNotIn('S01', network['stations'])
        self.assertEqual(network['entrances'], [('P1', 0.1, 0.2, 'Stair')])
        self.assertEqual(network['segments'], [['7X', 'P1', 'P2', [0, 0, 2, 1, 2, 2], 120, 'N']])
        self.assertEqual(stats['nonpositive_times'], 0)

    def test_bundled_network_contract(self):
        path = Path(__file__).resolve().parent.parent / 'public/subway/network.gz'
        with gzip.open(path, 'rt', encoding='utf-8') as bundled:
            network = json.load(bundled)
        stations, entrances, segments = (network[k] for k in ('stations', 'entrances', 'segments'))
        self.assertGreaterEqual(len(stations), 470)
        self.assertGreaterEqual(len(entrances), 1900)
        self.assertTrue(all(station[-1] != 'SI' for station in stations.values()))
        self.assertTrue(all(entrance[0] in stations for entrance in entrances))
        self.assertEqual(len(segments), len({(r, a, b) for r, a, b, *_ in segments}))
        self.assertEqual(set(stations), {stop for _, a, b, *_ in segments for stop in (a, b)})
        self.assertIn('7X', {row[0] for row in segments})
        for r, a, b, points, duration, direction in segments:
            self.assertIn(direction, ('N', 'S'))
            self.assertNotEqual(r, 'SI')
            self.assertEqual(points[:2], stations[a][1:3])
            self.assertEqual(points[-2:], stations[b][1:3])
            self.assertGreaterEqual(len(points), 4)
            self.assertEqual(len(points) % 2, 0)
            self.assertGreater(duration, 0)


if __name__ == '__main__':
    unittest.main()
