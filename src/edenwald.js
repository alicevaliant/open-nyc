import { rowFrame } from './row-frame.js'
import { lettering } from './lettering.js'

const stone = 0xb19880, rim = 0x645c58, sill = 0x8d7665
const gate = 0x272329, frame = 0x373138, glass = 0x233039, steel = 0x918981
const greens = [0x52796b, 0x476b60, 0x5c8270, 0x487465, 0x54725f, 0x577979]

function panel({ face }, l, y, r, h, z, color, kind = 0) {
  face([[l, y, z], [r, y, z], [r, h, z], [l, h, z]], color, kind)
}

// A single green panel fits between each pair of exposed aggregate piers.
// Only the two photographed elevations get individual tile faces.
function tile(f, l, r, top, detailed) {
  panel(f, l, 0.126, r, top, -0.122, 0x899983)
  for (let i = 0; i < 38; i++) {
    const y = 0.126 + i * 0.078
    if (top - y < 0.013) break
    if (!detailed) {
      panel(f, l, y + 0.005, r, Math.min(top, y + 0.073), -0.109, greens[i % 6])
      continue
    }
    for (let j = 0; j < 14; j++) {
      const a = l + (j - (i % 2) / 2) * 0.228
      const x = Math.max(l, a) + 0.005, end = Math.min(r, a + 0.223)
      if (end - x < 0.008) continue
      panel(f, x, y + 0.005, end, Math.min(y + 0.073, top), -0.109, greens[(7 * i + 5 * j + i * j) % 6])
    }
  }
}

function windowBand(f, l, r, y) {
  const h = 3.032
  panel(f, l, y, r, h, -0.166, glass, y > 2 ? 9.365 : 9.258)
  for (const t of [y, h]) f.box(l, t - 0.035, -0.18, r, t + 0.025, -0.063, frame)
  for (let j = 0; j <= 3; j++) {
    const x = l + ((r - l) * j) / 3
    f.box(x - 0.028, y, -0.174, x + 0.028, h, -0.071, frame)
  }
  if (y < 2) f.box(l, 1.783, -0.16, r, 1.842, -0.075, frame)
}

function grille(f, l, r, bottom, h, d, n) {
  const { box } = f
  for (const y of [bottom, h]) box(l, y - 0.026, d - 0.036, r, y + 0.026, d, gate)
  for (let j = 0; j <= n; j++) {
    const x = l + ((r - l) * j) / n, b = j === 0 || j === n ? 0.028 : 0.011
    box(x - b, bottom, d - 0.03, x + b, h, d + 0.007, gate)
  }
}

function entry(f, x) {
  const { box } = f
  panel(f, x - 1.28, 0, x + 1.28, 3.05, -0.154, glass, 9.245)
  grille(f, x - 1.23, x + 1.23, 2.12, 2.91, -0.048, 20)
  for (const t of [-1.235, -0.89, 0, 0.89, 1.235]) box(x + t - 0.043, 0, -0.16, x + t + 0.043, 2.111, -0.076, gate)
  for (const [y, h] of [[0, 0.154], [0.906, 1.084], [2.05, 2.136]]) box(x - 1.253, y, -0.147, x + 1.253, h, -0.073, gate)
  for (const side of [-1, 1]) {
    const u = x + side * 0.081, t = x + side * 1.841
    box(u - 0.011, 1.123, -0.096, u + 0.011, 1.328, -0.009, steel)
    grille(f, t - 0.596, t + 0.596, 0.069, 2.09, 0.142, 10)
    box(t - 0.59, 0.939, 0.098, t + 0.59, 1.037, 0.134, gate)
  }
  // Opening times on the left leaf, without transcribing the temporary notice.
  panel(f, x - 0.714, 1.172, x - 0.26, 1.936, -0.115, 0xd6d6ba)
  for (let j = 0; j < 7; j++) {
    const y = 1.231 + j * 0.088
    panel(f, x - 0.662, y, x - 0.361, y + 0.023, -0.103, 0x6c685e)
  }
  box(x + 2.614, 1.106, -0.134, x + 3.113, 1.846, -0.028, gate)
  panel(f, x + 2.669, 1.19, x + 3.054, 1.569, -0.021, 0xd7dacd)
  lettering(f, 'EDENWALD', x + 2.86, 1.678, -0.017, 0.423, 0.055, 0xfffce5, 1, 0)
}

function elevation(f, count, side) {
  const { box, length } = f, span = length / count
  box(0, -0.56, -0.277, length, 0.126, -0.043, sill)
  box(0, 3.035, -0.233, length, 4.112, 0.023, stone)
  box(0, 3.04, 0.023, length, 3.624, 0.049, 0x9b836e)
  box(0, 4.112, -0.291, length, 4.262, 0.047, rim)
  for (let j = 0; j <= count; j++) {
    const x = j * span
    box(Math.max(-0.006, x - 0.195), -0.559, -0.219, Math.min(length + 0.006, x + 0.195), 3.04, 0.008, stone)
    if (j === count) break
    if (side === 'front' && j === 3) {
      entry(f, x + span / 2)
      continue
    }
    const l = x + 0.19, r = x + span - 0.19
    const y = side === 'front' ? (j % 2 ? 1.208 : 3.045) : 2.381
    tile(f, l, r, y, (side === 'front' && j < 6) || (side === 'west' && j >= 6))
    if (y < 3) windowBand(f, l, r, y)
  }
  if (side === 'front' || side === 'west') {
    const x = side === 'front' ? 10.071 : length - 3.34
    lettering(f, 'THE NEW YORK PUBLIC LIBRARY', x, 3.177, 0.073, 5.788, 0.277, 0x534b44, 1, 0)
  }
}

function banner(f) {
  const { box, face } = f
  for (const y of [2.491, 4.282]) box(2.862, y, -0.03, 2.917, y + 0.047, 1.406, steel)
  box(2.858, 2.484, 0.155, 2.919, 4.337, 0.216, steel)
  face([[2.888, 2.54, 0.31], [2.888, 2.54, 1.361], [2.888, 4.232, 1.361], [2.888, 4.232, 0.31]], 0xb74c44)
  for (const sign of [-1, 1]) {
    const blade = { face: (p, c) => face(p.map(([x, y, z]) => [2.888 + sign * z, y, 0.835 - sign * x]), c) }
    lettering(blade, 'LIBRARY', 0, 2.661, 0.008, 0.853, 0.159, 0xffefd8)
  }
}

export function draw(m, { ring: [a, d, c, b] }) {
  const front = rowFrame(m, a, d, -0.68)
  elevation(front, 10, 'front')
  elevation(rowFrame(m, b, a, -0.68), 8, 'west')
  elevation(rowFrame(m, c, b, -0.68), 10, 'back')
  elevation(rowFrame(m, d, c, -0.68), 8, 'east')
  const { box, face, length: w } = front
  banner(front)
  for (const [x, color] of [[5.729, 0x807361], [8.193, 0xbf7148], [14.326, 0x89755e]]) {
    box(x - 0.127, 2.701, -0.114, x + 0.127, 3.028, 0.169, color)
    box(x - 0.102, 2.73, 0.169, x + 0.102, 2.942, 0.194, 0xdcbf91)
  }
  // Follow the mapped 34 cm shear. Only the envelopes of the three
  // high patches are measured, not the equipment inside them.
  face([[0, 4.091, 0], [w, 4.091, 0], [w - 0.343, 4.091, -24.058], [-0.343, 4.091, -24.058]], 0x86847e)
  for (const [x, z, width, depth, height] of [[10.66, 13.13, 2.11, 2.69, 4.792], [12.747, 2.36, 1.023, 0.739, 4.775], [24.633, 18.104, 1.62, 5.621, 4.93]]) {
    box(x, 4.062, -z - depth, x + width, height, -z, rim)
    box(x - 0.027, height - 0.049, -z - depth - 0.027, x + width + 0.027, height + 0.011, -z + 0.027, 0xaca69d)
  }
}
