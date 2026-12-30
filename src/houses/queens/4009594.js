import { rowFrame } from '../../row-frame.js'

// Frank Sinatra School of the Arts. x increases toward 35th Street;
// positive depth goes into the block from 35th Avenue.
const roof = 0x9b9c98, metal = 0xbec1c2, dark = 0x464f57, steel = 0x83898e

function roofs({ box, face }) {
  // The scan drops almost five metres behind the street range. Leave the
  // inset open and step back up near the rear, between the taller wings.
  const h = 24.31
  box(0, 19, -13, 57.285, h, -0.22, roof)
  box(0, 19, -46, 9.4, h, -13, roof)
  box(-2.65, 19, -46, 0, h, -8.65, roof)
  box(-2.65, 19, -57.2, 6, h, -46, roof)
  box(32.6, 19, -57.18, 57.35, h, -13, roof)
  box(9.4, 18.6, -42, 32.6, 19.3, -13, 0xaaa59d)
  box(9.4, 18.6, -46, 32.6, 20.17, -42, roof)
  box(6, 18.6, -57.18, 32.6, 20.17, -46, roof)
  const arc = (i, y) => {
    const t = i * Math.PI / 16
    return [20.8 + 8.5 * Math.cos(t), y, -26.6 + 9.3 * Math.sin(t)]
  }
  for (let i = 0; i < 32; i++) {
    face([[20.8, 19.63, -26.6], arc(i, 19.63), arc(i + 1, 19.63)], 0xb7ae99)
    face([arc(i, 19.63), arc(i + 1, 19.63), arc(i + 1, 19.3), arc(i, 19.3)], dark)
  }
  // Broad equipment envelopes only. The four arms toward 35th Street
  // have similar spacing but the last starts noticeably farther in.
  for (const [x, d, top] of [[42, 13, 28.79], [44, 21.4, 29.2], [44, 29.9, 29.2], [40, 38.3, 29.2]]) {
    box(x + 3.5, h, -d - 1.28, 56.4, 26.86, -d + 1.28, steel)
    box(x, h, -d - 1.64, x + 4.2, top, -d + 1.64, metal)
    for (let i = 0; i < 5; i++)
      box(x + 0.18, top - 2 + i * 0.32, -d + 1.62, x + 4, top - 1.83 + i * 0.32, -d + 1.69, dark)
  }
  for (const [x, d, w, depth, top] of [
    [8, 3.7, 4.4, 2.6, 28.62], [12.4, 4, 8, 1.9, 26.65], [36, 4.6, 2.9, 10.9, 27.2],
    [1, 18, 2.8, 10.9, 26.6], [1, 41, 2.8, 10.3, 26.6], [0.6, 49, 4.2, 2.6, 28.7],
    [32.6, 43.1, 16, 2.6, 27.54], [45.1, 43.2, 5, 2.1, 28.9], [40.6, 52.9, 6, 3.5, 29.33],
  ]) box(x, h, -d - depth, x + w, top, -d, steel)
}

function screen({ box, face }) {
  const bands = [7.6, 9.95, 14.84, 19.29, 23.8, 26.33]
  const pane = [0x658396, 0x81a3bf, 0x809cb5, 0x7695b2, 0x99b6c9]
  for (let j = 0; j < 5; j++) {
    const y = bands[j], h = bands[j + 1]
    box(-3.3, y - 0.11, -0.05, 52.9, y + 0.11, 0.69, dark)
    const rows = j === 4 || !j ? 2 : 5
    // The narrow opening in the upper screen is darker and stepped back.
    for (let i = 0; i < 14; i++) {
      const l = -1.3 + i * 3.75, r = l + 3.75
      const inset = j === 3 && (i === 11 || i === 12)
      const z = inset ? 0.12 : 0.51
      face([[l, y, z], [r, y, z], [r, h, z], [l, h, z]], inset ? dark : pane[j], 9.375)
      box(l - 0.043, y, -0.01, l + 0.043, h, 0.56, steel)
      for (let k = 1; k < rows; k++) {
        const t = y + k * (h - y) / rows
        box(l, t - 0.026, z - 0.03, r, t + 0.026, z + 0.055, dark)
      }
    }
  }
  box(-3.3, 26.23, 0.03, 51.2, 26.33, 0.61, dark)
  // Raked red folds between the two bright blade rails. The fabric
  // obscures the legend in the source; no conjectural lettering.
  box(-3.3, 7.56, 0.06, -1.3, 26.33, 0.73, 0x94333b)
  for (const x of [-3.3, -1.43]) box(x, 7.55, -0.08, x + 0.13, 26.33, 0.85, metal)
  for (let j = 0; j < 5; j++) {
    const l = -3.15 + j * 0.33
    face([[l, 7.6, 0.76], [l + 0.28, 7.6, 0.76], [l + 0.22, 26.28, 0.76],
      [l + 0.07, 26.28, 0.76]], j % 2 ? 0x812936 : 0xbe4351)
  }
  box(-3.15, 7.51, -8.66, 0, 7.84, 0.28, metal)
  box(-3.15, 7.84, -8.66, -2.96, 24.31, 0.05, metal)
  box(-3.15, 23.82, -8.66, 0, 24.31, 0.05, metal)
  // Silver fins wrap the 36th Street return under a pale fascia.
  for (let i = 1; i < 4; i++) {
    const y = bands[i], h = bands[i + 1]
    face([[-3.17, y, -8.63], [-3.17, y, 0], [-3.17, h, 0], [-3.17, h, -8.63]], 0xb4cfde, 9.25)
    for (let k = 0; k <= 6; k++) {
      const t = y + (h - y) * k / 6
      if (k < 6 || i === 3) box(-3.36, t - 0.047, -8.64, -3.12, t + 0.047, 0, steel)
    }
  }
  for (let i = 0; i <= 4; i++) {
    const z = -8.6 + i * 2.14
    box(-3.29, 7.58, z, -3.1, 24.31, z + 0.08, dark)
  }
}

function lobby({ box }) {
  const pane = 0x3c535d
  box(0, -0.5, -0.15, 42, 7.6, 0, pane, 9.25)
  box(0, -0.5, -8.62, 0.15, 7.6, 0, pane, 9.25)
  for (const y of [4.14, 5.73, 6.67]) {
    box(-0.09, y, -0.06, 42, y + 0.12, 0.12, dark)
    box(-0.09, y, -8.62, 0.08, y + 0.12, 0, dark)
  }
  for (let i = 0; i <= 28; i++) box(i * 1.5, 0, -0.08, i * 1.5 + 0.07, 7.6, 0.083, 0x2a3137)
  for (let i = 0; i <= 6; i++) box(-0.07, 0, -i * 1.43, 0.05, 7.6, 0.074 - i * 1.43, dark)
  for (const x of [2.5, 12.9, 24, 36]) box(x, 0, -0.2, x + 0.49, 7.6, 0.18, steel)
  // Paired doors on the return, stepped landing turning the corner.
  box(-0.11, 0, -5.1, 0.01, 3.12, -2.62, metal)
  for (const z of [-5.02, -3.84]) {
    box(-0.14, 0.79, z, -0.1, 3, z + 1.09, 0x253744, 9.25)
    box(-0.19, 1.51, z + 0.47, -0.13, 1.86, z + 0.52, metal)
  }
  for (let i = 0; i < 5; i++) {
    const z = 2.47 - 0.31 * i
    box(-1.38 - z, -0.42, -8.65, 16, 0.154 * (i + 1), z, steel)
  }
  for (const x of [1, 9, 15.6]) {
    for (const z of [1.22, 2.32]) box(x, 0, z, x + 0.05, 2.22 - 0.5 * z, z + 0.05, metal)
    box(x, 1.6, 0.17, x + 0.05, 1.66, 1.26, metal)
    for (let i = 0; i < 9; i++) {
      const z = 1.26 + 0.14 * i, y = 2.23 - 0.5 * z
      box(x, y - 0.03, z, x + 0.05, y + 0.055, z + 0.15, metal)
    }
  }
}

export function draw(batch, spec) {
  const f = rowFrame(batch, spec.ring[0], spec.ring[1], -0.68)
  const { box } = f, masonry = 0x777478
  // Continue the solid gray end wall round the unphotographed back.
  box(0.2, -0.5, -57.18, 57.35, 19, -0.21, masonry)
  box(-2.65, -0.5, -57.18, 0.2, 19, -8.65, masonry)
  box(0, 7.6, -0.24, 42, 24.2, 0, 0x536371)
  box(42, -0.5, -0.28, 57.35, 25.35, 0.08, masonry)
  box(42.4, 24.31, -0.5, 54.7, 27.15, 0.32, steel)
  box(-3.16, -0.5, -57.2, -2.62, 26.21, -8.56, masonry)
  box(-3.6, -0.5, -14.9, -2.52, 27.16, -8.64, masonry)
  for (let y = 5.2; y < 27; y += 4.54) {
    box(-3.64, y, -14.9, -2.58, y + 0.053, -8.6, dark)
    box(-3.2, y, -57.2, -3.14, y + 0.053, -14.9, dark)
  }
  for (let i = 0; i < 3; i++) box(-2.27 + i * 0.71, 1.21, -8.69, -1.66 + i * 0.71, 3.35, -8.5, dark, 9.25)
  roofs(f)
  screen(f)
  lobby(f)
}
