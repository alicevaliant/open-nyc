import { brickFace, rowFrame } from '../../row-frame.js'
import { archHead } from '../../kit/arches.js'
import { turned } from '../../kit/profiles.js'
import { roundel } from '../../kit/roundels.js'
import { rectReveal, sashFrame } from '../../kit/sash.js'
import { panel } from '../../kit/panel.js'
import { bars } from '../../kit/bars.js'
import { trimBands } from '../../kit/trim.js'

// East Gun Hill Road. Local x runs toward Holland Avenue; +z is out.
const buff = 0xc2a171, ochre = 0xa98960, stone = 0xab937b, cream = 0xd2baa0
const trim = 0x867360, iron = 0x393333, glass = 0x383638
const lead = 0x7f746c
const patina = 0x548478, slate = 0x3c4d4a

// Ring of stone and the reveal underneath. The belfry arches have
// open throats, while the windows below have pale filled lunettes.
function arc({ face }, x, y, w, h, back, out, trimWidth, color, fill, full = false) {
  const at = (i, z, t = 0) => {
    const a = i * Math.PI / 12
    return [x + (w + t) * Math.cos(a), y + (h + t) * Math.sin(a), z]
  }
  for (let i = 0; i < (full ? 24 : 12); i++) {
    const a = at(i, out), b = at(i + 1, out)
    face([a, b, at(i + 1, out, trimWidth), at(i, out, trimWidth)], color)
    face([a, b, at(i + 1, back), at(i, back)], trim, 0, 0.78)
    if (fill) face([[x, y, back], at(i, back), at(i + 1, back)], fill, fill === glass ? 9.375 : 0)
  }
}

function windowBay(f, x, base, spring, w, depth = 0.024) {
  const { box } = f
  const l = x - w, r = x + w
  panel(f, l, base, r, spring, depth, glass, 9.375)
  rectReveal(f, l, base, r, spring, { from: 0.13, to: depth, color: trim, light: [1, 0.7, 0.56, 0.82] })
  sashFrame(f, l, base, r, spring, {
    rails: [0.115, depth + 0.042, 0x615952], at: [base + 0.44, base + 1.11],
  })
  for (const u of [l - 0.078, r + 0.078]) {
    box(u - 0.078, base, 0, u + 0.078, spring, 0.13, stone)
    box(u - 0.11, spring - 0.19, 0.09, u + 0.11, spring + 0.025, 0.23, cream)
  }
  // Pale blind lunette above the glazed rectangle, with a second lip
  // rolling back to the wall. Paired lips meet over the arcade piers.
  archHead(f, { x, spring, radius: w, rise: 0.77, segments: 10 }, ({ fan, band }) => {
    fan(0.016, stone)
    band(0, 0.016, 0, 0.2, trim)
    band(0, 0.2, 0.143, 0.2, stone)
    band(0.143, 0.2, 0.165, 0.12, trim)
    band(0.165, 0.12, 0.235, 0, stone)
  })
  box(l - 0.23, base - 0.138, -0.06, r + 0.23, base + 0.043, 0.205, stone)
}

function oculus(f) {
  const x = 10, y = 13.72, segments = 24
  // Close the brick spandrels out to the enclosing four-metre square.
  const point = (i, rim) => {
    const a = i * Math.PI * 2 / segments, u = Math.cos(a), v = Math.sin(a)
    const r = rim ? 1.64 : 2 / Math.max(Math.abs(u), Math.abs(v))
    return [x + r * u, y + r * v, 0]
  }
  for (let i = 0; i < segments; i++)
    f.face([point(i, true), point(i + 1, true), point(i + 1), point(i)], buff, brickFace)
  roundel(f, { x, y, segments }, ({ disc, band }) => {
    disc(1.64, -0.17, glass, 9.375)
    band(1.64, -0.17, 1.64, 0.16, trim, 0, 0.65)
    band(1.64, 0.16, 1.78, 0.16, stone)
    band(1.78, 0.16, 1.85, 0, trim)
  })
  // Raised stones straddle the joints, including the two on the vertical axis.
  for (let i = 0; i < 12; i++) {
    const a = i * Math.PI / 6, u = Math.cos(a), v = Math.sin(a)
    const key = (r, t, z) => [x + r * u - t * v, y + r * v + t * u, z]
    const corners = [[1.61, -0.085], [1.92, -0.139], [1.92, 0.139], [1.61, 0.085]]
    const top = corners.map(([r, t]) => key(r, t, 0.253))
    const foot = corners.map(([r, t]) => key(r, t, 0))
    f.face(top, cream)
    for (let j = 0; j < 4; j++) {
      const k = (j + 1) % 4
      f.face([top[j], top[k], foot[k], foot[j]], trim)
    }
  }
  for (const s of [-1, 1]) {
    panel(f, x - 0.068 + s * 0.54, y - 1.59, x + 0.068 + s * 0.54, y + 1.59, -0.11, lead)
    panel(f, x - 1.59, y - 0.068 + s * 0.55, x + 1.59, y + 0.068 + s * 0.55, -0.095, lead)
  }
}

function bells(f) {
  const { box, face } = f
  // Two actual through arches in each face, with a common centre pier.
  const lintel = 22.75
  box(0, 17.74, -0.35, 4.94, 18.87, 0, buff)
  box(0, lintel, -0.35, 4.94, 23.93, 0, buff)
  for (const [a, b] of [[0, 1.21], [2.29, 2.65], [3.73, 4.94]])
    box(a, 18.87, -0.35, b, lintel, 0, buff)
  for (const x of [1.75, 3.19]) {
    arc(f, x, 21.86, 0.54, 0.67, -0.35, 0.078, 0.137, trim)
    for (let i = 0; i < 12; i++) {
      const a = (n) => Math.PI * n / 12
      const p = (n, z, top) => [x + 0.54 * Math.cos(a(n)), top ? lintel : 21.86 + 0.67 * Math.sin(a(n)), z]
      for (const z of [0, -0.35])
        face([p(i, z), p(i + 1, z), p(i + 1, z, true), p(i, z, true)], buff, 0, z ? 0.61 : 1)
    }
    box(x - 0.65, 18.78, -0.09, x + 0.65, 18.92, 0.142, stone)
    for (const u of [-0.34, 0, 0.34]) panel(f, x + u - 0.086, 18.16, x + u + 0.086, 18.78, 0.024, stone)
    for (const y of [19.88, 20.9, 21.86]) panel(f, x - 0.55, y, x + 0.55, y + 0.047, -0.12, iron)
  }
  bars(f, { x: 2.47, count: 5, pitch: 0.65, first: -2 }, [
    [0.135, 23.03, 23.44, -0.08, 0.113, ochre],
  ])
  for (const x of [0.29, 0.69, 4.25, 4.65]) box(x - 0.11, 24.03, -0.17, x + 0.11, 25.42, 0.12, patina)
}

function tower({ face, box }, edge, x) {
  const z = -2.57
  const tier = (w, y, h, color) => box(x - w, y, z - w, x + w, h, z + w, color)
  const corners = [[-1, 1], [1, 1], [1, -1], [-1, -1]]
  for (let k = 0; k < 4; k++) {
    const a = corners[k], b = corners[(k + 1) % 4]
    const point = ([u, v], w, y) => [x + u * w, y, z + v * w]
    bells(edge(point(a, 2.47, 0), point(b, 2.47, 0)))
    // The dome springs from a square cornice and curves to a shared point.
    const skin = [[2.66, 25.8], [2.61, 26.4], [2.48, 26.98], [2.24, 27.55],
      [1.87, 28.17], [1.42, 28.66], [0.8, 29.15], [0, 29.62]]
    for (let i = 1; i < skin.length; i++) {
      const r = skin[i - 1], s = skin[i]
      const strip = [point(a, ...r), point(b, ...r), point(b, ...s)]
      if (s[0]) strip.push(point(a, ...s))
      face(strip, slate, 0, 0.72 + 0.05 * i + 0.13 * (k % 2))
    }
  }
  tier(2.58, 23.93, 24.05, patina)
  tier(2.44, 24.05, 25.36, buff)
  tier(2.71, 25.36, 25.57, slate)
  tier(2.92, 25.57, 25.8, patina)
  tier(0.102, 29.49, 31.17, slate)
  box(x - 0.53, 30.52, z - 0.088, x + 0.53, 30.72, z + 0.088, patina)
  for (const u of [-0.5, 0.5]) box(x + u - 0.084, 30.45, z - 0.103, x + u + 0.084, 30.79, z + 0.103, slate)
}

function portico(f) {
  const { box, face } = f
  box(5.05, -0.76, -0.08, 14.95, 1.52, 1.01, stone)
  for (let i = 0; i < 9; i++) {
    const z = 1 + i * 0.27
    box(5.35, -0.76, z, 14.65, 1.52 - i * 0.17, z + 0.27, i % 2 ? stone : 0xb39b82)
  }
  for (const x of [5.42, 14.58]) {
    box(x - 0.22, -0.72, 1, x + 0.22, 2.05, 1.49, stone)
    for (let j = 0; j < 4; j++) {
      const z = 1.48 + 0.6 * j
      box(x - 0.024, 0.12, z - 0.023, x + 0.024, 2.23 - 0.37 * j, z + 0.023, iron)
    }
    const rail = (u, z, y) => [x + u, 2.23 - 0.617 * (z - 1.48) + y, z]
    face([rail(-0.032, 1.48, 0), rail(0.032, 1.48, 0), rail(0.032, 3.28, 0), rail(-0.032, 3.28, 0)], iron)
    face([rail(0, 1.48, 0), rail(0, 1.48, -0.058), rail(0, 3.28, -0.058), rail(0, 3.28, 0)], iron)
  }
  for (const x of [7.04, 10, 12.96]) {
    arc(f, x, 5.36, 1.02, 1.09, 0.027, 0.24, 0.21, trim, iron)
    panel(f, x - 1.02, 1.51, x + 1.02, 5.36, 0.027, iron)
    for (const sign of [-1, 1]) {
      const u = x + sign * 0.485
      box(u - 0.463, 1.52, 0.026, u + 0.463, 4.64, 0.063, 0x5d332b)
      for (const y of [1.77, 3.18]) panel(f, u - 0.353, y, u + 0.353, y + 1.21, 0.089, 0x442522)
      const pull = x + sign * 0.116
      box(pull - 0.023, 2.48, 0.06, pull + 0.023, 2.91, 0.145, 0xb39253)
    }
  }
  for (let k = 0; k < 4; k++) {
    const x = 5.56 + 2.96 * k
    box(x - 0.42, 1.52, 0.27, x + 0.42, 1.87, 1.12, stone)
    turned(f, x, 0.7, {
      profile: [[1.87, 0.405], [1.97, 0.405], [2.05, 0.34], [6.05, 0.275], [6.13, 0.34], [6.39, 0.405]],
      color: cream, segments: 10,
    })
    box(x - 0.41, 6.39, 0.29, x + 0.41, 6.59, 1.11, trim)
    box(x - 0.424, 6.59, 0.27, x + 0.424, 6.73, 1.13, cream)
  }
  box(5.01, 6.73, -0.05, 14.99, 7.39, 1.16, stone)
  box(4.82, 7.39, -0.11, 15.18, 7.54, 1.37, trim)
  for (let j = 0; j < 12; j++) {
    const p = (i, y, z) => [8 + i / 3, y + 0.68 * (1 - ((i - 6) / 6) ** 2), z]
    face([p(j, 7.37, 1.32), p(j + 1, 7.37, 1.32), p(j + 1, 7.54, 1.32), p(j, 7.54, 1.32)], cream)
    face([p(j, 7.54, 1.32), p(j + 1, 7.54, 1.32), p(j + 1, 7.54, 0), p(j, 7.54, 0)], stone)
  }
  // Pale figure on the arched cap, reduced to its silhouette.
  box(9.69, 8.14, 0.52, 10.31, 8.29, 1.13, stone)
  for (let i = 0; i < 8; i++) {
    const point = (j, y, r) => [10 + r * Math.cos(j * Math.PI / 4), y, 0.86 + r * Math.sin(j * Math.PI / 4)]
    face([point(i, 8.29, 0.31), point(i + 1, 8.29, 0.31), point(i + 1, 9.38, 0.21), point(i, 9.38, 0.21)], 0xede1ce)
  }
  box(9.873, 9.36, 0.72, 10.127, 9.65, 1, 0xede1ce)
}

function front(f) {
  const { box } = f
  // Keep the full returns; cut the glazing into a separate outer leaf.
  box(0, -0.8, -5.17, 20.1, 17.29, -0.32, buff)
  for (const x of [0, 20.1])
    f.face([[x, 1.8, -0.32], [x, 1.8, 0], [x, 16.5, 0], [x, 16.5, -0.32]], buff)
  box(-0.02, -0.81, -5.18, 20.12, 1.85, 0.04, stone)
  for (const x of [2.5, 17.3]) box(x - 0.69, -0.51, 0.028, x + 0.69, 2.58, 0.089, 0x562f25)
  const wall = (l, b, r, h) => panel(f, l, b, r, h, 0, buff, brickFace)
  for (const [bottom, base, top] of [[1.85, 4.05, 7.78], [7.78, 8.39, 11.72], [11.72, 12.3, 16.48]]) {
    let left = 0
    const light = (x, y, w) => {
      wall(left, bottom, x - w, top)
      wall(x - w, bottom, x + w, y)
      wall(x - w, y + 2.16, x + w, top)
      windowBay(f, x, y, y + 2.16, w, -0.16)
      left = x + w
    }
    light(2.5, base, 0.62)
    if (base === 8.39) {
      for (let i = 0; i < 6; i++) light(6.05 + i * 1.58, 8.43, 0.555)
    } else if (base === 12.3) {
      wall(left, bottom, 8, top)
      oculus(f)
      wall(8, 15.72, 12, top)
      left = 12
    }
    light(17.3, base, 0.62)
    wall(left, bottom, 20.1, top)
  }
  for (const x of [0.36, 4.77, 15.15, 19.74]) {
    box(x - 0.34, 1.85, -0.05, x + 0.34, 16.47, 0.086, buff)
    for (let j = 0; j < 33; j++) panel(f, x - 0.35, 2 + j * 0.435, x + 0.35, 2.048 + j * 0.435, 0.1, ochre)
  }
  trimBands(f, 0, 20.1, [
    [16.42, 17.32, 0.09, -5.23, 0.197, stone],
    [17.32, 17.61, 0.34, -5.29, 0.526, trim],
    [17.61, 17.76, 0.53, -5.37, 0.642, cream],
  ])
  bars(f, { x: 0.35, count: 23, pitch: 0.88 }, [[0.085, 17.07, 17.42, 0.19, 0.47, stone]])
  box(5.11, 17.76, -0.47, 15.04, 18.08, -0.06, stone)
  bars(f, { x: 5.25, count: 31, pitch: 0.32 }, [[0.072, 18.08, 18.71, -0.35, -0.14, cream]])
  box(5.11, 18.71, -0.49, 15.04, 18.84, -0.04, stone)
  portico(f)
}

function holland(side) {
  for (const y of [4.05, 8.39, 12.3]) windowBay(side, 2.57, y, y + 2.16, 0.61)
  for (const d of [6.35, 11.47, 16.52]) {
    arc(side, d, 12.9, 0.77, 0.8, 0.036, 0.142, 0.145, ochre, glass, true)
    arc(side, d, 9.64, 0.77, 0.84, 0.036, 0.142, 0.15, ochre, glass)
    panel(side, d - 0.77, 4.72, d + 0.77, 9.64, 0.036, glass, 9.375)
    for (let j = 0; j < 5; j++) panel(side, d - 0.77, 5.2 + j * 1.09, d + 0.77, 5.25 + j * 1.09, 0.091, stone)
    side.box(d - 0.88, 4.57, -0.02, d + 0.88, 4.73, 0.135, stone)
    side.box(d - 0.67, 0.15, 0.02, d + 0.67, 2, 0.1, iron)
  }
  for (const d of [4.8, 8.95, 14.03]) side.box(d - 0.26, 1.85, -0.09, d + 0.26, 16.22, 0.148, buff)
}

function nave({ face, box }) {
  const ridge = (d) => 10.21 + 0.012 * d
  const height = (x, d) => 21.34 - Math.abs(x - ridge(d)) * 0.5
  const near = 3.9, far = 32.87
  const roof = (x, d) => [x, height(x, d), -d]
  for (const x of [0.05, 20.1]) {
    face([[x, -0.8, -5.17], [x, -0.8, -far], roof(x, far), roof(x, 5.17)], buff, 0, 0.92)
    face([roof(x, near), roof(x, far), roof(ridge(far), far), roof(ridge(near), near)], 0x827b71)
    box(x - 0.146, 16, -far, x + 0.146, 16.22, -5.17, trim)
    box(x - 0.19, 16.22, -far, x + 0.19, 16.34, -5.17, patina)
  }
  for (const d of [near, far]) {
    const p = roof(ridge(d), d)
    face([roof(0.05, d), roof(20.1, d), p], ochre)
    face([[0.05, -0.8, -d], [20.1, -0.8, -d], roof(20.1, d), roof(0.05, d)], ochre)
  }
  box(0.35, -0.8, -40.62, 20.29, 7.46, -32.87, ochre)
  box(2.63, -0.8, -45.2, 20.6, 7.46, -40.62, ochre)
  box(18.84, 16.08, -32.75, 19.8, 21.42, -31.28, ochre)
  const apse = [[5.05, 32.86], [6.83, 35.2], [8.45, 36.86], [12.65, 36.86], [14.4, 35.2], [15.98, 32.86]]
  for (let i = 1; i < apse.length; i++) {
    const [x, d] = apse[i - 1], [u, t] = apse[i]
    face([[x, 7.46, -d], [u, 7.46, -t], [u, 16.72, -t], [x, 16.72, -d]], ochre)
    face([[10.52, 16.72, -32.86], [u, 16.72, -t], [x, 16.72, -d]], 0x746c64)
  }
}

export function draw(batch, { ring: [a, b] }) {
  const f = rowFrame(batch, a, b, -0.68)
  const point = ([x, , z]) => [a[0] + ((b[0] - a[0]) * x - (b[1] - a[1]) * z) / f.length,
    a[1] + ((b[1] - a[1]) * x + (b[0] - a[0]) * z) / f.length]
  const edge = (p, q) => rowFrame(batch, point(p), point(q), -0.68)
  front(f)
  nave(f)
  holland(edge([20.1, 0, 0], [20.1, 0, -32.87]))
  for (const x of [2.78, 17.45]) tower(f, edge, x)
}
