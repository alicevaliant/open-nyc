import { rowFrame } from '../../row-frame.js'
import { TILE } from '../../geo.js'
import earcut from 'earcut'

// 15 Thompson Street. Work in the long wall's frame: x towards Canal,
// d inward. The narrower end turns the glazing around a concrete corner.
const concrete = 0xbab6ad, bright = 0xd4d1c7, seam = 0x817e77, shade = 0x575854
const blue = 0x506878, aqua = 0x86a5a9, steel = 0x354350, dark = 0x293c49
const left = 6.23, right = 34.47, front = 0.16, back = 12

function elevation(f, x, d, u, v) {
  const face = (points, ...material) => f.face(
    points.map(([a, y, z]) => [x + u * a + v * z, y, -d - v * a + u * z]), ...material,
  )
  const strip = (l, y, r, h, z, ...material) => face(
    [[l, y, z], [r, y, z], [r, h, z], [l, h, z]], ...material,
  )
  return { face, strip }
}

function ribbons({ face, strip }, end, observed) {
  const width = end ? back - front : right - left, n = end ? 10 : 24
  const step = width / n
  const band = end ? bright : 0xa39f96
  const frame = end ? seam : dark
  for (let i = 0; i < 15; i++) {
    const y = i === 14 ? 65.21 : 18.78 + 3.35 * i
    const h = i === 14 ? 66.32 : y + 2.13
    const top = i === 14 ? 67.08 : i === 13 ? 65.21 : y + 3.35
    strip(0, h, width, top, 0.078, band)
    face([[0, h, 0], [0, h, 0.08], [width, h, 0.08], [width, h, 0]], shade)
    face([[0, top, 0], [0, top, 0.08], [width, top, 0.08], [width, top, 0]], bright)
    for (const a of [0, width]) {
      face([[a, h, 0], [a, top, 0], [a, top, 0.078], [a, h, 0.078]], band)
    }
    if (observed) {
      for (let a = h + 0.16; a < top - 0.03; a += 0.16) strip(0, a, width, a + 0.018, 0.088, seam)
    }
    for (let j = 0; j < n; j++) {
      const l = j * step
      const pale = end && j >= 3 && j < 7
      strip(l, y, l + step, h, 0, pale ? aqua : blue, 9.375)
      strip(l, y, l + 0.056, h, 0.021, frame)
      if (observed && j % 3 === 0) {
        face([[l, y, 0], [l, h, 0], [l, h, 0.085], [l, y, 0.085]], steel)
        strip(l, y, l + 0.069, h, 0.085, frame)
      }
    }
    if (i !== 14) strip(0, h - 0.56, width, h - 0.49, 0.038, frame)
    strip(width - 0.06, y, width, h, 0.042, frame)
  }
}

function crown(f) {
  const { box } = f
  box(left, 65.35, -back, right, 65.72, -front, seam, 5)
  // An open beam traces the high line in front of a taller, inset plant room.
  for (const d of [front, back - 0.52]) {
    box(left, 74.18, -d - 0.52, right, 75.3, -d, concrete)
    box(13.06, 65.71, -d - 0.52, 15.24, 74.19, -d, concrete)
  }
  box(right - 0.66, 74.18, -back + 0.52, right, 75.3, -front - 0.52, bright)
  box(right - 0.66, 65.71, -6.24, right, 74.19, -3.63, bright)
  box(left, 65.71, -back, 20.36, 74, -front - 0.6, steel)
  for (const [a, b] of [[left, 13.06], [15.24, 20.36]]) {
    const { strip } = elevation(f, a, front + 0.08, 1, 0)
    strip(0, 66.54, b - a, 74.18, 0, blue, 9.375)
    for (let u = 0; u < b - a; u += 1.18) strip(u, 66.54, u + 0.07, 74.18, 0.04, steel)
    for (const y of [68.9, 71.52]) strip(0, y, b - a, y + 0.11, 0.05, dark)
  }
  box(11.09, 73.94, -10.72, 19.86, 82.8, -4.24, concrete)
  box(19.86, 65.73, -11.97, 24.12, 79.78, -7.88, seam)
  for (let i = 0; i < 12; i++) {
    const y = 75.1 + i * 0.48
    box(12, y, -4.29, 18.98, y + 0.27, -4.17, shade)
  }
}

// The photograph only exposes a portion of the bowed lobby below the slab.
function lobby(f) {
  const { face, box } = f
  box(left, 15.9, -back, right, 18.78, -front, concrete)
  box(left, 2.49, -back, 10.4, 15.93, -front, seam)
  box(10.4, 2.48, -back, 28.03, 15.92, -6.44, shade)
  box(23.54, 2.48, -6.435, right, 15.91, -3.63, concrete)
  box(28.04, 2.5, -11.35, 32.51, 15.91, -6.38, shade)
  const line = [[10.4, 1.85], [18.44, 1.85], [20.3, 2.13], [21.6, 2.21], [23.1, 2.06],
    [25.3, 1.54], [27.2, 1.22], [29.1, 1.18], [31.02, 1.42], [32.38, 1.9], [33.46, 2.93], [33.76, 3.7]]
  for (let i = 1; i < line.length; i++) {
    const [x, d] = line[i - 1], [a, b] = line[i]
    const span = Math.hypot(a - x, b - d)
    const { strip } = elevation(f, x, d, (a - x) / span, (b - d) / span)
    strip(0, 8.21, span, 9.04, 0, bright)
    strip(0, 9.04, span, 15.9, 0, dark, 9.375)
    strip(0, 13.33, span, 13.47, 0.061, steel)
    const n = Math.ceil(span / 1.2)
    for (let j = 0; j < n; j++) strip(j * span / n, 9.04, j * span / n + 0.07, 15.9, 0.046, steel)
    face([[x, 8.21, -d], [a, 8.21, -b], [a, 8.21, -7], [x, 8.21, -7]], shade)
  }
  // Projecting center pier and shallow sloping haunches at the south end.
  for (const [a, b] of [[front, 3.63], [back, 6.4]]) {
    face([[right, 15.9, -a], [right, 15.9, -b], [right, 15.12, -b]], concrete)
    face([[right, 15.9, -a], [right, 15.12, -b], [right - 1, 15.12, -b], [right - 1, 15.9, -a]], shade)
  }
}

function podium(batch, ring) {
  const xy = ring.map(p => p.map(v => v * TILE / 4096))
  const vertices = xy.map(([x, z]) => batch.vertex(x, 2.73 - 0.68, z, seam, 1, 5))
  for (const i of earcut(xy.flat())) batch.indices.push(vertices[i])
  for (let i = 0; i < ring.length; i++) {
    const f = rowFrame(batch, ring[i], ring[(i + 1) % ring.length], -0.68)
    const { strip } = elevation(f, 0, 0, 1, 0)
    strip(0, -1.35, f.length, 2.73, 0, shade)
    strip(0, 2.48, f.length, 2.72, 0.038, concrete)
  }
}

export function draw(batch, { ring }) {
  podium(batch, ring)
  const f = rowFrame(batch, ring[0], ring[1], -0.68)
  f.box(0.26, 2.71, -11.96, 6.28, 5.1, -0.1, concrete)
  f.box(25.79, 2.71, -20.28, 35.94, 9.57, -15.71, seam)
  f.box(25.79, 2.71, -15.71, 35.94, 5.26, -12.03, concrete)
  f.box(36.65, 2.71, -3.36, 43.91, 6.97, 0.41, seam)
  f.box(40.72, 2.71, -10.19, 43.79, 6.91, -3.36, seam)
  lobby(f)
  ribbons(elevation(f, left, front, 1, 0), false, true)
  ribbons(elevation(f, right, front, 0, 1), true, true)
  ribbons(elevation(f, right, back, -1, 0), false, false)
  ribbons(elevation(f, left, back, 0, -1), true, false)
  crown(f)
}
