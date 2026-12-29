import { TILE } from './geo.js'
import { rowFrame } from './row-frame.js'

const ivory = 0xf4e5c9, cream = 0xd6c4a4, gold = 0xb49b77, shade = 0x806652
const wood = 0x934f33, slate = 0x363649, iron = 0x292535

function panel(f, a, b, c, d, z, color, kind = 0) {
  f.face([[a, b, z], [c, b, z], [c, d, z], [a, d, z]], color, kind)
}

// Model the intrados back to the sash, with the painted archivolt in front.
function opening(f, x, sill, spring, top, pane, small = false) {
  const r = small ? 0.48 : 0.74, z = small ? -0.07 : -0.215
  const rail = sill + (spring - sill) * 0.61
  panel(f, x - r, sill, x + r, spring, z, pane, pane === cream ? 0 : 9.375)
  for (const sign of [-1, 1]) {
    const a = x + r * sign
    f.face([[a, sill, z], [a, spring, z], [a, spring, 0.066], [a, sill, 0.066]], shade)
    panel(f, a - 0.059, sill, a + 0.059, spring, z + 0.026, wood)
  }
  if (pane !== cream) panel(f, x - r, rail, x + r, rail + 0.074, z + 0.041, wood)
  function arc(i, radius, out) {
    const angle = Math.PI * i / 8
    return [x - Math.cos(angle) * radius, spring + Math.sin(angle) * radius, out]
  }
  for (let i = 0; i < 8; i++) {
    const j = i + 1, a = arc(i, r, z), b = arc(j, r, z)
    const c = arc(i, r, 0.066), d = arc(j, r, 0.066)
    f.face([[x, spring, z], a, b], pane, pane === cream ? 0 : 9.375)
    f.face([a, b, d, c], i < 4 ? wood : shade)
    f.face([c, d, arc(j, r + 0.102, 0.134), arc(i, r + 0.102, 0.134)], ivory)
    f.face([c, d, [d[0], top, 0], [c[0], top, 0]], cream)
  }
  f.box(x - 0.104, spring + r - 0.04, 0.024, x + 0.104, top, 0.189, ivory)
}

function shaft(f, x, bottom, top) {
  const point = (i, y, r) => [x + r * Math.cos(i * Math.PI / 5), y, 0.07 + r * Math.sin(i * Math.PI / 5)]
  const profile = [[bottom, 0.204], [bottom + 0.21, 0.143], [top - 0.315, 0.142], [top - 0.069, 0.255], [top, 0.255]]
  for (let j = 1; j < profile.length; j++) {
    const a = profile[j - 1], b = profile[j]
    for (let i = 0; i < 5; i++) {
      f.face([point(i, ...a), point(i + 1, ...a), point(i + 1, ...b), point(i, ...b)],
        j === 3 && i % 2 ? gold : ivory, 0, [0.72, 0.91, 1, 0.8, 0.57][i])
    }
  }
  panel(f, x - 0.147, bottom + 1.16, x + 0.147, bottom + 1.214, 0.217, gold)
}

function dormer(f, x) {
  // Shoulders return through the dark slope; heads are segmental, not triangular.
  opening(f, x, 21.686, 23.21, 24, 0x91adbe, true)
  for (const s of [-1, 1]) {
    const a = x + s * 0.696
    f.box(a - 0.216, 21.686, -1.05, a + 0.216, 24, 0.132, cream)
    f.box(a - 0.25, 21.686, -0.24, a + 0.25, 22.32, 0.232, ivory)
    f.box(a - 0.24, 23.79, 0, a + 0.24, 24, 0.245, ivory)
  }
  f.box(x - 1.045, 24, -1.04, x + 1.045, 24.157, 0.313, ivory)
  const crown = (i, h, z) => [x + i * 0.24, h + 0.374 * (1 - (i / 4) ** 2), z]
  for (let i = -4; i < 4; i++) {
    const a = crown(i, 24.157, 0.217), b = crown(i + 1, 24.157, 0.217)
    f.face([a, b, [b[0], 24.145, 0.217], [a[0], 24.145, 0.217]], gold)
    const c = crown(i, 24.285, 0.31), d = crown(i + 1, 24.285, 0.31)
    f.face([a, b, d, c], ivory)
    f.face([c, d, crown(i + 1, 24.285, -1.02), crown(i, 24.285, -1.02)], cream)
  }
}

function elevation(f, side) {
  const w = f.length, count = side ? 12 : 3
  const bays = Array.from({ length: count }, (_, i) => side
    ? 1.068 + 2.244 * (i % 4) + 9.839 * Math.floor(i / 4)
    : 1.655 + 2.035 * i)
  const piers = side ? [0.12, 9.34, 19.18, w - 0.37] : [0.31, w - 0.31]
  // The lower shopfront is behind scaffolding in the reference.
  panel(f, 0, -1.34, w, 4.02, -0.142, 0x403936)
  for (const x of piers) {
    f.box(Math.max(0, x - 0.38), -1.34, -0.18, Math.min(w, x + (x === 0.12 ? 0.196 : 0.38)), 21.53, 0.082, cream)
  }
  for (let i = 1; i < count; i++) {
    const x = (bays[i] + bays[i - 1]) / 2
    if (bays[i] - bays[i - 1] < 3) f.box(x - 0.17, -1.24, -0.21, x + 0.17, 4.02, 0.086, gold)
  }
  const levels = [3.99, 8.66, 12.97, 17.22, 21.58]
  for (let j = 0; j < 4; j++) {
    const sill = levels[j] + 0.106, course = levels[j + 1]
    const top = course - (j === 0 || j === 3 ? 0.79 : 0.588)
    for (let i = 0; i < count; i++) {
      const x = bays[i], start = i ? bays[i - 1] + 0.74 : 0
      panel(f, start, sill, x - 0.74, top, 0, cream)
      if (i && x - bays[i - 1] < 3) shaft(f, (x + bays[i - 1]) / 2, sill, top)
      const glass = !side && i === 0 && !j ? cream : [0x323238, 0x454252, 0x4c5365, 0x7890aa][j]
      opening(f, x, sill, [6.606, 11.023, 15.125, 19.147][j], top, glass)
    }
    panel(f, bays.at(-1) + 0.74, sill, w, top, 0, cream)
    const heavy = j === 0 || j === 3
    f.box(0, top, -0.25, w, course, 0.133, cream)
    f.box(0, top, -0.114, w, top + 0.103, 0.254, ivory)
    f.box(0, course - 0.192, -0.154, w, course - 0.044, heavy ? 0.54 : 0.31, gold)
    f.box(0, course - 0.044, -0.299, w, course + 0.106, heavy ? 0.618 : 0.396, ivory)
    if (heavy) {
      for (let i = 0; i < count * 3; i++) {
        const x = w * (i + 0.5) / (count * 3)
        f.box(x - 0.096, course - 0.37, 0.124, x + 0.096, course - 0.192, 0.453, cream)
      }
    }
  }
  f.box(0, 3.88, -0.25, w, 4.096, 0.34, ivory)
  for (const x of (side ? [2.65, 7.59, 12.54, 17.49, 22.44, 27.39] : [1.77, 5.06])) dormer(f, x)
}

function escape(f) {
  const a = 13.06, b = 17.64
  for (const h of [8.81, 13.12, 17.37, 21.81]) {
    f.box(a, h, -0.027, b, h + 0.101, 1.146, iron)
    f.box(a, h + 0.936, 1.094, b, h + 0.983, 1.153, iron)
    for (let i = 0; i <= 20; i++) {
      const x = a + (b - a) * i / 20
      panel(f, x - 0.019, h, x + 0.019, h + 0.94, 1.142, iron)
    }
    for (const x of [a, b]) {
      f.box(x, h + 0.936, 0, x + 0.044, h + 0.983, 1.146, iron)
      f.face([[x, h - 0.763, 0], [x, h - 0.702, 0], [x, h + 0.039, 1.12], [x, h - 0.022, 1.12]], iron)
    }
  }
  for (const x of [15.175, 15.78]) f.box(x, 5.87, 1.14, x + 0.053, 23.06, 1.211, iron)
  for (let j = 0; j < 56; j++) {
    const y = 5.94 + j * 0.305
    panel(f, 15.2, y, 15.81, y + 0.034, 1.175, iron)
  }
}

function shell(f, { ring, fit }) {
  const [a, b] = ring, unit = TILE / 4096
  const u = (b[0] - a[0]) * unit / f.length, v = (b[1] - a[1]) * unit / f.length
  const outer = ring.map(([x, z]) => {
    const dx = (x - a[0]) * unit, dz = (z - a[1]) * unit
    return [dx * u + dz * v, 21.686, dz * u - dx * v]
  })
  const [base, sx, sd] = fit.plane
  const inner = outer.map(([x, , z], i) => {
    if (i === 1 || i === 2) x -= 0.95
    if (i < 2) z -= 1.08
    return [x, base + sx * x - sd * z, z]
  })
  f.face(inner, 0x84786b, 5)
  for (let i = 0; i < 4; i++) {
    const j = (i + 1) % 4, p = outer[i], q = outer[j]
    f.face([p, q, inner[j], inner[i]], i < 2 ? slate : gold, 5)
    if (i >= 2) f.face([p, q, [q[0], -1.34, q[2]], [p[0], -1.34, p[2]]], 0x986b54)
  }
  f.box(-1.02, 24.83, -28.84, 0.63, 26.74, -23.39, gold)
  f.box(-1.078, 26.74, -28.9, 0.688, 26.88, -23.33, slate, 5)
}

export function draw(batch, spec) {
  const [a, b, c] = spec.ring
  const front = rowFrame(batch, a, b, -0.68), reade = rowFrame(batch, b, c, -0.68)
  shell(front, spec)
  elevation(front, false)
  elevation(reade, true)
  escape(reade)
}
