import earcut from 'earcut'
import { rowFrame } from './row-frame.js'
import { TILE } from './geo.js'

const brick = 0xad7161, clay = 0x97584a, oxblood = 0x763e36, pale = 0xf3dfc4,
  limestone = 0xdac1a3, shade = 0xad8b74, bronze = 0x3d312e, glass = 0x626062,
  slate = 0x766962

function panel({ face }, l, b, r, t, z, color, kind = 0) {
  face([[l, b, z], [r, b, z], [r, t, z], [l, t, z]], color, kind)
}

function mass(f, ring, levels) {
  const [west, middle, corner, deck, shoulder, peak] = levels
  const { length: w, face, box } = f
  const [[a, b], [c, d]] = ring, k = TILE / 4096
  const u = (c - a) * k / w, v = (d - b) * k / w
  // Coordinates here are x along East 80th, depth along Lexington.
  const plan = ring.map(([x, z]) => [((x - a) * u + (z - b) * v) * k,
    ((x - a) * v - (z - b) * u) * k])
  const east = z => [w + z * (plan[2][0] - w) / plan[2][1], z]
  function step(outline, lo, hi, skipStreet = true) {
    const pt = ([x, z], h) => [x, h, -z]
    const indices = earcut(outline.flat())
    for (let i = 0; i < indices.length; i += 3)
      face(indices.slice(i, i + 3).map(j => pt(outline[j], hi)), slate, 5)
    for (let i = skipStreet ? 2 : 0; i < outline.length; i++) {
      const p = outline[i], q = outline[(i + 1) % outline.length]
      face([pt(p, lo), pt(q, lo), pt(q, hi), pt(p, hi)], brick, 0, i % 2 ? 0.86 : 0.94)
    }
  }
  step(plan, -0.64, west)
  step([[9.5, 0], [w, 0], east(19.1), [20, 19.1], [20, 27.2], [3.88, 27.2],
    [3.88, 12], [3.4, 12], [3.4, 1.68], [9.5, 1.68]], west, middle)
  step([[14.9, 0], [w, 0], east(14.52), [19.14, 14.52], [19.14, 26.85],
    [4.22, 26.85], [4.22, 2.04], [14.9, 2.04]], middle, corner)
  step([[5.48, 3.23], [19.68, 3.23], [19.68, 12.98], [17.83, 12.98],
    [17.83, 23.67], [6.08, 23.67], [6.08, 10.25], [5.48, 10.25]], corner, deck, false)
  box(7.8, deck - 0.02, -16.85, 15.32, 49.27, -14.07, clay)
  box(10.32, deck - 0.01, -12.9, 18.67, shoulder, -4.17, brick)
  box(11.47, shoulder - 0.04, -10.75, 17.72, peak, -5.27, clay)
  for (const [l, r, near, far] of [[9.92, 12.22, 6.28, 8.07], [13.87, 15.39, 10.24, 12.74]]) {
    box(l, deck - 0.04, -far, r, 63.12, -near, clay)
    box(l - 0.1, 62.91, -far - 0.1, r + 0.1, 63.3, 0.1 - near, slate, 5)
  }
  return (x, depth) => [a + (x * u + depth * v) / k, b + (x * v - depth * u) / k]
}

// Cut rectangular holes per elevation. The two facades share levels, not bay counts.
function windowRow(f, openings, y, xs, h = 2.04) {
  for (const spec of xs) {
    const [x, w = 1.1, pair] = Array.isArray(spec) ? spec : [spec]
    const l = x - w / 2, r = x + w / 2, b = y - h / 2, t = y + h / 2
    const points = [[l, b], [r, b], [r, t], [l, t]]
    openings.push({ l, r, b, t, points })
    for (let i = 0; i < 4; i++) {
      const a = points[i], c = points[(i + 1) % 4]
      f.face([[...a, 0], [...c, 0], [...c, -0.18], [...a, -0.18]], i === 0 ? limestone : oxblood)
    }
    panel(f, l, b, r, t, -0.18, bronze)
    panel(f, l + 0.062, b + 0.065, r - 0.062, t - 0.065, -0.16, glass, 9.375)
    const divisions = pair ? 6 : 3
    for (let i = 1; i < divisions; i++) {
      const p = l + (i / divisions) * w, a = i === 3 ? 0.049 : 0.015
      panel(f, p - a, b, p + a, t, -0.127, bronze)
    }
    for (const j of [-1, 0, 1]) {
      const p = y + j * h / 4, a = j ? 0.016 : 0.038
      panel(f, l, p - a, r, p + a, -0.112, bronze)
    }
    panel(f, l - 0.052, b - 0.064, r + 0.052, b, 0.021, limestone)
    panel(f, l - 0.052, t, r + 0.052, t + 0.098, 0.019, clay)
  }
}

// Run crossed brick courses over the solid areas only. Clip each slanted
// band to the edges of the windows it would otherwise bridge.
function diamonds(f, holes, l, r, b, t) {
  for (const s of [-1, 1]) {
    for (let i = -Math.ceil((t - b) / 2); i <= Math.ceil((r - l + t - b) / 2); i++) {
      const x = y => l + 2 * i + s * (y - b)
      const at = p => b + s * (p - l - 2 * i)
      let spans = [[Math.max(b, at(s > 0 ? l : r)), Math.min(t, at(s > 0 ? r : l))]]
      for (const hole of holes) {
        if (hole.b > t || hole.t < b) continue
        const a = Math.max(hole.b, at(s > 0 ? hole.l : hole.r) - 0.085)
        const c = Math.min(hole.t, at(s > 0 ? hole.r : hole.l) + 0.085)
        if (a < c) spans = spans.flatMap(([y, h]) => [[y, Math.min(a, h)], [Math.max(c, y), h]])
          .filter(([y, h]) => h - y > 0.03)
      }
      const z = s > 0 ? 0.025 : 0.034
      for (const [y, h] of spans) if (h - y > 0.03)
        f.face([[x(y) - 0.078, y, z], [x(y) + 0.078, y, z], [x(h) + 0.078, h, z],
          [x(h) - 0.078, h, z]], oxblood)
    }
  }
}

function elevation(f, side) {
  const { length: w, face, box } = f
  const holes = []
  const row = (y, xs, h) => windowRow(f, holes, y, xs, h)
  const duo = x => [x, 1.87, true]
  const high = side ? 14.52 : 14.9, mid = side ? 19.1 : 9.5
  const outline = side
    ? [[0, 4], [w, 4], [w, 35.55], [mid, 35.55], [mid, 39.07], [high, 39.07], [high, 42.82], [0, 42.82]]
    : [[0, 4], [w, 4], [w, 42.82], [high, 42.82], [high, 39.07], [mid, 39.07], [mid, 35.55], [0, 35.55]]
  const lower = side ? [2.52, 4.07, 7.78, 10.45, 12.36, duo(15.5), [18.43, 0.83], duo(21.4)]
    : [11.46, 12.65, 16.8, 18.35]
  row(5.36, side ? lower : [duo(2.3), ...lower.slice(2)], 2.03)
  row(8.73, side ? lower : [1.42, 3.07, 4.91, ...lower], 2.03)
  row(12.04, side ? [...lower, 24.2, 25.99] : [duo(2.36), ...lower])
  const normal = side
    ? [3, 6.65, [10.18, 0.86], [12.12, 0.86], duo(15.19), [18.19, 0.76], duo(20.98), 23.72, 25.64]
    : [1.46, 3.29, [5.09, 0.85], duo(7.86), [11.11, 0.87], duo(13.85), 17.27, 19.93]
  for (const y of [15.57, 19.01, 22.46, 25.88]) row(y, normal)
  row(30.01, side ? [2.71, 6.03, 9.72, 11.56, 14.01, 15.87, 18.38, 20.47, 22.97, 25.4]
    : [2.25, 5.03, 8.33, 11.55, 14.33, 17.21, 19.86])
  row(33.45, side ? [2.46, 4.94, 7.2, 9.48, 11.52, 13.57, 15.75, 17.96, 20.13, 22.74, 25.02]
    : [2.18, 3.85, duo(7.52), [10.92, 0.85], 12.78, 14.72, 17.27, 19.87])
  row(36.92, side ? [2.42, 4.84, 7.06, 9.47, 11.37, 13.44] : [12.51, 14.79, 17.28, 19.86])
  row(side ? 40.33 : 40.57, side ? [3.44, 6.9, 11.92] : [17.1, 19.68])
  const wall = [...outline], starts = []
  for (const { points } of holes) {
    starts.push(wall.length)
    wall.push(...points)
  }
  const idx = earcut(wall.flat(), starts)
  for (let i = 0; i < idx.length; i += 3)
    face(idx.slice(i, i + 3).map(j => [...wall[j], 0]), side ? clay : brick)
  diamonds(f, holes, 0.4, w - 0.4, 4.2, 11.03)

  // Pale plinth, interlocking corner stones and the continuous high belt.
  panel(f, 0, -0.64, w, 4, 0, limestone)
  for (let i = 1; i <= 7; i++) panel(f, 0, i * 0.5, w, i * 0.5 + 0.023, 0.013, shade)
  if (!side) {
    for (const x of [12.9, 14.63]) {
      panel(f, x - 0.61, 0.34, x + 0.61, 3.05, 0.027, bronze)
      panel(f, x - 0.52, 0.48, x + 0.52, 2.94, 0.046, glass, 9.375)
      for (const y of [1.2, 1.8, 2.4]) panel(f, x - 0.59, y, x + 0.59, y + 0.043, 0.062, bronze)
      for (const u of [x - 0.21, x + 0.21]) panel(f, u, 0.48, u + 0.038, 2.94, 0.071, bronze)
    }
  }
  for (const y of [3.87, 28.29]) {
    box(0, y, -0.02, w, y + 0.15, 0.27, bronze)
    box(0, y + 0.15, -0.01, w, y + 0.23, 0.2, pale)
  }
  for (let i = 0; i < 43; i++) {
    const width = 0.4 + (i % 2) * 0.19 + Math.max(0, 6 - i) * 0.17
    panel(f, side ? 0 : w - width, i, side ? width : w, Math.min(i + 1, 42.8), 0.055, pale)
  }
  for (const [l, r, y] of side ? [[0, high, 42.82], [high, mid, 39.07], [mid, w, 35.55]]
    : [[0, mid, 35.55], [mid, high, 39.07], [high, w, 42.82]]) {
    box(l, y - 0.26, -0.25, r, y, 0.17, limestone)
    box(l, y - 0.32, -0.06, r, y - 0.23, 0.22, bronze)
    for (let x = l + 0.48; x < r - 0.15; x += 1.21)
      box(x - 0.117, y - 0.69, -0.01, x + 0.117, y - 0.32, 0.234, shade)
  }
}

function bay(f) {
  const { box, face } = f
  for (const x of [15.9, 17.58, 19.27]) box(x - 0.105, 3.72, -0.015, x + 0.105, 9.98, 0.166, pale)
  box(15.8, 9.98, -0.06, 19.37, 10.24, 0.24, pale)
  box(15.66, 10.24, -0.06, 19.51, 10.35, 0.31, limestone)
  box(15.57, 3.03, -0.015, 19.6, 3.87, 0.4, shade)
  for (const y of [2.94, 3.77]) box(15.55, y, -0.06, 19.62, y + 0.11, 0.56, pale)
  for (const x of [16.8, 18.35]) {
    box(x - 0.69, 6.52, -0.02, x + 0.69, 7.61, 0.081, limestone)
    face([[x - 0.48, 7.06, 0.106], [x, 6.59, 0.106], [x + 0.48, 7.06, 0.106],
      [x, 7.54, 0.106]], shade)
    panel(f, x - 0.48, -0.12, x + 0.48, 2.94, 0.022, bronze)
    panel(f, x - 0.42, 0.16, x + 0.42, 2.83, 0.053, glass, 9.375)
    panel(f, x - 0.042, 0.05, x + 0.042, 2.88, 0.068, bronze)
  }
  for (let i = 0; i < 5; i++) box(15.62 + i * 0.959, 3, 0.36, 15.72 + i * 0.959, 3.8, 0.47, pale)
}

function crown(f) {
  const { length: w, box, face } = f
  const x = w / 2, y = 54.03
  diamonds(f, [{ l: x - 1.64, r: x + 1.64, b: 51, t: 56 }], 0.14, w - 0.14, 51, 58.22)
  panel(f, x - 1.44, 51.06, x + 1.44, y, 0.063, bronze)
  const at = (i, r) => [x + Math.cos(i * Math.PI / 16) * r, y + Math.sin(i * Math.PI / 16) * r, 0.078]
  for (let i = 0; i < 16; i++) {
    face([[x, y, 0.078], at(i, 1.44), at(i + 1, 1.44)], bronze)
    face([at(i, 1.44), at(i, 1.73), at(i + 1, 1.73), at(i + 1, 1.44)], pale)
  }
  for (const p of [x - 1.58, x, x + 1.58]) {
    box(p - 0.126, 50.93, -0.01, p + 0.126, y, 0.221, pale)
    box(p - 0.21, y - 0.1, -0.03, p + 0.21, y + 0.11, 0.28, limestone)
  }
  for (const y of [51.02, 57.9]) box(0, y, -0.03, w, y + 0.17, 0.25, shade)
  for (let i = 0; i < 8; i++) box(w * i / 8, 58.04, -0.12, w * (i + 0.68) / 8, 58.54, 0.13, brick)
}

export function draw(batch, { ring, fit }) {
  const frame = (a, b) => rowFrame(batch, a, b, -0.68)
  const front = frame(ring[0], ring[1])
  const point = mass(front, ring, fit.levels)
  elevation(front, false)
  elevation(frame(ring[1], ring[2]), true)
  bay(front)
  const corner = point(17.72, 5.27)
  crown(frame(point(11.47, 5.27), corner))
  crown(frame(corner, point(17.72, 10.75)))
}
