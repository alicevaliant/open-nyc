import earcut from 'earcut'
import { rowFrame } from './row-frame.js'
import { TILE } from './geo.js'

// St Cecilia, East 106th. The first edge spans the projecting porch, not the nave.
const brick = 0xb16e58, red = 0x94513e, trim = 0xcb9273, shade = 0x743f35
const stone = 0xdabe9c, glass = 0x24323b, iron = 0x292328, slate = 0x52686b
const wall = -2.96

function panel({ face }, l, y, r, h, z, color, kind = 0) {
  face([[l, y, z], [r, y, z], [r, h, z], [l, h, z]], color, kind)
}

function mass({ face }, ring, h) {
  const top = ring.map(([x, z]) => [x, h(x, z), z])
  const indices = earcut(ring.flat())
  for (let i = 0; i < indices.length; i += 3) {
    face(indices.slice(i, i + 3).map(j => top[j]), slate, 5)
  }
  top.forEach((a, i) => {
    const b = top[(i + 1) % top.length]
    face([a, b, [b[0], -1.32, b[2]], [a[0], -1.32, a[2]]], brick, 0, 0.87)
  })
}

function shell(f, ring) {
  const { face, box } = f
  const [a, b] = ring, t = Math.atan2(b[1] - a[1], b[0] - a[0])
  const p = ring.map(([u, v]) => {
    const x = (u - a[0]) * TILE / 4096, z = (v - a[1]) * TILE / 4096
    return [x * Math.cos(t) + z * Math.sin(t), z * Math.cos(t) - x * Math.sin(t)]
  })
  // Separate the shallow rear wing and the faceted apse from the aisles.
  const joint = [17.3, -32.05]
  mass(f, [...p.slice(2, 10), joint, p[14], ...p.slice(19)], () => 11.94)
  mass(f, [...p.slice(9, 14), joint], x => 8.158 + 0.048 * x)
  mass(f, p.slice(14, 20), () => 15.4)
  for (let i = 14; i < 19; i++) {
    const edge = ([x, z]) => [x, 15.4, z]
    face([edge(p[i]), edge(p[i + 1]), [5.7, 18.9, -32]], slate, 5)
  }
  face([[5.7, 18.9, -32], [1, 15.4, -32], [11, 15.4, -32]], brick)

  // The ridge runs back only to 26.5 m, then falls to the apse.
  const section = [[-2.38, 19.18], [0, 20.107], [5.73, 25.91], [11.34, 20.19], [13.79, 19.04]]
  box(0, 10, -32, 11.34, 19.02, -3.3, brick)
  for (const [l, r] of [[-2.38, 0], [11.34, 13.79]]) {
    box(l, 10, -32, r, 19.02, -7.1, brick)
  }
  for (let i = 0; i < 4; i++) {
    const col = j => {
      const [x, h] = section[j]
      const start = i === 0 || i === 3 ? -7.1 : -3.3
      return [[x, h, start], [x, h, j === 2 ? -26.5 : -32], [x, 19.02, start], [x, 19.02, -32]]
    }
    const [A, B, C, D] = col(i), [E, F, G, H] = col(i + 1)
    face([A, E, F, B], slate, 5, i < 2 ? 1.1 : 0.91)
    face([A, E, G, C], brick)
    if (i === 1 || i === 2) face([B, F, [5.73, 20.15, -32]], slate, 5)
    face([[B[0], i === 2 ? 20.15 : B[1], -32], [F[0], i === 1 ? 20.15 : F[1], -32], H, D], brick)
    if (i === 0 || i === 3) {
      const [s, e, low, back] = i === 0 ? [A, B, C, D] : [E, F, G, H]
      face([s, e, back, low], red)
      const [x, h] = i === 0 ? E : A
      face([[x, h, -7.1], [x, h, -3.3], [x, 19.02, -3.3], [x, 19.02, -7.1]], brick)
    }
  }
  return p
}

function cross({ box }, x, h, z, w) {
  box(x - w * 0.08, h, z - 0.08, x + w * 0.08, h + w * 1.45, z + 0.08, slate)
  box(x - w / 2, h + w * 0.86, z - 0.09, x + w / 2, h + w, z + 0.09, slate)
}

function arch(f, x, y, r, z, width, color, n = 14, alternate) {
  const point = (i, radius, d) => [x + radius * Math.cos(Math.PI * i / n), y + radius * Math.sin(Math.PI * i / n), d]
  for (let i = 0; i < n; i++) {
    const a = point(i, r, z), b = point(i + 1, r, z)
    if (width) {
      f.face([a, b, point(i + 1, r + width, z), point(i, r + width, z)], i % 2 && alternate ? alternate : color)
      f.face([a, b, point(i + 1, r, z - 0.11), point(i, r, z - 0.11)], shade)
    } else f.face([a, b, [x, y, z]], color, color === glass ? 9.375 : 0)
  }
}

function light(f, x, sill, spring, r, z, color = glass) {
  panel(f, x - r, sill, x + r, spring, z, color, color === glass ? 9.375 : 0)
  arch(f, x, spring, r, z, 0, color)
  for (const s of [-1, 1]) {
    const a = x + s * (r + 0.067)
    f.box(a - 0.069, sill, z - 0.07, a + 0.069, spring, z + 0.14, red)
    f.box(a - 0.15, spring - 0.09, z, a + 0.15, spring + 0.055, z + 0.2, trim)
  }
  f.box(x - r - 0.19, sill - 0.12, z - 0.07, x + r + 0.19, sill, z + 0.2, trim)
  arch(f, x, spring, r, z + 0.14, 0.155, red)
  arch(f, x, spring, r + 0.15, z + 0.185, 0.113, trim, 18, brick)
}

function tower(f, p, front, x) {
  const { face } = f
  const a = p[front - 1], b = p[front + 2]
  const ring = [a, p[front], p[front + 1], b, [b[0], -6.2], [x + 1.35, -8.2], [x - 1.35, -8.2], [a[0], -6.2]]
  const at = ([u, v], h, k) => [x + (u - x) * k, h, -4.9 + (v + 4.9) * k]
  ring.forEach((u, i) => {
    const v = ring[(i + 1) % 8]
    for (const [h, t, k, r, color] of [[11.92, 12.1, 1, 1.047, shade], [12.1, 12.39, 1.047, 1.047, 0x72a59c], [12.39, 12.55, 1.047, 1, 0x93b9a7]]) {
      face([at(u, h, k), at(v, h, k), at(v, t, r), at(u, t, r)], color)
    }
    face([at(u, 12.55, 1), at(v, 12.55, 1), [x, 18.12, -4.9]], 0x557a79, 5, 0.86 + 0.18 * (i % 3))
    if (i < 3) for (const h of [0.74, 7.42, 10.96]) {
      face([at(u, h, 1.017), at(v, h, 1.017), at(v, h + 0.117, 1.017), at(u, h + 0.117, 1.017)], shade)
      face([at(u, h + 0.117, 1.017), at(v, h + 0.117, 1.017), at(v, h + 0.18, 1), at(u, h + 0.18, 1)], trim)
    }
  })
  cross(f, x, 18.07, -4.9, 0.68)
}

function gable({ face }, x, half, y, h, z, back, color) {
  for (const s of [-1, 1]) {
    const edge = x + half * s
    face([[edge, y, z], [x, h, z], [x, y, z]], color)
    face([[edge, y, z], [x, h, z], [x, h, back], [edge, y, back]], slate, 5)
    for (const [dy, w, tint] of [[0, 0.17, stone], [-0.13, 0.13, shade]]) {
      face([[edge, y + dy, z + 0.08], [x, h + dy, z + 0.08], [x, h + dy + w, z + 0.08], [edge, y + dy + w, z + 0.08]], tint)
    }
  }
}

function porch(f) {
  const { face, box, length: w } = f
  const bay = w / 3
  box(0, -1.32, -3.22, w, 1.04, 0.3, 0x685950)
  for (let i = 0; i < 6; i++) box(0.19, -0.43, 0.28 + i * 0.29, w - 0.19, 1.04 * (1 - i / 6), 0.58 + i * 0.29, 0x7b7065)
  for (let k = 0; k < 4; k++) {
    const x = k * bay + (k === 0 ? 0.19 : k === 3 ? -0.19 : 0)
    for (const dx of [-0.17, 0.17]) {
      const u = x + dx
      for (let i = 0; i < 10; i++) {
        const point = (j, y) => [u + 0.158 * Math.cos(j * Math.PI / 5), y, 0.032 + 0.158 * Math.sin(j * Math.PI / 5)]
        face([point(i, 1.17), point(i + 1, 1.17), point(i + 1, 3.18), point(i, 3.18)], stone, 0, 0.83 + 0.17 * Math.sin(i * Math.PI / 5))
      }
    }
    for (const [lo, hi, r, tint] of [[0, 1.2, 0.42, shade], [1.21, 1.33, 0.38, trim], [3.11, 3.32, 0.38, shade], [3.32, 3.46, 0.47, trim], [3.46, 4.18, 0.35, brick], [4.11, 4.3, 0.46, red]]) {
      box(x - r, lo, -0.45, x + r, hi, r - 0.17, tint)
    }
  }
  for (let k = 0; k < 3; k++) {
    const x = (k + 0.5) * bay, r = k === 1 ? 1.51 : 1.34, y = 4.23
    // Underside of the arch extends into the shadow of the loggia.
    const curve = (i, z) => [x + r * Math.cos(i * Math.PI / 16), y + r * Math.sin(i * Math.PI / 16), z]
    for (let i = 0; i < 16; i++) {
      const a = curve(i, 0), b = curve(i + 1, 0)
      face([a, b, [b[0], 6.42, 0], [a[0], 6.42, 0]], red)
      face([a, b, curve(i + 1, -0.51), curve(i, -0.51)], 0x583931)
    }
    for (const s of [-1, 1]) {
      panel(f, x + s * r, y, x + s * bay / 2, 6.42, 0, red)
      box(x + s * r - 0.04, 4.26, -0.51, x + s * r + 0.04, 5, -0.01, shade)
    }
    arch(f, x, y, r, 0.12, 0.31, trim, 15, brick)
    arch(f, x, y, r + 0.31, 0.19, 0.056, stone)
    arch(f, x, y, r + 0.37, 0.21, 0.094, shade)
    gable(f, x, bay / 2, 6.42, k === 1 ? 7.75 : 7.46, 0, -3.22, red)
    for (let j = -2; j <= 2; j++) {
      const u = x + j * 0.33, h = 6.82 - Math.abs(j) * 0.11
      face([[u - 0.14, h, 0.02], [u, h + 0.14, 0.02], [u + 0.14, h, 0.02], [u, h - 0.14, 0.02]], trim)
    }
    panel(f, x - 1.32, 1.04, x + 1.32, 4.9, wall + 0.12, iron)
    for (const s of [-1, 1]) {
      const l = x + s * 0.5
      box(l - 0.49, 1.04, wall + 0.13, l + 0.49, 4.23, wall + 0.2, 0x761e20)
      panel(f, l - 0.36, 1.34, l + 0.36, 3.85, wall + 0.22, 0x5d1417)
    }
  }
  box(0, 6.32, -3.24, w, 6.42, -0.02, shade)
  for (const x of [0.16, w - 0.16]) box(x - 0.14, 4.3, -3.19, x + 0.14, 6.37, -0.04, brick)
}

function upper(f) {
  const { face, box, length: w } = f
  const c = w / 2
  box(-0.66, 0, wall - 0.35, w + 0.66, 19.66, wall, brick)
  gable(f, c, c + 0.81, 19.66, 25.87, wall, -3.34, brick)
  for (let i = 0; i < 7; i++) light(f, c + 1.55 * (i - 3), 7.91, 9.76, 0.456, wall + 0.04)
  box(-0.74, 12.33, wall - 0.1, w + 0.74, 12.64, wall + 0.34, red)
  for (let i = -11; i <= 11; i++) {
    const x = c + i * 0.52
    box(x - 0.108, 12.05, wall, x + 0.108, 12.34, wall + 0.29, shade)
  }
  for (const u of [-0.34, w + 0.34]) {
    box(u - 0.38, 7.31, wall - 0.78, u + 0.38, 21.27, wall + 0.26, brick)
    for (const h of [12.24, 19.27, 19.56, 21.25]) box(u - 0.51, h, wall - 0.82, u + 0.51, h + 0.17, wall + 0.38, trim)
  }
  for (const u of [1.94, w - 1.94]) {
    light(f, u, 14.48, 16.34, 0.5, wall + 0.04, 0x8ea4a1)
    for (let j = 0; j < 5; j++) {
      const y = 14.55 + j * 0.41
      panel(f, u - 0.5, y, u + 0.5, y + 0.04, wall + 0.07, iron)
    }
    for (const dx of [-0.18, 0.18]) panel(f, u + dx, 14.5, u + dx + 0.04, 16.7, wall + 0.08, iron)
  }
  // The sculptural niche is blocked in as low relief; no figure detail inferred.
  light(f, c, 12.99, 16.6, 0.99, wall + 0.04, shade)
  arch(f, c, 16.6, 1.27, wall + 0.13, 0.41, red, 26, trim)
  face([[c - 0.72, 13.02, wall + 0.23], [c + 0.69, 13.24, wall + 0.26], [c + 0.34, 15.86, wall + 0.44], [c - 0.34, 15.63, wall + 0.46]], 0xc69473)
  arch(f, c + 0.04, 15.86, 0.31, wall + 0.44, 0, trim)
  face([[c - 0.59, 13.34, wall + 0.32], [c + 0.28, 13.54, wall + 0.44], [c + 0.53, 15.37, wall + 0.56], [c + 0.21, 14.7, wall + 0.54]], shade)
  face([[c - 0.79, 14.32, wall + 0.58], [c + 0.19, 14.54, wall + 0.57], [c + 0.47, 15.13, wall + 0.47], [c - 0.71, 14.54, wall + 0.58]], trim)
  box(c - 0.92, 12.74, wall, c + 0.92, 13.08, wall + 0.58, red)
  for (const u of [0.61, c - 2.24, c + 2.24, w - 0.61]) {
    for (const dx of [-0.124, 0.124]) box(u + dx - 0.098, 12.64, wall, u + dx + 0.098, 19.59, wall + 0.24, red)
    for (const h of [14.34, 16.13, 19.42]) box(u - 0.31, h, wall, u + 0.31, h + 0.15, wall + 0.32, trim)
  }
  arch(f, c, 19.53, 2.01, wall + 0.25, 0.42, red, 40, trim)
  arch(f, c, 19.53, 2.44, wall + 0.28, 0.1, stone, 40)
  for (let i = 0; i < 36; i++) {
    const at = (j, r, d) => [c + r * Math.cos(j * Math.PI / 18), 19.78 + r * Math.sin(j * Math.PI / 18), wall + d]
    face([at(i, 0.59, 0.07), at(i + 1, 0.59, 0.07), at(i, 0, 0.07)], glass, 9.375)
    for (const [r, R, z, d, tint] of [[0.59, 0.6, 0.07, 0.33, shade], [0.6, 0.83, 0.33, 0.26, trim], [0.83, 1.06, 0.26, 0.4, red], [1.06, 1.18, 0.4, 0.41, stone], [1.18, 1.22, 0.41, 0, shade]]) {
      face([at(i, r, z), at(i + 1, r, z), at(i + 1, R, d), at(i, R, d)], tint)
    }
  }
  for (let i = 0; i < 11; i++) for (let j = i - 10; j <= 10 - i; j++) {
    const x = c + j * 0.51, y = 19.94 + i * 0.5
    if (Math.hypot(x - c, y - 19.53) < 2.76) continue
    face([[x - 0.19, y, wall + 0.04], [x, y + 0.18, wall + 0.04], [x + 0.19, y, wall + 0.04], [x, y - 0.18, wall + 0.04]], red)
  }
  box(c - 0.36, 25.42, wall - 0.42, c + 0.36, 26.41, wall + 0.18, trim)
  cross(f, c, 26.38, wall - 0.12, 0.89)
}

export function draw(batch, { ring }) {
  const f = rowFrame(batch, ring[0], ring[1], -0.68)
  const p = shell(f, ring)
  for (const [i, x] of [[27, -3.02], [3, 14.48]]) {
    tower(f, p, i, x)
    const bay = rowFrame(batch, ring[i], ring[i + 1], -0.68)
    const axis = bay.length / 2 + (i === 3 ? 0.24 : 0)
    light(bay, axis, 3.71, 5.8, 0.39, 0.03)
    light(bay, axis, 7.98, 9.46, 0.44, 0.03)
    for (let j = 0; j < 6; j++) {
      const u = (j + 0.5) * bay.length / 6
      bay.box(u - 0.092, 11.67, -0.04, u + 0.092, 12.02, 0.17, shade)
    }
  }
  const aisle = rowFrame(batch, ring[25], ring[26], -0.68)
  light(aisle, aisle.length / 2, 2.83, 5.03, 0.78, 0.04)
  upper(f)
  porch(f)
}
