import earcut from 'earcut'
import { rowFrame } from '../../row-frame.js'
import { TILE } from '../../geo.js'
import { lettering } from '../../lettering.js'

const ashlar = 0xd7c7af, light = 0xefe1c6, shade = 0x9d8a72, reveal = 0x756653
const iron = 0x322e2c, slate = 0x39404b, trim = 0xb5a187
const bays = [2.7, 5.98, 9.26]

// Carry the three measured sections out to the taper of the map ring.
function shell({ face, box, length: w }, [a, b, c, d]) {
  const k = (TILE / 4096) ** 2 / w, u = (b[0] - a[0]) * k, v = (b[1] - a[1]) * k
  const back = [d, c].map(([x, z]) => [(x - a[0]) * u + (z - a[1]) * v, (x - a[0]) * v - (z - a[1]) * u])
  function edge(i, depth, height) {
    const [x, end] = back[i]
    const t = depth == null ? end : depth
    return [i * w + (x - i * w) * t / end, height, -t]
  }
  function cross(z, base, top) {
    face([edge(0, z, base), edge(1, z, base), edge(1, z, top), edge(0, z, top)], trim)
  }
  for (const [s, e, y, h] of [[0, 16.5, 15.186, 15.48], [16.5, 24.9, 17.927, 18.222], [24.9, null, 5.76, 5.79]]) {
    for (const i of [0, 1]) {
      face([edge(i, s, -0.7), edge(i, e, -0.7), edge(i, e, h), edge(i, s, y)], 0x997869)
    }
    face([edge(0, s, y), edge(1, s, y), edge(1, e, h), edge(0, e, h)], 0x8c8983, 5)
  }
  cross(16.5, 15.48, 17.927)
  cross(24.9, 5.76, 18.222)
  cross(null, -0.7, 5.79)
  box(0.04, 15.31, -14.42, 0.89, 18.93, -13.24, 0x906b58)
  for (const x of [2.14, 5.32]) {
    box(x - 0.66, 15.28, -12.24, x + 0.66, 16.93, -9.61, 0x837b70, 5)
    box(x - 0.72, 16.93, -12.29, x + 0.72, 17.02, -9.56, 0xb8b4ae, 5)
  }
}

function rect(x, r, y, h) {
  return [[x - r, y], [x + r, y], [x + r, h], [x - r, h]]
}

function wall({ face, length: w }, y, h, z, holes) {
  const points = rect(w / 2, w / 2, y, h), starts = []
  for (const [shape, back] of holes) {
    starts.push(points.length)
    points.push(...shape)
    let a = shape.at(-1)
    for (const b of shape) {
      face([[...a, z], [...a, back], [...b, back], [...b, z]], reveal)
      a = b
    }
  }
  const indices = earcut(points.flat(), starts)
  for (let i = 0; i < indices.length; i += 3) {
    face(indices.slice(i, i + 3).map((j) => [...points[j], z]), z < 0 ? 0xbca787 : ashlar)
  }
}

function arc(x, r, h, i) {
  const t = Math.PI * i / 20
  return [x + r * Math.cos(t), 3.43 + h * Math.sin(t)]
}

function arcade(f) {
  const { box, face, length: w } = f, holes = []
  for (const x of bays) {
    const door = x === bays[2], foot = door ? 0.76 : 0.42
    const shape = [[x - 1.04, foot], [x + 1.04, foot]]
    for (let i = 0; i <= 20; i++) shape.push(arc(x, 1.04, 1.34, i))
    holes.push([shape, -0.52])
    face(rect(x, 1.04, foot, 3.43).map((p) => [...p, -0.52]), slate, 9.375)
    for (let i = 0; i < 20; i++) {
      const p = arc(x, 1.04, 1.34, i), q = arc(x, 1.04, 1.34, i + 1)
      face([[x, 3.43, -0.52], [...p, -0.52], [...q, -0.52]], 0x343138)
      for (const r of [0.64, 0.93]) {
        const pt = (j, d) => [...arc(x, d, d * 1.29, j), -0.445]
        face([pt(i, r), pt(i + 1, r), pt(i + 1, r + 0.092), pt(i, r + 0.092)], iron)
      }
    }
    for (const dx of [-0.975, -0.64, 0, 0.64, 0.975]) {
      box(x + dx - 0.061, foot, -0.52, x + dx + 0.061, 3.43, -0.378, iron)
    }
    for (const y of [foot, door ? 1.04 : 1.89, 3.34]) box(x - 1.04, y, -0.52, x + 1.04, y + 0.12, -0.36, iron)
    for (const sign of [-1, 1]) {
      const a = x + sign * 0.12
      if (door) box(a - 0.023, 1.62, -0.52, a + 0.023, 2.04, -0.27, 0xb99860)
      for (const off of [0.39, 0.91]) {
        const l = x + sign * off
        face([[l, 4.77, 0.01], [l + 0.046, 4.77, 0.01], [l + sign * 0.32 + 0.046, 5.9, 0.01], [l + sign * 0.32, 5.9, 0.01]], reveal)
      }
    }
    face([[x - 0.11, 4.77, 0.03], [x + 0.11, 4.77, 0.03], [x + 0.23, 5.9, 0.03], [x - 0.23, 5.9, 0.03]], trim)
    box(x - 0.14, 5.34, 0, x + 0.14, 5.71, 0.15, light)
    box(x - 0.18, 5.68, 0, x + 0.18, 5.78, 0.24, ashlar)
  }
  wall(f, -0.7, 6.18, 0, holes)
  // Deep horizontal joints turn up toward the arch heads.
  for (let i = 0; i < 4; i++) {
    const a = i ? bays[i - 1] + 1.04 : 0, b = i < 3 ? bays[i] - 1.04 : w
    for (let j = 0; j < 12; j++) {
      const y = 0.32 + j * 0.425, lift = Math.max(0, j - 7) * 0.183
      const l = i ? a + lift * 0.66 : a, r = i < 3 ? b - lift * 0.66 : b
      face([[l, y + lift, 0.012], [r, y + lift, 0.012], [r, y + lift + 0.04, 0.012], [l, y + lift + 0.04, 0.012]], reveal)
      if (lift) for (const [p, q] of [[a, l], [b, r]]) {
        if (p !== q) face([[p, y, 0.012], [q, y + lift, 0.012], [q, y + lift + 0.04, 0.012], [p, y + 0.04, 0.012]], reveal)
      }
    }
  }
}

function approach({ face, box }) {
  const x = bays[2]
  for (let i = 0; i < 5; i++) box(x - 1.42, -0.15, i === 4 ? -0.52 : 0, x + 1.42, (i + 1) * 0.152, 2.27 - i * 0.294, trim)
  for (let i = 0; i < 5; i++) {
    const z = 2.27 - i * 0.294, y = (i + 1) * 0.152
    box(x - 1.42, y - 0.06, z - 0.077, x + 1.42, y + 0.007, z + 0.013, light)
  }
  for (const a of [x - 1.54, x + 1.54]) {
    box(a - 0.12, -0.15, 0, a + 0.12, 1.05, 1.21, ashlar)
    for (let j = 0; j < 5; j++) box(a - 0.12, -0.13, 1.21 + 0.23 * j, a + 0.12, 0.94 - j * 0.14, 1.44 + 0.23 * j, ashlar)
    for (let i = 0; i <= 4; i++) {
      const y = 1.06 - i * 0.152, z = 1.12 + i * 0.29
      box(a - 0.028, y - 0.26, z - 0.028, a + 0.028, y + 0.59, z + 0.028, iron)
    }
    for (const t of [a - 0.034, a + 0.034]) {
      face([[t, 1.65, 1.08], [t, 1.01, 2.34], [t, 1.08, 2.34], [t, 1.72, 1.08]], iron)
    }
    box(a - 0.053, 2.91, 0, a + 0.053, 3.05, 0.44, iron)
    box(a - 0.176, 2.69, 0.22, a + 0.176, 3.19, 0.56, 0xffdf95, 9)
    for (const t of [a - 0.18, a + 0.18]) box(t - 0.026, 2.66, 0.52, t + 0.026, 3.22, 0.59, iron)
    for (const y of [2.62, 3.18]) box(a - 0.22, y, 0.16, a + 0.22, y + 0.07, 0.62, iron)
    face([[a - 0.22, 3.25, 0.62], [a, 3.43, 0.39], [a + 0.22, 3.25, 0.62]], iron)
  }
  for (let i = 0; i <= 44; i++) {
    const t = 0.13 + i * 0.169
    box(t - 0.023, -0.11, 1.45, t + 0.023, 1.02, 1.49, iron)
  }
  for (const y of [0.14, 0.83, 0.97]) box(0.08, y, 1.42, 7.65, y + 0.046, 1.52, iron)
}

function turned({ face }, x, z, profile, n) {
  function point(i, [y, r]) {
    const a = 2 * Math.PI * i / n
    return [x + r * Math.sin(a), y, z + r * Math.cos(a)]
  }
  for (let i = 0; i < n; i++) {
    for (let j = 1; j < profile.length; j++) {
      const p = profile[j - 1], q = profile[j]
      face([point(i, p), point(i + 1, p), point(i + 1, q), point(i, q)], ashlar, 0,
        0.86 + 0.18 * Math.cos(i * 2 * Math.PI / n - 0.75))
    }
  }
}

function order(f) {
  const { box, face, length: w } = f, holes = []
  for (const x of bays) {
    for (const [r, y, h] of [[0.88, 6.88, 9.96], [0.62, 11.55, 12.27]]) {
      const opening = rect(x, r, y, h)
      holes.push([opening, -0.61])
      face(opening.map((p) => [...p, -0.61]), slate, 9.375)
      for (const a of [x - r, x - 0.044, x + r - 0.088]) box(a, y, -0.61, a + 0.088, h, -0.53, iron)
      for (const a of [x - r - 0.13, x + r]) box(a, y, -0.39, a + 0.13, h, -0.29, trim)
      for (const t of [y - 0.09, h]) box(x - r - 0.16, t, -0.4, x + r + 0.16, t + 0.104, -0.218, trim)
      box(x - r, h - 0.082, -0.61, x + r, h, -0.507, iron)
    }
    box(x - 0.88, 9.06, -0.61, x + 0.88, 9.18, -0.5, iron)
    box(x - 1.21, 10.39, -0.38, x + 1.21, 10.57, -0.08, trim)
    face([[x - 1.27, 10.57, -0.15], [x, 11.24, -0.15], [x + 1.27, 10.57, -0.15]], shade)
    face([[x - 0.79, 10.61, -0.137], [x, 11.02, -0.137], [x + 0.79, 10.61, -0.137]], light)
    for (const s of [-1, 1]) {
      const a = x + 1.3 * s
      face([[a, 10.5, -0.056], [x, 11.17, -0.056], [x, 11.29, -0.056], [a, 10.62, -0.056]], light)
      face([[a, 10.62, -0.056], [x, 11.29, -0.056], [x, 11.29, -0.38], [a, 10.62, -0.38]], ashlar)
      // Pendant relief flanking the small attic light.
      for (let i = 0; i < 6; i++) {
        const t = x + (0.97 - 0.045 * (i % 2)) * s, y = 11.69 + 0.188 * i
        face([[t, y - 0.14, -0.27], [t + 0.115, y, -0.26], [t, y + 0.14, -0.27], [t - 0.115, y, -0.26]], i % 2 ? shade : light)
      }
    }
    for (let i = -3; i <= 3; i++) {
      const a = x + i * 0.238
      box(a - 0.075, 12.47 + (i % 2) ** 2 * 0.066, -0.38, a + 0.075, 12.72, -0.255, trim)
    }
    box(x - 1.18, 6.22, -0.38, x + 1.18, 6.89, 0.02, reveal)
    for (let i = -4; i <= 4; i++) {
      turned(f, x + i * 0.237, 0.089, [[6.27, 0.089], [6.45, 0.049], [6.57, 0.096], [6.86, 0.062]], 6)
    }
  }
  wall(f, 6.18, 13.08, -0.38, holes)
  for (const x of [0.77, 4.34, 7.62, w - 0.77]) {
    box(x - 0.53, 6.2, -0.38, x + 0.53, 7.12, 0.34, ashlar)
    if (x < 1 || x > w - 1) box(x - 0.392, 7.12, -0.38, x + 0.392, 12.87, 0.14, light)
    else turned(f, x, 0.024, [[7.12, 0.45], [7.2, 0.47], [7.32, 0.39], [12.46, 0.34], [12.58, 0.4], [12.76, 0.44]], 20)
    box(x - 0.48, 12.76, -0.4, x + 0.48, 12.97, 0.46, trim)
    for (const t of [x - 0.375, x + 0.375]) {
      const point = (i, r, z) => [t + Math.cos(Math.PI * i / 6) * r, 12.69 + Math.sin(Math.PI * i / 6) * r, z]
      for (let i = 0; i < 12; i++) {
        face([point(i, 0.174, 0.51), point(i + 1, 0.174, 0.51), point(i + 1, 0.092, 0.51), point(i, 0.092, 0.51)], light)
        face([point(i, 0.174, 0.51), point(i + 1, 0.174, 0.51), point(i + 1, 0.174, 0.12), point(i, 0.174, 0.12)], shade)
        face([[t, 12.69, 0.51], point(i, 0.092, 0.51), point(i + 1, 0.092, 0.51)], shade)
      }
    }
  }
}

function parapet(f) {
  const { length: w, box } = f
  for (const [y, h, z, color] of [[5.88, 6.01, 0.25, light], [6.01, 6.29, 0.33, trim],
    [6.81, 6.93, 0.31, light], [12.95, 13.16, 0.58, light], [13.16, 13.36, 0.43, trim],
    [13.36, 14.04, 0.25, ashlar], [14.04, 14.18, 0.4, light], [14.18, 14.46, 0.46, shade],
    [14.46, 14.65, 0.62, trim], [14.65, 14.86, 0.81, light], [14.86, 15.33, 0.19, ashlar],
    [15.94, 16.05, 0.24, trim]]) box(0, y, -0.43, w, h, z, color)
  lettering(f, 'NEW YORK PUBLIC LIBRARY', w / 2, 13.48, 0.276, 7.45, 0.454, 0x604e40, 0.79, 0)
  for (let i = 0; i < 60; i++) box(i * 0.196 + 0.1, 14.21, 0.46, i * 0.196 + 0.21, 14.46, 0.56, ashlar)
  const span = (w - 0.72) / 6
  for (let i = 0; i <= 6; i++) {
    const a = i * span
    box(a, 15.33, -0.34, a + 0.72, 15.94, 0.161, ashlar)
    if (i === 6) break
    for (let j = 0; j < 5; j++) {
      turned(f, a + 0.833 + 0.231 * j, -0.07, [[15.33, 0.09], [15.54, 0.07], [15.69, 0.108], [15.94, 0.048]], 6)
    }
  }
}

export function draw(batch, { ring }) {
  const f = rowFrame(batch, ring[0], ring[1], -0.68)
  shell(f, ring)
  arcade(f)
  approach(f)
  order(f)
  parapet(f)
}
