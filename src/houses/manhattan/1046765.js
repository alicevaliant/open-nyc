import { TILE } from '../../geo.js'
import { rowFrame } from '../../row-frame.js'

// East 83rd. u increases westward; positive z is out toward the street.
function shell({ face, length }, { ring, fit }) {
  const [[x, z], [X, Z]] = ring
  const unit = TILE / 4096, u = (X - x) * unit ** 2 / length, v = (Z - z) * unit ** 2 / length
  const [a, b, c, d, e, f] = ring.map(([i, j]) => [(i - x) * u + (j - z) * v, (j - z) * u - (i - x) * v])
  const g = [b[0], e[1]]
  const main = (z) => fit.main[0] + z * fit.main[1]
  const wing = (z) => fit.wing[0] + z * fit.wing[1]
  const top = ([x, z], height) => [x, height(z), z]
  const base = () => -1.32
  function wall(l, r, h, y = base) {
    face([top(l, y), top(r, y), top(r, h), top(l, h)], 0x8a6957, 0, 0.84)
  }
  face([a, b, g, e].map(p => top(p, main)), 0x726e69)
  face([a, e, f].map(p => top(p, main)), 0x726e69)
  face([e, g, c, d].map(p => top(p, wing)), 0x776f65)
  wall(b, g, main)
  wall(g, c, wing)
  wall(c, d, wing)
  wall(d, e, wing)
  wall(g, e, main, wing)
  wall(e, f, main)
  wall(f, a, main)
}

// Build a pierced front wall so deep reveals remain open from oblique views.
function panel(face, l, b, r, h, z, color, kind = 0) {
  if (r <= l || h <= b) return
  face([[l, b, z], [r, b, z], [r, h, z], [l, h, z]], color, kind)
}

function band({ face, length }, y, top, color, openings) {
  let x = 0
  for (const [l, b, r, h] of openings) {
    panel(face, x, y, l, top, 0, color)
    panel(face, l, y, r, b, 0, color)
    panel(face, l, h, r, top, 0, color)
    x = r
  }
  panel(face, x, y, length, top, 0, color)
}

function reveal({ face }, l, b, r, h, z, color) {
  const rim = [[l,b], [r,b], [r,h], [l,h]]
  for (let i = 0; i < 4; i++) {
    const a = rim[i], p = rim[(i + 1) % 4]
    face([[...a, 0], [...p, 0], [...p, z], [...a, z]], color, 0, [1, .76, .54, .81][i])
  }
}

const brick = 0xb76d52, stone = 0xd6cbb2, shadow = 0x8a7d68, edge = 0xf2e3c9
const dark = 0x322c27, iron = 0x2e3031, metal = 0x353c42, slate = 0x77848f

function windowBay(f, [l, b, r, h], level, bay) {
  const { box, face } = f
  const x = (l + r) / 2, door = level === 1 && bay === 0
  const depth = door ? -0.41 : -0.24, revealColor = level === 0 ? shadow : 0x98543b
  reveal(f, l, b, r, h, depth, revealColor)
  const z = depth + 0.065
  if (door) {
    panel(face, l, b, r, h, depth, 0x231d1d)
    panel(face, l + 0.05, h - 0.52, r - 0.05, h, depth + 0.012, 0xf5bf6b, 9.25)
    for (let i = 0; i < 2; i++) {
      const a = i ? x : l, end = i ? r : x
      box(a + 0.025, b + 0.07, depth, end - 0.025, h - 0.51, z, 0x3e2821)
      panel(face, a + 0.115, b + 0.54, end - 0.115, h - 0.65, z + 0.012, 0x292f32, 9.375)
      box(a + 0.105, b + 0.13, z, end - 0.105, b + 0.42, z + 0.03, dark)
      box(end - 0.11, b + 0.79, z, end - 0.07, b + 1.02, z + 0.075, 0xc59451)
    }
    for (let i = -2; i <= 2; i++) {
      const a = x + i * 0.3
      box(a - 0.015, h - 0.52, depth, a + 0.015, h, z, dark)
    }
    box(l, h - 0.58, z, r, h - 0.5, z + 0.04, dark)
    for (const a of [l + 0.06, x, r - 0.06]) box(a - 0.04, b, z + 0.005, a + 0.04, h - 0.57, z + 0.052, 0x533525)
    box(l + 0.25, b + 0.31, z + 0.025, l + 0.58, b + 0.38, z + 0.087, 0xc69550)
    box(x - 0.095, h - 0.53, -0.2, x + 0.095, h - 0.27, 0.04, 0xffcf7d, 9.25)
    box(x - 0.018, h - 0.27, -0.1, x + 0.018, h, -0.06, iron)
  } else {
    panel(face, l, b, r, h, depth, [0x3d4242, 0x435054, 0x70848c, 0x97a9aa][level], 9.375)
    for (const a of [l, r - 0.065]) box(a, b, depth, a + 0.065, h, z, dark)
    for (const y of [b, (b + h) / 2 - 0.03, h - 0.075]) box(l, y, depth, r, y + 0.075, z + 0.01, dark)
    if (level === 1) {
      panel(face, l + 0.07, (b + h) / 2 + 0.047, r - 0.07, h - 0.08, depth + 0.01, 0xb7ac94)
      box(l + 0.07, (b + h) / 2 + 0.07, depth + 0.01, r - 0.07, (b + h) / 2 + 0.12, depth + 0.022, stone)
    }
    if (level < 1) {
      for (let i = 0; i < 6; i++) {
        const a = l + (i + 0.5) * (r - l) / 6
        box(a - 0.015, b, -0.052, a + 0.015, h, -0.017, iron)
      }
    }
    box(l - 0.2, b - 0.103, -0.05, r + 0.2, b, 0.18, stone)
    if (level > 1) {
      box(l - 0.14, b - 0.21, 0, r + 0.14, b - 0.103, 0.1, shadow)
      for (const a of [l - 0.29, r]) box(a, b - 0.02, -0.02, a + 0.29, b + 0.24, 0.08, stone)
    }
  }
  if (!level) return
  // The lowest three heads are shallow segmental arches; above, flat lintels.
  if (level === 1) {
    const span = (r - l) / 2, rise = door ? 0.16 : 0.115
    const arc = (i, w, y, z) => [x + w * i, h + y + rise * (1 - i * i), z]
    for (let i = -5; i < 5; i++) {
      const a = i / 5, t = (i + 1) / 5
      face([arc(a, span, -rise - 0.01, 0.015), arc(t, span, -rise - 0.01, 0.015), arc(t, span, 0, 0.015), arc(a, span, 0, 0.015)], dark)
      face([arc(a, span, 0, 0.025), arc(t, span, 0, 0.025), arc(t, span + 0.16, 0.35, 0.025), arc(a, span + 0.16, 0.35, 0.025)], stone)
    }
  } else {
    box(l - 0.23, h, -0.055, r + 0.23, h + 0.44, 0.09, stone)
    box(l - 0.065, h, -0.095, r + 0.065, h + 0.095, 0.138, shadow)
  }
  for (const a of [l - 0.37, r]) box(a, h - 0.16, -0.03, a + 0.37, h + 0.12, 0.082, stone)
  box(x - 0.15, h + 0.04, 0.03, x + 0.15, h + 0.55, 0.16, edge)
  box(x - 0.044, h + 0.1, 0.16, x + 0.044, h + 0.47, 0.19, stone)
}

function stoop({ face, box, length }) {
  const width = 2.72, rise = 2.47 / 14, landing = 0.68, run = 0.201
  for (let i = 0; i < 14; i++) {
    const z = landing + i * run, y = 2.47 - i * rise
    box(0.13, -0.27, i ? z : 0, width - 0.13, y, z + run, stone)
    box(0.13, y - 0.052, z + run, width - 0.13, y, z + run + 0.027, edge)
  }
  box(0.68, 2.34, -0.41, 2.18, 2.47, 0, stone)
  for (const x of [0.22, width - 0.22]) {
    const axis = (i, dy, dx = 0) => [x + dx, 2.47 - i * rise + dy, landing + (i + 1) * run]
    for (let i = 0; i < 14; i++) {
      const [a, y, z] = axis(i, 0)
      box(a - 0.02, y - 0.025, z - 0.04, a + 0.02, y + 0.85, z, iron)
    }
    for (const d of [-0.04, 0.04]) face([axis(0, 0.77, d), axis(13, 0.77, d), axis(13, 0.87, d), axis(0, 0.87, d)], iron)
    face([axis(0, 0.87, -0.04), axis(13, 0.87, -0.04), axis(13, 0.87, 0.04), axis(0, 0.87, 0.04)], iron)
  }
  for (const x of [0.39, 2.45]) {
    box(x - 0.21, 2.46, -0.02, x + 0.21, 5.95, 0.29, stone)
    for (let i = -2; i <= 2; i++) panel(face, x + i * 0.069 - 0.016, 3.12, x + i * 0.069 + 0.016, 5.2, 0.298, 0xab9b84)
    for (const y of [2.54, 2.79, 2.93, 5.25, 5.39, 5.71]) box(x - 0.26, y, 0, x + 0.26, y + 0.095, 0.36, edge)
  }
  for (const x of [0.36, 1.42, 2.48]) {
    for (let i = 0; i < 5; i++) box(x - 0.151, 5.84 + i * 0.12, 0, x + 0.151, 5.96 + i * 0.12, 0.37 + i * 0.097, stone)
    for (const a of [x - 0.167, x + 0.167]) {
      face([[a, 5.84, 0.37], [a, 6.44, 0.82], [a, 6.44, 0.15], [a, 5.84, 0.15]], stone)
    }
    face([[x - 0.167, 5.84, 0.37], [x + 0.167, 5.84, 0.37], [x + 0.167, 6.44, 0.82], [x - 0.167, 6.44, 0.82]], edge)
  }
  box(0, 6.44, -0.06, 2.85, 6.61, 0.84, shadow)
  box(0, 6.61, -0.06, 2.85, 6.76, 0.91, edge)
  box(0.06, 6.76, 0.48, 2.79, 6.92, 0.85, stone)
  box(0.02, 7.31, 0.47, 2.83, 7.44, 0.87, edge)
  for (const x of [0.073, 2.48]) {
    box(x, 6.76, 0, x + 0.306, 7.35, 0.83, stone)
    box(x, 7.35, 0, x + 0.306, 7.51, 0.83, edge)
  }
  for (let i = 0; i < 10; i++) {
    const x = 0.486 + i * 0.208
    box(x - 0.038, 6.92, 0.6, x + 0.038, 7.31, 0.74, stone)
    for (const y of [6.974, 7.18]) box(x - 0.076, y, 0.57, x + 0.076, y + 0.085, 0.78, edge)
  }
  box(width, -0.23, 3.05, length, 0.19, 3.36, stone)
  for (const y of [0.29, 1.86, 2.18]) box(width, y, 3.155, length, y + 0.048, 3.22, iron)
  for (let i = 0; i < 30; i++) {
    const x = width + 0.05 + i * (length - width - 0.1) / 29
    const thick = i % 5 ? 0.016 : 0.038
    box(x - thick, 0.18, 3.17, x + thick, 2.3, 3.21, iron)
    if (i % 5 === 0) box(x - 0.048, 2.3, 3.14, x + 0.048, 2.45, 3.24, iron)
  }
  for (let i = 0; i < 6; i++) {
    const x = width + (i + 0.5) * (length - width) / 6
    const point = (j, r) => [x + r * Math.cos(j * Math.PI / 8), 2.22 + r * Math.sin(j * Math.PI / 8), 3.208]
    for (let j = 0; j < 8; j++) face([point(j, 0.24), point(j + 1, 0.24), point(j + 1, 0.27), point(j, 0.27)], iron)
  }
}

function attic({ face, box, length: w }) {
  box(0, 15.15, -0.35, w, 17.974, -0.32, slate)
  const z = y => -0.32 * (y - 15.15) / 2.82
  for (let i = 0; i < 13; i++) {
    const b = 15.15 + i * 2.824 / 13, h = b + 2.824 / 13
    for (let j = 0; j < 23; j++) {
      const l = Math.max(0, (j - i % 2 / 2) * w / 22), r = Math.min(w, (j + 1 - i % 2 / 2) * w / 22)
      if (r <= l) continue
      face([[l, b, z(b) + 0.018], [r, b, z(b) + 0.018], [r, h, z(h)], [l, h, z(h)]],
        [0x89999e, 0x9da9aa, 0x93a3a8][(i + j * 2) % 3])
    }
  }
  box(0, 17.76, -0.42, w, 17.98, -0.24, metal)
  box(0, 17.93, -0.52, w, 18.76, -0.32, 0x615753)
  box(0, 18.7, -0.56, w, 18.79, -0.29, metal)
  for (const [x, half, h] of [[1.41, 0.29, 15.96], [3.77, 0.53, 16.51], [6.1, 0.29, 15.96]]) {
    const center = half > 0.4, post = center ? 0.3 : 0.17
    const a = x - half, r = x + half
    box(a - post, 15.16, -0.331, r + post, h + 0.31, 0.133, metal)
    for (const t of [a - post, r]) {
      box(t, 15.16, 0.13, t + post, h + 0.34, 0.214, center ? brick : metal)
      if (center) {
        box(t - 0.07, 15.19, 0.01, t + post + 0.07, 15.45, 0.28, metal)
        box(t - 0.21, 15.19, -0.12, t + post + 0.21, 15.32, 0.31, metal)
      }
    }
    panel(face, a + 0.048, 15.18, r - 0.048, h, 0.142, 0x80939d, 9.375)
    box(a, (15.18 + h) / 2, 0.14, r, (15.18 + h) / 2 + 0.066, 0.19, dark)
    box(a - post - 0.075, h + 0.27, -0.21, r + post + 0.075, h + 0.41, 0.275, metal)
    const top = h + (center ? 0.98 : 0.61), side = half + post + 0.11
    face([[x - side, h + 0.41, 0.22], [x + side, h + 0.41, 0.22], [x, top, 0.22]], iron)
    for (const sign of [-1, 1]) {
      const t = x + sign * side
      face([[x, top, 0.26], [t, h + 0.41, 0.26], [t, h + 0.41, -0.31], [x, top, -0.31]], metal)
      face([[x, top, 0.26], [t, h + 0.41, 0.26], [t, h + 0.33, 0.26], [x, top - 0.08, 0.26]], 0x56616b)
    }
    if (!center) box(x - 0.035, top - 0.04, 0, x + 0.035, top + 0.16, 0.1, iron)
  }
  for (const [y, h, depth, color] of [[14, 14.12, 0.14, metal], [14.46, 14.59, 0.17, metal],
    [14.59, 14.84, 0.33, iron], [14.84, 15, 0.51, metal], [15, 15.19, 0.69, iron]])
    box(0, y, -0.02, w, h, depth, color)
  for (let i = 0; i < 7; i++) {
    const x = 0.15 + i * (w - 0.3) / 6
    box(x - 0.104, 14.11, 0, x + 0.104, 14.87, 0.28, metal)
    box(x - 0.139, 14.59, 0.28, x + 0.139, 14.85, 0.46, 0x535355)
  }
}

export function draw(batch, spec) {
  const f = rowFrame(batch, spec.ring[0], spec.ring[1], -0.68)
  shell(f, spec)
  const cuts = [-1.32, 2.94, 6.5, 10.49, 15.18]
  spec.fit.rows.forEach((openings, level) => {
    band(f, cuts[level], cuts[level + 1], level === 0 ? stone : brick, openings)
    openings.forEach((opening, i) => windowBay(f, opening, level, i))
  })
  for (const y of [2.27, 2.39, 2.81]) f.box(2.72, y, -0.01, f.length, y + 0.108, 0.21, edge)
  stoop(f)
  attic(f)
}
