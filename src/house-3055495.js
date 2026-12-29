import earcut from 'earcut'
import { lettering } from './lettering.js'
import { rowFrame } from './row-frame.js'
import { TILE } from './geo.js'

// Washington Avenue: the projecting sign wall is on the right, not in the
// plane of either the entrance or the larger left wing. +z faces the street.
const ink = 0x28272a, bronze = 0x494344, sand = 0xd1c4b2, joint = 0xcabcaa
const buff = 0xe5d7c3, concrete = 0xbfb3a4, metal = 0x676563

function panel({ face }, a, y, b, h, z, tint, kind = 0) {
  face([[a, y, z], [b, y, z], [b, h, z], [a, h, z]], tint, kind)
}

function courses(f, l, r, z, top = 2.91) {
  panel(f, l, -1.4, r, top, z, joint)
  for (let j = 0; j < 34; j++) {
    const y = -0.014 + j * 0.086
    if (y >= top - 0.01) break
    for (let x = l - (j % 2) * 0.127; x < r - 0.01; x += 0.254) {
      panel(f, Math.max(l, x), y, Math.min(x + 0.248, r), Math.min(top, y + 0.079), z + 0.009, buff)
    }
  }
}

function shell(f, plan) {
  const { face, box } = f
  const roof = earcut(plan.flat())
  for (let i = 0; i < roof.length; i += 3) {
    const tri = roof.slice(i, i + 3).map(id => plan[id])
    face(tri.map(([x, z]) => [x, 3.9, z]), 0x979691, 5)
    face(tri.map(([x, z]) => [x, 2.91, z]), 0x766c62)
  }
  for (let i = 0; i < plan.length; i++) {
    const [l, z] = plan[i], [r, d] = plan[(i + 1) % plan.length]
    const length = Math.hypot(r - l, d - z)
    const band = (b, t, tint, kind = 0) =>
      face([[l,b,z], [r,b,d], [r,t,d], [l,t,z]], tint, kind)
    if (i > 6) band(-1.4, 2.91, sand)
    band(2.91, 2.945, metal)
    band(2.945, 4.035, concrete, -1)
    band(4.035, 4.13, bronze)
    const dx = (d - z) * 0.14 / length, dz = (l - r) * 0.14 / length
    face([[l,4.13,z], [r,4.13,d], [r+dx,4.13,d+dz], [l+dx,4.13,z+dz]], metal)
    face([[l+dx,4.13,z+dz], [r+dx,4.13,d+dz], [r+dx,3.9,d+dz], [l+dx,3.9,z+dz]], bronze)
  }
  // Two distinct upstands in the northwest corner of the roof scan.
  box(23.45, 3.89, -20.24, 25.43, 5.82, -17.28, metal)
  box(23.4, 5.82, -20.29, 25.48, 5.9, -17.23, 0x918e87, 5)
  box(25.43, 3.89, -19.85, 27.42, 5.08, -18.48, 0x817e77)
}

function light(f, l, r, z, inset) {
  const { box } = f, d = z - inset
  courses(f, l, r, z, 1.09)
  box(l, 1.035, d, r, 1.11, z + 0.05, sand)
  panel(f, l, 1.11, r, 2.27, d, 0xb0c5c5, 9.375)
  panel(f, l, 2.27, r, 2.91, d, 0x474948, 9.375)
  for (const x of [l, r - 0.042]) box(x, 1.11, d, x + 0.042, 2.91, z, bronze)
  for (const y of [1.11, 2.27, 2.845]) box(l, y, d, r, y + 0.065, d + 0.056, ink)
}

function lamp({ box }, x, h, z) {
  box(x - 0.108, h - 0.116, z, x + 0.108, h + 0.116, z + 0.132, ink)
  box(x - 0.092, h - 0.086, z + 0.13, x + 0.092, h + 0.047, z + 0.155, 0xe8e0cb, 9)
  box(x - 0.124, h + 0.048, z + 0.128, x + 0.124, h + 0.084, z + 0.2, bronze)
}

function court(f) {
  const { box } = f
  box(12.42, -1.4, -3, 17.34, 0.17, 0.18, 0xb0a69b)
  box(12.42, -1.4, 0.18, 17.34, 0.087, 2.98, 0xc5bab0)
  courses(f, 12.48, 14.27, -2.74)
  panel(f, 14.27, 0.17, 17.31, 2.91, -2.9, 0x242427, 9.375)
  for (const x of [14.27, 14.82, 15.76, 16.7, 17.19]) {
    box(x - 0.037, 0.17, -2.918, x + 0.037, 2.91, -2.78, ink)
  }
  box(14.22, 0.17, -2.91, 14.29, 2.91, -2.74, bronze)
  box(17.22, 0.17, -2.91, 17.32, 2.91, -2.74, bronze)
  for (const y of [0.17, 2.44, 2.82]) box(14.27, y, -2.91, 17.2, y + 0.085, -2.77, ink)
  for (const x of [14.82, 15.76]) {
    box(x, 0.17, -2.89, x + 0.94, 0.424, -2.8, bronze)
    box(x, 0.37, -2.8, x + 0.94, 0.401, -2.78, metal)
    box(x, 1.12, -2.88, x + 0.94, 1.2, -2.81, ink)
    for (const y of [0.55, 1.36]) panel(f, x + 0.061, y, x + 0.88, y + 0.033, -2.865, 0x484745)
  }
  for (const x of [15.65, 15.87]) {
    box(x - 0.042, 0.89, -2.79, x + 0.042, 1.29, -2.73, 0xadaba0)
    box(x - 0.018, 0.94, -2.73, x + 0.018, 1.23, -2.67, 0xdad5cb)
  }
  for (const [x, w] of [[14.36, 0.36], [15.56, 0.61], [16.23, 0.38], [16.79, 0.29]]) {
    panel(f, x, 2.691, x + w, 2.724, -2.885, 0xf7edcd, 9)
  }
  // Blue plaque on the left return and the shaded court lamp.
  box(13.67, 1.18, -2.73, 14.13, 1.82, -2.679, 0x314a79)
  lamp(f, 14.81, 3.25, -2.74)
}

export function draw(batch, { ring }) {
  const [a, b] = ring
  const f = rowFrame(batch, a, b, -0.68)
  const k = TILE / 4096, u = (b[0] - a[0]) * k / f.length, v = (b[1] - a[1]) * k / f.length
  const back = ring.slice(8).map(([x, z]) => [
    ((x - a[0]) * u + (z - a[1]) * v) * k,
    ((z - a[1]) * u - (x - a[0]) * v) * k,
  ])
  shell(f, [[0,0], [12.43,0], [12.48,-2.74], [17.31,-2.74], [17.31,2.87],
    [22.94,2.87], [22.94,0.58], [27.97,0.58], ...back])
  courses(f, 0, 11.83, 0)
  light(f, 11.83, 12.43, 0, 0.2)
  f.box(12.43, -1.4, -2.91, 12.48, 2.91, 0, sand)
  court(f)
  f.box(17.31, -1.4, -2.76, 17.42, 2.91, 2.49, sand)
  light(f, 17.31, 18.05, 2.75, 0.26)
  courses(f, 18.05, 22.19, 2.75)
  f.box(22.11, -1.4, 0.41, 22.19, 2.91, 2.747, sand)
  courses(f, 22.19, 27.14, 0.42)
  f.box(27.14, -1.4, -0.36, 27.97, 2.91, 0.419, sand)
  f.box(27.92, -1.4, 0.418, 27.97, 2.91, 0.58, sand)
  lamp(f, 20.91, 3.5, 2.87)
  f.box(23.05, 3.12, 0.58, 23.32, 3.43, 0.73, 0x8e6448)
  lettering(f, 'BROOKLYN PUBLIC LIBRARY', 20.11, 2.36, 2.795, 3.3, 0.19, 0x126569, 1.05, 0)
}
