import { lettering } from '../../lettering.js'
import { rowFrame } from '../../row-frame.js'
import { bars } from '../../kit/bars.js'
import { trimBands } from '../../kit/trim.js'

// The front chord follows Milton rather than the little notch at the canopy.
function shell(batch, ring, f) {
  const grade = -0.725
  for (let i = 3; i < ring.length; i++) {
    const side = rowFrame(batch, ring[i], ring[(i + 1) % ring.length], grade)
    const h = i >= 5 && i <= 7 ? 9.02 : 9.11
    side.box(0, -1, -0.23, side.length, h, 0, wall)
    side.box(-0.04, h - 0.23, -0.26, side.length + 0.04, h + 0.04, 0.09, trim)
  }
  // Four shallow inward falls, with a separate near-level rear extension.
  const corners = [[0, 9.11, 0], [f.length, 9.11, 0], [14.989, 9.11, -14.091], [-0.056, 9.11, -14.147]]
  for (let i = 0; i < 4; i++) {
    f.face([corners[i], corners[(i + 1) % 4], [7.3, 8.635, -7.05]], roof, 5)
  }
  f.face([[3.593, 9.02, -14.04], [10.891, 9.02, -14.04], [11.115, 9.02, -19.592], [3.817, 9.02, -19.592]], roof, 5)
  f.box(3.62, 8.59, -14.159, 10.89, 9.11, -14.058, wall)
  // Sparse clusters above the perimeter are simplified to capped stacks.
  for (const [x, d, h] of [[0.5, 3.36, 10.35], [14.24, 3.38, 10.32], [0.47, 11.08, 10.44],
    [14.32, 11.39, 10.3], [7.14, 19.2, 10.35]]) {
    f.box(x - 0.31, 8.7, -d - 0.38, x + 0.31, h - 0.09, -d + 0.38, brick)
    f.box(x - 0.37, h - 0.09, -d - 0.43, x + 0.37, h, -d + 0.43, trim)
  }
}

const wall = 0x954d3f, joint = 0xae6c5a, brick = 0x753e34, roof = 0x68615a
const trim = 0xe6ded0, shade = 0xbdb7ac, light = 0xf7f2df, copper = 0x598a83
const glass = 0x35414b, oak = 0x40251e, iron = 0x29292b

function wallBay(f, l, r, z, x, center) {
  const { box, face } = f
  const base = center ? 0.8 : 1.08
  const left = x - 1.12, right = x + 1.12
  function masonry(a, b, y, h) {
    box(a, y, -0.24, b, h, z, wall)
    for (let i = Math.ceil(y * 6); i / 6 + 0.012 < h; i++) {
      const t = i / 6, d = z + 0.009
      face([[a, t, d], [b, t, d], [b, t + 0.012, d], [a, t + 0.012, d]], joint)
    }
  }
  masonry(l, left, 0.74, 8.74)
  masonry(right, r, 0.74, 8.74)
  masonry(left, right, 4.05, 5.44)
  masonry(left, right, 7.37, 8.74)
  box(l, -0.9, -0.34, r, 0.74, z, brick)
  box(l, 0.68, -0.23, r, base, z + 0.12, shade)
  box(left, base, -0.36, right, 7.42, -0.21, brick)
  if (center) {
    box(left, base, z - 0.22, right, 4.05, z - 0.17, oak)
    for (const a of [x - 0.53, x + 0.53]) {
      for (const y of [1.01, 1.97]) {
        box(a - 0.394, y, z - 0.18, a + 0.394, y + 0.78, z - 0.13, 0x693d2d)
        box(a - 0.33, y + 0.058, z - 0.14, a + 0.33, y + 0.72, z - 0.109, oak)
      }
      box(a - 0.47, 3, z - 0.18, a + 0.47, 3.9, z - 0.14, glass, 9.375)
    }
    for (const a of [left, x - 0.04, right - 0.08]) box(a, base, z - 0.17, a + 0.08, 4.01, z - 0.04, iron)
  } else {
    pair(f, x, base, 4.05, z + 0.25, 1.12)
    box(x - 1.45, 0.83, z, x + 1.45, base, z + 0.53, trim)
    for (const a of [x - 1.42, x + 1.12]) box(a, 1, z - 0.07, a + 0.3, 4.18, z + 0.42, shade)
    trimBands(f, x, x, [
      [4.05, 4.44, 1.52, z - 0.06, z + 0.48, trim],
      [4.44, 4.56, 1.61, z - 0.06, z + 0.58, shade],
      [4.56, 4.64, 1.64, z - 0.06, z + 0.62, copper],
    ])
    bars(f, { x, count: 9, pitch: 0.32, first: -4 }, [
      [0.06, 4.29, 4.44, z + 0.45, z + 0.56, light],
    ])
  }
  pair(f, x, 5.44, 7.37, z - 0.11, 0.87)
  for (const a of [left, x + 0.87]) box(a, 5.35, z - 0.18, a + 0.25, 7.46, z + 0.074, center ? light : shade)
  box(left - 0.04, 5.27, z - 0.14, right + 0.04, 5.44, z + 0.19, trim)
  box(left - 0.04, 7.37, z - 0.11, right + 0.04, 7.72, z + 0.13, trim)
  box(left - 0.1, 7.72, z - 0.12, right + 0.1, 7.83, z + 0.21, light)
  for (const a of [x - 0.92, x, x + 0.92]) box(a - 0.08, 5.12, z, a + 0.08, 5.27, z + 0.149, shade)

  trimBands(f, l, r, [
    [8.51, 8.61, 0, -0.28, z + 0.18, trim],
    [8.61, 8.99, 0, -0.28, z + 0.1, shade],
    [8.99, 9.11, 0, -0.28, z + 0.54, trim],
    [9.11, 9.19, 0.035, -0.25, z + 0.58, light],
  ])
  bars(f, { x: l, count: 11, span: r - l, first: 0.5 }, [
    [0.061, 8.69, 8.99, z + 0.06, z + 0.27, trim],
    [0.093, 8.86, 8.99, z + 0.22, z + 0.436, light],
  ])
}

function pair({ box }, x, y, h, z, r) {
  box(x - r, y, z - 0.31, x + r, h, z, glass, 9.375)
  for (const a of [x - r, x - 0.065, x + r - 0.13]) box(a, y, z, a + 0.13, h, z + 0.11, trim)
  for (const t of [y, (y + h) / 2, h - 0.06]) box(x - r, t, z, x + r, t + 0.06, z + 0.065, shade)
}

function porch(f) {
  const { box, face } = f
  const x = 7.23
  box(4.96, -0.8, 0.3, 9.5, 0.8, 2.4, shade)
  for (let i = 1; i <= 4; i++) {
    const d = 2.4 + i * 0.31, h = 0.8 - 0.16 * i
    box(4.92, -0.5, d - 0.31, 9.54, h, d, 0x9a8b7f)
    box(4.9, h - 0.05, d - 0.31, 9.56, h, d + 0.035, trim)
  }
  for (const a of [5.36, 9.1]) {
    for (const d of [0.84, 2]) {
      for (const [y, h, r] of [[0.8, 0.96, 0.266], [0.96, 3.77, 0.174], [3.77, 3.9, 0.21], [3.9, 4.04, 0.3]]) {
        box(a - r, y, d - r, a + r, h, d + r, trim)
      }
      for (const offset of [-0.12, 0.12]) box(a + offset - 0.023, 0.96, d + 0.16, a + offset + 0.023, 3.77, d + 0.19, light)
    }
  }
  box(5, 4.04, 0.3, 9.46, 4.38, 2.31, trim)
  box(4.85, 4.38, 0.28, 9.61, 4.51, 2.44, light)
  lettering(f, 'Greenpoint Reformed Church', x, 4.13, 2.32, 2.55, 0.146, oak, 0.84, 0)
  box(x - 0.026, 3.65, 1.33, x + 0.026, 4.04, 1.38, iron)
  box(x - 0.087, 3.43, 1.26, x + 0.087, 3.75, 1.44, 0xeebb65)
  face([[4.79, 4.51, 2.31], [x, 5.12, 2.31], [9.67, 4.51, 2.31]], shade)
  for (const sign of [-1, 1]) {
    const a = x + sign * 2.44
    face([[a, 4.51, 0.4], [x, 5.12, 0.4], [x, 5.12, 2.52], [a, 4.51, 2.52]], copper, 5)
    face([[a, 4.51, 2.52], [x, 5.12, 2.52], [x, 5, 2.52], [a, 4.39, 2.52]], light)
    for (let i = 1; i < 7; i++) {
      const b = x + sign * i * 0.32, h = 5.03 - 0.08 * i
      box(b - 0.05, h - 0.105, 2.29, b + 0.05, h, 2.42, trim)
    }
  }
}

export function draw(batch, { ring }) {
  const f = rowFrame(batch, ring[0], ring[3], -0.725)
  shell(batch, ring, f)
  wallBay(f, 0, 4.87, 0, 2.44, false)
  wallBay(f, 4.87, 9.73, 0.49, 7.31, true)
  wallBay(f, 9.73, f.length, 0, 11.8, false)
  porch(f)
}
