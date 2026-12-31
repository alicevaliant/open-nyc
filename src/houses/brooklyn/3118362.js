import { panel } from '../../kit/panel.js'
import { trimBands } from '../../kit/trim.js'
import { rowFrame } from '../../row-frame.js'
import { lettering } from '../../lettering.js'

// Entrance occupies the short southwest return, not the long street wall.
const brick = 0x8d4936, mortar = 0xa36851, metal = 0x412f2d, cap = 0x362d2c
const glass = 0x24302f, enamel = 0xf2e7d4, shadow = 0x472c24, steel = 0x383738

// The seams run down and in, from the outer lip to the dark soffit.
function slopingHead(f) {
  const { face } = f
  const breaks = [1, 1.5, 2.05, 2.63, 3.2, 3.76, 4.35]
  const edge = (x, inset) => [[x, 2.25, -0.356 - inset], [x, 2.75, -0.116 - inset]]
  const [a, b] = edge(1, 0.025), [c, d] = edge(4.35, 0.025)
  face([a, c, d, b], metal)
  for (let i = 1; i < breaks.length; i++) {
    const left = breaks[i - 1] + 0.009, right = breaks[i] - 0.009
    const [l, h] = edge(left, 0), [r, t] = edge(right, 0)
    face([l, r, t, h], 0x784330, 0, 0.88)
    face([h, l, ...edge(left, 0.025)], shadow)
    face([t, r, ...edge(right, 0.025)], shadow)
  }
  trimBands(f, 1, 4.35, [
    [2.75, 2.78, 0, -0.67, -0.022, metal],
    [2.2, 2.25, 0, -0.67, -0.344, cap],
  ])
}

function brickJambs({ box, face }) {
  for (const side of [1, -1]) {
    const x = side === 1 ? 1 : 4.35
    const plane = x + 0.005 * side
    for (let j = 0; j < 35; j++) {
      const y = 4.37 * j / 55
      for (let d = -0.11 * (j % 2); d < 0.54; d += 0.22) {
        const a = -Math.max(0, d), b = -Math.min(0.54, d + 0.207)
        face([[plane, y, a], [plane, y, b], [plane, y + 0.069, b], [plane, y + 0.069, a]], brick, 0, 0.78)
      }
    }
    const left = side === 1 ? x : x - 0.04
    box(left, 0, -0.62, left + 0.04, 2.2, -0.525, cap)
  }
}

function door(f, left, right, a, b) {
  // Both infill panels sit behind the stiles, the enamel deeper than the glass.
  for (const [l, r] of [[left, a], [b, right]]) f.box(l, 0.024, -0.62, r, 2.18, -0.536, enamel)
  trimBands(f, a, b, [
    [0.024, 0.217, 0, -0.62, -0.536, enamel],
    [1.066, 1.19, 0, -0.62, -0.536, enamel],
    [2.02, 2.18, 0, -0.62, -0.536, enamel],
  ])
  panel(f, a, 0.217, b, 1.066, -0.582, enamel, 0, 0.95)
  panel(f, a, 1.19, b, 2.02, -0.561, glass, 9.375)
}

function vestibule(f) {
  const { box, face } = f
  box(1, -0.3, -0.7, 4.35, 0.015, 0.095, 0xb6a192)
  brickJambs(f)
  slopingHead(f)
  box(1, 0, -0.65, 4.35, 2.21, -0.614, steel)
  for (const [left, a, b, right] of [[1.11, 1.17, 1.705, 1.765], [3.62, 3.74, 4.18, 4.24]]) {
    panel(f, a, 0.172, b, 2.13, -0.594, glass, 9.25)
    for (const [l, r] of [[left, a], [b, right]]) box(l, 0.015, -0.62, r, 2.194, -0.548, enamel)
    trimBands(f, a, b, [
      [0.015, 0.172, 0, -0.62, -0.55, enamel],
      [2.13, 2.194, 0, -0.62, -0.55, enamel],
    ])
  }
  door(f, 1.765, 2.687, 2.028, 2.588)
  door(f, 2.698, 3.62, 2.88, 3.48)
  for (const a of [2.592, 2.758]) {
    for (const y of [0.816, 1.11]) box(a, y, -0.6, a + 0.035, y + 0.035, -0.438, steel)
    box(a, 0.816, -0.462, a + 0.035, 1.145, -0.427, steel)
  }
  lettering(f, '1305', 1.395, 1.864, -0.541, 0.37, 0.126, enamel)
  face([[1.18, 1.36, -0.56], [1.64, 1.59, -0.56], [1.49, 1.17, -0.56]], 0x138abb)
  face([[1.49, 1.17, -0.56], [1.727, 1.024, -0.56], [1.39, 0.69, -0.56]], 0x168cc0)
  face([[3.74, 1.225, -0.55], [4.22, 1.45, -0.55], [4.03, 0.99, -0.55]], 0x148aba)
}

// Each turn of the blue ribbon is a triangle meeting its neighbour at a point.
function ribbon({ face }) {
  const points = [
    [4.36, 1.13], [4.36, 0.62], [4.64, 0.61], [5, 0.475], [5, 0.87], [5, 1.27],
    [5.34, 1.09], [5.68, 0.87], [5.64, 1.41], [5.91, 1.75], [6.14, 1.36],
    [6.41, 1.02], [6.69, 1.48], [7.14, 1.55], [6.96, 1.91], [7.54, 2.04],
    [7.24, 2.43], [6.86, 2.71], [7.28, 2.96], [7.32, 3.35], [7.75, 3.18],
  ]
  for (let i = 0; i < points.length - 1; i += 2) {
    face(points.slice(i, i + 3).map(([x, y]) => [x, y, 0.026]), i % 4 ? 0x119aca : 0x0b89bb)
  }
  face([[0.36, 1.83, 0.026], [0.43, 1.23, 0.026], [0.98, 1.59, 0.026]], 0x129bcc)
  face([[0.43, 1.23, 0.026], [0.34, 0.72, 0.026], [0, 0.91, 0.026]], 0x1386bd)
  face([[1.01, 1.59, 0], [1.01, 1.35, -0.51], [1.01, 0.95, -0.21]], 0x138abc)
}

function front(f) {
  const { box, face, length } = f
  for (const [l, r, low] of [[0, 1, 0], [4.35, length, 0], [1, 4.35, 35]]) {
    box(l, low ? 2.78 : -0.5, -0.67, r, 4.37, 0, mortar)
    for (let j = low; j < 55; j++) {
      const y = 4.37 * j / 55
      for (let x = -0.11 * (j % 2); x < r; x += 0.22) {
        if (x + 0.207 <= l) continue
        const a = Math.max(l, x), b = Math.min(x + 0.207, r)
        if (b - a < 0.002) continue
        const tint = [brick, 0x944c37, 0x804334, 0x98523c][Math.floor(x * 53 + j * 29) % 4]
        face([[a, y, 0.009], [b, y, 0.009], [b, y + 0.069, 0.009], [a, y + 0.069, 0.009]], tint)
      }
    }
  }
  for (const x of [1.67, 4.18, 6.63]) {
    box(x - 0.116, 3.65, 0, x + 0.116, 3.86, 0.093, metal)
    box(x - 0.108, 3.68, 0.085, x + 0.108, 3.848, 0.164, steel)
    box(x - 0.083, 3.651, 0.09, x + 0.083, 3.687, 0.148, 0xc4b19a)
  }
  box(5.34, 3.67, 0, 5.46, 3.88, 0.034, metal)
  box(4.66, 1.526, 0, 4.87, 1.744, 0.032, cap)
  box(4.685, 0.32, 0, 5.081, 0.53, 0.02, 0xcdb59d)
  lettering(f, '1982', 4.856, 0.369, 0.033, 0.262, 0.091, 0x785f54, 0.8, 0)
  for (const [x, y, z, color] of [[4.207, 3.031, 0.032, shadow], [4.18, 3.058, 0.069, enamel]]) {
    lettering(f, 'Brooklyn Public Library', x, y, z, 4.595, 0.241, color, 1.11, 0)
  }
  vestibule(f)
  ribbon(f)
}

export function draw(batch, { ring }) {
  const f = rowFrame(batch, ring[0], ring[1], -2)
  front(f)
  for (let i = 0; i < ring.length; i++) {
    const wall = rowFrame(batch, ring[i], ring[(i + 1) % ring.length], -2)
    const { length: w, box } = wall
    if (i) {
      box(0, -0.5, -0.22, w, 4.37, 0, brick)
      for (let j = 0; j < 55; j++) {
        const y = j * 4.37 / 55
        wall.face([[0, y, 0.009], [w, y, 0.009], [w, y + 0.01, 0.009], [0, y + 0.01, 0.009]], mortar)
      }
    }
    box(0, 4.347, -0.25, w, 4.393, 0.026, cap)
  }
  // A shallow parapet around a single deck. Fan from the reentrant corner.
  const deck = [[0, 3.96, 0], [f.length, 3.96, 0], [7.995, 3.96, -19.482],
    [-12.264, 3.96, -27.943], [-23.131, 3.96, -2.794], [-2.872, 3.96, 5.666]]
  for (let i = 2; i < deck.length; i++) f.face([deck[0], deck[i - 1], deck[i]], 0x8a8176, 5)
}
