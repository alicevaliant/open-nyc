import earcut from 'earcut'
import { TILE } from './geo.js'
import { wallPlan } from './facades.js'
import { rowFrame } from './row-frame.js'

// 63 West 54th. x east along 54th; depth runs up Sixth Avenue. Only the
// upper storeys are visible in the photograph. The base keeps procedural bays.
const grade = -0.68, brick = 0xb3977f, limestone = 0xe2d4bf, warm = 0xc4b096
const shadow = 0x63544a, dark = 0x363332, glass = 0x3a4652, copper = 0x94bcb5

function panel({ face }, l, y, r, h, z, color, kind = 0) {
  face([[l, y, z], [r, y, z], [r, h, z], [l, h, z]], color, kind)
}

function cornice({ box, length: w }, y, depth) {
  box(-0.09, y - 0.21, -0.01, w + 0.09, y - 0.1, depth * 0.6, shadow)
  box(-0.16, y - 0.1, -0.01, w + 0.16, y + 0.12, depth, limestone)
}

// Dark double-hung lights with shallow projecting surrounds and individual sills.
function light(f, x, b, h, w = 0.94) {
  const l = x - w / 2, r = x + w / 2
  panel(f, l - 0.08, b - 0.06, r + 0.08, h + 0.08, 0.045, dark)
  panel(f, l, b, r, h, 0.088, glass, 9.375)
  const m = (b + h) / 2
  panel(f, l, m - 0.047, r, m + 0.047, 0.124, dark)
  panel(f, x - 0.032, b, x + 0.032, h, 0.118, dark)
  f.box(l - 0.12, b - 0.14, 0, r + 0.12, b - 0.02, 0.22, warm)
}

function paired(f, x, b, h) {
  for (const s of [-1, 1]) light(f, x + s * 0.65, b, h)
}

function oculus(f, x, y, radius, half = false) {
  const point = (j, r, z) => [x + Math.cos(j * Math.PI / 10) * r, y + Math.sin(j * Math.PI / 10) * r, z]
  for (let j = 0; j < (half ? 10 : 20); j++) {
    f.face([point(j, radius, 0.19), point(j + 1, radius, 0.19), [x, y, 0.19]], dark)
    f.face([point(j, radius, 0.25), point(j + 1, radius, 0.25), point(j + 1, radius + 0.16, 0.25), point(j, radius + 0.16, 0.25)], limestone)
  }
}

function urn(f, x, y) {
  f.box(x - 0.29, y, -0.27, x + 0.29, y + 0.2, 0.27, warm)
  f.box(x - 0.16, y + 0.2, -0.16, x + 0.16, y + 0.63, 0.16, limestone)
  f.box(x - 0.22, y + 0.63, -0.22, x + 0.22, y + 0.81, 0.22, limestone)
}

function parapet(f, x, y) {
  f.box(x - 1.9, y, -0.13, x + 1.9, y + 1.1, 0.17, warm)
  f.box(x - 2.02, y + 1.04, -0.19, x + 2.02, y + 1.21, 0.23, limestone)
  for (let j = -4; j <= 4; j++) {
    const a = x + j * 0.36
    panel(f, a - 0.1, y + 0.21, a + 0.1, y + 0.84, 0.2, shadow)
  }
}

function shaft(f, avenue) {
  const axes = avenue ? [3.55, 8.08, 13.02] : [3.15, 7.36, 12.05, 16.38, 20.56]
  for (let i = 0; i < 5; i++) {
    const b = 80.94 + 3.16 * i
    for (const x of axes) {
      if (avenue && x === axes[1]) light(f, x, b, b + 1.92)
      else paired(f, x, b, b + 1.92)
    }
  }
  const center = axes[Math.floor(axes.length / 2)]
  cornice(f, 92.7, 0.51)
  cornice(f, 96.14, 0.41)
  cornice(f, 97.12, 0.61)
  for (const x of [center - 1.95, center, center + 1.95]) {
    f.box(x - 0.17, 92.74, 0.12, x + 0.17, 96.04, 0.48, limestone)
    f.box(x - 0.3, 95.8, 0, x + 0.3, 96.06, 0.58, warm)
  }
  for (const x of [0.3, center - 2.8, center + 2.8, f.length - 0.3]) urn(f, x, 97.2)
}

function crown(f) {
  const x = f.length / 2
  cornice(f, 99.4, 0.24)
  cornice(f, 103.45, 0.44)
  for (const a of [0.21, f.length - 0.21]) {
    f.box(a - 0.38, 97.2, -0.12, a + 0.38, 104.7, 0.32, brick)
    urn(f, a, 104.7)
  }
  for (const a of [2.55, f.length - 2.55]) {
    light(f, a, 97.65, 99)
    light(f, a, 99.95, 102.04)
    oculus(f, a, 102.88, 0.35)
  }
  // The twin arches sit on a balcony below a shouldered, pierced pediment.
  for (const s of [-1, 1]) {
    const a = x + 0.87 * s
    light(f, a, 97.65, 99)
    light(f, a, 99.95, 102.42, 1.32)
    oculus(f, a, 102.42, 0.67, true)
    f.box(x + s * 1.81 - 0.15, 99, 0, x + s * 1.81 + 0.15, 104.9, 0.31, limestone)
    urn(f, x + s * 1.81, 104.9)
  }
  f.box(x - 2.22, 99.35, -0.1, x + 2.22, 99.71, 1.01, limestone)
  for (let j = -5; j <= 5; j++) f.box(x + j * 0.4 - 0.055, 99.71, 0.82, x + j * 0.4 + 0.055, 100.37, 0.96, warm)
  f.box(x - 2.15, 100.36, 0.78, x + 2.15, 100.53, 1, limestone)
  f.box(x - 1.65, 103.6, -1.42, x + 1.65, 104.7, 0.055, brick)
  const p = (i, z) => [x + i, 106.88 - Math.abs(i), z]
  for (const s of [-1, 1]) {
    f.face([p(0, 0.055), p(s * 2.18, 0.055), [x, 104.7, 0.055]], brick)
    f.face([p(0, 0.22), p(s * 2.18, 0.22), p(s * 2.18, -1.42), p(0, -1.42)], limestone)
  }
  oculus(f, x, 105.05, 0.46)
  urn(f, x, 106.88)
}

function shoulder(f, axes, avenue = false) {
  for (const x of axes) {
    for (let j = 0; j < 4; j++) {
      const b = 68.52 + 3.05 * j
      if (avenue && x === axes[1]) light(f, x, b, b + 1.81)
      else paired(f, x, b, b + 1.81)
    }
    parapet(f, x, 80.29)
  }
  if (avenue) {
    for (const x of [axes[0], axes[3]]) {
      for (const s of [-1, 1]) {
        const a = x + 1.34 * s
        f.box(a - 0.1, 67.75, -0.01, a + 0.1, 80.35, 0.25, limestone)
        urn(f, a, 81.45)
      }
      oculus(f, x, 81.26, 0.48, true)
    }
  }
  cornice(f, 77.01, 0.31)
  cornice(f, 80.21, 0.47)
}

// A short ridge on the lower hip; four facets meeting at a point on the cap.
function hip(f, x, X, d, D, h, l, r, y) {
  const a = [x, h, -d], b = [X, h, -d], c = [X, h, -D], e = [x, h, -D]
  const left = [l, y, -(D + d) / 2], right = [r, y, -(D + d) / 2]
  f.face([a, b, right, ...(l < r ? [left] : [])], copper)
  f.face([e, a, left], 0x7ba49e)
  f.face([b, c, right], 0x79a79c)
  f.face([c, e, left, ...(l < r ? [right] : [])], 0x688b82)
}

export function draw(batch, { ring }) {
  const [[ax, az], [bx, bz]] = ring, unit = TILE / 4096
  const f = rowFrame(batch, ring[0], ring[1], grade)
  const u = (bx - ax) * unit / f.length, v = (bz - az) * unit / f.length
  const point = (x, d) => [ax + (u * x + v * d) / unit, az + (v * x - u * d) / unit]
  const frame = (x, d, X, D) => rowFrame(batch, point(x, d), point(X, D), grade)
  const plan = ring.map(([x, z]) => [((x - ax) * u + (z - az) * v) * unit, ((x - ax) * v - (z - az) * u) * unit])
  const tris = earcut(plan.flat())
  for (let i = 0; i < tris.length; i += 3) {
    f.face(tris.slice(i, i + 3).map(j => [plan[j][0], 67.64, -plan[j][1]]), shadow, 5)
  }
  for (let i = 0; i < ring.length; i++) {
    const a = ring[i], b = ring[(i + 1) % ring.length]
    const g = rowFrame(batch, a, b, grade)
    const street = i === 0 || i === 4 || i === 9
    const top = street ? 60.47 : 66.96
    const { code, left, bays } = wallPlan(g.length, top, 1, street ? 14 : 0, street ? 18 : 20, 1926)
    const vertex = ([x, z], y, phase) => batch.vertex(x * unit, y, z * unit, brick, 0.94, code, phase)
    batch.quad(vertex(b, -2, left), vertex(a, -2, left + bays), vertex(a, top, left + bays), vertex(b, top, left))
    if (!street) continue
    panel(g, 0, 61.15, g.length, 67.64, 0, brick)
    cornice(g, 67.58, 0.55)
    cornice(g, 61.15, 0.34)
    const n = i === 9 ? 6 : 3
    // The top two courses are visible on the near corner. Continue the
    // arch/square pairs across shadowed bays with the same spacing.
    for (let j = 0; j < n; j++) {
      const x = (j + 0.5) * g.length / n
      paired(g, x, 64.87, 66.79)
      paired(g, x, 61.65, 63.42)
      for (const s of [-1, 1]) oculus(g, x + 0.65 * s, 63.42, 0.47, true)
      parapet(g, x, 67.65)
    }
  }

  // Two street shoulders leave the mapped central notch open below.
  f.box(2.55, 67.57, -26.4, 33.4, 80.29, -4.7, brick)
  for (const [l, r] of [[2.55, 12.35], [23.35, 33.4]]) {
    f.box(l, 67.57, -4.7, r, 80.29, -2.7, brick)
    shoulder(frame(l, 2.7, r, 2.7), [2.92, 7.13])
  }
  shoulder(frame(2.55, 26.4, 2.55, 2.7), [4.92, 10.65, 15.04, 21.1], true)
  shoulder(frame(12.35, 4.7, 23.35, 4.7), [2.85, 8.17])
  shoulder(frame(33.4, 2.7, 33.4, 26.4), [3.1, 8.1, 12.54, 16.68, 20.76])

  f.box(6.7, 80.21, -22.3, 29.6, 97.15, -7, brick)
  shaft(frame(6.7, 22.3, 6.7, 7), true)
  shaft(frame(6.7, 7, 29.6, 7), false)
  f.box(8, 97.1, -21, 28.7, 103.41, -8.2, brick)
  crown(frame(8, 21, 8, 8.2))
  crown(frame(8, 8.2, 28.7, 8.2))
  hip(f, 7.83, 28.87, 8.03, 21.17, 103.41, 14.2, 21.39, 109.96)

  // North towerlet in the skyline rises behind the lower copper planes.
  f.box(10.45, 80.26, -23.98, 19.5, 112.05, -14.93, 0xb59c86)
  const west = frame(10.45, 23.98, 10.45, 14.93), south = frame(10.45, 14.93, 19.5, 14.93)
  for (const g of [west, south]) {
    cornice(g, 112.01, 0.4)
    oculus(g, g.length / 2, 110.87, 0.53)
  }
  for (const x of [4.37, 6.53]) {
    light(west, x, 107.4, 109.1)
    oculus(west, x, 109.1, 0.49, true)
  }
  hip(f, 10.29, 19.65, 14.77, 24.13, 112.05, 14.97, 14.97, 117.135)
  f.box(14.86, 116.93, -19.56, 15.08, 118.43, -19.34, 0x54837d)
  f.box(10.34, 103.5, -24.68, 11.96, 115.52, -23.11, brick)
  f.box(10.24, 115.52, -24.78, 12.06, 115.82, -23.01, limestone)
}
