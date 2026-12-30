import { rowFrame } from '../../row-frame.js'
import { TILE } from '../../geo.js'

// The central high cluster fits a cone. Its support below the eaves is inferred.
function tank({ face }) {
  const p = (i, r, y) => [11.19 + r * Math.cos(i * Math.PI / 12), y, -15.49 + r * Math.sin(i * Math.PI / 12)]
  for (let i = 0; i < 24; i++) {
    const shade = 0.82 + 0.15 * Math.sin((i + 0.5) * Math.PI / 12)
    face([p(i, 3.24, 42.46), p(i + 1, 3.24, 42.46), p(i + 1, 3.24, 54.30), p(i, 3.24, 54.30)], 0x887061, 0, shade)
    face([p(i, 3.51, 54.28), p(i + 1, 3.51, 54.28), p(0, 0, 55.83)], 0x64605c, 5, shade)
    for (const y of [45, 48, 51, 54]) {
      face([p(i, 3.27, y), p(i + 1, 3.27, y), p(i + 1, 3.27, y + 0.11), p(i, 3.27, y + 0.11)], 0x504b48)
    }
  }
}

function roof(f, ring) {
  const { face, box, length: w } = f
  const [a, b] = ring, scale = (TILE / 4096) ** 2 / w
  const u = (b[0] - a[0]) * scale, v = (b[1] - a[1]) * scale
  const points = ring.map(([x, z]) => [(x - a[0]) * u + (z - a[1]) * v, (x - a[0]) * v - (z - a[1]) * u])
  const [l, r, right, inner, outer, left] = points
  const wall = (p, q, h, floor = -0.54) => face([[p[0], floor, -p[1]], [q[0], floor, -q[1]],
    [q[0], h, -q[1]], [p[0], h, -p[1]]], 0xa08876)
  const slab = (corners, h) => face(corners.map(([x, d]) => [x, h, -d]), 0x898580, 5)
  const d = 26.36, h = 42.49
  const backL = [left[0] * d / left[1], d], backR = [w + (right[0] - w) * d / right[1], d]
  slab([l, r, backR, backL], h)
  wall(r, backR, h)
  wall(backR, backL, h, 7.75)
  wall(backL, l, h)

  // The full-width roof stops short of the mapped back line. Two low levels,
  // a narrow return and a higher right wing occupy the remaining depth.
  const split = [10, left[1] + (outer[1] - left[1]) * (10 - left[0]) / (outer[0] - left[0])]
  slab([backL, [10, d], split, left], 16.5)
  wall(left, backL, 16.5)
  wall(split, left, 16.5)
  wall([10, d], split, 16.5, 7.75)
  slab([[10, d], [inner[0], d], outer, split], 7.75)
  slab([[inner[0], d], backR, right, inner], 7.75)
  wall(backR, right, 7.75)
  wall(right, inner, 7.75)
  wall(inner, outer, 7.75)
  wall(outer, split, 7.75)
  box(10, 7.72, -33.59, 12.31, 42.88, -26.35, 0xa28c7a)
  box(22.16, 7.72, -29.19, 29.98, 46.82, -25.65, 0x948b80)
  box(22.16, 42.45, -25.68, 29.98, 46.17, -18.87, 0x988f86)
  for (const [x, r, near, far, y] of [
    [0.2, 2.54, 14.36, 20.24, 46.64], [0.99, 11.54, 23.05, 24.91, 46.11],
    [18, 22.51, 8.35, 12.51, 46.72], [24.93, 27.74, 8.12, 13.75, 48.64],
    [6.91, 14.95, 4.34, 8.66, 46.1], [7, 9.92, 4.37, 8.61, 48.98], [13, 14.88, 4.37, 8.61, 48.98],
  ]) box(x, 42.45, -far, r, y, -near, 0x938d82)
  tank(f)
}

export function draw(m, { ring }) {
  const f = rowFrame(m, ring[0], ring[1], -0.68)
  roof(f, ring)
  arcade(f)
  baseStoreys(f)
}

const brick = 0xb2866b, pier = 0xc39878, cut = 0x69534a, sill = 0x584e49
const metal = 0x413e3c, green = 0x4b7c71, glass = 0x50677f, block = 0xc4b8aa
const bays = [4.55, 11.55, 18.61, 25.79]

function panel({ face }, l, r, y, h, z, color, kind = 0) {
  face([[l, y, z], [r, y, z], [r, h, z], [l, h, z]], color, kind)
}

function sash(f, x, bottom, spring, top, arch) {
  const { face, box } = f, a = 0.679
  panel(f, x - a, x + a, bottom, spring, -0.28, glass, 9.375)
  for (const side of [-1, 1]) {
    const u = x + side * a
    face([[u, bottom, 0], [u, spring, 0], [u, spring, -0.28], [u, bottom, -0.28]], cut)
    const j = u - side * 0.054
    box(j - 0.055, bottom, -0.28, j + 0.055, spring, -0.155, green)
  }
  const t = bottom + (spring - bottom) * 0.41
  box(x - a, t, -0.27, x + a, t + 0.085, -0.141, green)
  if (!arch) {
    panel(f, x - a, x + a, spring, top, 0, brick)
    face([[x - a, spring, 0], [x + a, spring, 0], [x + a, spring, -0.28], [x - a, spring, -0.28]], sill)
    return
  }
  box(x - a, spring - 0.08, -0.28, x + a, spring, -0.15, green)
  const at = (i, r, z) => [x - Math.cos(i * Math.PI / 10) * r, spring + Math.sin(i * Math.PI / 10) * r, z]
  for (let i = 0; i < 10; i++) {
    const p = at(i, a, 0), q = at(i + 1, a, 0)
    face([p, q, [q[0], top, 0], [p[0], top, 0]], brick)
    face([p, q, at(i + 1, a, -0.28), at(i, a, -0.28)], cut)
    face([[x, spring, -0.28], at(i, a, -0.28), at(i + 1, a, -0.28)], glass, 9.375)
    face([at(i, a, 0.073), at(i + 1, a, 0.073), at(i + 1, a + 0.195, 0.073), at(i, a + 0.195, 0.073)], block)
  }
}

function ornament({ face, box }, x) {
  const y = 22.12
  const p = (i, r, z) => [x + r * Math.cos(i * Math.PI / 10), y + 1.31 * r * Math.sin(i * Math.PI / 10), z]
  for (let i = 0; i < 20; i++) {
    face([[x, y, 0.52], p(i, 0.4, 0.34), p(i + 1, 0.4, 0.34)], 0xb5816b)
    face([p(i, 0.4, 0.34), p(i + 1, 0.4, 0.34), p(i + 1, 0.56, 0.21), p(i, 0.56, 0.21)], metal)
  }
  for (const sign of [-1, 1]) {
    face([[x, y + sign * 1.18, 0.25], [x - 0.39, y + sign * 0.54, 0.26], [x + 0.39, y + sign * 0.54, 0.26]], metal)
    box(x - 0.09, y + sign * 1.13 - 0.09, 0.13, x + 0.09, y + sign * 1.13 + 0.09, 0.31, sill)
  }
}

function arcade(f) {
  const { length: w, box } = f
  let base = 13.04
  for (const [lo, hi, top] of [[13.29,15.92,16.6], [17.49,20.66,21.34], [22.24,25.12,25.78],
    [26.69,29.47,30.08], [30.92,33.78,34.59], [35.56,37.90,42.49]]) {
    let edge = 0
    panel(f, 0, w, base, lo, 0, brick)
    for (const center of bays) {
      for (const x of [center - 1.86, center, center + 1.86]) {
        panel(f, edge, x - 0.679, lo, top, 0, brick)
        sash(f, x, lo, hi, top, hi > 37)
        edge = x + 0.679
      }
      box(center - 2.77, lo - 0.19, -0.3, center + 2.77, lo, 0.17, sill)
      box(center - 2.77, lo - 0.34, 0, center + 2.77, lo - 0.19, 0.082, cut)
      if (hi < 37) box(center - 2.74, hi + 0.32, 0, center + 2.74, hi + 0.48, 0.14, cut)
    }
    panel(f, edge, w, lo, top, 0, brick)
    base = top
  }
  for (let x = 1.05; x < w; x += 7) {
    box(x - 0.66, 13.04, -0.01, x + 0.66, 39.37, 0.158, pier)
    ornament(f, x)
  }
  box(0, 39.24, -0.1, w, 39.62, 0.32, sill)
  box(0, 39.65, -0.1, w, 42.45, 0.21, metal)
  for (let x = 0.21; x < w - 0.4; x += 0.82) {
    box(x, 39.97, 0.18, x + 0.27, 42.07, 0.56, sill)
    box(x - 0.06, 41.27, 0.55, x + 0.33, 42.07, 0.89, cut)
  }
  box(-0.05, 42, -0.32, w + 0.05, 42.52, 1.07, metal)
  box(-0.09, 42.52, -0.34, w + 0.09, 42.83, 1.26, sill)
}

function baseStoreys(f) {
  const { box, length: w } = f
  box(0, 10.39, -0.67, w, 13.04, 0.24, block)
  box(0, 10.48, 0.2, w, 10.67, 0.43, metal)
  box(0, 12.4, 0.21, w, 12.82, 0.52, metal)
  box(0, 12.81, -0.16, w, 13.11, 0.61, sill)
  for (let i = 0; i < 5; i++) {
    const x = 1.05 + i * 7, l = i ? x - 0.83 : 0, r = i === 4 ? w : x + 0.83
    box(l, -0.58, -0.86, r, 10.46, 0.06, cut)
    for (let j = 0; j < 12; j++) box(l, j * 0.83, 0.048, r, j * 0.83 + 0.789, 0.178, block)
    box(l - 0.09, 9.89, -0.26, r + 0.09, 10.22, 0.31, sill)
    box(l - 0.13, 10.22, -0.31, r + 0.13, 10.42, 0.38, cut)
    for (const end of [l, r]) {
      for (let j = 0; j < 12; j++) {
        const arc = (k, radius, z) => [end + radius * Math.cos(k * Math.PI / 6), 10.164 + radius * Math.sin(k * Math.PI / 6), z]
        f.face([arc(j, 0.08, 0.39), arc(j, 0.23, 0.36), arc(j + 1, 0.23, 0.36), arc(j + 1, 0.08, 0.39)], 0x918477)
      }
    }
    if (i === 4) break
    const a = r, b = x + 6.17, mid = (a + b) / 2
    panel(f, a, b, -0.55, 10.39, -0.62, metal)
    box(a, 6.55, -0.63, b, 7.59, -0.09, sill)
    for (const y of [6.54, 7.52, 9.45]) box(a, y, -0.55, b, y + 0.12, 0.058, metal)
    for (let j = 0; j < 3; j++) {
      const t = a + (b - a) * j / 3, s = t + (b - a) / 3
      panel(f, t + 0.066, s - 0.066, 7.65, 10.21, -0.31, 0x798788, 9.375)
      box(t, 7.58, -0.6, t + 0.104, 10.38, -0.06, metal)
      panel(f, t + 0.065, s - 0.065, 6.69, 7.45, -0.062, 0x665e59)
    }
    panel(f, a, b, 4.48, 6.48, -0.33, glass, 9.375)
    for (let j = 0; j < 4; j++) {
      const t = a + (b - a) * j / 4
      panel(f, t + 0.06, t + (b - a) / 4 - 0.06, 0.23, 4.29, -0.52, 0x394949, 9.375)
      box(t, 0, -0.61, t + 0.102, 4.44, -0.32, metal)
    }
    box(a, 4.21, -0.57, b, 4.47, -0.14, metal)
    if (i >= 2) {
      box(a, 2.75, -0.57, b, 2.92, -0.29, metal)
      for (const dx of [-0.17, 0.17]) box(mid + dx, 0.82, -0.52, mid + dx + 0.05, 1.46, -0.25, block)
    }
  }
  for (let j = 0; j < 15; j++) {
    const y = 4.66 + j * 0.128
    box(0.62, y, 0.22, w - 0.49, y + 0.05, 0.76, 0x484746)
  }
  for (let x = 0.68; x < w; x += 1.75) box(x, 4.61, -0.01, x + 0.08, 6.54, 0.61, metal)
  box(14.33, 4.01, -0.46, 29.87, 4.55, 2.27, 0x383838)
  box(14.3, 4.48, -0.43, 29.91, 4.61, 2.31, metal)
}
