import { TILE } from '../../geo.js'
import { rowFrame } from '../../row-frame.js'
import { archHead } from '../../kit/arches.js'
import { panel } from '../../kit/panel.js'
import { trimBands } from '../../kit/trim.js'
import { lettering } from '../../lettering.js'

const brick = 0x94544a, buff = 0xb0715e, dark = 0x593734, pale = 0xe4c8a7
const slate = 0x79807f, ashlar = 0x906f60, shade = 0x312723, iron = 0x353336
const window = 0x85979d, glass = 9.375, wood = 0x80432d

// Cut the head into concentric rings. The outer brick roll projects beyond
// the inner shadow line; the glazing sits back against the spandrel plane.
function arch(f, x, b, r, spring, color, kind = 0, trim = 0.12) {
  const n = r > 1 ? 18 : 8
  const p = (i, radius, depth) => [x + radius * Math.cos(i * Math.PI / n),
    spring + radius * Math.sin(i * Math.PI / n), depth]
  panel(f, x - r, b, x + r, spring, 0.035, color, kind)
  for (let i = 0; i < n; i++) {
    f.face([[x, spring, 0.035], p(i, r, 0.035), p(i + 1, r, 0.035)], color, kind)
    f.face([p(i, r, 0.035), p(i, r, trim), p(i + 1, r, trim), p(i + 1, r, 0.035)], dark)
    f.face([p(i, r, trim), p(i, r + trim, trim), p(i + 1, r + trim, trim), p(i + 1, r, trim)], i % 2 ? brick : buff)
    f.face([p(i, r + trim, trim), p(i, r + trim, 0), p(i + 1, r + trim, 0), p(i + 1, r + trim, trim)], dark)
  }
  for (const a of [x - r - trim, x + r]) f.box(a, b, -0.01, a + trim, spring, trim, brick)
}

function lights(f, x, y, r, spring, count, color = window) {
  if (r > 2) {
    panel(f, x - r, y, x + r, spring, 0.035, color, glass)
    archHead(f, { x, spring, radius: r, segments: 20 }, ({ fan, band }) => {
      fan(0.035, color, glass)
      band(0, 0.035, 0, 0.24, dark)
      band(0, 0.24, 0.37, 0.24, brick)
      band(0.37, 0.24, 0.37, 0.36, dark)
      band(0.37, 0.36, 0.51, 0.36, buff)
      band(0.51, 0.36, 0.51, 0, dark)
    })
    for (const a of [x - r - 0.37, x + r]) f.box(a, y, -0.01, a + 0.37, spring, 0.24, brick)
  } else arch(f, x, y, r, spring, color, glass)
  for (let i = 1; i < count; i++) {
    const u = r * (2 * i / count - 1), half = r > 2 ? 0.045 : 0.035
    panel(f, x + u - half, y, x + u + half, spring + Math.sqrt(r * r - u * u), 0.064, iron)
  }
  for (const h of r > 2 ? [8.82, 11.28] : [(y + spring) / 2]) {
    const a = Math.sqrt(r * r - Math.max(h - spring, 0) ** 2)
    panel(f, x - a, h, x + a, h + (r > 2 ? 0.088 : 0.055), 0.075, iron)
  }
  f.box(x - r - 0.16, y - 0.14, -0.03, x + r + 0.16, y, 0.21, dark)
}

// The nave doors sit behind barrel reveals. Stop the front gable wall at
// the tablet and rebuild the bottom strip around these two openings.
const portalTop = 5.2
function portals(f) {
  const radius = 1.23, spring = 3.36, back = -1.04
  const first = 12.58, second = 16.35
  for (const [l, r] of [[0, first - radius], [first + radius, second - radius], [second + radius, f.length]]) {
    panel(f, l, -0.55, r, portalTop, 0, brick)
    trimBands(f, Math.max(5.16, l), Math.min(23.24, r), [
      [-0.55, 0.86, 0, -0.06, 0.08, ashlar],
      [3.25, 3.42, 0, -0.06, 0.28, dark],
    ])
  }
  for (const x of [first, second]) {
    const l = x - radius, r = x + radius
    archHead(f, { x, spring, radius, segments: 16 }, ({ spandrel, band, fan }) => {
      spandrel(portalTop, brick)
      band(0, back, 0, 0.16, dark)
      band(0, 0.16, 0.25, 0.16, buff)
      band(0.25, 0.16, 0.25, 0.24, dark)
      band(0.25, 0.24, 0.36, 0.24, brick)
      band(0.36, 0.24, 0.36, 0, dark)
      fan(back, shade)
    })
    panel(f, l, 0.14, r, spring, back, dark)
    f.box(l, -0.4, back, r, 0.15, 0.44, ashlar)
    for (const sign of [-1, 1]) {
      const a = x + sign * radius, pier = a + sign * 0.18
      f.face([[a, 0.15, back], [a, 0.15, 0.16], [a, spring, 0.16], [a, spring, back]], brick, 0, 0.72)
      f.box(a - 0.045, 3.25, back, a + 0.045, 3.38, 0.16, dark)
      trimBands(f, pier, pier, [
        [0, 1.66, 0.18, -0.02, 0.2, ashlar],
        [1.66, 3.25, 0.18, -0.02, 0.16, brick],
        [3.24, 3.43, 0.23, -0.16, 0.34, dark],
        [2.34, 2.7, 0.07, 0.14, 0.43, iron],
        [2.66, 2.9, 0.13, 0.28, 0.55, pale],
      ])
      const leaf = x + sign * 0.47
      panel(f, leaf - 0.45, 0.15, leaf + 0.45, 2.36, back + 0.05, wood)
      for (const y of [0.39, 1.4]) panel(f, leaf - 0.31, y, leaf + 0.31, y + 0.73, back + 0.07, shade)
    }
    // The inner light has a round head of its own, below the outer arch.
    archHead(f, { x, spring: 3.06, radius: 0.9, segments: 10 }, ({ fan, band }) => {
      fan(back + 0.06, iron)
      band(0, back + 0.06, 0.12, back + 0.06, wood)
    })
    for (const u of [-0.66, -0.22, 0.22, 0.66]) {
      const spring = Math.abs(u) > 0.5 ? 3.29 : 3.56
      panel(f, x + u - 0.17, 2.56, x + u + 0.17, spring, back + 0.09, pale)
      archHead(f, { x: x + u, spring, radius: 0.17, segments: 4 }, ({ fan }) => fan(back + 0.09, pale))
    }
    panel(f, x - 1.04, 2.36, x + 1.04, 2.56, back + 0.1, wood)
  }
}

function entrance(f, x, r, step) {
  const b = step * 0.145
  arch(f, x, b, r, 3.33, shade, 0, 0.33)
  for (const sign of [-1, 1]) {
    const u = x + sign * r * 0.4
    f.box(u - 0.39 * r, b, 0.04, u + 0.39 * r, b + 2.38, 0.086, wood)
    for (const y of [b + 0.32, b + 1.28]) for (const side of [-1, 1]) {
      const l = u + side * r * 0.19
      panel(f, l - 0.13 * r, y, l + 0.13 * r, y + 0.79, 0.105, y > 1 ? shade : dark)
    }
    const a = x + sign * (r + 0.16)
    trimBands(f, a, a, [
      [3.23, 3.4, 0.22, -0.02, 0.41, dark],
      [2.44, 2.71, 0.12, 0.31, 0.58, pale],
      [2.16, 2.46, 0.065, 0.28, 0.5, iron],
    ])
  }
  panel(f, x - 0.82 * r, b + 2.38, x + 0.82 * r, 3.33, 0.064, pale)
  for (let i = -2; i <= 2; i++) {
    const u = x + 0.32 * i * r
    panel(f, u - 0.037, b + 2.38, u + 0.037, 3.9, 0.096, wood)
  }
  for (let i = 0; i < step; i++) f.box(x - r - 0.12, -0.4, 0, x + r + 0.12, b - i * 0.145, 0.44 + i * 0.29, ashlar)
}

function arcade(f, l, r, y, n, slope = 0) {
  const w = (r - l) / n, radius = w * 0.27
  for (let j = 0; j < n; j++) {
    const x = l + w * (j + 0.5), t = y + j * slope
    panel(f, x - radius, t, x + radius, t + radius, 0.042, pale)
    for (let i = 0; i < 5; i++) {
      const p = (j) => [x + radius * Math.cos(j * Math.PI / 5), t + radius * (1 + Math.sin(j * Math.PI / 5)), 0.042]
      f.face([[x, t + radius, 0.042], p(i), p(i + 1)], pale)
    }
    f.box(x - 0.48 * w, t - 0.25, 0, x - 0.32 * w, t + 0.24, 0.115, dark)
  }
}

function pier(f, x, w, top) {
  const l = x - w / 2, r = x + w / 2
  f.box(l, -0.5, -0.04, r, top, 0.18, brick)
  for (let y = 0.42; y < top; y += 0.42) panel(f, l, y - 0.045, r, y, 0.19, dark)
  f.box(l - 0.06, top, -0.04, r + 0.06, top + 0.18, 0.29, dark)
}

function nave(f) {
  portals(f)
  f.box(5.16, 6.12, -0.06, 23.24, 6.28, 0.08, dark)
  for (const x of [7.02, 21.24]) {
    lights(f, x, 6.34, 0.78, 7.46, 2)
    panel(f, x - 0.64, 3.5, x + 0.64, 5.39, 0.099, window, glass)
    panel(f, x - 0.045, 3.5, x + 0.045, 5.39, 0.113, pale)
    panel(f, x - 0.64, 4.71, x + 0.64, 4.79, 0.119, pale)
    for (const a of [x - 0.56, x, x + 0.56]) arch(f, a, 1.15, 0.184, 2.87, dark, 0, 0.073)
    panel(f, x - 0.51, 0, x + 0.51, 0.54, 0.12, shade)
    arcade(f, x - 1.48, x + 1.48, 9.92, 4)
  }
  for (const x of [9.78, 19.07]) pier(f, x, 2.36, 9.58)
  lights(f, 14.12, 6.36, 3.01, 9.59, 5, 0xbfc5c3)
  f.box(11.65, 5.23, 0, 16.59, 5.91, 0.112, ashlar)
  lettering(f, 'BAPTIST TEMPLE', 14.12, 5.38, 0.133, 4.46, 0.39, shade, 0.86, 0)
  for (const sign of [-1, 1]) {
    arcade(f, 14.12 + (sign < 0 ? -6.33 : 1.04), 14.12 + (sign < 0 ? -1.04 : 6.33),
      sign < 0 ? 12.6 : 16.04, 8, -sign * 0.49)
    const p = (u, h) => [14.12 + sign * u, h, 0.115]
    f.face([p(0, 18.95), p(6.9, 13.8), p(6.9, 13.63), p(0, 18.78)], dark)
  }
  for (const u of [-0.61, 0, 0.61]) arch(f, 14.12 + u, 15.94, 0.174, 17.15 - Math.abs(u) * 0.56, shade)
}

// The scan follows the long axis of the church, about 0.03 rad off the
// tower's short street edge. X and T below are in this ridge frame.
function roof(f, P) {
  const point = ([x, t], h) => [x, h, -t]
  const X = ([x, t]) => x + 0.03 * t
  const T = ([x, t]) => t - 0.03 * x
  function at(a, b, axis, value) {
    const u = (value - axis(a)) / (axis(b) - axis(a))
    return a.map((v, i) => v + u * (b[i] - v))
  }
  function span(near, far, axis, cuts, height, gable = false) {
    const stations = cuts.map((s, i) => {
      if (!gable && !i) return [near[0], far[0]]
      if (!gable && i === cuts.length - 1) return [near[1], far[1]]
      return [at(...near, axis, s), at(...far, axis, s)]
    })
    for (let i = 1; i < stations.length; i++) {
      const [a, b] = stations[i - 1], [c, d] = stations[i]
      const low = height(cuts[i - 1]), high = height(cuts[i])
      f.face([point(a, low), point(c, high), point(d, high), point(b, low)], slate, 5)
      if (gable) continue
      for (const [l, r, foot] of [[a, c, portalTop], [b, d, -0.55]]) {
        f.face([point(l, foot), point(r, foot), point(r, high), point(l, low)], brick)
      }
    }
    if (gable) {
      for (const i of [0, 1]) {
        const [l, m, r] = stations.map((pair) => pair[i])
        f.face([point(l, 11.48), point(m, 17.85), point(r, 11.48)], brick)
      }
      return
    }
    for (const i of [0, stations.length - 1]) {
      const [l, r] = stations[i], h = height(cuts[i])
      f.face([point(l, -0.55), point(r, -0.55), point(r, h), point(l, h)], brick)
    }
  }
  // Corners of the main rectangle are embedded in the towers.
  function corner(l, r, i, j) {
    const cross = ([x, t]) => (x - P[i][0]) * (P[j][1] - P[i][1]) - (t - P[i][1]) * (P[j][0] - P[i][0])
    return at(P[l], P[r], cross, 0)
  }
  const a = corner(13, 0, 2, 3), b = corner(5, 6, 2, 3)
  const c = corner(13, 0, 10, 11), d = corner(5, 6, 10, 11)
  const section = (t) => Math.max(18.9 - 0.744 * Math.abs(t - 14), 11.44 + 0.17 * Math.min(t, 28 - t))
  span([a, c], [b, d], T, [0.24, 5.14, 14, 22.86, 27.8], section)
  span([a, b], [c, d], X, [11.69, 20.3, 28.91], (x) => 17.85 - 0.74 * Math.abs(x - 20.3), true)
}

function hip(f, depth, y, peak) {
  const w = f.length
  const corners = [[-0.12, y, 0.12], [w + 0.12, y, 0.12], [w + 0.12, y, -depth - 0.12], [-0.12, y, -depth - 0.12]]
  for (let i = 0; i < 4; i++) f.face([corners[i], corners[(i + 1) % 4], [w / 2, peak, -depth / 2]], slate, 5)
}

// The two bands on the near tower are blind arches carried on corbels,
// not the pale infill windows of the nave. Their pitches differ by tier.
function corbels(f, count, pitch, spring, top) {
  const center = f.length / 2, start = center - count * pitch / 2
  const radius = pitch * 0.26, half = pitch * 0.24
  const rim = {
    face(points, color) {
      f.face(points.map(([u, y, z]) => [u, y, z + 0.19]), color)
    },
  }
  for (let i = 0; i < count; i++) {
    const x = start + (i + 0.5) * pitch
    archHead(rim, { x, spring, radius, segments: 6 }, ({ band, spandrel }) => {
      band(0, -0.19, 0, 0, dark)
      spandrel(top, brick)
    })
  }
  for (let i = 0; i <= count; i++) {
    const x = start + i * pitch
    f.box(x - half, spring, -0.02, x + half, top, 0.19, brick)
    const point = (side, y, z) => [x + side * half, y, z]
    for (const side of [-1, 1]) {
      f.face([point(side, spring - 0.38, 0), point(side, spring, 0), point(side, spring, 0.19)], dark)
    }
    f.face([point(-1, spring - 0.38, 0), point(1, spring - 0.38, 0),
      point(1, spring, 0.19), point(-1, spring, 0.19)], brick, 0, 0.68)
  }
  f.box(start - half, top, -0.02, 2 * center - start + half, top + 0.14, 0.27, dark)
}

function towerFace(f, tall, door) {
  const near = !tall && door
  const w = f.length, x = w / 2
  trimBands(f, 0, w, [
    [-0.54, 0.72, 0.08, -0.12, 0.137, ashlar],
    [3.21, 3.38, 0.08, -0.12, 0.137, dark],
    [6.99, 7.18, 0.08, -0.12, 0.137, dark],
    [11.67, 11.88, 0.08, -0.12, 0.137, dark],
  ])
  for (const a of [0.37, w - 0.37]) pier(f, a, 0.74, 6.84)
  if (door) entrance(f, x, 1.18, 4)
  else for (const a of [-1.17, 0, 1.17]) lights(f, x + a, 3.49, 0.39, 4.99, 1)
  for (const a of [-1.31, 0, 1.31]) {
    lights(f, x + a, 7.26, 0.36, 9.65, 1)
    lights(f, x + a, near ? 12.36 : 12.01, 0.39, 14.01, 1, near ? 0x49838c : 0x50727c)
  }
  if (near) {
    corbels(f, 8, 0.48, 6.16, 6.71)
    corbels(f, 3, 1.2, 10.8, 11.33)
    f.box(0.56, 12.13, -0.02, w - 0.56, 12.31, 0.23, dark)
  } else arcade(f, 0.68, w - 0.68, 6.49, 7)
  f.box(-0.13, 15.61, -0.14, w + 0.13, 15.87, 0.15, dark)
  if (tall) belfry(f)
}

function belfry(f) {
  const w = f.length, x = w / 2
  for (const a of [x - 0.89, x + 0.89]) lights(f, a, 17.47, 0.58, 21.31, 1, shade)
  arcade(f, 0.56, w - 0.56, 22.76, 6)
  trimBands(f, 0, w, [17.06, 23.65, 24.92].map(y => [y, y + 0.18, 0.1, -0.05, 0.19, dark]))
}

function side(f) {
  const w = f.length
  for (const x of [w - 7.02, w - 9.49, w - 11.96]) {
    lights(f, x, 6.31, 0.79, 7.8, 2)
    panel(f, x - 0.77, 3.28, x + 0.77, 5.42, 0.046, shade)
    for (const u of [-0.36, 0.36]) {
      panel(f, x + u - 0.306, 3.36, x + u + 0.306, 5.34, 0.083, window, glass)
      panel(f, x + u - 0.306, 4.69, x + u + 0.306, 4.76, 0.09, pale)
    }
    f.box(x - 0.86, 3.15, 0, x + 0.86, 3.29, 0.16, dark)
  }
  f.box(w - 14.15, 10.91, -0.09, w - 5.15, 11.23, 0.17, dark)
}

export function draw(batch, { ring }) {
  // Starting at the left tower as seen from Third Avenue, the fourth point
  // is the corner of Schermerhorn. Its short edge sets the laser frame.
  const R = [...ring.slice(3), ...ring.slice(0, 3)]
  const frame = (a, b) => rowFrame(batch, a, b, -0.68)
  const f = frame(R[0], R[1]), u = TILE / 4096 / Math.hypot(9, 5)
  const P = R.map(([x, z]) => {
    const a = x - R[0][0], b = z - R[0][1]
    return [(-9 * a - 5 * b) * u, (-5 * a + 9 * b) * u]
  })
  roof(f, P)
  const start = R[13].map((a, i) => a + (a - R[0][i]) * 5.25 / 22.9)
  nave(frame(start, R[0]))
  side(frame(R[10], R[11]))

  const left = frame(R[11], R[12])
  left.box(0, -0.56, -5.33, left.length, 16.19, 0, brick)
  left.box(-0.14, 15.89, -5.47, left.length + 0.14, 16.2, 0.14, buff)
  hip(left, 5.33, 16.2, 21.22)
  towerFace(left, false, true)
  const rearCorner = [R[11][0] + (R[12][1] - R[11][1]) * 5.33 / left.length,
    R[11][1] - (R[12][0] - R[11][0]) * 5.33 / left.length]
  towerFace(frame(rearCorner, R[11]), false, false)
  left.box(0.14, 15.79, -5.04, 1.12, 22.61, -3.88, brick)
  left.box(0.07, 22.41, -5.11, 1.19, 22.73, -3.81, dark)

  const w = f.length
  f.box(0, -0.56, -5.18, w, 24.43, 0, brick)
  for (const x of [0, w - 0.28]) f.box(x, 24.4, -5.18, x + 0.28, 25.08, 0, brick)
  for (const d of [-5.18, -0.28]) f.box(0, 24.4, d, w, 25.08, d + 0.28, brick)
  for (const x of [-0.13, w - 0.72]) for (const d of [-5.31, -0.73]) {
    f.box(x, 16.15, d, x + 0.86, 25.91, d + 0.86, brick)
    f.box(x - 0.05, 25.9, d - 0.05, x + 0.91, 26.04, d + 0.91, dark)
  }
  towerFace(f, true, false)
  const back = (p) => [p[0] - 5 * 5.18 / w, p[1] + 9 * 5.18 / w]
  belfry(frame(back(R[1]), back(R[0])))
  towerFace(frame(back(R[0]), R[0]), true, true)

  const far = frame(R[3].map((a, i) => a + (R[2][i] - a) * 5.05 / 34.42), R[3])
  far.box(0, -0.56, -5.07, far.length, 15.13, 0, brick)
  hip(far, 5.07, 15.13, 19.42)
  const wing = frame(R[8], R[9])
  wing.box(0, -0.56, -6.27, wing.length, 9.86, 0, brick)
}
