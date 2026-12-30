import earcut from 'earcut'
import { TILE } from '../../geo.js'
import { rowFrame } from '../../row-frame.js'

function shell(f, { ring, fit }) {
  const { face, box, length: w } = f
  const [a, b] = ring
  const u = (b[0] - a[0]) * TILE / (4096 * w)
  const v = (b[1] - a[1]) * TILE / (4096 * w)
  const plan = ring.map(([x, z]) => [
    ((x - a[0]) * u + (z - a[1]) * v) * TILE / 4096,
    ((z - a[1]) * u - (x - a[0]) * v) * TILE / 4096,
  ])
  const top = fit.roof
  const at = (i, h) => [plan[i][0], h, plan[i][1]]
  const ids = earcut(plan.flat())
  for (let i = 0; i < ids.length; i += 3) {
    face(ids.slice(i, i + 3).map((j) => at(j, top)), 0x88857e, 5)
  }
  for (let i = 2; i < plan.length; i++) {
    const j = (i + 1) % plan.length
    face([at(i, -0.5), at(j, -0.5), at(j, top), at(i, top)], side, 0, i % 2 ? 0.83 : 0.94)
  }
  for (const [l, r, start, end, h] of fit.steps) {
    box(l, 49.8, -end, r, h, -start, 0x918c82)
  }
  // Step back from both streets, leaving clear the two mapped wells.
  const cap = fit.penthouse
  const roof = (i, h) => [cap[i][0], h, -cap[i][1]]
  const tris = earcut(cap.flat())
  for (let i = 0; i < tris.length; i += 3) {
    face(tris.slice(i, i + 3).map((j) => roof(j, 49.85)), 0x8d8882, 5)
  }
  for (let i = 0; i < cap.length; i++) {
    const j = (i + 1) % cap.length
    face([roof(i, top), roof(j, top), roof(j, 49.85), roof(i, 49.85)], stone, 0, i % 2 ? 0.8 : 0.94)
  }
}

const side = 0x80695c, stone = 0xc6b49e, brick = 0x8a7871
const trim = 0xe0d0bb, bronze = 0x473a33, joint = 0x807364, shade = 0x5c5148

// At the corner the two orders meet on the same belts. Only the first
// four bays of East 93rd appear in the source; continue the masonry alone.
function elevation(f, axes, rows, avenue) {
  const { face, length: w } = f
  const panel = (l, y, r, h, z, color, kind = 0) =>
    face([[l, y, z], [r, y, z], [r, h, z], [l, h, z]], color, kind)
  function lip(l, b, r, t, z, color) {
    panel(l, b, r, t, z, color)
    for (const y of [b, t]) {
      face([[l, y, 0], [r, y, 0], [r, y, z], [l, y, z]], color, 0, y === b ? 0.64 : 1.1)
    }
    for (const x of [l, r]) {
      face([[x, b, 0], [x, t, 0], [x, t, z], [x, b, z]], color, 0, 0.87)
    }
  }
  const band = (y, t, depth, color) => lip(0, y, w, t, depth, color)
  // A sidewalk shed hides the actual entrance. Stop at the visible masonry;
  // do not infer an entrance or repeat the upper sash through this level.
  panel(0, -0.5, w, 5, 0, stone)
  band(0.04, 0.54, 0.085, joint)
  for (let i = 1; i < 8; i++) panel(0, i * 0.6, w, i * 0.6 + 0.035, 0.01, joint)
  const zones = [5, 7.76, 10.92, 14.38, 17.76, 20.94, 24.13, 27.35, 30.53,
    33.72, 36.98, 40.08, 43.41, 46.37]
  rows.forEach((y, i) => {
    const attic = i === 12, radius = attic ? 0.52 : i === 3 ? 0.7 : 0.576
    const half = attic ? 0.38 : i === 3 ? 1.12 : i === 11 ? 0.78 : 0.981
    const b = y - half, t = y + half, z = attic ? -0.156 : -0.217
    const wall = i < 2 || attic ? stone : brick
    panel(0, zones[i], w, b, 0, wall)
    panel(0, t, w, zones[i + 1], 0, wall)
    let left = 0
    axes.forEach((x, col) => {
      const l = x - radius, r = x + radius
      panel(left, b, l, t, 0, wall)
      left = r
      for (const u of [l, r]) face([[u, b, 0], [u, t, 0], [u, t, z], [u, b, z]], joint)
      face([[l, b, 0], [r, b, 0], [r, b, z], [l, b, z]], stone)
      face([[l, t, 0], [r, t, 0], [r, t, z], [l, t, z]], shade)
      panel(l, b, r, t, z, bronze)
      if (attic) {
        panel(l + 0.06, b + 0.06, r - 0.06, t - 0.06, z + 0.017, 0x243239)
        for (const u of [x - 0.285, x, x + 0.285]) {
          face([[u - 0.116, t + 0.66, 0.026], [u, t + 0.47, 0.105],
            [u + 0.116, t + 0.66, 0.026], [u, t + 0.85, 0.105]], joint)
        }
        return
      }
      const sash = i === 1 || i === 2 || i === 10 || (i === 9 && col >= 11 && col <= 14)
      const tint = i === 0 ? 0x353436 : i === 10 ? 0x7892a4 : i === 3 ? 0x628097 : 0x536879
      panel(l + 0.075, b + 0.05, r - 0.075, t - 0.1, z + 0.014, tint, 9.375)
      panel(l, y + 0.025, r, y + 0.102, z + 0.03, sash ? trim : bronze)
      if (sash) {
        for (const a of [x - 0.184, x + 0.184]) panel(a - 0.019, b, a + 0.019, t, z + 0.04, trim)
        panel(l, y + 0.49, r, y + 0.53, z + 0.048, trim)
      }
      panel(l - 0.08, b - 0.084, r + 0.08, b, 0.043, stone)
      if ([0, 3, 10].includes(i)) {
        for (const u of [l - 0.075, r + 0.075]) panel(u - 0.069, b, u + 0.069, t + 0.09, 0.064, trim)
        lip(l - 0.203, t, r + 0.203, t + 0.158, 0.208, i === 0 ? joint : stone)
        panel(l - 0.06, t + 0.158, r + 0.06, t + 0.435, 0.036, joint)
      }
      if (i === 4 || i === 6 || i === 8) panel(l + 0.134, b - 0.51, r - 0.134, b - 0.2, 0.015, shade)
    })
    panel(left, b, w, t, 0, wall)
  })
  // Long and short stones at the corner, split by the string courses.
  const right = avenue
  for (let i = 0; i < 70; i++) {
    const y = i * 0.6, span = i % 2 ? 0.93 : 1.113
    const l = right ? w - span : 0, r = right ? w : span
    panel(l, y, r, y + 0.582, 0.08, i % 2 ? stone : trim)
    face([[l, y, 0], [l, y, 0.08], [l, y + 0.582, 0.08], [l, y + 0.582, 0]], joint)
    face([[r, y, 0], [r, y, 0.08], [r, y + 0.582, 0.08], [r, y + 0.582, 0]], joint)
  }
  band(10.84, 11.03, 0.128, trim)
  band(14.02, 14.28, 0.24, joint)
  band(14.28, 14.52, 0.392, stone)
  band(36.69, 36.84, 0.134, stone)
  band(36.89, 37.04, 0.218, trim)
  band(42.55, 42.78, 0.258, bronze)
  band(42.78, 43.22, 0.34, joint)
  const n = Math.round(w / 0.968)
  for (let i = 0; i < n; i++) {
    const x = (i + 0.5) * w / n
    lip(x - 0.115, 42.83, x + 0.115, 43.2, 0.675, stone)
  }
  band(43.22, 43.42, 0.779, trim)
  band(46.04, 46.18, 0.128, trim)
  f.box(0, 46.37, -0.38, w, 47.14, 0, stone)
  f.box(0, 47.14, -0.42, w, 47.3, 0.13, trim)
}

export function draw(batch, spec) {
  const { ring, fit } = spec
  const fifth = rowFrame(batch, ring[0], ring[1], -0.68)
  const east = rowFrame(batch, ring[1], ring[2], -0.68)
  shell(fifth, spec)
  elevation(fifth, fit.bays, fit.rows, true)
  elevation(east, fit.sideBays, fit.rows, false)
}
