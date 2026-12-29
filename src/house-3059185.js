import earcut from 'earcut'
import { rowFrame } from './row-frame.js'
import { lettering } from './lettering.js'
import { TILE } from './geo.js'

// Peter Jay Sharp Building. Looking from Lafayette Avenue towards the two halls.
const buff = 0xb5a58d, limestone = 0xc9b59a, pale = 0xe3cfab, shade = 0x816956
const iron = 0x262528, bronze = 0x554334, gilt = 0xad793a, glass = 0x49606a
const axes = [12.65, 20.05, 27.45, 34.85, 42.25]

function panel(f, l, y, r, h, z, color, kind = 0) {
  f.face([[l, y, z], [r, y, z], [r, h, z], [l, h, z]], color, kind)
}

function circle(f, x, y, r, z) {
  const p = (i, radius) => [x + radius * Math.cos(i * Math.PI / 12),
    y + radius * Math.sin(i * Math.PI / 12), z]
  for (let i = 0; i < 24; i++)
    f.face([p(i, r), p(i + 1, r), p(i + 1, r - 0.095), p(i, r - 0.095)], iron)
}

// Continuous jambs turn into voussoirs at the spring line. The back of
// the opening is inset enough for the left reveal to read from Ashland.
function light(f, x) {
  const { face, box } = f
  const y = 14.6, r = 2.38, sill = 8.67, z = -0.68
  const p = (i, radius, out) => [x + radius * Math.cos(i * Math.PI / 16),
    y + radius * Math.sin(i * Math.PI / 16), out]
  for (let i = 0; i < 16; i++) {
    const a = p(i, r, 0), b = p(i + 1, r, 0)
    face([a, b, [b[0], 19.2, 0], [a[0], 19.2, 0]], buff)
    face([a, b, p(i + 1, r, z), p(i, r, z)], shade, 0, 0.76)
    face([[x, y, z], p(i, r, z), p(i + 1, r, z)], glass, 9.375)
    face([p(i, r, 0.16), p(i + 1, r, 0.16), p(i + 1, r + 0.41, 0.16), p(i, r + 0.41, 0.16)], i % 2 ? limestone : shade)
    face([p(i, r + 0.41, 0), p(i + 1, r + 0.41, 0), p(i + 1, r + 0.41, 0.16), p(i, r + 0.41, 0.16)], shade)
    face([a, b, p(i + 1, r, 0.16), p(i, r, 0.16)], limestone)
    face([p(i, r - 0.035, z + 0.03), p(i + 1, r - 0.035, z + 0.03),
      p(i + 1, r - 0.24, z + 0.03), p(i, r - 0.24, z + 0.03)], iron)
    const gem = p(i + 0.5, r + 0.205, 0.26)
    face([p(i, r + 0.22, 0.17), gem, p(i + 0.5, r + 0.37, 0.17)], pale)
    face([p(i + 1, r + 0.22, 0.17), gem, p(i + 0.5, r + 0.05, 0.17)], gilt)
  }
  panel(f, x - r, 7.5, x + r, sill, 0, buff)
  panel(f, x - r, sill, x + r, y, z, glass, 9.375)
  panel(f, x - r, sill, x + r, 10.06, z + 0.015, 0x91adb2, 9.25)
  for (const s of [-1, 1]) {
    const l = x + s * r, t = l + s * 0.204
    face([[l, sill, z], [l, y, z], [l, y, 0], [l, sill, 0]], shade)
    box(t - 0.204, 7.5, -0.01, t + 0.204, y, 0.16, limestone)
    for (let i = 0; i < 15; i++) {
      const h = 7.74 + i * 0.454
      face([[t, h - 0.19, 0.17], [t + 0.16, h, 0.17], [t, h + 0.19, 0.17], [t - 0.16, h, 0.17]], shade)
    }
  }
  box(x - 0.21, 17.21, -0.02, x + 0.21, 17.93, 0.26, limestone)
  box(x - r, sill - 0.15, z, x + r, sill, 0.105, pale)
  for (let i = -3; i <= 3; i++) {
    const t = x + i * 0.764
    panel(f, t - 0.05, sill, t + 0.05, Math.abs(i) === 3 ? y : 12.54, z + 0.04, iron)
  }
  for (const h of [10.06, 11.37, 12.56]) panel(f, x - r, h - 0.052, x + r, h + 0.052, z + 0.055, iron)
  for (const radius of [1.02, 1.38]) circle(f, x, 14.48, radius, z + 0.085)
  for (let i = 0; i < 8; i++) {
    const a = Math.PI * i / 4
    const ray = (d, offset) => [x + d * Math.cos(a) - offset * Math.sin(a),
      14.48 + d * Math.sin(a) + offset * Math.cos(a), z + 0.07]
    face([ray(1.34, -0.04), ray(2.29, -0.04), ray(2.29, 0.04), ray(1.34, 0.04)], iron)
  }
}

function entrance(f, x, runner) {
  const { box, face } = f
  panel(f, x - 1.57, -1.18, x + 1.57, 6.45, -0.52, iron)
  for (let i = -2; i < 2; i++) {
    const a = x + i * 0.78
    panel(f, a + 0.052, 1.21, a + 0.73, 3.52, -0.49, 0x373233, 9.375)
    panel(f, a + 0.052, 3.76, a + 0.73, 5.13, -0.49, 0x584e44, 9.375)
    box(a + 0.55, 1.85, -0.5, a + 0.597, 2.45, -0.4, gilt)
  }
  for (const s of [-1, 1]) {
    const a = x + 1.57 * s, b = a + 0.26 * s
    face([[a, 0, 0], [a, 6.45, 0], [a, 6.45, -0.52], [a, 0, -0.52]], shade)
    box(b - 0.258, 0, -0.02, b + 0.258, 5.94, 0.15, limestone)
    for (let i = 0; i < 8; i++) {
      const h = 1.33 + i * 0.548
      face([[b, h - 0.227, 0.16], [b + 0.17, h, 0.16], [b, h + 0.227, 0.16], [b - 0.17, h, 0.16]], shade)
    }
    box(b - 0.24, -0.25, 0.03, b + 0.24, 1.35, 1.19, buff)
    box(b - 0.24, -0.25, 1.19, b + 0.24, 0.94, 1.91, buff)
    box(b - 0.24, -0.25, 1.91, b + 0.24, 0.54, 2.62, buff)
  }
  box(x - 1.57, 5.23, -0.53, x + 1.57, 6.45, 0.14, limestone)
  box(x - 1.57, -0.35, -0.53, x + 1.57, 1.02, 0.72, shade)
  for (let i = 0; i < 6; i++) {
    const t = 0.72 + i * 0.32, h = (6 - i) * 0.17
    box(x - 1.57, -0.33, t, x + 1.57, h, t + 0.32, shade)
    if (runner) box(x - 1.12, h - 0.17, t - 0.01, x + 1.12, h + 0.014, t + 0.334, 0x87152b)
  }
}

function sails({ face, box }) {
  // Laser strips descend from about 5.8 m at the wall to 4.95 m at the lip.
  for (let i = 0; i < 5; i++) {
    const l = 7.15 + i * 8.1
    const p = (j, z, dy) => [l + 0.81 * j, 6.21 - z * 0.126 - (0.22 + z * 0.105) * Math.sin(Math.PI * j / 10) + dy, z]
    for (let j = 0; j < 10; j++) {
      face([p(j, 0, 0), p(j + 1, 0, 0), p(j + 1, 6, 0), p(j, 6, 0)], j % 2 ? 0x879e9c : 0x9eafb1, 9.375)
      face([p(j, 6, -0.08), p(j + 1, 6, -0.08), p(j + 1, 6, 0.06), p(j, 6, 0.06)], bronze)
      face([p(j, 0, 0), p(j, 6, 0), p(j, 6, -0.09), p(j, 0, -0.09)], iron)
    }
  }
  for (let i = 0; i <= 5; i++) {
    const x = 7.15 + i * 8.1
    box(x - 0.22, 2.99, 0, x + 0.22, 3.37, 0.34, bronze)
    for (const s of [-0.08, 0.08]) {
      const u = x + s
      face([[u, 3.08, 0], [u, 5.31, 6], [u, 5.49, 6], [u, 3.26, 0]], bronze)
    }
    face([[x - 0.08, 3.08, 0], [x - 0.08, 5.31, 6], [x + 0.08, 5.31, 6], [x + 0.08, 3.08, 0]], shade)
  }
}

function courses(f, w) {
  const { box } = f
  for (const [y, h, d, color] of [
    [6.45, 6.61, 0.32, shade], [6.61, 6.83, 0.47, pale], [6.83, 7.06, 0.38, gilt],
    [7.06, 7.2, 0.42, pale], [7.2, 7.43, 0.27, 0x567964], [7.43, 7.5, 0.32, limestone],
    [19.2, 20.05, 0.19, limestone], [20.05, 20.27, 0.35, shade], [20.27, 20.7, 0.48, bronze],
    [20.7, 20.92, 1.24, shade], [20.92, 21.1, 1.29, pale], [21.1, 22.33, 0.56, bronze],
    [22.33, 22.52, 0.79, pale], [23.61, 23.82, 0.48, shade],
  ]) box(-d, y, -0.34, w + d, h, d, color)
  for (let j = 0.37; j < w; j += 0.735) {
    box(j - 0.115, 20.36, 0.47, j + 0.115, 20.7, 1.1, shade)
    panel(f, j - 0.115, 21.31, j + 0.115, 22.22, 0.57, gilt)
  }
  for (let j = 0.16; j < w; j += 0.355) {
    panel(f, j - 0.092, 6.85, j + 0.092, 7.05, 0.399, pale)
    panel(f, j - 0.073, 7.26, j + 0.073, 7.39, 0.28, gilt)
  }
  const n = Math.round(w / 6.73)
  for (let j = 0; j <= n; j++) {
    const x = j * w / n
    box(x - 0.56, 22.52, -0.22, x + 0.56, 23.61, 0.37, limestone)
    panel(f, x - 0.414, 22.64, x + 0.414, 23.51, 0.39, 0x9b4e35)
    for (const s of [-1, 0, 1]) {
      f.face([[x + s * 0.29 - 0.16, 23.82, 0.02], [x + s * 0.29 + 0.16, 23.82, 0.02],
        [x + s * 0.44 + 0.1, 24.49, 0.08], [x + s * 0.44 - 0.1, 24.49, 0.08]], gilt)
    }
    if (j === n) break
    const r = x + w / n
    box(x + 0.56, 22.97, -0.02, r - 0.56, 23.14, 0.21, 0x884127)
    for (let k = 1; k <= 8; k++) {
      const a = x + 0.56 + (r - x - 1.12) * k / 9
      panel(f, a - 0.14, 22.52, a + 0.14, 23.61, 0.16, 0x9c4d34)
    }
  }
}

function dado(f, l, r) {
  panel(f, l, -1.18, r, 2.4, 0, limestone)
  panel(f, l, 2.4, r, 6.45, 0, buff)
  for (const y of [0.73, 1.51]) panel(f, l, y, r, y + 0.018, 0.019, shade)
  for (let j = 1; j < r - l; j += 1.37) panel(f, l + j - 0.02, 0, l + j, 2.34, 0.015, 0x998976)
  f.box(l, 2.34, -0.02, r, 2.58, 0.124, shade)
  f.box(l, 2.58, -0.02, r, 2.71, 0.17, pale)
  f.box(l, 2.71, -0.02, r, 3.04, 0.1, limestone)
  if (r - l > 3) f.box(l + 0.82, 3.54, -0.01, r - 0.82, 6.09, 0.08, 0xb9aa91)
}

function bond(f, l, r) {
  panel(f, l, 7.5, r, 19.2, 0, buff)
  for (let j = 0; j < 104; j++) {
    const y = 7.57 + j * 0.111
    panel(f, l, y, r, y + 0.022, 0.014, j % 4 ? 0xc4b59f : 0xa29787)
  }
}

function front(f) {
  let l = 0, u = 0
  for (const x of axes) {
    dado(f, l, x - 1.57)
    entrance(f, x, x > 30)
    bond(f, u, x - 2.38)
    light(f, x)
    u = x + 2.38
    l = x + 1.57
  }
  dado(f, l, f.length)
  bond(f, u, f.length)
  courses(f, f.length)
  sails(f)
  for (const [x, word, width] of [[12.8, '1859', 1.88], [28.03, 'THE BROOKLYN ACADEMY OF MUSIC', 16.24], [42.69, '1907', 1.86]])
    lettering(f, word, x, 19.33, 0.207, width, 0.59, iron, 0.75, 0)
  lettering(f, 'PETER JAY SHARP BUILDING', 50.14, 4.55, 0.1, 5.38, 0.32, iron, 0.84, 0)
}

function ashland(f) {
  const { face, box, length } = f
  // The photograph stops just past the OPERA bay.
  const w = 12.4, x = 6.37
  panel(f, w, -1.18, length, 19.72, 0, 0xa79780)
  dado(f, 0, 6.07)
  dado(f, 8.53, w)
  panel(f, 6.07, -1.18, 8.53, 6.45, -0.43, bronze)
  for (const a of [6.07, 8.53]) {
    box(a - 0.15, 0, -0.44, a + 0.15, 5.52, 0.17, pale)
    panel(f, a - 0.074, 0.59, a + 0.074, 5.23, 0.185, shade)
  }
  box(5.87, 5.36, -0.47, 8.73, 6.45, 0.19, limestone)
  for (let i = 0; i < 3; i++) box(5.9, -0.24, -0.45, 8.7, 0.45 - i * 0.15, 0.32 + i * 0.31, buff)
  panel(f, 0, 7.5, w, 19.2, 0, buff)
  courses(f, w)
  lettering(f, 'OPERA', x, 19.29, 0.22, 2.59, 0.61, iron, 0.89, 0)
  panel(f, x - 2.16, 7.5, x + 2.16, 14.61, 0.03, shade)
  for (let j = 0; j < 16; j++) {
    const p = (i, r, d) => [x + r * Math.cos(Math.PI * i / 16), 14.61 + r * Math.sin(Math.PI * i / 16), d]
    face([[x, 14.61, 0.03], p(j, 2.16, 0.03), p(j + 1, 2.16, 0.03)], shade)
    face([p(j, 2.16, 0.16), p(j, 2.55, 0.16), p(j + 1, 2.55, 0.16), p(j + 1, 2.16, 0.16)], j % 2 ? pale : limestone)
  }
  panel(f, x - 0.93, 8.46, x + 0.93, 12.39, 0.06, glass, 9.375)
  panel(f, x - 0.04, 8.46, x + 0.04, 12.4, 0.08, iron)
  box(x - 1.89, 12.4, 0, x + 1.89, 13.4, 0.39, limestone)
  box(x - 2.06, 13.4, 0, x + 2.06, 13.65, 0.62, pale)
  for (let i = 0; i < 24; i++) {
    const p = (j) => [x + 0.81 * Math.cos(j * Math.PI / 12), 14.63 + 0.81 * Math.sin(j * Math.PI / 12), 0.14]
    face([[x, 14.63, 0.14], p(i), p(i + 1)], glass, 9.375)
  }
  circle(f, x, 14.63, 0.86, 0.18)
  for (const s of [-1, 1]) {
    const a = x + s * 1.4
    for (let j = 0; j < 10; j++) {
      const p = (i, h) => [a + Math.sin(i * Math.PI / 5) * 0.32, h, 0.37 + Math.cos(i * Math.PI / 5) * 0.32]
      face([p(j, 7.88), p(j + 1, 7.88), p(j + 1, 12.11), p(j, 12.11)], limestone, 0, 0.93 + 0.15 * Math.sin(j * Math.PI / 5))
    }
    box(a - 0.42, 7.5, 0.01, a + 0.42, 7.88, 0.81, pale)
    box(a - 0.45, 12.1, 0.01, a + 0.45, 12.4, 0.81, pale)
    box(a - 0.14, 13.65, 0.03, a + 0.14, 15.22, 0.52, limestone)
  }
}

function roof(f, ring) {
  const [[a, b], [c, d]] = ring
  const t = TILE / 4096 / Math.hypot(c - a, d - b)
  const lid = ring.map(([x, z]) => [((x - a) * (c - a) + (z - b) * (d - b)) * t,
    ((z - b) * (c - a) - (x - a) * (d - b)) * t])
  const flat = earcut(lid.flat())
  for (let i = 0; i < flat.length; i += 3)
    f.face(flat.slice(i, i + 3).map((j) => [lid[j][0], 19.72, lid[j][1]]), 0x77736f)
  // Keep the long open slot between the two auditoria rather than
  // bridging it with the map-height box or a single rectangular cap.
  for (const [l, near, r, far, h] of [
    [11, 2.3, 18.7, 8.8, 23.71], [10.1, 8, 41.3, 16, 22.78],
    [8, 12, 22, 34.8, 22.65], [2, 18, 10, 60.2, 22.75],
    [10, 34.8, 22, 50.9, 28.28], [10, 50.9, 22, 60.3, 26.85],
    [16, 50.9, 17.8, 55.8, 31.03], [27.5, 20, 46.8, 22.2, 23.2],
    [39.3, 22.2, 46.8, 30.5, 22.65], [50, 26, 52.2, 41, 23.5],
    [27.3, 44.7, 55.4, 60.4, 24.66], [38, 48.2, 46.9, 50.4, 26.63],
  ]) f.box(l, 19.69, -far, r, h, -near, 0x857971)
}

export function draw(batch, { ring }) {
  const frames = ring.map((a, i) => rowFrame(batch, a, ring[(i + 1) % ring.length], -0.9))
  const f = frames[0]
  roof(f, ring)
  front(f)
  ashland(frames[1])
  for (const side of frames.slice(2)) panel(side, 0, -1.18, side.length, 19.72, 0, 0x9f907f)
  // Meet the mapped pedestrian path along the leading edge of the steps.
  f.box(0, -0.34, 0.01, f.length, -0.019, 5.58, 0xb9ada0, -2)
}
