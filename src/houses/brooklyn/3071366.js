import { rowFrame } from '../../row-frame.js'
import { panel } from '../../kit/panel.js'
import { sashFrame } from '../../kit/sash.js'

// Bushwick–Boerum. x runs west along the three lights; z projects north.
const brick = 0x733f3d, joint = 0x8b5951, plinth = 0x6b6765, iron = 0x4a5053
const stone = 0xc1b6a7, trim = 0xd2c8b6, jointStone = 0x938578, dark = 0x332f30

function pier(f, l, low, r, high) {
  f.box(l, low, -0.355, r, high, 0, brick)
  for (let y = Math.ceil(low * 13) / 13; y < high - 0.015; y += 1 / 13) {
    panel(f, l, y, r, y + 0.013, 0.009, joint)
  }
}

// The transoms read as four groups of four. The long side lights
// instead have a heavier crossbar six rows up, level with the spandrel.
function light(f, l, y, r, h, columns, rows) {
  const { box } = f
  panel(f, l, y, r, h, -0.219, 0x9db4bf, 9.25)
  const w = (r - l) / columns, a = (h - y) / rows
  for (let i = 1; i < columns; i++) {
    const x = l + i * w
    if (columns === 16 && i % 4 === 0) box(x - 0.027, y, -0.23, x + 0.027, h, -0.16, 0x92a5ac)
    else panel(f, x - 0.012, y, x + 0.012, h, -0.204, 0x899fac, 9.25)
  }
  for (let j = 1; j < rows; j++) {
    const t = y + j * a
    if (j === 6) box(l, t - 0.032, -0.23, r, t + 0.032, -0.16, 0x92a5ac)
    else panel(f, l, t - 0.013, r, t + 0.013, -0.192, 0x899fac, 9.25)
  }
  for (const x of [l, r]) box(x - 0.024, y, -0.25, x + 0.024, h, -0.172, iron)
  for (const t of [y, h]) box(l, t - 0.028, -0.24, r, t + 0.028, -0.161, iron)
}

function vent(f, l, y, r, h, z) {
  panel(f, l, y, r, h, z, dark)
  for (let t = y + 0.04; t < h; t += 0.083) panel(f, l, t, r, t + 0.029, z + 0.011, iron)
  for (const x of [l, (l + r) / 2, r]) f.box(x - 0.027, y, z, x + 0.027, h, z + 0.073, jointStone)
  for (const t of [y, (y + h) / 2, h]) f.box(l, t - 0.025, z, r, t + 0.025, z + 0.081, jointStone)
}

function shutter(f) {
  const { box, face } = f
  // Group fine slats at the pitch of the broad reflection bands. Finer
  // folds alias into dark waves across the whole curtain at street scale.
  const fold = (a, z, b, d, color) => face([[4.39, a, z], [8.62, a, z], [8.62, b, d], [4.39, b, d]], color)
  const pitch = 0.125
  for (let i = 0; i < 35; i++) {
    const y = 1.51 + i * pitch
    fold(y, -0.31, y + 0.023, -0.297, 0x707c87)
    panel(f, 4.39, y + 0.023, 8.62, y + 0.097, -0.297, 0x74808b)
    fold(y + 0.097, -0.297, y + pitch, -0.31, 0x7a8692)
  }
  box(4.246, 5.82, -0.331, 8.768, 6.096, -0.052, iron)
  box(4.39, 5.807, -0.091, 8.62, 5.887, -0.032, 0x606e79)
  box(6.386, 5.76, -0.1, 6.614, 5.88, -0.013, jointStone)
  for (const a of [4.236, 8.609]) box(a, 1.42, -0.343, a + 0.16, 6.11, -0.123, iron)
  box(4.137, 1.386, -0.344, 8.863, 1.525, 0.127, plinth)
}

function frontage(f) {
  const { box, length: w } = f
  box(0, -1.41, -0.387, w, 1.406, 0.038, plinth)
  for (const [l, r] of [[0, 1.259], [2.72, 4.236], [8.769, 10.108], [11.803, w]]) {
    pier(f, l, 1.406, r, 10.58)
  }
  for (const [l, r] of [[2.72, 4.236], [8.769, 10.108], [11.803, 12.59]]) {
    box(l, 1.397, -0.023, r, 2.542, 0.044, plinth)
  }
  for (const [l, r, columns] of [[1.259, 2.72, 4], [10.108, 11.803, 5]]) {
    box(l, 1.396, -0.365, r, 1.793, 0.079, plinth)
    vent(f, l, 1.79, r, 3.273, -0.138)
    box(l, 3.251, -0.275, r, 3.524, 0.074, stone)
    box(l, 3.479, -0.244, r, 3.559, 0.113, jointStone)
    light(f, l, 3.559, r, 8.19, columns, 9)
  }
  shutter(f)
  pier(f, 4.236, 6.095, 8.769, 6.578)
  light(f, 4.236, 6.578, 8.769, 8.19, 16, 3)
  box(0.35, 8.474, -0.32, 12.55, 8.968, 0.089, stone)
  box(0.32, 8.81, 0.068, 12.59, 9.017, 0.146, trim)
  for (const [l, r, columns, n] of [[1.259, 2.72, 4, 4], [4.236, 8.769, 16, 12], [10.108, 11.803, 5, 4]]) {
    light(f, l, 8.99, r, 10.58, columns, 3)
    box(l - 0.099, 8.172, -0.31, r + 0.099, 8.502, 0.132, trim)
    for (let i = 1; i < n; i++) {
      const x = l + (r - l) * i / n
      panel(f, x, 8.178, x + 0.012, 8.477, 0.145, jointStone)
    }
  }
  box(6.307, 8.399, 0.043, 6.704, 8.945, 0.187, stone)
  for (const x of [3.399, 9.52]) {
    box(x - 0.249, 4.711, -0.02, x + 0.249, 5.222, 0.364, iron)
    box(x - 0.236, 4.719, 0.35, x + 0.236, 5.211, 0.402, stone)
    for (let i = 0; i < 7; i++) panel(f, x - 0.177, 4.78 + 0.054 * i, x + 0.177, 4.819 + 0.054 * i, 0.416, dark)
    box(x + 0.144, 2.38, 0.029, x + 0.355, 2.906, 0.068, trim)
  }
}

function roundel({ box, face }, x) {
  box(x - 0.527, 11.719, 0.006, x + 0.527, 12.899, 0.071, stone)
  for (const dx of [-0.374, 0.374]) box(x + dx - 0.062, 11.79, 0.052, x + dx + 0.062, 12.892, 0.123, trim)
  box(x - 0.031, 11.798, 0.057, x + 0.031, 12.766, 0.115, jointStone)
  const p = (i, r, z) => [x + r * Math.cos(i * Math.PI / 12), 12.864 + r * Math.sin(i * Math.PI / 12), z]
  for (let i = 0; i < 24; i++) {
    if (i < 12) {
      face([p(i, 0.375, 0.118), p(i, 0.626, 0.118), p(i + 1, 0.626, 0.118), p(i + 1, 0.375, 0.118)], jointStone)
      face([p(i + 0.04, 0.396, 0.132), p(i + 0.04, 0.625, 0.132), p(i + 0.96, 0.625, 0.132), p(i + 0.96, 0.396, 0.132)], trim)
      face([p(i, 0.626, 0.118), p(i + 1, 0.626, 0.118), p(i + 1, 0.626, -0.24), p(i, 0.626, -0.24)], stone)
      face([p(i, 0, -0.24), p(i, 0.626, -0.24), p(i + 1, 0.626, -0.24)], jointStone)
    }
    face([p(i, 0.306, 0.171), p(i, 0.38, 0.137), p(i + 1, 0.38, 0.137), p(i + 1, 0.306, 0.171)], jointStone)
    face([p(i, 0.305, 0.172), p(i + 1, 0.305, 0.172), p(i, 0, 0.204)], stone)
  }
}

function crown(f) {
  const { box, face, length } = f
  pier(f, 0, 10.573, length, 12.956)
  // Shallow peak between the roundels; the long pale tablet is below it.
  for (const [l, a, r, b] of [[0, 13.04, 2.01, 13.04], [2.01, 13.04, 6.5, 13.615],
    [6.5, 13.615, 10.94, 13.04], [10.94, 13.04, length, 13.04]]) {
    for (const z of [0, -0.355]) {
      face([[l, 12.956, z], [r, 12.956, z], [r, b, z], [l, a, z]], brick)
      const s = z ? -0.394 : 0.043
      face([[l, a - 0.112, s], [r, b - 0.112, s], [r, b, s], [l, a, s]], trim)
    }
    face([[l, a, 0.043], [r, b, 0.043], [r, b, -0.394], [l, a, -0.394]], stone)
  }
  box(3.334, 12.186, 0, 9.469, 12.957, 0.063, jointStone)
  for (let i = 0; i < 13; i++) {
    const a = 3.36 + i * 0.468
    box(a, 12.204, 0.04, a + 0.454, 12.926, 0.091, stone)
  }
  box(5.976, 12.166, 0.022, 6.941, 13.031, 0.119, trim)
  face([[5.926, 13.03, 0.132], [6.985, 13.03, 0.132], [6.453, 13.217, 0.132]], stone)
  for (const x of [2.012, 10.943]) roundel(f, x)
  for (const [l, y, r, h, z, color] of [
    [0.21, 10.527, 12.677, 10.976, 0.212, stone], [0.165, 10.945, 12.73, 11.067, 0.29, trim],
    [0.199, 11.065, 12.69, 11.465, 0.216, jointStone], [0.084, 11.459, 12.803, 11.615, 0.516, trim],
    [0.074, 11.612, 12.83, 11.734, 0.573, stone], [0.039, 11.732, 12.865, 11.831, 0.622, trim],
  ]) box(l, y, 0, r, h, z, color)
  for (let i = 0; i < 20; i++) {
    const x = 0.345 + i * 0.626
    box(x, 11.153, 0.179, x + 0.257, 11.472, 0.457, trim)
  }
}

function west(f) {
  const { box } = f
  for (const x of [1.597, 19.26]) {
    box(x - 0.12, 11.902, 0, x + 0.12, 12.19, 0.036, stone)
    panel(f, x - 0.082, 11.94, x + 0.082, 12.155, 0.048, dark)
  }
  for (const x of [4.965, 10.04, 14.837]) box(x - 0.402, 10.929, 0, x + 0.402, 11.118, 0.038, stone)
  // The yard fence crosses both openings in the photo. Cut through the
  // brick to the dark paired panels, keeping only their vertical dividers.
  pier(f, 0, 1.398, f.length, 3.575)
  pier(f, 0, 5.28, f.length, 12.944)
  let start = 0
  for (const x of [12.302, 17.544]) {
    const l = x - 0.93, r = x + 0.93
    pier(f, start, 3.575, l, 5.28)
    box(l - 0.09, 3.461, -0.255, r + 0.09, 3.593, 0.149, stone)
    box(l - 0.09, 5.236, -0.255, r + 0.09, 5.432, 0.112, stone)
    panel(f, l, 3.575, r, 5.28, -0.208, dark)
    sashFrame(f, l, 3.59, r, 5.25, {
      stiles: [0.055, -0.218, -0.136, iron], rails: [0.062, -0.218, -0.127, iron], at: [3.59, 5.188],
    })
    box(x - 0.044, 3.59, -0.213, x + 0.044, 5.25, -0.104, jointStone)
    start = r
  }
  pier(f, start, 3.575, f.length, 5.28)
}

export function draw(batch, { ring }) {
  const f = rowFrame(batch, ring[0], ring[1], -0.68)
  frontage(f)
  crown(f)
  for (let i = 1; i < ring.length; i++) {
    const side = rowFrame(batch, ring[i], ring[(i + 1) % ring.length], -0.68)
    const { box, length: w } = side
    box(0, -1.41, -0.271, w, 1.406, 0.038, plinth)
    box(0, 12.918, -0.387, w, 13.04, 0.053, stone)
    if (i === 1) west(side)
    else pier(side, 0, 1.398, w, 12.944)
  }
  f.face([[0, 11.97, 0], [f.length, 11.97, 0], [12.59, 11.97, -20.538], [-0.652, 11.97, -20.088]], 0x726d66, 5)
  // Four local rises in two depth bands; shape inferred from sparse returns.
  for (const [x, d, y] of [[2.89, 8.54, 13.47], [2.89, 13.54, 13.46], [9.56, 8.54, 13.69], [9.56, 13.54, 13.71]]) {
    f.box(x - 0.72, 11.934, -d - 0.694, x + 0.72, y - 0.224, -d + 0.694, iron)
    f.box(x - 0.78, y - 0.234, -d - 0.727, x + 0.78, y, -d + 0.727, plinth)
  }
}
