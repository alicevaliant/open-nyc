import earcut from 'earcut'
import { rowFrame } from './row-frame.js'

const stone = 0xc0986b, buff = 0xe1bf8d, brown = 0x845939, shade = 0x604736
const slate = 0x545761, iron = 0x313035, red = 0x892a29, glass = 0x363037

// x runs south along Adam Clayton Powell Jr. Boulevard. Depth runs east
// along 128th. The southwest entrance sits in a lower L-shaped roof.
function shell(f, ring) {
  const { face, length } = f
  const [a, b] = ring, u = b[0] - a[0], v = b[1] - a[1], k = length / (u * u + v * v)
  const plan = ring.map(([x, z]) => [k * ((x - a[0]) * u + (z - a[1]) * v), k * ((x - a[0]) * v - (z - a[1]) * u)])
  function mass(points, bottom, top, material) {
    const p = (i, y) => [points[i][0], y, -points[i][1]]
    for (let i = 0; i < points.length; i++) {
      const j = (i + 1) % points.length
      face([p(i, bottom), p(j, bottom), p(j, top), p(i, top)], material, 0, i < 4 ? 1 : 0.89)
    }
    const idx = earcut(points.flat())
    for (let i = 0; i < idx.length; i += 3) face(idx.slice(i, i + 3).map(j => p(j, top)), slate)
  }
  mass(plan, -1, 5.92, stone)
  mass([plan[0], [18.42, 0], [18.42, 3.4], [30.33, 3.4], ...plan.slice(4)], 5.9, 10.36, stone)

  // Intersecting pitched prisms. Unlike the two stone gables, the far end
  // of the cross ridge falls away as a hip behind the low return gable.
  const H = 25.78, C = 11.1, eave = H - 7.28 * 1.54
  const T = 13.37, side = 15.42 / 1.55, hip = 21.12 + 15.42 / 1.82
  for (const s of [-1, 1]) {
    const x = C + s * 7.28, d = T + s * side
    face([[x, eave, 0], [C, H, 0], [C, H, -25.9], [x, eave, -25.9]], slate, 0, s < 0 ? 0.84 : 1.04)
    face([[x, 10.3, 0], [x, eave, 0], [x, eave, -25.9], [x, 10.3, -25.9]], stone)
    for (const z of [0, -25.9]) face([[x, 10.33, z], [x, eave, z], [C, H, z], [C, 10.33, z]], stone)
    face([[2.42, H, -T], [21.12, H, -T], [hip, 10.36, -d], [2.42, 10.36, -d]], slate, 0, s < 0 ? 0.82 : 1)
    face([[2.42, H, -T], [2.42, 10.36, -T], [2.42, 10.36, -d]], stone)
    const g = 13.12 + s * 5.49 / 1.48
    face([[25.5, 15.85, -13.12], [30.6, 15.85, -13.12], [30.6, 10.36, -g], [25.5, 10.36, -g]], slate)
    face([[30.6, 15.85, -13.12], [30.6, 10.35, -13.12], [30.6, 10.35, -g]], stone)
  }
  face([[21.12, H, -T], [hip, 10.36, -T + side], [hip, 10.36, -T - side]], slate)
  face([[30.6, 5.9, -9.41], [30.6, 10.36, -9.41], [30.6, 10.36, -16.83], [30.6, 5.9, -16.83]], stone)
}

function panel({ face }, l, y, r, h, z, color, kind = 0) {
  face([[l, y, z], [r, y, z], [r, h, z], [l, h, z]], color, kind)
}

function line({ face }, [x, y], [X, Y], z, width, color) {
  const t = width / (2 * Math.hypot(X - x, Y - y)), a = (y - Y) * t, b = (X - x) * t
  face([[x - a, y - b, z], [X - a, Y - b, z], [X + a, Y + b, z], [x + a, y + b, z]], color)
}

function cross({ box }, x, y, z, h) {
  const w = h / 10
  box(x - w, y, z - w, x + w, y + h, z + w, shade)
  box(x - 3.7 * w, y + 5.8 * w, z - w, x + 3.7 * w, y + 7.8 * w, z + w, shade)
}

function turret(f, x) {
  const { face } = f
  const p = (i, y, r) => [x + r * Math.cos(i * Math.PI / 8), y, -0.65 + r * Math.sin(i * Math.PI / 8)]
  function band(y, h, r, R, color) {
    for (let i = 0; i < 16; i++) {
      face([p(i, y, r), p(i + 1, y, r), p(i + 1, h, R), p(i, h, R)], color, 0, 0.88 + 0.14 * Math.sin(i * 0.4))
    }
  }
  band(9.7, 14.82, 0.91, 0.91, stone)
  band(14.82, 18.79, 1, 1, stone)
  band(18.79, 19.14, 1.12, 1.13, shade)
  band(19.14, 21.9, 0.82, 0.82, shade)
  for (let i = 0; i < 16; i += 2) {
    const shaft = n => p(i + n, 19.09, 1.04)
    face([shaft(-0.25), shaft(0.25), p(i + 0.25, 21.65, 1.04), p(i - 0.25, 21.65, 1.04)], buff)
    for (const side of [-1, 1]) {
      const I = i + side * 0.21, J = i + side
      face([p(I, 21.06, 1.04), p(J, 21.63, 1.04), p(J, 21.91, 1.04), p(I, 21.91, 1.04)], stone)
    }
    face([p(i, 17.4, 1.022), p(i + 0.29, 17.4, 1.022), p(i + 0.29, 18.65, 1.022), p(i, 18.65, 1.022)], shade)
  }
  band(21.84, 22.07, 1.05, 1.18, iron)
  for (let j = 0; j < 8; j++) {
    const y = 22.07 + j * 0.52, r = 1.18 - j * 0.132
    band(y, y + 0.12, r, r, iron)
    band(y + 0.12, y + 0.52, r, r - 0.156, j % 2 ? slate : shade)
  }
  cross(f, x, 26.08, -0.65, 0.74)
}

// Pointed openings with separate stone and shadow orders. The west row
// and the smaller 128th Street group have different sill and head levels.
function arch(f, x, r, y, h, H, z, door = false, blind = false) {
  const { face } = f, inset = blind ? brown : glass, kind = blind ? 0 : 9.375
  panel(f, x - r, y, x + r, h, z, door ? red : inset, door ? 0 : kind)
  const t = door ? 0.115 : 0.068
  for (const s of [-1, 1]) {
    const point = (i, n) => [x + s * (r + n * t) * (1 - (i / 6) ** 2), h + (H - h + n * t) * i / 6]
    for (let i = 0; i < 6; i++) {
      const p = j => [...point(j, 0), z]
      face([p(i), p(i + 1), [x, h, z]], inset, kind)
      for (let j = 0; j < 3; j++) {
        face([[...point(i, j), z + 0.018], [...point(i + 1, j), z + 0.018], [...point(i + 1, j + 1), z + 0.018], [...point(i, j + 1), z + 0.018]], [buff, shade, stone][j])
      }
    }
    for (let j = 0; j < 3; j++) {
      const X = x + s * (r + (j + 0.5) * t)
      panel(f, X - t / 2, y, X + t / 2, h, z + 0.02, [buff, shade, stone][j])
    }
    if (door) {
      const X = x + s * r * 0.5
      panel(f, X - 0.42 * r, y + 0.16, X + 0.42 * r, h - 0.13, z + 0.035, 0x6b2324)
      line(f, [x, h], point(2, 0), z + 0.045, 0.061, buff)
      f.box(x + s * (r + t * 2) - t, y, z - 0.15, x + s * (r + t * 2) + t, h + 0.18, z + 0.17, brown)
    }
  }
  if (blind) return
  panel(f, x - 0.031, y, x + 0.031, door ? h : H, z + 0.052, iron)
  panel(f, x - r, h - 0.07, x + r, h, z + 0.057, iron)
  if (!door) panel(f, x - r, y + (h - y) / 2, x + r, y + (h - y) / 2 + 0.047, z + 0.049, stone)
}

function oculus(f, x, h, r, z) {
  const { face } = f
  const p = (i, a, Z) => [x + r * a * Math.cos(i * Math.PI / 16), h + r * a * Math.sin(i * Math.PI / 16), Z]
  for (let i = 0; i < 32; i++) {
    face([p(i, 1, z), p(i + 1, 1, z), [x, h, z]], glass, 9.375)
    for (const [a, b, color] of [[1, 1.06, buff], [1.06, 1.12, shade], [1.12, 1.2, stone]]) {
      face([p(i, a, z + 0.033), p(i, b, z + 0.033), p(i + 1, b, z + 0.033), p(i + 1, a, z + 0.033)], color, 0, i % 2 ? 1 : 0.87)
    }
  }
  if (r > 1) {
    for (let i = -2; i <= 2; i++) {
      const y = Math.sqrt(1 - (i / 3) ** 2) * r
      line(f, [x + i * r / 3, h - y], [x + i * r / 3, h + y], z + 0.019, 0.063, iron)
      line(f, [x - y, h + i * r / 3], [x + y, h + i * r / 3], z + 0.019, 0.063, iron)
    }
  }
}

function steps({ box, face }, x, w, z) {
  for (let i = 0; i < 6; i++) box(x - w, -0.4, z + i * 0.265 - 0.025, x + w, 1.02 - 0.17 * i, z + (i + 1) * 0.265, red)
  for (const X of [x - w + 0.12, x + w - 0.12]) {
    for (const s of [-1, 1]) {
      const l = X + s * 0.031
      face([[l, 1.88, z + 0.11], [l, 1.01, z + 1.48], [l, 1.09, z + 1.48], [l, 1.96, z + 0.11]], iron)
    }
    face([[X - 0.031, 1.96, z + 0.11], [X + 0.031, 1.96, z + 0.11], [X + 0.031, 1.09, z + 1.48], [X - 0.031, 1.09, z + 1.48]], iron)
    for (let i = 0; i < 6; i++) {
      const Z = z + 0.13 + i * 0.265
      box(X - 0.027, 0.87 - 0.17 * i, Z - 0.027, X + 0.027, 1.88 - 0.17 * i, Z + 0.027, iron)
    }
  }
}

function blocks(f, y, h, l, r, z, i) {
  // Interrupt some long courses with the darker and lighter blocks visible
  // in the photo. The colours are approximate, not a map of stone joints.
  const tones = [0xa77857, 0xc29c78, 0xd0ad84, 0xb08763, 0xd1a167]
  let j = i * 17
  while (l < r - 0.34) {
    const X = Math.min(r, l + 0.57 + ((j * 7) % 11) / 14)
    panel(f, l, y, X, h, z, tones[j % tones.length])
    l = X + 0.05 + (j % 4) * 0.12
    j += 3
  }
}

function west(f) {
  const { box, face } = f
  for (let i = 0; i < 69; i++) {
    const y = 1 + i * 0.36, h = y + 0.337
    const w = Math.min(7.28, (25.78 - h) / 1.54)
    if (h <= 10.36) blocks(f, y, h, 0, h < 5.9 ? 26.6 : 18.38, 0.019, i)
    else blocks(f, y, h, 11.1 - w, 11.1 + w, 0.019, i)
  }
  box(0, -0.7, -0.16, 26.71, 1.01, 0.095, red)
  for (const y of [0.44, 0.85]) box(0, y, -0.09, 26.72, y + 0.086, 0.15, 0x652226)
  box(0.07, 6.15, -0.13, 18.31, 6.94, 0.105, buff)
  for (const y of [6.11, 6.87]) box(0.04, y, -0.06, 18.42, y + 0.098, 0.22, shade)
  for (let i = 0; i < 21; i++) {
    const x = 0.54 + 0.86 * i
    face([[x - 0.24, 6.52, 0.128], [x, 6.83, 0.128], [x + 0.24, 6.52, 0.128], [x, 6.23, 0.128]], brown)
  }
  for (const x of [7.9, 9.29, 10.68, 12.07, 13.46]) arch(f, x, 0.44, 1.97, 3.9, 4.61, 0.067)
  box(7.05, 1.84, -0.12, 14.29, 1.99, 0.22, shade)
  for (const x of [1.34, 20.83]) {
    arch(f, x, 1.03, 1, 3.66, 5.21, 0.117, true)
    steps(f, x, 1.46, 0.085)
  }
  arch(f, 1.55, 0.49, 7.34, 8.77, 9.56, 0.051)
  for (const x of [24.25, 25.51]) arch(f, x, 0.41, 2.09, 3.84, 4.83, 0.086)
  oculus(f, 11.1, 11.95, 2.47, 0.08)
  box(7.32, 8.42, -0.14, 14.88, 8.66, 0.27, shade)
  for (const s of [-1, 1]) {
    const x = 11.1 + 3.88 * s
    box(x - 0.16, 8.56, -0.19, x + 0.16, 12.81, 0.23, buff)
    line(f, [x, 12.75], [11.1, 17.86], 0.19, 0.27, buff)
    line(f, [x + s * 0.23, 12.79], [11.1, 18.24], 0.24, 0.091, shade)
    const X = 11.1 + 7.28 * s
    face([[X, 14.55, 0.025], [11.1, 25.71, 0.025], [11.1, 26.94, 0.025], [X, 15.63, 0.025]], stone)
    line(f, [X, 15.55], [11.1, 26.92], 0.088, 0.263, shade)
    const l = 11.1 + 0.37 * s
    panel(f, l - 0.121, 22.94, l + 0.121, 24.81, 0.06, brown)
    turret(f, X)
  }
  for (const [y, w] of [[20.92, 3.52], [22.01, 2.89]]) box(11.1 - w, y, -0.05, 11.1 + w, y + 0.088, 0.11, shade)
  cross(f, 11.1, 26.76, 0, 2.06)
  cross(f, 21.04, 25.69, -13.37, 0.95)

  // Stepped corner masonry: the circular opening sits on the projecting
  // portion; the upper pointed light belongs to the setback behind it.
  box(26.55, -0.6, -0.06, 30.22, 1.07, 0.86, red)
  oculus(f, 27.92, 4.19, 0.51, 0.76)
  for (const x of [26.92, 29.65]) box(x - 0.17, 0.87, 0.28, x + 0.17, 6.02, 0.9, stone)
  for (let i = 0; i < 8; i++) box(26.67 + 0.45 * i, 5.44, 0.56, 26.86 + 0.45 * i, 5.89, 0.83, shade)
  box(26.55, 5.89, 0.41, 30.23, 6.06, 0.91, buff)
  arch(f, 24.84, 0.56, 6.13, 7.63, 8.82, -3.35)
}

// A frame rotated by 90 degrees so x follows the street east, z projects
// toward West 128th and the measured west coordinate sets each setback.
function south(f, origin) {
  return {
    face: (points, ...args) => f.face(points.map(([x, y, z]) => [origin + z, y, -x]), ...args),
    box: (l, y, z, r, h, Z, ...args) => f.box(origin + z, y, -r, origin + Z, h, -l, ...args),
  }
}

function street(f) {
  const corner = south(f, 30.44), chapel = south(f, 30.72), end = south(f, 28.98)
  for (const [frame, l, r] of [[corner, -0.69, 5.54], [chapel, 9.9, 16.86], [end, 19.15, 26.31]]) {
    frame.box(l, -0.65, -0.59, r, 1.03, 0.03, red)
    frame.box(l, 0.86, -0.13, r, 1.06, 0.11, shade)
  }
  for (let i = 0; i < 14; i++) blocks(corner, 1.08 + i * 0.34, 1.38 + i * 0.34, -0.65, 5.41, 0.01, i)
  corner.box(0.59, 5.91, -0.36, 5.39, 7.14, 0.02, stone)
  corner.box(3.36, 7.12, -0.41, 5.43, 10.36, 0.017, stone)
  arch(corner, 2.48, 1.23, 1, 4.04, 6.64, 0.076, true)
  steps(corner, 2.48, 1.54, 0.1)
  for (const s of [-1, 1]) {
    const X = 2.48 + 1.66 * s
    line(corner, [X, 4.05], [2.48, 7.06], 0.15, 0.14, shade)
    arch(corner, 4.41 + 0.49 * s, 0.317, 7.14, 8.84, 9.62, 0.055, false, true)
  }
  arch(end, 6.92, 0.55, 2.3, 5.68, 6.61, 0.059)
  chapel.box(9.85, -0.4, -0.33, 16.84, 10.35, -0.011, stone)
  for (let i = 0; i < 35; i++) {
    const y = 1.09 + 0.4 * i, w = Math.min(3.48, (15.85 - y - 0.4) / 1.48)
    blocks(chapel, y, y + 0.37, 13.22 - w, 13.22 + w, 0.01, i)
  }
  for (const x of [11.44, 12.49, 13.54, 14.59, 15.64]) arch(chapel, x, 0.332, 1.87, 4.01, 4.65, 0.049, false, true)
  chapel.box(10.78, 1.69, -0.45, 16.31, 1.88, 0.24, buff)
  oculus(chapel, 13.21, 8.66, 1.53, 0.069)
  for (const s of [-1, 1]) line(chapel, [13.21 + s * 1.78, 8.5], [13.21, 11.23], 0.13, 0.21, shade)
  for (const s of [-1, 1]) {
    const x = 13.12 + s * 3.71
    line(chapel, [x, 10.36], [13.12, 16.31], 0.2, 0.33, brown)
    chapel.box(x - 0.19, 0.15, -0.92, x + 0.19, 10.86, 0.3, stone)
  }
  chapel.box(12.83, 15.61, -0.73, 13.4, 16.51, 0.22, shade)
  arch(end, 21.5, 0.92, 1, 3.66, 5.6, 0.094, true)
  steps(end, 21.5, 1.33, 0.11)
}

export function draw(batch, { ring }) {
  const f = rowFrame(batch, ring[0], ring[1], -0.68)
  shell(f, ring)
  west(f)
  street(f)
}
