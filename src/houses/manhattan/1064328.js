import { rowFrame } from '../../row-frame.js'

const brick = 0x8b4937, red = 0x934f3a, stone = 0xb8ad9d, limestone = 0xd0c7b5
const joint = 0x82766b, metal = 0x50525a, iron = 0x27282a, base = 0x595957

export function draw(m, { ring, fit }) {
  const { box, face } = rowFrame(m, ring[0], ring[1], -0.68)
  const [left, hall, wing] = fit.roof
  const panel = (l, b, r, t, z, color, kind = 0) =>
    face([[l, b, z], [r, b, z], [r, t, z], [l, t, z]], color, kind)

  // Keep the map notch and rear taper. The high left strip is behind the
  // street parapet; the low return has a separate roof and end wall.
  const strips = [
    [[0, 0.25], [3.55, 0.25], [3.55, 26.15], [-0.204, 26.062], left],
    [[3.55, 0.25], [12.25, 0.25], [12.25, 26.35], [3.55, 26.15], hall],
    [[12.25, 0.25], [14.038, 0.25], [14.14, 26.395], [12.25, 26.35], wing],
    [[14.14, 1.11], [16.154, 1.11], [16.11, 26.441], [14.14, 26.395], wing],
  ]
  const point = ([x, d], y) => [x, y, -d]
  const wall = (a, b, y, t, color) => face([point(a, y), point(b, y), point(b, t), point(a, t)], color)
  for (const [i, [a, b, c, d, h]] of strips.entries()) {
    face([a, b, c, d].map((p) => point(p, h)), 0x827974, 5)
    wall(a, b, -0.76, h, brick)
    wall(c, d, -0.76, h, brick)
    if (i === 0) wall(d, a, -0.76, h, brick)
    if (i === 3) wall(b, c, -0.76, h, brick)
    if (i < 2) wall(b, c, strips[i + 1][4], h, red)
  }
  wall([14.038, 0.25], [14.14, 1.11], -0.76, wing, red)
  box(0, left, -26.06, 0.24, 16.42, -0.48, brick)
  box(3.32, left, -26.1, 3.55, 16.42, -0.44, brick)
  box(12.04, hall, -26.31, 12.25, 16.33, -0.63, brick)

  // The three-panel middle bay rises above smaller single bays. The row
  // of pale keys is repeated, at a second scale, in the crown.
  function keys(l, r, y, n, z, h) {
    const step = (r - l) / n
    for (let i = 0; i < n; i++) {
      const x = l + (i + 0.5) * step, w = step * 0.26
      box(x - w, y, z - 0.13, x + w, y + h * 0.62, z, stone)
      box(x - w * 0.76, y + h * 0.55, z - 0.12, x + w * 0.76, y + h, z + 0.05, limestone)
      panel(x - w, y + h * 0.28, x + w, y + h * 0.31, z + 0.01, joint)
    }
  }
  for (const [l, r, h] of [[0, 0.79, 15.2], [0.79, 3.13, 15.68], [3.13, 9.15, 16.73],
    [9.15, 11.53, 15.68], [11.53, 12.25, 15.2]]) {
    box(l, 12.68, -0.46, r, h - 0.41, -0.067, brick)
    box(l, h - 0.41, -0.52, r, h, 0.034, stone)
    box(l, h - 0.09, -0.53, r, h, 0.067, limestone)
  }
  for (const [i, [l, r, h]] of [[0, 1.54, 15.2], [2.92, 4.41, 16.1], [7.83, 9.36, 16.1], [10.78, 12.25, 15.2]].entries()) {
    box(l, -0.76, -0.36, r, 1.01, 0.053, base)
    box(l, 1.01, -0.36, r, h - 0.98, 0.045, i % 2 ? brick : red)
    for (const j of [0, 1, 2, 3, 4, 5]) {
      const x = l + j * (r - l) / 6, y = h - 0.88 - [1.1, 0.51, 0, 0, 0.51, 1.1][j]
      box(x, y, -0.11, x + (r - l) / 6 - 0.012, h, 0.096, stone)
    }
  }
  function grille(l, r, b, t, cols, rows, z, color = 0x44515a) {
    box(l, b, z - 0.08, r, t, z, iron)
    panel(l + 0.04, b + 0.04, r - 0.04, t - 0.04, z + 0.01, color, 9.375)
    for (let j = 1; j < cols; j++) {
      const x = l + (r - l) * j / cols
      panel(x - 0.018, b, x + 0.018, t, z + 0.033, iron)
    }
    for (let i = 1; i < rows; i++) {
      const y = b + (t - b) * i / rows
      panel(l, y - 0.018, r, y + 0.018, z + 0.035, iron)
    }
  }
  function course(l, r, b, t, z) {
    box(l, b, z - 0.23, r, t, z, stone)
    for (const x of [l + (r - l) / 3, r - (r - l) / 3]) panel(x, b, x + 0.017, t, z + 0.009, joint)
    for (const y of [t - 0.31, t - 0.18]) panel(l, y, r, y + 0.035, z + 0.01, joint)
    box(l, t - 0.078, z, r, t, z + 0.072, limestone)
  }
  for (const [l, r, middle] of [[1.54, 2.92, false], [4.41, 7.83, true], [9.36, 10.78, false]]) {
    const h = middle ? 10.78 : 9.65, top = middle ? 16.32 : 15.27
    box(l, h + 0.6, -0.4, r, top, -0.024, brick)
    const n = middle ? 7 : 3
    for (let i = 0; i <= n; i++) {
      const x = l + (r - l) * i / n
      box(x - 0.045, h + 0.69, -0.06, x + 0.045, top - 0.73, 0.048, red)
    }
    course(l, r, h, h + 0.68, 0.038)
    keys(l, r, h + 0.68, n, 0.081, 1.02)
    keys(l, r, top - 1.88, n, 0.069, 1.9)
    if (!middle) {
      course(l, r, 3.33, 4.35, 0.029)
      grille(l, r, 4.35, 6.71, 4, 5, -0.144, 0x343e40)
      course(l, r, 6.71, 7.78, 0.029)
      if (l < 3) grille(l, r, 7.78, h, 4, 4, -0.14)
      else {
        box(l, 7.78, -0.26, r, h, -0.155, iron)
        for (let j = 0; j < 16; j++) {
          const y = 7.8 + 0.114 * j
          box(l, y, -0.16, r, y + 0.049, -0.058, metal)
        }
      }
      continue
    }
    course(l, r, 3.58, 4.62, 0.051)
    for (const [a, b, n] of [[l, 5.14, 2], [5.45, 6.78, 4], [7.09, r, 2]]) {
      grille(a, b, 4.62, 7.98, n, 7, -0.134)
      grille(a, b, 8.37, h, n, 5, -0.134)
    }
    box(l, 7.98, -0.3, r, 8.37, -0.036, stone)
    for (const x of [5.295, 6.935]) {
      box(x - 0.155, 4.14, -0.25, x + 0.155, h, 0.072, limestone)
      for (const dx of [-0.09, 0, 0.09]) panel(x + dx - 0.012, 4.14, x + dx + 0.012, h, 0.081, joint)
      for (let j = 0; j < 4; j++) box(x - 0.17, 4.2 + j * 0.082, 0.07, x + 0.17, 4.24 + j * 0.082, 0.13, stone)
    }
  }

  // Asymmetric service doors and a partly lowered rolling shutter.
  for (const [l, r, h, color] of [[1.54, 2.92, 2.47, iron], [9.36, 10.78, 2.54, 0x959692]]) {
    box(l, -0.74, -0.28, r, h, -0.14, color)
    box(r - 0.32, 0.81, -0.14, r - 0.22, 1.13, -0.055, metal)
    grille(l, r, h, 3.33, 4, 1, -0.155, 0x383c3e)
  }
  box(4.41, -0.75, -0.31, 7.83, 3.6, -0.2, 0x212324)
  box(4.41, 2.66, -0.22, 7.83, 3.6, 0.02, metal)
  for (let i = 0; i < 10; i++) panel(4.41, 2.68 + 0.09 * i, 7.83, 2.71 + 0.09 * i, 0.033, 0x828486)
  for (const x of [4.36, 7.81]) box(x, -0.7, -0.2, x + 0.085, 3.6, 0.13, metal)
  box(4.28, 3.57, -0.15, 7.96, 4.03, 0.39, 0x5d6370)

  // Set the outer light back with the short jog in the map wall.
  for (const [l, r, z] of [[12.25, 14.038, 0], [14.14, 16.12, -0.85]]) {
    box(l, -0.76, z - 0.32, r, 1.08, z + 0.043, base)
    box(l, 1.08, z - 0.32, r, 7.36, z - 0.178, brick)
    course(l, r, 3.29, 4.28, z + 0.018)
    course(l, r, 7.12, 8.23, z + 0.027)
    const end = r < 15 ? 13.58 : 14.97
    grille(l, end, 4.28, 7.12, 7, 9, z - 0.136, 0x343b42)
    grille(l, end, 1.08, 3.29, 7, 13, z - 0.12, metal)
    box(end, 1.08, z - 0.23, r, 7.13, z + 0.04, r < 15 ? stone : red)
  }
  for (const x of [0.76, 3.81, 8.56, 11.54, 15.56]) {
    const z = x > 15 ? -0.77 : 0.08
    box(x - 0.16, 3.59, z - 0.07, x + 0.16, 3.94, z + 0.09, iron)
    box(x - 0.13, 3.62, z, x + 0.13, 3.81, z + 0.12, 0xd7c695)
  }
}
