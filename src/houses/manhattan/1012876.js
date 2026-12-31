import { TILE } from '../../geo.js'
import { brickFace, rowFrame } from '../../row-frame.js'
import { lettering } from '../../lettering.js'
import { panel } from '../../kit/panel.js'
import { bars } from '../../kit/bars.js'
import { trimBands } from '../../kit/trim.js'

const brick = 0xb25e54, red = 0x873f36, shade = 0x512f2b, slate = 0x72858c
const iron = 0x23272a, ivory = 0xece8dc, lintel = 0xb7b5a7

function roof({ face, box, length: w }, ring, { low, base, slopes, crossfall }) {
  const [a, b, , d] = ring, scale = (TILE / 4096) ** 2 / w
  const u = (b[0] - a[0]) * scale, v = (b[1] - a[1]) * scale
  const drift = (d[0] - a[0]) * u + (d[1] - a[1]) * v
  const length = (d[0] - a[0]) * v - (d[1] - a[1]) * u
  function section(t) {
    return [0, w].map((offset) => {
      const x = offset + drift * t / length
      return [x, base + x * crossfall + slopes[+(t > low)] * (t - low), -t]
    })
  }
  const foot = ([x, , z]) => [x, -0.52, z]
  let row = section(0)
  for (const next of [section(low), section(length)]) {
    face([row[0], row[1], next[1], next[0]], 0x706966, 5)
    for (const i of [0, 1]) face([foot(row[i]), foot(next[i]), next[i], row[i]], red)
    row = next
  }
  face([foot(row[0]), foot(row[1]), row[1], row[0]], red)
  for (const [l, d, r, back, y] of [[1.89, 8.97, 3.92, 12.42, 11.49], [0.31, 19, 2.8, 21.6, 12.85]]) {
    box(l, 10.4, -back, r, y - 0.1, -d, 0x89796c)
    box(l - 0.05, y - 0.1, -back - 0.05, r + 0.05, y, -d + 0.05, 0x888987, 5)
  }
}

// Cut each bay through the street wall. The vault returns to the same depth as the jambs.
function opening(f, x, r, sill, piers) {
  const { box, face } = f, arch = !!piers
  const l = x - r, right = x + r, h = arch ? 9.16 : 7.02, z = -0.18
  for (const a of [l, right]) {
    face([[a, sill, 0], [a, h, 0], [a, h, z], [a, sill, z]], shade)
    box(a - 0.027, sill, z, a + 0.027, h, -0.07, iron)
  }
  box(l - 0.08, sill - 0.07, z, right + 0.08, sill, 0.072, lintel)
  face([[l, sill, z], [right, sill, z], [right, h, z], [l, h, z]], 0x38434b, 9.375)
  for (let n = 1; n <= 5; n++) {
    const y = h - (5 - n) * 0.374
    box(l, y - 0.04, z, right, y + 0.022, -0.059, iron)
  }
  if (!arch) {
    face([[l, h, z], [right, h, z], [right, h, 0], [l, h, 0]], shade)
    return
  }
  const p = (i, radius, depth) => [x + radius * Math.cos(i * Math.PI / 20), h + radius * Math.sin(i * Math.PI / 20), depth]
  for (let i = 0; i < 20; i++) {
    const a = p(i, r, 0), b = p(i + 1, r, 0)
    face([a, b, [b[0], h + r + 0.1, 0], [a[0], h + r + 0.1, 0]], brick, brickFace)
    face([a, b, p(i + 1, r, z), p(i, r, z)], shade)
    face([[x, h, z], p(i, r, z), p(i + 1, r, z)], 0x596673, 9.375)
    // The dark lining continues the two stiles around the inside of the pale ring.
    face([p(i, r, -0.07), p(i + 1, r, -0.07), p(i + 1, r - 0.04, -0.07), p(i, r - 0.04, -0.07)], iron)
    face([p(i, r - 0.04, -0.07), p(i + 1, r - 0.04, -0.07), p(i + 1, r - 0.04, z), p(i, r - 0.04, z)], iron)
    const key = i === 9 || i === 10, t = r + (key ? 0.39 : 0.235), out = key ? 0.162 : 0.122
    face([p(i, r, out), p(i + 1, r, out), p(i + 1, t, out), p(i, t, out)], key ? slate : i % 2 ? ivory : 0xdbd7c8)
    for (const s of [r, t]) face([p(i, s, out), p(i + 1, s, out), p(i + 1, s, 0), p(i, s, 0)], lintel)
  }
  // Only the broad centre lunette is crossed by another horizontal rail.
  if (r > 0.5) {
    const half = Math.sqrt(r * r - 0.25 ** 2)
    box(x - half, h + 0.221, z, x + half, h + 0.276, -0.059, iron)
  }
  for (const [a, b] of [[piers[0], l], [right, piers[1]]]) {
    const span = b - a, count = Math.round(span / 0.12)
    trimBands(f, a, b, [
      [h - 0.32, h - 0.07, 0, 0, 0.066, shade],
      [h - 0.32, h - 0.274, 0, 0.06, 0.116, red],
      [h - 0.066, h + 0.09, 0.018, 0, 0.19, slate],
    ])
    bars(f, { x: a, count, span, first: 0.5 }, [[0.033, h - 0.245, h - 0.103, 0.06, 0.128, brick]])
  }
}

function gable({ box, face, length: w }) {
  function rake(l, a, r, b, y, offset, z, color) {
    const p = [[l, y ?? a + offset], [r, y ?? b + offset], [r, b], [l, a]]
    face(p.map(([x, h]) => [x, h, z]), color, color === brick ? brickFace : 0)
    face(p.map(([x, h]) => [x, h, -0.39]), red)
    for (let i = 0; i < 4; i++) {
      const j = (i + 1) % 4
      face([[...p[i], z], [...p[j], z], [...p[j], -0.39], [...p[i], -0.39]], color, 0, i === 0 ? 0.56 : 0.87)
    }
  }
  for (const [l, a, r, b] of [[0, 12.1, 0.54, 12.1], [0.54, 12.1, 3.03, 13.52], [4.24, 13.52, w - 0.54, 12.1], [w - 0.54, 12.1, w, 12.1]]) {
    rake(l, a, r, b, 11.05, 0, 0, brick)
    for (let i = 0; i < 4; i++) rake(l, a - i * 0.16, r, b - i * 0.16, null, -0.097, 0.18 - i * 0.04, i ? red : slate)
  }
  const cx = 3.635
  box(3.03, 11.05, -0.39, 4.24, 14.2, 0.01, brick, brickFace)
  for (let i = 0; i < 3; i++) {
    const x = 3.29 + i * 0.1, h = 13.81 - i * 0.1
    box(x, 13.04 + i * 0.055, 0, x + 0.045, h, 0.069, shade)
    box(x, h - 0.045, 0, 3.99 - i * 0.1, h, 0.073, shade)
  }
  box(2.94, 14.02, -0.42, 4.33, 14.29, 0.169, red)
  for (let i = -3; i <= 3; i++) box(cx + i * 0.18 - 0.061, 14.08, 0.16, cx + i * 0.18 + 0.061, 14.21, 0.205, brick)
  for (const [l, a, r, b] of [[2.91, 14.33, cx, 14.99], [cx, 14.99, 4.36, 14.33]]) {
    rake(l, a, r, b, 14.26, 0, 0.162, lintel)
    rake(l, a + 0.04, r, b + 0.04, null, -0.116, 0.247, slate)
  }
  box(3.14, 11.09, 0.02, 4.36, 11.76, 0.11, 0xdad9d0)
  for (const [l, r, h] of [[0.55, 2.04, 10.91], [2.53, 3.14, 11.28], [3.14, 4.36, 11.86], [4.36, 4.86, 11.28], [5.36, 6.76, 10.91]]) {
    box(l, h - 0.22, 0, r, h, 0.043, shade)
    box(l, h - 0.063, 0, r, h, 0.146, red)
    for (let x = l + 0.05; x + 0.11 < r; x += 0.19) box(x, h - 0.172, 0.04, x + 0.12, h - 0.07, 0.101, brick)
  }
}

function entry(f) {
  const { box, face, length: w } = f
  // The white plinth comes forward below the two side fields. The corner
  // masonry continues the outer piers in paint, with a break below the cap.
  for (const [a, b] of [[0, 2.19], [4.47, w]]) {
    box(a, -0.52, -0.27, b, 2.4, 0.023, ivory)
    box(a, 2.4, -0.27, b, 3.86, -0.148, ivory)
    face([[a, 3.86, -0.148], [b, 3.86, -0.148], [b, 3.86, 0], [a, 3.86, 0]], lintel)
  }
  for (const a of [0, w - 0.505]) {
    trimBands(f, a, a + 0.505, [
      [2.4, 3.2, 0, -0.17, 0.104, ivory],
      [3.2, 3.86, 0, -0.16, 0.075, ivory],
      [3.65, 3.85, 0, 0.07, 0.118, ivory],
    ])
  }
  for (const [l, r] of [[0.505, 1.91], [4.6, 5.26], [6.21, w - 0.505]]) {
    box(l, 2.4, -0.16, r, 3.86, -0.052, 0xe1ddcf)
  }
  box(5.26, 2.4, -0.16, 6.21, 2.76, -0.052, 0xe1ddcf)
  box(5.21, 2.7, -0.066, 6.26, 2.79, 0.066, ivory)
  box(4.74, 3.09, -0.065, 4.99, 3.45, 0.074, ivory)
  for (const [l, r] of [[1.91, 2.19], [4.47, 4.6]]) box(l, 2.4, -0.16, r, 3.86, 0.023, ivory)

  box(2.19, -0.52, -0.27, 4.47, 3.86, -0.146, shade)
  for (const [l, r] of [[2.2, 2.72], [2.745, 3.49], [3.515, 4.22], [4.245, 4.46]]) {
    box(l, -0.51, -0.15, r, 2.1, -0.088, 0xdeddd4)
  }
  box(2.2, 2.06, -0.093, 4.46, 2.12, -0.05, lintel)
  box(2.96, 1.61, -0.09, 3.176, 1.82, -0.07, iron)
  for (const x of [3.43, 3.575]) {
    for (const h of [0.91, 1.17]) box(x - 0.023, h, -0.092, x + 0.023, h + 0.045, -0.01, slate)
    box(x - 0.022, 0.91, -0.02, x + 0.022, 1.215, 0.017, slate)
  }
  box(2.19, 2.15, -0.15, 4.47, 3.52, -0.048, 0x155c95)
  // Only the principal fields of colour above the door.
  for (const [x, y, dx] of [[2.2, 3.16, 0.45], [4.46, 3.5, -0.54]]) {
    face([[x, y, -0.034], [x + dx, 2.89, -0.034], [x + dx * 0.72, 2.16, -0.034], [x, 2.16, -0.034]], 0xa31e23)
  }
  face([[2.37, 2.23, -0.022], [3.18, 2.68, -0.022], [3.95, 2.23, -0.022]], 0xf5b727)
  box(3.15, 2.25, -0.028, 3.23, 3.2, -0.004, ivory)
  box(3.03, 3, -0.018, 3.35, 3.087, 0.003, 0xf4b329)
  box(0.34, 1.08, 0, 1.21, 2.01, 0.149, lintel)
  box(0.4, 1.15, 0.144, 1.15, 1.91, 0.159, 0x856827)
  box(0.64, 1.5, 0.15, 1.03, 1.78, 0.17, ivory)
  face([[0.27, 2, 0.193], [1.28, 2, 0.193], [0.78, 2.23, 0.193]], slate)
  box(0.68, 3.46, -0.18, 6.69, 4.79, 0.24, iron)
  box(0.756, 3.534, 0.23, 6.62, 4.713, 0.264, ivory)
  lettering(f, 'METROPOLITAN COMMUNITY CHURCH', 3.688, 3.985, 0.275, 5.61, 0.257, iron, 1, 0)
}

export function draw(m, { ring, fit }) {
  const [a, b] = ring, f = rowFrame(m, a, b, -0.68), { length: w, box } = f
  roof(f, ring, fit)
  function masonry(l, y, r, h) {
    panel(f, l, y, r, h, 0, brick, brickFace)
  }
  let start = 0
  for (const [x, r, sill, piers] of [
    [1.33, 0.451, 5.36, [0.505, 1.997]],
    [3.74, 0.744, 5.018, [2.5, 4.854]],
    [6.18, 0.44, 5.36, [5.357, w - 0.505]],
  ]) {
    masonry(start, 3.86, x - r, 11.05)
    masonry(x - r, 3.86, x + r, sill)
    masonry(x - r, 7.02, x + r, 7.32)
    masonry(x - r, 9.26 + r, x + r, 11.05)
    opening(f, x, r, sill)
    opening(f, x, r, 7.32, piers)
    if (r < 0.5) {
      box(x - r, 4.81, -0.1, x + r, 5.383, 0.31, lintel)
      for (let i = 0; i < 8; i++) box(x - 0.398 + i * 0.1, 4.856, 0.306, x - 0.317 + i * 0.1, 5.34, 0.322, iron)
    }
    start = x + r
  }
  masonry(start, 3.86, w, 11.05)
  for (const l of [0, w - 0.505]) {
    for (let i = 0; i < 8; i++) box(l, 3.854 + i * 0.393, 0, l + 0.505, 4.221 + i * 0.393, 0.118, slate)
    box(l, 7, 0, l + 0.505, 11.34, 0.12, slate)
  }
  for (const x of [1.997, 4.854]) box(x, 7, 0, x + 0.503, 10.903, 0.12, slate)
  box(0.17, 6.96, -0.035, w - 0.17, 7.29, 0.148, 0x566268)
  for (const y of [6.963, 7.253]) box(0.16, y, 0.12, w - 0.16, y + 0.058, 0.271, slate)
  bars(f, { x: 0.62, count: 5, pitch: 1.55 }, [[0.029, 7.102, 7.16, 0.146, 0.164, iron]])
  entry(f)
  gable(f)
}
