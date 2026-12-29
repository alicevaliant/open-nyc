import earcut from 'earcut'
import { rowFrame } from './row-frame.js'
import { TILE } from './geo.js'

// 51 Market Street. x runs north from the left end of the cornice.
const brick = 0xad5944, stone = 0x815c50, shadow = 0x472d29, sandstone = 0xb48669
const ivory = 0xf2eee0, shade = 0xbdb6a6, iron = 0x29272c, brass = 0xb89860
const openings = [
  // Center, sill, width, head and meeting rail, top to bottom.
  [1.98, 13.42, 0.98, 15.19, 14.12],
  [4.37, 13.43, 1.14, 15.31, 14.32],
  [7.01, 13.49, 1.09, 15.31, 14.19],
  [1.95, 10.51, 1.02, 12.49, 11.35],
  [4.39, 10.55, 1.04, 12.5, 11.48],
  [7.08, 10.51, 1.09, 12.5, 11.5],
  [1.96, 6.41, 1.04, 8.8, 7.49],
  [4.45, 6.43, 1.07, 8.82, 7.53],
  [7.06, 6.41, 1.08, 8.78, 7.58],
  [1.95, 2.31, 1.1, 4.58, 3.39],
  [4.43, 2.3, 1.14, 4.56, 3.35],
]

function panel({ face }, l, y, r, h, z, color, kind = 0) {
  face([[l, y, z], [r, y, z], [r, h, z], [l, h, z]], color, kind)
}

function shell(f, ring) {
  const { face, length: w } = f
  const [[a, b], [c, d]] = ring, scale = TILE/4096
  const u = (c-a)*scale/w, v = (d-b)*scale/w
  const points = ring.map(([i, j]) => [((i-a)*u+(j-b)*v)*scale, ((j-b)*u-(i-a)*v)*scale])
  // Intersection of the long north wall with the rear step.
  const [x, z] = points[2], cut = points[6][1]
  points.push([w+(x-w)*cut/z, cut])
  const top = points.map(([x, z]) => [x, z < cut ? 15.77 : 16.5793+0.0088*x+0.0587*z, z])
  const base = (i) => [points[i][0], -1.2, points[i][1]]
  const order = [0, 1, 8, 2, 3, 4, 5, 6, 7]
  for (const [k, i] of order.entries()) {
    const j = order[(k+1)%order.length]
    face([base(i), base(j), top[j], top[i]], i === 0 ? brick : 0x766964)
  }
  for (const path of [[0, 1, 8, 6, 7], [8, 2, 3, 4, 5, 6]]) {
    const indices = earcut(path.flatMap((i) => points[i]))
    for (let i = 0; i < indices.length; i += 3) {
      face(indices.slice(i, i+3).map((k) => top[path[k]]), 0x665e5a, 5)
    }
  }
}

function opening(f, [x, y, w, h, mid], i) {
  const { box } = f, l = x-w/2, r = x+w/2
  const tint = [0xafa89f, 0xbbc2c1, 0xb0b6b7, 0x9a9d95, 0xaeb4af, 0x939e9c, 0x968f80, 0x8a8880, 0x726d62, 0xd6c399, 0xdac59b][i]
  // Shadow around the opening and two unequal layers of sash.
  panel(f, l-0.052, y-0.02, r+0.052, h+0.04, 0.027, shadow)
  panel(f, l, y, r, mid, 0.051, tint, i >= 9 ? 0 : 9.25)
  panel(f, l, mid, r, h, 0.065, tint, i >= 9 ? 0 : 9.25)
  box(l, mid-0.028, 0.054, r, mid+0.027, 0.096, iron)
  for (const a of [l-0.044, r]) {
    box(a, y, 0.016, a+0.044, h, 0.112, 0x605045)
    panel(f, a, y, a+0.016, h, 0.119, shade)
  }
  box(l-0.121, y-0.136, 0, r+0.121, y, 0.184, stone)
  box(l-0.137, y-0.044, 0, r+0.137, y, 0.213, sandstone)
  box(l-0.13, h, 0, r+0.13, h+0.204, 0.163, stone)
  // Inset lintel panels and the taller fielded central key.
  for (const j of [-1, 0, 1]) {
    const a = x+j*0.37, b = j ? 0.195 : 0.171, top = h+(j ? 0.212 : 0.294)
    box(a-b, h+0.022, 0.16, a+b, top, 0.19, j ? stone : shadow)
    panel(f, a-b+0.027, h+0.05, a+b-0.027, top-0.03, 0.2, j ? 0xb1846a : sandstone)
  }
  for (const a of [l-0.1, r+0.1]) box(a-0.046, h+0.044, 0.161, a+0.046, h+0.176, 0.211, shadow)
}

function cornice({ box, length: w }) {
  box(0, 15.93, 0, w, 16.61, 0.13, iron)
  box(-0.02, 15.92, 0, w+0.02, 15.996, 0.23, 0x454249)
  box(-0.037, 16.462, 0, w+0.037, 16.552, 0.333, 0x49454a)
  box(-0.05, 16.553, 0, w+0.05, 16.68, 0.414, iron)
  box(-0.064, 16.68, -0.05, w+0.064, 16.72, 0.452, 0x69646a)
  for (let i = 0; i < 16; i++) {
    const x = 0.12+(w-0.24)*i/15
    box(x-0.084, 16.208, 0.102, x+0.084, 16.47, 0.225, 0x454148)
    box(x-0.091, 16.32, 0.21, x+0.091, 16.48, 0.327, 0x575459)
  }
  for (const x of [4.53, 4.89]) box(x-0.068, 16.22, -1.41, x+0.068, 17.01, -1.27, 0x777675)
}

function column({ box, face }, x, z, r) {
  const p = (i, y, radius) => [x+radius*Math.cos(i*Math.PI/6), y, z+radius*Math.sin(i*Math.PI/6)]
  for (let i = 0; i < 12; i++) {
    face([p(i, 1.39, r), p(i+1, 1.39, r), p(i+1, 3.5, r*0.86), p(i, 3.5, r*0.86)], ivory, 0, 0.84+0.15*Math.sin(i*Math.PI/6))
  }
  for (const [y, h, a, color] of [[1.16, 1.31, 1.35, ivory], [1.31, 1.39, 1.17, shade],
    [3.45, 3.51, 1.05, shade], [3.51, 3.59, 1.19, ivory], [3.59, 3.65, 1.37, shade]]) {
    box(x-r*a, y, z-r*a, x+r*a, h, z+r*a, color)
  }
}

function portal(f) {
  const { box, face } = f, x = 7.12, y = 3.8
  panel(f, x-1.03, 1.16, x+1.03, y, 0.064, 0x575349)
  box(x-0.523, 1.17, 0.068, x+0.523, 3.56, 0.103, iron)
  for (const t of [1.4, 1.92, 2.52, 3.04]) {
    for (const a of [x-0.428, x+0.034]) {
      box(a, t, 0.102, a+0.394, t+0.396, 0.12, 0x18191b)
      panel(f, a+0.038, t+0.036, a+0.356, t+0.36, 0.127, 0x302f2e)
    }
  }
  box(x-0.148, 2.35, 0.11, x+0.148, 2.407, 0.148, brass)
  box(x-0.47, 2.18, 0.106, x-0.406, 2.246, 0.179, brass)
  for (const s of [-1, 1]) {
    const a = x+s*1.044
    box(a-0.125, 1.16, 0.024, a+0.125, y, 0.268, ivory)
    box(a-0.158, 1.16, 0.016, a+0.158, 1.31, 0.335, shade)
    box(a-0.156, y-0.094, 0.014, a+0.156, y+0.043, 0.341, ivory)
    column(f, x+s*0.61, 0.252, 0.076)
    column(f, x+s*0.846, 0.336, 0.1)
  }
  box(x-0.98, 3.64, 0.084, x+0.98, 3.73, 0.431, shade)
  box(x-1, 3.73, 0.071, x+1, y, 0.46, ivory)
  const p = (j, r, z) => [x+r*Math.cos(Math.PI*j/32), y+r*Math.sin(Math.PI*j/32), z]
  function band(i, r, a, z, c) {
    face([p(i, r, z), p(i, a, z), p(i+1, a, z), p(i+1, r, z)], c)
  }
  for (let i = 0; i < 32; i++) {
    face([p(i, 0.934, 0.065), p(i+1, 0.934, 0.065), [x, y, 0.065]], 0x44423e, 9.375)
    band(i, 0.924, 1.16, 0.281, ivory)
    band(i, 1.009, 1.082, 0.297, shade)
    band(i, 0.91, 0.961, 0.328, ivory)
    for (const r of [0.924, 1.16]) {
      face([p(i, r, 0), p(i, r, 0.282), p(i+1, r, 0.282), p(i+1, r, 0)], shade)
    }
    for (const r of [0.238, 0.566]) band(i, r, r+0.021, 0.122, brass)
    if (i && !(i%4)) {
      face([p(i-0.51, 0.24, 0.129), p(i-0.148, 0.93, 0.129), p(i+0.148, 0.93, 0.129), p(i+0.51, 0.24, 0.129)], shade)
    }
  }
  box(x-0.132, 4.69, 0.233, x+0.132, 5.04, 0.43, ivory)
  box(x-0.186, 4.99, 0.222, x+0.186, 5.075, 0.474, shade)
  for (const a of [x-0.073, x, x+0.073]) box(a-0.014, 4.75, 0.43, a+0.014, 4.96, 0.45, shade)
}

function stoop({ box, face }) {
  box(5.87, -0.56, 0.01, 8.40, 1.16, 1.27, stone)
  box(5.81, 1.075, 0, 8.46, 1.16, 1.306, sandstone)
  const rise = 1.16/7
  for (let i = 1; i <= 6; i++) {
    const z = 1.27+0.288*i, y = 1.16-i*rise
    box(5.87, -0.56, z-0.288, 8.40, y, z, stone)
    box(5.842, y-0.054, z-0.273, 8.428, y, z+0.026, sandstone)
  }
  for (const x of [5.973, 8.297]) {
    box(x-0.034, 2.037, 0.316, x+0.034, 2.098, 1.27, iron)
    for (let i = 0; i <= 17; i++) {
      const z = 0.406+i*0.144, h = 2.07-Math.max(0, z-1.27)*rise/0.288
      box(x-0.017, h-1.06, z-0.015, x+0.017, h, z+0.015, iron)
      box(x-0.033, h-0.268, z-0.031, x+0.033, h-0.21, z+0.031, iron)
    }
    for (const t of [x-0.032, x+0.032]) {
      face([[t, 2.037, 1.27], [t, 2.098, 1.27], [t, 2.098-6*rise, 2.998], [t, 2.037-6*rise, 2.998]], iron)
    }
    face([[x-0.032, 2.098, 1.27], [x+0.032, 2.098, 1.27],
      [x+0.032, 2.098-6*rise, 2.998], [x-0.032, 2.098-6*rise, 2.998]], iron)
    box(x-0.043, 0.1, 2.959, x+0.043, 2.10-6*rise, 3.036, iron)
  }
}

export function draw(batch, { ring }) {
  const f = rowFrame(batch, ring[0], ring[1], -0.68)
  shell(f, ring)
  const { length: w, box } = f
  panel(f, 0, -1, w, 1.16, 0.012, 0x825044)
  box(0, 1.09, 0.01, w, 1.155, 0.116, sandstone)
  for (let y = 1.24; y < 15.92; y += 0.086) panel(f, 0, y, w, y+0.009, 0.012, 0xc6816b)
  for (const [i, spec] of openings.entries()) opening(f, spec, i)
  cornice(f)
  portal(f)
  stoop(f)
}
