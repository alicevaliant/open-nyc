import { rowFrame } from './row-frame.js'

function panel({ face }, l, b, r, t, z, color, kind = 0) {
  face([[l, b, z], [r, b, z], [r, t, z], [l, t, z]], color, kind)
}

// Local cross-sections: the narrowing rear of the house rises, then drops
// sharply to the last four metres of frontage width. +z is streetward.
function shell({ face, length: w }) {
  const first = d => 20.51 - 0.074 * d
  const high = d => 23.6 - 0.068 * d
  const bottom = ([x, , z]) => [x, -1.32, z]
  function wall(a, b) {
    face([bottom(a), bottom(b), b, a], 0x986856)
  }
  let left = [0, 17.15, 0], right = [w, 17.15, 0]
  wall(left, right)
  function span(d, x, back, h) {
    const l = [0.0073 * d, h, -d], r = [x, h, -back]
    face([left, right, r, l], 0x605c5c, 5)
    wall(left, l)
    wall(right, r)
    left = l
    right = r
  }
  span(2, w, 2, first(2))
  span(8.71, 9.74, 8.71, first(8.71))
  span(8.85, 7.10, 8.85, first(8.85))
  span(15.54, 7.17, 15.54, first(15.54))
  function step(h) {
    const l = [left[0], h, left[2]], r = [right[0], h, right[2]]
    face([left, right, r, l], 0x946655)
    left = l
    right = r
  }
  step(high(15.54))
  span(15.77, 8.58, 15.77, high(15.77))
  span(23.06, 8.83, 23.06, high(23.06))
  span(23.17, 4.17, 23.17, high(23.17))
  step(16.8)
  span(28.75, 4.26, 28.84, 16.8)
  wall(left, right)
}

const limestone = 0xe2d7c4, white = 0xf5ebd3, shadow = 0x967f6a, ash = 0xb7a594,
  brick = 0xb66657, iron = 0x292731, oak = 0x6d3926, zinc = 0x487775, dark = 0x254853
const bays = [2.02, 4.94, 7.82]

function glazing(f, x, b, h, w, rows, color) {
  const l = x - w / 2, r = x + w / 2
  panel(f, l, b, r, h, 0.085, color, 9.375)
  for (let i = 0; i <= 4; i++) {
    const a = l + i * w / 4, s = i % 2 ? 0.016 : 0.045
    panel(f, a - s, b, a + s, h, 0.115, white)
  }
  for (let i = 0; i <= rows; i++) {
    const a = b + (h - b) * i / rows
    panel(f, l, a - 0.02, r, a + 0.02, 0.126, white)
  }
}

function ground(f) {
  const { box, face, length: w } = f
  // Keep the glazing in front of the buffered map copy on the other tile.
  box(0, -0.6, 0.01, w, 5.18, 0.04, shadow)
  const gaps = [[0, 1.07], [2.97, 3.99], [5.89, 6.81], [8.83, w]]
  for (const [l, r] of gaps) {
    box(l, -0.6, 0.03, r, 5.02, 0.24, limestone)
    for (let y = 0.58; y < 4.86; y += 0.375)
      panel(f, l, y, r, y + 0.028, 0.247, shadow)
  }
  for (const x of bays) {
    const door = x === bays[2], r = door ? 1.01 : 0.95, s = 3.2
    const p = (i, radius, z) => [x + radius * Math.cos(i * Math.PI / 24), s + radius * Math.sin(i * Math.PI / 24), z]
    const upright = i => [p(i, r, 0)[0], 4.99, 0.24]
    for (let i = 0; i < 24; i++) {
      const q = (j, z) => p(j, r, z)
      face([q(i, 0.24), q(i + 1, 0.24), upright(i + 1), upright(i)], limestone)
      face([q(i, 0.24), q(i + 1, 0.24), q(i + 1, 0.055), q(i, 0.055)], ash)
      face([p(0, 0, 0.085), q(i, 0.085), q(i + 1, 0.085)], door ? 0x33282a : 0x555448, door ? 0 : 9.375)
      for (const [inner, outer, z, tint] of [[r - 0.14, r, 0.13, ash], [r, r + 0.075, 0.26, white],
        [r - 0.25, r - 0.14, 0.115, door ? oak : white]])
        face([p(i, inner, z), p(i + 1, inner, z), p(i + 1, outer, z), p(i, outer, z)], tint)
      if (i > 1 && i < 23 && i % 3 === 0)
        face([p(i, r + 0.08, 0.254), p(i + 0.19, r + 0.08, 0.254), p(i + 0.19, r + 0.81, 0.254), p(i, r + 0.81, 0.254)], shadow)
      if (!door && i % 6 === 0) face([p(0, 0, 0.121), p(i, r - 0.2, 0.121), p(i + 0.48, r - 0.2, 0.121)], white)
    }
    for (const sign of [-1, 1]) {
      const a = x + sign * (r - 0.105)
      box(a - 0.105, 0, 0.05, a + 0.105, s, 0.16, ash)
    }
    if (door) {
      panel(f, x - r, 0.45, x + r, s, 0.068, oak)
      for (const a of [x - 0.41, x + 0.41]) {
        for (const [b, t] of [[0.73, 1.31], [1.47, 2.83]]) {
          box(a - 0.335, b, 0.06, a + 0.335, t, 0.093, 0x44231c)
          box(a - 0.285, b + 0.062, 0.092, a + 0.285, t - 0.062, 0.119, oak)
        }
      }
      box(x - 0.08, 1.47, 0.082, x - 0.035, 1.83, 0.17, 0xc3964e)
    } else {
      box(x - r, -0.5, 0.04, x + r, 1.29, 0.26, limestone)
      glazing(f, x, 1.34, s, 1.39, 4, 0x777669)
      box(x - 0.88, 1.22, 0.07, x + 0.88, 1.36, 0.31, white)
    }
    box(x - r + 0.13, s - 0.07, 0.05, x + r - 0.13, s + 0.055, 0.16, door ? oak : white)
    box(x - 0.215, 4.1, 0.24, x + 0.215, 4.9, 0.38, ash)
    for (let i = -2; i <= 2; i++) {
      const a = x + i * 0.118
      box(a - 0.05, 4.15 + Math.abs(i) * 0.07, 0.34, a + 0.05, 4.71 - Math.abs(i) * 0.035, 0.53 - Math.abs(i) * 0.038, white)
    }
  }
  for (const a of [6.3, 9.23]) {
    box(a - 0.13, 2.48, 0.24, a + 0.13, 3.12, 0.52, iron)
    box(a - 0.107, 2.55, 0.52, a + 0.107, 3.03, 0.54, 0xf6ce8a, 9.25)
    box(a - 0.18, 3.03, 0.25, a + 0.18, 3.1, 0.58, iron)
  }
}

function stoop({ box }) {
  for (let i = 0; i < 4; i++) box(6.54, -0.38, 0.14, 9.05, 0.62 - 0.155 * i, 1.04 + i * 0.29, limestone)
  for (const x of [6.22, 9.34]) {
    box(x - 0.26, -0.4, 0.22, x + 0.26, 0.78, 2.05, ash)
    box(x - 0.3, 1.42, 0.22, x + 0.3, 1.55, 2.1, limestone)
    for (let i = 0; i < 6; i++) box(x - 0.085, 0.77, 0.4 + i * 0.23, x + 0.085, 1.43, 0.52 + i * 0.23, limestone)
    box(x - 0.25, 0.69, 1.5, x + 0.25, 1.47, 2.04, limestone)
    for (const [y, h, r] of [[1.55, 1.64, 0.24], [1.64, 1.89, 0.13], [1.89, 2.12, 0.21], [2.12, 2.19, 0.28]])
      box(x - r, y, 1.76 - r, x + r, h, 1.76 + r, ash)
  }
  box(0.02, -0.45, 1.6, 5.99, 0.44, 2.01, ash)
  for (let i = 0; i <= 40; i++) box(0.06 + i * 0.146, 0.44, 1.82, 0.094 + i * 0.146, 1.49, 1.862, iron)
  for (const y of [0.55, 1.34, 1.46]) box(0.05, y, 1.79, 6.05, y + 0.044, 1.89, iron)
}

function orders(f) {
  const { box, length: w } = f
  box(0, 5.03, 0.014, w, 17.14, 0.047, shadow)
  for (const [l, r] of [[0, 1.38], [2.66, 4.3], [5.58, 7.18], [8.46, w]])
    box(l, 5.5, 0.04, r, 17.06, 0.196, brick)
  for (const x of bays) {
    for (const [a, b] of [[5.18, 5.86], [8.44, 10.36], [12.19, 14.55], [15.9, 17.06]])
      box(x - 0.64, a, 0.04, x + 0.64, b, 0.196, brick)
    for (const [b, h, rows] of [[5.86, 8.38, 5], [10.36, 12.14, 4], [14.55, 15.84, 3]]) {
      glazing(f, x, b, h, 1.12, rows, 0x637587)
      for (const a of [x - 0.68, x + 0.68]) {
        box(a - 0.105, b, 0.05, a + 0.105, h + 0.19, 0.29, limestone)
        box(a - 0.07, b, 0.29, a + 0.07, h + 0.21, 0.324, ash)
      }
      box(x - 0.85, b - 0.095, 0.062, x + 0.85, b + 0.028, 0.41, white)
      box(x - 0.78, h, 0.062, x + 0.78, h + 0.23, 0.335, limestone)
      box(x - 0.83, h + 0.22, 0.1, x + 0.83, h + 0.29, 0.41, white)
    }
    box(x - 0.58, 7.77, 0.11, x + 0.58, 7.87, 0.157, white)
    for (const [y, r, z, color] of [[8.74, 0.89, 0.37, ash], [9.05, 0.95, 0.49, shadow], [9.14, 1.05, 0.57, limestone]])
      box(x - r, y, 0.18, x + r, y + 0.115, z, color)
    box(x - 0.16, 12.28, 0.29, x + 0.16, 12.96, 0.45, white)
    for (let i = -4; i <= 4; i++) {
      if (!i) continue
      const a = x + i * 0.206, low = 12.72 - 0.13 * Math.sin(Math.abs(i) * Math.PI / 5)
      box(a - 0.081, low, 0.21, a + 0.081, low + 0.18, 0.39, ash)
    }
    // Low parapet: the dark gap behind each short group of stone spindles.
    panel(f, x - 0.64, 5.28, x + 0.64, 5.95, 0.25, 0x48434a)
    for (let i = -2; i <= 2; i++) {
      const a = x + 0.246 * i
      box(a - 0.044, 5.3, 0.26, a + 0.044, 5.89, 0.4, limestone)
      box(a - 0.081, 5.42, 0.29, a + 0.081, 5.59, 0.43, ash)
    }
  }
  for (const x of [0.51, 3.48, 6.38, 9.19]) {
    box(x - 0.44, 5.24, 0.18, x + 0.44, 12.82, 0.397, ash)
    for (let j = -4; j <= 4; j++) {
      const a = x + j * 0.096
      box(a - 0.031, 6.36, 0.386, a + 0.031, 12.63, 0.43, limestone)
    }
    for (const y of [5.3, 5.85, 6.16, 6.28, 12.61, 12.87, 13.05])
      box(x - 0.51, y, 0.22, x + 0.51, y + 0.11, 0.53, white)
    for (const a of [x - 0.32, x + 0.32]) {
      box(a - 0.16, 12.65, 0.42, a + 0.16, 13.02, 0.59, limestone)
      box(a - 0.084, 12.75, 0.58, a + 0.084, 12.92, 0.62, shadow)
    }
    box(x - 0.28, 13.23, 0.33, x + 0.28, 14.04, 0.78, ash)
    box(x - 0.34, 13.75, 0.53, x + 0.34, 14.12, 0.9, limestone)
  }
  for (const [y, h, z, color] of [[4.92, 5.29, 0.47, limestone], [5.14, 5.25, 0.55, white],
    [5.86, 6, 0.49, limestone], [13, 13.39, 0.37, limestone], [13.28, 13.4, 0.56, white],
    [14.03, 14.28, 0.86, ash], [14.27, 14.43, 0.97, limestone], [16.42, 16.61, 0.33, ash],
    [16.88, 17.04, 0.52, limestone], [17.03, 17.16, 0.59, white]])
    box(0, y, 0.039, w, h, z, color)
  for (let i = 0; i < 22; i++) {
    const x = (i + 0.5) * w / 22
    box(x - 0.092, 13.64, 0.16, x + 0.092, 14.04, 0.7, limestone)
    box(x - 0.086, 16.58, 0.19, x + 0.086, 16.88, 0.41, white)
  }
  for (const y of [14.48, 14.62, 15.26, 15.36]) box(0, y, 0.808, w, y + 0.041, 0.881, iron)
  for (let i = 0; i <= 29; i++) {
    const a = 0.052 + i * (w - 0.104) / 29
    box(a - 0.021, 14.38, 0.802, a + 0.021, 15.39, 0.865, iron)
    if (i < 29) panel(f, a + 0.094, 14.84, a + 0.23, 15.01, 0.825, iron)
  }
}

function attic(f) {
  const { face, box, length: w } = f
  // A shallow tilted face leaves the map buffer behind the dormers.
  face([[0, 17.1, 0.42], [w, 17.1, 0.42], [w, 20.35, 0.025], [0, 20.35, 0.025]], 0x567076)
  box(0, 20.28, -2.06, w, 20.39, 0.14, dark, 5)
  for (const x of bays) {
    box(x - 0.78, 17.14, -0.55, x + 0.78, 19, 0.46, zinc)
    panel(f, x - 0.41, 17.21, x + 0.41, 18.61, 0.473, 0x5c7281, 9.375)
    for (const a of [x - 0.44, x, x + 0.44]) box(a - 0.038, 17.15, 0.46, a + 0.038, 18.64, 0.517, white)
    for (const y of [17.53, 17.87, 18.22, 18.56]) panel(f, x - 0.42, y, x + 0.42, y + 0.04, 0.52, white)
    for (const a of [x - 0.65, x + 0.65]) {
      box(a - 0.089, 17.16, 0.46, a + 0.089, 18.96, 0.57, dark)
      box(a - 0.15, 18.6, 0.46, a + 0.15, 18.86, 0.63, zinc)
    }
    box(x - 0.9, 18.92, 0.04, x + 0.9, 19.05, 0.64, dark)
    face([[x - 0.9, 19.05, 0.55], [x, 19.54, 0.55], [x + 0.9, 19.05, 0.55]], dark)
    for (const s of [-1, 1]) {
      const edge = x + 0.92 * s
      face([[edge, 19, 0.66], [x, 19.49, 0.66], [x, 19.61, 0.66], [edge, 19.12, 0.66]], zinc)
      face([[edge, 19.12, 0.66], [x, 19.61, 0.66], [x, 19.61, -1.7], [edge, 19.12, -1.7]], zinc, 5)
    }
  }
}

export function draw(batch, { ring }) {
  const f = rowFrame(batch, ring[0], ring[1], -0.68)
  shell(f)
  ground(f)
  stoop(f)
  orders(f)
  attic(f)
}
