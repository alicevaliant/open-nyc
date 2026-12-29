import { rowFrame } from './row-frame.js'

const brick = 0xcbb996, cream = 0xdfceac, joint = 0xbba889
const iron = 0x1b1c23, coping = 0x423839, glass = 0x273038

function panel({ face }, l, y, r, h, z, color, kind = 0) {
  face([[l, y, z], [r, y, z], [r, h, z], [l, h, z]], color, kind)
}

function masonry(f, l, y, r, h, z, color) {
  f.box(l, y, -0.32, r, h, z, color)
  for (let i = Math.ceil(y / 0.077); i * 0.077 + 0.01 < h; i++) {
    const t = i * 0.077
    panel(f, l, t, r, t + 0.008, z + 0.012, joint)
  }
}

function lights(f, l, r, sill, head) {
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
  for (const y of [sill, sill + (head - sill) / 3, head - (head - sill) / 3, head]) {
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
  for (const [l, r] of bays) {
    masonry(f, left, 0.016, l, 7.56, 0, cream)
    masonry(f, l, 1.89, r, 3.53, -0.056, brick)
    masonry(f, l, 5.81, r, 7.56, -0.056, brick)
    lights(f, l, r, 0.30, 1.89)
    lights(f, l, r, 3.53, 5.81)
    left = r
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
  lamp(f, 18.32, 6.45)
}

// A faceted red mass records the relief's size and position, not its figures.
function accents({ box, face }) {
  const outline = [[14.46, 6.03], [14.62, 6.76], [15.29, 7.02], [15.67, 7.07],
    [16.05, 6.89], [16.68, 6.83], [17.04, 6.19], [16.95, 5.66], [17.01, 4.83],
    [16.64, 4.67], [15.98, 4.74], [15.13, 4.74], [14.86, 5.15]]
  const colors = [0x8d3927, 0x712b21, 0x953723, 0x66261f]
  for (let i = 0; i < outline.length; i++) {
    const a = outline[i], b = outline[(i + 1) % outline.length]
    const fold = ([x, y]) => [15.72 + 0.61 * (x - 15.72), 5.84 + 0.61 * (y - 5.84), 0.46 + 0.125 * Math.sin(9 * x)]
    face([[...a, 0.121], [...b, 0.121], [...b, 0.323], [...a, 0.323]], 0x602820)
    face([[...a, 0.323], [...b, 0.323], fold(b), fold(a)], colors[i % 4])
    face([fold(a), fold(b), [15.61, 5.73, 0.39]], colors[(i + 2) % 4])
  }
  box(12.77, 7.19, 0.121, 19.91, 7.216, 0.159, coping)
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
  wing(west, west.length, [[1.51, 4.72], [5.65, 8.98], [9.78, 13.05], [18.86, 22.24]])
  entry(front)
  lamp(front, 6.48, 5.929)
  lamp(west, 11.92, 5.98)
  accents(front)
  roof(front)
  for (let i = 1; i < 9; i++) {
    const { length, box } = rowFrame(m, ring[i], ring[i + 1], -0.68)
    const h = i < 7 ? 9.29 : 8.015
    box(0, -0.7, -0.249, length, h - 0.065, 0, brick)
    box(0, h - 0.065, -0.4, length, h, 0.025, coping)
  }
}
