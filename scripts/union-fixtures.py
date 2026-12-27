"""Refresh Union Square model coordinates from OSM (ODbL 1.0). Run from any directory."""
import gzip
import itertools
import json
import math
from pathlib import Path
import subprocess
import urllib.parse
import urllib.request

ROOT = Path(__file__).resolve().parents[1]
QUERY = """[out:json][timeout:15];
(node[amenity=bench](40.7346,-73.9920,40.7371,-73.9898);
 node[highway=street_lamp](40.7346,-73.9920,40.7371,-73.9898);
 way(id:1112132914,1112132840,1112132849,1112132896,1112132917,1112132931,1112170117,
        1112132883,1112170116,1112132835);
 way[highway~"^(footway|path|pedestrian)$"](40.7346,-73.9920,40.7371,-73.9898););
out geom;"""


def xy(p):
    return (p["lon"] + 74) * 84300, (40.8 - p["lat"]) * 111200


def nearest(p, a, b):
    dx, dz = b[0] - a[0], b[1] - a[1]
    if not dx and not dz:
        return math.dist(p, a), dx, dz, *a
    t = max(0, min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dz) / (dx * dx + dz * dz)))
    x, z = a[0] + t * dx, a[1] + t * dz
    return math.hypot(x - p[0], z - p[1]), dx, dz, x, z


def coords(p):
    return [p["lon"], p["lat"]]


def simplify(line):
    if len(line) <= 2:
        return line
    a, b = xy(line[0]), xy(line[-1])
    d, i = max((nearest(xy(p), a, b)[0], i) for i, p in enumerate(line[1:-1], 1))
    return simplify(line[:i + 1])[:-1] + simplify(line[i:]) if d > 0.21 else [line[0], line[-1]]


def extract(data):
    if "remark" in data:
        raise ValueError(data["remark"])
    e = {f["id"]: f for f in data["elements"]}
    stairs = [xy({"lon": lon, "lat": lat}) for station, lon, lat, _ in
              json.loads(gzip.decompress((ROOT / "public/subway/network.gz").read_bytes()))["entrances"]
              if station in {"635", "R20"}]
    clear = lambda p: all(math.dist(p, a) > 5.2 for a in stairs)
    paths = [tuple(map(xy, (a, b))) for f in e.values() if f["tags"].get("highway")
             for a, b in itertools.pairwise(f.get("geometry", [])) if a != b]
    benches, lamps, fences = [], [], []
    for f in e.values():
        if f["type"] != "node" or not clear(xy(f)):
            continue
        x, z = xy(f)
        _, dx, dz, u, v = min(nearest((x, z), a, b) for a, b in paths)
        angle = math.atan2(dz, dx) + (math.pi if dx * (v - z) < dz * (u - x) else 0)
        if f["tags"].get("amenity") == "bench":
            benches.append([*coords(f), round(math.degrees(angle)), 1.95])
        if f["tags"].get("highway") == "street_lamp":
            lamps.append(coords(f))
    for b in benches:
        p = xy(dict(zip(("lon", "lat"), b)))
        gap = min((math.dist(p, xy(dict(zip(("lon", "lat"), a)))) for a in benches if a is not b), default=2)
        b[3] = round(max(0.8, min(b[3], gap - 0.12)), 2)
    for i in (1112132840, 1112132849, 1112132896, 1112132917, 1112132931, 1112170117):
        run = []
        for a, b in itertools.pairwise(simplify(e[i]["geometry"])):
            if any(nearest(p, xy(a), xy(b))[0] <= 5.2 for p in stairs):
                if run:
                    fences.append(run)
                run = []
            else:
                if not run:
                    run = [coords(a)]
                run.append(coords(b))
        if run:
            fences.append(run)
    ring = e[1112132914]["geometry"][:-1]
    flag = [round(sum(p[k] for p in ring) / len(ring), 7) for k in ("lon", "lat")]
    paving = [[coords(p) for p in e[i]["geometry"]] for i in (1112132883, 1112170116, 1112132835)]
    # Anchor foundations to the shipped rendered basemap, not OSM's centreline distance.
    points = [row[:2] for row in benches + lamps] + [flag] + list(itertools.chain.from_iterable(fences))
    probe = """
import {readFileSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
import {buildTile} from './src/tiles.js';
import {project} from './src/geo.js';
import {indexSurface} from './src/surfaces.js';
const batches = buildTile(gunzipSync(readFileSync('public/harbor/14-4824-6158.gz')),4824,6158);
const queries = batches.map(b=>indexSurface(b.position,b.index));
console.log(JSON.stringify(JSON.parse(readFileSync(0,'utf8')).map(([lon,lat])=>{
  const {x,z}=project(lon,lat);
  return Math.round(100 * queries.reduce((h,q)=>q(x,z,h),-2))/100;
})));
"""
    heights = iter(json.loads(subprocess.check_output(["node", "--input-type=module", "-e", probe],
                          cwd=ROOT, input=json.dumps(points), text=True)))
    for row in benches + lamps + [flag] + list(itertools.chain.from_iterable(fences)):
        row.append(next(heights))
    return dict(benches=benches, lamps=lamps, flag=flag, fences=fences, paving=paving)


if __name__ == "__main__":
    url = "https://overpass-api.de/api/interpreter?data=" + urllib.parse.quote(QUERY)
    req = urllib.request.Request(url, headers={"User-Agent": "OpenManhattanFixtureExtractor/0.1 (NYC offline map; one-time data download)"})
    with urllib.request.urlopen(req, timeout=30) as response:
        data = json.load(response)
    print(data["osm3s"]["timestamp_osm_base"])
    (ROOT / "src/union-fixtures.json").write_text(json.dumps(extract(data), separators=(",", ":")) + "\n")
