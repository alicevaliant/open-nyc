# Local finder index

[`data/names.gz`](data/names.gz) is a gzipped JSON database, available under the
[Open Database License 1.0](https://opendatacommons.org/licenses/odbl/1-0/).
Listings are snapshots, not evidence of current tenants, opening hours or access.

- Shops, offices, amenities and sights: © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright),
  via Overpass, 2026-12-30 UTC. [Query](../../scripts/names.overpassql).
- Additional restaurant listings: NYC Department of Health and Mental Hygiene,
  [Restaurant Inspection Results](https://data.cityofnewyork.us/d/43nn-pn8j).
- Street crossings: intersections estimated from the bundled OpenFreeMap / OpenMapTiles
  street segments (© OpenStreetMap contributors). These are not routing instructions.
- Area labels: NYC Planning [2020 Neighborhood Tabulation Areas](https://data.cityofnewyork.us/d/9nt8-h7nd).
- Subway stops: data obtained from the Metropolitan Transportation Authority,
  [stations](https://data.ny.gov/d/39hk-dx4f), [entrances](https://data.ny.gov/d/i9wp-a4ja)
  and the GTFS subway feed in the bundled network. Nearby namesakes are combined;
  positions use a mapped stair where possible.

[Source editions and terms](../../public/NOTICE.txt) also cover the bundled
street data, reviewed storefront signs and subway network.

To refresh, run `node scripts/names.js <osm.tsv> <restaurants.csv>` from the
repository root. Use the headerless Overpass output and one quoted CSV row per
kitchen with a header (CAMIS, DBA, building, street, borough, latitude, longitude;
additional columns are ignored). The script merges nearby duplicate listings with the
viewer’s reviewed storefront locations and removes phone-shaped house numbers.
It stores local coordinates as deltas and area references as one-based positions
in `src/boroughs.json`. Rebuild if the area order changes.
