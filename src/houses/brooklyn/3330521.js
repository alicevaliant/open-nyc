import { archHead } from '../../kit/arches.js'
import { traceryBar } from '../../kit/rake.js'
import { trimBands } from '../../kit/trim.js'
import { TILE } from '../../geo.js'
import { rowFrame } from '../../row-frame.js'

const stone = 0xd3cfc6, upper = 0xacaeaa, pale = 0xe4dfd4, shade = 0x827d77
const shadow = 0x4e4b48, dark = 0x343337, glass = 0x374d5b, sky = 0x8498a6, wood = 0xa66e49

function shell({ face, length: w }, ring, { plane, cap }) {
  const [a, b] = ring
  const t = Math.atan2(b[1] - a[1], b[0] - a[0])
  const points = ring.map(([x, z]) => {
    const dx = (x - a[0]) * TILE / 4096, dz = (z - a[1]) * TILE / 4096
    const depth = dx * Math.sin(t) - dz * Math.cos(t)
    return [dx * Math.cos(t) + dz * Math.sin(t), plane[0] + plane[1] * depth, -depth]
  })
  face(points, 0x858483, 5)
  const at = ([x, , z], h) => [x, h, z]
  const inset = points.map(([x, y, z]) => [x + (x < w / 2 ? 0.24 : -0.24), y, z + (z < -6 ? 0.24 : -0.24)])
  for (let i = 0; i < 4; i++) {
    const j = (i + 1) % 4
    const l = points[i], r = points[j], a = inset[i], b = inset[j]
    if (i) face([at(l, -0.5), at(r, -0.5), at(r, cap), at(l, cap)], upper, 0, i === 3 ? 0.91 : 0.77)
    face([at(l, cap), at(r, cap), at(b, cap), at(a, cap)], pale)
    face([at(a, plane[0] - 0.8), at(b, plane[0] - 0.8), at(b, cap), at(a, cap)], shade)
  }
}

function round({ face }, x, y, z, r, color, n = 12) {
  const p = i => [x + r * Math.cos(i * 2 * Math.PI / n), y + r * Math.sin(i * 2 * Math.PI / n), z]
  for (let i = 0; i < n; i++) face([[x, y, z], p(i), p(i + 1)], color)
}

// A short apron and paired end brackets drop from each outer upper sill.
function apron(f, x) {
  trimBands(f, x, x, [
    [6.35, 6.64, 0.52, 0, 0.182, shade],
    [6.4, 6.58, 0.45, 0.166, 0.214, stone],
    [6.6, 6.68, 0.93, 0.14, 0.273, shadow],
  ])
  for (const u of [x - 0.72, x + 0.72]) {
    trimBands(f, u, u, [
      [6.35, 6.43, 0.165, 0, 0.195, shade],
      [6.43, 6.55, 0.155, 0, 0.237, stone],
      [6.55, 6.64, 0.182, 0, 0.295, upper],
    ])
  }
}

// A pair of timber fields beneath the door arch, not a glazed transom.
function doorHead(f, x, spring, z) {
  archHead(f, { x, spring, radius: 0.445, segments: 12 }, ({ fan, band }) => {
    fan(z + 0.043, 0xb57b54)
    band(0, z + 0.043, 0.052, z + 0.019, 0x78432a)
    band(0.052, z + 0.019, 0.092, z + 0.067, 0x603922)
    band(0.092, z + 0.067, 0.14, z + 0.014, wood)
  })
  f.box(x - 0.054, spring, z, x + 0.054, spring + 0.54, z + 0.088, wood)
  f.box(x - 0.54, spring - 0.056, z, x + 0.54, spring + 0.033, z + 0.076, 0x70402b)
}

function keyBlock(f, x, top, high) {
  const { face, box } = f
  const bottom = top - 0.05, cap = top + 0.34
  for (const s of [-1, 1]) {
    const a = x + s * 0.096, b = x + s * 0.16
    face([[a, bottom, 0.205], [b, cap, 0.205], [b, cap, 0], [a, bottom, 0]], shade)
    if (!high) {
      traceryBar(f, [x + s * 0.47, top + 0.12], [x + s * 0.7, top + 0.38], 0.032, 0.023, shade)
    }
  }
  face([[x - 0.096, bottom, 0.205], [x + 0.096, bottom, 0.205],
    [x + 0.16, cap, 0.205], [x - 0.16, cap, 0.205]], stone)
  box(x - 0.102, bottom, 0, x + 0.102, bottom + 0.071, 0.225, pale)
  box(x - 0.173, top + 0.3, 0, x + 0.173, top + 0.38, 0.235, pale)
}

// Fill the wall around a real recess. Only the outer sashes and door have round heads.
function opening(f, x, left, right, high, center) {
  const { box, face } = f
  const door = center && !high, arch = !center || door
  const wall = high ? upper : stone, base = high ? 6.74 : door ? 1.91 : 2.46
  const r = door ? 0.77 : 0.59, top = high ? 8.99 : door ? 5.09 : 5.055, spring = arch ? top - r : top
  const z = door ? -0.31 : -0.19, l = x - r, b = x + r
  const band = (L, low, R, h, d, color, kind = 0) =>
    face([[L, low, d], [R, low, d], [R, h, d], [L, h, d]], color, kind)
  const bottom = high ? 6.16 : -0.45, limit = high ? 11.42 : 6.16
  band(left, bottom, right, base, 0, wall)
  band(left, base, l, top, 0, wall)
  band(b, base, right, top, 0, wall)
  band(left, top, right, limit, 0, wall)
  for (let y = high ? 6.76 : 2.46; y < limit - 0.25; y += 0.349) {
    band(left, y, y < top ? l : right, y + 0.018, 0.012, shade)
    if (y < top) band(b, y, right, y + 0.018, 0.012, shade)
  }
  for (const u of [l, b]) {
    face([[u, base, 0], [u, base, z], [u, spring, z], [u, spring, 0]], shadow)
    const s = u < x ? u - 0.18 : u
    box(s, base, -0.02, s + 0.18, spring, 0.086, pale)
    box(u - 0.047, base, z, u + 0.047, spring, -0.082, dark)
    for (let y = base + 0.21; !high && y < spring; y += 0.29) round(f, s + 0.09, y, 0.098, 0.024, shade, 7)
  }
  // In both tiers the light reflection occupies the entire sash above the rail.
  const mid = high ? 7.75 : 3.71
  if (door) band(l, base, b, spring, z, wood)
  else {
    band(l, base, b, mid, z, glass, 9.375)
    band(l, mid, b, spring, z, sky, 9.375)
  }
  if (arch) {
    const point = (i, off, d) => [x + (r + off) * Math.cos(i * Math.PI / 16),
      spring + (r + off) * Math.sin(i * Math.PI / 16), d]
    for (let i = 0; i < 16; i++) {
      const a = point(i, 0, 0), b = point(i + 1, 0, 0)
      // Each span touching the crown closes with a single triangle.
      const left = [a[0], top, 0], right = [b[0], top, 0]
      face(i === 7 ? [a, b, left] : i === 8 ? [a, b, right] : [a, b, right, left], wall)
      face([a, b, point(i + 1, 0, z), point(i, 0, z)], shadow)
      face([[x, spring, z], point(i, 0, z), point(i + 1, 0, z)], door ? wood : sky, door ? 0 : 9.375)
      for (const [ri, ro, d, color] of [[-0.06, 0, -0.07, dark], [0, 0.18, 0.086, pale],
        [0.18, 0.218, 0.093, shade], [0.218, 0.265, 0.11, stone]])
        face([point(i, ri, d), point(i + 1, ri, d), point(i + 1, ro, d), point(i, ro, d)], color)
      // Return both edges to the reveal and wall rather than floating the ring.
      face([point(i, 0, 0.086), point(i + 1, 0, 0.086), point(i + 1, 0, 0), point(i, 0, 0)], shade)
      face([point(i, 0.265, 0.11), point(i + 1, 0.265, 0.11), point(i + 1, 0.265, 0), point(i, 0.265, 0)], upper)
      if (!high && i % 2) {
        const [px, py] = point(i, 0.09, 0)
        round(f, px, py, 0.101, 0.023, shade, 7)
      }
    }
  } else {
    face([[l, top, z], [b, top, z], [b, top, 0], [l, top, 0]], shadow)
    box(l, top, -0.07, b, top + 0.16, 0.135, pale)
  }
  keyBlock(f, x, top, high)
  if (door) {
    doorHead(f, x, spring, z)
    for (const u of [x - 0.29, x + 0.29]) {
      for (const [y, h] of [[2.19, 2.81], [3.01, 4.12]]) {
        box(u - 0.224, y, z, u + 0.224, h, z + 0.035, 0x714229)
        box(u - 0.192, y + 0.035, z, u + 0.192, h - 0.036, z + 0.07, 0xc1885d)
      }
    }
    box(x + 0.53, 2.62, z, x + 0.59, 3.07, z + 0.18, dark)
  } else {
    box(l, mid, z, b, mid + 0.084, -0.063, dark)
    box(l - 0.23, base - 0.09, -0.23, b + 0.23, base, 0.22, stone)
    if (high) {
      if (!center) apron(f, x)
      for (const u of [l - 0.25, b + 0.25]) {
        box(u - 0.12, 6.75, -0.035, u + 0.12, 9.51, 0.159, stone)
        for (const y of [6.78, 7.77, 8.86, 9.24]) box(u - 0.15, y, 0.093, u + 0.15, y + 0.085, 0.223, pale)
      }
      trimBands(f, x, x, [
        [9.14, 9.23, 0.93, 0, 0.19, shade],
        [9.23, 9.33, 0.89, 0, 0.248, pale],
        [9.33, 9.57, 0.91, 0, 0.21, stone],
        [9.57, 9.68, 0.98, 0, 0.255, shadow],
        [9.68, 9.78, 1.04, 0, 0.34, center ? stone : shade],
      ])
      for (const u of [x - 0.77, x, x + 0.77]) round(f, u, 9.46, 0.225, 0.071, pale)
    } else {
      box(x - 0.83, 1.91, 0, x + 0.83, 2.31, 0.073, upper)
      round(f, x, 2.12, 0.094, 0.231, pale, 18)
      round(f, x, 2.12, 0.1, 0.152, upper, 18)
    }
  }
}

function pediment(f, x, curved) {
  const { face } = f, n = curved ? 18 : 2
  const base = curved ? 9.75 : 6.19, depth = curved ? 0.41 : 0.94
  function p(i, lift, d) {
    const u = 2 * i / n - 1
    const rise = curved ? 0.365 * (1 - u * u) : 0.5 * (1 - Math.abs(u))
    return [x + (curved ? 1.11 : 1.56) * u, base + rise + lift, d]
  }
  for (let i = 0; i < n; i++) {
    const a = p(i, 0, depth), b = p(i + 1, 0, depth)
    face([a, b, [b[0], base - 0.084, depth], [a[0], base - 0.084, depth]], upper)
    for (const [lo, hi, d, color] of [[0, 0.072, depth, pale], [0.072, 0.149, depth, shade],
      [0.149, 0.232, depth + 0.044, pale]])
      face([p(i, lo, d), p(i + 1, lo, d), p(i + 1, hi, d), p(i, hi, d)], color)
    face([p(i, 0.232, depth + 0.044), p(i + 1, 0.232, depth + 0.044),
      p(i + 1, 0.232, 0), p(i, 0.232, 0)], shade)
  }
  if (curved) {
    round(f, x, 10.23, 0.47, 0.103, pale)
    for (let i = -4; i <= 4; i++) {
      const ray = (a, r) => [x + r * Math.sin(a * 0.27), 10.14 + r * Math.cos(a * 0.27), 0.495]
      face([ray(i, 0), ray(i - 0.4, 0.39), ray(i + 0.4, 0.39)], stone)
    }
  }
}

function column(f, x) {
  const { face, box } = f
  const profile = [[2.36, 0.24], [2.48, 0.24], [2.55, 0.19], [3.44, 0.17], [3.46, 0.21],
    [3.54, 0.21], [3.56, 0.17], [5.17, 0.144], [5.24, 0.18], [5.38, 0.23]]
  const p = (i, j) => [x + profile[j][1] * Math.cos(i * Math.PI / 9), profile[j][0],
    0.54 + profile[j][1] * Math.sin(i * Math.PI / 9)]
  for (let i = 0; i < 18; i++) for (let j = 1; j < profile.length; j++)
    face([p(i, j - 1), p(i, j), p(i + 1, j), p(i + 1, j - 1)], pale, 0,
      0.9 + Math.cos(i * Math.PI / 9 + 0.4) * 0.14)
  box(x - 0.273, 5.34, 0.24, x + 0.273, 5.49, 0.84, stone)
  for (const u of [x - 0.15, x + 0.15]) {
    round(f, u, 5.37, 0.847, 0.1, pale)
    round(f, u, 5.37, 0.858, 0.047, shade)
  }
}

function steps(f, c) {
  const { face, box } = f
  box(c - 2.19, -0.46, 0, c + 2.19, 0.65, 3.57, shade)
  box(c - 1.19, 0.65, -0.33, c + 1.19, 1.91, 0.91, shadow)
  for (let i = 0; i < 7; i++) {
    const t = i / 6, y = 1.73 - 0.18 * i, z = 0.91 + 0.32 * i, w = 1.08 + 0.68 * t * t
    box(c - w, 0.46, z - 0.01, c + w, y - 0.064, z + 0.32, shadow)
    box(c - w, y - 0.064, z - 0.01, c + w, y, z + 0.351, stone)
  }
  for (const s of [-1, 1]) {
    const x = c + s * 1.13, end = c + s * 1.96
    box(x - 0.26, 0.6, -0.05, x + 0.26, 2.37, 0.83, stone)
    column(f, x)
    const edge = (i, offset, dh) => {
      const t = i / 12
      return [x + s * (0.83 * t * t + offset), 1.45 + 0.9 * (1 - t) ** 2 + dh, 0.75 + t * 2.37]
    }
    for (let i = 0; i < 12; i++) {
      for (const u of [-0.18, 0.18]) {
        const a = edge(i, u, 0), b = edge(i + 1, u, 0)
        face([a, b, [b[0], 0.52, b[2]], [a[0], 0.52, a[2]]], shade)
        face([edge(i, u, 0), edge(i + 1, u, 0), edge(i + 1, u, 0.092), edge(i, u, 0.092)], stone)
      }
      face([edge(i, -0.18, 0.092), edge(i, 0.18, 0.092), edge(i + 1, 0.18, 0.092), edge(i + 1, -0.18, 0.092)], pale)
    }
    box(end - 0.22, 0.58, 2.91, end + 0.22, 1.55, 3.35, stone)
    box(end - 0.254, 1.47, 2.88, end + 0.254, 1.69, 3.39, pale)
    for (const dx of [-0.163, 0, 0.163]) round(f, end + dx, 1.58, 3.402, 0.062, shade)
  }
}

export function draw(batch, { ring, fit }) {
  const f = rowFrame(batch, ring[0], ring[1], -0.68)
  const { length: w, box } = f, c = fit.axes[1]
  shell(f, ring, fit)
  const cuts = [0, 2.94, 5.6, w]
  for (const high of [false, true])
    fit.axes.forEach((x, i) => opening(f, x, cuts[i], cuts[i + 1], high, i === 1))
  for (const [y, h, z, color] of [[-0.3, 1.44, 0.19, upper], [1.44, 1.64, 0.29, pale],
    [1.64, 1.79, 0.17, stone], [5.48, 5.74, 0.14, stone],
    [5.74, 6.05, 0.23, shadow], [6.05, 6.22, 0.41, shade], [6.22, 6.3, 0.37, stone],
    [6.63, 6.71, 0.15, upper], [10.37, 10.52, 0.17, stone], [10.89, 11, 0.14, shade],
    [11, 11.11, 0.19, upper], [11.11, 11.42, 0.26, stone]]) {
    const lip = y > 11 || y === 6.05 ? 0.133 : 0.04
    box(-lip, y, -0.04, w + lip, h, z, color)
  }
  for (const start of [0, c + 1.41]) {
    const end = start === 0 ? c - 1.41 : w
    for (const y of [0.27, 0.58, 0.89, 1.2]) {
      box(start, y, 0.17, end, y + 0.051, 0.256, shade)
      box(start, y + 0.053, 0.17, end, y + 0.14, 0.261, stone)
    }
  }
  for (const x of [0.18, 2.93, 5.6, w - 0.18]) {
    box(x - 0.17, 10.49, 0, x + 0.17, 10.9, 0.146, stone)
    for (const offset of [-0.075, 0.075])
      box(x + offset - 0.02, 10.56, 0.13, x + offset + 0.02, 10.83, 0.157, shade)
  }
  box(0, 2.32, -0.04, c - 0.92, 2.4, 0.115, stone)
  box(c + 0.92, 2.32, -0.04, w, 2.4, 0.115, stone)
  for (const x of [0, w - 0.4]) for (let j = 0; j < 23; j++) {
    const y = 2.47 + j * 0.349
    box(x, y, -0.065, x + 0.4, y + 0.313, 0.11, y < 6 ? stone : upper)
    box(x + 0.035, y + 0.042, 0.106, x + 0.365, y + 0.269, 0.15, y < 6 ? pale : stone)
  }
  // Stepped beam across the capitals; its dark soffit returns to the arch.
  trimBands(f, c, c, [
    [5.42, 5.49, 1.28, -0.02, 0.83, shadow],
    [5.49, 5.56, 1.33, -0.02, 0.89, pale],
    [5.56, 5.84, 1.29, -0.02, 0.85, stone],
    [5.84, 5.91, 1.35, 0, 0.906, pale],
    [5.91, 6.12, 1.41, 0, 0.88, shadow],
    [6.12, 6.2, 1.53, 0, 0.957, stone],
  ])
  for (const x of [c - 1.08, c + 1.08]) round(f, x, 5.69, 0.87, 0.071, upper)
  for (let x = 0.04; x < w - 0.1; x += 0.245) {
    const center = Math.abs(c - x) < 1.415
    box(x, center ? 5.945 : 5.84, center ? 0.85 : 0.2, x + 0.095, 6.076, center ? 0.982 : 0.34, pale)
  }
  pediment(f, c, false)
  pediment(f, c, true)
  steps(f, c)
}
