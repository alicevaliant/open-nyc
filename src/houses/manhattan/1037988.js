import earcut from 'earcut'
import { TILE } from '../../geo.js'
import { panel } from '../../kit/panel.js'
import { trimBands } from '../../kit/trim.js'
import { rowFrame } from '../../row-frame.js'

const grade = -0.68
const mullion = 0x292528, edge = 0x665850, bronze = 0x393437, band = 0x373639

// Approximate clusters of lighter panes in the two rectified elevations. These
// are differences in tint, not lights or a reconstruction of the interiors.
const south = [[], [1, 10, 11, 13, 14, 15, 17, 18], [1, 2, 3, 10, 11, 17, 18],
  [5], [0, 1, 13, 14, 15, 17, 18, 19, 20], [10, 11, 13, 14, 15, 17, 18, 19, 20]]
const east = [[], [], [4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 18, 19, 20, 21],
  [16, 17, 18, 20, 21, 22, 23, 24, 25, 26], [1, 4, 5, 6, 11, 12, 14, 15],
  [5, 6, 14, 15, 25, 26], [4, 5, 14, 15, 16, 18, 19], [21, 22, 25, 26, 27]]

function curtain(wall, { deck, pitch, topRow }, count, lights) {
  const { length: w, box } = wall
  const avenue = lights === east
  // The photograph cuts the lower bays off. Continue the narrow modules
  // in smoky glazing without assigning an entrance or any shop details.
  const sill = topRow - 9 * pitch - 1.11
  box(0, -0.65, -0.25, w, 0.32, 0.03, bronze)
  panel(wall, 0, 0.32, w, sill, -0.14, 0x303437, 9.375)
  box(0, sill - 0.43, -0.15, w, sill, 0.025, band)
  let cap = deck
  for (let i = 0; i < 10; i++) {
    const center = topRow - pitch * i
    // The pale upper two avenue rows have taller visible lights and narrow rails.
    const upper = avenue && i < 2
    const half = upper ? 1.34 : 1.11
    const y = center - half, h = center + half
    for (let j = 0; j < count; j++) {
      const l = w * j / count, r = w * (j + 1) / count
      const clear = lights[i]?.includes(j)
      const shadow = i < 3 ? 0x46494c : 0x32363d
      // The bright area stops halfway up several panes. Keep the
      // break in the glass tint, not a new transom or a light source.
      const partial = clear && (avenue
        ? i === 2 && j <= 7
        : (i === 2 && (j === 10 || j === 11)) || (i === 5 && j >= 17))
      let tint = shadow
      if (upper) tint = j >= 6 && j < (i === 0 ? 18 : 22) ? 0x838a94 : 0x60656d
      if (clear) tint = partial || i === 1 ? 0x94785a : 0xaba381
      panel(wall, l, y, r, partial ? center : h, -0.11, tint, 9.375)
      if (partial) panel(wall, l, center, r, h, -0.11, shadow, 9.375)
    }
    // The spandrel steps back between the head rail and the sill above it.
    trimBands(wall, 0, w, [
      [h, cap, 0, -0.16, -0.03, band],
      [h - 0.035, h + 0.23, 0, -0.13, 0.055, mullion],
      [cap - 0.32, cap - 0.04, 0, -0.09, 0.025, 0x484041],
      [y - 0.08, y + 0.025, 0, -0.14, 0.015, edge],
    ])
    if (upper) trimBands(wall, 0, w, [
      [h - 0.48, h - 0.32, 0, -0.12, -0.045, 0x565962],
      [y + 0.32, y + 0.48, 0, -0.12, -0.045, 0x565962],
    ])
    cap = y
  }
  // Deep continuous fins in front of the floor-line infill panels.
  for (let j = 0; j <= count; j++) {
    const x = w * j / count
    const half = j === 0 || j === count ? 0.26 : 0.076
    // Fold the south jamb around the outside of the avenue jamb, rather
    // than leaving the two projecting fins meeting only at their backs.
    const turn = !avenue && j === count
    const l = Math.max(0, x - half), r = turn ? w + 0.16 : Math.min(w, x + half)
    box(l, 0.29, -0.19, r, deck, 0.136, turn ? bronze : mullion)
  }
  box(0, deck - 0.07, -0.31, w, deck + 0.46, 0.09, bronze)
  box(0, deck + 0.46, -0.34, w, deck + 0.54, 0.13, edge)
}

export function draw(batch, { ring, fit }) {
  const frame = rowFrame(batch, ring[0], ring[1], grade)
  const { deck, inset } = fit
  const scale = TILE / 4096
  const u = (ring[1][0] - ring[0][0]) * scale / frame.length
  const v = (ring[1][1] - ring[0][1]) * scale / frame.length
  const depth = ([x, z]) => ((x - ring[0][0]) * v - (z - ring[0][1]) * u) * scale
  // The scan places the southern skin inside the block outline. Intersect
  // that plane with the actual skewed side edges instead of moving the lot.
  const cut = (a, b) => a.map((x, i) => x + (b[i] - x) * inset / depth(b))
  const outline = [cut(ring[0], ring.at(-1)), cut(ring[1], ring[2]), ...ring.slice(2)]
  for (let i = 0; i < outline.length; i++) {
    const wall = rowFrame(batch, outline[i], outline[(i + 1) % outline.length], grade)
    if (i === 0) curtain(wall, fit, 21, south)
    else if (i === 1) curtain(wall, fit, 34, east)
    else if (i <= 3 || i === 7) {
      // Sides 4–6 coincide with the retained tower's western return.
      const w = wall.length
      wall.face([[0, -0.65, 0], [w, -0.65, 0], [w, deck, 0], [0, deck, 0]], bronze)
      for (let n = 0; n < 10; n++) {
        const y = fit.topRow - fit.pitch * n + 1.11
        wall.box(0, y, -0.025, w, y + 0.21, 0.04, mullion)
      }
    }
  }
  const ids = outline.map(([x, z]) => batch.vertex(x * scale, deck + grade, z * scale, 0x726e68, 1, 5))
  for (const i of earcut(outline.flat())) batch.indices.push(ids[i])
  for (const [l, d, r, end, h] of fit.raised) {
    frame.box(l, deck, -end, r, h - 0.13, -d, 0x696864)
    frame.box(l - 0.04, h - 0.13, -end - 0.04, r + 0.04, h, -d + 0.04, 0x878780, 5)
  }
}
