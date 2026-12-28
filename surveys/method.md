# Fit a street elevation and roof profile

[Hamilton Grange Library](https://alicevaliant.github.io/open-nyc/#walk=grange-library) is the first fit. Look at the three ground-floor arches and the window hoods above them. Press **V** to see the original map extrusion. Both views pick the same building. A loaded 2014 city survey mesh takes precedence over both.

This method fits one nearly rectangular building with a stone front, three horizontal courses and roof planes that slope or step along the depth of the lot. It cannot recover cross slopes, towers, courtyards or a second elevation from the same photo. Leave the base building in place when the evidence or the kit doesn't fit. The workflow follows [Open Cambridge’s separation of visual reading and model building](https://github.com/burhanazeem/open-cambridge/tree/3520a93b744b36f7e1c4584be092c7e73622b715/building-models).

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
