import earcut from 'earcut'
import { TILE } from './geo.js'
import { wallPlan } from './facades.js'
import { rowFrame } from './row-frame.js'

const limestone = 0xe1d8c8, ashlar = 0xccc1b1, trim = 0xf6eddb, reveal = 0x897c71
const steel = 0x3c4044, grade = -0.68
// Keep absolute map elevations at both ends of the court and under roof parts.
const crown = 77 - grade, podium = 17 - grade, bridge = 68 - grade

function panel(f, l, y, r, h, z, c, kind = 0) {
  f.face([[l, y, z], [r, y, z], [r, h, z], [l, h, z]], c, kind)
}

// The centre opening on each pier is divided. Keep the recess visible from below.
function sash(f, l, r, y, h, split, attic) {
  const depth = attic ? -.57 : -.28
  const corners = [[l, y], [r, y], [r, h], [l, h]]
  for (let i = 0; i < corners.length; i++) {
    const a = corners[i], b = corners[(i + 1) % corners.length]
    f.face([[...a, 0], [...b, 0], [...b, depth], [...a, depth]], [trim, reveal, steel, ashlar][i])
  }
  panel(f, l, y, r, h, depth, steel)
  panel(f, l + .083, y + .08, r - .083, h - .08, depth + .022, 0x29323c, 9.375)
  panel(f, l, h - .39, r, h - .31, depth + .06, steel)
  if (split || attic) {
    const mid = (l + r) / 2
    f.box(mid - .052, y, depth, mid + .052, h, depth + .13, reveal)
  }
  if (attic) panel(f, l, y + 2.92, r, y + 3.12, depth + .074, limestone)
  f.box(l - .04, y - .115, -.03, r + .04, y, .104, trim)
  panel(f, l - .04, y - .18, r + .04, y - .115, .015, reveal)
}

function wing(f, north) {
  const w = f.length
  // Separate pixel rectifications: the two wings differ in both width and angle.
  const centres = north ? [1.84, 4.04, 6.27] : [2.08, 5.11, 7.96]
  function row(y, h, attic) {
    let last = 0
    centres.forEach((x, i) => {
      const half = (i === 1 ? .119 : .087) * w, l = x - half, r = x + half
      panel(f, last, y, l, h, 0, limestone)
      sash(f, l, r, y, h, i === 1, attic)
      last = r
    })
    panel(f, last, y, w, h, 0, limestone)
  }
  let low = podium
  const pitch = (bridge - podium) / 16
  for (let level = 0; level < 16; level++) {
    const y = podium + pitch * level + .49, h = y + 2.16
    panel(f, 0, low, w, y, 0, limestone)
    row(y, h, false)
    low = h
  }
  panel(f, 0, low, w, bridge + 1.19, 0, limestone)
  row(bridge + 1.19, crown - 1.59, true)
  panel(f, 0, crown - 1.59, w, crown, 0, limestone)

  // Long pale court jamb, upper sill, then a short order under the cornice.
  for (const x of [0, w - .64]) {
    f.box(x, podium, -.01, x + .64, bridge, .235, trim)
    f.box(x + .096, podium, .225, x + .544, bridge, .29, limestone)
  }
  for (const [y, height, z, c] of [
    [podium, .18, .45, trim], [bridge - .24, .38, .34, ashlar],
    [bridge + .14, .43, .63, trim], [bridge + .57, .31, .37, limestone],
    [crown - 1.59, .53, .34, ashlar], [crown - 1.06, .37, .51, limestone],
    [crown - .69, .26, .65, trim], [crown - .43, .43, .72, limestone],
  ]) f.box(0, y, -.01, w, y + height, z, c)
  for (const x of [.4, (centres[0] + centres[1]) / 2, (centres[1] + centres[2]) / 2, w - .4]) {
    f.box(x - .24, bridge + .88, -.025, x + .24, crown - 1.59, .28, trim)
    for (const y of [bridge + .89, crown - 1.93])
      f.box(x - .35, y, .02, x + .35, y + .33, .42, limestone)
  }
}

// Unread faces and street base use the shared procedural masonry, not survey bays.
function wall(batch, a, b, top, front) {
  const length = Math.hypot(b[0] - a[0], b[1] - a[1]) * TILE / 4096
  const { code, left, bays } = wallPlan(length, 77, 1, front ? 20 : 0, 21, 1917)
  const vertex = ([x, z], y, u) => batch.vertex(x * TILE / 4096, y, z * TILE / 4096,
    0xede6c9, front ? .88 : .71, code, u)
  batch.quad(vertex(a, -2, left), vertex(b, -2, left + bays), vertex(b, top, left + bays), vertex(a, top, left))
}

export function draw(batch, { ring }) {
  const indices = earcut(ring.flat())
  const vertices = ring.map(([x, z]) => batch.vertex(x * TILE / 4096, 77, z * TILE / 4096, 0xf0e5d8, 1, 5))
  for (const i of indices) batch.indices.push(vertices[i])
  for (let i = 0; i < ring.length; i++) {
    const a = ring[i], b = ring[(i + 1) % ring.length]
    const front = i === 0 || i === 4
    wall(batch, a, b, front ? 17 : 77, front || i === 6 || i === 10)
    if (front) wing(rowFrame(batch, a, b, grade), i === 4)
  }
}
