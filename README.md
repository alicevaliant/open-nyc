# Open NYC

Search an address in any of the five boroughs and orbit a 3D model of the block. Try **350 5th Avenue, Manhattan** for a tower or **462 1st Street, Brooklyn** for a row house. The viewer is inspired by [Open Cambridge](https://github.com/burhanazeem/open-cambridge).

**[Fly over New York City](https://alicevaliant.github.io/open-nyc/)** · [Play Updraft](https://alicevaliant.github.io/open-nyc/glide.html) · [Review storefronts](https://alicevaliant.github.io/open-nyc/contribute.html)

| Lower Manhattan at sunset | Central Park |
| :---: | :---: |
| [![The harbor, One World Trade Center and Brooklyn Bridge at sunset](docs/screenshots/lower-manhattan.webp)](https://alicevaliant.github.io/open-nyc/) | [![Looking north across the lake, Bow Bridge and the park canopy](docs/screenshots/central-park.webp)](https://alicevaliant.github.io/open-nyc/#place=central-park) |
| **Apollo Theater at night** | **Union Square subway cutaway** |
| [![The illuminated Apollo marquee and taxis on 125th Street](docs/screenshots/apollo.webp)](https://alicevaliant.github.io/open-nyc/#walk=apollo) | [![Three subway lines and their platforms under Union Square](docs/screenshots/union-square.webp)](https://alicevaliant.github.io/open-nyc/#subway=union-square) |

Select a screenshot to open that view. Use the sun menu for **Sunset** or **Night**. The hosted subway view uses a saved sample; run locally for live feeds.

Map data © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright) via OpenFreeMap. Aerial textures adapted from NYC OTI, 2024 (CC BY 4.0). [Sources and licenses](public/NOTICE.txt).

## Run locally

Use Node.js 22.12+ and a browser with WebGL 2. No map key is needed. The map opens directly in 3D.

**Rendering:** The viewer and game share a renderer. They limit rendering to about 30 fps, 900,000 pixels, ten city tiles and a single render pass, and use a nonblocking WebGL fence before submitting another frame. They stop on context loss, failed synchronization, or a fence still pending after two seconds. This cannot interrupt a draw already executing on the device. These limits do not guarantee driver stability.

The camera can climb to 1,550 m. Distance reduces detail rather than adding fog: nearby façades have individual panes and trim, distant ones use floor bands and then an average window tint. At street level, solid walls can hide whole blocks from the renderer. Walking, picking and landings still use the full local building index. The renderer installs at most one completed city tile per frame. During sustained slow movement it can reduce each image dimension to 87.5% and then 75% of the normal budget. Stopping restores full resolution.

```sh
npm ci
npm run dev
```

Open http://127.0.0.1:5180/. Pick the correct borough and ZIP from the results. Drag to orbit the building and scroll or pinch to zoom. **Fly** or WASD leaves orbit. Press **R** or **Recenter** to return. In free flight, drag to steer, use E/Q to climb or descend, and press Space to cruise or pause. Flight starts at 2×. Hold Shift to triple the selected speed and release it to slow back down. The camera can pass through buildings.

Landmark search includes local aliases like **FiDi**, **5th & 34th** and **ESB**. Use the arrow keys and Enter to pick a result. The normal viewer sends unmatched address queries to NYC Planning GeoSearch. It requests nearby building and tree records from NYC Open Data, city imagery and survey geometry from ArcGIS, and vector map tiles from OpenFreeMap beyond the bundled area. These services can infer the area being viewed.

## Help model a storefront

Open the [storefront task board](https://alicevaliant.github.io/open-nyc/contribute.html#task=100543-macdougal-street). Each task covers one side of a street on a tax block. Click **Walk** to face a shop in 3D. You can check a single door or awning by hand or give the research brief to your own agent. No shared account, model provider or data download is required for the brief.

```sh
npm run blocks -- list           # open tasks
npm run blocks -- list 1/4       # worker one of four
npm run blocks -- brief 100543-macdougal-street
```

[How to contribute](CONTRIBUTING.md) covers claiming a task, citing photos and sending one JSON file for review. The board counts reviewed storefronts, not all buildings. A building address may cover several doors.

## At street level

Surface parking lots follow the city’s 2022 outlines. Fly low to see painted bays, access aisles, wheel stops and parked cars. Those details are generated, not a record of accessible spaces or live availability. Some lots predate the buildings now standing on them.

Search for **Generation Records** or **Caffe Reggio** and select the result marked **Walk** to face its storefront. The viewer lists reviewed shops by street. A review can cover just one detail, and an older photo doesn’t establish what’s there today.

Shop windows have displays based on the kind of business. A bakery might have trays of bread; a grocery might have fruit crates. Like the stoops, ironwork and fire escapes on nearby buildings, these are illustrations unless a specific detail is documented in `blocks/`.

## Uptown Manhattan

From 59th to 125th Street, the [task board](https://alicevaliant.github.io/open-nyc/contribute.html) tracks storefront reviews in three areas. Choose a neighborhood to see its progress, or search for **UWS** or **UES** in the 3D viewer.

- **Upper West Side:** Visit [the Natural History Museum](https://alicevaliant.github.io/open-nyc/#walk=amnh), search for **City Diner**, or [look down on the Columbus Avenue lots](https://alicevaliant.github.io/open-nyc/#place=parking).
- **Upper East Side:** Climb [the Met steps](https://alicevaliant.github.io/open-nyc/#walk=met), then compare [the Guggenheim](https://alicevaliant.github.io/open-nyc/#walk=guggenheim) with [Yorkville Bank](https://alicevaliant.github.io/open-nyc/#walk=yorkville).
- **Harlem & Morningside Heights:** Try [the Apollo](https://alicevaliant.github.io/open-nyc/#walk=apollo) at night. Visit [Tom’s Restaurant](https://alicevaliant.github.io/open-nyc/#walk=toms), [Low Library](https://alicevaliant.github.io/open-nyc/#walk=low) and [St. John the Divine](https://alicevaliant.github.io/open-nyc/#walk=st-john).

The queues divide near West 110th and East 96th. These are working boundaries, not official neighborhood lines.

The landmark exteriors are hand-built. Most shop signs are map names fitted to likely walls, not individually checked façades. The street layer uses city hydrants, curbs and tree points where they fit. It streams nearby details as you move. Streets and buildings can differ from the survey; some trees and fixtures are still generated.

To refresh the local layers, run `node scripts/neighborhoods.js`, `node scripts/parking.js`, `node scripts/uptown-streets.js` and then `node scripts/uptown-trees.js`. Check the resulting shop IDs with `npm run blocks -- check` before accepting changes.

## Neighborhood walks

Drag to look, walk with WASD, or press **Move** and steer. Press **G** to fly back up.

- [Washington Square Park](https://alicevaliant.github.io/open-nyc/#walk=washington-square): round the fountain and walk under the Arch. [Look back from Fifth Avenue](https://alicevaliant.github.io/open-nyc/#walk=arch) to see the sculptures.
- [Wonderville](https://alicevaliant.github.io/open-nyc/#walk=wonderville): try Night for the window glow and the bulbs under the awning, then follow Broadway northwest to the [Kosciuszko Street stairs](https://alicevaliant.github.io/open-nyc/#walk=kosciuszko). Tap the stairs to enter the subway viewer.

The original neighborhood walks add detail within about 380 m of their centers. Tap a building to see its tax lot’s use where available. A single lot can include several tenants: Wonderville and the deli next door share a roof. The Broadway storefront draws on 2019–23 photos, not a current survey. Night and Sunset add pools of light around nearby lamps and shop windows.

`python3 scripts/records.py --wonderville` refreshes building records within 650 m of 1186 Broadway. `python3 scripts/uses.py` estimates housing, retail and other uses from PLUTO for Manhattan and the two Brooklyn extracts. Run both before regenerating the walks. `node scripts/neighborhoods.js` fits mapped shop names to nearby street walls and filters NYC Forestry trees against the bundled streets and buildings. `python3 scripts/washington.py` refreshes the park fixtures. Shop placements, tree heights, architecture and the parked J train are illustrations, not live observations.

Around Washington Square, the viewer fits NYC hydrant points to the modeled sidewalk, using nearby mapped curbs for setback. It skips placements that do not fit. Sidewalks themselves are still generated. `node scripts/curbs.js` and `node scripts/hydrants.js` refresh the 380 m pilot. `python3 scripts/inspections.py` refreshes restaurant research leads for the date range in the script. These downloads are for maintainers, not part of a normal build.

## Union Square and the subway

[Start on East 14th Street](https://alicevaliant.github.io/open-nyc/#walk=union-square). Tap the subway sign to step onto the Lexington Avenue platform. Drag to look around and use WASD to walk along the platform edge. **Cutaway** or Esc brings you back above it. **Street** finds a nearby sidewalk. For benches, lamps and ironwork, try the [park plaza](https://alicevaliant.github.io/open-nyc/#walk=union-park).

[See the three lines together](https://alicevaliant.github.io/open-nyc/#subway=union-square). **Subway** (T) opens or closes the cutaway anywhere. Choose a station, tap a route tag or use **Train** to find a nearby report. At 14 St–Union Square the [Broadway](https://alicevaliant.github.io/open-nyc/#subway=R20) and [Lexington Avenue](https://alicevaliant.github.io/open-nyc/#subway=635) lines each have two island platforms above the [L](https://alicevaliant.github.io/open-nyc/#subway=L03). Other stops use a generic platform. Track curves, depths, transfers, car lengths, track assignments and stair orientation are illustrations, not surveyed geometry or directions for travel.

**Train data:** `npm run dev` and `npm run preview` relay seven MTA GTFS Realtime feeds through the local server. The cutaway requests them about every 25 seconds while visible. No key is needed. A static `dist/` or a local-only coordinate link uses a frozen December 27, 2026 sample instead. Check the time and status on the panel. Positions are estimates, **not GPS**. Stopped trains use the reported station; moving trains use the predicted arrival, representative scheduled travel time and a plausible approach. Reports can jump, lag or disappear. Ambiguous approaches, expired reports and unsupported routes are omitted.

`python3 scripts/subway.py` refreshes the local network from MTA subway schedules and NY State station and entrance records. It excludes Staten Island Railway. The station selector counts separate line stops at a transfer complex, not unique complexes. `python3 scripts/union-fixtures.py` refreshes park fixtures using Overpass, the subway entrance file, Node and the local map tile. See [data sources and terms](public/NOTICE.txt).

## Walk the block

Try [Fifth Avenue at 34th Street](https://alicevaliant.github.io/open-nyc/#walk=fifth) or compare [Hudson Avenue storefronts](https://alicevaliant.github.io/open-nyc/#walk=brooklyn) with [Pacific Street brownstones](https://alicevaliant.github.io/open-nyc/#walk=brownstones). From flight or an address, choose **Walk** (G) to look for a clear sidewalk within 180 m. Drag or use the arrows to look around. WASD moves, Shift runs, and **Move** or Space walks forward until paused. **Back** or G restores the previous view. The street readout uses nearby named map lines, so it can miss an intersection or name a parallel road.

Tap a building on foot, or press **I** to inspect the center of the view. The card shows available city records for the building you hit, up to 130 m away. Try 52 Hudson Avenue: the Landmarks Preservation Commission (LPC) lists brick, brownstone and Greek Revival. **Esc** closes the card.

The city fits whole window bays between footprint corners and uses plausible floor counts from matching city records where available. Reversed edges shared by neighboring footprints get blank walls. Street direction, wall size, age and recorded building type suggest where to put storefronts, stoops, awnings and fire escapes. These are illustrations, not a survey of businesses or entrances. The separate 2014 survey meshes keep their own wall geometry. Collision uses the underlying map footprint, not every projection, step or pole.

## Updraft

[Updraft](https://alicevaliant.github.io/open-nyc/glide.html) is a separate entry point. It uses the city renderer, but the map never loads the game. Start on a Midtown roof or on Fifth Avenue. Press Space to jump, hold to glide, release to dive. Steer with A/D or drag, move or brake with W/S and hold Shift for speed. Jump again against a wall to kick away. R restarts. On touchscreens, hold Jump and steer with the arrow buttons or drag. There are no missions or time limits.

[Start on Fifth Avenue](https://alicevaliant.github.io/open-nyc/glide.html#street) or select **Fifth Ave · street** in the game. W walks, A/D turn, and Shift runs. In the map, search for **Fifth Avenue & 34th Street**. Both 3D views add nearby street detail below 125 m. The roads follow OpenStreetMap centerlines and one-way tags. Lane markings, crosswalks, sidewalk widths, shop windows and street furniture are illustrative. Cars and signals are static, not live traffic.

The game treats the top surface as solid, including water and bridges. You can land on car roofs. Trees and small street fixtures are not obstacles. In both the game and viewer, low clouds fill gaps where no scenery was drawn. Loaded scenery stays clear regardless of distance or whether the tile was bundled or streamed.

## Explore a block

[Fly to Central Park](https://alicevaliant.github.io/open-nyc/#place=central-park). Choose **Bow Bridge** to get down to the lake, or search **Bethesda Fountain**, **Great Lawn** or **Sheep Meadow**. Open **Block atlas** (B) and uncheck **Show park canopy in 3D** to trace the paths beneath the trees. Green dots in the atlas are estimated canopy peaks. Pick one to see its height.

The atlas shows a north-up 256 m square around the selected address or landmark, or toward the center of the flight view. The arrows step one square. Try **350 5th Avenue** in Manhattan, then pick a neighboring footprint and choose **Inspect building**. The atlas uses the bundled city index, not a live parcel search. Its simplified exteriors omit courtyards. Gray buildings lack a year; blank space can mean missing coverage.

### How this compares with Open Cambridge

[Open Cambridge](https://github.com/burhanazeem/open-cambridge) starts at the street: [walk between buildings](https://burhanazeem.github.io/open-cambridge/walk.html), [check the evidence for a block](https://burhanazeem.github.io/open-cambridge/grid/) and [compare Central Square across eras](https://burhanazeem.github.io/open-cambridge/journey/central/). Open NYC starts above the city. You can search across five boroughs, but the local atlas is most complete in Manhattan and part of Brooklyn, and only Central Park has a detailed terrain model. A matching building ID and roofline say nothing about the storefront, entrance or bus stop outside. Those still need street-level checks. There is no historical reconstruction.

## Local-only links for Parkside

```text
http://127.0.0.1:5180/#lat=40.748441&lon=-73.985656&highlight=1
```

Pass WGS84 latitude and longitude as named decimal degrees, west negative. Send no building ID, unit, listing, note or photo. Parkside keeps the association. The viewer processes the fragment on first load and `hashchange`. Update the URL of the same tab to select a different building. No separate JavaScript API is required.

`highlight=1` (default) adds a pin and tints matched building parts. `highlight=0` disables both. The camera chooses its own height and bearing. A coordinate outside a footprint may show just the location rather than a building record.

This route uses only local assets. It disables online address search, aerial imagery and live data, including on subsequent flights. Coverage is centered on Manhattan and Downtown Brooklyn; missing tiles stay unavailable. Invalid coordinates and out-of-coverage links show an error instead of falling back to a network request. The URL fragment stays out of HTTP requests but is visible in browser history. Open the root URL without a fragment for the normal viewer.

## What is measured

- **Building shapes:** OpenStreetMap via [OpenFreeMap](https://openfreemap.org/). A local NYC footprint index adds roof heights to low-rise massing and helps identify buildings. It includes Manhattan, part of Brooklyn and additional buildings with exterior records across all five boroughs. Joins use sampled overlap and can miss adjoining structures or setbacks. City year and floor counts can be estimates or lot-level records. Roof height excludes spires.
- **Exteriors:** The [LPC landmark and historic district database](https://data.cityofnewyork.us/d/gpmc-yuvp) and [Department of Buildings (DOB) façade filings](https://data.cityofnewyork.us/d/xubg-57si) link to 49,754 footprints by building identification number (BIN) in this snapshot. Not every footprint matches a rendered building. LPC materials and styles guide the palette, joints and trim. The latest eligible dated DOB filing can provide broader categories. Multiple materials in a filing are not ranked. These records describe buildings, not individual walls. Paint colors, windows and exact material placement are inferred.
- **Address detail:** where the building ID, footprint bounds, age and height agree, the viewer loads the city’s 2014 survey triangles for the address and matching neighbors in the same scene tile. The survey is not a current reconstruction. If no compatible mesh is available the map model stays in place.
- **Textures:** NYC OTI’s 2024 aerial imagery is projected onto roofs and the ground. Capture dates, perspective and changes since the survey can cause misalignment. Vertical façades and windows are procedural, not photographs. Street trees around searched addresses use NYC Parks locations and trunk measurements; crown shapes are illustrative. Terrain is flat outside Central Park. The bridges, Statue of Liberty, ferries and One World Trade Center taper include hand-modeled details.

### Central Park data

The park combines the NYC Parks boundary, OpenStreetMap land cover and [USGS laser returns](https://s3-us-west-2.amazonaws.com/usgs-lidar-public/NY_NewYorkCity/ept.json). Heights on a 4 m grid follow smoothed ground returns, with leveled lakes and a transition to the flat streets. These are relative heights, not elevations above sea level. The model shades the aerial texture with a summer palette. It does not depict a single survey date.

Beyond Central Park, the viewer uses mapped land cover, paths and playing fields. Tree clumps are estimated from the mapped vegetation, not surveyed tree positions. Try The Battery or Prospect Park.

The 12,459 Central Park crown estimates are local peaks above the ground, not individual trees. Adjacent crowns can merge and a large tree can contribute several peaks. The model excludes mapped water, paths, roads and buildings at the peak location. The 455 benches and 121 lights are mapped point features, not a complete inventory. Facing, dimensions, foliage and the two hand-built landmarks are interpretations.

To rebuild, install the Node dependencies and use Python 3.11+ with `numpy`, `scipy`, `pillow`, `requests` and `laspy[lazrs]`. Run `python3 scripts/park.py /tmp/nyc-park-cache` from the repository root. The script caches survey returns and reads the bundled map tiles through `scripts/park-map.js`. Use `python3 scripts/foliage.py` for the leaf texture and `python3 scripts/park-fixtures.py` to refresh mapped furniture from Overpass. The data sources can change on refresh.

## Checks and build

[GitHub Pages](.github/workflows/pages.yml) publishes `dist/` after checks pass on `main`. To redeploy the current version, run **Deploy to GitHub Pages** from the Actions tab. For a fork, choose **Settings → Pages → Source → GitHub Actions** first.

`npm test` runs offline checks. `npm run build` produces `dist/`. The compressed map subset is from December 20, 2026. Run `python3 scripts/exteriors.py` to refresh LPC and DOB records, then `python3 scripts/records.py` to refresh the local records from NYC Building Footprints, Address Points and PLUTO. The bundled snapshot uses December 2026 footprints, July 2026 address points and PLUTO 26v3. See [source and license notices](public/NOTICE.txt).
