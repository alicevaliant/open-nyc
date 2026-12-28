import { TILE } from './geo.js'
import { lettering } from './lettering.js'
import { rowFrame } from './row-frame.js'
import { storefront } from './shop-kit.js'

// Only the southwest pair at Christopher and Seventh. These are the MTA
// inventory points, not the centres of the physical stairwells.
export function sheridanStair({ x, z }) {
  return (
    (Math.abs(x - 61.113) < 0.1 && Math.abs(z + 2176.816) < 0.1) ||
    (Math.abs(x - 68.985) < 0.1 && Math.abs(z + 2170.514) < 0.1)
  )
}

const iron = 0x10524b,
  edge = 0x277264,
  shadow = 0x123532
const black = 0x101419,
  white = 0xfffaf2

// Turn the lamp profile around the street-side corner posts. Light the
// lower hemisphere only, beneath the equatorial band and green dome.
function globe({ face }, x, z) {
  let prev
  for (const [h, r, color, kind] of [
    [1.18, 0.081],
    [1.25, 0.055, edge],
    [2.21, 0.055, iron],
    [2.24, 0.094, edge],
    [2.33, 0.114, iron],
    [2.36, 0.09, shadow],
    [2.42, 0.16, 0xffdc98, 9],
    [2.51, 0.19, 0xffefcc, 9],
    [2.52, 0.201, shadow],
    [2.55, 0.201, iron],
    [2.56, 0.19, shadow],
    [2.65, 0.163, 0x14894e],
    [2.72, 0.087, 0x21995b],
  ]) {
    const next = Array.from({ length: 10 }, (_, i) => {
      const a = (i * Math.PI) / 5
      return [x + Math.cos(a) * r, h, z + Math.sin(a) * r]
    })
    if (prev)
      for (let i = 0; i < 10; i++) {
        const j = (i + 1) % 10
        face(
          [prev[i], next[i], next[j], prev[j]],
          color,
          kind,
          0.96 - 0.16 * Math.cos((i * Math.PI) / 5),
        )
      }
    prev = next
  }
  for (let i = 0; i < 10; i++) face([prev[i], [x, 2.74, z], prev[(i + 1) % 10]], 0x359c63)
}

function board({ box }, sign) {
  box(-0.91, 0, -0.091, 0.91, 0.18, 0.085, shadow)
  box(-0.91, 0.18, -0.074, 0.91, 0.256, 0.084, edge)
  box(-0.91, 0.256, -0.045, 0.91, 1.085, 0.032, iron)
  box(-0.818, 0.27, 0.03, 0.818, 1.072, 0.068, black)
  box(-0.91, 1.085, -0.073, 0.91, 1.18, 0.088, edge)
  // Keep the twin landscape screens dark; no advertising.
  box(-0.71, 1.17, -0.14, 0.71, 1.96, 0.022, black)
  sign.panel(0, 1.23, 0.028, 1.31, 0.665, 0x11191f, 0, 0, 0x34434a)
  sign.panel(0, 1.016, 0.073, 1.55, 0.008, white)
  sign.word('CHRISTOPHER STREET -', 0, 0.863, 0.074, 1.53, 0.123, white)
  sign.word('STONEWALL STATION', -0.078, 0.714, 0.074, 1.374, 0.123, white)
  sign.word('DOWNTOWN', -0.482, 0.612, 0.074, 0.566, 0.075, white)
  sign.disc(-0.617, 0.447, 0.074, 0.14, 0xeb2836)
  sign.word('1', -0.617, 0.361, 0.08, 0.084, 0.175, white)
}

function frame(m, x, z, u, v) {
  const a = [(x * 4096) / TILE, (z * 4096) / TILE]
  return rowFrame(m, a, [a[0] + v, a[1] - u], -0.68)
}

// Local +z faces out from the station board; the steps descend toward it.
function flight(m, x, z, angle, street) {
  const u = Math.sin(angle),
    v = Math.cos(angle)
  const f = frame(m, x, z, u, v)
  const { box, face } = f
  board(f, storefront(m, x, z, u, v))
  for (const side of [-1, 1]) {
    const p = side * 0.905
    box(p - 0.108, 0, -5.7, p + 0.108, 0.145, 0.084, shadow)
    box(p - 0.078, 0.145, -5.7, p + 0.078, 0.305, 0.073, iron)
    box(p - 0.09, 0.305, -5.7, p + 0.09, 0.334, 0.082, edge)
    box(p - 0.07, 1.065, -5.7, p + 0.07, 1.146, 0.075, iron)
    box(p - 0.086, 1.146, -5.7, p + 0.086, 1.177, 0.081, edge)
    for (let i = 0; i <= 36; i++) {
      const d = (-5.61 * i) / 36
      if (i % 12 === 0) {
        box(p - 0.075, 0.13, d - 0.075, p + 0.075, 1.177, d + 0.075, iron)
        box(p - 0.095, 1.177, d - 0.095, p + 0.095, 1.208, d + 0.095, edge)
        if (street === side && (i === 0 || i === 36)) globe(f, p, d)
      } else {
        box(p - 0.017, 0.33, d - 0.017, p + 0.017, 1.07, d + 0.017, iron)
        face(
          [
            [p, 1.177, d - 0.032],
            [p, 1.177, d + 0.032],
            [p, 1.225, d],
          ],
          edge,
        )
      }
    }
  }
  // Like 14th Street, keep the stair solid over the walk mesh and compress
  // the fall into the dark landing behind the board.
  box(-0.8, 0, -5.7, 0.8, 0.181, -5.5, 0x8f8c80)
  for (let i = 0; i < 10; i++) {
    const d = -5.5 + 0.33 * i,
      y = 0.163 - i * 0.016
    const stone = 0x777878 - i * 0x0a0a09
    box(-0.8, 0, d, 0.8, y, d + 0.33, stone)
    box(-0.8, y, d + 0.29, 0.8, y + 0.004, d + 0.33, i ? stone + 0x262627 : 0xf5bf47)
  }
  box(-0.8, 0, -2.2, 0.8, 0.012, -0.085, black)
}

function hess(m) {
  // The mosaic reads facing the doorway, with the tip toward the street.
  const { face } = frame(m, 70.99, -2176.75, 0.8, -0.6)
  function triangle(r, h, color) {
    const a = [-r, h, -0.63 * r],
      b = [r, h, -0.63 * r]
    face([a, b, [0, h, 1.26 * r]], color)
  }
  triangle(0.416, 0.005, 0x807f78)
  triangle(0.337, 0.008, 0xe9dfcb)
  triangle(0.328, 0.011, black)
  triangle(0.307, 0.014, 0xe2d3ae)
  const inlay = {
    face: (points) =>
      face(
        points.map(([x, y]) => [x, 0.017, -y]),
        black,
      ),
  }
  const lines = [
    'PROPERTY OF THE',
    'HESS ESTATE',
    'WHICH HAS NEVER',
    'BEEN DEDICATED',
    'FOR PUBLIC',
    'PURPOSES',
  ]
  for (const [i, text] of lines.entries()) {
    const width = Math.min(0.034 * text.length, 0.485 - i * 0.055)
    lettering(inlay, text, 0, 0.116 - i * 0.056, 0, width, 0.038, black)
  }
  face(
    [
      [-0.066, 0.017, 0.204],
      [0.066, 0.017, 0.204],
      [0, 0.017, 0.33],
    ],
    black,
  )
}

export function sheridan(m) {
  flight(m, 68.99, -2177.55, Math.atan2(5, -1), 1)
  flight(m, 71.85, -2174.73, Math.atan2(5, -13), -1)
  hess(m)
}

// Keep the doorway out of the clickable subway mesh. The short chamfer of
// BIN 1010202 runs from (155, -4809) to (156, -4805) on the tile grid.
export function sheridanDoor(m) {
  const unit = TILE / 4096,
    length = Math.sqrt(17)
  const { panel, word } = storefront(m, 155.5 * unit, -4807 * unit, 4 / length, -1 / length)
  const red = 0xa33630,
    trim = 0xe7c9a1
  panel(0, 0, 0.04, 1.86, 4.4, 0x782627, 0.04)
  panel(0, 0, 0.26, 1.16, 0.05, 0xcfb697, 0.26)
  panel(0, 0.05, 0.073, 1.18, 2.21, black, 0.04)
  panel(0, 0.14, 0.079, 0.85, 2.025, 0x283239, 0, 0, 0x546068)
  for (let i = 0; i < 11; i++) panel(0, 0.24 + i * 0.17, 0.084, 0.85, 0.016, 0x23262a)
  panel(-0.475, 0.84, 0.135, 0.033, 0.32, 0xb9a583, 0.064)
  for (const side of [-1, 1]) {
    const a = 0.755 * side
    panel(a, 0, 0.173, 0.34, 4.39, trim, 0.165)
    panel(a, 0.06, 0.18, 0.303, 4.33, red, 0.009)
  }
  panel(0, 2.235, 0.082, 0.3, 0.11, 0xc09062, 0.044)
  word('110', 0, 2.245, 0.088, 0.213, 0.09, black)
  for (const h of [2.4, 3.14]) {
    panel(0, h, 0.27, 0.87, 0.66, 0xc4bcae, 0.24)
    panel(0, h + 0.065, 0.276, 0.755, 0.515, 0x292c32)
    for (let i = 0; i < 8; i++) panel(0, h + 0.1 + i * 0.063, 0.283, 0.75, 0.012, 0x74736f)
    for (const a of [-0.2, 0, 0.2]) panel(a, h + 0.06, 0.289, 0.011, 0.53, 0xa19f98)
  }
}
