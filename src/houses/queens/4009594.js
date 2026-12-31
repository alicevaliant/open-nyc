import { panel } from '../../kit/panel.js'
import { sweptRail } from '../../kit/profiles.js'
import { traceryBar } from '../../kit/rake.js'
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

// Continuous horizontal joints, interrupted by the two inset bays.
function screenRun(f, l, r, y, h, z, rows, tint) {
  panel(f, l, y, r, h, z, tint, 9.375)
  for (let k = 1; k < rows; k++) {
    const t = y + k * (h - y) / rows
    f.box(l, t - 0.03, z - 0.03, r, t + 0.03, z + 0.055, dark)
  }
}

// The first bay reads quite differently from the flat screen. Its six
// lights turn at a narrow upright, with a bright diagonal on the near side.
function cornerBay(f, y, h) {
  const pitch = (h - y) / 6
  panel(f, -1.3, y, 1.1, h, 0.15, 0x55748a, 9.375)
  screenRun(f, 1.1, 2.45, y, h, 0.42, 6, 0x4a617a)
  f.box(1.04, y, 0.09, 1.16, h, 0.54, dark)
  for (let k = 1; k < 6; k++) {
    const t = y + k * pitch
    f.box(-1.3, t - 0.04, 0.12, 1.1, t + 0.04, 0.53, steel)
  }
  traceryBar(f, [-0.95, y + pitch], [0.85, h - pitch], 0.09, 0.63, 0xe2e8ed,
    { back: 0.49, shade: steel })
}

function screen(f) {
  const { box, face } = f
  const bands = [7.6, 9.95, 14.84, 19.29, 23.8, 26.33]
  const pane = [0x658396, 0x81a3bf, 0x809cb5, 0x7695b2, 0x99b6c9]
  const axis = i => -1.3 + i * 3.75
  for (let i = 0; i < 14; i++) {
    const x = axis(i)
    box(x - 0.043, 7.6, -0.01, x + 0.043, 26.33, 0.56, steel)
  }
  for (let j = 0; j < 5; j++) {
    const y = bands[j], h = bands[j + 1]
    box(-3.3, y - 0.11, -0.05, 52.9, y + 0.11, 0.69, dark)
    if (j === 0 || j === 4) {
      screenRun(f, axis(0), axis(14), y, h, 0.51, 2, pane[j])
      continue
    }
    cornerBay(f, y, h)
    screenRun(f, axis(1), axis(j === 3 ? 11 : 14), y, h, 0.51, 4, pane[j])
    if (j === 3) {
      screenRun(f, axis(11), axis(13), y, h, 0.12, 5, dark)
      screenRun(f, axis(13), axis(14), y, h, 0.51, 4, pane[j])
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
  // The rails on the 36th Street return fall below the main screen
  // bands. Pair the fins at each floor and leave both pale fascias clear.
  const levels = [9, 13.85, 18.35, 23.25]
  for (const z of [-8.59, -7.4, -4.75, -2.05, -0.05])
    box(-3.29, 9, z - 0.045, -3.1, 23.25, z + 0.045, dark)
  for (const y of levels) {
    box(-3.32, y - 0.18, -8.64, -3.12, y + 0.18, 0, dark)
    box(-3.36, y - 0.1, -8.64, -3.31, y + 0.1, 0, metal)
  }
  for (let i = 0; i < 3; i++) {
    const y = levels[i] + 0.18, h = levels[i + 1] - 0.18
    face([[-3.17, y, -8.63], [-3.17, y, 0], [-3.17, h, 0], [-3.17, h, -8.63]], 0xb4cfde, 9.25)
    for (let k = 1; k < 6; k++) {
      const t = y + (h - y) * k / 6
      box(-3.36, t - 0.047, -8.64, -3.12, t + 0.047, 0, steel)
    }
  }
}

function stairRail(f, x, edge) {
  const rail = sweptRail(f, x, {
    path: [[edge - 0.3, 1.63], [edge, 1.63], [edge + 1.12, 1.07], [edge + 1.2, 1.07]],
    section: [[-0.027, -0.03, steel], [0.027, -0.03, metal], [0.027, 0.03, metal], [-0.027, 0.03, metal]],
  })
  for (const z of [edge - 0.28, edge + 0.56, edge + 1.18])
    f.box(x - 0.025, 0, z - 0.025, x + 0.025, rail(z), z + 0.025, metal)
}

function lobby({ box, face }) {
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
  // Turn the frame onto 36th Street. A pole partly hides the left light;
  // continue the horizontal bar without assuming a third door.
  const side = {
    face: (points, color) => face(points.map(([x, y, z]) => [-z, y, x]), color),
    box: (l, b, z, r, h, front, color) => box(-front, b, l, -z, h, r, color),
  }
  for (const z of [-6.2, -5.02, -3.84]) {
    box(-0.1, 0.77, z, 0, 3, z + 1.09, 0x253744, 9.25)
    side.box(z - 0.09, 0.77, 0, z, 3, 0.18, metal)
    side.box(z, 1.54, 0.08, z + 1.09, 1.61, 0.2, metal)
  }
  side.box(-2.75, 0.77, 0, -2.62, 3, 0.18, metal)
  side.box(-6.29, 3, 0, -2.62, 3.16, 0.18, steel)
  for (let i = 0; i < 5; i++) {
    const z = 2.47 - 0.31 * i
    box(-1.38 - z, -0.42, -8.65, 16, 0.154 * (i + 1), z, steel)
  }
  for (const x of [1, 9, 15.6]) stairRail({ box, face }, x, 1.23)
  for (const z of [-8.3, -5.5]) stairRail(side, z, 2.61)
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
