import { rowFrame } from '../../row-frame.js'
import { lettering } from '../../lettering.js'

// Ladder 116, 29th Street. Wall at z=0, negative z into the apparatus bay.
const brick = 0x904736, stone = 0xdecbb6, granite = 0x968479, bronze = 0x403534
const steel = 0x646569, black = 0x24252a, red = 0xbc2827

function sash({ box }, x, i) {
  const l = x - 0.43, r = x + 0.43
  box(l - 0.03, 5.33, -0.37, r + 0.035, 5.52, 0.085, stone)
  box(l, 7.68, -0.37, r, 7.96, 0.014, stone)
  for (const e of [l, r - 0.055]) box(e, 5.52, -0.31, e + 0.055, 7.68, -0.03, 0xb39f82)
  box(l + 0.055, 5.52, -0.29, r - 0.055, 7.68, -0.241, black)
  for (const [b, t, color] of [[5.59, 6.43, i === 2 ? 0x849ca5 : 0x53585d], [6.5, 7.55, 0x748c99]]) {
    box(l + 0.092, b, -0.24, r - 0.092, t, -0.215, color, i % 2 ? 9.375 : 9.25)
  }
  box(l + 0.05, 6.43, -0.24, r - 0.05, 6.5, -0.154, bronze)
  if (i === 4) {
    box(x - 0.34, 5.6, -0.21, x + 0.27, 5.96, 0.22, 0xe3dfd0)
    for (let i = 0; i < 7; i++) box(x - 0.295, 5.64 + i * 0.04, 0.22, x + 0.225, 5.668 + i * 0.04, 0.236, steel)
  }
}

function entrance(f) {
  const { box } = f
  box(2.74, -0.17, -0.56, 7.82, 3.66, -0.395, red)
  box(2.74, -0.09, -0.45, 7.82, 0.026, 0.19, granite)
  box(2.74, 3.38, -0.391, 7.82, 3.66, -0.381, 0x882621)
  for (const x of [3.2, 4.18, 6.13, 7.11]) {
    box(x - 0.274, 1.38, -0.397, x + 0.274, 1.675, -0.353, 0xdc5140)
    box(x - 0.245, 1.409, -0.35, x + 0.245, 1.646, -0.329, 0x251f26, 9.25)
  }
  for (const [x, num, side] of [[2.39, '37-22', -1], [8.17, '37-20', 1]]) {
    const jamb = x - 0.35 * side
    box(jamb - 0.025, 0.05, -0.41, jamb + 0.025, 3.67, 0.155, 0xb53331)
    box(jamb - 0.042, 0.03, -0.397, jamb + 0.042, 0.41, 0.175, 0xefbd52)
    box(x - 0.376, -1, -0.41, x + 0.376, 1.07, 0.185, granite)
    box(x - 0.35, 1.07, -0.41, x + 0.35, 3.52, 0.161, stone)
    box(x - 0.357, 3.52, -0.41, x + 0.357, 4.49, 0.188, stone)
    box(x - 0.291, 4.49, -0.32, x + 0.291, 4.55, 0.186, stone)
    box(x - 0.157, 3.73, 0.189, x + 0.157, 4.31, 0.203, 0xb69e89)
    box(x - 0.149, 3.727, 0.204, x + 0.149, 4.284, 0.212, stone)
    box(x - 0.117, 2.26, 0.16, x + 0.117, 2.8, 0.33, bronze)
    box(x - 0.092, 2.29, 0.328, x + 0.092, 2.771, 0.368, 0xe35d5c)
    lettering(f, num, x, 2.04, 0.187, 0.54, 0.108, bronze, 1, 0)
    const lamp = x + side * 0.505
    box(lamp - 0.103, 3.48, -0.02, lamp + 0.103, 3.62, 0.26, steel)
  }
  box(2.74, 3.66, -0.42, 7.82, 4.41, 0.135, stone)
  box(3.37, 3.65, 0.004, 7.08, 4.487, 0.174, stone)
  lettering(f, 'ENGINE 261', 5.54, 4.126, 0.207, 2, 0.191, bronze, 1.13, 0)
  lettering(f, 'HOOK & LADDER 116', 5.54, 3.805, 0.207, 3.01, 0.196, bronze, 1.13, 0)
}

function facade(f) {
  const { length: w, box } = f
  // Leave the backing wall out of the door and sash apertures.
  for (const [l, r] of [[0, 2.06], [8.5, w]]) {
    box(l, -1, -0.38, r, 1.02, 0.064, granite)
    box(l, 1.02, -0.38, r, 4.41, 0, brick)
  }
  box(0, 4.41, -0.37, w, 5.52, 0, brick)
  function courses(l, bottom, r, top) {
    // Carry the same bond through the narrow piers. Keep the courses off the reveals.
    const joint = (x, y, u, v) => f.face([[x, y, 0.008], [u, y, 0.008], [u, v, 0.008], [x, v, 0.008]], 0x9d5848)
    for (let i = Math.ceil(bottom / 0.076); i * 0.076 < top - 0.012; i++) {
      const y = i * 0.076
      joint(l, y, r, y + 0.01)
      for (let x = i % 2 * 0.112; x < r - 0.011; x += 0.224) {
        if (x > l) joint(x, y + 0.01, x + 0.01, Math.min(y + 0.076, top))
      }
    }
  }
  courses(0, 1.02, 2.04, 4.41)
  courses(8.52, 1.02, w, 4.41)
  courses(0, 4.41, w, 5.52)
  courses(0, 7.68, w, 8.78)
  let edge = 0
  for (let i = 0; i < 5; i++) {
    const x = 2.44 + 1.405 * i
    box(edge, 5.52, -0.37, x - 0.43, 7.68, 0, brick)
    courses(edge, 5.52, x - 0.43, 7.68)
    sash(f, x, i)
    edge = x + 0.43
  }
  courses(edge, 5.52, w, 7.68)
  box(edge, 5.52, -0.37, w, 7.68, 0, brick)
  box(0, 7.68, -0.4, w, 8.78, 0, brick)
  for (const x of [0.64, 1.45, 9.11, 9.94]) box(x - 0.1, 7.91, -0.01, x + 0.1, 8.12, 0.018, stone)
  box(0, 8.78, -0.409, w, 9.47, 0.043, stone)
  for (const x of [0, w - 1.69]) {
    box(x, 9.47, -0.448, x + 1.69, 9.8, 0.046, stone)
    box(x + 0.16, 9.8, -0.442, x + 1.53, 9.97, 0.042, stone)
  }
  entrance(f)
  // Memorial tablet, alarm fixtures and the two fine vertical conduits.
  box(9, 2.46, 0, 9.84, 3.52, 0.082, bronze)
  box(9.048, 2.51, 0.081, 9.792, 3.47, 0.095, 0x534d43)
  box(9.23, 1.76, 0, 9.64, 2.13, 0.069, bronze)
  box(0.71, 1.83, 0.005, 1.3, 2.32, 0.041, stone)
  for (const x of [0.8, 1.61]) box(x, 1.56, 0, x + 0.022, 6.14, 0.04, 0x9a9281)
  box(1.56, 6, -0.04, 1.69, 6.28, 0.14, steel)
  box(5.15, 4.89, 0, 5.39, 5.11, 0.15, steel)
  box(5.2, 4.96, 0.144, 5.34, 5.07, 0.329, black)
}

export function draw(batch, { ring, fit }) {
  const f = rowFrame(batch, ring[0], ring[1], -0.68)
  facade(f)
  for (let i = 1; i < ring.length; i++) {
    const side = rowFrame(batch, ring[i], ring[(i + 1) % ring.length], -0.68)
    side.box(0, -1, -0.19, side.length, 9.62, 0, 0x824133)
    side.box(0, 9.62, -0.206, side.length, 9.76, 0.008, 0x8d6b58)
    if (i === ring.length - 1) {
      const end = side.length
      side.box(end - 1.45, 5.35, 0, end - 0.6, 7.6, 0.027, 0x452e29)
      side.box(end - 1.43, 5.55, 0.026, end - 0.71, 6, 0.38, steel)
      side.box(end - 1.8, 7.7, -0.02, end, 7.92, 0.038, stone)
    }
  }
  // Interpolate strip ends along each mapped wall, including the right-hand jog.
  const edge = (d, l, r, y) => [[l, y, -d], [r, y, -d]]
  let last
  for (const [d, l, r, y] of fit.sections) {
    const strip = edge(d, l, r, y)
    if (last) f.face([last[0], last[1], strip[1], strip[0]], 0x817972, 5)
    last = strip
  }
  for (const [x, d, w, depth, top] of [[0.35, 14.77, 1.44, 0.91, 11.32], [7.22, 19.14, 1.04, 3.46, 10.16]]) {
    f.box(x, 8.85, -d - depth, x + w, top - 0.113, -d, steel)
    f.box(x - 0.041, top - 0.113, -d - depth - 0.041, x + w + 0.041, top, -d + 0.041, 0xbdb7ac)
  }
}
