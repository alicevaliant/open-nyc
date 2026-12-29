import earcut from 'earcut'
import { rowFrame } from './row-frame.js'

const stone = 0xc4ae93, edge = 0xddc6a6, joint = 0x947f69, shade = 0x675c53
const alloy = 0x999d9b, steel = 0x474c50, glass = 0x587493, ice = 0x95b5c7

function panel(f, l, y, r, h, z, color, kind = 0) {
  f.face([[l, y, z], [r, y, z], [r, h, z], [l, h, z]], color, kind)
}

// The tower stands well back from the mapped edge, not above the doors.
function tower(f, fit) {
  const { box } = f
  const z = -7.42, back = z - 0.28
  box(1.12, fit.podium, -54, 24.96, fit.front, back, joint)
  box(24.95, fit.podium, -35.68, 27.12, fit.front, back, joint)
  box(1.14, fit.front, -53.9, 24.94, 41.28, -9.12, 0xa79783)
  box(24.94, fit.front, -35.72, 27.04, 41.28, -9.12, 0xa79783)
  box(2.52, 41.28, -53.55, 24.96, fit.main, -11.54, stone)
  box(24.96, 41.28, -35.72, 26.05, fit.main, -11.54, stone)
  box(17.55, fit.podium, -35.74, 30.42, fit.high, -15.12, 0xb29d83)
  box(17.6, fit.main, -46, 23.52, fit.high, -35.73, 0xb29d83)
  box(4.36, fit.main, -52.72, 22.72, fit.high, -44.11, 0xb29d83)
  box(0.56, fit.rear, -58.52, 24.09, 36.65, -53.96, joint)
  for (const [x, y, right, depth] of [[1.14, fit.front, 27.04, -9.12], [2.52, 41.28, 26.05, -11.54]]) {
    panel(f, x, y + 0.12, right, y + 0.36, depth + 0.02, joint)
    f.box(x - 0.03, y + 4.18, depth, right + 0.03, y + 4.36, depth + 0.27, edge)
  }
  // Side ribbons have silvery spandrels, distinct from the paired openings.
  for (const l of [1.12, 24.62]) {
    const r = l + 2.5
    for (const y of [6.4, ...fit.sills.slice(0, -1)]) {
      panel(f, l, y, r, y + 2.48, z - 0.1, glass, 9.375)
      panel(f, l, y + 2.48, r, y + 4.32, z - 0.1, ice)
      for (const a of [y, y + 2.48]) box(l, a, back, r, a + 0.048, z - 0.05, steel)
    }
    for (const x of [l, r - 0.056]) box(x, fit.podium, back, x + 0.056, 32.35, z - 0.04, steel)
  }
  for (const x of [3.62, 21.12]) box(x, fit.podium, back, x + 3.5, fit.sills[0], z, stone)
  panel(f, 7.12, fit.podium, 21.12, fit.sills[0], z - 0.25, 0x344955)
  for (let j = 0; j <= 10; j++) {
    const x = 7.12 + j * 1.4
    box(x - 0.038, fit.podium, back, x + 0.038, fit.sills[0], z - 0.095, steel)
  }
  box(7.12, 10.22, back, 21.12, 10.45, z + 0.09, alloy)
  for (const [i, y] of fit.sills.entries()) {
    const h = y + fit.height, next = fit.sills[i + 1] ?? fit.front
    const l = i === 5 ? 1.12 : 3.62, r = i === 5 ? 27.12 : 24.62
    box(l, h, back, r, next, z, stone)
    panel(f, l, next - 0.19, r, next - 0.154, z + 0.01, joint)
    for (const [j, center] of fit.axes.entries()) {
      const a = center - fit.pairWidth / 2, b = center + fit.pairWidth / 2
      if (!i && j > 0 && j < 5) continue
      box(a - 0.55, y, back, a, h, z, stone)
      box(b, y, back, b + 0.55, h, z, stone)
      box(center - 0.089, y, back, center + 0.089, h, z - 0.035, edge)
      panel(f, a, y, b, h, z - 0.176, (i + j) % 3 ? glass : 0x415b73, 9.375)
      panel(f, a, h - 0.42, b, h, z - 0.16, 0x86949f)
      box(a, y, z - 0.2, b, y + 0.063, z + 0.045, steel)
      for (const x of [a, b - 0.041]) box(x, y, z - 0.2, x + 0.041, h, z - 0.115, steel)
      panel(f, center - 0.012, h, center + 0.012, next, z + 0.01, joint)
    }
    if (i === 5) for (const x of [l, 24.62]) box(x, y, back, x + 2.5, h, z, stone)
  }
  box(1.05, fit.front - 0.21, back, 27.19, fit.front, z + 0.14, edge)
}

function balcony(f) {
  const y = 10.71
  panel(f, 7.12, y, 21.12, y + 3.2, -7.66, 0x313b41)
  const point = (i, h) => {
    const angle = Math.PI * i / 18
    return [14.12 - 7 * Math.cos(angle), h, -7.42 + 2.98 * Math.sin(angle)]
  }
  const center = [14.12, y, -7.55]
  for (let i = 0; i < 18; i++) {
    f.face([center, point(i, y), point(i + 1, y)], shade)
    f.face([[14.12, y - 0.24, -7.55], point(i, y - 0.24), point(i + 1, y - 0.24)], steel)
    for (const [a, b, color] of [[-0.24, 0, alloy], [0, 1.36, ice], [1.36, 1.41, steel]]) {
      f.face([point(i, y + a), point(i + 1, y + a), point(i + 1, y + b), point(i, y + b)], color,
        color === ice ? 9.375 : 0)
    }
    const [x, , z] = point(i, y)
    f.box(x - 0.021, y - 0.21, z - 0.021, x + 0.021, y + 1.41, z + 0.021, alloy)
  }
}

function entrance(f) {
  // A shallow fascia extends to the sidewalk. Behind it the glazing curves up to the terrace.
  for (let i = 0; i < 12; i++) {
    const l = 7.12 + i * 1.125, r = l + 1.125
    panel(f, l, 0, r, 3.21, -1.62, 0x233842, 9.375)
    f.box(l, 0, -1.65, l + 0.071, 3.21, -1.53, steel)
    f.box(l, 0.24, -1.64, r, 0.323, -1.55, alloy)
    f.box(r - 0.17, 0.86, -1.62, r - 0.128, 1.43, -1.44, alloy)
  }
  for (const x of [7.12, 20.62]) {
    f.box(x - 0.08, 0, -1.65, x + 0.08, 3.1, -0.18, edge)
  }
  f.box(6.9, 3.07, -1.65, 20.82, 3.28, 0.08, steel)
  f.box(6.87, 3.22, -1.65, 20.86, 3.32, 0.12, edge)
  const point = (x, i, dy) => {
    const a = Math.PI * i / 20
    return [x, 3.32 + 3.03 * Math.sin(a) + dy, -1.6 - 5.86 * (1 - Math.cos(a))]
  }
  for (let i = 0; i < 10; i++) {
    function strip(l, r, offset, color) {
      f.face([point(l, i, offset), point(r, i, offset), point(r, i + 1, offset), point(l, i + 1, offset)], color)
    }
    strip(7.12, 20.62, 0, i % 2 ? 0x376369 : 0x417078)
    for (let j = 0; j <= 9; j++) {
      const x = 7.12 + 1.5 * j
      for (const offset of [-0.056, 0.04]) strip(x - 0.036, x + 0.036, offset, steel)
    }
  }
}

export function draw(batch, { ring, fit }) {
  const [a, b] = ring, f = rowFrame(batch, a, b, -0.68)
  const u = b[0] - a[0], v = b[1] - a[1], scale = f.length / (u * u + v * v)
  const outline = ring.map(([x, z]) => [((x - a[0]) * u + (z - a[1]) * v) * scale,
    ((z - a[1]) * u - (x - a[0]) * v) * scale])
  const w = f.length, y = fit.podium
  // Cut the ground lobby and taller side opening into the mapped north edge.
  outline.splice(1, 0, [7.12, 0], [7.12, -7.48], [20.62, -7.48], [20.62, 0])
  const at = ([x, z], h) => [x, h, z]
  const indices = earcut(outline.flat())
  for (let i = 0; i < indices.length; i += 3) {
    f.face(indices.slice(i, i + 3).map(j => at(outline[j], y)), shade)
  }
  for (let i = 1; i < outline.length; i++) {
    if (i === 4) continue
    const p = outline[i], q = outline[(i + 1) % outline.length]
    f.face([at(p, -0.5), at(q, -0.5), at(q, y), at(p, y)], i < 4 ? shade : stone)
  }
  for (const [l, r] of [[0, 7.12], [20.62, 21.58], [24.37, w]]) {
    panel(f, l, -0.5, r, y, 0, stone)
    panel(f, l, 0, r, 0.32, 0.03, shade)
    for (let h = 1.12; h < y; h += 1.12) panel(f, l, h, r, h + 0.024, 0.022, joint)
    for (let x = l + 1.94; x < r; x += 1.94) panel(f, x, 0.32, x + 0.023, y, 0.023, joint)
  }
  f.box(21.58, 4.82, -3.17, 24.37, y - 0.02, 0, stone)
  for (const x of [21.58, 24.37]) f.face([[x, -0.5, 0], [x, -0.5, -3.17], [x, 4.82, -3.17], [x, 4.82, 0]], shade)
  panel(f, 21.58, -0.5, 24.37, 4.82, -3.17, 0x30363a)
  for (const [l, r] of [[0, 7.12], [20.62, w]]) {
    f.box(l, y - 0.36, -0.18, r, y, 0.13, joint)
    panel(f, l, y, r, y + 1.12, -0.14, ice, 9.375)
    for (let x = l; x < r; x += 1.49) f.box(x, y, -0.18, x + 0.045, y + 1.12, -0.08, alloy)
  }
  f.box(-2.66, y, -62.97, 24.5, fit.rear, -38.46, joint)
  tower(f, fit)
  balcony(f)
  entrance(f)
}
