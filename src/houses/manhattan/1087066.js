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

function concrete({ box, length: w }, { screen: [l, r], terrace }) {
  for (const [x, X] of [[0, l], [r, w]]) {
    box(x, -0.9, -0.86, X, terrace, 0, wall)
    const seams = [3.37, 4.36, 6.79, 9.26, 11.86, 14.34, 16.86, 19.17, 21.62, 24.02]
    for (const h of seams) box(x, h - 0.021, 0, X, h + 0.014, 0.022, joint)
    for (const h of [4.71, 6.34, 7.22, 8.82, 9.71, 11.4, 12.32, 13.9, 14.79, 16.43, 17.27, 20.7]) {
      for (let u = x + 0.55; u < X; u += 1.28) box(u - 0.03, h, 0, u + 0.03, h + 0.06, 0.027, joint)
    }
    box(x, 18.14, 0, X, 19.16, 0.025, joint)
    box(x, 18.07, 0, X, 18.16, 0.17, steel)
  }
  box(l, 25.05, -0.86, r, terrace, 0, wall)
  box(r, 10.79, 0, 19.72, 12.39, 0.13, joint)
  box(r, 10.73, 0, 19.86, 10.85, 0.29, steel)
  for (let i = 0; i < 7; i++) {
    const y = 11.03 + i * 0.112
    box(r + 0.26, y, 0.13, 18.96, y + 0.072, 0.17, deep)
  }
}

// Model the small changes of plane in the milky channels, not a stack of clear windows.
function channels({ face, box }, { screen: [l, r], rails }) {
  const glass = [0x628080, 0x789294, 0x93a8ae, 0xb8ccd4, 0xc1d6dd]
  box(l, 3.32, -0.79, r, 25.1, -0.22, steel)
  for (let i = 0; i < 5; i++) {
    const y = rails[i], h = rails[i + 1]
    for (let j = 0; j < 38; j++) {
      const x = l + 0.09 + (r - l - 0.18) * j / 38, X = x + (r - l - 0.18) / 38
      const strip = (a, b, s, t, light) =>
        face([[a, y, s], [b, y, t], [b, h, t], [a, h, s]], glass[i], 0, light)
      strip(x, x + 0.048, -0.16, -0.08, 0.57)
      strip(x + 0.048, X - 0.039, -0.08, -0.08, 1)
      strip(X - 0.039, X, -0.08, -0.16, 1.22)
    }
  }
  for (const y of rails) {
    box(l, y - 0.09, -0.21, r, y + 0.08, -0.02, steel)
    box(l, y - 0.02, -0.02, r, y + 0.075, 0.012, 0xb3bdc5)
  }
  for (const x of [l, r - 0.11]) box(x, 3.36, -0.24, x + 0.11, 25.08, 0.032, steel)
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
  box(5.08, 3.6, -0.23, 18.14, h, 3.1, steel)
  box(5.02, h - 0.08, -0.23, 18.2, h, 3.15, deep)
  box(5.9, 3.56, -0.12, 17.13, 3.62, 2.91, 0xb3ae9d)
}

export function draw(batch, { ring, fit }) {
  const front = rowFrame(batch, ring[0], ring[1], -0.68)
  shell(front, fit)
  concrete(front, fit)
  channels(front, fit)
  entry(front, fit)
}
