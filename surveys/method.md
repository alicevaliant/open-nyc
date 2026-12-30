# Fit a street elevation and roof profile

[Hamilton Grange Library](https://alicevaliant.github.io/open-nyc/#walk=grange-library) is the first fit. Look at the three ground-floor arches and the window hoods above them. Press **V** to see the original map extrusion. Both views pick the same building. A loaded 2014 city survey mesh takes precedence over both.

The library kit fits one nearly rectangular building with a stone front, three horizontal courses and roof planes that slope or step along the depth of the lot. It cannot recover cross slopes, towers, courtyards or a second elevation from the same photo. Leave the base building in place when the evidence or the kit doesn't fit. The workflow follows [Open Cambridge’s separation of visual reading and model building](https://github.com/burhanazeem/open-cambridge/tree/3520a93b744b36f7e1c4584be092c7e73622b715/building-models).

## Reproduce the library

Run from the repository root after `npm ci`. The offline tool also needs Python 3.11+ with `numpy`, `Pillow`, `laspy` and `lazrs`. The viewer needs none of these. Save the [1,221 × 2,048 JPEG](https://commons.wikimedia.org/wiki/File:NYPL_Hamilton_Grange_Branch,_Manhattan.jpg) as `library.jpg` in a scratch directory **outside the checkout**. Use the 2017 perspective correction of the 2009 photo. The [reading](1061938.json) identifies the file by SHA-256.

```sh
work="$HOME/nyc-study"
python3 -B scripts/study_checks.py
python3 scripts/reconstruct.py surveys/1061938.json "$work/library.jpg" "$work" --fetch > "$work/candidate.json"
diff -u src/studies/1061938.json "$work/candidate.json"
node --test test/study.test.js
```

`--fetch` downloads missing public USGS laser tiles, not photos. Omit it for a cached run. Keep photos, laser tiles and diagnostic images in the scratch directory. Always redirect to a candidate, never straight to an accepted model: the shell truncates the destination even if a check fails.

Inspect both images on every pass. `overlay.png` marks openings in turquoise and horizontal courses in orange. `compare.png` places the photograph beside the viewer’s actual front triangles projected back onto the wall plane. This checks placement, not the perspective of projecting trim. Check the live 3D view as well: a tree, parked car or lamp can obscure a correct fit. Correct the reading and regenerate before accepting the candidate.

## Read another frontage

1. Verify the city building identification number (BIN), address and the exact polygon in the bundled OpenFreeMap tile. An ID can cover multiple parts. In `surveys/<bin>.json`, list the four corners from street left to street right, then rear right to rear left. Use the viewer’s 4096-unit grid relative to tile 4824/6160, without a repeated closing corner.
2. Record the source, credit, date, reader, image size used for measurements and limits of visibility. Read pixels from the top left after EXIF orientation and resizing. Mark wall corners clockwise from top left. For each opening, give `[type, left, top, right, bottom]` at the edge midpoints. Include the arch but exclude decorative surrounds. Use `window`, `arch`, `entry` (arched door), `gable` or `bow` (triangular or curved hood). For each course, bottom to top, mark two endpoints and reserve a third point for `holdout`. Specify the palette, inscription and ornament switches separately. Do not write modeling code for one address.
3. Review the fit. The script estimates grade from sidewalk returns, then fits half-metre depth strips with robust slopes and a penalty for extra planes. It requires coverage across the lot and at least 90% of strips. On a fixed 20% split, at least 50 returns must be available, median absolute height error must be at most 25 cm and at least 75% must fall within 50 cm. These checks describe the sampled roof, not the accuracy of individual windows. The front width and eave anchor a planar photo transformation. The three reserved course points must land within six pixels. A pass still needs visual review.
4. After review, copy only the candidate JSON into `src/studies/`, register the spec in `src/study.js`, and test the tile match, camera, inspection and both modes. The worker only builds on an exact BIN, tile, feature and ring match. The compact specifications are bundled, so check worker size before expanding coverage.

For individual buildings, keep drafts outside `src/` and `surveys/`. The viewer and Node tools automatically pair `src/houses/<borough>/<BIN>.js` (export `draw`) with `surveys/<BIN>.json` by seven-digit BIN. Use the BIN’s first digit to choose the folder: `1` manhattan, `2` bronx, `3` brooklyn, `4` queens, `5` staten-island. Mirror the drawing in `test/houses/<borough>/<BIN>.test.js`.

For a new `bin-<BIN>` link, append `[BIN, name, x, z, yaw, pitch, deck]` to [cameras.json](../src/houses/cameras.json). Use a numeric BIN, local metres and angles in degrees. Keep the existing order and named links. Run `node --test test/individual.test.js` to check registration, cameras and tile copies. The earlier named models and the library pilot still have explicit registrations.

## Reuse a construction detail

Read the photograph first. Search the **Toolkit** for a detail you can see. For example, a handrail and its iron scrolls are two different problems:

```sh
npm run toolkit -- sweptRail
npm run toolkit -- iron scrolls
npm run toolkit -- --gaps
npm run toolkit -- --leads quoins
```

A part comes with imports for a house module, a worked example, its limits and paths to real uses. Put the imports at the top of the file and the example in a drawing with row frame `f`. Replace the sample dimensions with measurements. Run `npm run toolkit` for the index. For an illustrated copy, run `npm run toolkit -- --book "$HOME/nyc-toolkit"` with a **new** directory and open its `index.html`. The book draws the example meshes offline. Regenerate it in a fresh directory to include later work.

`sweptRail` follows an outward path. It cannot double back into a curl. Use `ironScroll` for the spiral, then choose how to draw it: a [solid stoop rail](../src/houses/bronx/2000230.js) and a [flat grille](../src/houses/brooklyn/3104423.js) use different cross sections.

If a phrase misses, try the suggested details separately. For example, `fire escape pickets` leads to `bars` for the pickets and an open question about the stairs. A gap is a question, not a missing requirement. For more leads, `--leads` finds unreviewed function names repeated across drawings. It counts top-level `function` declarations by name, not proven matches or occurrences in photographs.

Sketch an unfamiliar detail in the drawing first. Check the party lines, street view and the **12,000-triangle limit** for a new study. If a second drawing needs the same construction, compare both before extracting it. Add a [gap](../scripts/toolkit/gaps.json) with two examples while the design is open. When a new part belongs in `src/kit/`, add its own tests and a self-contained [recipe](../scripts/toolkit/parts.js). Run `node --test test/toolkit.test.js` to check export coverage, example imports and the triangles the copied code produces.

To find a whole building rather than a single detail, search the study archive:

```sh
node scripts/study-references.js church lancets spire
node scripts/study-references.js glass curtain-wall tower
node scripts/study-references.js --part archHead brick
```

Open the returned `source` beside its `survey` and `test`. The finder searches local study names and photo notes for architectural terms. It also recognizes curtain-wall code. `matched` explains the overlap; `--part` requires an actual import of that function. Results are examples, not evidence. A church tower and an office tower can share a keyword.

For a crew, run `node scripts/study-references.js --batch` once. Feed it a JSON array on stdin, one object per assignment: `{"bin":3026581,"observed":"armory with brick arches"}`. Optionally add `part` or the candidate’s `ring` in the same map grid as the surveys. The finder excludes the target BIN, uses footprint area to break ties and returns up to three examples per job, in job order. An empty list means there was no match. Send a modeler the relevant paths, not a copy of every previous model.

For a footprint whose first edge is the frontage, [frontPlan](../src/kit/plan.js) gives `[x, z]` in the local frame. Use `depthPlan` instead for `[x, depth]` measured into the building. Both keep the original point order.

Pass a [row frame](../src/row-frame.js) to the parts below. Distances are metres. Local x runs along the wall, y is height above the frame’s grade and positive z projects outwards.

| Detail | Part | Worked example |
| --- | --- | --- |
| Flat rectangle, including glass | [panel](../src/kit/panel.js) | [A wall with raised trim](../src/houses/bronx/2012219.js) |
| Stepped lintel, sill or inset course | [trimBands](../src/kit/trim.js) | [Projected heads and sills](../src/houses/manhattan/1007810.js) |
| Solid pickets, dentils or brackets | [bars](../src/kit/bars.js) | [Fitted two-step brackets](../src/houses/manhattan/1015386.js) |
| Window recess and frame | [rectReveal and sashFrame](../src/kit/sash.js) | [Recessed sashes](../src/houses/manhattan/1008082.js) |
| Divided sash | [dividedLight](../src/kit/windows.js) | [Alternating bar widths](../src/houses/manhattan/1018895.js) |
| Continuous mullions | [curtainGrid](../src/kit/curtain.js) | [Unequal bays and floor rails](../src/houses/brooklyn/3395389.js) |
| Round or elliptical head | [archHead](../src/kit/arches.js) | [Layered brick and stone](../src/houses/manhattan/1001871.js) |
| Full circular window or medallion | [roundel](../src/kit/roundels.js) | [Rose rim, reveal and glass](../src/houses/brooklyn/3026500.js) |
| Pointed head with quadratic sides | [lancetHalf](../src/kit/lancet.js) | [Spring to cusp on both sides](../src/houses/brooklyn/3020373.js) |
| Trim following a gable slope | [rakeBands](../src/kit/rake.js) | [Sloping coping](../src/houses/brooklyn/3001917.js) |
| Straight tracery with optional depth | [traceryBar](../src/kit/rake.js) | [Raised lattice and curved paths made of chords](../src/houses/bronx/2084600.js) |
| Straight flight below a landing | [cappedSteps](../src/kit/entrances.js) | [Stoop with rails](../src/houses/manhattan/1019943.js) |
| Stepped courses over part of a wall | [corniceBands](../src/kit/cornice.js) | [Two returns](../src/houses/brooklyn/3001084.js) |
| Full-width cornice | [cornice](../src/kit/cornice.js) | [Fitted brackets](../src/houses/brooklyn/3001980.js) or [fixed-pitch dentils](../src/houses/brooklyn/3057491.js) |
| Round column, baluster or finial | [turned](../src/kit/profiles.js) | [Portico column profile](../src/houses/brooklyn/3001980.js) |
| Moulded handrail | [sweptRail](../src/kit/profiles.js) | [Two flights and a landing](../src/houses/brooklyn/3001980.js) |
| Flat or sloping roof, optionally around one court | [roofCap](../src/kit/roofs.js) | [Court walls sharing the rim](../src/houses/queens/4448767.js) |

Keep ornament recipes beside the drawing, separate from the survey evidence. For a cornice, set `bottom` and list courses as `[top, back, front, color]`. Add `brackets` only where supported: use `count` when you can count them or `pitch` for a known spacing. A single fitted bracket is centered between the insets. Each bracket can have several steps.

For a rose window, give `roundel` the center and segment count. In the callback, draw a disc of glass and bands of stone using absolute radii. Repeat a radius at two depths to line a recess. Keep the spokes and any off-center surrounds in the drawing. A `lancetHalf` instead climbs from one jamb to the point of the arch. Use it only for a matching quadratic curve, not a pair of circular arcs.

Measure a sloping molding before choosing a part. `rakeBands` measures offsets vertically from a sloping edge. `traceryBar` measures width perpendicular to the line between its endpoints. The difference is greatest on a steep gable.

Use `trimBands` when courses have different widths or leave gaps. Each row gives `[bottom, top, overhang, back, front, color]`; a negative overhang insets both ends. For repeating details use `bars` instead. Its rows start with **half-width**, then `bottom, top, back, front, color`. Give the distance between centers (`pitch`) or divide a measured `span`. Set `first: 0.5` to put one bracket in the middle of each bay.

For a rectangular opening, `rectReveal` lines the sill, right jamb, head and left jamb in that order. `sashFrame` draws vertical stiles before horizontal rails. If the glazing intervenes, draw just the stiles, add the glass, then draw the rails. Keep curved openings and unusual winding in the drawing rather than forcing a match.

For a turned part, trace `[height, radius]` from bottom to top. For a handrail, trace `[projection, height]` out from the wall and give each edge of the closed section its own color. The returned function gives the rail height at a post’s projection; the study still decides where the post lands on the stairs.

Keep the new building’s footprint, measured heights, opening positions, materials and uncertainty in its own study. Use a custom profile when the kit doesn’t fit. Check the new mesh and street view in both Illustrated and Geometry. When extracting an existing detail without changing its appearance, compare `Batch.pack()` buffers before and after, including tint, detail and index order.

## Sylvan Terrace

[Stand at the west end](https://alicevaliant.github.io/open-nyc/#walk=sylvan) and look toward Jumel Terrace. The two rows share a pattern, but the houses differ in width and roof height. Press **V** to return to the map extrusions. The lane stays in place so you can compare the houses from the same spot.

The [lot list](sylvan-lots.json) separates two map features into 20 polygons on tile 4826/6152. Each starts at the left corner as seen from the lane. Match by BIN and ring, not by street number: positions 1, 2 and 19 have cross-street addresses in the city records. The small rear wing at No. 11 belongs to the same building.

Use the library prerequisites above. Save the original [2014 photograph by Beyond My Ken](https://commons.wikimedia.org/wiki/File:Jumel_Terrace_Historic_District_3-19_Sylvan_Terrace_from_west.jpg) as `odd.jpg` (3,195 × 2,364) in a separate scratch directory. The [reading](sylvan-front.json) includes a checksum, the points measured on No. 5 and a [2010 view by Sailko](https://commons.wikimedia.org/wiki/File:NYC,_Sylvan_Terrace.JPG) for checking the opposite row.

```sh
work="$HOME/nyc-sylvan"
python3 -B scripts/row_roofs_checks.py
python3 -B scripts/row_front_checks.py
python3 -B scripts/row_roofs.py surveys/sylvan-lots.json "$work" --fetch > "$work/roofs.json"
python3 -B scripts/row_front.py surveys/sylvan-front.json "$work/odd.jpg" "$work" --roofs "$work/roofs.json" > "$work/front.json"
diff -u src/studies/sylvan-roofs.json "$work/roofs.json"
diff -u src/studies/sylvan-front.json "$work/front.json"
node --test test/row-*.test.js test/sylvan.test.js
```

**Check the openings.** Inspect `front-overlay.png` and `front-rectified.png`. The two lower windows come before the door on No. 5. The opposite row reverses this order. A separate point on the brick line and all 24 fitted opening edges must project within six pixels of the marks. The upper left corner is outside the photograph and the stoop hides the foot of the wall. Compare the candidate mesh with the source in `compare.png`, then inspect the steps and projecting hoods in the street view. Neither photo establishes the details of every house or their condition today.

**Check the roof heights.** Each row has its own sidewalk reference, rising roughly 3% eastward. The viewer uses heights relative to that sidewalk on a flat lane. For each main roof, leave a metre around the perimeter and divide the remaining depth into five bands. Fit a slope on four bands and predict the fifth, rotating until each return has been scored once. Then refit with all the samples. The per-house median absolute errors range from 2.1 to 6.9 cm across 1,420 predictions. This tests the roof interiors, not the street grade, extrapolated eaves or cornices. The 2.78 m rear wing at No. 11 uses the median of 24 separate returns without a holdout. Isolated high points at Nos. 19 and 20 and low points at No. 8 are not modeled separately.

## Columbus Circle to West 63rd Street

[Face west](https://alicevaliant.github.io/open-nyc/#walk=circle-west) and press **V**. The map supplies three 228 m polygons: two towers and a much larger outline around the site. Outside the two towers, only 673 of 78,819 sampled returns in the inset outline rise more than 200 m above the plaza. Inside each tower, more than 60% do. Illustrated omits the tall envelope and keeps the separate towers, lower shoulders and curved base. At [the Century](https://alicevaliant.github.io/open-nyc/#walk=century), the space between the two peaks still has a roof, about 59 m above the sidewalk.

`circle-parts.json` identifies the exact map rings in viewer grid units. A part number is a local reference, not a city identifier. The viewer checks the tile, feature, BIN, height and vertices, including the two buffered copies at the seam. The original extrusion remains available in Geometry. The five site readings (`circle-twins`, `circle-museum`, `circle-globe`, `circle-limestone` and `circle-century` JSON files) list the photographs and distinguish observed details from estimates. Unlike Sylvan Terrace, the models use hand-built components for each site. The photographs do not give exact depths, interiors or complete rear elevations.

To reproduce the height check with the Python dependencies above:

```sh
work=$(mktemp -d)
python3 -B scripts/circle_heights.py surveys/circle-parts.json "$work" --fetch > "$work/circle.json"
diff -u surveys/circle-heights.json "$work/circle.json"
python3 -B scripts/circle_heights_checks.py
node --test test/circle*.test.js
```

The 57 samples overlap. Don't add their counts. A `level` result means a constant roof height predicts held-out 2 m squares within the chosen area: median absolute error at most 25 cm, at least 75% within half a metre. That tests the level, not the boundaries of a setback. The script reports mixed and sparse samples separately.

### Northbound block register

The register groups city building IDs by tax block, from the Circle to roughly Cathedral Parkway. It uses the centre of each outline's bounds in a strip 1,250 m west and 4,133 m north of the monument, plus the five study sites. This is a work area, not a neighborhood boundary. A mailing street need not be the side with the entrance. Addresses, unnamed lots and tax blocks are not a census of street segments.

```sh
node scripts/west-side.js --plans > "$work/plans.json"
python3 -B scripts/west_roofs.py "$work/plans.json" "$work" --fetch > "$work/levels.json"
python3 -B scripts/west_roofs_checks.py
```

The second pass needs SciPy and downloads about 230 MB on the first run. Join the two outputs by BIN. It estimates grade from ground returns 1–6 m outside each city footprint and tests a single roof level a metre inside it. Where the address matches a nearby mapped street, the ground sample favors that side. Otherwise it uses the full perimeter. It flags insufficient or sloping ground, sparse returns, partial coverage and mixed heights. Trees, courtyards and changes since the scan can still mislead. These are leads for visual review, not automatic changes to the city. Check the actual map parts, dated photographs and street views before accepting a model.

## Survey a batch

Start with a clean checkout at the commit you want to survey, after `npm ci`. Put the manifest and reports outside the checkout. To draw 50 scattered leads, run:

```sh
work=$(mktemp -d)
node scripts/survey-batch.js queue building 50 "$(git rev-parse HEAD)" > "$work/jobs.json"
```

Use `frontage` instead of `building` for unreviewed sign slots. The draw spreads the work across cells. It does not verify that a map polygon depicts the right building or a sign is current. For a particular street, supply your own `jobs` array in the same format. Include corner buildings and check both sides of each continuous section. Two jobs can share a cell, but not a BIN or a frontage file. Assign shared model changes together.

Return a JSON array with one report per job, in any order. Copy the complete `job` object and the manifest’s `base` commit into each report. Name the visual `reader` and the separate model `author`. Write down what was `observed`, what was `inferred`, what remains `unknown`, the `check.result` (including why a check could not run), and the `next` step. Set `decision` to `keep` for a supported original, `research` for an unresolved question, or `candidate` for a tested change with independent review. A proposed fix with no render yet belongs in research.

A candidate also needs a public HTTPS `source`, evidence `date` (year, year-month or full ISO date), visible `delta` and full `candidate` commit. Record `command`, `passed: true` and that same `candidate` in `check`. In `review`, identify a third `reviewer`, repeat the `candidate` commit and describe the `identity`, `overlay`, `geometry`, `street` and `fallback` checks. See [the sample reports](../test/survey-batch.test.js) for the exact fields.

```sh
node scripts/survey-batch.js check "$work/jobs.json" "$work/reports.json"
```

The checker catches missing reports, conflicting assignments and stale receipts. It neither verifies a source nor accepts a model. Open the evidence, reproduce the checks for the relevant method above and inspect the integrated result before merging.
