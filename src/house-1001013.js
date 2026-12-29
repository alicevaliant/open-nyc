import { rowFrame } from './row-frame.js'

const grade = -0.68, stone = 0xc1b7a1, pale = 0xdacbb0, brick = 0xc5a882
const band = 0xa69880, joint = 0x847362, shadow = 0x645347, cornice = 0x373a3c
const frame = 0x30292a, steel = 0x50545b, glass = 9.375

function panel({ face }, l, y, r, h, z, color, kind = 0) {
  face([[l, y, z], [r, y, z], [r, h, z], [l, h, z]], color, kind)
}

// One aperture per masonry strip. The curve goes from a shallow segment to a round head.
function opening(f, l, r, base, cap, color, x, radius, y, h, rise = 0, divisions = 1) {
  const a = x - radius, b = x + radius, spring = h - rise
  const z = radius > 1 || y < 8 ? -0.38 : -0.23
  const pane = y < 8 ? 0x3c3837 : y < 14 ? 0x494343 : 0x586069
  const { face } = f
  panel(f, l, base, a, cap, 0, color)
  panel(f, b, base, r, cap, 0, color)
  panel(f, a, base, b, y, 0, color)
  panel(f, a, y, b, spring, z, pane, glass)
  face([[a, y, z], [b, y, z], [b, y, 0], [a, y, 0]], band)
  for (const u of [a, b]) {
    face([[u, y, 0], [u, spring, 0], [u, spring, z], [u, y, z]], shadow)
  }
  const bar = y + (spring - y) * (y < 5 ? 0.66 : 0.56)
  panel(f, a, bar - 0.05, b, bar + 0.05, z + 0.04, frame)
  for (let i = 1; i < divisions; i++) {
    const u = a + i * 2 * radius / divisions
    panel(f, u - 0.05, y, u + 0.05, spring, z + 0.07, frame)
  }
  if (!rise) {
    panel(f, a, h, b, cap, 0, color)
    face([[a, h, 0], [b, h, 0], [b, h, z], [a, h, z]], shadow)
    return
  }
  const n = radius > 1 ? 10 : 6
  const arc = (i, dr, depth) => [x - (radius + dr) * Math.cos(Math.PI * i / n),
    spring + (rise + dr) * Math.sin(Math.PI * i / n), depth]
  for (let i = 0; i < n; i++) {
    const p = arc(i, 0, 0), q = arc(i + 1, 0, 0)
    face([p, q, [q[0], cap, 0], [p[0], cap, 0]], color)
    face([p, q, arc(i + 1, 0, z), arc(i, 0, z)], shadow)
    face([arc(i, 0, z), [x, spring, z], arc(i + 1, 0, z)], pane, glass)
    const rim = y < 13 ? 0.4 : radius < 1 ? 0.13 : 0.31
    face([arc(i, 0, 0.014), arc(i + 1, 0, 0.014), arc(i + 1, rim, 0.065), arc(i, rim, 0.065)],
      y > 20 && i % 2 ? brick : pale)
    if (y > 26 && radius > 1) {
      face([arc(i, rim, 0.065), arc(i + 1, rim, 0.065), arc(i + 1, rim + 0.13, 0.12), arc(i, rim + 0.13, 0.12)], joint)
    }
  }
}

function balcony(f, l, r, y) {
  f.box(l, y - 0.18, -0.03, r, y, 0.2, band)
  panel(f, l, y, r, y + 0.29, 0.095, shadow)
  const n = Math.round((r - l) / 0.29)
  for (let j = 0; j < n; j++) {
    const x = l + (r - l) * (j + 0.5) / n
    panel(f, x - 0.073, y, x + 0.073, y + 0.29, 0.146, pale)
  }
  f.box(l, y + 0.29, 0, r, y + 0.39, 0.23, stone)
}

function bay(f, l, r, x, type, paired) {
  const { box } = f
  const end = type === 'end', far = type === 'far', tall = type === 'tall'
  const span = end ? 0.85 : r - l < 4 ? 1.36 : 1.66
  if (end) {
    opening(f, l, r, -0.48, 3.98, stone, x, 1.08, 0.07, 3.33, 0, 3)
    box(x - 1.13, 3.31, -0.16, x + 1.13, 3.43, 0.14, band)
    opening(f, l, r, 3.98, 7.88, stone, x, 0.64, 5, 6.98)
  } else if (tall) {
    opening(f, l, r, -0.48, 0.95, stone, x, span - 0.08, 0.09, 0.74, 0, 2)
    opening(f, l, r, 0.95, 7.88, stone, x, span, 1.18, 7.04, 0, 2)
    box(x - span - 0.1, 0.99, -0.38, x + span + 0.1, 1.18, 0.19, pale)
  } else {
    opening(f, l, r, -0.48, 4.32, stone, x, span, 1.05, 3.86, 0, 3)
    opening(f, l, r, 4.32, 7.88, stone, x, span, 5.02, 6.98, 0, 3)
    box(x - span - 0.08, 0.88, -0.36, x + span + 0.08, 1.05, 0.21, pale)
  }
  opening(f, l, r, 7.88, 12.81, stone, x, end ? 0.51 : span, 8.04, end ? 11.01 : 11.19, end ? 0 : span, 2)
  if (!end) {
    for (let y = 1.9; y < 11.5; y += 0.67) {
      panel(f, l, y, x - span, y + 0.043, 0.016, joint)
      panel(f, x + span, y, r, y + 0.043, 0.016, joint)
    }
  }
  for (const k of end ? [0] : [-1, 1]) {
    const a = k > 0 ? x : l, b = k < 0 ? x : r
    const u = x + k * (span < 1.5 ? 0.77 : 1.14)
    opening(f, a, b, 12.81, 16.72, pale, u, 0.61, 13.34, 15.6, 0.23)
    for (const [j, base] of [16.72, 20, 23.33].entries()) {
      const t = paired[j], center = x + k * (span < 1.5 ? 0.77 : 0.99)
      opening(f, a, b, base, [20, 23.33, 27.43][j], brick, center, 0.6, t, t + 2)
    }
  }
  if (end || far) {
    const center = far ? 3.8 : x
    opening(f, l, r, 27.43, 31.47, pale, center, 0.83, 27.65, 29.9, 0, 2)
    box(center - 1.11, 29.96, -0.07, center + 1.11, 30.24, 0.21, band)
    opening(f, l, r, 31.47, 35.2, pale, center, 0.88, 32.05, 34, 0.88)
    return
  }
  const side = span < 1.5
  const dx = side ? 1.04 : 1.36
  const radius = side ? 1.37 : 1.77
  for (const y of paired) balcony(f, x - radius - 0.18, x + radius + 0.18, y - 0.27)
  opening(f, l, r, 27.43, 31.47, brick, x, radius, 27.65, 30.48, radius, 2)
  for (const i of [-1, 0, 1]) {
    opening(f, i < 0 ? l : x + dx * (i - 0.5), i > 0 ? r : x + dx * (i + 0.5),
      31.47, 35.2, brick, x + i * dx, side ? 0.45 : 0.53, 32.05, 33.98, side ? 0.45 : 0.53)
  }
}

function courses(f, l, r) {
  const { box } = f
  for (const [y, h, z, color] of [[7.86, 8.04, 0.33, band], [12.24, 12.87, 0.18, band],
    [12.86, 13, 0.43, pale], [16.41, 16.66, 0.19, band], [16.65, 16.85, 0.28, pale],
    [26.86, 27.39, 0.13, band], [27.36, 27.59, 0.32, pale], [31.4, 31.64, 0.14, band]]) {
    box(l, y, -0.12, r, h, z, color)
  }
  panel(f, l, 35.2, r, 38.17, 0, cornice)
  box(l, 35.14, -0.05, r, 35.44, 0.28, steel)
  box(l, 37.16, -0.1, r, 37.67, 1.02, cornice)
  box(l, 37.63, -0.1, r, 38.04, 1.19, steel)
  box(l, 38.03, -0.09, r, 38.31, 1.28, cornice)
  const n = Math.max(1, Math.round((r - l) / 1.18))
  for (let i = 0; i < n; i++) {
    const x = l + (r - l) * (i + 0.5) / n
    box(x - 0.13, 35.4, -0.05, x + 0.13, 37.21, 0.75, steel)
    box(x - 0.14, 12.44, 0.16, x + 0.14, 12.85, 0.42, pale)
  }
}

function corner(f) {
  const { length, box, face } = f
  const x = length / 2, r = 0.99
  const a = x - 1.25, b = x + 1.25
  opening(f, a, b, -0.48, 7.88, stone, x, r, 0.51, 7.14, 0, 2)
  for (let i = 0; i < 3; i++) box(a - 0.12, -0.13, -0.42, b + 0.12, 0.17 * (3 - i), 0.38 + i * 0.31, stone)
  box(x - r, 2.85, -0.36, x + r, 3.08, -0.11, frame)
  for (const off of [-0.18, 0.13]) box(x + off, 1.36, -0.34, x + off + 0.05, 2.15, -0.13, steel)
  opening(f, a, b, 7.88, 12.81, stone, x, r, 8.06, 11.11, 0, 2)
  for (const [i, y] of [13.34, 17.12, 20.62, 23.95, 27.73].entries()) {
    const cap = [16.72, 20, 23.33, 27.43, 31.47][i]
    opening(f, a, b, [12.81, 16.72, 20, 23.33, 27.43][i], cap, pale, x, r, y, y + 2.12, 0, 2)
    box(a, y - 0.16, -0.26, b, y, 0.25, band)
    if (i < 1 || i > 3) continue
    const u = y - 0.68
    panel(f, a, u - 0.39, b, u + 0.36, 0.036, band)
    for (let j = 0; j < 12; j++) {
      const oval = (k, scale) => [x + 0.53 * scale * Math.cos(Math.PI * k / 6),
        u + 0.29 * scale * Math.sin(Math.PI * k / 6), 0.27 - 0.13 * scale]
      face([oval(j, 1), oval(j + 1, 1), oval(j + 1, 0.68), oval(j, 0.68)], pale)
    }
  }
  opening(f, a, b, 31.47, 35.2, pale, x, 0.84, 32.05, 34, 0.84)
  courses(f, a, b)
}

function cap(f, [low, raised, tower]) {
  // The rear boundary tapers by 1.81 m along the block.
  const { length, face, box } = f
  const plan = [[0, 0], [length, 0], [37.098, -1.148], [37.218, -8.854], [-0.551, -10.667]]
  const on = (j, y) => [plan[j][0], y, plan[j][1]]
  face([on(0, low), on(1, low), on(2, low), on(3, low)], 0x797777, 5)
  face([on(0, low), on(3, low), on(4, low)], 0x797777, 5)
  for (let i = 3; i <= 4; i++) {
    const j = (i + 1) % 5
    face([on(i, -0.48), on(j, -0.48), on(j, low), on(i, low)], 0x956753)
  }
  const step = [[0.15, -5.4], [31.1, -5.4], [31.1, -8.99], [0.15, -10.41]]
  const at = (i, y) => [step[i][0], y, step[i][1]]
  for (let i = 0; i < 4; i++) {
    const j = (i + 1) % 4
    face([at(i, low), at(j, low), at(j, raised), at(i, raised)], 0x917d6c)
  }
  face(step.map((_, i) => at(i, raised)), 0x786f68, 5)
  box(14.18, raised - 0.12, -9.56, 16.92, tower - 0.16, -7.02, 0x897668)
  box(14.1, tower - 0.16, -9.65, 17, tower, -6.94, steel)
}

// Close the wedges between successive projecting courses on the convex corner.
function jointCourse(f, from, to, next) {
  const bearing = (a, b) => Math.atan2(b[1] - a[1], b[0] - a[0])
  const turn = bearing(to, next) - bearing(from, to)
  const { length, face } = f
  for (const [lo, hi, depth, color] of [[7.86, 8.04, 0.33, band], [12.86, 13, 0.43, pale],
    [16.65, 16.85, 0.28, pale], [27.36, 27.59, 0.32, pale], [35.14, 35.44, 0.28, steel],
    [37.16, 37.67, 1.02, cornice], [37.63, 38.04, 1.19, steel], [38.03, 38.31, 1.28, cornice]]) {
    const a = y => [length, y, depth]
    const b = y => [length - depth * Math.sin(turn), y, depth * Math.cos(turn)]
    face([a(lo), b(lo), b(hi), a(hi)], color)
    for (const y of [lo, hi]) face([[length, y, 0], a(y), b(y)], color)
  }
}

export function draw(batch, { ring, fit }) {
  const frameAt = (a, b) => rowFrame(batch, a, b, grade)
  const [a, b, c, d] = ring
  const front = frameAt(a, b), side = frameAt(c, d), bend = frameAt(b, c)
  const cut = front.length - 1.1
  for (const [i, x] of fit.axes.entries()) {
    const l = i ? (fit.axes[i - 1] + x) / 2 : 0
    const r = i === 5 ? cut : (x + fit.axes[i + 1]) / 2
    bay(front, l, r, x, i === 0 ? 'far' : i === 5 ? 'tall' : 'regular', fit.paired)
  }
  for (const x of fit.axes.slice(1)) {
    const p = x - 2.908
    front.box(p - 0.32, 16.79, -0.05, p + 0.32, 27.39, 0.106, brick)
    front.box(p - 0.44, 26.71, -0.02, p + 0.44, 27.15, 0.21, pale)
    for (let j = 0; j < 20; j++) {
      const y = 17.05 + 0.48 * j
      panel(front, p - 0.32, y, p + 0.32, y + 0.04, 0.121, band)
    }
  }
  courses(front, 0, cut)
  bay(side, 1.1, 4.77, 2.94, 'tall', fit.paired)
  bay(side, 4.77, side.length, 6.24, 'end', fit.paired)
  courses(side, 1.1, side.length)
  corner(bend)
  // Join each tangent to the wider projecting entrance and carry the cornice around it.
  const shift = (p, q, t) => p.map((v, i) => v + (q[i] - v) * t)
  const extra = 1.25 / bend.length - 0.5
  const arc = [a, shift(b, a, 1.1 / front.length), shift(b, c, -extra),
    shift(c, b, -extra), shift(c, d, 1.1 / side.length), d]
  for (let j = 0; j < 4; j++) jointCourse(frameAt(arc[j], arc[j + 1]), arc[j], arc[j + 1], arc[j + 2])
  const returns = [frameAt(arc[1], arc[2]), frameAt(arc[3], arc[4])]
  for (const f of returns) {
    panel(f, 0, -0.48, f.length, 35.2, 0, stone)
    for (let j = 0; j < 40; j++) panel(f, 0, 13.1 + j * 0.46, f.length, 13.14 + j * 0.46, 0.014, joint)
    courses(f, 0, f.length)
  }
  cap(front, fit.levels)
}
