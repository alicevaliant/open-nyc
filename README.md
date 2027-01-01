# Open NYC

Search an address in any of the five boroughs and orbit a 3D model of the block. Try **350 5th Avenue, Manhattan** for a tower or **462 1st Street, Brooklyn** for a row house. The viewer is inspired by [Open Cambridge](https://github.com/burhanazeem/open-cambridge).

**[Open New York City](https://alicevaliant.github.io/open-nyc/)**

Start at the red steps in Duffy Square, in the Theater District. Drag to look around, or press **Space** to fly. Select **OpenNYC** to return to the square.

| Lower Manhattan at sunset | Central Park |
| :---: | :---: |
| [![The harbor, One World Trade Center and Brooklyn Bridge at sunset](docs/screenshots/lower-manhattan.webp)](https://alicevaliant.github.io/open-nyc/#place=lower-manhattan) | [![Looking north across the lake, Bow Bridge and the park canopy](docs/screenshots/central-park.webp)](https://alicevaliant.github.io/open-nyc/#place=central-park) |
| **Apollo Theater at night** | **Union Square subway cutaway** |
| [![The illuminated Apollo marquee and taxis on 125th Street](docs/screenshots/apollo.webp)](https://alicevaliant.github.io/open-nyc/#walk=apollo) | [![Three subway lines and their platforms under Union Square](docs/screenshots/union-square.webp)](https://alicevaliant.github.io/open-nyc/#subway=union-square) |

Open **Explore** (X) to find historical buildings, museums, parks and train stations on the map. Choose **More views** for nearby stops or to filter walks and flights by borough. Press **/** to search for a place, shop, street corner or address. Start across Third Avenue from [NYC Resistor](https://alicevaliant.github.io/open-nyc/#walk=resistor) in Brooklyn. Press **Space** or choose **Ascend** for the [roof](https://alicevaliant.github.io/open-nyc/#place=resistor-roof). The wire antenna recalls the club’s [2010 installation](https://www.nycresistor.com/2010/06/15/weve-got-ham/), not necessarily what’s there today.

Open **Explore → More views → Shops** for [Strand Book Store](https://alicevaliant.github.io/open-nyc/#walk=strand) and [Generation Records](https://alicevaliant.github.io/open-nyc/#walk=generation). Cross Broadway at East 12th Street to see the book carts under the red awnings, or walk along Thompson Street past the record sleeves.

Try the [East River](https://alicevaliant.github.io/open-nyc/#tour=river) at **Sunset**. Fly over the Williamsburg Bridge, then drop below the decks of the Manhattan and Brooklyn bridges. The [New York Harbor](https://alicevaliant.github.io/open-nyc/#tour=harbor) flight circles past the Statue of Liberty and climbs over the Staten Island Ferry toward Lower Manhattan.

Fly north along [Central Park West](https://alicevaliant.github.io/open-nyc/#tour=west) or south along [Fifth Avenue](https://alicevaliant.github.io/open-nyc/#tour=east). Pick a landmark or drag the slider to choose a view. The camera stays where you leave it. Press **Esc** or drag the scene to take over the camera.

Select a screenshot to open that view. Use the sun menu for **Sunset**, **Night** or **After rain**. The hosted subway view uses a saved sample; run locally for live feeds.

Map data © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright) via OpenFreeMap. Aerial textures adapted from NYC OTI, 2024 (CC BY 4.0). [Sources and licenses](public/NOTICE.txt).

## Run locally

Use Node.js 22.12+ and a browser with WebGL 2. No map key is needed. The map opens directly in 3D.

**Rendering:** The viewer limits rendering to about 30 fps, 900,000 pixels, ten city tiles and a single render pass, and uses a nonblocking WebGL fence before submitting another frame. **After rain** is the exception at street level: it first draws the city from beneath the pavement at half size for the reflections. The two pictures share the 900,000 pixels, and the second waits for the first to finish. It stops on context loss, failed synchronization, or a fence still pending after two seconds. This cannot interrupt a draw already executing on the device. These limits do not guarantee driver stability.

The camera can climb to 1,550 m. Distance reduces detail rather than adding fog: nearby façades have individual panes and trim, distant ones use floor bands and then an average window tint. After dark, distant windows gather into small groups of lights that stay fixed to their building. At street level, solid walls can hide whole blocks from the renderer. Walking, picking and landings still use the full local building index. The renderer installs at most one completed city tile per frame. During sustained slow movement it can reduce each image dimension to 87.5% and then 75% of the normal budget. Stopping restores full resolution.

```sh
npm ci
npm run dev
```

Open http://127.0.0.1:5180/. Pick the correct borough and ZIP from the results. Drag to orbit the building and scroll or pinch to zoom. WASD leaves orbit. Press **R** or **Recenter** to return. In free flight, use W/S to move forward or back, A/D to turn left or right, and E/Q to climb or descend. Flight starts at 2×. Hold Shift to triple the selected speed and release it to slow back down. The camera can pass through buildings.

Landmark search includes local aliases like **FiDi**, **5th & 34th** and **ESB**. Use the arrow keys and Enter to pick a result. The normal viewer sends unmatched address queries to NYC Planning GeoSearch. It requests nearby building and tree records from NYC Open Data, city imagery and survey geometry from ArcGIS, and vector map tiles from OpenFreeMap beyond the bundled area. These services can infer the area being viewed.

## At street level

Below 125 m, the map adds detail along OpenStreetMap road centerlines. Crosswalks, lane markings and sidewalk widths are illustrative. Cars and signals are static.

Surface parking lots follow the city’s 2022 outlines. Fly low to see painted bays, access aisles, wheel stops and parked cars. Those details are generated, not a record of accessible spaces or live availability. Some lots predate the buildings now standing on them.

Other illustrated storefronts are still on their blocks, without landmark pins. The exteriors draw on references from different years and don’t necessarily show current tenants.

Shop windows have displays based on the kind of business. A bakery might have trays of bread; a grocery might have fruit crates. Like the stoops, ironwork and fire escapes on nearby buildings, these are illustrations unless a specific detail is documented in `blocks/`. So are the shelves behind ordinary shop glass and the lit rooms upstairs at night.

## Walk from code

The page has a small API for scripts and agents, `window.pilot`. It walks the way you do, so walls, cars and curbs get in the way. Open [Sylvan Terrace](https://alicevaliant.github.io/open-nyc/#walk=sylvan) and try it in the browser console:

```js
pilot.sense() // { x, y, z, yaw, pitch, lat, lon, street, heading, tilt }, or null in the air
await pilot.land() // down to the sidewalk below, if you are in the air
await pilot.walk(10) // meters, backwards if negative. Adds `went` and `stopped`
pilot.turn(-90) // degrees, right is positive
pilot.tilt(20) // degrees above level
const here = await pilot.look() // adds `image`, a JPEG data URL, when loaded, or after 15 seconds
await pilot.resume(here) // back to exactly that spot, or false if the ground has changed
```

There is one walker per page. Wait for each move to finish before starting the next. `pilot.ready()` checks whether the map is ready (optional photo textures may still be loading); `pilot.sense()` returns the pose to keep. Save it to carry on another day, or resume the same one twice to compare two walks.

## Midtown, Downtown and the East River

Start on [Broadway in Times Square](https://alicevaliant.github.io/open-nyc/#walk=times-square) and spot the theater stage projecting from the screens on the right. At the [red steps in Duffy Square](https://alicevaliant.github.io/open-nyc/#walk=duffy), switch to Night and zoom in on the sunburst above “TIMES SQUARE” to find the eye sigil. Cross [Bryant Park](https://alicevaliant.github.io/open-nyc/#walk=bryant) or look up at [Grand Central](https://alicevaliant.github.io/open-nyc/#walk=grand-central) and the [Flatiron](https://alicevaliant.github.io/open-nyc/#walk=flatiron). The billboards are original illustrations, best seen in Night mode.

Start above the [World Trade Center plaza](https://alicevaliant.github.io/open-nyc/#place=memorial-plaza). Walk to the [North Pool](https://alicevaliant.github.io/open-nyc/#walk=memorial), [South Pool](https://alicevaliant.github.io/open-nyc/#walk=south-pool), [museum](https://alicevaliant.github.io/open-nyc/#walk=museum), [Survivor Tree](https://alicevaliant.github.io/open-nyc/#walk=survivor-tree) or [Memorial Glade](https://alicevaliant.github.io/open-nyc/#walk=glade). The bronze edges use abstract incisions, not names. Nearby, explore the [Oculus](https://alicevaliant.github.io/open-nyc/#walk=oculus), [Perelman Performing Arts Center](https://alicevaliant.github.io/open-nyc/#walk=pac), [Liberty Park](https://alicevaliant.github.io/open-nyc/#walk=liberty-park) and [New York Stock Exchange](https://alicevaliant.github.io/open-nyc/#walk=exchange). The worksite at 2 World Trade Center illustrates construction, not current progress.

Fly over the [Brooklyn](https://alicevaliant.github.io/open-nyc/#place=brooklyn-bridge), [Manhattan](https://alicevaliant.github.io/open-nyc/#place=manhattan-bridge), [Williamsburg](https://alicevaliant.github.io/open-nyc/#place=williamsburg-bridge) and [Queensboro](https://alicevaliant.github.io/open-nyc/#place=queensboro-bridge) bridges. Their approaches meet a simplified, mostly flat street grid. The map is not a routing guide.

To inspect coverage, run `node scripts/cells.js > cells.csv`. Add `2`, `4` or `8` before the redirect to subdivide each cell along both axes. The counts describe source data, not verified buildings or current tenants.

## Park walks and the five boroughs

Choose **Explore → More views → All neighborhoods** to fly to any of NYC Planning’s 262 areas. Pick a shape or type a name or code, such as [Astoria Park (QN0191)](https://alicevaliant.github.io/open-nyc/#area=QN0191). The outlines are simplified 2020 Neighborhood Tabulation Areas. They include airports, islands and parks. A flight target need not be on a public path.

Open **Explore → More views → Central Park guide** for a relief map with 20 stops. Start at [Columbus Circle](https://alicevaliant.github.io/open-nyc/#walk=columbus), then [fly up to the figure on the column](https://alicevaliant.github.io/open-nyc/#place=columbus). On foot, meet [Shakespeare on Literary Walk](https://alicevaliant.github.io/open-nyc/#walk=shakespeare) or [Balto](https://alicevaliant.github.io/open-nyc/#walk=balto), look up at the ceiling in [Bethesda Arcade](https://alicevaliant.github.io/open-nyc/#walk=arcade), and cross [Bow Bridge](https://alicevaliant.github.io/open-nyc/#walk=bow). The arcade and the terrace above it are separate walking surfaces.

Beyond the park, cross the [High Bridge](https://alicevaliant.github.io/open-nyc/#walk=highwalk), find the freight towers in [Gantry Plaza](https://alicevaliant.github.io/open-nyc/#walk=gantry), or visit [Coney Island](https://alicevaliant.github.io/open-nyc/#walk=coney), [Historic Richmond Town](https://alicevaliant.github.io/open-nyc/#walk=richmond), [Little Island](https://alicevaliant.github.io/open-nyc/#walk=little), the [Palm House](https://alicevaliant.github.io/open-nyc/#walk=nybg) and [Grand Army Plaza in Brooklyn](https://alicevaliant.github.io/open-nyc/#walk=armyp).

Start on [Suydam Street](https://alicevaliant.github.io/open-nyc/#walk=bushwick) in Bushwick. Cross [María Hernández Park](https://alicevaliant.github.io/open-nyc/#walk=maria) or look through the iron fence at [Heisser Triangle](https://alicevaliant.github.io/open-nyc/#walk=heisser). In Ridgewood, try [Fresh Pond Road](https://alicevaliant.github.io/open-nyc/#walk=fresh-pond) and the rope bridges at [Grover Cleveland Playground](https://alicevaliant.github.io/open-nyc/#walk=grover).

From [West 145th Street](https://alicevaliant.github.io/open-nyc/#walk=west-145) in Harlem, visit the [Jackie Robinson Park bandshell](https://alicevaliant.github.io/open-nyc/#walk=jackie), climb the steps at [Hamilton Grange](https://alicevaliant.github.io/open-nyc/#walk=grange), or follow the [Harlem River promenade](https://alicevaliant.github.io/open-nyc/#walk=farm). For a change in elevation, try the [Marcus Garvey Park watchtower](https://alicevaliant.github.io/open-nyc/#walk=marcus) and [Morningside Park waterfall](https://alicevaliant.github.io/open-nyc/#walk=morningside). These walks model particular parts of the parks. Slopes are compressed and the plantings, finishes and artwork are interpretations.

### A park walk in each borough

- **Brooklyn:** Look across the Lullwater at the [Prospect Park Boathouse](https://alicevaliant.github.io/open-nyc/#walk=prospect), climb the northwest stairs at [Fort Greene](https://alicevaliant.github.io/open-nyc/#walk=fortgreene), or try the [Green Central Knoll playground](https://alicevaliant.github.io/open-nyc/#walk=knoll).
- **Queens:** Walk around the [Unisphere](https://alicevaliant.github.io/open-nyc/#walk=unisphere). The fountain jets show a summer scene, not live conditions.
- **The Bronx:** Start at [Poe Cottage](https://alicevaliant.github.io/open-nyc/#walk=poe) and follow the path south to the bandstand.
- **Staten Island:** Cross the pond bridges in the [Chinese Scholar’s Garden](https://alicevaliant.github.io/open-nyc/#walk=snug) at Snug Harbor.
- **Manhattan:** Visit the [Hoop Stairs](https://alicevaliant.github.io/open-nyc/#walk=schurz) at sunset or see [Gracie Mansion](https://alicevaliant.github.io/open-nyc/#walk=gracie) from John Finley Walk.

A green label with **Walk →** takes you from an aerial property view to a checked starting point. Playground outlines come from the map; the slides, swings and tunnels inside them are illustrative. Lamp heads in the modeled gardens cast small pools of light after dark.

Search by park name or NYC Parks ID, for example [B032](https://alicevaliant.github.io/open-nyc/#park=B032) for Fort Greene Park. The 2,061 property outlines in the directory are management boundaries, not an inventory of public entrances or grass. A property can include water, buildings or an operations yard. The inset highlights the selected property; the camera aims at its largest piece. Beyond the hand-built walks, detail depends on available map tiles and records. Court equipment follows mapped sports fields. Fountains, baskets and a small sample of benches use city point records where they fit the ground, not a guarantee of access or working equipment.

Near the street, buildings, bridges and trees cast shadows. **Sunset** lengthens them; **Night** switches to local lights. **After rain** is Night with a wet street: puddles and asphalt reflect the signs, windows and signals around you. The viewer projects nearby geometry into a 320 m depth map on the CPU. This keeps one city rendering pass. Shadows fade near the map edge and at altitude. Neither the sun angle nor canopy density simulates a specific date.

The Bushwick, Ridgewood and Harlem surveys follow groups of 2020 NYC neighborhood tabulation areas, including overlap with the uptown work. They cover mapped features, not an individual review of every building. To rebuild after the base inventories, run `python3 scripts/district-areas.py`, `python3 scripts/district-records.py`, `node scripts/neighborhoods.js --districts`, `node scripts/district-streets.js` and `node scripts/district-trees.js`. For park records run `python3 scripts/parks-index.py`, `node scripts/park-views.js` and `python3 scripts/amenities.py` in that order. See [source notes](public/NOTICE.txt).

## Uptown Manhattan

Explore the streets from 59th to 125th. Search for **UWS** or **UES** in the 3D viewer to jump to either side of Central Park.

- **Upper West Side:** Visit [the Natural History Museum](https://alicevaliant.github.io/open-nyc/#walk=amnh) or [look down on the Columbus Avenue lots](https://alicevaliant.github.io/open-nyc/#place=parking).
- **Upper East Side:** Climb [the Met steps](https://alicevaliant.github.io/open-nyc/#walk=met), then compare [the Guggenheim](https://alicevaliant.github.io/open-nyc/#walk=guggenheim) with [Yorkville Bank](https://alicevaliant.github.io/open-nyc/#walk=yorkville).
- **Harlem & Morningside Heights:** Try [the Apollo](https://alicevaliant.github.io/open-nyc/#walk=apollo) at night. Visit [Low Library](https://alicevaliant.github.io/open-nyc/#walk=low) and [St. John the Divine](https://alicevaliant.github.io/open-nyc/#walk=st-john).

Most landmark exteriors are hand-built. Most shop signs are map names fitted to likely walls, not individually checked façades. The street layer uses city hydrants, curbs and tree points where they fit. It streams nearby details as you move. Streets and buildings can differ from the survey; some trees and fixtures are still generated.

To refresh the local layers, run `node scripts/neighborhoods.js`, `node scripts/parking.js`, `node scripts/uptown-streets.js` and then `node scripts/uptown-trees.js`. Check the resulting shop IDs with `npm run blocks -- check` before accepting changes.

## Neighborhood walks

Press **V** to switch between **Illustrated** and **Geometry** without moving. On smaller screens, open the sun or moon menu to switch views. Geometry shows the base city in flat light, without the aerial photos, tree canopy layer or storefront signs. It still includes modeled details and estimated heights. Pick a time of day to return to Illustrated.

Drag to look around. Scroll or pinch to zoom without moving. Tap clear ground to glide to another viewpoint, or press **R** to return to your starting spot. Press **G** to fly back up.

- [Washington Square Park](https://alicevaliant.github.io/open-nyc/#walk=washington-square): round the fountain and walk under the Arch. [Look back from Fifth Avenue](https://alicevaliant.github.io/open-nyc/#walk=arch) to see the sculptures. On the west side of the fountain, the benches at [Holley Plaza](https://alicevaliant.github.io/open-nyc/#walk=holley) curve around a bronze bust. To the east, look for [Garibaldi](https://alicevaliant.github.io/open-nyc/#walk=garibaldi) facing the stage.
- In the park, try the [chess plaza](https://alicevaliant.github.io/open-nyc/#walk=chess) or [picnic tables](https://alicevaliant.github.io/open-nyc/#walk=picnic). Walk under the curved trellis at the [Park House](https://alicevaliant.github.io/open-nyc/#walk=park-house), then look for the [large dog run](https://alicevaliant.github.io/open-nyc/#walk=dog-run) and the [Robin Kovary Run for Small Dogs](https://alicevaliant.github.io/open-nyc/#walk=small-dogs). The fences follow mapped outlines with openings at the gates. The dogs are illustrations, not live sightings.
- [Kosciuszko Street](https://alicevaliant.github.io/open-nyc/#walk=kosciuszko): tap the stairs under the elevated tracks to enter the subway viewer.

The original neighborhood walks add detail within about 380 m of their centers. Tap a building to see its tax lot’s use where available. A single lot can include several tenants. Night and Sunset add pools of light around nearby lamps and shop windows.

See `python3 scripts/records.py --help` for the Brooklyn record refresh options. `python3 scripts/uses.py` estimates housing, retail and other uses from PLUTO for Manhattan and the two Brooklyn extracts. Run both before regenerating the walks. `node scripts/neighborhoods.js` fits mapped shop names to nearby street walls and filters NYC Forestry trees against the bundled streets and buildings. `python3 scripts/washington.py` refreshes the park fixtures. Shop placements, tree heights, architecture and the parked J train are illustrations, not live observations.

Around Washington Square, the viewer fits NYC hydrant points to the modeled sidewalk, using nearby mapped curbs for setback. It skips placements that do not fit. Sidewalks themselves are still generated. `node scripts/curbs.js` and `node scripts/hydrants.js` refresh the 380 m pilot. `python3 scripts/inspections.py` refreshes restaurant research leads for the date range in the script. These downloads are for maintainers, not part of a normal build.

## Union Square and the subway

[Start on East 14th Street](https://alicevaliant.github.io/open-nyc/#walk=union-square). Tap the subway sign to step onto the Lexington Avenue platform. Drag to look around, scroll or pinch to zoom, and press R to reset the view. Use W/S to walk along the platform and A/D to turn. **Cutaway** or Esc brings you back above it. **Street** finds a nearby sidewalk. For benches, lamps and ironwork, try the [park plaza](https://alicevaliant.github.io/open-nyc/#walk=union-park).

Jump straight to [Bedford Avenue on the L](https://alicevaliant.github.io/open-nyc/#platform=L08) or [Queensboro Plaza on the 7](https://alicevaliant.github.io/open-nyc/#platform=718). Try Sunset on the elevated platform. The tilework, canopies and skyline are illustrations. Platform views straighten the selected line and omit crossing tracks and overlapping trains. Choose **More** for the station finder and train controls.

On a platform, choose a next stop and press **Board**. Try the [7 above Queens](https://alicevaliant.github.io/open-nyc/#ride=709,7,710) or the [L from Bedford Avenue](https://alicevaliant.github.io/open-nyc/#ride=L08,L,L10). Press **Play** for the ride, or drag the slider to pause at any point. Drag the view to look down the car or zoom in on the window. **Return** takes you back to the start; **Get off** opens the arrival platform. Trip times use MTA schedules. The passing streets and tunnels are illustrated. Reduced motion turns off the bounce.

[See the three lines together](https://alicevaliant.github.io/open-nyc/#subway=union-square). **Subway** (T) opens or closes the cutaway anywhere. Open **Find a station** to search by name, borough or station ID and filter by line. Tap a route tag or use **Train** to find a nearby report. At 14 St–Union Square the [Broadway](https://alicevaliant.github.io/open-nyc/#subway=R20) and [Lexington Avenue](https://alicevaliant.github.io/open-nyc/#subway=635) lines each have two island platforms above the [L](https://alicevaliant.github.io/open-nyc/#subway=L03). Other stops use a generic platform. Track curves, depths, transfers, car lengths, track assignments and stair orientation are illustrations, not surveyed geometry or directions for travel.

**Train data:** `npm run dev` and `npm run preview` relay seven MTA GTFS Realtime feeds through the local server. The cutaway requests them about every 25 seconds while visible. No key is needed. A static `dist/` or a local-only coordinate link uses a frozen December 27, 2026 sample instead. Check the time and status on the panel. Positions are estimates, **not GPS**. Stopped trains use the reported station; moving trains use the predicted arrival, representative scheduled travel time and a plausible approach. Reports can jump, lag or disappear. Ambiguous approaches, expired reports and unsupported routes are omitted.

`python3 scripts/subway.py` refreshes the local network from MTA subway schedules and NY State station and entrance records. It excludes Staten Island Railway. The station selector counts separate line stops at a transfer complex, not unique complexes. `python3 scripts/union-fixtures.py` refreshes park fixtures using Overpass, the subway entrance file, Node and the local map tile. See [data sources and terms](public/NOTICE.txt).

## Walk the block

[Upper West Side street index](surveys/west-side.md) · One sidewalk view on every cross street from West 59th to West 110th, plus ten north–south routes.

[Look west across Columbus Circle](https://alicevaliant.github.io/open-nyc/#walk=circle-west). Press **V** to see why there used to be a solid wall between the two glass towers. Turn toward the [Museum of Arts and Design](https://alicevaliant.github.io/open-nyc/#walk=arts-design), then head north past the [silver globe](https://alicevaliant.github.io/open-nyc/#walk=circle-north), [15 Central Park West](https://alicevaliant.github.io/open-nyc/#walk=park-61) and [the Century](https://alicevaliant.github.io/open-nyc/#walk=century). These five [building studies](surveys/method.md#columbus-circle-to-west-63rd-street) use photographs for the street fronts and laser returns to distinguish roof levels.

On [Sylvan Terrace](https://alicevaliant.github.io/open-nyc/#walk=sylvan), the stoops rise to the right on one side of the lane and to the left on the other. Tap a house for its city record, or switch to **Night** to see the lamps along the cobbles. All 20 houses have their own footprints and roof fits. They share [one photographed façade pattern](surveys/method.md#sylvan-terrace).

At [Hamilton Grange Library](https://alicevaliant.github.io/open-nyc/#walk=grange-library), look for the curved pediment between two triangular ones. Switch to **Geometry** to compare the original box with the reconstruction in **Illustrated**. The roof profile comes from USGS laser returns. The 15 street openings follow a 2009 photograph, with estimates where trees and cars obscure the wall. [How to reproduce the fit](surveys/method.md).

In Illustrated, green signs use the name of a nearby street running parallel to the sign. Where the map gives no clear match, the pole has no sign. The signs and their locations are illustrations, not a city sign inventory.

Try [Fifth Avenue at 34th Street](https://alicevaliant.github.io/open-nyc/#walk=fifth) or compare [Hudson Avenue storefronts](https://alicevaliant.github.io/open-nyc/#walk=brooklyn) with [Pacific Street brownstones](https://alicevaliant.github.io/open-nyc/#walk=brownstones). From flight or an address, choose **Descend** (Space or G) to look for a clear sidewalk within 180 m. Drag or use the arrows to look around. W/S moves forward or back, A/D turns, and Shift runs. **Ascend** or Space restores the previous view. The street readout uses nearby named map lines, so it can miss an intersection or name a parallel road.

Tap a building on foot, or press **I** to inspect the center of the view. The card shows available city records for the building you hit, up to 130 m away. Try 52 Hudson Avenue: the Landmarks Preservation Commission (LPC) lists brick, brownstone and Greek Revival. **Esc** closes the card.

The city fits whole window bays between footprint corners and uses plausible floor counts from matching city records where available. Reversed edges shared by neighboring footprints get blank walls. Street direction, wall size, age and recorded building type suggest where to put storefronts, stoops, awnings and fire escapes. These are illustrations, not a survey of businesses or entrances. The separate 2014 survey meshes keep their own wall geometry. Collision uses the underlying map footprint, not every projection, step or pole.

Fly low over [Ridgewood’s backyards](https://alicevaliant.github.io/open-nyc/#place=ridgewood-roofs) or [Bushwick](https://alicevaliant.github.io/open-nyc/#place=bushwick-roofs) in Illustrated mode. Nearby flat roofs get fitted parapets, skylights, flues and fan cabinets where there’s room. The roof outlines come from the buildings; the fittings are illustrations, not surveyed equipment. You may also see equipment in the aerial photo underneath.

At street level, look up in [María Hernández Park](https://alicevaliant.github.io/open-nyc/#walk=maria). Nearby trees have branching trunks, solid crowns and clusters of leaves. Distant trees use simpler silhouettes. The same models serve street inventories, park canopy estimates and 1,908 hand-placed trees across 19 sites. Some distinctive specimens keep their own shapes.

## See the city from above

Press **M** or tap the circular dial to pan and zoom independently of the 3D view. Search for a ZIP area, community district (try **Brooklyn 2**), park or station. Stack today’s districts, neighborhoods, park properties and **Subway stations & lines**. Pick a line to follow it across the city, or tap a station and choose **Cutaway**. The lines show scheduled paths, not live service. The orange dot marks the center: tap to move it, choose **Fly here** to visit in 3D, or **Back** to return without moving.

[Open the 1898 map](https://alicevaliant.github.io/open-nyc/#map=1898) and slide toward **Streets** to compare the waterfront. Four USGS sheets cover most of NYC. The 1924, 1951, 1996 and 2024 aerials stream from NYC and need a connection. Coverage and alignment vary. All outlines and station dots are present-day overlays, even on old maps. ZIP areas are Census approximations, not a postal lookup. Don’t use the simplified lines to decide an address’s district.

## Explore a block

[Fly to Central Park](https://alicevaliant.github.io/open-nyc/#place=central-park). Choose **Bow Bridge** to get down to the lake, or search **Bethesda Fountain**, **Great Lawn** or **Sheep Meadow**. Press **B** for the block atlas and uncheck **Show park canopy in 3D** to trace the paths beneath the trees. Green dots in the atlas are estimated canopy peaks. Pick one to see its height.

The atlas shows a north-up 256 m square around the selected address or landmark, or toward the center of the flight view. The arrows step one square. Try **350 5th Avenue** in Manhattan, then pick a neighboring footprint and choose **Inspect building**. The atlas uses the bundled city index, not a live parcel search. Its simplified exteriors omit courtyards. Gray buildings lack a year; blank space can mean missing coverage.

### How this compares with Open Cambridge

[Open Cambridge](https://github.com/burhanazeem/open-cambridge) starts at the street: [walk between buildings](https://burhanazeem.github.io/open-cambridge/walk.html), [check the evidence for a block](https://burhanazeem.github.io/open-cambridge/grid/) and [compare Central Square across eras](https://burhanazeem.github.io/open-cambridge/journey/central/). Open NYC starts above the city. You can search across five boroughs, but the local atlas is most complete in Manhattan and part of Brooklyn, and only Central Park has a detailed terrain model. A matching building ID and roofline say nothing about the storefront, entrance or bus stop outside. Those still need street-level checks. There is no historical reconstruction.

## Local-only links for Parkside

```text
http://127.0.0.1:5180/#lat=40.748441&lon=-73.985656&highlight=1
```

Pass WGS84 latitude and longitude as named decimal degrees, west negative. Send no building ID, unit, listing, note or photo. Parkside keeps the association. The viewer processes the fragment on first load and `hashchange`. Update the URL of the same tab to select a different building. No separate JavaScript API is required.

`highlight=1` (default) adds a pin and tints matched building parts. `highlight=0` disables both. The camera chooses its own height and bearing. A coordinate outside a footprint may show just the location rather than a building record.

This route uses only local assets. It disables online address search, aerial imagery and live data, including on subsequent flights. The 331 bundled map tiles cover all five boroughs. Missing tiles beyond the bundle stay unavailable. Invalid coordinates and out-of-coverage links show an error instead of falling back to a network request. The URL fragment stays out of HTTP requests but is visible in browser history. Open the root URL without a fragment for the normal viewer.

## What is measured

- **Building shapes:** OpenStreetMap via [OpenFreeMap](https://openfreemap.org/). A local NYC footprint index adds roof heights to low-rise massing and helps identify buildings. It includes 1,082,833 distinct building identification numbers across all five boroughs. This is a record count, not a count of matched models. Joins use sampled overlap and can miss adjoining structures or setbacks. City year and floor counts can be estimates or lot-level records. Roof height excludes spires.
- **Exteriors:** The [LPC landmark and historic district database](https://data.cityofnewyork.us/d/gpmc-yuvp) and [Department of Buildings (DOB) façade filings](https://data.cityofnewyork.us/d/xubg-57si) link to 49,754 footprints by building identification number (BIN) in this snapshot. Not every footprint matches a rendered building. LPC materials and styles guide the palette, joints and trim. The latest eligible dated DOB filing can provide broader categories. Multiple materials in a filing are not ranked. These records describe buildings, not individual walls. Paint colors, windows and exact material placement are inferred.
- **Address detail:** where the building ID, footprint bounds, age and height agree, the viewer loads the city’s 2014 survey triangles for the address and matching neighbors in the same scene tile. The survey is not a current reconstruction. If no compatible mesh is available the map model stays in place.
- **Textures:** NYC OTI’s 2024 aerial imagery is projected onto roofs and the ground. Capture dates, perspective and changes since the survey can cause misalignment. Vertical façades and windows are procedural, not photographs. Street trees around searched addresses use NYC Parks locations and trunk measurements; crown shapes are illustrative. Terrain is flat outside Central Park. The bridges, Statue of Liberty, ferries and One World Trade Center taper include hand-modeled details.

### Central Park data

The park combines the NYC Parks boundary, OpenStreetMap land cover and [USGS laser returns](https://s3-us-west-2.amazonaws.com/usgs-lidar-public/NY_NewYorkCity/ept.json). Heights on a 4 m grid follow smoothed ground returns, with leveled lakes and a transition to the flat streets over as much as 140 m. Short approaches near water can still be steep. These are relative heights, not elevations above sea level. In Illustrated, nearby paths follow mapped outlines where available. For lines, the viewer estimates widths by path type, from 2.25 m for a trail to 4.5 m for a pedestrian way. Nearby trails use a filtered path mask for the worn asphalt and grass edges. Elsewhere in the city, mapped footways and plazas use illustrated asphalt, earth or jointed paving. Surface types are estimates where the map doesn’t specify them. Branches and patches of sunlight are illustrative. The model shades the aerial texture with a summer palette. It does not depict a single survey date.

Beyond Central Park, the viewer uses mapped land cover, paths and playing fields. Vegetation clumps are estimates, separate from the 558,825 fitted street tree points. The citywide street inventory also contains 109,725 hydrants. Fitting, spacing and visibility rules mean that not every point appears in 3D. Try The Battery or Prospect Park.

The 12,459 Central Park crown estimates are local peaks above the ground, not individual trees. Adjacent crowns can merge and a large tree can contribute several peaks. The model excludes mapped water, paths, roads and buildings at the peak location. The 455 benches and 121 lights are mapped point features, not a complete inventory. The model omits points that conflict with the castle, obelisk and arcade. Sculpture poses, masonry details, plantings and some stair profiles are interpretations.

To rebuild, install the Node dependencies and use Python 3.11+ with `numpy`, `scipy`, `pillow`, `requests` and `laspy[lazrs]`. Run `python3 scripts/park.py /tmp/nyc-park-cache` from the repository root. The script caches survey returns and reads the bundled map tiles through `scripts/park-map.js`. Use `python3 scripts/foliage.py` for the leaf texture and `python3 scripts/park-fixtures.py` to refresh mapped furniture from Overpass. The data sources can change on refresh.

## Checks and build

Run `node scripts/area-census.js` for local counts by area. It counts each building once across tile seams. A street cell can straddle several areas, so don’t sum the cell column. To refresh citywide data, see `scripts/boroughs.py`, `scripts/borough_records.py`, `scripts/borough-trees.js` and `scripts/borough-hydrants.js`. Rebuild the illustrated guide after the terrain with `python3 scripts/park-guide.py` (Pillow and NumPy).

[GitHub Pages](.github/workflows/pages.yml) publishes `dist/` after checks pass on `main`. To redeploy the current version, run **Deploy to GitHub Pages** from the Actions tab. For a fork, choose **Settings → Pages → Source → GitHub Actions** first.

`npm test` runs offline checks. `npm run build` produces `dist/`. The compressed map subset is from December 20, 2026. Run `python3 scripts/exteriors.py` to refresh LPC and DOB records, then `python3 scripts/records.py` to refresh the local records from NYC Building Footprints, Address Points and PLUTO. The bundled snapshot uses December 2026 footprints, July 2026 address points and PLUTO 26v3. See [source and license notices](public/NOTICE.txt).
