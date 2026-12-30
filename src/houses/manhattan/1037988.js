import earcut from 'earcut'
import { TILE } from '../../geo.js'
import { rowFrame } from '../../row-frame.js'

const grade = -0.68
const mullion = 0x292528, edge = 0x665850, bronze = 0x393437, band = 0x373639

// Approximate clusters of lighter panes in the two rectified elevations. These
// are differences in tint, not lights or a reconstruction of the interiors.
const south = [[], [1, 2, 10, 11, 13, 14, 15, 17, 18], [1, 2, 3, 10, 11, 17, 18],
  [5], [13, 14, 15, 16, 17, 18, 19, 20], [0, 1, 9, 10, 11, 12, 13, 14, 15, 17, 18, 19, 20]]
const east = [[], [], [4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 18, 19, 20, 21],
  [16, 17, 18, 20, 21, 22, 23, 24, 25, 26], [1, 4, 5, 6, 11, 12, 14, 15],
  [5, 6, 14, 15, 25, 26], [4, 5, 14, 15, 16, 18, 19], [21, 22, 25, 26, 27]]

function curtain({ length: w, face, box }, { deck, pitch, topRow }, count, lights) {
  const pane = (l, y, r, h, z, tint, kind = 0) =>
    face([[l, y, z], [r, y, z], [r, h, z], [l, h, z]], tint, kind)
  // The photograph cuts the lower bays off. Continue the narrow modules
  // in smoky glazing without assigning an entrance or any shop details.
  const sill = topRow - 9 * pitch - 1.11
  box(0, -0.65, -0.25, w, 0.32, 0.03, bronze)
  pane(0, 0.32, w, sill, -0.14, 0x303437, 9.375)
  box(0, sill - 0.43, -0.15, w, sill, 0.025, band)
  for (let i = 0; i < 10; i++) {
    const center = topRow - pitch * i
    const y = center - 1.11, h = center + 1.11
    for (let j = 0; j < count; j++) {
      const l = w * j / count, r = w * (j + 1) / count
      const clear = lights[i]?.includes(j)
      const tint = clear ? 0xa0987e : i < 2 && lights === east ? 0x727981 : 0x46505a
      pane(l, y, r, h, -0.11, tint, 9.375)
      pane(l, h - 0.26, r, h, -0.085, clear ? 0x827962 : 0x32363c)
    }
    const cap = i === 0 ? deck : y + pitch
    box(0, h, -0.16, w, cap, -0.03, band)
    box(0, h - 0.035, -0.13, w, h + 0.09, 0.022, mullion)
    box(0, y - 0.08, -0.14, w, y + 0.025, 0.015, edge)
    pane(0, h + 0.58, w, h + 0.64, -0.015, mullion)
  }
  // Deep continuous fins in front of the floor-line infill panels.
  for (let j = 0; j <= count; j++) {
    const x = w * j / count
    const half = j === 0 || j === count ? 0.26 : 0.076
    const l = Math.max(0, x - half), r = Math.min(w, x + half)
    box(l, 0.29, -0.19, r, deck, 0.136, mullion)
    pane(l, 0.35, l + 0.028, deck, 0.14, edge)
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
