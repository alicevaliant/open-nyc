"""OSM features on the Washington Square fountain plaza (ODbL 1.0)."""
import json
import math
from pathlib import Path
import urllib.parse
import urllib.request

QUERY = """[out:json][timeout:20];
(node[amenity=bench](40.7292,-73.9988,40.7325,-73.9951);
 node[highway=street_lamp](40.7292,-73.9988,40.7325,-73.9951);
 way(id:248166269,959929617,1232795432,1232795433,1232795434,1232795435,
        1232795436,1232795437,1232795438,1232795439););
out geom;"""


def center(way):
    bounds = way["bounds"]
    return [round((bounds["min"+k]+bounds["max"+k])/2, 8) for k in ("lon", "lat")]


def extract(data):
    ways = {w["id"]: w for w in data["elements"] if w["type"] == "way"}
    arch = center(ways[248166269])
    fountain = center(ways[959929617])
    benches, lamps = [], []
    for p in data["elements"]:
        if p["type"] != "node":
            continue
        lon, lat = p["lon"], p["lat"]
        x, z = (lon - fountain[0])*84350, (fountain[1] - lat)*111320
        radius = math.hypot(x,z)
        if p["tags"].get("amenity") == "bench" and 32 < radius < 35:
            benches.append([lon, lat, round(math.degrees(math.atan2(x,-z)), 1), "green", 2.12, True, False])
        if p["tags"].get("highway") == "street_lamp" and (
            radius < 35 or math.hypot((lon-arch[0])*84350, (lat-arch[1])*111320) < 17
        ):
            lamps.append([lon, lat, 0])
    wells = [center(ways[i]) for i in range(1232795432, 1232795440)]
    return dict(arch=arch, fountain=fountain, benches=benches, lamps=lamps, wells=wells)


if __name__ == "__main__":
    url = "https://overpass-api.de/api/interpreter?data=" + urllib.parse.quote(QUERY)
    req = urllib.request.Request(url, headers={"User-Agent": "OpenManhattanFixtureExtractor/0.1 (NYC offline map; one-time data download)"})
    with urllib.request.urlopen(req, timeout=30) as response:
        data = json.load(response)
    print(data["osm3s"]["timestamp_osm_base"])
    out = Path(__file__).resolve().parents[1] / "src/washington-data.json"
    out.write_text(json.dumps(extract(data), separators=(",", ":")) + "\n")
