import earcut from 'earcut'
import { rowFrame } from './row-frame.js'
import { TILE } from './geo.js'

const sand = 0xc2ad90, jamb = 0xa7957b, dark = 0x2d2a29, wood = 0x83442c
const rock = [0x6f665c, 0x817a6d, 0x645853, 0x676567, 0x84786c, 0x534f4d, 0x686263, 0x75634e]
const patina = 0x658c7c, slate = 0x665f5d

function panel({ face }, l, b, r, t, z, color, kind = 0) {
  face([[l, b, z], [r, b, z], [r, t, z], [l, t, z]], color, kind)
}

// The mortar plane has actual holes. Clip the facing courses against the
// stone surrounds and the two different rakes, leaving narrow light joints.
function stone(f, openings, outline, edges) {
  const points = [...outline], holes = []
  for (const [x, width, b, t] of openings) {
    const l = x - width / 2, r = x + width / 2
    holes.push(points.length)
    points.push([l, b], [l, t], [r, t], [r, b])
  }
  const indices = earcut(points.flat(), holes)
  for (let i = 0; i < indices.length; i += 3) {
    f.face(indices.slice(i, i + 3).map((k) => [...points[k], 0]), 0x94877a)
  }
  const max = Math.max(...outline.map((p) => p[1]))
  for (let y = -0.56, i = 0; y < max; i++) {
    const top = Math.min(max, y + [0.24, 0.17, 0.225, 0.275, 0.196, 0.151, 0.25][i % 7])
    const [start, end] = edges(top)
    let slices = [[start, end]]
    for (const [x, width, b, t] of openings) {
      if (y > t || top < b) continue
      const l = x - width / 2, r = x + width / 2
      slices = slices.flatMap(([a, c]) => [[a, Math.min(c, l)], [Math.max(a, r), c]]).filter(([a, c]) => c > a)
    }
    for (const [l, r] of slices) {
      for (let a = l, j = 0; a < r - 0.035 && top - y > 0.028; j++) {
        const n = (i * 17 + j * 41 + i * j * 7 + Math.round(l * 27)) % 73
        let c = Math.min(r, a + 0.29 + (n % 12) * 0.045)
        if (r - c < 0.16) c = r
        panel(f, a, y, c - 0.017, top - 0.017, 0.008 + (n % 3) * 0.002, rock[n % 8])
        a = c
      }
    }
    y = top
  }
}

function entrance(f, l, r, b, t, z) {
  const { box } = f, x = (l + r) / 2
  panel(f, l, b, r, t, z, dark)
  for (const center of [x - 0.388, x + 0.388]) {
    box(center - 0.373, b, z, center + 0.373, t - 0.075, z + 0.052, wood)
    for (const [lo, hi] of [[b + 0.14, b + 0.58], [b + 0.71, b + 1.36], [b + 1.5, t - 0.22]]) {
      panel(f, center - 0.245, lo, center + 0.245, hi, z + 0.057, hi > t - 0.3 ? 0x403833 : 0x663821)
      box(center - 0.256, lo - 0.022, z, center + 0.256, lo + 0.006, z + 0.083, 0x9a5633)
    }
    const u = center + (center < x ? 0.29 : -0.29)
    box(u - 0.021, 1.44, z + 0.05, u + 0.021, 1.74, z + 0.169, 0xb58852)
  }
  box(l - 0.18, t + 0.19, -0.01, r + 0.18, t + 0.51, 0.079, sand)
  panel(f, l - 0.039, t + 0.25, r + 0.039, t + 0.45, 0.084, jamb)
  for (let i = 0; i < 4; i++) {
    box(l - 0.216, -0.44, -0.045, r + 0.216, b * (i + 1) / 4, 1.35 - 0.3 * i, 0x90867a)
  }
}

function light(f, [x, width, b, t], count) {
  const { box, face } = f, l = x - width / 2, r = x + width / 2, z = count ? -0.167 : -0.59
  const frame = count ? 0.171 : 0.217
  for (const u of [l, r]) {
    face([[u, b, z], [u, b, 0.04], [u, t, 0.04], [u, t, z]], 0x84715e)
    box(u === l ? u - frame : u, b, -0.023, u === l ? u : u + frame, t, 0.048, jamb)
  }
  box(l - frame, b - 0.153, z, r + frame, b, 0.092, sand)
  box(l - frame, t, z, r + frame, t + 0.19, 0.07, sand)
  if (!count) return entrance(f, l, r, b, t, z)
  const step = width / count
  for (let i = 0; i < count; i++) {
    const a = l + step * i
    if (i) box(a - 0.047, b, z, a + 0.047, t, 0.039, sand)
    panel(f, a, b, a + step, t, z, 0x414449, 9.375)
    for (const u of [a, a + step - 0.031]) panel(f, u, b, u + 0.031, t, z + 0.025, dark)
    if (width < 0.3) continue
    const mid = a + step / 2
    panel(f, mid - 0.012, b, mid + 0.012, t, z + 0.022, dark)
    for (let j = 0; j <= 5; j++) {
      const y = b + (t - b - 0.027) * j / 5
      panel(f, a, y, a + step, y + 0.027, z + 0.031, dark)
    }
  }
}

function dormer(f, x) {
  const { box, face } = f, l = x - 0.765, r = x + 0.765
  // Keep the cheeks down to the slates, not above a gap on the low side.
  for (const u of [l, r]) {
    face([[u, 8.54, -0.8], [u, 10.42, -0.8], [u, 11.06, -2.9]], 0x948c7b)
    for (let i = 0; i < 7; i++) {
      const b = 8.89 + i * 0.206, end = -0.86 - (b - 8.89) * 0.79
      const edge = u === l ? l - 0.009 : r + 0.009
      face([[edge, b, -0.8], [edge, b, end], [edge, b + 0.019, end], [edge, b + 0.019, -0.8]], slate)
    }
  }
  panel(f, l, 8.56, r, 10.44, -0.801, 0x645d51)
  panel(f, l + 0.13, 8.83, r - 0.13, 10.32, -0.777, 0x444343, 9.375)
  for (const u of [l + 0.093, x, r - 0.093]) box(u - 0.048, 8.8, -0.82, u + 0.048, 10.36, -0.702, dark)
  for (let i = 1; i <= 3; i++) {
    const y = 8.8 + i * 0.38
    panel(f, l + 0.14, y, r - 0.14, y + 0.027, -0.731, dark)
  }
  const roof = (k) => [[l - 0.11, 10.44 + k, -0.64], [r + 0.11, 10.44 + k, -0.64],
    [r + 0.11, 11.08 + k, -3.15], [l - 0.11, 11.08 + k, -3.15]]
  const top = roof(0.087), base = roof(0)
  face(top, 0x837970, 5)
  face(base, slate)
  for (let i = 0; i < 3; i++) {
    const a = (i + 3) % 4
    face([top[i], top[a], base[a], base[i]], dark)
  }
}

function roof(f, ring, { ridge, peak, eaves }) {
  const { face, length: w } = f, [left, right] = eaves
  const [a, b, , d] = ring, s = TILE / 4096
  const dx = (d[0] - a[0]) * s, dz = (d[1] - a[1]) * s
  const u = (b[0] - a[0]) * s / w, v = (b[1] - a[1]) * s / w
  const rear = ([x, h]) => [x + dx * u + dz * v, h, dz * u - dx * v]
  const section = [[0, left], [ridge, peak], [w, right]]
  const at = (p, t) => {
    const [x, h, z] = rear(p)
    return [p[0] + t * (x - p[0]), h, z * t]
  }
  for (let i = 0; i < 2; i++) {
    const a = section[i], b = section[i + 1]
    face([at(a, 0), at(b, 0), rear(b), rear(a)], slate, 5)
    const n = i ? 31 : 14
    for (let j = 1; j < n; j++) {
      const strip = (t, y) => at([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t + 0.018], y)
      face([strip(j / n, 0), strip(j / n, 1), strip((j + 0.094) / n, 1), strip((j + 0.094) / n, 0)], 0x524e4b, 5)
    }
    const end = (x) => [x, -0.65]
    face([rear(a), rear(b), rear(end(b[0])), rear(end(a[0]))], 0x746d62)
  }
  face([[0, -0.65, 0], [0, left, 0], rear(section[0]), rear([0, -0.65])], 0x766e61)
  // Raised stone front coping and small stepped ears at the eaves.
  const line = [[0, 11.68], [ridge, 14.23], [w - 0.58, 8.91], [w, 9.08]]
  for (let i = 1; i < line.length; i++) {
    const [x, y] = line[i - 1], [r, t] = line[i]
    const path = (z, h) => [[x, y + h, z], [r, t + h, z]]
    face([...path(0.076, 0), ...path(0.076, -0.127).reverse()], sand)
    face([...path(0.076, 0), ...path(-0.28, 0).reverse()], jamb, 5)
    face([...path(-0.28, 0), ...path(-0.28, -1.18).reverse()], 0x817970)
  }
  return line
}

export function draw(m, { ring, fit }) {
  const front = rowFrame(m, ring[0], ring[1], -0.68), w = front.length
  const side = rowFrame(m, ring[1], ring[2], -0.68), h = fit.eaves[1]
  const cap = roof(front, ring, fit)
  stone(front, fit.front, [[0, -0.65], [w, -0.65], ...cap.slice().reverse()], (y) => [
    Math.max(0, (y - 11.68) * fit.ridge / (14.23 - 11.68)),
    y < 8.91 ? w : fit.ridge + (14.23 - y) * (w - 0.58 - fit.ridge) / (14.23 - 8.91),
  ])
  fit.front.forEach((opening, i) => light(front, opening, fit.lights[i]))
  front.box(2.19, 1.17, 0, w, 1.27, 0.064, jamb)
  front.box(0, 1.17, 0, 0.063, 1.27, 0.064, jamb)
  front.box(w - 0.14, h, -0.28, w, 9.028, 0.039, 0x776d5d)

  const scale = side.length / 21.892
  const openings = [1, 3].flatMap((i) => fit.sideCenters.map((d) => [d * scale, 1.33 * scale, ...fit.front[i].slice(2)]))
  stone(side, openings, [[0, -0.65], [side.length, -0.65], [side.length, h], [0, h]], () => [0, side.length])
  for (const opening of openings) light(side, opening, 2)
  side.box(0, 1.17, 0, side.length, 1.27, 0.071, jamb)
  side.box(0, h - 0.28, -0.04, side.length, h - 0.1, 0.134, jamb)
  side.box(0.28, h - 0.124, -0.04, side.length, h + 0.078, 0.213, patina)
  for (const d of [6.71, 10.48, 14.2]) dormer(side, d * scale)
}
