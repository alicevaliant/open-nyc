import { TILE } from './geo.js'
import { rowFrame } from './row-frame.js'

// Bowne House. The nearly level ridge and eave run slightly askew to the map edge.
const shake = 0xc39e84, joint = 0x8d6b56, edge = 0x423633, dark = 0x2c292b
const glass = 0x43545a, sash = 0xf8eed6, zinc = 0x514f4e, stone = 0x7a7166

function panel(f, l, y, r, h, z, tint, kind = 0) {
  f.face([[l, y, z], [r, y, z], [r, h, z], [l, h, z]], tint, kind)
}

// Alternating edges of the wide shakes. The wall plane shows through at the laps.
function laps(f, ceiling) {
  const shades = [0xc8a78c, shake, 0xc5a28e, 0xcba992, 0xc8a48e]
  for (let i = 0; ; i++) {
    const y = 0.13 + i * 0.257, h = y + 0.238
    const [l, r] = ceiling(h)
    if (l >= r) break
    for (let x = l, j = i * 11; x < r; j++) {
      const end = Math.min(r, x + 0.19 + ((j * 7) % 11) * 0.011)
      if (end - x > 0.012) {
        f.face([[x, y, 0.025], [end - 0.006, y, 0.025], [end - 0.006, h, 0.009], [x, h, 0.009]], shades[(i + j * 3) % shades.length])
      }
      x = end
    }
  }
}

function windowBay(f, x, y, t, width, pair = false) {
  const l = x - width / 2, r = x + width / 2
  f.box(l, y, -0.015, r, t, 0.067, dark)
  panel(f, l + 0.072, y + 0.064, r - 0.072, t - 0.07, 0.078, sash)
  const a = l + 0.11, b = r - 0.11, s = y + 0.13, h = t - 0.13
  panel(f, a, s, b, h, 0.084, glass, 9.375)
  const n = pair ? 4 : width < 0.7 ? 2 : 3, m = t - y < 1.1 ? 2 : 4
  for (let i = 1; i < n; i++) {
    const u = a + i * (b - a) / n, half = pair && i === 2 ? 0.028 : 0.01
    panel(f, u - half, s, u + half, h, 0.094, sash)
  }
  for (let i = 1; i < m; i++) {
    const v = s + i * (h - s) / m, half = i === 2 ? 0.021 : 0.01
    panel(f, a, v - half, b, v + half, 0.098, sash)
  }
  f.box(l - 0.043, y - 0.046, 0.023, r + 0.043, y + 0.022, 0.132, edge)
  f.box(l - 0.02, t - 0.035, 0.035, r + 0.02, t + 0.021, 0.101, edge)
}

function porch(f) {
  const { box } = f
  box(5.12, 0.28, 0, 6.31, 2.69, 0.084, dark)
  for (const y of [0.47, 1.55]) {
    box(5.22, y, 0.08, 6.21, y + 0.94, 0.103, edge)
    panel(f, 5.29, y + 0.07, 6.14, y + 0.86, 0.114, dark)
  }
  box(6.1, 1.32, 0.09, 6.19, 1.42, 0.18, 0xbd9154)
  box(4.33, 0.05, 0.05, 7.1, 0.29, 2.03, stone)
  box(4.33, -1.11, -0.02, 7.1, 0.05, 2.32, 0x645b52)
  for (const x of [4.6, 6.83]) {
    box(x - 0.122, 0.26, 1.46, x + 0.122, 2.73, 1.704, edge)
    for (const y of [0.29, 2.54]) box(x - 0.163, y, 1.42, x + 0.163, y + 0.13, 1.744, edge)
  }
  box(4.33, 2.67, -0.03, 7.1, 2.92, 1.92, dark)
  box(4.24, 2.91, -0.03, 7.19, 2.98, 2.01, zinc)
  box(4.17, 2.98, -0.03, 7.26, 3.04, 2.08, dark)
  // Small hipped cap above the deep square portico.
  const a = [4.17, 3.04, 0], b = [4.17, 3.04, 2.08], c = [7.26, 3.04, 2.08]
  const p = [5.71, 3.37, 0], q = [5.71, 3.37, 0.56]
  f.face([a, b, q, p], zinc)
  f.face([b, c, q], 0x696560)
  f.face([c, [7.26, 3.04, 0], p, q], 0x433f3c)
  box(4.58, 1.15, 0.03, 5.03, 1.88, 0.136, edge)
  box(4.53, 1.12, 0.12, 5.08, 1.31, 0.285, 0xd6be90)
}

function dormer(f, x) {
  const a = x - 0.6, b = x + 0.6
  // The shallow shed meets the main roof at D=3.0.
  const head = d => 5.03 + 0.75 * d
  for (const u of [a, b]) {
    f.face([[u, 3.66, 0], [u, head(0.17), 0], [u, head(3), -2.83], [u, 6.91, -2.83]], shake)
  }
  panel(f, a, 3.67, b, head(0.17), 0, shake)
  windowBay(f, x, 3.8, 5, 1.1, true)
  f.box(a - 0.085, 5.02, 0, b + 0.085, 5.1, 0.135, dark)
  for (let i = 0; i < 18; i++) {
    const d = 0.035 + i * 0.165, t = d + 0.165
    f.face([[a - 0.09, head(d), 0.17 - d], [b + 0.09, head(d), 0.17 - d], [b + 0.09, head(t), 0.17 - t], [a - 0.09, head(t), 0.17 - t]], i % 2 ? zinc : 0x595754)
  }
}

function pitched(f, x, end, profile, tint, west, east) {
  const { face } = f
  const wall = (u, v, y, h, side) => {
    face([[side, -1.12, -u], [side, -1.12, -v], [side, h, -v], [side, y, -u]], side === x ? west : east)
  }
  for (let i = 1; i < profile.length; i++) {
    const [u, y] = profile[i - 1], [v, h] = profile[i]
    for (const side of [x, end]) wall(u, v, y, h, side)
    const n = Math.ceil(Math.hypot(v - u, h - y) / 0.18)
    const at = (s, k, drop) => [s, y + (h - y) * k / n - drop, -u - (v - u) * k / n]
    for (let j = 0; j < n; j++) {
      const l = x - 0.087, r = end + 0.087
      face([at(l, j, 0), at(r, j, 0), at(r, j + 1, 0), at(l, j + 1, 0)], j % 3 === 1 ? 0x655f5c : tint)
      face([at(l, j, -0.004), at(r, j, -0.004), at(r, j + 0.14, -0.004), at(l, j + 0.14, -0.004)], 0x45413d)
    }
    for (const s of [x - 0.087, end + 0.087]) {
      face([at(s, 0, 0), at(s, n, 0), at(s, n, 0.106), at(s, 0, 0.106)], edge)
    }
  }
  for (const [d, h] of [profile[0], profile.at(-1)]) {
    panel(f, x, -1.12, end, h, -d, west)
    f.box(x - 0.095, h - 0.15, -d - 0.09, end + 0.095, h, -d + 0.09, dark)
  }
}

function chimney(f, x, d, width, base, height) {
  const l = x - width / 2, r = x + width / 2
  f.box(l, base, -d - 0.52, r, height, -d + 0.52, 0x95594b)
  for (let y = height - 0.12; y > base; y -= 0.11) {
    panel(f, l, y, r, y + 0.012, -d + 0.531, 0xc6a188)
    f.face([[l - 0.01, y, -d - 0.52], [l - 0.01, y, -d + 0.52], [l - 0.01, y + 0.012, -d + 0.52], [l - 0.01, y + 0.012, -d - 0.52]], 0xbc9b86)
  }
  f.box(l - 0.059, height - 0.14, -d - 0.58, r + 0.059, height, -d + 0.58, 0x814739)
}

export function draw(batch, spec) {
  const [a, b] = spec.ring, grade = -0.9
  const dx = b[0] - a[0], dz = b[1] - a[1]
  const u = dx + 0.028 * dz, v = dz - 0.028 * dx, span = Math.hypot(u, v)
  // Each subframe has its own origin in metres measured back from the eave.
  const frame = (d, west = false) => {
    const scale = d * 4096 / (span * TILE)
    const x = a[0] + v * scale, z = a[1] - u * scale
    return rowFrame(batch, [x, z], west ? [x + v, z - u] : [x + u, z + v], grade)
  }
  const roof = frame(0), front = frame(0.17)
  pitched(roof, 0, 15.87, [[0.17, 3.66], [3.58, 8.02], [10.63, 5.34]], 0x5d5957, joint, shake)
  roof.box(-0.01, -1.13, -10.64, 15.88, 0.127, -0.156, stone)
  laps(front, h => [0, h < 3.51 ? 15.87 : 0])
  for (const [x, t] of [[1.33, 2.6], [3.46, 2.6], [8.35, 2.53], [11.28, 2.42], [14, 2.41]]) {
    windowBay(front, x, 0.73, t, 0.98)
  }
  porch(front)
  for (const x of [2.68, 6.83, 11.27]) dormer(front, x)
  for (const x of [0.15, 15.72]) {
    front.box(x - 0.044, 0, 0.045, x + 0.044, 3.52, 0.145, dark)
    const q = x < 1 ? 0.44 : 15.43
    front.box(q - 0.065, 2.93, 0.026, q + 0.065, 3.06, 0.178, 0xffd383, 9.25)
  }
  // West frame: horizontal coordinates run front to back; mirror the relief.
  const side = frame(0, true)
  const west = {
    face: (points, ...args) => side.face(points.map(([x, y, z]) => [x, y, -z]), ...args),
    box: (l, y, z, r, h, t, ...args) => side.box(l, y, -t, r, h, -z, ...args),
  }
  laps(west, h => [Math.max(0.17, (h - 3.44) / 1.28), Math.min(10.63, (9.38 - h) / 0.38)])
  for (const [d, t] of [[3.65, 2.54], [8.73, 2.16]]) windowBay(west, d, 0.64, t, 1.11)
  for (const d of [3.5, 6.9, 9.25]) windowBay(west, d, 3.21, 5.06, 1.12)
  windowBay(west, 3.56, 6.15, 6.98, 0.58)
  west.box(1.22, 1.35, 0.016, 2.3, 2.15, 0.087, 0x393332)
  chimney(roof, 6.34, 4.14, 1.21, 7.13, 9.64)
  roof.box(5.63, 7.68, -4.73, 7.05, 8.05, -3.52, 0xa6a8a5)

  const wing = rowFrame(batch, a, b, grade)
  pitched(wing, 15.5, 22.4, [[1.29, 2.71], [6.58, 6.48], [11, 3.67]], zinc, shake, shake)
  chimney(wing, 22.05, 5.35, 0.85, 4.8, 7.59)
  wing.box(22.35, -1.1, -8.33, 26.35, 2, -1.74, shake)
  for (const d of [1.74, 8.33]) {
    wing.face([[22.35, 2, -d], [26.35, 2, -d], [26.35, 2.02, -d], [22.35, 3.47, -d]], shake)
  }
  wing.face([[22.35, 3.47, -1.74], [26.35, 2.02, -1.74], [26.35, 2.02, -8.33], [22.35, 3.47, -8.33]], zinc)
}
