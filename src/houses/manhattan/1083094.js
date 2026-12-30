import earcut from 'earcut'
import { TILE } from '../../geo.js'
import { rowFrame } from '../../row-frame.js'

const grout = 0x847c77, granite = 0xccc3b7, highlight = 0xe0d6c7, shadow = 0x716d6a
const panes = 0x435365, steel = 0x332f2e

// Distances east from Broadway and south from the Duane end of that wall.
// Keep the slight skew of the actual Reade lot line in the ground perimeter.
export function draw(batch, spec) {
  const a = spec.ring.at(-1), b = spec.ring[0]
  const dx = b[0] - a[0], dz = b[1] - a[1]
  const { face, box } = rowFrame(batch, a, [a[0] + dz, a[1] - dx], -0.68)
  const unit = TILE / (4096 * Math.hypot(dx, dz))
  const path = spec.ring.map(([x, z]) => [
    ((x - a[0]) * dz - (z - a[1]) * dx) * unit,
    ((x - a[0]) * dx + (z - a[1]) * dz) * unit,
  ])
  const corner = ([x, z], h) => [x, h, z]
  const tris = earcut(path.flat())
  for (let i = 0; i < tris.length; i += 3) {
    face(tris.slice(i, i + 3).map((id) => corner(path[id], 13.04)), 0x958d82)
  }
  path.forEach((p, i) => {
    const q = path[(i + 1) % path.length]
    face([corner(p, -1.4), corner(q, -1.4), corner(q, 13.04), corner(p, 13.04)], 0xada59b)
  })

  const panel = (l, y, r, h, z, color, kind = 0) => {
    face([[l, y, z], [r, y, z], [r, h, z], [l, h, z]], color, kind)
  }
  // One deep paired light, or four on the lower Broadway shoulder. The
  // inner wall is behind the dark frame, not coplanar with the front stones.
  function light(x, head, z, width = 1.78, count = 2, height = 2.31) {
    const l = x - width / 2, r = l + width, y = head - height
    panel(l, y, r, head, z, steel)
    for (let i = 0; i < count; i++) {
      const u = l + i * width / count
      panel(u + 0.056, y + 0.085, u + width / count - 0.056, head - 0.082, z + 0.025, panes, 9.375)
    }
    for (const a of [l, r]) face([[a, y, z], [a, head, z], [a, head, z + 0.17], [a, y, z + 0.17]], shadow)
    face([[l, y, z], [r, y, z], [r, y, z + 0.17], [l, y, z + 0.17]], highlight)
    face([[l, head, z], [r, head, z], [r, head, z + 0.17], [l, head, z + 0.17]], steel)
  }
  const reflect = (x) => 75.4 - x
  const both = (xs) => [...xs, ...xs.map(reflect)]
  const row = (xs, y, z, width) => {
    for (const x of xs) light(x, y, z, width)
  }

  // Five levels on the podium. The photographed upper band steps in on
  // both faces. The clustered rhythm continues past the right crop by reflection.
  box(0.05, 12.98, 7.8, 75.1, 20.53, 53.28, granite)
  box(-0.23, -1.34, 52.72, 75.2, 20.53, 53.31, granite)
  box(1.36, 20.5, 7.86, 74.04, 24.82, 52.4, granite)
  box(-0.38, 20.35, 7.7, 75.33, 20.83, 53.56, highlight)
  for (const d of [1.31, 73.79]) box(d, 24.74, 7.88, d + 0.3, 25.85, 52.71, highlight)
  box(1.61, 24.74, 52.17, 73.79, 25.85, 52.71, highlight)
  // Only the southern end of this return is legible at street level.
  for (const y of [6.35, 10.45, 14.55, 18.65, 23.6]) {
    const x = y > 20 ? 1.33 : -0.04
    for (const z of [38.6, 42.1, 45.6, 49.1]) {
      for (const l of [z - 1.08, z + 0.07]) {
        face([[x, y - 2.3, l], [x, y, l], [x, y, l + 1.01], [x, y - 2.3, l + 1.01]], panes, 9.375)
      }
    }
    box(x - 0.01, y + 0.12, 36.5, x + 0.12, y + 0.22, 52.7, grout)
  }
  const low = both([3, 7.05, 9.13, 11.21, 15.55, 17.63, 19.71, 24.05, 26.13, 28.21, 32.55, 34.63, 36.71])
  for (let i = 0; i < 4; i++) {
    const y = 6.35 + i * 4.1
    row(low, y, 53.34, 1.36)
    for (const h of [y - 2.56, y + 0.22]) panel(-0.2, h, 75.2, h + 0.052, 53.326, grout)
  }
  for (const x of low) {
    panel(x - 0.96, 0.5, x - 0.9, 20.31, 53.32, grout)
    panel(x + 0.91, 0.5, x + 0.97, 20.31, 53.32, grout)
  }
  row(low, 23.6, 52.44, 1.36)
  box(-0.21, -0.2, 53.3, 75.22, 0.75, 53.46, shadow)

  // Laser terraces on Broadway. The other end steps in at the same depths.
  const terraces = [
    [0.5, 7.95, 41.28, 24.78, 57.81],
    [2, 9.55, 40.02, 57.77, 66.14],
    [5, 12.42, 36.7, 66.1, 111.2],
    [8, 14.1, 36.55, 111.17, 119.43],
  ]
  for (const [d, back, z, low, top] of terraces) {
    box(d, low, back, reflect(d), top, z, 0xb6afa9)
    for (const a of [d - 0.08, reflect(d) - 0.27]) {
      box(a, top - 0.34, back, a + 0.35, top + 0.46, z + 0.12, granite)
    }
    box(d + 0.27, top - 0.34, z - 0.24, reflect(d) - 0.27, top + 0.46, z + 0.12, granite)
    for (let y = 26.98; y < top; y += 4.1) {
      if (y < low + 1) continue
      for (const x of both(d < 5 ? [d + 1.86, 7.53] : d === 5 ? [6.86] : [])) {
        const wide = d === 0.5 && (x < 5 || x > 70) && y < 55
        light(x, y, z + 0.03, wide ? 3.18 : 1.54, wide ? 4 : 2)
      }
      // Short return seen at a grazing angle across Broadway.
      for (let a = back + 1.8; a < z - 0.95; a += 3.12) {
        face([[d - 0.04, y - 2.3, a - 0.8], [d - 0.04, y, a - 0.8],
          [d - 0.04, y, a + 0.8], [d - 0.04, y - 2.3, a + 0.8]], panes, 9.375)
      }
    }
  }
  // High shoulders step forward twice before the central bay. Each of
  // the three outer vertical strips turns slightly farther toward the street.
  box(9.5, 24.78, 20, 65.9, 127.88, 45.9, granite)
  box(14.1, 24.77, 20.08, 61.3, 119.48, 47.44, 0xbcb4ac)
  const strips = [[22.8, 48.89], [25.92, 49.55], [29.04, 50.14]]
  for (const [l, z] of strips) {
    box(l, 24.81, 45.8, reflect(l), 122.6, z, 0xb4afa9)
    for (const x of both([l + 0.22])) {
      box(x - 0.32, 24.81, z - 0.1, x + 0.32, 122.75, z + 0.59, highlight)
      box(x - 0.11, 24.81, z + 0.58, x + 0.11, 122.8, z + 0.68, shadow)
    }
  }
  for (let i = 0; i < 25; i++) {
    const y = 26.98 + i * 4.1
    row(both([11.5]), y, 45.94, 1.96)
    if (i < 23) row(both([15.65, 18.61, 21.57]), y, 47.47, 1.73)
    if (i < 24) for (const [l, z] of strips) row(both([l + 1.82]), y, z + 0.03, 1.66)
    for (const d of [9.46, 65.94]) {
      const start = i < 8 ? 42 : i < 10 ? 40.58 : 37.62
      for (let a = start; a < 45.72; a += 2.56) {
        face([[d, y - 2.31, a - 0.75], [d, y, a - 0.75], [d, y, a + 0.75], [d, y - 2.31, a + 0.75]], panes, 9.375)
      }
    }
  }
  box(32.05, 24.8, 49.9, 43.35, 122.8, 50.48, steel)
  for (let i = 0; i < 24; i++) {
    const y = 26.98 + i * 4.1
    panel(32.11, y - 2.36, 43.29, y, 50.54, panes, 9.375)
    box(32.05, y, 50.42, 43.35, y + 1.74, 50.71, highlight)
  }
  for (let i = 0; i <= 9; i++) {
    const x = 32.08 + 1.25 * i
    panel(x - 0.07, 24.7, x + 0.07, 122.8, 50.6, steel)
  }
  box(22.75, 122.72, 45.69, 52.65, 123.84, 50.92, highlight)
  box(24.1, 123.82, 45.7, 51.3, 124.41, 50.37, shadow)

  // The upper envelope is curved across the site, not a flat 145 m slab.
  // End plates and two nested screens stand in for the mixed equipment field.
  box(13.61, 119.4, 15.8, 61.79, 134.39, 43.48, 0xb9b3ac)
  box(19.3, 134.35, 17.7, 56.1, 137.82, 42.1, 0x918b86)
  box(14.32, 134.36, 21.5, 61.08, 141.28, 36.98, shadow)
  function vault(left, right, z, h, radius, rise, color) {
    const point = (x, i) => {
      const t = i * Math.PI / 24
      return [x, h + rise * Math.sin(t), z + radius * Math.cos(t)]
    }
    for (let i = 0; i < 24; i++) {
      face([point(left, i), point(right, i), point(right, i + 1), point(left, i + 1)], color, 0, 1 - i / 90)
      for (const x of [left, right]) face([point(x, i), point(x, i + 1), [x, h, z]], shadow)
    }
  }
  vault(14.33, 61.07, 29.25, 141.28, 7.72, 8.77, 0xb5b6b5)
  vault(0.4, 75, 5.18, 13.04, 3.02, 4.62, 0x8a9196)
}
