import { rowFrame } from '../../row-frame.js'

// Madison Avenue looking in. Local z projects over the pavement; d is depth inside.
export function draw(batch, spec) {
  const { face, box, length: width } = rowFrame(batch, ...spec.ring.slice(0, 2), -0.68)
  const stone = 0x806458, trim = 0xb4977d, dark = 0x503f3c, slate = 0x565962
  const line = (a, b, c, d) => (z) => b + (d - b) * (z - a) / (c - a)
  const south = line(0, width, 44.36, 20.54)
  const wing = line(25.88, -6.48, 44.52, -6.4)
  // Join roof cells on their shared edges. Only expose walls on the perimeter.
  function roof(points, sides) {
    const top = points.map(([x, d, h]) => [x, h, -d])
    face(top, slate, 5)
    for (const i of sides) {
      const a = top[i], b = top[(i + 1) % 4]
      face([[a[0], -1.35, a[2]], [b[0], -1.35, b[2]], b, a], stone, 0, [1, 0.88, 0.76, 0.82][i])
    }
  }
  const ridge = 10.58
  roof([[0, 0, 9.56], [6.2, 0, 12.7], [6.2, 36.6, 12.7], [0.282, 36.6, 9.7]], [0, 2])
  face([[0, -1.35, 0], [0, 9.56, 0], [0.2, 9.66, -25.94], [0.2, -1.35, -25.94]], stone)
  roof([[6.2, 0, 12.7], [ridge, 0, 18.17], [ridge, 36.6, 18.17], [6.2, 36.6, 12.7]], [0, 2])
  roof([[ridge, 0, 18.17], [15, 0, 12.65], [15, 36.6, 12.65], [ridge, 36.6, 18.17]], [0, 2])
  roof([[15, 0, 12.65], [width, 0, 9.75], [south(36.6), 36.6, 9.8], [15, 36.6, 12.65]], [0, 1, 2])
  // The projecting cross gable dies into the northern aisle.
  roof([[wing(25.88), 25.88, 9.68], [6.2, 25.94, 9.71], [6.2, 31.34, 12.54], [wing(31.34), 31.34, 12.54]], [0, 3])
  roof([[wing(31.34), 31.34, 12.54], [6.2, 31.34, 12.54], [6.2, 36.6, 9.79], [wing(36.6), 36.6, 9.79]], [3])
  roof([[wing(36.6), 36.6, 9.79], [south(36.6), 36.6, 9.8], [south(40.2), 40.2, 14.76], [wing(40.2), 40.2, 14.76]], [1, 3])
  roof([[wing(40.2), 40.2, 14.76], [south(40.2), 40.2, 14.76], [20.54, 44.36, 10.08], [-6.4, 44.52, 10.08]], [1, 2, 3])

  const glass = 0x293039, reveal = 0x342b2b, oak = 0x53382f
  const panel = (l, y, r, h, z, color, kind = 0) =>
    face([[l, y, z], [r, y, z], [r, h, z], [l, h, z]], color, kind)
  function stroke(x, y, u, v, z, w, color) {
    const t = w / (2 * Math.hypot(u - x, v - y))
    const dx = (v - y) * t, dy = (x - u) * t
    face([[x + dx, y + dy, z], [u + dx, v + dy, z], [u - dx, v - dy, z], [x - dx, y - dy, z]], color)
  }
  // A pointed arch on either the Madison or the 35th Street plane.
  function lancet(x, bottom, top, w, rise, z, side = false, color = glass, border = 0.12) {
    const p = (u, y, t) => side ? [z + t, y, -x - u] : [x + u, y, z + t]
    const row = (i, e, t) => {
      const q = i / 6 - 1
      return p((w / 2 + e) * q, top - rise + (rise + e) * Math.sqrt(1 - Math.abs(q)), t)
    }
    const toe = (i, e, t) => p((w / 2 + e) * (i / 6 - 1), bottom - e, t)
    const kind = color === glass ? 9.375 : 0
    for (let i = 0; i < 12; i++) {
      const a = row(i, 0, 0), b = row(i + 1, 0, 0)
      face([toe(i, 0, 0), toe(i + 1, 0, 0), b, a], color, kind)
      face([a, b, row(i + 1, 0, 0.1), row(i, 0, 0.1)], dark)
      face([row(i, 0, 0.1), row(i + 1, 0, 0.1), row(i + 1, border, 0.1), row(i, border, 0.1)], trim)
    }
    for (const i of [0, 12]) {
      face([toe(i, 0, 0), row(i, 0, 0), row(i, 0, 0.1), toe(i, 0, 0.1)], dark)
      face([toe(i, 0, 0.1), row(i, 0, 0.1), row(i, border, 0.1), toe(i, border, 0.1)], trim)
    }
    face([toe(0, border, 0.1), toe(12, border, 0.1), toe(12, 0, 0.1), toe(0, 0, 0.1)], trim)
  }
  function gable(l, r, y, h, z, w) {
    const m = (l + r) / 2
    face([[l, y, z], [r, y, z], [m, h, z]], stone)
    for (const x of [l, r]) {
      stroke(x, y, m, h, z + 0.02, w, dark)
      stroke(x, y + 0.09, m, h + 0.09, z + 0.04, w * 0.54, trim)
    }
    box(m - 0.07, h, z - 0.13, m + 0.07, h + 0.88, z + 0.1, dark)
    box(m - 0.29, h + 0.54, z - 0.1, m + 0.29, h + 0.67, z + 0.13, dark)
  }
  // Nave: four tall lights under a radiating wheel, against the raised coping.
  gable(5.4, 15.14, 12.28, 19.28, 0.08, 0.37)
  lancet(10.32, 6.35, 15.38, 4.36, 3.14, 0.135, false, reveal, 0.43)
  for (let j = 0; j < 4; j++) {
    const x = 8.72 + j * 1.07
    lancet(x, 6.44, j === 0 || j === 3 ? 11.62 : 11.99, 0.94, 0.93, 0.18, false, glass, 0.08)
    for (const y of [7.6, 9.13, 10.59]) panel(x - 0.45, y, x + 0.45, y + 0.058, 0.23, dark)
  }
  for (let i = 0; i < 12; i++) {
    const spoke = (j, r) => [10.32 + r * Math.cos(j * Math.PI / 6), 13.22 + r * Math.sin(j * Math.PI / 6)]
    stroke(...spoke(i, 0.25), ...spoke(i, 1.33), 0.25, 0.083, trim)
    for (const r of [0.25, 1.33]) stroke(...spoke(i, r), ...spoke(i + 1, r), 0.26, 0.12, trim)
  }
  // Projecting gabled vestibule, low lean-to returns and a glimpse of the flanking doors.
  box(6, 0.05, -0.1, 14.54, 3.15, 1.32, stone)
  for (const [l, r] of [[6, 8.1], [12.54, 14.54]]) {
    face([[l, 3.15, 1.4], [r, 3.15, 1.4], [r, 5.04, 0.02], [l, 5.04, 0.02]], slate, 5)
    panel(l + 0.41, 0.1, r - 0.41, 2.83, 1.36, reveal)
    box(l + 0.33, 2.83, 1.29, r - 0.33, 3.04, 1.42, trim)
  }
  box(8.1, 0.05, 0.1, 12.54, 3.83, 1.59, stone)
  gable(8.1, 12.54, 3.83, 7.32, 1.60, 0.35)
  for (const x of [8.1, 12.54])
    face([[x, 3.83, 1.60], [10.32, 7.32, 1.60], [10.32, 7.32, 0.1], [x, 3.83, 0.1]], slate, 5)
  lancet(10.32, 0.3, 5.57, 2.69, 2.29, 1.65, false, reveal, 0.3)
  for (const x of [9.73, 10.91]) panel(x - 0.56, 0.32, x + 0.56, 3.34, 1.68, oak)
  for (let i = 0; i < 3; i++) box(6, 0, 1.32, 14.54, 0.12 * (3 - i), 1.88 + 0.29 * i, trim)
  // Square corner tower. Staggered stone patches over the two photographed faces.
  const left = 14.81, mid = (left + width) / 2
  box(left, -1.35, -6.7, width, 27.12, 0.16, stone)
  const ashlar = [0x876b60, 0x90796a, 0x69524c, 0x71574e, 0x836755, 0xa0866e, 0x664e43]
  for (let i = 0; i < 68; i++) {
    const y = i * 0.398
    for (let j = 0; j < 6; j++) {
      const l = 0.36 + j * 0.86 + (i % 2) * 0.32
      const color = ashlar[(i * 3 + i * j + j * 5 + i * i) % ashlar.length]
      panel(left + l, y, left + l + 0.84, y + 0.381, 0.172, color)
      face([[width + 0.012, y, -l], [width + 0.012, y, -l - 0.84], [width + 0.012, y + 0.381, -l - 0.84], [width + 0.012, y + 0.381, -l]], color, 0, 0.9)
    }
  }
  for (const [y, h, t] of [[5.38, 0.21, 0.08], [9.35, 0.3, 0.08], [11.85, 0.19, 0.09], [17.81, 0.26, 0.16], [18.18, 0.12, 0.08], [19.24, 0.24, 0.1], [26.65, 0.17, 0.13], [26.9, 0.31, 0.25]])
    box(left - t, y, -6.7 - t, width + t, y + h, 0.16 + t, trim)
  for (const x of [left, width]) for (const d of [-6.47, 0]) {
    for (const [lo, hi, r] of [[0, 6, 0.65], [6, 12.12, 0.55], [12.12, 17.76, 0.41]]) {
      box(x - r, lo, d - r, x + r, hi, d + r, stone)
      box(x - r - 0.04, hi - 0.27, d - r - 0.04, x + r + 0.04, hi, d + r + 0.04, trim)
    }
  }
  lancet(mid, 0.15, 4.14, 2.1, 1.62, 0.225, false, reveal, 0.34)
  for (const x of [mid - 0.47, mid + 0.47]) panel(x - 0.435, 0.15, x + 0.435, 2.43, 0.25, oak)
  for (const side of [false, true]) {
    const z = side ? width + 0.05 : 0.215, x = side ? 3.35 : mid
    for (const off of [-0.48, 0.48]) {
      lancet(x + off, 6.17, 7.96, 0.7, 0.75, z, side)
      lancet(x + off, 9.77, 11.53, 0.67, 0.68, z, side)
      lancet(x + off, 12.39, 15.43, 0.76, 0.83, z, side)
    }
    lancet(x, 19.55, 25.31, 2.78, 2.27, z, side, reveal, 0.28)
    for (const off of [-0.87, 0, 0.87])
      lancet(x + off, 19.62, off ? 23.08 : 23.61, 0.66, 0.85, z + 0.055, side, glass, 0.095)
    lancet(x, 23.93, 24.71, 0.53, 0.4, z + 0.064, side, glass, 0.07)
  }
  // The spire tip above the laser envelope is a photographic estimate.
  function pinnacle(x, d, y, r, top, radius, tint) {
    const point = (i, h, s) => [x + s * Math.sin(i * Math.PI / 4), h, d + s * Math.cos(i * Math.PI / 4)]
    for (let i = 0; i < 8; i++) {
      const p = [point(i, y, r), point(i + 1, y, r), point(i + 1, top, radius)]
      if (radius) p.push(point(i, top, radius))
      face(p, tint, 0, 0.78 + Math.cos(i * Math.PI / 4) * 0.22)
    }
  }
  const cz = -3.23
  for (let i = 0; i < 4; i++) {
    const pt = (k, h, s) => [mid + s * Math.sin((k + 0.5) * Math.PI / 2), h, cz + s * Math.cos((k + 0.5) * Math.PI / 2)]
    face([pt(i, 27.21, 4.4), pt(i + 1, 27.21, 4.4), pt(i + 1, 31.8, 2.89), pt(i, 31.8, 2.89)], stone, 0, 0.93 - 0.07 * i)
  }
  pinnacle(mid, cz, 30.19, 3.22, 54.4, 0, stone)
  for (let i = 0; i < 4; i++) {
    const x = mid + 2.29 * Math.sin(i * Math.PI / 2), d = cz + 2.29 * Math.cos(i * Math.PI / 2)
    box(x - 0.55, 30.52, d - 0.55, x + 0.55, 36.24, d + 0.55, stone)
    pinnacle(x, d, 36.24, 0.95, 40.2, 0, trim)
    if (i === 0 || i === 1) lancet(i ? -d : x, 31.78, 35.93, 0.57, 0.78, (i ? x : d) + 0.59, !!i, reveal)
  }
  box(mid - 0.08, 54.2, cz - 0.08, mid + 0.08, 55.6, cz + 0.08, dark)
  box(mid - 0.39, 55.08, cz - 0.09, mid + 0.39, 55.21, cz + 0.09, dark)

  // East 35th: continue the cropped rhythm over the nave only.
  for (let i = 0; i < 5; i++) {
    const d = 9.48 + i * 5.64, x = south(d)
    lancet(d, 1.93, 8.85, 2.65, 2.25, x + 0.026, true, glass, 0.27)
    box(x, 1.85, -d - 0.07, x + 0.13, 7.73, -d + 0.07, trim)
    box(x, 1.71, -d - 1.61, x + 0.23, 1.96, -d + 1.61, trim)
    box(x - 0.1, 0, -d - 3.27, x + 0.47, 7.65, -d - 2.37, stone)
    box(x - 0.11, 7.58, -d - 3.32, x + 0.56, 7.88, -d - 2.32, trim)
    const p = (t, y, z) => [x + z, y, -d - t]
    face([p(-1.54, 10, -0.6), p(1.54, 10, -0.6), p(0, 13.24, -0.6)], stone)
    for (const q of [-1, 1]) {
      face([p(1.54 * q, 10, -0.6), p(0, 13.24, -0.6), p(0, 13.24, -6.35), p(1.54 * q, 10, -6.35)], slate, 5, q < 0 ? 1 : 0.72)
      face([p(1.76 * q, 9.97, -0.46), p(0, 13.5, -0.46), p(0, 13.16, -0.46), p(1.44 * q, 9.97, -0.46)], trim)
    }
    lancet(d, 10.18, 12.43, 1, 1.04, x - 0.53, true)
  }
}
