# Storefront data

The map uses locally maintained records in `blocks/`. The storefronts are illustrations, not a current business directory. The viewer exposes only names, streets and walk links for the search catalog.

## Matching storefronts

A building identification number (BIN) can cover several shops. For example, the building record says 123 MacDougal Street for several doors, but Caffe Reggio is at 119. Check the visible numbers and neighbors in a public photo. An inspection record is a research lead, not proof of the current tenant or a street entrance.

See [two MacDougal Street entries](../blocks/100543-macdougal-street.json). Each record needs:

- `id` and `expected`: copy the slot ID and exact original name from the brief. A moved wall or renamed source will fail validation; look again rather than shifting the edit to the nearest door.
- `source`: a public HTTPS link to the evidence, without credentials or private tokens. Don’t include screenshots, photos, copied artwork or personal information in the data.
- `date`: the date you checked the source, `YYYY-MM-DD`. In `note` (up to 400 characters), say what it shows and mention image age or uncertainty.

Evidence alone can confirm an existing sign. To change it, add only supported fields:

| Field | Meaning |
| --- | --- |
| `name` | Replacement text, up to 38 characters |
| `style.base`, `style.ink` | Background and lettering colors in `#rrggbb` |
| `style.frame` | Window surrounds and door frame in `#rrggbb` when they differ from the sign background. Defaults to `style.base`. |
| `style.door` | `left`, `center` or `right` **as you face the shop from the sidewalk** |
| `style.awning` | `none`, `flat` (solid fabric on a slope) or `striped` |
| `style.canopy` | `round` above the door, instead of a flat or striped awning |
| `style.rail` | `true` for a railing below the display windows |
| `remove` | `true` to hide a demonstrably incorrect sign; do not combine with `name` or `style` |

## Local checks

`npm run blocks -- check` validates the schema, wall and build limits, not the truth of the source. Pass a block ID to check one face and print its walking links. Open those links with `npm run dev` running.

## For maintainers: expanding coverage

`node scripts/neighborhoods.js` fits shop points to eligible street walls and writes `city/<area>/frontages.json` plus the shared tree inventory. The task key combines tax block and facing street; the slot key combines BIN and wall position in centimeters. Signs without a reliable assignment can still render but are not tasks. Keep one owner for each slot and hydrant when adjoining survey areas overlap. Split or clip curb runs at the survey boundary. See the [refresh commands](../README.md#uptown-manhattan) and [source notes](../public/NOTICE.txt). Recheck affected faces after a refresh.

The Vite plugin compiles local data into roughly 232 m cells. Shop centers, hydrant coordinates and curb-segment midpoints determine ownership. Each cell is limited to 256 signs and 256 KiB. The viewer loads up to nine nearby cells; landmarks and continuous rail models stay separate.

## Checking infill after a refresh

The `*-infill`, `park-slope` and `washington-heights` frontage files are
separate snapshots. Regenerating the older surveys does not move them. Run
`node --test test/infill.test.js` and `npm run blocks -- check` after a refresh.
If a new survey reaches an occupied bay, compare both wall segments before
keeping either record. Do not shift a reviewed style onto the nearest vacancy.

The Washington Heights pass used both NYC neighborhood areas (MN1201 and
MN1202), not a bounding box. For the neighborhood passes, start within 8 m
of a mapped business, on a street-facing wall. A narrower bay can fit a gap
on the same wall; keep the center within 2 m of the point’s projection along
that wall. Check the building ID at both ends and the middle, each at three
depths behind the face. This tests the building, not the tenant or the exact
door. Check the view from the street separately. A short wall on a corner
can share a building record with a storefront around the bend.
