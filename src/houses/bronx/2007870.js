import { bars } from '../../kit/bars.js'
import { rectReveal } from '../../kit/sash.js'
import { brickFace, rowFrame } from '../../row-frame.js'
import { panel } from '../../kit/panel.js'

const brick = 0xcbb996, cream = 0xdfceac, joint = 0xbba889
const iron = 0x1b1c23, coping = 0x423839, glass = 0x273038

// Use the filtered running bond on the wall plane only, not on the returns.
function masonry(f, l, y, r, h, z, color) {
  panel(f, l, y, r, h, z, color, brickFace)
  rectReveal(f, l, y, r, h, { from: z, to: -0.32, color, light: [0.56, 0.83, 1.06, 0.74] })
  panel(f, l, y, r, h, -0.32, color, 0, 0.82)
}

// The long unglazed field on Selwyn is inset between pale piers.
function blind(f, l, r) {
  f.box(l, 0.016, -0.32, r, 7.56, -0.056, brick)
  for (let y = 0.077; y < 7.55; y += 0.077) panel(f, l, y, r, y + 0.008, -0.044, joint)
}

function lights(f, l, r, sill, head, low, high) {
  const { box } = f
  const pitch = (r - l) / 4
  for (let i = 0; i < 4; i++) {
    const x = l + i * pitch
    panel(f, x, sill, x + pitch, head, -0.17, glass, i % 2 ? 9.25 : 9.375)
  }
  for (let i = 0; i <= 4; i++) {
    const x = l + i * pitch
    box(x - 0.038, sill, -0.195, x + 0.038, head, -0.079, iron)
  }
  // Broad shoulders behind the narrow nose of each interior mullion.
  bars(f, { x: l, first: 1, pitch, count: 3 }, [[0.087, sill, head, -0.175, -0.106, iron]])
  for (const y of [sill, low, high, head]) {
    box(l, y - 0.032, -0.181, r, y + 0.032, -0.093, iron)
  }
  box(l, sill - 0.046, -0.182, r, sill + 0.015, 0.003, coping)
}

function wing(f, end, bays) {
  f.box(0, -0.65, -0.42, end, 7.93, -0.26, joint)
  f.box(0, -0.64, -0.31, end, 0.3, -0.046, joint)
  f.box(0, 7.56, -0.38, end, 7.94, 0, cream)
  f.box(0, 7.94, -0.49, end, 8, 0.025, coping)
  let left = 0
  for (const [l, r, blank] of bays) {
    masonry(f, left, 0.016, l, 7.56, 0, cream)
    left = r
    if (blank) {
      blind(f, l, r)
      continue
    }
    masonry(f, l, 1.89, r, 3.53, -0.056, brick)
    masonry(f, l, 5.81, r, 7.48, -0.056, brick)
    f.box(l, 7.48, -0.32, r, 7.56, -0.028, 0x99896e)
    lights(f, l, r, 0.30, 1.89, 0.86, 1.45)
    lights(f, l, r, 3.53, 5.81, 4.4, 5)
  }
  masonry(f, left, 0.016, end, 7.56, 0, cream)
}

function lamp({ box }, x, y) {
  box(x - 0.11, y, 0, x + 0.11, y + 0.16, 0.26, iron)
  box(x - 0.21, y + 0.04, 0.15, x + 0.21, y + 0.21, 0.37, coping)
  box(x - 0.18, y + 0.017, 0.19, x + 0.18, y + 0.04, 0.33, 0xe4dcbf, 9)
}

function entry(f) {
  const { box, length: w } = f
  masonry(f, 12.7, -0.62, 18.43, 3.54, 0.124, brick)
  masonry(f, 23.86, -0.62, w, 3.54, 0.124, brick)
  masonry(f, 12.7, 3.54, w, 9.26, 0.124, brick)
  box(12.7, -0.59, -1.17, 18.43, 8.24, -0.27, brick)
  box(23.86, -0.59, -1.17, w, 8.24, -0.27, brick)
  box(18.42, 3.54, -1.17, 23.87, 8.24, -0.27, brick)
  box(12.68, 9.26, -0.42, w, 9.34, 0.149, coping)
  box(18.4, -0.28, -1.22, 23.88, 0.016, 0.17, joint)
  box(18.39, 0, -1.2, 23.89, 3.54, -1.12, iron)
  panel(f, 18.45, 0.04, 23.84, 3.49, -1.096, glass, 9.25)
  for (const x of [18.47, 19.51, 20.55, 21.59, 22.63, 23.81]) {
    box(x - 0.046, 0.02, -1.12, x + 0.046, 3.54, -0.98, iron)
  }
  // Grilled transom; the ground-level grille stops short at the left.
  for (let i = 0; i < 42; i++) {
    const x = 18.46 + 0.13 * i
    box(x, i < 15 ? 1.93 : 0.03, 0.015, x + 0.023, 3.52, 0.081, iron)
  }
  for (const y of [1.93, 3.33, 3.51]) box(18.43, y - 0.039, -0.18, 23.86, y + 0.039, 0.094, iron)
  box(17.74, 0.025, 0.125, 18.48, 1.95, 0.234, iron)
  for (let i = 0; i < 6; i++) box(17.8 + 0.104 * i, 0.08, 0.223, 17.83 + 0.104 * i, 1.9, 0.255, coping)
  box(15.46, 0, 0.115, 17.25, 1.02, 0.61, 0x756859)
  box(16.51, 0.71, 0.595, 17.17, 0.96, 0.63, iron)
  box(16.49, 0.89, 0.59, 17.19, 0.98, 0.745, 0xaaa798)
  lamp(f, 18.4, 6.67)
}

// The recesses in the red plaque are clearest along the bent left ridge
// and the long fold at right. Model these contours, not facial detail.
function relief({ face }) {
  const outline = [[14.46, 6], [14.57, 6.77], [14.93, 7.02], [15.25, 7.07],
    [15.39, 7.2], [15.83, 7.25], [16.04, 7.02], [16.63, 7.08], [16.83, 6.82],
    [17.11, 6.8], [17.02, 6.18], [17.13, 5.92], [17.01, 5.09], [16.78, 4.77],
    [15.14, 4.7], [14.89, 4.87]]
  for (let i = 0; i < outline.length; i++) {
    const a = outline[i], b = outline[(i + 1) % outline.length]
    face([[...a, 0.121], [...b, 0.121], [...b, 0.28], [...a, 0.28]], 0x50211c)
    face([[...a, 0.28], [...b, 0.28], [15.8, 5.9, 0.32]], 0x692620)
  }
  // Successive sections run from a shadow edge across a raised spine.
  function fold(color, sections) {
    let prev
    for (const [x, y, r, h, depth] of sections) {
      const row = [[x, y, 0.26], [(x + r) / 2, (y + h) / 2, depth], [r, h, 0.26]]
      if (prev) {
        face([prev[0], row[0], row[1], prev[1]], color, 0, 0.72)
        face([prev[1], row[1], row[2], prev[2]], color)
      }
      prev = row
    }
  }
  // Two unequal high lobes and the hollows beneath them.
  fold(0x9e442f, [[14.57, 6.32, 15.4, 6.11, 0.28], [14.75, 6.87, 15.77, 6.39, 0.44],
    [15.35, 7.14, 15.87, 6.84, 0.55], [15.71, 7.21, 15.88, 7.05, 0.28]])
  fold(0x93392b, [[15.95, 6.29, 16.77, 6.1, 0.28], [16, 6.71, 16.91, 6.43, 0.49],
    [16.37, 7, 16.78, 6.84, 0.28]])
  // Low sweep, left crook and the stronger hooked contour at lower right.
  fold(0x96402d, [[14.59, 5.83, 14.94, 6.12, 0.28], [14.95, 4.99, 15.35, 5.65, 0.43],
    [15.69, 4.83, 15.69, 5.54, 0.47], [16.15, 5.1, 15.71, 5.8, 0.48],
    [16.79, 6.12, 16.6, 6.38, 0.28]])
  fold(0xb9593b, [[14.77, 6.38, 15.21, 6.41, 0.28], [14.7, 5.94, 15.29, 6.15, 0.51],
    [14.98, 5.33, 15.39, 5.88, 0.61], [15.65, 5.42, 15.64, 5.9, 0.6],
    [16.2, 6.05, 16, 6.22, 0.28]])
  fold(0xc06340, [[16.36, 6.01, 16.85, 6.04, 0.28], [16.18, 5.65, 16.84, 5.99, 0.55],
    [16, 4.97, 16.57, 5.28, 0.57], [16.52, 4.8, 16.72, 5.16, 0.52],
    [16.79, 4.86, 16.9, 5.05, 0.28]])
}

function accents({ box, face }) {
  box(12.77, 7.4, 0.121, 19.91, 7.43, 0.159, coping)
  box(19.09, 4.61, 0.119, 19.21, 4.86, 0.26, coping)
  // Pole bracket and gathered red fabric.
  box(19.03, 8.29, 0.12, 19.32, 8.59, 0.214, iron)
  const pole = t => [19.17 + 0.4 * t, 8.43 + 0.83 * t, 0.17 + 3.49 * t]
  const sag = t => {
    const [x, y, z] = pole(t)
    return [x - 0.38 - 0.18 * Math.sin(16 * t), y - 0.18 - 0.69 * Math.sin(3.1 * t), z - 0.03]
  }
  for (const x of [0, 0.039]) {
    const edge = t => {
      const [u, y, z] = pole(t)
      return [u + x, y + 0.038, z]
    }
    face([pole(0), pole(1), edge(1), edge(0)], iron)
  }
  for (let i = 2; i < 11; i++) {
    const a = i / 12, b = (i + 1) / 12
    face([pole(a), pole(b), sag(b), sag(a)], i % 3 === 1 ? 0xba1927 : 0x971a23)
  }
}

function roof({ box, face, length: w }) {
  const plane = (y, points) => face(points.map(([x, z]) => [x, y, z]), 0x898479, 5)
  plane(7.09, [[0, 0], [11.435, 0], [11.435, -23.354], [-0.774, -22.657]])
  plane(7.09, [[11.435, 0], [12.78, 0], [12.78, -24.28], [11.435, -24.255]])
  plane(8.24, [[12.78, -0.09], [w, -0.09], [23.839, -2.704], [12.78, -2.704]])
  plane(8.24, [[12.78, -2.704], [23.839, -2.704], [23.762, -13.152], [12.78, -13.152]])
  plane(8.24, [[23.839, -2.704], [25.684, -2.423], [25.565, -13.322], [23.762, -13.152]])
  plane(8.24, [[12.78, -13.152], [23.762, -13.152], [23.601, -24.502], [12.78, -24.28]])
  box(12.7, 7.04, -24.24, 13.04, 9.26, -0.19, brick)
  box(12.68, 9.26, -24.27, 13.06, 9.34, -0.42, coping)
  // Only the three long, high clusters; no assumed equipment type.
  for (const [l, r, depth, h] of [[5.1, 11.72, 10.01, 9.86], [5.16, 11.61, 18.07, 9.85], [14.46, 21.58, 10, 10.705]]) {
    box(l, l < 12 ? 7.06 : 8.19, -depth - 1.74, r, h - 0.097, -depth, 0x88817a)
    box(l - 0.045, h - 0.097, -depth - 1.78, r + 0.045, h, -depth + 0.04, 0xa19b92)
  }
}

export function draw(m, { ring }) {
  const front = rowFrame(m, ring[0], ring[1], -0.68)
  const west = rowFrame(m, ring[9], ring[0], -0.68)
  wing(front, 12.7, [[0.415, 4.115], [4.53, 8.16], [8.58, 12.09]])
  wing(west, west.length, [[1.51, 4.72], [5.65, 8.98], [9.78, 13.05], [14.05, 18.16, true], [18.86, 22.24]])
  entry(front)
  lamp(front, 6.48, 5.929)
  lamp(west, 11.92, 5.98)
  relief(front)
  accents(front)
  roof(front)
  for (let i = 1; i < 9; i++) {
    const { length, box } = rowFrame(m, ring[i], ring[i + 1], -0.68)
    const h = i < 7 ? 9.29 : 8.015
    box(0, -0.7, -0.249, length, h - 0.065, 0, brick)
    box(0, h - 0.065, -0.4, length, h, 0.025, coping)
  }
}
