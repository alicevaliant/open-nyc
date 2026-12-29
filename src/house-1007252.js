import { rowFrame } from './row-frame.js'

const brick = 0x895746, limestone = 0xcab798, ivory = 0xebe1c7, ochre = 0xa69072
const metal = 0x312e2a, glass = 0x425361, copper = 0x608777, green = 0x88af99, oxide = 0x33564a

function panel({ face }, l, b, r, t, z, c, kind = 0) {
  face([[l, b, z], [r, b, z], [r, t, z], [l, t, z]], c, kind)
}

// Cut a bay out of a horizontal wall strip. Round arches at the top, low
// segmental heads at the base; the glazing continues behind the spring line.
function strip(f, axes, radius, low, spring, rise, top, depth, base = false) {
  const { box, face, length: w } = f, wall = base ? ivory : limestone
  let start = 0
  for (const x of axes) {
    const l = x - radius, r = x + radius
    panel(f, start, low, l, top, 0, wall)
    start = r
    for (const u of [l, r])
      face([[u, low, 0], [u, spring, 0], [u, spring, -depth], [u, low, -depth]], ochre, 0, 0.74)
    face([[l, low, 0], [r, low, 0], [r, low, -depth], [l, low, -depth]], ochre)
    if (!rise) {
      panel(f, l, spring, r, top, 0, wall)
      face([[l, spring, 0], [r, spring, 0], [r, spring, -depth], [l, spring, -depth]], ochre, 0, 0.52)
      continue
    }
    const curve = (i, extra, z) => [x + (radius + extra) * Math.cos(i * Math.PI / 20),
      spring + (rise + extra) * Math.sin(i * Math.PI / 20), z]
    for (let j = 0; j < 20; j++) {
      const a = curve(j, 0, 0), b = curve(j + 1, 0, 0)
      face([a, b, [b[0], top, 0], [a[0], top, 0]], wall)
      face([a, b, curve(j + 1, 0, -depth), curve(j, 0, -depth)], j % 2 ? ochre : limestone)
      face([[x, spring, -depth], curve(j, 0, -depth), curve(j + 1, 0, -depth)], glass, 9.375)
      const ribbon = (u, v, z, color) => face([curve(j, u, z), curve(j + 1, u, z),
        curve(j + 1, v, z), curve(j, v, z)], color)
      ribbon(-0.098, 0, 0.035 - depth, metal)
      ribbon(0, 0.125, base ? 0.026 : 0.062, ivory)
      if (!base) {
        ribbon(0.125, 0.53, 0.041, j % 2 ? 0xb19d7e : 0xc4b18d)
        face([curve(j, 0.125, 0.056), curve(j + 0.12, 0.125, 0.056),
          curve(j + 0.12, 0.54, 0.056), curve(j, 0.54, 0.056)], ivory)
        ribbon(0.53, 0.6, 0.079, ivory)
      }
    }
    // Keep the independent 4 m storefront overlay on its original plane.
    // Below this fanlight the shop owns the door and glazing, not the study.
    if (base && x === axes[1]) {
      panel(f, l, low, r, spring, 0, metal)
      continue
    }
    panel(f, l, low, r, spring, -depth, glass, 9.375)
    box(l, spring - 0.15, -depth - 0.02, r, spring + 0.035, 0.14 - depth, metal)
    for (const s of [-1, 1]) {
      const a = x + s * radius * 0.39
      box(a - 0.054, low, -depth - 0.02, a + 0.054, spring + 0.91 * rise, 0.11 - depth, metal)
    }
    if (base) {
      box(l, -0.47, -depth - 0.06, r, 0.061, 0.048, ochre)
      box(l, 2.62, -depth, r, 2.78, 0.18 - depth, metal)
      for (const u of [l, r]) box(u - 0.18, spring - 0.15, -0.32, u + 0.18, spring + 0.036, 0.04, ochre)
      for (const u of [x - 0.1, x + 0.1]) box(u - 0.026, 0.8, 0.09 - depth, u + 0.026, 1.43, 0.172 - depth, 0xa89975)
      box(x - 0.05, 0.05, -depth, x + 0.05, 2.65, 0.12 - depth, metal)
    }
  }
  panel(f, start, low, w, top, 0, wall)
}

function arcade(f, { floors, axes, ground }) {
  const { box, length: w } = f
  strip(f, ground, 1.8, -0.56, 3.58, 1.07, 6.12, 0.66, true)
  for (const [i, [low, high]] of floors.entries()) {
    const top = floors[i + 1]?.[0] ?? 23.33
    strip(f, axes, 1.63, low, high, 0, top, 0.38)
    for (const x of axes) {
      const l = x - 1.63, r = x + 1.63, transom = high - 0.87
      panel(f, l, low, r, high, -0.38, i ? glass : 0x3d4041, 9.375)
      box(l, transom, -0.39, r, transom + 0.142, -0.19, metal)
      for (const u of [l + 0.05, x + 0.08, r - 0.05]) box(u - 0.064, low, -0.392, u + 0.064, high, -0.2, metal)
      for (let j = 1; j < 8; j++) {
        const u = l + j * 3.26 / 8
        if (j !== 4) panel(f, u - 0.019, low, u + 0.019, transom, -0.345, metal)
      }
      for (let j = 1; j < 6; j++) {
        const y = low + (transom - low) * j / 6
        panel(f, l, y, r, y + 0.04, -0.321, metal)
      }
      box(l - 0.07, high, -0.12, r + 0.07, high + 0.166, 0.196, ivory)
      box(l - 0.07, top - 0.135, -0.13, r + 0.07, top, 0.15, ivory)
      for (let j = -2; j <= 2; j++) {
        const u = x + j * 0.635
        box(u - 0.245, high + 0.18, -0.036, u + 0.245, top - 0.15, 0.058, ochre)
        panel(f, u - 0.19, high + 0.23, u + 0.19, top - 0.2, 0.084, limestone)
        box(u - 0.083, high + 0.028, 0.08, u + 0.083, high + 0.22, 0.256, ivory)
      }
    }
  }
  strip(f, axes, 1.63, 23.33, 24.71, 1.63, 28.15, 0.48)
  for (const x of [0.92, 5.56, 10.09, 14.56]) {
    box(x - 0.44, 5.97, -0.01, x + 0.44, 24.49, 0.19, limestone)
    for (const u of [x - 0.39, x + 0.39]) {
      for (let j = 0; j < 27; j++) {
        const y = 6.48 + 0.65 * j
        box(u - 0.058, y, 0.144, u + 0.058, y + 0.145, 0.255, ochre)
      }
    }
    box(x - 0.47, 24.42, -0.06, x + 0.47, 24.57, 0.283, ivory)
    box(x - 0.065, 24.57, -0.042, x + 0.065, 27.75, 0.12, ivory)
    box(x - 0.17, 27.46, 0.035, x + 0.17, 27.87, 0.242, ochre)
  }
  for (const [y, h, depth, color] of [[5.55, 5.74, 0.18, ochre], [5.74, 5.99, 0.34, ivory],
    [5.99, 6.12, 0.19, limestone], [27.58, 27.72, 0.139, ivory], [27.72, 27.94, 0.195, ochre],
    [27.94, 28.15, 0.35, ivory]]) box(0, y, -0.19, w, h, depth, color)
  for (let j = 0; j < 53; j++) {
    const x = 0.156 + 0.282 * j
    box(x - 0.071, 5.36, -0.024, x + 0.071, 5.68, 0.246, ivory)
  }
}

// The two rows of dormers stand forward of the steep face. The copper side
// rolls and the cast ridge crest are approximations of the oblique view.
function mansard(f) {
  const { face, box, length: w } = f
  const roof = (x, h, out) => {
    const d = 1.16 * (h - 28.15) / 10.86
    return [x + d * 0.897395 / 61.37637, h, out - d]
  }
  const seam = (l, r, z, c) => face([roof(l, 28.15, z), roof(r, 28.15, z),
    roof(r, 39.01, z), roof(l, 39.01, z)], c)
  seam(0, w, 0, copper)
  for (let j = 1; j < 34; j++) seam(w * j / 34, w * j / 34 + 0.048, 0.034, green)
  for (const l of [0.11, w - 0.52]) {
    seam(l, l + 0.41, 0.062, oxide)
    seam(l + 0.07, l + 0.3, 0.09, green)
    for (let j = 0; j < 11; j++) {
      const y = 28.3 + j * 0.8
      face([roof(l, y, 0.108), roof(l + 0.41, y, 0.108), roof(l + 0.41, y + 0.077, 0.108), roof(l, y + 0.077, 0.108)], ivory)
    }
  }
  for (const [l, r, y, h, z] of [[2.12, 4.57, 28.15, 30.52, 0.133], [4.73, 10.02, 28.15, 30.94, 0.21],
    [10.2, 12.84, 28.15, 30.52, 0.133], [3.19, 4.86, 31.27, 33.98, -0.082],
    [5.08, 9.8, 31.54, 34.31, 0.037], [10.08, 11.82, 31.27, 33.98, -0.082]]) {
    const wide = r - l > 4
    box(l, y, -0.81, r, h, z, oxide)
    panel(f, l + 0.11, y + 0.13, r - 0.11, h - 0.23, z + 0.03, 0x2c363f, 9.375)
    for (const x of [l, r]) box(x - 0.082, y, z - 0.19, x + 0.078, h, z + 0.157, green)
    if (wide) for (let j = 1; j <= 3; j++) {
      const x = l + (r - l) * j / 4
      box(x - 0.056, y + 0.089, z - 0.021, x + 0.056, h - 0.083, z + 0.095, metal)
    }
    box(l - 0.118, h - 0.18, z - 0.14, r + 0.118, h, z + 0.202, green)
    if (wide) {
      box(l - 0.18, h, -0.73, r + 0.18, h + 0.455, z + 0.22, oxide)
      box(l - 0.23, h + 0.455, -0.73, r + 0.23, h + 0.566, z + 0.25, green)
      for (let j = 0; j < 14; j++) panel(f, l + j * (r - l) / 14, h + 0.21, l + j * (r - l) / 14 + 0.14, h + 0.434, z + 0.23, green)
    }
  }
  for (const [l, r, y, t, z] of [[1.94, 4.57, 30.52, 31.23, 0.198], [10.2, 12.98, 30.52, 31.23, 0.198], [4.92, 9.97, 34.88, 36.36, 0.183]]) {
    const x = (l + r) / 2
    face([[l, y, z], [r, y, z], [x, t, z]], oxide)
    for (const u of [l, r]) face([[u, y, z + 0.055], [x, t, z + 0.055], [x, t + 0.16, z + 0.055], [u, y + 0.16, z + 0.055]], green)
  }
  face([[7.45, 35.03, 0.26], [7.98, 35.94, 0.26], [7.45, 36.69, 0.26], [6.92, 35.94, 0.26]], green)
  for (const [y, t, z, color] of [[37.8, 38.16, -0.64, oxide], [38.16, 38.7, -0.42, copper],
    [38.7, 38.81, -0.27, oxide], [38.81, 39.01, -0.14, green]]) box(0, y, -1.92, w, t, z, color)
  const side = (d, y, out) => [w + 0.897395 * d / 61.37637 + out, y, -d]
  face([side(0, 28.16, 0.012), side(1.16, 39, 0.012), side(1.82, 39, 0.012), side(1.8, 28.16, 0.012)], copper)
  face([side(1.8, 33.49, 0.012), side(1.82, 39, 0.012), side(3.2, 37.4, 0.012), side(3.2, 33.49, 0.012)], oxide)
  const port = (i, r) => side(2.18 + r * Math.cos(i * Math.PI / 10), 35 + r * Math.sin(i * Math.PI / 10), 0.045)
  for (let i = 0; i < 20; i++) {
    face([side(2.18, 35, 0.045), port(i, 0.53), port(i + 1, 0.53)], metal)
    face([port(i, 0.53), port(i + 1, 0.53), port(i + 1, 0.69), port(i, 0.69)], green)
  }
  for (let j = 0; j < 42; j++) {
    const x = 0.2 + 0.356 * j
    box(x - 0.074, 38.38, -0.5, x + 0.074, 38.77, -0.247, green)
    if (j % 3 === 0) face([[x - 0.244, 39.01, -0.3], [x + 0.244, 39.01, -0.3],
      [x + 0.11, 39.33, -0.3], [x - 0.11, 39.33, -0.3]], copper)
  }
}

// The cap profiles are fitted to the high returns, not the support frames.
function tank({ face, box }, [x, d, h, r, slope]) {
  const base = h - 6.5, top = h - r * slope
  const point = (j, y) => [x + r * Math.cos(j * Math.PI / 10), y, -d + r * Math.sin(j * Math.PI / 10)]
  for (let j = 0; j < 20; j++) {
    face([point(j, base), point(j + 1, base), point(j + 1, top), point(j, top)], j % 2 ? 0x735a49 : 0x816851)
    face([point(j, top), point(j + 1, top), [x, h, -d]], 0x514d48)
  }
  for (const u of [-1, 1]) for (const v of [-1, 1]) {
    const p = x + u * 0.56 * r, q = -d + v * 0.56 * r
    box(p - 0.09, 34.41, q - 0.09, p + 0.09, base + 0.09, q + 0.09, metal)
  }
}

export function draw(batch, { ring, fit }) {
  const f = rowFrame(batch, ring[0], ring[1], -0.68)
  const { face, length: w } = f, { profile, tanks } = fit
  const edge = (x, d, y) => [x + 0.897395 * d / 61.37637, y, -d]
  for (let j = 1; j < profile.length; j++) {
    const [a, low] = profile[j - 1], [b, high] = profile[j]
    if (j > 1) face([edge(0, a, low), edge(w, a, low), edge(w, b, high), edge(0, b, high)], j < 4 ? copper : 0x756e63)
    for (const x of [0, w]) face([edge(x, a, -0.56), edge(x, b, -0.56), edge(x, b, high), edge(x, a, low)], brick, 0, x ? 0.87 : 0.72)
  }
  const [d, h] = profile.at(-1)
  face([edge(0, d, -0.56), edge(w, d, -0.56), edge(w, d, h), edge(0, d, h)], brick, 0, 0.79)
  arcade(f, fit)
  mansard(f)
  for (const cluster of tanks) tank(f, cluster)
}
