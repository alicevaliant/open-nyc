import earcut from 'earcut'
import { TILE } from './geo.js'
import { rowFrame } from './row-frame.js'

function panel({ face }, l, y, r, t, z, color, kind = 0) {
  face([[l, y, z], [r, y, z], [r, t, z], [l, t, z]], color, kind)
}

function plan(ring) {
  const [[a, b], [c, d]] = ring
  const s = TILE / 4096 / Math.hypot(c - a, d - b)
  return ring.map(([x, z]) => [
    ((x - a) * (c - a) + (z - b) * (d - b)) * s,
    ((x - a) * (d - b) - (z - b) * (c - a)) * s,
  ])
}

// Both street edges step back under one low roof. Keep the rear notches
// of the original footprint, even where the lidar strips end in clutter.
function shell({ face, box }, { ring, fit }) {
  const outline = plan(ring)
  function lift(points, y, h, start, color) {
    const cap = points.map(([x, d]) => [x, h, -d])
    const ids = earcut(points.flat())
    for (let i = 0; i < ids.length; i += 3)
      face(ids.slice(i, i + 3).map(j => cap[j]), roof, 5)
    for (let i = start; i < cap.length; i++) {
      const a = cap[i], b = cap[(i + 1) % cap.length]
      face([[a[0], y, a[2]], [b[0], y, b[2]], b, a], color)
    }
  }
  lift(outline, -0.5, fit.cornice, 2, brick)
  const inset = [[0, 2.3], [28.15, 2.3], [28.15, 30.9], [15.1, 30.9],
    [15.1, 29.1], [9.3, 29.1], [9.3, 27.9], [1.5, 27.9], [1.5, 23], [0, 23]]
  lift(inset, fit.cornice, fit.roof, 0, 0x917d70)
  for (const [x, d, w, depth, height] of fit.raises)
    box(x, fit.roof, -d - depth, x + w, height, -d, 0x817973)
}

const brick = 0xa28d78, stone = 0xc6b39b, light = 0xdbcab1, shade = 0x816e60
const steel = 0x999fa6, dark = 0x372f2b, roof = 0x706a64, glass = 0x506474

// Heads share the jamb plane. A rectangular light is cut out down to its
// sill; for the arcade only, fill the corners above a curved glass fan.
function tier(f, holes, y, t, arch = false) {
  const { face } = f
  let start = 0
  for (const [x, radius] of holes) {
    const l = x - radius, r = x + radius
    panel(f, start, y, l, t, 0, stone)
    start = r
    const spring = arch ? t - radius : t
    const corners = [[l, y], [r, y], [r, spring], [l, spring]]
    for (let i = 0; i < 4; i++) {
      if (arch && i === 2) continue
      const a = corners[i], b = corners[(i + 1) % 4]
      face([[...a, 0], [...b, 0], [...b, -0.27], [...a, -0.27]], i === 0 ? light : shade)
    }
    panel(f, l, y, r, spring, -0.27, glass, 9.375)
    for (const a of [l, r - 0.085]) panel(f, a, y, a + 0.085, spring, -0.18, dark)
    const rail = y + (spring - y) * 0.48
    panel(f, l, rail, r, rail + 0.098, -0.145, dark)
    panel(f, l, spring - 0.09, r, spring, -0.15, dark)
    if (!arch) continue
    const curve = (i, rad, z) => [x + rad * Math.cos(i * Math.PI / 8), spring + rad * Math.sin(i * Math.PI / 8), z]
    for (let i = 0; i < 8; i++) {
      const a = curve(i, radius, 0), b = curve(i + 1, radius, 0)
      const u = curve(i, radius, -0.27), v = curve(i + 1, radius, -0.27)
      face([[x, spring, -0.27], u, v], glass, 9.375)
      face([u, v, b, a], shade)
      const fill = [a, b]
      if (i !== 3) fill.push([b[0], t, 0])
      if (i !== 4) fill.push([a[0], t, 0])
      face(fill, stone)
      face([a, b, curve(i + 1, radius + 0.18, 0.14), curve(i, radius + 0.18, 0.14)], light)
    }
    f.box(x - 0.105, t - 0.04, -0.04, x + 0.105, t + 0.24, 0.18, light)
  }
  panel(f, start, y, f.length, t, 0, stone)
}

function base(f, greene) {
  const { length: w, box } = f
  const bays = greene ? [0, 6.94, 11.18, 15.52, 19.88, 24.2, w] : [0, 7.75, 15.62, 23.38, w]
  panel(f, 0, -0.5, w, 9.5, 0, stone)
  for (let i = 1; i < bays.length; i++) {
    const l = bays[i - 1] + 0.65, r = bays[i] - 0.65
    const grille = !greene && i === 2
    panel(f, l, 0.08, r, 3.98, 0.04, 0x282526)
    for (let u = l + 0.12; u < r; u += 0.23) panel(f, u, 0.1, u + 0.042, 3.91, 0.083, 0x584d43)
    for (let y = 0.24; y < 3.9; y += 0.27) panel(f, l, y, r, y + 0.051, 0.104, 0x584d43)
    panel(f, l, 5.29, r, 8.39, 0.05, dark)
    if (grille) {
      for (let y = 5.38; y < 8.28; y += 0.16) panel(f, l, y, r, y + 0.072, 0.124, 0x635d56)
    } else {
      const n = r - l > 4 ? 3 : 1
      const stride = (r - l - 0.1) / n
      for (let j = 0; j < n; j++) {
        const u = l + j * stride
        panel(f, u + 0.16, 5.47, u + stride - 0.07, 8.21, 0.063, glass, 9.375)
        if (j) box(u - 0.07, 5.31, 0, u + 0.16, 8.39, 0.18, dark)
      }
    }
  }
  for (const x of bays.slice(1, -1)) {
    box(x - 0.68, 0, 0, x + 0.68, 8.21, 0.15, stone)
    for (const y of [2.88, 5.9, 7.3]) panel(f, x - 0.68, y, x + 0.68, y + 0.18, 0.164, shade)
    box(x - 0.77, 7.93, 0, x + 0.77, 8.32, 0.27, light)
    for (let j = -2; j <= 2; j++) panel(f, x + j * 0.27 - 0.074, 8.01, x + j * 0.27 + 0.074, 8.25, 0.29, shade)
    box(x - 0.29, 5.91, 0.1, x + 0.29, 6.09, 0.4, dark)
    if (greene) panel(f, x - 0.21, 5.9, x + 0.21, 5.98, 0.412, 0xffdd99, 9.25)
  }
  // The metal strip folds round the shared arris into the horizontal ribbon.
  box(0, 3.94, 0.02, w, 5.23, 0.31, steel)
  box(0, 3.88, 0.01, w, 3.97, 0.38, 0x555559)
  const l = greene ? 0 : w - 0.77
  box(l, 3.92, -0.04, l + 0.77, 39.8, 0.36, steel)
  panel(f, l + 0.14, 3.03, l + 0.71, 3.55, 0.24, dark)
}

function street(f, axes, fit, greene) {
  const { box, length: w } = f
  base(f, greene)
  let last = 9.5
  for (const [i, y] of fit.sills.entries()) {
    if (y > last) panel(f, 0, last, w, y, 0, stone)
    last = y + (i === 6 ? 2.39 : 2.72)
    tier(f, axes.map(x => [x, 0.68]), y, last)
    if (i >= 2) for (const [l, r] of [[0, 7.34], [w - 7.15, w]]) box(l, y - 0.15, -0.01, r, y, 0.11, light)
  }
  panel(f, 0, last, w, 37.1, 0, stone)
  const arches = greene ? axes : [...axes.slice(0, 3), 9.74, 12.04, 14.34, 16.64, 18.94, 21.24, ...axes.slice(-3)]
  tier(f, arches.map(x => [x, 0.7]), 37.1, 39.27, true)
  panel(f, 0, 39.27, w, fit.cornice, 0, stone)
  for (const [y, t, z, color] of [
    [8.35, 8.61, 0.27, shade], [8.61, 8.94, 0.39, light], [8.94, 9.24, 0.22, stone],
    [12.65, 12.8, 0.22, shade], [12.8, 13.04, 0.33, light], [13.04, 13.18, 0.24, shade],
    [35.45, 35.76, 0.29, light], [35.86, 36.18, 0.23, shade], [36.18, 36.47, 0.34, light],
    [39.68, 39.88, 0.26, dark], [40.55, 40.81, 0.88, dark], [40.81, fit.cornice, 1.08, shade],
  ]) box(0, y, -0.05, w, t, z, color)
  for (let x = 0.35; x < w - 0.1; x += 0.92) box(x - 0.13, 39.84, 0, x + 0.13, 40.56, 0.75, dark)
  for (let x = 0.1; x < w - 0.1; x += 0.26) panel(f, x, 8.64, x + 0.12, 8.9, 0.407, shade)
  for (const x of [7.5, w - 7.21]) {
    for (const y of [12.62, 35.38]) {
      box(x - 0.31, y - 0.53, 0, x + 0.31, y, 0.17, shade)
      box(x - 0.51, y - 0.21, 0, x + 0.51, y, 0.28, light)
    }
  }
}

export function draw(batch, spec) {
  const { ring: [a, b, c], fit } = spec
  const front = rowFrame(batch, a, b, -0.68)
  shell(front, spec)
  const w = front.length
  // Close the mitres on the two separately aligned walls.
  for (const [y, h, depth, color] of [
    [3.88, 3.97, 0.38, dark], [3.97, 39.8, 0.36, steel],
    [40.55, 40.81, 0.88, dark], [40.81, fit.cornice, 1.08, shade],
  ]) front.box(w - 0.025, y, -0.018, w + depth, h, depth + 0.01, color)
  street(front, fit.washington, fit, false)
  street(rowFrame(batch, b, c, -0.68), fit.greene, fit, true)
}
