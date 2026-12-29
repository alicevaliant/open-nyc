# Visual fidelity at street level

**Design note · proposed parallel work.** Architectural fidelity comes first. At
135 Joralemon Street, the shape of the dormers and the depth of the porch are
questions for a [building study](../surveys/method.md). Whether the canopy casts
a convincing shadow and the sash is visible through the ironwork are questions
for the renderer. A rendering improvement counts as **zero** additional buildings
toward the 1,000-building goal.

## Start with one ordinary block

Stand on [Fresh Pond Road](https://alicevaliant.github.io/open-nyc/#walk=fresh-pond).
Look along the curb, then turn toward a shop window. Can you tell where the road
ends, where the door sits, and what lies behind the glass without moving closer?

[Open Medford](https://www.openmedford.org/medford/how-it-was-made/) gives two
reasons a block can read well. Municipal sidewalk polygons, paint lines and
driveways put details in the right places. Its [Walk](https://www.openmedford.org/medford/walk/)
uses illustrated rooms and angle-dependent reflections to give windows depth.
The project reports airborne USGS LiDAR for terrain and tree crowns. Neither
experiment below needs a street-level scan.

## Separate placement from appearance

**Try the pavement first.** Hold the street mesh and lighting fixed.
[The pavement shader](../src/pavement.js) already draws wear, repairs, gutter
shade and a granite lip. Test whether the lip catches enough light to separate
the sidewalk from the gutter at 1×. Change that contrast alone before adding
more texture. If the curb crosses a doorway, stop tuning the material: the edge
is in the wrong place.

**Then test glass.** [The shared shader](../src/paint.js) already reflects an
imagined opposite row in some panes. Try a recessed display plane behind an
ordinary shop window. Straight on, the display should be legible. Looking along
the street, the reflection should strengthen while the display stays put.
Keep the effect out of [transparent bays](../src/shop-glass.js) that already
have modeled rooms. Never draw a second door over a fitted entrance.

**In parallel, check the records.** For a misplaced edge, compare the rendered
block with NYC’s [planimetric curbs](https://data.cityofnewyork.us/d/5xvt-8cbk).
We already use curb data for hydrant setbacks. A curb line alone establishes
neither the back of the sidewalk nor a driveway cut. Check coverage, date,
alignment and reuse terms before adopting a layer. Leave gaps explicit. Keep
inferred surfaces and interiors in Illustrated mode, out of survey records.

## How to judge a change

- Save the baseline revision, camera pose, zoom, light and viewport. Compare
  matched frames on desktop and phone at 1× and 4×. Start in Day; check Sunset
  and Night for blown highlights and lost detail. Inspect a slow turn for shimmer.
- Check a second ordinary block on [Suydam Street](https://alicevaliant.github.io/open-nyc/#walk=bushwick)
  and a fitted row on [Sylvan Terrace](https://alicevaliant.github.io/open-nyc/#walk=sylvan).
  Keep a shared change only if the improvement travels and the fitted work stays legible.
- Toggle **V** in place. Geometry, building selection and walking surfaces must
  stay unchanged. Compare frame times on the same device after loading settles.
  Record the visible gain, any regressions and the cost alongside the frame pair.
