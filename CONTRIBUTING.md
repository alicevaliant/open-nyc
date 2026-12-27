# Review one side of a block

A useful first contribution is a single verified shopfront. Each task has one file, so people can work in separate clones with their own tools and model budgets. An agent is optional. The project does not run a model or ask for API keys.

## Pick a task

Fork [Open NYC](https://github.com/alicevaliant/open-nyc) on GitHub. Using Node.js 22.12 or newer:

```sh
git clone https://github.com/YOUR-USERNAME/open-nyc.git
cd open-nyc
npm ci
npm run blocks -- list
npm run dev
```

Open the [task board](http://127.0.0.1:5180/contribute.html). Pick a neighborhood, then a street. **Walk** opens the estimated storefront in the normal 3D viewer, which can request remote imagery. The board and CLI work from the checked-in data. A partially reviewed face appears under both **Open** and **Reviewed**.

Search the upstream issues and PRs for the task ID using the board link. If it is free, put the ID in the title of an issue or draft PR. The board shows your checkout, not live reservations. If another contributor already claimed it, coordinate there or choose another face.

**Splitting a batch:** start everyone at the same commit. Give each worker a separate clone or worktree and one list, for example `npm run blocks -- list 1/4` through `4/4`. Use the same denominator. The task ID determines the partition, so finishing one face does not reassign the others. This does not lock a task across teams.

## Get a brief

In a second terminal at the repo root, substitute your chosen ID:

```sh
id=100543-macdougal-street
git switch -c "review/$id"
npm run blocks -- brief "$id"
```

Read the brief yourself or paste its output into your own coding agent in the clone. Give it only this task, not credentials or permission to publish. Review the sources and diff yourself before submitting.

If `blocks/<id>.json` exists, preserve the other entries and add to its array. For a new task, `npm run blocks -- start "$id"` creates a template without overwriting work. **The template deliberately fails validation until filled.** Delete rows you cannot verify and complete the evidence before previewing. If nothing checks out, remove your new file and leave a note on the issue instead.

## Match the door, not just the address

A building identification number (BIN) can cover several shops. For example, the building record says 123 MacDougal Street for several doors, but Caffe Reggio is at 119. Check the visible numbers and neighbors in a public photo. An inspection record is a research lead, not proof of the current tenant or a street entrance.

See [two MacDougal Street entries](blocks/100543-macdougal-street.json). Each review needs:

- `id` and `expected`: copy the slot ID and exact original name from the brief. A moved wall or renamed source will fail validation; look again rather than shifting the edit to the nearest door.
- `source`: a public HTTPS link to the evidence, without credentials or private tokens. Don’t include screenshots, photos, copied artwork or personal information in the data.
- `date`: the date you checked the source, `YYYY-MM-DD`. In `note` (up to 400 characters), say what it shows and mention image age or uncertainty.

Evidence alone can confirm an existing sign. To change it, add only supported fields:

| Field | Meaning |
| --- | --- |
| `name` | Replacement text, up to 38 characters |
| `style.base`, `style.ink` | Background and lettering colors in `#rrggbb` |
| `style.door` | `left`, `center` or `right` **as you face the shop from the sidewalk** |
| `style.awning` | `none`, `flat` (solid fabric on a slope) or `striped` |
| `style.canopy` | `round` above the door, instead of a flat or striped awning |
| `style.rail` | `true` for a railing below the display windows |
| `remove` | `true` to hide a demonstrably incorrect sign; do not combine with `name` or `style` |

## Preview and submit

```sh
npm run blocks -- check "$id"
npm test
npm run build
git status --short
```

Open the printed links with the dev server running. Step sideways to check adjoining shops. If you could not preview, say so. The checker validates the schema, wall and build limits, not the truth of the source. Update from upstream before submitting and recheck if anyone touched the same file.

Commit only `blocks/<id>.json`. Open a PR naming the task, link the claim, and describe what you verified and what remains uncertain. Do not include generated files, model logs or private links.

## For maintainers: expanding coverage

`node scripts/neighborhoods.js` fits shop points to eligible street walls and writes `city/<area>/frontages.json` plus the shared tree inventory. The task key combines tax block and facing street; the slot key combines BIN and wall position in centimeters. Signs without a reliable assignment can still render but are not tasks. Keep one owner for each slot and hydrant when adjoining survey areas overlap. Split or clip curb runs at the survey boundary. See the [refresh commands](README.md#neighborhood-walks) and [source notes](public/NOTICE.txt). Recheck affected faces after a refresh.

The Vite plugin compiles local data into roughly 232 m cells. Shop centers, hydrant coordinates and curb-segment midpoints determine ownership. Each cell is limited to 256 signs and 256 KiB. The viewer loads up to nine nearby cells; landmarks and continuous rail models stay separate. No need to check in a cell index, edit a shared task queue or rebuild city data for an ordinary review.
