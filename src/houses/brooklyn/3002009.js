import earcut from 'earcut'
import { TILE } from '../../geo.js'
import { rowFrame } from '../../row-frame.js'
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

// Seven screens with a shared head but three different sill lines. Raised
// bands over a shadow recess stand in for the open stonework.
function screen(f, x, i) {
  const { face } = f
  const tall = i === 0 || i === 4
  const bottom = tall ? 2.74 : i >= 5 ? 6 : 7.53
  const top = 9.78, flip = i === 1 || i === 4 || i === 6 ? -1 : 1
  const width = 0.4, l = x - width, r = x + width
  panel(f, l, bottom, r, top, 0.088, black)
  sashFrame(f, l - 0.08, bottom, r + 0.08, top, { stiles: [0.08, 0.056, 0.191, stone] })
  trimBands(f, x, x, [
    [top, top + 0.23, 0.49, 0.077, 0.229, stone],
    [top + 0.216, top + 0.44, 0.27, 0.076, 0.216, joint],
  ])
  const strip = (a, b, c, d, w, z = 0.184, tint = pale) => {
    const k = 0.5 * w / Math.hypot(c - a, d - b)
    const dx = k * (d - b), dy = k * (a - c)
    const pt = (s, y) => [x + flip * s, y, z]
    face([pt(a - dx, b - dy), pt(c - dx, d - dy), pt(c + dx, d + dy), pt(a + dx, b + dy)], tint)
  }
  const fan = (cx, cy, radius, start, end, rays) => {
    const pt = (a) => [cx + radius * Math.cos(a), cy + radius * Math.sin(a)]
    for (let j = 0; j < 12; j++) {
      const a = pt(start + j * (end - start) / 12), b = pt(start + (j + 1) * (end - start) / 12)
      strip(...a, ...b, 0.065, 0.214)
      if (rays && j % 2 === 0) strip(cx, cy, ...a, 0.046, 0.196, stone)
    }
  }
  for (const a of [-0.29, -0.08, 0.09, 0.31]) strip(a, bottom, a, top - 0.24, 0.055, 0.14, stone)
  for (let h = bottom + 0.17; h < top; h += 0.43) strip(-0.4, h, 0.4, h, 0.043, 0.164, stone)
  if (i !== 2) {
    strip(-0.35, 8.41, 0.3, 9.56, 0.13)
    strip(-0.36, 8.67, 0.19, 9.65, 0.05)
    strip(-0.36, 9.57, 0.24, 9.19, 0.12, 0.2)
    fan(0.08, 9.55, 0.16, 0.2, 3.4, false)
    fan(-0.14, 7.49, 0.235, 0, Math.PI, false)
    fan(0.04, 7.47, 0.343, i > 0 && i < 4 ? 0.26 : -1.63, 1.55, true)
  } else {
    fan(0, 9.36, 0.35, 0.18, 2.96, true)
    strip(-0.32, 8.27, 0.16, 8.88, 0.08)
    fan(0.09, 7.93, 0.22, 0, Math.PI, false)
  }
  if (!tall) return
  for (const a of [-0.27, 0.13]) strip(a, bottom, a, 7.38, 0.076, 0.201)
  fan(0, 5.83, 0.353, 0.26, 2.86, true)
  fan(0.11, 4.52, 0.205, 0, Math.PI, false)
  strip(-0.31, 3.25, 0.34, 4.65, 0.082)
  for (let j = 0; j < 8; j++) {
    const a = Math.PI * j / 4
    strip(0, 3.08, 0.32 * Math.cos(a), 3.08 + 0.32 * Math.sin(a), 0.066, 0.219)
  }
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
