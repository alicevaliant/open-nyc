import { TILE } from '../../geo.js'
import { rowFrame } from '../../row-frame.js'

const wall = 0xd1c9be, stone = 0xe1d9cd, edge = 0xeee7db, joint = 0x91867d, shade = 0x6f675f
const roof = 0x614d42, bronze = 0x312d2c, glass = 0x49565f, grid = 0x544f49
const bays = [7.64, 11.26, 14.96, 18.61, 22.26]
const ends = [3.06, 27.1]

function panel({ face }, x, y, w, h, z, color, kind = 0) {
  const a = x - w / 2, b = x + w / 2
  face([[a, y, z], [b, y, z], [b, h, z], [a, h, z]], color, kind)
}

function panes(f, x, y, w, h, z, rows, cols = 4) {
  panel(f, x, y, w + 0.08, h, z, shade)
  panel(f, x, y + 0.04, w, h - 0.04, z + 0.025, glass, 9.375)
  for (let i = 0; i <= cols; i++) {
    const bar = i === 0 || i === cols ? 0.061 : i === cols / 2 ? 0.042 : 0.022
    panel(f, x + w * (i / cols - 0.5), y, bar, h, z + 0.047, grid)
  }
  for (let i = 0; i <= rows; i++) {
    const at = y + (h - y) * i / rows
    const bar = i === 0 || i === rows || i === Math.floor(rows / 2) ? 0.041 : 0.016
    panel(f, x, at - bar, w, at + bar, z + 0.056, bronze)
  }
}

// Coarser outer arch blocks on the lower storey. The top arcade has plain heads.
function arch(f, x, y, spring, r, trim, z = 0.11) {
  const { face, box } = f
  const point = (i, radius, out) => [
    x + radius * Math.cos(Math.PI * i / 20), spring + radius * Math.sin(Math.PI * i / 20), out,
  ]
  const band = (i, a, b, out, color) => face([
    point(i, a, out), point(i, b, out), point(i + 1, b, out), point(i + 1, a, out),
  ], color)
  panes(f, x, y, r * 2, spring, z, trim ? 6 : 3)
  for (let i = 0; i < 20; i++) {
    face([[x, spring, z + 0.025], point(i, r, z + 0.025), point(i + 1, r, z + 0.025)], glass, 9.375)
    band(i, r - 0.05, r + 0.035, z + 0.064, bronze)
    band(i, r * 0.44, r * 0.51, z + 0.07, bronze)
    if (i > 0 && i % 4 === 0) face([
      point(i, r * 0.48, z + 0.067), point(i, r, z + 0.067),
      point(i + 0.36, r, z + 0.067), point(i + 0.66, r * 0.48, z + 0.067),
    ], bronze)
    if (!trim) continue
    band(i, r + 0.035, r + trim, z + 0.13, stone)
    band(i, r + trim, r + trim + 0.04, z + 0.11, joint)
    if (i > 0 && i % 2 === 0) face([
      point(i, r, z + 0.145), point(i, r + trim, z + 0.145),
      point(i + 0.18, r + trim, z + 0.145), point(i + 0.18, r, z + 0.145),
    ], joint)
  }
  if (!trim) return
  for (const side of [-1, 1]) {
    const p = x + side * (r + trim / 2 + 0.02)
    panel(f, p, y, trim, spring, z + 0.13, stone)
    for (let t = spring; t > y; t -= 0.47) panel(f, p, t - 0.038, trim, t, z + 0.15, joint)
    box(p - trim / 2, y, 0, p + trim / 2, spring, z + 0.11, joint)
  }
}

function rail(f, x, y, w, top, z, count = 7) {
  const a = x - w / 2, b = x + w / 2
  f.box(a, y, z - 0.13, b, y + 0.095, z + 0.04, stone)
  f.box(a - 0.035, top - 0.09, z - 0.13, b + 0.035, top, z + 0.06, edge)
  for (const p of [a, b]) f.box(p - 0.075, y, z - 0.13, p + 0.075, top, z + 0.025, stone)
  for (let i = 0; i < count; i++) {
    const p = a + w * (i + 1) / (count + 1)
    const pair = (t, half) => [p - half, p + half].map(u => [u, y + (top - y) * t, z])
    const profile = [pair(0.08, 0.075), pair(0.37, 0.043), pair(0.58, 0.081), pair(0.9, 0.048)]
    for (let j = 0; j < 3; j++) f.face([...profile[j], profile[j + 1][1], profile[j + 1][0]], edge)
  }
}

function upper(f, x, balcony) {
  const { box, face } = f
  panes(f, x, 17.64, 1.24, 19.68, 0.11, 5)
  for (const p of [x - 0.74, x + 0.74]) box(p - 0.079, 17.56, 0, p + 0.079, 19.94, 0.23, stone)
  box(x - 0.89, 17.49, 0, x + 0.89, 17.66, 0.29, edge)
  box(x - 0.88, 19.68, 0, x + 0.88, 19.92, 0.24, stone)
  box(x - 1.01, 19.92, 0, x + 1.01, 20.03, 0.42, edge)
  if (!balcony) return
  face([[x - 0.99, 20, 0.23], [x + 0.99, 20, 0.23], [x, 20.62, 0.23]], joint)
  face([[x - 0.67, 20.03, 0.25], [x + 0.67, 20.03, 0.25], [x, 20.46, 0.25]], stone)
  for (const side of [-1, 1]) {
    const p = x + side * 1.02, q = x + side * 0.89
    face([[p, 20, 0.41], [x, 20.56, 0.41], [x, 20.65, 0.41], [p, 20.09, 0.41]], edge)
    box(q - 0.11, 16.42, 0, q + 0.11, 16.9, 0.54, stone)
    box(q - 0.15, 16.62, 0, q + 0.15, 16.9, 0.71, stone)
  }
  box(x - 1.17, 16.84, 0, x + 1.17, 17.06, 0.85, stone)
  rail(f, x, 17.04, 2.18, 17.81, 0.8)
}

function entry(f) {
  const { box, face } = f
  const x = 14.96
  box(x - 1.78, -0.46, 0, x + 1.78, 0.1, 0.75, stone)
  box(x - 1.45, 0.09, 0, x + 1.45, 3.74, 0.24, shade)
  panel(f, x, 0.1, 1.74, 3.64, 0.27, 0x281f1c)
  for (const side of [-1, 1]) {
    const a = x + side * 0.4, p = x + side * 1.24, b = x + side * 1.98
    for (const [y, h] of [[0.29, 0.93], [1.04, 2.58], [2.78, 3.47]]) {
      panel(f, a, y, 0.68, h, 0.29, 0x594337)
      panel(f, a, y + 0.063, 0.55, h - 0.063, 0.31, 0x362b27)
    }
    box(a - 0.027, 0.92, 0.31, a + 0.027, 1.37, 0.41, 0xbca071)
    box(p - 0.29, 0.09, 0, p + 0.29, 3.8, 0.54, stone)
    box(p - 0.36, 0.09, 0, p + 0.36, 0.29, 0.62, edge)
    box(p - 0.36, 3.51, 0, p + 0.36, 3.78, 0.64, edge)
    box(b - 0.048, 2.63, 0.11, b + 0.048, 3.51, 0.4, bronze)
    box(b - 0.13, 2.78, 0.39, b + 0.13, 3.25, 0.6, 0xe7dab2)
    for (const y of [2.72, 3.23]) box(b - 0.18, y, 0.32, b + 0.18, y + 0.07, 0.66, bronze)
  }
  box(x - 1.58, 3.57, 0, x + 1.58, 4.32, 0.51, stone)
  box(x - 1.72, 4.11, 0, x + 1.72, 4.28, 0.69, edge)
  box(x - 1.85, 4.28, 0, x + 1.85, 4.48, 0.81, stone)
  for (let i = -8; i <= 8; i++) panel(f, x + i * 0.18, 3.94, 0.044, 4.11, 0.55, joint)
  // Oval above the first central arch; no lettering or inferred heraldry.
  for (const [r, z, color] of [[0.6, 0.32, shade], [0.54, 0.35, edge], [0.46, 0.38, joint], [0.39, 0.4, shade], [0.31, 0.42, joint]]) {
    const p = i => [x + r * Math.cos(i * Math.PI / 12), 10.76 + r * 1.25 * Math.sin(i * Math.PI / 12), z]
    for (let i = 0; i < 24; i++) face([[x, 10.76, z], p(i), p(i + 1)], color)
  }
}

function avenue(f) {
  const { length: w, box, face } = f
  const belt = (y, h, z, color) => box(-0.08, y, -0.14, w + 0.08, h, z, color)
  belt(-0.15, 3.66, 0.12, wall)
  for (let i = 0; i <= 7; i++) belt(0.37 + i * 0.44, 0.445 + i * 0.44, 0.14, joint)
  for (const x of [...bays, ...ends]) {
    if (x !== 14.96) {
      panel(f, x, 1.22, 1.35, 3.48, 0.165, 0x463f3b)
      for (let i = -4; i <= 4; i++) panel(f, x + i * 0.154, 1.22, 0.038, 3.48, 0.187, grid)
      for (let i = 0; i <= 13; i++) panel(f, x, 1.24 + i * 0.17, 1.34, 1.274 + i * 0.17, 0.191, grid)
    }
    upper(f, x, x === 14.96 || ends.includes(x))
    panes(f, x, 21.36, 1.17, 22.72, 0.12, 3)
    for (const p of [x - 0.7, x + 0.7]) panel(f, p, 21.27, 0.124, 22.81, 0.19, stone)
  }
  belt(3.57, 3.99, 0.19, wall)
  belt(3.95, 4.05, 0.23, joint)
  belt(4.05, 4.37, 0.34, edge)
  belt(4.41, 4.55, 0.2, stone)
  belt(5.43, 5.55, 0.31, stone)
  for (const x of [0.56, 5.43, 24.58, 29.43]) {
    for (const [y, h] of [[5.55, 11.05], [11.63, 20.91]]) {
      box(x - 0.49, y, 0, x + 0.49, h, 0.16, stone)
      for (let t = y + 0.46; t < h; t += 0.47) panel(f, x, t - 0.049, 0.98, t, 0.183, joint)
    }
  }
  for (const x of bays) {
    arch(f, x, 4.55, 8.61, 0.94, 0.48)
    rail(f, x, 4.53, x === 14.96 ? 2.82 : 2.04, 5.45, x === 14.96 ? 0.52 : 0.37)
    arch(f, x, 11.59, 14.95, 0.85, 0.36)
    rail(f, x, 11.58, 1.85, 12.42, 0.34)
  }
  for (const x of ends) {
    panes(f, x, 5.58, 1.32, 8.04, 0.13, 5)
    panes(f, x, 12.48, 1.43, 14.95, 0.13, 6)
    for (const p of [x - 0.87, x + 0.87]) {
      box(p - 0.16, 5.54, 0, p + 0.16, 8.42, 0.23, stone)
      for (let t = 5.97; t < 8.44; t += 0.43) panel(f, p, t, 0.31, t + 0.036, 0.247, joint)
      box(p - 0.095, 12.44, 0, p + 0.095, 15.1, 0.24, stone)
    }
    box(x - 1, 8.07, 0, x + 1, 8.42, 0.24, stone)
    panel(f, x, 8.98, 1.49, 10.13, 0.18, edge)
    panel(f, x, 9.15, 1.06, 9.98, 0.21, bronze)
    for (const y of [12.33, 14.98]) box(x - 0.97, y, 0, x + 0.97, y + 0.14, 0.31, edge)
  }
  belt(11.04, 11.32, 0.26, stone)
  belt(11.29, 11.41, 0.29, joint)
  belt(11.4, 11.61, 0.43, edge)
  belt(20.85, 21.05, 0.3, stone)
  for (let i = 1; i < bays.length; i++) {
    const x = (bays[i - 1] + bays[i]) / 2
    panel(f, x, 21.47, 1.76, 22.65, 0.106, 0xbab3a9)
    panel(f, x, 21.53, 1.64, 22.59, 0.125, wall)
    face([[x - 0.39, 22, 0.16], [x, 21.8, 0.16], [x + 0.39, 22, 0.16], [x, 22.2, 0.16]], edge)
  }
  belt(23, 23.22, 0.29, stone)
  belt(23.54, 24.66, 0.3, joint)
  for (let i = 0; i < 46; i++) {
    const x = w * (i + 0.5) / 46
    box(x - 0.124, 23.74, 0.27, x + 0.124, 24.5, 0.67, stone)
  }
  belt(24.34, 24.54, 0.82, edge)
  belt(24.54, 24.73, 0.91, wall)
  belt(24.73, 24.89, 0.92, roof)
  entry(f)
}

function attic(f) {
  for (let i = -2; i <= 2; i++) arch(f, 15 + i * 1.78, 25, 27.39, 0.765, 0)
  rail(f, 15, 24.88, 9, 25.68, 0.27, 33)
  f.box(8.98, 28.71, -0.36, 21.02, 29.02, 0.84, wall)
  f.box(8.88, 29.02, -0.36, 21.12, 29.25, 0.92, roof)
  for (const x of [8, 22]) {
    f.box(x - 0.7, 24.85, -3.9, x + 0.7, 27.76, 0.02, 0xa1b7ae)
    panes(f, x, 25.21, 0.91, 26.77, 0.11, 4)
    f.box(x - 0.83, 27.49, -3.94, x + 0.83, 27.76, 0.33, roof)
  }
}

function hip({ face }, [a, b, c, d], left, right) {
  face([a, b, right, left], roof)
  face([b, c, right], roof, 0, 0.84)
  face([c, d, left, right], roof, 0, 0.78)
  face([d, a, left], roof, 0, 0.92)
}

export function draw(batch, { ring }) {
  const [a, b] = ring
  const front = rowFrame(batch, a, b, -0.68)
  const dx = b[0] - a[0], dz = b[1] - a[1], span = Math.hypot(dx, dz)
  const scale = TILE / (4096 * span)
  const rim = ring.map(([x, z]) => [
    ((x - a[0]) * dx + (z - a[1]) * dz) * scale,
    24.87,
    ((z - a[1]) * dx - (x - a[0]) * dz) * scale,
  ])
  // Stone facing stands proud of the plan (also present in a neighboring tile buffer).
  ring.forEach((point, i) => {
    const f = rowFrame(batch, point, ring[(i + 1) % 4], -0.68)
    f.box(0, -1.36, -0.1, f.length, 24.87, 0.075, wall)
  })
  hip(front, rim, [6.3, 29.02, -6.4], [23.9, 29.02, -6.4])
  front.box(9.1, 24.85, -6.4, 20.9, 29.25, 0.08, wall)
  hip(front, [
    [9.1, 29.25, 0.08], [20.9, 29.25, 0.08], [20.9, 29.25, -6.4], [9.1, 29.25, -6.4],
  ], [12.3, 31.4, -3.2], [17.7, 31.4, -3.2])
  attic(front)
  avenue(front)
  front.box(1, 24.85, -11.8, 3.5, 30.4, -8.6, wall)
}
