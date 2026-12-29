import earcut from 'earcut'
import { rowFrame } from './row-frame.js'
import { TILE } from './geo.js'

const brick = 0x9f5f50, dark = 0x784840, metal = 0x525556, roof = 0x797777
const stone = 0xd3c2ab, trim = 0xe9ddc8, shade = 0xa99682, glass = 0x425463
const sash = 0x322f2a, brass = 0x778781

function outline([a, b, ...rest]) {
  const dx = b[0] - a[0], dz = b[1] - a[1]
  const scale = TILE / (4096 * Math.hypot(dx, dz))
  return [a, b, ...rest].map(([x, z]) => {
    const u = x - a[0], v = z - a[1]
    return [(dx * u + dz * v) * scale, (dx * v - dz * u) * scale]
  })
}

function volume({ face }, ring, h, first, bottom = -1.25) {
  const top = ring.map(([x, z]) => [x, h, z])
  const indices = earcut(ring.flat())
  for (let i = 0; i < indices.length; i += 3)
    face([top[indices[i]], top[indices[i + 1]], top[indices[i + 2]]], roof)
  for (let i = first; i < ring.length; i++) {
    const j = (i + 1) % ring.length
    const [x, z] = ring[i], [u, v] = ring[j]
    face([[x, bottom, z], [u, bottom, v], top[j], top[i]], brick, 0, v > z ? 0.83 : 0.92)
  }
}

// The broad wing facing the campus has a lower deck than the rear hall.
// Split the north extension across two surveyed edges at local x = 43 m.
function shell(f, ring) {
  const p = outline(ring)
  function split(i) {
    const [x, z] = p[i], [u, v] = p[i + 1]
    return [43, z + (v - z) * (43 - x) / (u - x)]
  }
  const a = split(4), b = split(6)
  const cap = [p[3], p[4], a, b, ...p.slice(7, 11)]
  volume(f, [...p.slice(0, 3), ...cap, p[11]], 21.02, 1)
  volume(f, [b, a, p[5], p[6]], 10.45, 1)
  volume(f, [[10, -10.3], [38.4, -10.3], ...cap], 22.76, 0, 21.02)
  f.box(25.8, 22.74, -21.55, 31, 26.56, -13.2, metal)
  f.box(25.72, 26.46, -21.63, 31.08, 26.58, -13.12, roof)
}

function panel(f, l, y, r, h, z, color, kind = 0) {
  f.face([[l, y, z], [r, y, z], [r, h, z], [l, h, z]], color, kind)
}

// Paired dark lights between the columns, narrower single lights elsewhere.
function windowBay(f, x, y, h, half, paired, attic) {
  const a = x - half, b = x + half
  const { box, face } = f
  panel(f, a, y, b, h, 0.012, sash)
  panel(f, a + 0.075, y + 0.08, b - 0.075, h - 0.09, 0.024, glass, 9.375)
  for (const i of [a, b]) box(i - 0.055, y, 0.01, i + 0.055, h, 0.16, dark)
  box(a - 0.17, y - 0.16, 0, b + 0.17, y, 0.25, stone)
  const bar = y + (h - y) * (paired ? 0.56 : 0.47)
  panel(f, a, bar - 0.043, b, bar + 0.043, 0.05, sash)
  if (paired) {
    for (const j of [-1, 0, 1]) {
      const u = x + j * half / 2, t = j ? 0.022 : 0.088
      panel(f, u - t, y, u + t, h, 0.06, sash)
    }
  } else if (h - y > 2.5) {
    panel(f, x - 0.027, y, x + 0.027, h, 0.06, sash)
    box(a - 0.3, h, 0, b + 0.3, h + 0.42, 0.2, stone)
    box(a - 0.38, h + 0.41, 0, b + 0.38, h + 0.52, 0.32, trim)
  }
  if (attic) {
    face([[a - 0.1, h, 0.1], [b + 0.1, h, 0.1], [b + 0.32, h + 0.63, 0.1], [a - 0.32, h + 0.63, 0.1]], dark)
    face([[x - 0.11, h, 0.14], [x + 0.11, h, 0.14], [x + 0.19, h + 0.63, 0.14], [x - 0.19, h + 0.63, 0.14]], trim)
  }
}

function pediment(f, x) {
  const { box, face } = f
  for (const j of [-1, 1]) {
    const u = x + j * 0.79
    box(u - 0.15, 7.33, 0, u + 0.15, 9.82, 0.16, stone)
  }
  box(x - 0.99, 7.26, 0, x + 0.99, 7.5, 0.22, stone)
  box(x - 0.96, 9.46, 0, x + 0.96, 9.93, 0.21, stone)
  box(x - 1.16, 9.91, 0, x + 1.16, 10.05, 0.35, trim)
  face([[x - 1.15, 10.05, 0.22], [x + 1.15, 10.05, 0.22], [x, 10.55, 0.22]], shade)
  for (const j of [-1, 1]) {
    const u = x + j * 1.18
    face([[u, 10, 0.32], [x, 10.52, 0.32], [x, 10.65, 0.32], [u, 10.13, 0.32]], trim)
    face([[u, 10.13, 0], [u, 10.13, 0.32], [x, 10.65, 0.32], [x, 10.65, 0]], stone)
  }
}

// The gate and crop hide the thresholds. Continue the arch heads as dark
// recesses; no claim about leaf divisions or today's entrance hardware.
function arch(f, x, middle) {
  const { box, face } = f, spring = 5.17, r = 1.27
  const point = (i, radius, z) => {
    const a = Math.PI * i / 20
    return [x + Math.cos(a) * radius, spring + Math.sin(a) * radius, z]
  }
  panel(f, x - r, 0.79, x + r, spring, 0.013, sash)
  panel(f, x - r + 0.09, 1.04, x + r - 0.09, spring, 0.024, glass, 9.25)
  for (const j of [-1, 1]) {
    const u = x + j * (r + 0.16)
    box(u - 0.16, 0.81, 0, u + 0.16, spring, 0.22, middle ? stone : dark)
  }
  for (let i = 0; i < 20; i++) {
    face([point(i, 0, 0.021), point(i, r, 0.021), point(i + 1, r, 0.021)], sash)
    for (const [l, h, z, color] of [[r, r + 0.09, 0.28, trim], [r + 0.09, r + 0.31, 0.22, stone]]) {
      face([point(i, l, z), point(i, h, z), point(i + 1, h, z), point(i + 1, l, z)], middle ? color : dark)
    }
  }
  if (middle) face([[x - 0.17, 6.33, 0.32], [x + 0.17, 6.33, 0.32], [x + 0.29, 7.09, 0.32], [x - 0.29, 7.09, 0.32]], trim)
}

// Four columns with tapered drums and two staggered crowns of curled leaves.
function column({ face, box }, x) {
  const p = (j, y, r) => [x + r * Math.sin(j * Math.PI / 8), y, 1.46 + r * Math.cos(j * Math.PI / 8)]
  box(x - 0.79, 0.77, 0.67, x + 0.79, 1.28, 2.25, stone)
  for (const [lo, r, hi, s, color] of [
    [1.28, 0.8, 1.54, 0.73, trim], [1.54, 0.72, 12.42, 0.58, stone],
    [12.42, 0.64, 12.54, 0.64, trim], [12.54, 0.59, 13.99, 0.79, shade],
  ]) {
    for (let i = 0; i < 16; i++)
      face([p(i, lo, r), p(i + 1, lo, r), p(i + 1, hi, s), p(i, hi, s)], color, 0, 0.91 + 0.13 * Math.sin(i * Math.PI / 8))
  }
  for (const j of [0, 1]) {
    const y = 12.49 + j * 0.6
    for (let i = j; i < 16; i += 2) {
      const peak = p(i, y + 0.82, 0.96), curl = p(i, y + 0.68, 1.01)
      for (const k of [-1, 1]) {
        const edge = p(i + k * 0.69, y + 0.57, 0.83)
        face([p(i, y, 0.62), edge, peak], k > 0 ? stone : trim)
        face([edge, peak, curl], shade)
      }
    }
  }
  box(x - 0.91, 13.94, 0.55, x + 0.91, 14.13, 2.37, trim)
}

function facade(f) {
  const { length: w, box } = f
  panel(f, 0, -1.25, w, 0.83, 0, shade)
  panel(f, 0, 0.83, w, 21.02, 0, brick)
  box(0, 0.62, -0.1, w, 0.86, 0.18, stone)
  // Three pedimented bays between the shafts. Continue the simpler
  // flanking rhythm toward the ends outside the cropped view.
  for (let j = -4; j <= 4; j++) {
    const middle = Math.abs(j) <= 1, x = middle ? 23.4 + 4.46 * j : 23.18 + 4.44 * j
    arch(f, x, middle)
    windowBay(f, x, 7.55, 9.46, 0.65, false, false)
    if (middle) pediment(f, x)
    windowBay(f, x, 11.1, middle ? 13.84 : 14.26, middle ? 1.28 : 0.76, middle, false)
    windowBay(f, 23.13 + 4.33 * j, 17.2, 18.91, 0.69, false, true)
  }
  for (let i = 0; i < 5; i++) box(14.79, -1.25, 2.52 - i * 0.3, 32.28, 0.17 * (i + 1), 2.82 - i * 0.3, stone)
  box(14.79, -1.25, 0, 32.28, 0.85, 1.32, stone)
  for (const x of [16.77, 21.25, 25.73, 30.21]) column(f, x)
  box(15.4, 14.12, -0.01, 31.6, 14.47, 2.25, stone)
  box(15.34, 14.46, -0.01, 31.66, 14.63, 2.31, trim)
  box(15.4, 14.63, -0.01, 31.6, 15.59, 2.22, stone)
  box(0, 15.45, -0.01, w, 15.67, 0.25, stone)
  box(15, 15.59, -0.01, 32, 16.54, 2.32, shade)
  for (let i = 0; i < 60; i++) {
    const x = 15.05 + 0.283 * i
    box(x, 15.66, 2.29, x + 0.14, 15.9, 2.42, stone)
    if (i % 3 === 0) box(x, 16.06, 2.29, x + 0.38, 16.45, 2.56, trim)
  }
  box(14.76, 16.48, -0.01, 32.24, 16.87, 2.62, trim)
  box(0, 16.51, -0.01, w, 16.86, 0.4, stone)
  box(0, 19.77, -0.36, w, 20.02, 0.24, shade)
  box(0, 20.02, -0.49, w, 20.75, 0.14, stone)
  box(0, 20.75, -0.54, w, 21.22, 0.29, shade)
  for (let i = 0; i < 127; i++) {
    const x = 0.11 + 0.376 * i
    box(x, 20.83, 0.28, x + 0.2, 21.23, 0.52, trim)
  }
  box(0, 21.22, -0.54, w, 21.58, 0.64, trim)
  box(0, 21.58, -0.53, w, 22.38, 0.15, brass)
  box(0, 22.38, -0.28, w, 22.85, 0.1, metal)
}

export function draw(batch, spec) {
  const f = rowFrame(batch, spec.ring[0], spec.ring[1], -0.9)
  shell(f, spec.ring)
  facade(f)
}
