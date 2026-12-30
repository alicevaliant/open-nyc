import earcut from 'earcut'
import { TILE } from '../../geo.js'
import { rowFrame } from '../../row-frame.js'
import { lettering } from '../../lettering.js'

const brick = 0xdac19d, stone = 0xab9880, coping = 0xe5d9bf, metal = 0x605b53
const low = 10.065, high = 12.74

function panel({ face }, l, y, r, h, z, color) {
  face([[l, y, z], [r, y, z], [r, h, z], [l, h, z]], color)
}

// The lower hall does not occupy the whole projecting wing. Two perpendicular
// roof steps meet inside it; intersect them with the actual mapped returns.
function mass(f, ring) {
  const { face, box } = f, [a, b] = ring
  const u = (b[0] - a[0]) / f.length, v = (b[1] - a[1]) / f.length
  const s = (TILE / 4096) ** 2
  const p = ring.map(([x, z]) => [
    s * ((x - a[0]) * u + (z - a[1]) * v),
    s * ((z - a[1]) * u - (x - a[0]) * v),
  ])
  function cut(i, axis, value) {
    const a = p[i], b = p[i + 1]
    const t = (value - a[axis]) / (b[axis] - a[axis])
    return a.map((x, j) => x + (b[j] - x) * t)
  }
  const left = cut(10, 0, -26.6), right = cut(1, 1, -22.5), corner = [-26.6, -22.5]
  function section(loop, h, steps) {
    const points = loop.map(([x, z]) => [x, h, z])
    const tris = earcut(loop.flat())
    for (let i = 0; i < tris.length; i += 3) {
      face([points[tris[i]], points[tris[i + 1]], points[tris[i + 2]]], 0x817d76, 5)
    }
    // The two closing edges of the high loop face the lower roof.
    for (let i = 0; i < points.length; i++) {
      const [x, , z] = points[i], [X, , Z] = points[(i + 1) % points.length]
      const step = i >= points.length - 2
      if (!steps && step) continue
      const bottom = step ? low : -1.4
      face([[x, bottom, z], [X, bottom, Z], [X, h, Z], [x, h, z]], brick, 0,
        Math.abs(X - x) > Math.abs(Z - z) ? 0.94 : 0.81)
    }
  }
  section([left, p[11], p[0], p[1], right, corner], low, false)
  section([right, ...p.slice(2, 11), left, corner], high, true)
  for (const [l, r, z, d, h] of [
    [-29.7, -24.9, -89.5, -83.4, 15.4], [-25.5, -18.45, -44, -39, 15.34],
    [-28.7, -23.9, -30, -26.3, 16.48], [-26.5, -24.25, -32.2, -30, 16.95],
    [3.85, 10, -26.8, -22.15, 15.34],
  ]) {
    box(l, low - 0.04, z, r, h - 0.1, d, stone)
    box(l - 0.04, h - 0.1, z - 0.04, r + 0.04, h, d + 0.04, metal)
  }
}

function endWall(f) {
  const { box, length: w } = f
  box(0, 1.61, -0.25, w, 11.06, 0.04, brick)
  box(0, 10.255, 0.04, w, 10.29, 0.058, metal)
  box(-0.035, 11.015, -0.29, w + 0.035, 11.08, 0.095, coping)
  box(-0.03, 1.6, 0, w + 0.03, 1.88, 0.167, stone)
  box(0, 1.625, 0.167, w, 1.672, 0.195, coping)
  panel(f, 0, 0.23, 3.46, 1.585, 0.023, 0x313237)
  for (let i = 0; i <= 30; i++) {
    const x = i * 0.114
    box(x, 0.23, 0.023, x + 0.022, 1.585, 0.071, metal)
  }
  for (const h of [0.22, 0.95, 1.54]) box(0, h, 0.07, 3.46, h + 0.04, 0.083, metal)
  // Thin bed joints on the photographed brick surrounds, not across the tiles.
  for (let i = 1; i < 120; i++) {
    const y = 1.88 + i * 0.076
    if (y > 9.46) panel(f, 0, y, w, y + 0.008, 0.052, 0xc3a987)
    else {
      panel(f, 0, y, 1.64, y + 0.008, 0.052, 0xc3a987)
      panel(f, 8.14, y, w, y + 0.008, 0.052, 0xc3a987)
    }
  }
  box(-26.6, 9.89, -0.96, 0.1, low, -0.74, metal)
  for (const y of [10.27, 10.72]) box(-26.6, y, -0.89, 0, y + 0.04, -0.846, coping)
  for (let x = -26.5; x < 0; x += 1.21) box(x, low, -0.899, x + 0.042, 10.76, -0.829, coping)
}

function tablet(f) {
  const { box } = f
  const colors = [0xa54d3c, 0xa54a3b, 0x9f4738, 0xac503e, 0x9a4136]
  box(1.64, 1.88, 0.04, 8.14, 9.46, 0.06, 0xc47762)
  const pitch = 7.58 / 9
  for (let i = 0; i < 10; i++) {
    for (let j = 0; j < 9; j++) {
      const x = 1.64 + i * 0.65, y = 1.88 + j * pitch
      box(x + 0.007, y + 0.007, 0.06, x + 0.643, y + pitch - 0.007, 0.082,
        colors[(i * 3 + j * j + i * j) % colors.length])
    }
  }
  const white = 0xfffaf0, shadow = 0x51281e
  box(3.105, 5.05, 0.084, 3.335, 8.64, 0.23, white)
  for (const [l, r] of [[2.52, 3.105], [3.335, 3.92]]) box(l, 7.73, 0.084, r, 7.89, 0.23, white)
  panel(f, 3.035, 4.93, 3.275, 8.53, 0.083, shadow)
  panel(f, 2.45, 7.62, 3.85, 7.79, 0.0835, shadow)
  for (const [word, y, width] of [['BISHOP', 4.45, 1.66], ['KEARNEY', 4.07, 1.81], ['HIGH SCHOOL', 3.65, 3.01]]) {
    lettering(f, word, 4.84, y - 0.037, 0.093, width, 0.27, shadow, 1.27, 0)
    lettering(f, word, 4.865, y, 0.13, width, 0.27, white, 1, 0)
  }
}

export function draw(batch, { ring }) {
  const f = rowFrame(batch, ring[0], ring[1], -0.68)
  mass(f, ring)
  endWall(f)
  tablet(f)
}
