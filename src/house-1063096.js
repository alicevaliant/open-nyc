import earcut from 'earcut'
import { TILE } from './geo.js'
import { rowFrame } from './row-frame.js'

// Local plan: x along the frontage, d positive into the lot.
function footprint(ring) {
  const [[ax, az], [bx, bz]] = ring
  const span = Math.hypot(bx - ax, bz - az)
  const u = (bx - ax) / span, v = (bz - az) / span
  return ring.map(([x, z]) => [
    (u * (x - ax) + v * (z - az)) * TILE / 4096,
    (v * (x - ax) - u * (z - az)) * TILE / 4096,
  ])
}

function mass({ face }, plan, base, h, wall, omit = []) {
  const level = (i, y) => [plan[i][0], y, -plan[i][1]]
  const roof = earcut(plan.flat())
  for (let i = 0; i < roof.length; i += 3) {
    face(roof.slice(i, i + 3).map((j) => level(j, h)), 0x807a72, 5)
  }
  plan.forEach((_, i) => {
    if (omit.includes(i)) return
    const j = (i + 1) % plan.length
    face([level(i, base), level(j, base), level(j, h), level(i, h)], wall, 0, 0.88)
  })
}

function roof(f, p, fit) {
  const { frontRoof, lowRoof, rearRoof, highRoof } = fit
  const section = (i, d) => {
    const [a, b] = p[i], [x, z] = p[i + 1]
    return [a + (x - a) * (d - b) / (z - b), d]
  }
  const right = section(7, 9.65), left = section(17, 9.65)
  const front = [...p.slice(0, 8), right, left, ...p.slice(18)]
  mass(f, front, -0.64, frontRoof, brick, [0, 14])
  mass(f, [right, ...p.slice(8, 18), left], -0.64, lowRoof, brick, [11])
  mass(f, [[2.32, 9.65], [8.85, 9.65], [8.85, 18.1], [2.32, 18.1]], lowRoof, rearRoof, brick, [0])
  mass(f, [[-5.9, 3.72], [8.93, 3.72], [9.09, 9.56], [-4.12, 9.56],
    [-4.12, 7.0], [-5.9, 7.0]], frontRoof, highRoof, brick)
  mass(f, [p[18], p[19], p[20], p[21]], frontRoof, fit.headRoof, brick)
}

function panel({ face }, l, b, r, t, z, color, kind = 0) {
  face([[l, b, z], [r, b, z], [r, t, z], [l, t, z]], color, kind)
}

function pierced(f, h, openings, color) {
  const { face, length } = f
  const points = [[0, -0.64], [length, -0.64], [length, h], [0, h]], holes = []
  for (const [x, width, b, t] of openings) {
    const l = x - width / 2, r = x + width / 2
    holes.push(points.length)
    points.push([l, b], [l, t], [r, t], [r, b])
  }
  const index = earcut(points.flat(), holes)
  for (let i = 0; i < index.length; i += 3) {
    face(index.slice(i, i + 3).map((j) => [...points[j], 0]), color)
  }
}

function reveal({ face }, l, b, r, t, z, color) {
  const corners = [[l, b], [r, b], [r, t], [l, t]]
  corners.forEach((a, i) => {
    const c = corners[(i + 1) % 4]
    face([[...a, 0], [...a, z], [...c, z], [...c, 0]], color, 0, [1, 0.78, 0.54, 0.67][i])
  })
}

const brick = 0x9f4b40, mortar = 0xd5ab8a, stone = 0xc5b7a3, pale = 0xf1e8d6
const shadow = 0x51433b, sash = 0x30292a, cap = 0x8b8278

function window(f, [x, w, b, h], i, level) {
  const { box, face } = f, l = x - w / 2, r = x + w / 2
  reveal(f, l, b, r, h, -0.17, shadow)
  panel(f, l, b, r, h, -0.17, sash)
  const double = w > 1.4
  const n = double ? 2 : 1
  for (let j = 0; j < n; j++) {
    const u = l + w * j / n + 0.068, v = l + w * (j + 1) / n - 0.068
    panel(f, u, b + 0.09, v, h - 0.085, -0.141, i % 3 ? 0x46505a : 0x363940, 9.375)
    panel(f, u, (b + h) / 2 - 0.04, v, (b + h) / 2 + 0.035, -0.114, sash)
    if (!level && i < 3) {
      panel(f, u, b + 1, v, h - 0.085, -0.121, 0xb6b1a2)
      for (let y = b + 1.07; y < h - 0.08; y += 0.089) panel(f, u, y, v, y + 0.014, -0.11, cap)
    }
  }
  box(l - 0.064, b - 0.104, -0.17, r + 0.064, b, 0.081, stone)
  if (double) box(x - 0.062, b, -0.14, x + 0.062, h, 0.011, cap)
  if (level === 1 && !double && i !== 7) {
    box(l - 0.096, b - 0.635, -0.015, r + 0.096, b - 0.235, 0.027, 0xb5aca1)
  }
  if (double && level === 1) return
  // Radiating brick headers with fine joints, not a stone lintel.
  const count = double ? 15 : 9
  for (let j = 0; j <= count; j++) {
    const a = (j / count - 0.5), u = x + a * w, v = x + a * (w + 0.19)
    face([[u - 0.011, h, 0.016], [u + 0.011, h, 0.016], [v + 0.011, h + 0.22, 0.016], [v - 0.011, h + 0.22, 0.016]], mortar)
  }
  if (!level) {
    box(l + 0.09, b + 0.01, -0.09, r - 0.09, b + 0.152, 0.13, 0x4c3931)
    box(l + 0.121, b + 0.152, -0.035, r - 0.121, b + 0.225, 0.115, 0x4c5a35)
  }
}

function pediment({ face, box }, x, y, span, rise, z, w, field) {
  const a = [x - span, y, z], b = [x + span, y, z], c = [x, y + rise, z]
  face([a, b, c], field)
  face([a, b, c].map(([u, v]) => [u, v, -0.18]), brick)
  box(x - span, y - w, -0.2, x + span, y, z + 0.085, stone)
  for (const end of [a, b]) {
    const strip = (t, d) => [end, c].map(([u, v]) => [u, v + w * t, d])
    face([...strip(-0.67, z + 0.06), ...strip(0, z + 0.06).reverse()], stone)
    face([...strip(0, z + 0.115), ...strip(0.29, z + 0.115).reverse()], cap)
    face([...strip(0.29, z + 0.115), ...strip(0.29, -0.2).reverse()], cap, 5)
    face([...strip(-0.67, z + 0.06), ...strip(-0.67, -0.2).reverse()], shadow)
    face([...strip(0, z + 0.115), ...strip(0, z + 0.06).reverse()], shadow)
  }
}

function portal(f) {
  const { face, box } = f, x = 4.32, b = 1.31, spring = 3.26
  reveal(f, x - 0.83, b, x + 0.83, 3.91, -0.38, shadow)
  panel(f, x - 0.83, b, x + 0.83, 3.91, -0.38, sash)
  for (const side of [-1, 1]) {
    const u = x + side * 0.37, v = x + side * 1.16
    box(u - 0.362, b, -0.379, u + 0.362, 3.21, -0.324, 0x243731)
    for (const [bot, top] of [[1.5, 2.06], [2.17, 3.06]]) {
      panel(f, u - 0.234, bot, u + 0.234, top, -0.306, 0x182622)
    }
    box(u - 0.29 * side - 0.028, 2, -0.33, u - 0.29 * side + 0.028, 2.24, -0.248, stone)
    box(v - 0.18, b, -0.03, v + 0.18, 4.04, 0.145, pale)
    box(v - 0.214, 3.96, -0.03, v + 0.214, 4.1, 0.224, stone)
    box(v - 0.13, 3.82, -0.03, v + 0.13, 3.97, 0.202, pale)
    const j = x + side * 0.906
    box(j - 0.078, b, -0.32, j + 0.078, spring, 0.097, pale)
    box(j - 0.119, spring - 0.09, -0.32, j + 0.119, spring, 0.133, stone)
  }
  const arc = (i, offset, z) => {
    const t = i * Math.PI / 16
    return [x + (0.83 + offset) * Math.cos(t), spring + (0.608 + offset) * Math.sin(t), z]
  }
  for (let i = 0; i < 16; i++) {
    face([[x, spring, -0.31], arc(i, 0, -0.31), arc(i + 1, 0, -0.31)], 0x573c2e, 9.375)
    face([arc(i, 0, 0.12), arc(i + 1, 0, 0.12), arc(i + 1, 0.145, 0.12), arc(i, 0.145, 0.12)], pale)
    face([arc(i, 0, 0.12), arc(i + 1, 0, 0.12), arc(i + 1, 0, -0.32), arc(i, 0, -0.32)], stone)
  }
  box(x - 0.105, 3.8, -0.09, x + 0.105, 4.11, 0.164, shadow)
  box(x - 1.36, 4.1, -0.07, x + 1.36, 4.65, 0.19, pale)
  box(x - 1.46, 4.65, -0.08, x + 1.46, 4.74, 0.268, stone)
  box(x - 1.57, 4.74, -0.08, x + 1.57, 4.87, 0.375, pale)
  for (const side of [-1, 1]) {
    const v = x + side * 0.898
    box(v - 0.163, 4.87, -0.01, v + 0.163, 5.38, 0.239, stone)
    box(v - 0.12, 5.44, -0.01, v + 0.12, 7.46, 0.143, stone)
  }
  for (let i = -2; i <= 2; i++) {
    const v = x + i * 0.241
    box(v - 0.038, 4.87, 0.07, v + 0.038, 5.36, 0.186, stone)
    box(v - 0.079, 4.96, 0.032, v + 0.079, 5.124, 0.214, pale)
  }
  box(x - 1.12, 5.35, -0.05, x + 1.12, 5.45, 0.283, stone)
  box(x - 1.026, 7.08, -0.03, x + 1.026, 7.43, 0.123, cap)
  pediment(f, x, 7.54, 1.19, 0.61, 0.19, 0.146, shadow)
  for (let i = 1; i <= 8; i++) {
    box(x - 1.387, -0.52, -0.376, x + 1.387, b * i / 8, 3.24 - i * 0.269, stone)
  }
  for (const u of [x - 1.309, x + 1.309]) {
    for (let i = 1; i <= 8; i++) {
      const z = 3.14 - i * 0.269
      box(u - 0.025, b * i / 8, z - 0.025, u + 0.025, b * i / 8 + 0.9, z + 0.025, sash)
    }
    face([[u, b / 8 + 0.865, 2.871], [u, b + 0.865, 0.988], [u, b + 0.935, 0.988], [u, b / 8 + 0.935, 2.871]], sash)
  }
}

export function draw(m, { ring, fit }) {
  const f = rowFrame(m, ring[0], ring[1], -0.68)
  const wing = rowFrame(m, ring[22], ring[23], -0.68)
  const p = footprint(ring)
  roof(f, p, fit)
  const levels = [fit.lower, ...fit.levels.map(([b, h]) => fit.upper.map((x, i) => {
    const dz = i > 5 ? 0.09 : 0
    return [x, i === 4 ? 1.51 : 0.89, b - dz, h - dz]
  }))]
  for (const plane of [wing, f]) {
    const openings = []
    levels.forEach((row, level) => row.forEach(([x, w, b, h], i) => {
      if ((x < 0) !== (plane === wing)) return
      const opening = [x < 0 ? x - p[22][0] : x, w, b, h]
      openings.push(opening)
      window(plane, opening, i, level)
    }))
    if (plane === f) openings.push([4.32, 1.66, 1.31, 3.91])
    pierced(plane, fit.frontRoof, openings, brick)
    const { box, length } = plane
    box(0, fit.frontRoof, -0.28, length, 11.49, 0, brick)
    box(0, 11.49, -0.33, length, 11.57, 0.087, cap)
    box(0, 10.69, -0.028, length, 11.03, 0.104, stone)
    box(0, 11.03, -0.04, length, 11.135, 0.234, cap)
    box(0, 11.135, -0.027, length, 11.208, 0.299, stone)
    box(0, -0.51, -0.008, length, 1.158, 0.025, cap)
    for (let x = 0.3; x < length; x += 2.9) box(x, 11.52, -0.21, x + 0.071, 12.83, -0.168, shadow)
    for (const h of [12.49, 12.78]) box(0, h, -0.21, length, h + 0.062, -0.168, shadow)
  }
  f.box(0, 4.64, -0.025, 8.83, 4.91, 0.083, stone)
  f.box(0, 5.37, -0.02, 8.83, 5.47, 0.118, stone)
  pediment(f, 4.32, 11.27, 4.61, 2.23, 0.269, 0.292, brick)
  f.box(4.246, 11.37, 0.26, 4.394, 12.727, 0.32, pale)
  f.box(3.945, 12.26, 0.26, 4.695, 12.386, 0.326, pale)
  portal(f)
}
