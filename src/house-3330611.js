import earcut from 'earcut'
import { TILE } from './geo.js'
import { rowFrame } from './row-frame.js'
import { lettering } from './lettering.js'

// Saint Saviour High School. Local x increases west along Sixth Street.
const brick = 0xad5a48, dark = 0x592f2b, iron = 0x27282d, frame = 0x3e4044
const stone = 0xd0c3ae, cream = 0xe5d9c3, shade = 0xa18f7a, red = 0x691e20
const grade = -0.68
function panel({ face }, l, y, r, h, z, color, kind = 0) {
  face([[l, y, z], [r, y, z], [r, h, z], [l, h, z]], color, kind)
}

// Carry the masonry bond across the reveals. Courses stop at the jambs,
// not at the edges of the projecting dressings.
function facade(f, cuts) {
  const w = f.length
  const rows = [...new Set([-0.65, 1.87, 8.46, 21.43, ...cuts.flatMap(([, y, , h]) => [y, h])])]
    .sort((u, v) => u - v)
  for (let i = 1; i < rows.length; i++) {
    const low = rows[i - 1], high = rows[i], stops = [0, w]
    for (const [l, y, r, h] of cuts) if (low >= y && high <= h) stops.push(l, r)
    stops.sort((u, v) => u - v)
    for (let j = 0; j < stops.length; j += 2) {
      const l = stops[j], r = stops[j + 1]
      if (high <= 1.87) panel(f, l, low, r, high, 0, stone)
      else {
        panel(f, l, low, r, high, 0, brick)
        for (let k = Math.ceil(low / 0.09); low < 8.46 && k * 0.09 + 0.012 < high; k++)
          panel(f, l, 0.09 * k, r, 0.09 * k + 0.012, 0.014, 0xbf7861)
      }
      for (const y of [1.21, 1.42, 1.51]) if (y >= low && y < high)
        f.box(l, y, -0.012, r, y + 0.081, y === 1.42 ? 0.128 : 0.082, y === 1.21 ? shade : cream)
      for (let k = 0; k < 15; k++) {
        const y = 1.88 + k * 0.446
        if (y < low || y >= high) continue
        panel(f, l, y, r, y + 0.048, 0.021, dark)
        panel(f, l, y + 0.048, r, y + 0.064, 0.021, 0xcf866c)
      }
    }
  }
  for (const [l, y, r, h] of cuts) {
    const corners = [[l, y], [r, y], [r, h], [l, h]]
    for (let i = 0; i < 4; i++) {
      const p = corners[i], q = corners[(i + 1) % 4]
      f.face([[...p, 0], [...q, 0], [...q, -0.34], [...p, -0.34]], y < 1 ? shade : dark)
    }
  }
  for (const [y, h, z, color] of [[8.34, 8.44, 0.12, shade], [8.44, 8.76, 0.17, stone],
    [8.76, 8.87, 0.265, cream], [8.87, 8.98, 0.18, shade], [21.31, 21.43, 0.09, stone]])
    f.box(0, y, -0.05, w, h, z, color)
}

function lights(f, [l, y, r, h], i) {
  const { box, face } = f, middle = (l + r) / 2, low = y < 2, first = y === 5.91
  panel(f, l, y, r, h, -0.224, low ? 0x48474a : 0x75858a, i % 3 ? 9.25 : 9.375)
  for (const x of [l, middle - 0.047, r - 0.094]) box(x, y, -0.23, x + 0.094, h, -0.135, frame)
  for (const t of [y, y + (h - y) * 0.49, h - 0.086])
    box(l, t, -0.221, r, t + 0.086, -0.144, iron)
  panel(f, l, y + 0.68 * (h - y), r, y + 0.68 * (h - y) + 0.04, -0.18, frame)
  box(l - 0.092, y - 0.106, -0.24, r + 0.092, y, 0.128, cream)
  if (low) {
    // Splayed soldier courses over the narrow openings.
    for (let j = -4; j <= 4; j++) {
      const foot = middle + j * 0.153, head = middle + j * 0.191
      face([[foot - 0.071, h, 0.022], [foot + 0.071, h, 0.022], [head + 0.088, 4.44, 0.022],
        [head - 0.088, 4.44, 0.022]], j % 2 ? 0xa35b46 : 0x8f4736)
    }
  }
  if (first && [1, 2, 4, 6].includes(i)) {
    box(middle + 0.1, y, -0.19, r - 0.09, y + 0.39, 0.28, 0xd9d9d2)
    for (let j = 0; j < 6; j++) {
      const t = y + 0.045 + j * 0.053
      panel(f, middle + 0.15, t, r - 0.17, t + 0.029, 0.286, 0x687071)
    }
  }
}

function portal(f, x, near) {
  const { box } = f, l = x - 1.075, r = x + 1.075
  for (const s of [-1, 1]) {
    const c = x + s * 1.373
    box(c - 0.298, -0.44, -0.045, c + 0.298, 4.51, 0.105, stone)
    for (const offset of [0.162, -0.031, -0.205])
      box(c + offset - 0.029, 0.23, 0.1, c + offset + 0.029, 4.36, 0.149, cream)
  }
  box(x - 1.09, 3.85, -0.045, x + 1.09, 4.51, 0.105, stone)
  for (const [t, w, z, color] of [[3.93, 1.19, 0.154, cream], [4.12, 1.38, 0.137, shade],
    [4.33, 1.57, 0.176, cream], [4.48, 1.76, 0.241, shade], [4.68, 1.84, 0.326, cream],
    [4.8, 1.82, 0.271, stone], [4.97, 1.97, 0.391, cream]])
    box(x - w, t, -0.022, x + w, t + (t === 4.8 ? 0.17 : 0.12), z, color)
  for (let j = -11; j <= 11; j++)
    box(x + j * 0.148 - 0.054, 4.43, 0.158, x + j * 0.148 + 0.054, 4.57, 0.259, cream)
  panel(f, l, 0.28, r, 3.85, -0.332, red)
  for (const t of [l, x - 0.052, r - 0.104]) box(t, 0.28, -0.327, t + 0.104, 2.78, -0.249, 0x481415)
  for (const s of [-1, 1]) {
    const c = x + s * 0.52
    panel(f, c - 0.119, 1.26, c + 0.119, 2.06, -0.31, 0x332e2d, 9.375)
    panel(f, c - 0.452, 2.28, c + 0.452, 2.68, -0.313, 0x463639, 9.375)
    box(x + s * 0.128 - 0.029, 1.12, -0.316, x + s * 0.128 + 0.029, 1.64, -0.195, 0xb2a595)
  }
  for (const y of [2.19, 2.7, 3.76]) box(l, y, -0.328, r, y + 0.087, -0.222, red)
  if (near) {
    panel(f, l + 0.055, 2.85, r - 0.055, 3.72, -0.134, cream)
    lettering(f, 'SAINT SAVIOUR', x, 3.32, -0.112, 1.8, 0.276, 0x511726, 1, 0)
    lettering(f, 'HIGH SCHOOL', x, 3, -0.112, 1.65, 0.266, 0x511726, 1, 0)
  }
  box(l - 0.2, -0.45, -0.35, r + 0.2, 0.28, 0.339, stone)
  box(l - 0.235, -0.45, 0.336, r + 0.235, 0.14, 0.645, shade)
}

function envelope(f, ring) {
  const { face, box } = f, [[a, b], [c, e]] = ring
  const k = TILE / 4096 / Math.hypot(c - a, e - b), u = (c - a) * k, v = (e - b) * k
  const corners = ring.map(([x, z]) => {
    const d = v * (x - a) - u * (z - b)
    return [u * (x - a) + v * (z - b), 19.36 - 0.018 * d, -d]
  })
  const ids = earcut(corners.flatMap(([x, , z]) => [x, z]))
  for (let j = 0; j < ids.length; j += 3)
    face(ids.slice(j, j + 3).map((i) => corners[i]), 0x746e68, 5)
  for (let i = 1; i < corners.length; i++) {
    const p = corners[i], q = corners[(i + 1) % corners.length]
    face([[p[0], -0.65, p[2]], [q[0], -0.65, q[2]], q, p], 0x915140, 0, 0.82)
  }
  // The street parapet rises over two metres above the deck.
  box(0, 19.31, -0.61, f.length, 21.34, -0.025, 0x8e5142)
  box(0, 21.32, -0.67, f.length, 21.43, -0.051, stone)
  for (const [l, r, near, far, h] of [[0.17, 4.92, 8.6, 12.37, 21.69], [22.86, 28.1, 9.5, 12.85, 21.8]]) {
    box(l, 19, -far, r, h - 0.13, -near, 0x855249)
    box(l - 0.05, h - 0.13, -far - 0.05, r + 0.05, h, -near + 0.05, 0x878177, 5)
  }
}

function rails(f, a, b) {
  // Thin vertical faces keep the pedestrian surface free of an artificial ledge.
  const n = Math.round((b - a) / 0.148)
  for (let i = 0; i <= n; i++) {
    const x = a + i * (b - a) / n, r = i % 9 ? 0.014 : 0.036
    panel(f, x - r, -0.36, x + r, 1.16, 1.34, iron)
  }
  for (const y of [0.085, 0.937, 1.057]) panel(f, a, y, b, y + 0.05, 1.341, iron)
  for (const x of [a, b]) {
    for (let i = 0; i <= 8; i++) {
      const z = i * 0.155
      f.face([[x, -0.36, z], [x, -0.36, z + 0.035], [x, 1.16, z + 0.035], [x, 1.16, z]], iron)
    }
    f.face([[x, 1.057, 0], [x, 1.057, 1.34], [x, 1.107, 1.34], [x, 1.107, 0]], iron)
  }
}

export function draw(m, { ring }) {
  const [a, b] = ring, f = rowFrame(m, a, b, grade)
  const entries = [2.87, 26.55], holes = entries.map((x) => [x - 1.075, 0.28, x + 1.075, 3.85])
  for (let i = 1; i <= 9; i++) {
    const x = 2.95 * i
    if (i >= 3 && i <= 6) holes.push([x - 0.545, 1.7, x + 0.845, 3.84])
    for (const [y, h] of [[5.91, 8.2], [9.65, 13.08], [14.24, 17.67]])
      holes.push([x - 0.94, y, x + 0.94, h])
  }
  envelope(f, ring)
  facade(f, holes)
  for (const cut of holes.slice(2)) lights(f, cut, Math.round((cut[0] + cut[2]) / 5.9))
  for (const x of entries) portal(f, x, x === entries[0])
  rails(f, 0.08, 1.18)
  rails(f, 4.65, 24.78)
}
