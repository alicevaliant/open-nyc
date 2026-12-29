import { rowFrame } from './row-frame.js'
import { lettering } from './lettering.js'

// Long Island City. Distances run rightward along 21st Street. Positive
// z comes out towards the viewer; the door lies behind the window wall.
const mortar = 0xc2aa89, brick = 0xdac098, frame = 0x514644, steel = 0x88786d
const sill = 0xb2a08a, glass = 0x485657, dark = 0x352f2c, shadow = 0x643d32
const copper = [0xb9674c, 0xb86446, 0xbe6c50, 0xc57254]

function panel({ face }, l, y, r, h, z, color, kind = 0) {
  face([[l, y, z], [r, y, z], [r, h, z], [l, h, z]], color, kind)
}

function courses(f, l, y, r, h, z) {
  panel(f, l, y, r, h, z, mortar)
  for (let i = 0; y + i * 0.08 < h - 0.015; i++) {
    const t = y + i * 0.08
    panel(f, l, t + 0.006, r, Math.min(h, t + 0.074), z + 0.012, brick)
  }
}

function windowWall(f, l, r, upper, n) {
  const { box } = f, y = upper ? 5.373 : 0.431, h = upper ? 7.603 : 3.201
  const step = (r - l) / n
  box(l, y - 0.164, 0.074, r, y, 0.321, sill)
  for (let i = 0; i < n; i++) {
    const a = l + i * step
    panel(f, a, y, a + step, h, 0.178, glass, i % 3 === 1 ? 9.372 : 9.256)
    if (upper) panel(f, a, y, a + step, y + 0.469, 0.192, 0x474444)
  }
  for (let i = 0; i <= n; i++) {
    const x = l + i * step
    box(x - 0.037, y, 0.164, x + 0.037, h, 0.257, frame)
  }
  for (const t of [y, h - 0.533, h]) box(l, t - 0.038, 0.159, r, t + 0.038, 0.271, frame)
  if (upper) box(l, y + 0.416, 0.161, r, y + 0.492, 0.266, steel)
}

function ribbon(f, l, r, n) {
  const { box } = f
  courses(f, l, 3.323, r, 5.209, 0.239)
  box(l, 3.199, 0.094, r, 3.325, 0.291, sill)
  windowWall(f, l, r, true, n)
  box(l, 7.608, -0.127, r, 9.202, 0.285, steel)
  for (const y of [7.642, 8.631, 8.752, 9.161]) panel(f, l, y, r, y + 0.023, 0.301, frame)
  for (let i = 1; i < n; i++) {
    const x = l + ((r - l) * i) / n
    panel(f, x - 0.01, 7.642, x + 0.01, 9.15, 0.302, frame)
  }
  box(l, 9.514, 0.091, r, 9.589, 0.175, sill)
  for (const x of [l + 0.108, r - 0.108]) box(x - 0.031, 9.201, 0.092, x + 0.031, 9.552, 0.174, sill)
}

function vestibule(f) {
  const { box } = f
  box(13.147, -0.176, -1.277, 17.297, 0.014, 0.636, steel)
  box(13.138, -0.298, 0.608, 17.321, 0.012, 0.708, sill)
  box(13.161, 3.103, -1.278, 17.304, 3.213, 0.258, frame)
  for (const x of [13.134, 17.284]) box(x - 0.079, 0, -1.205, x + 0.079, 3.127, 0.513, 0x897260)
  panel(f, 13.18, 0, 17.28, 3.115, -1.201, 0x765d4d)
  panel(f, 13.612, 0, 16.832, 2.913, -1.174, 0x202523, 9.232)
  for (const x of [13.613, 14.302, 15.222, 16.142, 16.831]) box(x - 0.041, 0, -1.179, x + 0.041, 2.933, -1.093, dark)
  for (const h of [0.062, 2.163, 2.911]) box(13.587, h - 0.053, -1.177, 16.857, h + 0.053, -1.08, dark)
  for (const x of [15.124, 15.32]) box(x - 0.014, 0.853, -1.133, x + 0.014, 1.217, -0.988, sill)
  panel(f, 14.347, 2.351, 16.091, 2.761, -1.12, dark)
  panel(f, 16.294, 1.104, 16.659, 1.63, -1.125, 0xc4ad40)
  for (const x of [15.124, 15.32]) {
    for (const y of [0.866, 1.202]) box(x - 0.05, y, -1.145, x + 0.05, y + 0.026, -0.99, 0xbcb8a8)
  }
  box(17.303, 1.117, 0.614, 17.505, 1.358, 0.666, dark)
}

// Suggest lines of incised type with broken strokes. The small marks are
// not a transcription of the installation or a reproduction of the text.
function sweep({ face }, x, y, radius, start, arc) {
  const count = Math.ceil(Math.abs(arc) * radius / 0.097)
  for (let i = 0; i < count; i++) {
    if (i % 6 === 3) continue
    const p = (t, d) => {
      const a = start + ((i + t) * arc) / count
      return [x + (radius + d) * Math.cos(a), y + (radius + d) * Math.sin(a), 0.646]
    }
    face([p(0, 0), p(0.77, 0), p(0.77, 0.049), p(0, 0.049)], shadow)
  }
}

function accent({ face }, x, y, color, leaf) {
  const at = (i, z) => {
    const a = (i * Math.PI) / 8, r = leaf ? 1 + 0.23 * Math.sin(5 * a) : 1
    return [x + r * Math.cos(a) * (leaf ? 0.168 : 0.104), y + r * Math.sin(a) * 0.108, z]
  }
  for (let i = 0; i < 16; i++) {
    face([at(i, 0.63), at(i + 1, 0.63), at(i + 1, 0.713), at(i, 0.713)], shadow)
    face([at(i, 0.713), at(i + 1, 0.713), [x, y, 0.783]], color, 0, 0.825 + 0.23 * Math.sin(i * Math.PI / 8))
  }
}

function portal(f) {
  const { box } = f
  for (const [l, r, high] of [[9.187, 13.182, false], [13.182, 17.284, true], [17.284, 21.292, false]]) {
    const y = high ? 7.638 : 0.506
    if (!high) box(l, -0.345, -0.064, r, y, 0.627, dark)
    box(l, y, -0.141, r, 10.252, 0.611, shadow)
    const edges = high ? [y, 8.921, 10.235] : [y, 1.835, 3.331, 4.892, 6.431, 7.645, 8.921, 10.235]
    for (let i = 1; i < edges.length; i++) {
      panel(f, l + 0.013, edges[i - 1] + 0.013, r - 0.013, edges[i] - 0.013, 0.632, copper[i % 4])
    }
    box(l, 10.252, -0.191, r, 10.348, 0.684, frame)
  }
  box(13.184, 7.57, 0.071, 17.282, 7.762, 0.644, sill)
  for (let j = 0; j < 5; j++) {
    sweep(f, 9.331, 9.049, 1.28 + 0.326 * j, -1.54, 1.31)
    sweep(f, 9.214, 6.005, 1.131 + 0.377 * j, -1.44, 1.254)
    sweep(f, 13.604, -1.03, 3.862 + 0.324 * j, 1.737, 0.935)
    sweep(f, 21.641, -0.333, 3.26 + 0.38 * j, 1.77, 0.845)
    sweep(f, 17.107, 6.914, 0.971 + 0.521 * j, -0.97, 0.964)
    accent(f, 17.596 + j * 0.385, 9.394 - j * 0.427, [0xbe8d56, 0x45888a, 0x474440, 0xd0a744, 0x993e32][j], false)
  }
  for (const [x, y] of [[10.058, 5.564], [10.556, 6.184], [11.887, 6.568]]) accent(f, x, y, 0xe5c451, true)
}

function blade(f) {
  const { box, face } = f
  for (const y of [3.468, 7.831]) box(28.676, y, 0.201, 28.762, y + 0.086, 1.774, frame)
  box(28.697, 3.613, 0.531, 28.745, 7.729, 1.653, 0x211f21)
  for (const sign of [-1, 1]) {
    const cloth = { face: (p, c) => face(p.map(([x, y, z]) => [28.721 + sign * z, 5.67 - x, 1.092 - sign * (y - 0.341)]), c) }
    lettering(cloth, 'LIBRARY', 0, 0, 0.036, 3.86, 0.682, 0xe4b14e)
  }
}

function facade(f) {
  const { box, length: w } = f
  // The right end is in the photo. The cropped left side borrows its rhythm.
  for (const [l, r, a, b] of [[0, 5.316, 0, 2.714], [24.732, w, 27.594, w]]) {
    box(l, 3.213, 0, r, 9.582, 0.233, mortar)
    courses(f, l, 3.213, r, 8.474, 0.24)
    box(l, 8.474, 0.214, r, 9.576, 0.261, sill)
    box(l, 9.533, -0.049, r, 9.636, 0.306, frame)
    box(a, -0.35, 0, b, 3.213, 0.222, dark)
    courses(f, a, 0.207, b, 3.214, 0.24)
    panel(f, a, 1.956, b, 2.113, 0.27, steel)
  }
  for (const [l, r, s, t] of [[2.714, 9.187, 5.316, 9.187], [21.292, 27.594, 21.292, 24.732]]) {
    windowWall(f, l, r, false, 6)
    box(l, -0.36, -0.058, r, 0.281, 0.213, frame)
    ribbon(f, s, t, 3)
  }
  windowWall(f, 13.182, 17.284, true, 3)
  courses(f, 13.182, 3.213, 17.284, 5.209, 0.249)
  vestibule(f)
  portal(f)
  blade(f)
  planting(f)
}

// Small clipped bushes mask the lower right-hand windows in the 2018 view.
function planting({ face, box }) {
  box(21.393, -0.304, 0.355, 30.111, 0.093, 1.326, frame)
  for (let i = 0; i < 14; i++) {
    const x = 21.796 + 0.604 * i, h = 0.789 + 0.094 * Math.sin(i * 8)
    const green = [0x43542c, 0x4d5e35, 0x425334, 0x505e2e][i % 4]
    const point = (j, r, y) => {
      const a = (j + 0.11 * i) * Math.PI / 4
      return [x + r * Math.cos(a), y, 0.853 + r * Math.sin(a)]
    }
    for (let j = 0; j < 8; j++) {
      face([point(j, 0.373, 0.04), point(j + 1, 0.373, 0.04), point(j + 1, 0.433, h), point(j, 0.433, h)], green, 0, 0.79 + 0.08 * (j % 3))
      face([point(j, 0.433, h), point(j + 1, 0.433, h), point(j + 1, 0.267, h + 0.161), point(j, 0.267, h + 0.161)], green, 0, 1.02)
      face([point(j, 0.267, h + 0.161), point(j + 1, 0.267, h + 0.161), [x, h + 0.206, 0.853]], green, 0, 1.163)
    }
  }
}

function roof({ box, face, length: w }) {
  face([[0, 8.761, 0], [w, 8.761, 0], [30.121, 8.761, -27.125], [0.156, 8.761, -26.718]], 0x89857d)
  // The raised rectangle is behind the orange portal, not another
  // continuous floor. Laser heights dip inside its high rim.
  box(9.696, 8.645, -19.596, 20.729, 12.926, -5.661, 0xa79884)
  for (const x of [9.696, 20.358]) box(x, 12.916, -19.596, x + 0.371, 13.255, -5.661, sill)
  for (const d of [5.661, 19.212]) box(9.956, 12.916, -d - 0.384, 20.42, 13.271, -d, sill)
  box(4.649, 8.728, -14.769, 7.704, 11.552, -11.619, steel)
  box(4.594, 11.534, -14.821, 7.77, 11.653, -11.591, sill)
  for (let i = 0; i < 8; i++) {
    const y = 9.142 + 0.236 * i
    box(4.877, y, -11.642, 7.482, y + 0.105, -11.583, frame)
  }
}

export function draw(m, { ring: [a, b, c, d] }) {
  const front = rowFrame(m, a, b, -0.68)
  for (const f of [rowFrame(m, b, c, -0.68), rowFrame(m, c, d, -0.68), rowFrame(m, d, a, -0.68)]) {
    const { box, length: w } = f
    box(0, -0.764, -0.243, w, 9.465, 0, mortar)
    box(0, 9.465, -0.71, w, 9.598, 0.035, sill)
    for (const y of [0.316, 3.209, 5.276, 8.427]) box(0, y, -0.072, w, y + 0.138, 0.041, sill)
  }
  front.box(0, -0.657, -1.361, front.length, 8.765, -1.277, frame)
  front.box(0, 8.653, -0.754, front.length, 9.205, 0.046, steel)
  for (const [l, r] of [[0, 5.316], [24.732, front.length]]) {
    front.box(l, 9.108, -0.859, r, 9.576, -0.037, sill)
  }
  for (const [l, r] of [[9.187, 9.596], [20.883, 21.292]]) {
    front.box(l, 8.597, -1.714, r, 10.303, -0.084, steel)
  }
  facade(front)
  roof(front)
}
