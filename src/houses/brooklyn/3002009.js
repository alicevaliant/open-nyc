import earcut from 'earcut'
import { TILE } from '../../geo.js'
import { rowFrame } from '../../row-frame.js'
import { archHead } from '../../kit/arches.js'
import { traceryBar } from '../../kit/rake.js'
import { panel } from '../../kit/panel.js'
import { sashFrame } from '../../kit/sash.js'
import { trimBands } from '../../kit/trim.js'

const stone = 0xd6cec4, pale = 0xebe4d9, joint = 0x9e9186, brick = 0x9a846f
const bronze = 0x352e2e, black = 0x221f23, pane = 0x48434b
const axes = [1.39, 3.44, 5.51, 7.61, 9.71, 11.79, 13.84]

function shell({ box, face }, ring) {
  const [[x0, z0], [x1, z1]] = ring
  const span = Math.hypot(x1 - x0, z1 - z0)
  const u = (x1 - x0) / span, v = (z1 - z0) / span
  const outline = ring.map(([x, z]) => [
    ((x - x0) * u + (z - z0) * v) * TILE / 4096,
    ((x - x0) * v - (z - z0) * u) * TILE / 4096,
  ])
  const p = ([x, d], y) => [x, y, -d]
  const along = ([a, b], [c, e], d) => [a + (c - a) * ((d - b) / (e - b)), d]
  const [left, right, backRight, backLeft, turn] = outline
  // Keep the light court open. Separate roof plates at the three rear steps.
  let y = -1.32
  for (const [d, h] of [[null, 24.645], [23.42, 31.7], [22.34, 38.41], [21.23, 45.75]]) {
    const a = d ? along(right, backRight, d) : backRight
    const b = d ? along(turn, backLeft, d) : backLeft
    const layer = [left, right, a, b, ...outline.slice(4)]
    for (let i = 1; i < layer.length; i++) {
      const c = layer[i], e = layer[(i + 1) % layer.length]
      face([p(c, y), p(e, y), p(e, h), p(c, h)], brick, 0, i % 2 ? 0.8 : 0.94)
    }
    const tris = earcut(layer.flat())
    for (let i = 0; i < tris.length; i += 3) face(tris.slice(i, i + 3).map(j => p(layer[j], h)), 0x706960)
    y = h
  }
  // Height bands, not a reconstruction of the equipment behind the parapets.
  box(3.18, 45.7, -16.86, 15.24, 49.16, -2.15, brick)
  box(0.88, 45.7, -8, 3.24, 49.14, -2.1, brick)
  box(10.55, 49.13, -14.25, 15.15, 52.58, -3.68, brick)
  box(12.57, 52.55, -10.88, 15.11, 55.745, -7.12, 0x958675)
  box(3.98, 45.68, -9.79, 11.15, 54.025, -0.19, 0xb6a698)
  box(2.81, 49.11, -8.78, 12.33, 54.01, -2.46, brick)
  box(3.69, 54, -8.73, 11.71, 58.645, -1.26, 0xaf9b84)
  box(4.55, 58.6, -7.92, 10.97, 60.445, -2.06, brick)
  for (const x of [4.56, 10.29]) box(x, 60.42, -7.69, x + 0.61, 62.425, -2.14, 0xbbab97)
}

// Seven screens with a shared head but three different sill lines. The
// shadow plane closes the slots; the thicker ribs return into that plane.
function screen(f, x, i) {
  const tall = i === 0 || i === 4
  const bottom = tall ? 2.74 : i >= 5 ? 6 : 7.53
  const top = 9.78, flip = i === 1 || i === 4 || i === 6 ? -1 : 1
  panel(f, x - 0.36, bottom, x + 0.36, top, 0.088, black)
  sashFrame(f, x - 0.48, bottom, x + 0.48, top, { stiles: [0.12, 0.056, 0.191, stone] })
  trimBands(f, x, x, [
    [top, top + 0.23, 0.49, 0.077, 0.229, stone],
    [top + 0.216, top + 0.44, 0.27, 0.076, 0.216, joint],
  ])
  const reveal = { back: 0.088, shade: joint }
  function rib(a, b, c, d, w, z = 0.148) {
    traceryBar(f, [x + flip * a, b], [x + flip * c, d], w, z,
      z > 0.18 ? pale : stone, w >= 0.08 ? reveal : undefined)
  }
  function hook(cx, y, radius) {
    archHead(f, { x: x + flip * cx, spring: y, radius, segments: 6 }, arc => {
      arc.band(0, 0.125, 0, 0.204, joint)
      arc.band(0, 0.204, 0.09, 0.204, pale)
    })
  }
  // Each pleat rises to a ridge. Alternate long points and short valleys
  // for the star foot, but keep a circular edge on the fans.
  function pleats(cx, y, radius, start, end, count, star = false) {
    const center = [x + flip * cx, y, 0.265]
    function rim(k, r, z) {
      const angle = start + (end - start) * k / count
      return [center[0] + flip * r * Math.cos(angle), y + r * Math.sin(angle), z]
    }
    const valley = star ? radius * 0.57 : radius
    const back = p => [p[0], p[1], 0.14]
    for (let j = 0; j < count; j++) {
      const a = rim(j, valley, 0.209), b = rim(j + 1, valley, 0.209)
      const peak = rim(j + 0.5, radius, 0.256)
      f.face([center, a, peak], pale)
      f.face([center, peak, b], joint)
      // Return the outer facets and the two cut ends into the ribs.
      for (const [u, v] of [[a, peak], [peak, b]]) f.face([u, v, back(v), back(u)], joint)
      if (!star && j === 0) f.face([center, a, back(a), back(center)], stone)
      if (!star && j === count - 1) f.face([b, center, back(center), back(b)], stone)
    }
  }
  // The short central fan and hooked stem repeat lower on the tall pair.
  function plume(y) {
    for (const a of [-0.21, -0.03, 0.19]) rib(a, y - 1.68, a, y + 0.28, 0.085)
    rib(-0.36, y - 0.08, 0.36, y - 0.08, 0.096, 0.17)
    rib(0.1, y - 0.07, 0.34, y - 0.44, 0.121, 0.18)
    rib(-0.35, y - 0.77, -0.025, y - 0.53, 0.102, 0.18)
    for (let j = 1; j <= 5; j++) rib(0, y - j * 0.14, 0.21, y - j * 0.14, 0.054, 0.17)
    rib(-0.36, y - 1.21, 0.36, y - 1.21, 0.08, 0.17)
    rib(0.08, y - 1.68, 0.08, y - 1.19, 0.109, 0.193)
    rib(0.28, y - 1.25, 0.28, y - 1.17, 0.09, 0.19)
    hook(0.18, y - 1.19, 0.054)
    rib(0.17, y - 1.65, 0.36, y - 1.32, 0.072, 0.18)
    pleats(-0.02, y, 0.42, 0.56, 2.56, 7)
  }
  if (i === 2) return plume(9.22)

  // Six diagonal crests, mirrored about the paired openings. Leave a
  // triangular void below the diagonal rather than continuing a grid.
  for (const a of [-0.24, 0.015, 0.2]) rib(a, 8.2, a, 9.41, 0.088)
  for (let j = 0; j < 5; j++) rib(0.16, 8.35 + j * 0.18, 0.36, 8.35 + j * 0.18, 0.062, 0.17)
  rib(-0.36, 8.22, 0.36, 8.22, 0.083, 0.17)
  rib(-0.36, 8.08, 0.18, 8.08, 0.06, 0.17)
  rib(-0.36, 7.97, -0.1, 7.97, 0.059, 0.17)
  rib(-0.09, 7.8, -0.09, 8.21, 0.07)
  rib(0.03, 7.64, 0.03, 8.2, 0.095)
  rib(0.21, 7.8, 0.21, 8.2, 0.07)
  rib(-0.31, 9.5, 0.11, 9.17, 0.166, 0.186)
  rib(-0.31, 9.28, -0.08, 9.1, 0.142, 0.177)
  rib(-0.3, 8.22, 0.31, 9.42, 0.17, 0.227)
  rib(-0.33, 8.56, 0.06, 9.29, 0.075, 0.193)
  rib(0.01, 9.78, 0.01, 9.28, 0.25, 0.16)
  hook(0.085, 9.53, 0.07)
  hook(-0.19, 7.64, 0.13)
  rib(-0.36, 7.61, 0.046, 7.61, 0.085, 0.17)
  const short = bottom > 7
  pleats(0.04, 7.6, 0.336, short ? 0 : -2.46, 1.57, short ? 4 : 9)
  if (short) return

  for (const a of [-0.3, -0.132, 0.244]) rib(a, 6, a, 7.35, 0.084)
  rib(-0.36, 7.02, 0.09, 7.02, 0.069, 0.16)
  rib(0.14, 6.8, 0.36, 7.12, 0.095, 0.18)
  rib(0.045, 6, 0.045, 7.6, 0.13, 0.198)
  hook(-0.26, 6.75, 0.059)
  rib(-0.36, 6.71, 0.36, 6.71, 0.09, 0.17)
  for (let j = 1; j <= 4; j++) rib(-0.26, 6.72 - j * 0.15, -0.16, 6.72 - j * 0.15, 0.07, 0.17)
  if (!tall) return
  plume(5.7)
  rib(0.075, bottom, 0.075, 4.21, 0.113, 0.18)
  rib(-0.19, 3.42, -0.19, 4.02, 0.077)
  hook(-0.18, 3.92, 0.128)
  rib(-0.36, 3.89, 0.05, 3.89, 0.088, 0.17)
  rib(-0.3, 3.22, 0.057, 3.67, 0.083, 0.18)
  for (const y of [3.48, 3.79]) rib(0.106, y, 0.36, y + 0.36, 0.081, 0.17)
  rib(-0.36, 3.76, 0.036, 3.76, 0.065, 0.17)
  rib(-0.36, 2.97, 0.115, 3.11, 0.131, 0.186)
  rib(0.28, bottom, 0.17, 3.18, 0.085, 0.16)
  pleats(0.044, 3.19, 0.347, -Math.PI / 8, Math.PI * 15 / 8, 8, true)
}

function openings(f, l, r, h, z) {
  const { face } = f
  for (const x of [l, r]) face([[x, -1.32, z], [x, -1.32, 0.08], [x, h, 0.08], [x, h, z]], joint)
  face([[l, h, z], [r, h, z], [r, h, 0.08], [l, h, 0.08]], 0x857c70)
}

function ground(f) {
  const { box, length: w } = f
  // Frames sit within two openings of unequal height, leaving the stone
  // screens just above the lintels. The shop fascia is not included.
  openings(f, 3.59, 7.43, 7.13, -0.42)
  panel(f, 3.59, -1.32, 7.43, 7.13, -0.42, bronze)
  for (let i = 0; i < 4; i++) {
    const x = 3.64 + i * 0.925
    for (const [y, h] of [[0.12, 2.86], [2.98, 6.78]]) panel(f, x + 0.036, y, x + 0.89, h, -0.376, pane, 9.375)
    if (i > 0) box(x - 0.031, 0, -0.41, x + 0.031, 7.13, -0.23, black)
  }
  box(3.59, 2.85, -0.42, 7.43, 2.99, -0.25, black)
  box(3.59, 6.77, -0.42, 7.43, 6.94, -0.24, black)
  openings(f, 11.16, 14.58, 5.32, -0.6)
  panel(f, 11.16, -1.32, 14.58, 5.32, -0.6, black)
  for (const [a, b] of [[11.16, 12], [13.74, 14.58]]) box(a, -1.32, -0.58, b, 5.32, -0.067, 0x302c2f)
  box(11.16, 3.41, -0.59, 14.58, 5.32, -0.06, 0x302c2f)
  for (const x of [11.46, 14.05]) box(x, -1.32, -0.1, x + 0.23, 4.85, -0.015, pale)
  box(11.46, 4.62, -0.043, 14.28, 4.85, -0.011, pale)
  for (const x of [12, 12.87]) panel(f, x + 0.045, 0.08, x + 0.825, 2.62, -0.561, 0x3b3737, 9.375)
  box(12.84, 0, -0.59, 12.9, 2.72, -0.465, bronze)
  for (const [a, b, y] of [[0, 3.59, -1.32], [3.59, 7.43, 7.13], [7.43, 11.16, -1.32],
    [11.16, 14.58, 5.32], [14.58, w, -1.32]]) {
    panel(f, a, y, b, 9.81, 0, joint)
    for (let j = 0; j < 19; j++) {
      const top = 9.81 - j * 0.594, lo = Math.max(y, top - 0.579)
      if (lo < top) panel(f, a, lo, b, top, 0.028, j % 3 ? stone : 0xd1c9c0)
    }
  }
  for (const x of [axes[0], axes[4]]) box(x - 0.7, -1.32, -0.02, x + 0.7, 2.74, 0.122, bronze)
  box(11.13, 5.32, -0.09, 14.67, 6, 0.19, stone)
  axes.forEach((x, i) => screen(f, x, i))
}

function pier(f, x, y) {
  const { box, face } = f
  box(x - 0.33, y, -0.06, x + 0.33, 10.66, 0.292, joint)
  for (let h = 10.66; h > y; h -= 0.592) {
    const lo = Math.max(y, h - 0.576)
    if (lo >= h) continue
    panel(f, x - 0.297, lo, x + 0.297, h, 0.338, stone)
    for (const u of [-1, 1]) {
      const a = x + 0.297 * u, b = x + 0.353 * u
      face([[a, lo, 0.338], [b, lo, 0.205], [b, h, 0.205], [a, h, 0.338]], u > 0 ? joint : pale)
    }
  }
  box(x - 0.318, 10.63, -0.04, x + 0.318, 12.45, 0.23, stone)
  for (const top of [11.08, 11.73, 12.38]) {
    panel(f, x - 0.28, top - 0.242, x + 0.28, top, 0.259, brick)
    for (const i of [-1, 1]) panel(f, x - 0.018 + i * 0.089, top - 0.222, x + 0.018 + i * 0.089, top, 0.276, stone)
  }
  box(x - 0.29, 12.42, -0.045, x + 0.29, 45.86, 0.19, 0xc5b298)
}

function upper(f) {
  const { box, length: w } = f
  panel(f, 0, 9.81, w, 45.75, 0, brick)
  for (const [x, y] of [[0.38, -1.32], [2.36, -1.32], [4.47, 7.04], [6.55, 7.04],
    [8.66, -1.32], [10.77, -1.32], [12.84, 6], [14.96, -1.32]]) pier(f, x, y)
  // Only the first sash and the foot of its patterned spandrel are in frame.
  // Continue the seven vertical channels up to the shoulder as an inference.
  for (const x of axes) {
    for (let j = 0; j < 11; j++) {
      const y = 9.81 + j * 3.353, h = y + 1.89
      panel(f, x - 0.56, y, x + 0.56, h, 0.051, bronze)
      for (const [b, t] of [[y + 0.07, y + 0.73], [y + 0.81, h - 0.08]]) {
        panel(f, x - 0.499, b, x + 0.499, t, 0.073, 0x45434c, 9.375)
      }
      box(x - 0.59, h, 0.008, x + 0.59, h + 0.13, 0.156, joint)
      if (j === 10) continue
      panel(f, x - 0.55, h + 0.14, x + 0.55, h + 1.42, 0.037, 0x706359)
      for (let k = -2; k <= 2; k++) {
        const c = x + 0.21 * k
        panel(f, c - 0.087, h + 0.15 + Math.abs(k) * 0.08, c + 0.087, h + 1.38, 0.078, brick)
      }
    }
  }
  box(0, 45.42, -0.25, w, 45.79, 0.099, 0xb4a288)
}

export function draw(batch, { ring }) {
  const f = rowFrame(batch, ring[0], ring[1], -0.68)
  shell(f, ring)
  ground(f)
  upper(f)
}
