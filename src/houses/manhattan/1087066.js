import { panel } from '../../kit/panel.js'
import { trimBands } from '../../kit/trim.js'
import { rowFrame } from '../../row-frame.js'

// The rear corners pull to the left. Interpolate along each mapped side,
// not along the street normal, when the roof steps down at the back.
function shell({ face, box, length: w }, { terrace, high, back, parapet, stack }) {
  const left = (t, y) => [-0.09 * t, y, -29.98 * t]
  const right = (t, y) => [w - 0.7 * t, y, -30.16 * t]
  const roof = 0x888784, flank = 0x999591
  let last = -0.9
  for (const [a, b, h] of [[0, 0.24, terrace], [0.24, 0.803, high], [0.803, 1, back]]) {
    if (a) face([left(a, last), right(a, last), right(a, h), left(a, h)], flank)
    face([left(a, h), right(a, h), right(b, h), left(b, h)], roof, 5)
    for (const side of [left, right]) {
      face([side(a, -0.9), side(b, -0.9), side(b, h), side(a, h)], flank, 0, 0.8)
    }
    last = h
  }
  face([left(1, -0.9), right(1, -0.9), right(1, back), left(1, back)], flank)
  box(0, terrace - 0.04, -0.34, w, parapet, 0, wall)
  // Only major scan clusters read as volumes; no conjectural windows on the roof plant.
  box(0, high - 0.1, -10.4, w - 0.26, 45.52, -7.26, flank)
  box(3.2, high - 0.1, -19.4, 18.6, 43.7, -10.3, roof)
  box(8.9, 43.63, -19.64, 14.8, 47.42, -12.6, flank)
  box(9.4, 43.62, -12.64, 13.85, stack, -7.95, 0x797d7a)
  box(10, terrace - 0.04, -6.1, 13.6, 29.07, -4.42, roof)
}

const wall = 0xc0bdb9, joint = 0x807e7d, steel = 0x42434b, deep = 0x292c34

function concrete(f, { screen: [l, r], terrace }) {
  const { box, length: w } = f
  for (const [x, X] of [[0, l], [r, w]]) {
    box(x, -0.9, -0.86, X, terrace, 0, wall)
    const seams = [3.37, 4.36, 6.79, 9.26, 11.86, 14.34, 16.86, 19.17, 21.62, 24.02]
    for (const h of seams) panel(f, x, h - 0.032, X, h + 0.032, 0.015, 0x908d89)
    for (const h of [4.71, 6.34, 7.22, 8.82, 9.71, 11.4, 12.32, 13.9, 14.79, 16.43, 17.27, 20.7]) {
      for (let u = x + 0.55; u < X; u += 1.28) panel(f, u - 0.03, h, u + 0.03, h + 0.06, 0.015, joint)
    }
    trimBands(f, x, X, [
      [18.04, 18.14, 0, 0, 0.21, joint],
      [18.14, 19.12, 0, 0, 0.07, 0x585354],
      [19.12, 19.2, 0, 0, 0.16, joint],
    ])
  }
  box(l, 25.05, -0.86, r, terrace, 0, wall)
}

// The smaller grille sits below a projecting cap level with the second rail.
function grille(f, { screen: [, r] }) {
  trimBands(f, r, 19.65, [
    [10.65, 10.76, 0.09, 0, 0.29, joint],
    [10.76, 12.28, 0, 0, 0.045, 0x908c89],
    [12.28, 12.39, 0, 0, 0.19, joint],
  ])
  const a = r + 0.29, b = 18.96
  panel(f, a, 10.98, b, 11.75, 0.06, deep)
  for (let i = 0; i < 6; i++) {
    const y = 11.09 + i * 0.1
    f.face([[a, y, 0.06], [b, y, 0.06], [b, y - 0.048, 0.18], [a, y - 0.048, 0.18]], joint)
    panel(f, a, y - 0.084, b, y - 0.048, 0.18, 0x918b86)
  }
  for (const x of [a - 0.05, b]) f.box(x, 10.98, 0.045, x + 0.05, 11.75, 0.18, wall)
}

// The head and returns are visible in front of the channels. The broken band
// in the bottom field changes the value of the glass, not the rib profile.
function channels({ face, box }, { screen: [l, r], rails }) {
  const glass = [0x486165, 0x6f878c, 0x91a8b1, 0xc8dbe0, 0xd3e2e5]
  const pitch = (r - l - 0.18) / 38
  box(l, 3.32, -0.79, r, 25.1, -0.56, steel)
  for (let i = 0; i < 5; i++) {
    const y = rails[i], h = rails[i + 1]
    for (let j = 0; j < 38; j++) {
      const x = l + 0.09 + j * pitch, X = x + pitch
      function segment(bottom, top, color) {
        const strip = (a, b, s, t, light) =>
          face([[a, bottom, s], [b, bottom, t], [b, top, t], [a, top, s]], color, 0, light)
        strip(x, x + 0.062, -0.49, -0.41, 0.8)
        strip(x + 0.062, X - 0.055, -0.41, -0.41, 1)
        strip(X - 0.055, X, -0.41, -0.49, 1.11)
      }
      if (i === 0 && ((x >= 9 && x < 11.1) || (x >= 12.5 && x < 16.3))) {
        const band = x < 11.1 ? 6.78 : 6.55
        segment(y, band, glass[i])
        segment(band, band + 0.7, 0x637e81)
        segment(band + 0.7, h, glass[i])
      } else segment(y, h, glass[i])
    }
  }
  for (const y of rails) {
    box(l, y - 0.09, -0.55, r, y + 0.08, -0.35, steel)
    box(l, y - 0.035, -0.35, r, y + 0.075, -0.3, 0xc2cacf)
  }
  for (const x of [l, r - 0.11]) box(x, 3.36, -0.57, x + 0.11, 25.08, -0.29, steel)
}

function entry({ box }, { screen: [l, r], canopyTop: h }) {
  box(l, -0.9, -0.87, r, 3.38, -0.72, deep)
  box(l, -0.9, -0.72, r, 0.015, 0, joint)
  for (const [a, b] of [[7, 8.39], [8.39, 9.78], [10.2, 12.33], [12.33, 14.46], [14.89, 16.37]]) {
    box(a, 0.02, -0.73, b, 2.96, -0.63, steel)
    box(a + 0.083, 0.13, -0.63, b - 0.083, 2.81, -0.58, 0x34444e, 9.5)
    box(a + 0.1, 0.74, -0.58, a + 0.14, 1.48, -0.51, 0xbab8b5)
  }
  for (const [a, b] of [[0.91, 6.11], [17.37, 22.82]]) {
    box(a, 1.05, 0, b, 2.23, 0.055, deep)
    for (let j = 0; j < 5; j++) {
      const x = a + 0.17 + (b - a - 0.26) * j / 5
      box(x, 1.15, 0.055, x + 0.87, 2.13, 0.082, 0x3d4b51, 9.5)
    }
  }
  for (const x of [17.37, 21.93]) box(x, -0.2, 0, x + 0.89, 1.06, 0.048, deep)
  for (const x of [5.46, 17.28]) box(x, 3.04, -0.25, x + 0.34, 3.78, 3, joint)
  box(5.08, 3.6, -0.52, 18.14, h, 3.1, steel)
  box(5.02, h - 0.08, -0.23, 18.2, h, 3.15, deep)
  box(5.9, 3.56, -0.12, 17.13, 3.62, 2.91, 0xb3ae9d)
}

export function draw(batch, { ring, fit }) {
  const front = rowFrame(batch, ring[0], ring[1], -0.68)
  shell(front, fit)
  concrete(front, fit)
  grille(front, fit)
  channels(front, fit)
  entry(front, fit)
}
