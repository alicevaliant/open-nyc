import { roundel } from '../../kit/roundels.js'
import { rowFrame, brickFace } from '../../row-frame.js'
import { trimBands } from '../../kit/trim.js'
import { corniceBands } from '../../kit/cornice.js'

const brick = 0xd8af79, roofTile = 0x827872, trim = 0xc69872, edge = 0xe7c59e
const shadow = 0x93654a, white = 0xf4ece0, glass = 0x45363c, iron = 0x342f31

// Schermerhorn is at +z. Depth in the roof sections is positive inward.
function nave({ face }, { ridge, peak, slope, apse }) {
  const roof = (x) => peak - slope * Math.abs(x - ridge)
  const ridgeEnd = [ridge, 30.32]
  const a = [0, 0], b = [14.17, 0], c = [14.07, 7.4], d = [13.74, 30.34]
  const e = [11.31, 30.3], f = [3.12, 30.32], g = [3.38, 26.96], h = [0.53, 26.74]
  const i = [1.21, 2.96], j = [-0.04, 2.44]
  function walls(points, height, bottom = () => -0.6) {
    for (let n = 1; n < points.length; n++) {
      const [x, s] = points[n - 1], [u, t] = points[n]
      face([[x, bottom(x), -s], [u, bottom(u), -t], [u, height(u), -t], [x, height(x), -s]],
        brick, 0, s === t ? 0.85 : x < ridge ? 0.79 : 0.93)
    }
  }
  const plane = (points, light = 1, height = roof) =>
    face(points.map(([x, d]) => [x, height(x), -d]), roofTile, 5, light)
  walls([b, c, d, e], roof)
  walls([e, ridgeEnd, f], roof, () => apse)
  walls([f, g, h, i, j, a], roof)
  plane([[ridge, 0], b, d, ridgeEnd])
  plane([a, [ridge, 0], [ridge, 2.96], j], 0.86)
  plane([j, [ridge, 2.96], i], 0.86)
  plane([i, [ridge, 2.96], [ridge, 26.96], h], 0.86)
  plane([h, [ridge, 26.96], g], 0.86)
  plane([g, [ridge, 26.96], ridgeEnd, f], 0.86)
  const rim = [e, [11.26, 32.73], [9.13, 34.29], [4.68, 34.38], [2.94, 32.67], f]
  walls(rim, () => apse)
  for (let n = 2; n < rim.length; n++) plane([e, rim[n - 1], rim[n]], 0.94, () => apse)
}

function dome({ face }, { center, radius, spring }) {
  const [x, d] = center
  const point = (i, r, h) => [x + r * Math.cos(i * Math.PI / 16), h, -d + r * Math.sin(i * Math.PI / 16)]
  for (let i = 0; i < 32; i++) {
    const band = (r, y, s, h, color, kind = 0) => {
      const a = point(i, r, y), b = point(i + 1, r, y), c = point(i + 1, s, h)
      face(s ? [a, b, c, point(i, s, h)] : [a, b, c], color, kind, 0.88 + 0.13 * Math.sin((i + 2) * Math.PI / 16))
    }
    band(radius - 0.1, 9.3, radius - 0.1, spring, brick)
    band(radius + 0.04, spring - 0.21, radius + 0.04, spring, trim)
    band(radius - 0.1, spring - 0.32, radius + 0.04, spring - 0.21, shadow)
    for (let j = 0; j < 8; j++) {
      const a = j * Math.PI / 16, b = a + Math.PI / 16
      band(radius * Math.cos(a), spring + radius * Math.sin(a), j === 7 ? 0 : radius * Math.cos(b),
        spring + radius * Math.sin(b), roofTile, 5)
    }
  }
}

function panel({ face }, x, y, r, h, z, color) {
  face([[x, y, z], [r, y, z], [r, h, z], [x, h, z]], color, color === brick ? brickFace : 0)
}

function disc({ face }, x, y, r, z, color, n = 12, kind = 0) {
  const p = (i) => [x + r * Math.sin(i * 2 * Math.PI / n), y + r * Math.cos(i * 2 * Math.PI / n), z]
  for (let i = 1; i < n - 1; i++) face([p(0), p(i), p(i + 1)], color, kind)
}

function arc({ face }, x, y, inner, outer, z, color, n = 16, depth = 0.05, lift = 0) {
  const p = (i, r, t) => [x + r * Math.cos(i * Math.PI / n), y + (r + lift) * Math.sin(i * Math.PI / n), t]
  for (let i = 0; i < n; i++) {
    const a = p(i, inner, z), b = p(i + 1, inner, z), c = p(i + 1, outer, z), d = p(i, outer, z)
    face([a, b, c, d], color, 0, i % 2 ? 1 : 0.96)
    face([a, b, p(i + 1, inner, z - depth), p(i, inner, z - depth)], color, 0, 0.68)
    face([c, d, p(i, outer, z - depth), p(i + 1, outer, z - depth)], color, 0, 1.04)
  }
}

// Masonry is cut away to the spring line; the dark soffit returns to the inset screen.
function arch(f, x, r, bottom, spring, z, color, fill, lift = 0) {
  const { face, box } = f
  const p = (i) => [x + r * Math.cos(i * Math.PI / 12), spring + (r + lift) * Math.sin(i * Math.PI / 12)]
  for (let i = 0; i < 12; i++) {
    const a = p(i), b = p(i + 1)
    face([[...a, 0], [...b, 0], [b[0], spring + lift + 1.65, 0], [a[0], spring + lift + 1.65, 0]], brick, brickFace)
    face([[...a, 0], [...b, 0], [...b, z], [...a, z]], shadow, 0, 0.67)
    face([[...a, z], [...b, z], [x, spring, z]], fill)
  }
  for (const s of [-1, 1]) {
    const l = x + s * r
    face([[l, bottom, 0], [l, spring, 0], [l, spring, z], [l, bottom, z]], shadow, 0, 0.75)
    box(l + Math.min(s * 0.15, 0), bottom, -0.01, l + Math.max(s * 0.15, 0), spring, 0.085, color)
  }
  arc(f, x, spring, r, r + 0.16, 0.095, color, 12, 0.11, lift)
}

function screen(f, x, left, right) {
  const r = 0.59, spring = 6.74, lift = 0.24
  arch(f, x, r, 4.44, spring, -0.21, trim, white, lift)
  panel(f, x - r, 4.44, x + r, spring, -0.21, white)
  arc(f, x, spring, 0.75, 0.82, 0.145, edge, 12, 0.15, lift)
  // The broad outer stones meet above the two narrow piers. Stop each
  // cheek at the shared joint, keeping the full rise over each opening.
  const p = (i, radius, z) => [
    Math.max(left, Math.min(right, x + radius * Math.cos(i * Math.PI / 12))),
    spring + (radius + lift) * Math.sin(i * Math.PI / 12), z,
  ]
  for (let i = 0; i < 12; i++) {
    const a = p(i, 1.03, 0.11), b = p(i + 1, 1.03, 0.11)
    f.face([p(i, 0.82, 0.11), p(i + 1, 0.82, 0.11), b, a], trim, 0, i % 2 ? 1 : 1.07)
    if (a[0] !== b[0]) f.face([a, b, p(i + 1, 1.03, 0), p(i, 1.03, 0)], shadow)
  }
  trimBands(f, x, x, [
    [4.31, 4.44, 0.81, 0, 0.17, trim],
    [4.39, 4.45, 0.84, 0.15, 0.21, edge],
  ])
  for (let j = -1; j <= 1; j++) {
    for (let i = 0; i < 8; i++) {
      const y = 4.69 + i * 0.335, a = x + j * 0.363
      const r = i === 7 && j ? 0.086 : 0.12
      disc(f, a, y, r + 0.025, -0.195, 0xbfa48e, 10)
      disc(f, a, y, r, -0.183, glass, 10, 9.375)
    }
  }
}

function sideDoor(f, x) {
  arch(f, x, 0.59, -0.6, 2.23, -0.35, white, glass)
  arc(f, x, 2.23, 0.75, 0.83, 0.149, white, 12, 0.15)
  f.box(x - 0.59, -0.6, -0.4, x + 0.59, 2.23, -0.35, 0x543024)
  for (const s of [-1, 1]) {
    const a = x + s * 0.29
    for (const y of [0.23, 1.08, 1.86]) {
      f.box(a - 0.224, y, -0.35, a + 0.224, y + (y > 1.8 ? 0.22 : 0.68), -0.30, 0x432921)
    }
    f.face([[x, 2.23, -0.33], [x + s * 0.43, 2.63, -0.33], [x + s * 0.47, 2.59, -0.33]], iron)
  }
  f.box(x - 0.021, 0.06, -0.35, x + 0.021, 2.8, -0.29, iron)
  f.box(x - 0.64, -0.2, -0.38, x + 0.64, 0.08, 0.12, trim)
}

function portal(f, x) {
  const { box, face } = f
  arch(f, x, 1.36, -0.6, 2.44, -2.05, white, iron)
  arc(f, x, 2.44, 1.52, 1.58, 0.16, white, 16, 0.17)
  panel(f, x - 1.36, 0, x + 1.36, 2.44, -2.05, iron)
  for (let i = 0; i < 7; i++) box(x - 1.35, -0.24, 0.17 - 0.3 * (i + 1), x + 1.35,
    0.145 * (i + 1), 0.17 - 0.3 * i, 0xac9e8e)
  const navy = 0x27385a, length = 4.52
  for (const s of [-1, 1]) {
    const a = x + s * 1.18
    for (const d of [0, 1.67]) box(a - 0.025, 0.14 + d * 0.48, -d - 0.03, a + 0.025, 1 + d * 0.48, -d + 0.03, iron)
    face([[a, 1, 0.12], [a, 1.94, -1.9], [a, 2.01, -1.9], [a, 1.07, 0.12]], iron)
    box(a - 0.045, -0.16, length - 0.1, a + 0.045, 2.37, length - 0.01, 0x929594)
  }
  const p = (i, d) => [x + 1.23 * Math.cos(i * Math.PI / 20), 2.53 + 1.17 * Math.sin(i * Math.PI / 20), d]
  for (let i = 0; i < 20; i++) {
    face([p(i, 0.02), p(i + 1, 0.02), p(i + 1, length), p(i, length)], navy, 0, 0.76 + 0.32 * Math.sin(i * 0.157))
    face([p(i, length), p(i + 1, length), [x, 2.53, length]], navy)
  }
  for (const a of [x - 1.23, x + 1.21]) box(a, 2.28, 0.06, a + 0.02, 2.53, length, navy)
  box(x - 1.23, 2.28, length - 0.04, x + 1.23, 2.53, length, navy)
  panel(f, x - 0.034, 2.76, x + 0.034, 3.38, length + 0.01, white)
  panel(f, x - 0.19, 3.14, x + 0.19, 3.2, length + 0.02, white)
}

function crown(f) {
  const { box, face } = f
  for (const [x, spring, r] of [[2.1, 7.31, 1.97], [7.5, 7.49, 3.98], [12.83, 7.31, 1.97]]) {
    const p = (i) => [x + r * Math.cos(i * Math.PI / 24), spring + r * Math.sin(i * Math.PI / 24)]
    for (let i = 0; i < 24; i++) {
      const a = p(i), b = p(i + 1)
      face([[...a, -0.42], [...b, -0.42], [x, spring, -0.42]], brick, 0, 0.82)
      face([[...a, -0.42], [...b, -0.42], [...b, 0.13], [...a, 0.13]], trim)
    }
    arc(f, x, spring, r - 0.45, r - 0.37, 0.22, edge, 24, 0.24)
    arc(f, x, spring, r - 0.37, r, 0.15, trim, 24, 0.17)
    arc(f, x, spring, r, r + 0.07, 0.21, edge, 24, 0.29)
    const y = spring + r
    for (const s of [-1, 1]) face([[x, y - 0.08, 0.24], [x + s * 0.4, y - 0.05, 0.24], [x, y + 0.42, 0.24]], trim)
  }
  const x = 7.5, y = 9.54
  // A solid medallion, not a glazed rose. Return its rim to the brick
  // backing, which steps away above the nave.
  roundel(f, { x, y, segments: 28 }, ({ band, disc }) => {
    band(1.02, -0.42, 1.02, 0.12, shadow)
    band(1.02, 0.12, 0.94, 0.16, edge)
    band(0.94, 0.16, 0.89, 0.09, shadow)
    band(0.89, 0.09, 0.69, 0.135, edge)
    band(0.69, 0.135, 0.65, 0.04, shadow)
    disc(0.65, 0.04, trim)
    band(0.33, 0.04, 0.33, 0.18, shadow)
    disc(0.33, 0.18, 0xf1d5b7)
  })
  for (let i = 0; i < 7; i++) {
    const t = i * Math.PI * 2 / 7
    roundel(f, { x: x + 0.46 * Math.sin(t), y: y + 0.46 * Math.cos(t), segments: 10 }, ({ band }) => {
      band(0.13, 0.04, 0.17, 0.12, shadow)
      band(0.17, 0.12, 0.2, 0.04, edge)
    })
  }
  box(7.38, 11.3, -0.21, 7.62, 11.94, 0.22, edge)
  box(7.43, 11.94, -0.12, 7.57, 13.44, 0.11, edge)
  box(7.01, 12.94, -0.12, 7.99, 13.08, 0.11, edge)
  for (const [a, b] of [[7.5, 13.41], [7.03, 13.01], [7.97, 13.01]]) disc(f, a, b, 0.145, 0.13, edge)
}

function front(f, { axes }) {
  const { box, face } = f
  let start = 0
  for (const [x, r, h] of [[2.21, 0.59, 3.88], [7.5, 1.36, 4.09], [12.82, 0.59, 3.88]]) {
    panel(f, start, -0.6, x - r, 4.44, 0, brick)
    corniceBands(f, start, x - r, -0.6, [
      [0.86, -0.05, 0.08, white],
      [0.95, -0.05, 0.115, 0xe0d2c0],
    ])
    panel(f, x - r, h, x + r, 4.44, 0, brick)
    if (r > 1) portal(f, x)
    else sideDoor(f, x)
    start = x + r
  }
  panel(f, start, -0.6, 14.17, 4.44, 0, brick)
  box(start, -0.6, -0.05, 14.17, 0.95, 0.08, white)
  start = 0
  for (const [i, x] of axes.entries()) {
    panel(f, start, 4.44, x - 0.59, 8.63, 0, brick)
    trimBands(f, start, x - 0.59, [
      [6.43, 6.68, 0, 0, 0.045, trim],
      [6.67, 6.74, 0, 0, 0.12, edge],
    ])
    screen(f, x, (x + (axes[i - 1] ?? 0)) / 2, (x + (axes[i + 1] ?? 16)) / 2)
    start = x + 0.59
  }
  panel(f, start, 4.44, 14.17, 8.63, 0, brick)
  face([[0, 8.63, 0], [14.17, 8.63, 0], [14.17, 9.26, 0], [0, 9.15, 0]], brick, brickFace)
  face([[0, 9.15, 0], [14.17, 9.26, 0], [7.48, 10.21, 0]], brick, brickFace)
  for (const x of [0.24, 3.82, 11.21, 14.29]) {
    box(x - 0.17, 1.03, -0.05, x + 0.17, 7.48, 0.18, brick)
    trimBands(f, x, x, [
      [0.93, 1.06, 0.24, -0.05, 0.25, white],
      [-0.6, 0.93, 0.23, -0.05, 0.22, white],
      [6.65, 6.75, 0.25, -0.05, 0.25, edge],
    ])
  }
  for (const x of [9.7, 11.57, 14.02]) {
    const h = x < 11 ? 2.99 : 2.68
    box(x - 0.045, h - 0.25, 0, x + 0.045, h, 0.34, iron)
    disc(f, x, h, 0.155, 0.36, white)
  }
  crown(f)
}

export function draw(batch, spec) {
  const f = rowFrame(batch, spec.ring[0], spec.ring[1], -0.68)
  nave(f, spec.fit)
  dome(f, spec.fit.dome)
  // The photograph crops the west end. Only the shoulder and high inset roof
  // are constrained here; keep this return free of conjectural openings.
  f.box(14.07, -0.6, -7.33, f.length, 8.32, -0.02, brick)
  f.box(14.17, -0.55, -0.03, f.length, 0.91, 0.06, white)
  f.box(14.17, 6.5, -0.03, f.length, 6.73, 0.06, trim)
  f.box(14.1, 8.32, -7.38, f.length, 8.5, -0.02, trim)
  f.box(14.12, 8.5, -7.17, 17.56, 15.57, -3.15, brick)
  f.box(14.04, 15.57, -7.23, 17.64, 15.8, -3.09, trim)
  const corners = [[14.04, -3.09], [17.64, -3.09], [17.64, -7.23], [14.04, -7.23]]
  for (let i = 0; i < 4; i++) {
    const [x, z] = corners[i], [a, b] = corners[(i + 1) % 4]
    f.face([[x, 15.8, z], [a, 15.8, b], [15.7, 16.76, -4.7]], roofTile, 5, 1 - i * 0.07)
  }
  front(f, spec.fit)
}
