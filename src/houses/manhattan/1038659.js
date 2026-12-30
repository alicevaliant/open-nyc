import { rowFrame } from '../../row-frame.js'

const ash = 0xa9a6a0, grout = 0x9a9590, stone = 0xbeb9b0
const flange = 0x583e38, steel = 0x433337, shadow = 0x2d2930
const sky = [0x738997, 0x647e8a, 0x708290, 0x8195a6]
const garden = [0x49565c, 0x596665, 0x405058, 0x51626c, 0x52626a]

// x along 42nd Street, d back towards 43rd. Follow the small taper of the map ring.
export function draw(batch, spec) {
  const [a, b, c, e] = spec.ring
  const { face, length: w } = rowFrame(batch, a, b, -0.68)
  const scale = w / Math.hypot(b[0] - a[0], b[1] - a[1]) ** 2
  const far = ([x, z]) => [
    ((x - a[0]) * (b[0] - a[0]) + (z - a[1]) * (b[1] - a[1])) * scale,
    ((x - a[0]) * (b[1] - a[1]) - (z - a[1]) * (b[0] - a[0])) * scale,
  ]
  const [l, dl] = far(e), [r, dr] = far(c)
  function point(x, y, d) {
    const s = x / w, t = d / 52
    return [x + (l + (r - l - w) * s) * t, y, -(dl + (dr - dl) * s) * t]
  }
  // The two elevations turn at the same corner. Depth is positive inward on each.
  function elevation(east) {
    const p = east ? (x, y, d) => point(w - d, y, x) : point
    function block(x, end, y, top, d, back, tone, kind = 0) {
      const front = (t) => [p(x, y, t), p(end, y, t), p(end, top, t), p(x, top, t)]
      const near = front(d), far = front(back)
      face(near, tone, kind)
      if (back === d) return
      face(far, tone, kind, 0.86)
      for (let i = 0; i < 4; i++) {
        const j = (i + 1) % 4
        face([near[i], near[j], far[j], far[i]], tone, kind, [0.55, 0.81, 1.03, 0.76][i])
      }
    }
    return block
  }
  const south = elevation(false), east = elevation(true)
  south(0, w - 1.46, -0.7, 48.02, 21.25, 52, ash)
  south(0, 25, -0.7, 48.02, 1.45, 21.25, ash)
  south(25, w - 4.15, -0.7, 38.1, 4.42, 21.25, shadow)
  south(25, w, 38.1, 48.02, 0.55, 21.25, shadow)
  south(0, w, 47.98, 48.03, 0.35, 52, 0x787475, 5)
  south(0, w, 48.01, 49.22, 51.1, 52, ash)
  south(0, 1.02, 48.01, 49.22, 0, 51.1, ash)
  // Roof returns cluster on two outer levels, with a long high block on the west.
  south(8.35, 47.86, 48, 48.96, 6.32, 42, 0x666464, 5)
  south(0, 9.82, 47.9, 59.18, 22, 42.12, 0x93908a)
  south(13.6, 44.65, 48.91, 50.16, 10.3, 32, 0x829297, 5)
  south(17.55, 40, 50.12, 51.88, 17.42, 24.91, 0x74868c, 5)
  for (let i = 0; i <= 6; i++) {
    const x = 17.55 + i * 3.74
    south(x - 0.14, x + 0.14, 50.15, 53.59, 17.3, 25.05, steel)
    for (const d of [10.4, 25.05]) south(x - 0.1, x + 0.1, 50.1, 51.61, d, d + 6.92, flange)
  }
  for (const d of [17.35, 24.84]) south(17.42, 40.13, 51.86, 53.37, d, d + 0.18, flange)

  // Pale ashlar screens frame the suspended offices; the corner blade returns into shadow.
  function pier(add, x, end, depth) {
    add(x, end, -0.73, 49.28, 0, depth, stone)
    for (let i = 1; i < 65; i++) {
      const y = i * 0.755
      add(x, end, y, y + 0.022, -0.015, -0.015, grout)
      for (let j = x + (i % 2 ? 1.83 : 0.91); j < end - 0.035; j += 1.83)
        add(j, j + 0.02, y + 0.022, y + 0.755, -0.015, -0.015, 0x979290)
    }
  }
  pier(south, 0, 15.45, 1.5)
  pier(south, 19.87, 25, 4.46)
  pier(south, 49.67, w, 0.85)
  pier(east, 0.85, 1.02, 4.62)
  east(0.87, 5.66, -0.72, 38.1, 0.49, 4.59, ash)
  pier(east, 21.1, 26.36, 4.67)
  pier(east, 31.83, 52, 1.56)

  function lights(add, a, b, low, high, d, n, row, tones, bar) {
    const step = (b - a) / n
    add(a, b, low, high, d, d, steel)
    for (let i = 0; i < n; i++) {
      const x = a + i * step, tone = tones[(i * 3 + row * 7) % tones.length]
      add(x + 0.055, x + step - 0.055, low + 0.07, high - 0.07, d - 0.023, d - 0.023, tone, 9.375)
      if (i) add(x - bar, x + bar, low, high, d - 0.15, d - 0.03, steel)
    }
  }
  function curtain(add, a, b, d, n) {
    const unit = (b - a) / n
    add(a, b, -0.72, 0.65, d - 0.13, d + 0.16, grout)
    for (let i = 0; i < 9; i++) {
      const low = add === south ? 33.95 : 34.46
      const spacing = add === south ? 3.86 : 3.76
      const y = i ? low - spacing * (9 - i) : 0.62
      lights(add, a, b, y, low - spacing * (8 - i), d, n, i, garden, 0.057)
      add(a, b, y - 0.11, y + 0.27, d - 0.31, d + 0.1, flange)
      add(a, b, y + 0.26, y + 0.32, d - 0.4, d + 0.04, steel)
    }
    for (let i = 3; i < n; i += 3) {
      const x = a + i * unit
      add(x - 0.115, x + 0.115, 0.41, 35.41, d - 0.53, d + 0.05, steel)
      add(x - 0.16, x + 0.16, 0.41, 35.41, d - 0.61, d - 0.51, flange)
    }
    add(a, b, add === south ? 33.93 : 34.44, 36.17, d - 0.52, d + 0.1, shadow)
    lights(add, a, b, 36.17, 37.42, d - 0.15, n * 2, 0, sky, 0.046)
    add(a, b, 37.39, 38.13, d - 0.52, d + 0.1, steel)
  }
  curtain(south, 24.99, w - 4.14, 4.35, 14)
  curtain(east, 4.34, 21.22, 4.09, 9)
  for (const [add, a, b, d] of [[south, 15.44, 19.88, 1.32], [east, 26.35, 31.84, 0.89]]) {
    add(a, b, -0.72, 49, d + 0.04, 1.54, shadow)
    for (let i = 0; i < 10; i++) {
      const y = i * 3.84
      lights(add, a, b, y, y + 3.65, d, 3, i, garden, 0.055)
      add(a, b, y + 3.61, y + 3.87, d - 0.23, d + 0.02, flange)
    }
  }
  function band(add, a, b, n, lower) {
    const low = lower ? 38.21 : 43.11, top = lower ? 41.37 : 46.31
    add(a, b, low - 0.08, lower ? 43.08 : 49, 0.3, 1.5, shadow)
    lights(add, a, b, low + 0.48, top, 0.19, n, +lower, sky, 0.055)
    add(a, b, low - 0.09, low + 0.48, -0.01, 0.45, flange)
    add(a, b, low - 0.16, low - 0.07, -0.16, 0.52, steel)
    add(a, b, top, lower ? 43 : 49.03, 0.08, 0.48, steel)
    if (!lower) add(a, b, 46.92, 48.74, 0.02, 0.18, 0x61717c)
    for (let i = 0; i < n; i += 2) {
      const x = a + ((b - a) * i) / n
      add(x, x + 0.089, low - 0.14, low + 0.53, -0.22, 0.02, flange)
    }
    add(a, a + 0.36, low - 0.23, lower ? 43.1 : 49.08, -0.28, 0.35, flange)
  }
  for (const lower of [true, false]) {
    const eastJoint = lower ? 10.25 : 11.73, southJoint = lower ? 39.97 : 42.04
    band(east, 1.02, eastJoint, lower ? 5 : 6, lower)
    band(east, eastJoint, 21.1, 5, lower)
    band(east, 26.36, 31.83, 3, lower)
    band(south, 15.45, 19.87, 3, lower)
    band(south, 25, southJoint, lower ? 7 : 8, lower)
    band(south, southJoint, 49.67, lower ? 5 : 4, lower)
  }
}
