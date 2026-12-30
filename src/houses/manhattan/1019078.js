import { TILE } from '../../geo.js'
import { rowFrame } from '../../row-frame.js'

// Douglas House, from the north party line toward East 37th Street.
const stone = 0xe1d8cb, edge = 0xf4eade, sand = 0xc2b4a6, recess = 0x867768
const iron = 0x28252a, oak = 0x433026, copper = 0x65877c, slate = 0x505860
const axes = [1.62, 3.96, 6.30]

function roof(f, { ring, fit }) {
  const { box, face, length } = f
  const [[x, z], [X, Z]] = ring, k = TILE / 4096
  const u = (X - x) * k / length, v = (Z - z) * k / length
  const [a, b, c, d, e, g] = ring.map(([i, j]) => [
    ((i - x) * u + (j - z) * v) * k, ((i - x) * v - (j - z) * u) * k,
  ])
  const point = ([x, d], h) => [x, h, -d]
  function wall(p, q, top, end = top, bottom = -1.3) {
    face([point(p, bottom), point(q, bottom), point(q, end), point(p, top)], 0xa59484)
  }
  function panel(l, r, p, q, h, t) {
    face([point(l, h), point(r, h), point(q, t), point(p, t)], h === t ? 0x928b85 : slate, 5)
    wall(l, p, h, t)
    wall(r, q, h, t)
  }
  const at = (p, q, depth) => [p[0] + (q[0] - p[0]) * depth / q[1], depth]
  let l = a, r = b, top = 18.1
  for (const [depth, h, t] of [[1.18, top, fit.front], [4.85, fit.front, fit.front],
    [10.94, fit.middle, fit.middle], [16.64, fit.high, fit.high], [d[1], fit.rear, fit.rear]]) {
    const p = at(a, g, depth), q = at(b, c, depth)
    if (top !== h) wall(l, r, h, h, top)
    panel(l, r, p, q, h, t)
    l = p
    r = q
    top = t
  }
  face([d, r, c].map(p => point(p, top)), 0x928b85, 5)
  wall(r, c, top)
  wall(d, c, top)
  wall(l, d, fit.tail, fit.tail, top)
  panel(l, d, g, e, fit.tail, fit.tail)
  wall(e, g, fit.tail)
  box(3.97, fit.middle, -10.94, 6.17, fit.peak - 0.08, -8.01, 0x948777)
  box(3.94, fit.peak - 0.08, -10.97, 6.2, fit.peak, -7.98, slate, 5)
  for (const x of axes) {
    // Deep cheeks disappear into the inclined roof. The glazing stands behind the copper lip.
    for (const i of [x - 0.74, x + 0.51]) {
      box(i, 18.36, -0.89, i + 0.23, 20.03, -0.025, copper)
      box(i + 0.05, 18.51, -0.03, i + 0.18, 19.92, 0.038, 0x93aa99)
    }
    box(x - 0.51, 18.39, -0.26, x + 0.51, 19.21, -0.153, 0x8796a1, 9.375)
    box(x - 0.032, 18.4, -0.155, x + 0.032, 19.21, -0.099, edge)
    box(x - 0.51, 19.21, -0.715, x + 0.51, 19.78, -0.07, 0x646961)
    box(x - 0.75, 19.78, -0.9, x + 0.75, 20.06, 0.05, 0x435b54)
    face([[x - 0.91, 20.06, 0.06], [x, 20.39, 0.06], [x + 0.91, 20.06, 0.06]], copper)
    for (const sign of [-1, 1]) {
      const a = x + sign * 0.95
      face([[x, 20.42, 0.12], [a, 20.09, 0.12], [a, 20.09, -0.9], [x, 20.42, -0.9]], copper, 5)
      face([[x, 20.42, 0.12], [a, 20.09, 0.12], [a, 19.99, 0.12], [x, 20.32, 0.12]], 0x95b6a3)
    }
  }
}

// A true opening in the stone, including the shallow arcs over the first storey.
function bay(f, x, lo, hi, floor, sill, spring, rise, top, radius, entry = false) {
  const { box, face } = f, l = x - radius, r = x + radius
  const z = entry ? -0.37 : -0.215
  function flat(a, b, c, d, depth, tint, kind = 0) {
    if (d > b) face([[a, b, depth], [c, b, depth], [c, d, depth], [a, d, depth]], tint, kind)
  }
  flat(lo, floor, l, top, 0, stone)
  flat(r, floor, hi, top, 0, stone)
  flat(l, floor, r, sill, 0, stone)
  for (const a of [l, r]) face([[a, sill, z], [a, spring, z], [a, spring, 0], [a, sill, 0]], sand, 0, 0.72)
  face([[l, sill, 0], [l, sill, z], [r, sill, z], [r, sill, 0]], sand)
  const glass = floor < 1 ? 0x39323a : floor < 9 ? 0x554b4d : 0x70808c
  flat(l, sill, r, spring, z, glass, 9.375)
  const n = rise ? 16 : 1
  const arc = (i, d, border = 0) => [x - (radius + border) * Math.cos(Math.PI * i / n),
    spring + (rise + border) * Math.sin(Math.PI * i / n), d]
  for (let i = 0; i < n; i++) {
    const a = arc(i, 0), b = arc(i + 1, 0), p = arc(i, z), q = arc(i + 1, z)
    face([a, b, [b[0], top, 0], [a[0], top, 0]], stone)
    face([a, b, q, p], recess)
    if (rise) {
      face([p, q, [x, spring, z]], glass, 9.375)
      face([arc(i, 0.033), arc(i + 1, 0.033), arc(i + 1, 0.033, 0.085), arc(i, 0.033, 0.085)], edge)
    }
  }
  const frame = floor < 10 ? oak : iron
  for (const i of [l + 0.042, x, r - 0.042]) box(i - 0.042, sill, z, i + 0.042, spring, z + 0.105, frame)
  const bars = floor < 1 ? [2.66, 2.96, 3.49] : floor < 9 ? [6.96, 7.71, 8.49] : floor < 14 ? [11.23, 11.79, 12.42] : [14.8, 15.18, 15.44]
  for (const h of bars) box(l, h, z, r, h + 0.079, z + 0.115, frame)
  if (floor < 1) {
    for (let i = 1; i < 10; i++) {
      const j = l + (r - l) * i / 10
      box(j - 0.014, entry ? 2.75 : sill, -0.061, j + 0.014, spring, -0.036, iron)
    }
    if (entry) {
      box(l, sill, z, r, 0.72, z + 0.087, 0xa88a4f)
      box(x - 0.09, 1.3, z + 0.07, x - 0.03, 1.75, z + 0.19, 0xbba26a)
    }
  } else if (floor >= 14) {
    box(x - 0.124, spring + rise - 0.072, -0.016, x + 0.124, spring + rise + 0.23, 0.128, sand)
  } else {
    for (const i of [l - 0.07, r]) box(i, sill, -0.014, i + 0.07, spring + 0.09, 0.068, edge)
    box(l - 0.086, spring, -0.02, r + 0.086, spring + 0.096, 0.104, edge)
    box(l - 0.08, sill - 0.084, -0.015, r + 0.08, sill, 0.105, sand)
  }
}

function oval({ face }, x, y, z, a, b, width, tint) {
  const at = (i, w) => [x + (a - w) * Math.cos(i * Math.PI / 8), y + (b - w) * Math.sin(i * Math.PI / 8), z]
  for (let i = 0; i < 16; i++) face([at(i, 0), at(i + 1, 0), at(i + 1, width), at(i, width)], tint)
}

function rail(f, l, r, y, h, z, count, color) {
  const { box } = f, step = (r - l) / count
  for (const j of [y + 0.05, y + h - 0.055]) box(l, j, z - 0.035, r, j + 0.048, z + 0.035, color)
  for (let i = 0; i <= count; i++) {
    const u = l + i * step
    box(u - 0.018, y, z - 0.018, u + 0.018, y + h, z + 0.018, color)
    if (i < count) oval(f, u + step / 2, y + h / 2, z, step * 0.48, h * 0.39, 0.029, color)
  }
}

function ornament(f) {
  const { length: w, box, face } = f
  for (const h of [0.46, 0.84, 1.22, 1.60, 1.98, 2.36, 2.74, 3.12, 3.51, 3.98, 4.4]) {
    for (const [l, r] of h > 3.74 ? [[0, w]] : [[0, 0.93], [2.31, 3.27], [4.65, 5.61], [6.99, w]]) {
      face([[l, h, 0.008], [r, h, 0.008], [r, h + 0.026, 0.008], [l, h + 0.026, 0.008]], recess)
    }
  }
  for (let i = 0; i < 3; i++) box(5.36, -0.1, -0.365, 7.24, 0.135 * (3 - i), 0.27 * (i + 1), stone)
  box(4.77, 1.95, 0, 5.51, 2.27, 0.072, 0xa78c4d)
  rail(f, 0.08, 4.85, 0, 0.96, 0.94, 10, 0x786856)
  for (const i of [0.08, 4.85]) box(i - 0.028, 0.86, 0, i + 0.028, 0.96, 0.94, 0x786856)
  box(0.12, 4.78, 0, w - 0.12, 5.13, 0.86, sand)
  box(0.08, 5, 0.03, w - 0.08, 5.14, 0.92, edge)
  rail(f, 0.28, w - 0.28, 5.14, 0.94, 0.825, 15, iron)
  for (const x of [0.32, 2.79, 5.13, w - 0.32]) {
    box(x - 0.39, 4.51, 0.05, x + 0.39, 4.76, 0.49, sand)
    for (const i of [x - 0.275, x + 0.105]) {
      box(i, 4.28, 0.01, i + 0.17, 4.78, 0.29, stone)
      box(i - 0.05, 4.54, 0.25, i + 0.22, 4.8, 0.655, edge)
    }
    oval(f, x, 5.68, 0.856, 0.213, 0.55, 0.043, iron)
    box(x - 0.205, 11.02, 0, x + 0.205, 11.45, 0.136, sand)
    box(x - 0.298, 11.17, 0.116, x + 0.298, 11.31, 0.23, edge)
    oval(f, x, 11.55, 0.158, 0.236, 0.29, 0.086, edge)
  }
  for (const x of axes) {
    box(x - 0.78, 8.91, 0, x + 0.78, 9.87, 0.07, sand)
    box(x - 0.72, 9, 0.07, x + 0.72, 9.78, 0.085, stone)
    for (const dx of [-0.415, 0, 0.415]) oval(f, x + dx, 9.42, 0.106, 0.204, 0.284, 0.079, edge)
    box(x - 0.785, 9.915, 0, x + 0.785, 10.055, 0.175, edge)
    rail(f, x - 0.77, x + 0.77, 14.32, 0.57, 0.108, 5, iron)
  }
  for (const x of [2.79, 5.13]) {
    const pt = (i, y, r) => [x + r * Math.cos(i * Math.PI / 10), y, 0.048 + r * Math.sin(i * Math.PI / 10)]
    for (let i = 0; i < 10; i++) face([pt(i, 14.39, 0.195), pt(i + 1, 14.39, 0.195),
      pt(i + 1, 16.94, 0.166), pt(i, 16.94, 0.166)], edge, 0, 0.67 + 0.37 * Math.sin((i + 0.5) * Math.PI / 10))
    box(x - 0.247, 16.92, 0, x + 0.247, 17.065, 0.31, sand)
    box(x - 0.263, 14.29, 0, x + 0.263, 14.51, 0.28, edge)
  }
  for (const l of [0, w - 0.55]) box(l, 14.31, 0, l + 0.55, 17.105, 0.181, stone)
  for (const [h, t, z, color] of [[12.64, 12.82, 0.117, edge], [13.48, 13.66, 0.184, sand],
    [13.91, 14.11, 0.375, stone], [14.11, 14.32, 0.515, edge], [17.06, 17.24, 0.243, edge],
    [17.61, 17.82, 0.29, sand], [17.82, 18.1, 0.49, edge], [18.1, 18.48, 0.128, stone]]) {
    box(0, h, 0, w, t, z, color)
  }
  for (let i = 0; i < 13; i++) {
    const x = 0.245 + (w - 0.49) * i / 12
    box(x - 0.114, 13.59, 0, x + 0.114, 13.94, 0.418, sand)
    box(x - 0.143, 13.77, 0.313, x + 0.143, 13.91, 0.479, edge)
  }
  for (let i = 0; i < 54; i++) {
    const x = (i + 0.5) * w / 54
    box(x - 0.041, 12.94, 0, x + 0.041, 13.41, 0.105, sand)
    box(x - 0.047, 17.47, 0, x + 0.047, 17.61, 0.22, edge)
  }
}

export function draw(batch, spec) {
  const f = rowFrame(batch, spec.ring[0], spec.ring[1], -0.68)
  roof(f, spec)
  for (const [i, x] of axes.entries()) {
    const l = i ? x - 1.17 : 0, r = i < 2 ? x + 1.17 : f.length
    bay(f, x, l, r, -1.3, i === 2 ? 0.405 : 1.135, 3.575, 0.165, 5.13, 0.69, i === 2)
    bay(f, x, l, r, 5.13, 5.14, 8.585, 0, 10.05, 0.656)
    bay(f, x, l, r, 10.05, 10.35, 12.585, 0, 14.31, 0.635)
    bay(f, x, l, r, 14.31, 14.32, 15.52, 0.75, 18.1, 0.775)
  }
  ornament(f)
}
