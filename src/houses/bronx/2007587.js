import earcut from 'earcut'
import { rowFrame } from '../../row-frame.js'

// Tremont Baptist Church. Heights above the garden edge, x north along
// each front wall. The tower stands forward of the window gable.
const stone = 0x938e86, trim = 0xc6bdb0, deep = 0x645e58, sill = 0xb1a79a
const glass = 0x524f50, iron = 0x292728, slate = 0x686462

function panel({ face }, l, y, r, h, z, color) {
  face([[l, y, z], [r, y, z], [r, h, z], [l, h, z]], color)
}

// Paired circular arcs from spring to point.
function arch(x, w, spring, top) {
  const h = top - spring, radius = (w * w + h * h) / (2 * w)
  const angle = Math.atan2(h, radius - w)
  return Array.from({ length: 17 }, (_, i) => {
    const a = angle * (1 - Math.abs(i - 8) / 8)
    return [x + Math.sign(i - 8) * (w - radius * (1 - Math.cos(a))), spring + radius * Math.sin(a)]
  })
}

// Cut the returns and trim around the actual opening rather than drawing
// the lights across the wall. Rectangular basement bays have flat lintels.
function opening(f, [x, w, base, spring, top, width, color, kind = 0]) {
  const z = -0.24
  const curve = (t) => top > spring
    ? arch(x, w + t, spring, top + 1.12 * t)
    : [[x - w - t, top + t], [x + w + t, top + t]]
  const ring = (t) => [[x - w - t, base], ...curve(t), [x + w + t, base]]
  const inner = ring(0), outer = ring(width)
  for (let i = 0; i < inner.length; i++) {
    const j = (i + 1) % inner.length, a = inner[i], b = inner[j]
    f.face([[...a, z], [...b, z], [...b, 0.047], [...a, 0.047]], deep, 0, 0.75)
    if (!j) continue
    const c = outer[i], d = outer[j]
    f.face([[...a, 0.047], [...b, 0.047], [...d, 0.047], [...c, 0.047]], i % 3 ? trim : sill)
    f.face([[...c, 0], [...d, 0], [...d, 0.047], [...c, 0.047]], sill)
  }
  for (let i = 2; i < inner.length; i++) {
    f.face([inner[0], inner[i - 1], inner[i]].map(p => [...p, z]), color, kind)
  }
  f.box(x - w - width, base - 0.115, -0.2, x + w + width, base, 0.098, trim)
  return inner
}

function wall(f, outline, lights) {
  const loops = [outline, ...lights.map(light => opening(f, light))]
  const pts = loops.flat(), holes = []
  let n = 0
  for (const loop of loops.slice(0, -1)) holes.push(n += loop.length)
  const triangles = earcut(pts.flat(), holes)
  for (let i = 0; i < triangles.length; i += 3) {
    f.face(triangles.slice(i, i + 3).map(k => [...pts[k], 0]), stone)
  }
  // Irregular grey courses. Clip even the joints to each arch.
  const height = Math.max(...outline.map(p => p[1]))
  for (let i = 0; i * 0.193 < height; i++) {
    const y = i * 0.193, xs = []
    for (const loop of loops) {
      let [u, h] = loop.at(-1)
      for (const [v, t] of loop) {
        if ((h > y) !== (t > y)) xs.push(u + (v - u) * (y - h) / (t - h))
        u = v
        h = t
      }
    }
    xs.sort((a, b) => a - b)
    for (let j = 1; j < xs.length; j += 2) {
      const l = xs[j - 1], r = xs[j]
      panel(f, l, y, r, y + 0.015, 0.009, 0x736e68)
      let a = l + 0.13 + (i * 13 % 17) * 0.051
      while (a + 0.48 < r) {
        const b = Math.min(r - 0.1, a + 0.44 + 0.19 * Math.cos(i + 5 * a))
        panel(f, a, y + 0.024, b, y + 0.181, 0.012, (i + j) % 3 ? 0xa39e96 : 0x827c74)
        a = b + 0.61 + (i % 4) * 0.24
      }
    }
  }
}

function grille(f, x, w, base, head, bars) {
  for (let i = 1; i < bars; i++) {
    const u = x + w * (2 * i / bars - 1)
    panel(f, u - 0.017, base, u + 0.017, head, -0.057, iron)
  }
  for (const y of [head - 0.74, head - 0.84, base + 0.38]) {
    f.box(x - w, y, -0.09, x + w, y + 0.043, -0.032, iron)
  }
}

function ringlet({ face }, x, y, r, z, color) {
  const point = (i, s) => [x + s * Math.sin(i * Math.PI / 6), y + s * Math.cos(i * Math.PI / 6), z]
  for (let i = 0; i < 12; i++) {
    face([point(i, r), point(i + 1, r), point(i + 1, r - 0.049), point(i, r - 0.049)], color)
  }
}

// Five paired roundels in the frieze below the belfry.
function belfry(f) {
  const { box } = f
  box(0.67, 18.58, -0.08, 5.29, 21.12, 0.085, deep)
  for (const y of [18.61, 19.01, 20.52, 21.02]) box(0.65, y, 0, 5.3, y + 0.083, 0.165, sill)
  for (let j = 0; j < 5; j++) {
    const x = 1.235 + j * 0.875
    box(x - 0.401, 19.14, 0.07, x + 0.401, 20.92, 0.117, stone)
    for (const y of [19.5, 20.13]) {
      ringlet(f, x, y, 0.309, 0.143, 0x47423e)
      ringlet(f, x, y, 0.239, 0.148, sill)
    }
  }
  for (const x of [1.68, 4.49]) {
    for (let i = 0; i < 12; i++) {
      const y = 21.43 + i * 0.268, w = i === 11 ? 0.26 : 0.414
      box(x - w, y, -0.231, x + w, y + 0.093, -0.083, 0xa19a8f)
    }
    for (let i = -2; i <= 2; i++) {
      const u = x + i * 0.284
      panel(f, u - 0.022, 24.99 - Math.abs(i) * 0.283, u + 0.022, 25.75, 0.056, deep)
    }
  }
}

const louvers = [1.68, 4.49].map(x => [x, 0.425, 21.34, 24.13, 24.76, 0.175, iron])

function tower(f) {
  const { box, length: w } = f
  wall(f, [[0, -0.83], [w, -0.83], [w, 25.75], [0, 25.75]], [
    [2.95, 0.983, 0.09, 3.39, 3.39, 0.24, 0x45403e],
    ...[1.91, 3, 4.09].map(x => [x, 0.383, 6.17, 7.94, 8.61, 0.161, 0x363433, 9.375]),
    [2.99, 0.96, 10.71, 14.36, 16.1, 0.445, glass, 9.25],
    ...louvers,
  ])
  grille(f, 2.95, 0.983, 0.09, 3.39, 12)
  box(2.92, 10.71, -0.204, 3.048, 14.37, -0.08, deep)
  for (const y of [11.23, 12.68, 14.05, 14.31]) box(2.04, y, -0.211, 3.94, y + 0.052, -0.107, iron)
  for (const [x, y] of [[2.99, 15.44], [2.78, 15.15], [3.2, 15.15], [2.99, 14.89]]) {
    ringlet(f, x, y, 0.27, -0.058, sill)
  }
  belfry(f)
  // The north return is visible in the gap between tower and gable.
  const side = {
    face: (pts, ...args) => f.face(pts.map(([x, y, z]) => [w + z, y, -x]), ...args),
    box: (l, y, z, r, h, d, ...args) => box(w + z, y, -r, w + d, h, -l, ...args),
  }
  wall(side, [[0, -0.83], [5.92, -0.83], [5.92, 25.75], [0, 25.75]], [
    [2.88, 0.87, 10.71, 14.36, 16.1, 0.34, glass, 9.375], ...louvers,
  ])
  belfry(side)
  for (const t of [f, side]) {
    for (const y of [4.39, 10.06]) t.box(0, y, -0.021, w, y + 0.432, 0.087, sill)
    for (const x of [0.334, w - 0.334]) {
      for (const [base, top, projection] of [[-0.82, 4.8, 0.364], [4.8, 10.49, 0.29], [10.49, 21, 0.214], [21, 25.75, 0.176]]) {
        t.box(x - 0.371, base, -0.141, x + 0.371, top, projection, stone)
        t.box(x - 0.393, top - 0.18, -0.161, x + 0.393, top, projection + 0.043, trim)
      }
      for (let i = 0; i < 132; i++) {
        const y = i * 0.193
        panel(t, x - 0.37, y, x + 0.37, y + 0.016, (y < 4.8 ? 0.364 : y < 10.49 ? 0.29 : y < 21 ? 0.214 : 0.176) + 0.01, deep)
      }
    }
  }
  // Solid south and rear faces; expose the roof behind the parapet.
  f.face([[0, -0.83, 0], [0, -0.83, -5.92], [0, 25.75, -5.92], [0, 25.75, 0]], stone, 0, 0.75)
  panel(f, 0, -0.83, w, 25.75, -5.92, stone)
  f.face([[0, 25.75, 0], [w, 25.75, 0], [w, 25.75, -5.92], [0, 25.75, -5.92]], slate, 5)
  for (const z of [0, -5.92]) {
    box(-0.114, 25.72, z - 0.19, w + 0.114, 26.94, z + 0.19, stone)
    box(-0.216, 25.82, z - 0.271, w + 0.216, 26.09, z + 0.271, sill)
    for (const x of [0.31, w - 0.31]) {
      box(x - 0.375, 25.74, z - 0.311, x + 0.375, 27.36, z + 0.311, stone)
      box(x - 0.4, 27.36, z - 0.336, x + 0.4, 27.43, z + 0.336, trim)
    }
  }
  for (const x of [0, w]) {
    box(x - 0.18, 25.73, -5.86, x + 0.18, 26.93, -0.06, stone)
    box(x - 0.27, 25.81, -5.88, x + 0.27, 26.1, -0.05, sill)
  }
  for (let i = 0; i < 7; i++) {
    const a = 0.897 + i * 0.637
    for (const z of [0, -5.92]) box(a, 26.93, z - 0.188, a + 0.335, 27.14, z + 0.188, sill)
    for (const x of [0, w]) box(x - 0.18, 26.91, -a - 0.335, x + 0.18, 27.14, -a, sill)
  }
}

function greatWindow(f) {
  const { box, length: w } = f
  const basement = [[1.18, 0.38, 1.2], [3.63, 0.62, 0.51], [5.49, 0.51, 0.13], [7.34, 0.62, 0.51]]
  wall(f, [[0, -0.81], [w, -0.81], [w, 10.23], [w / 2, 17.46], [0, 10.23]], [
    ...basement.map(([x, a, base], i) => [x, a, base, 3, 3, 0.19, i === 2 ? iron : 0x807c74, 9.375]),
    [5.49, 2.44, 5.33, 8.56, 13.13, 0.49, glass, 9.375],
  ])
  for (const [x, a, base] of basement) grille(f, x, a, base, 3, a < 0.4 ? 5 : 9)
  box(0, 3.72, -0.034, w, 4.13, 0.066, sill)
  box(0, 8.2, -0.034, 2.64, 8.56, 0.064, sill)
  box(8.34, 8.2, -0.034, w, 8.56, 0.064, sill)
  // Four tall panes divided by projecting metalwork; shorten the three
  // highest transoms as the arch closes.
  for (const x of [4.27, 5.49, 6.71]) {
    const top = x === 5.49 ? 13.11 : 11.99
    box(x - 0.045, 5.34, -0.23, x + 0.045, top, -0.078, iron)
    panel(f, x - 0.02, 5.34, x + 0.02, top, -0.067, 0x948f85)
  }
  for (const [y, a] of [[5.99, 2.427], [7.31, 2.427], [8.52, 2.427], [9.81, 2.287], [11.12, 1.83], [12.25, 0.982]]) {
    box(5.49 - a, y - 0.042, -0.229, 5.49 + a, y + 0.041, -0.105, iron)
    panel(f, 5.49 - a, y + 0.012, 5.49 + a, y + 0.03, -0.091, sill)
  }
  for (const x of [3.107, 6.789]) {
    panel(f, x, 5.394, x + 1.09, 5.441, -0.109, sill)
    for (const a of [x, x + 1.06]) panel(f, a, 5.41, a + 0.031, 5.965, -0.11, sill)
  }
  box(w - 0.37, -0.81, 0.08, w - 0.29, 10.41, 0.177, deep)
}

// Five projecting gables around the high nave. The shorter return
// ridges terminate in the hip planes, below each raised stone verge.
function gable(f, a, b, ridge, crest, height, front = false) {
  const mid = [(a[0] + b[0]) / 2, crest, (a[2] + b[2]) / 2]
  if (!front) {
    f.face([[a[0], -0.82, a[2]], [b[0], -0.82, b[2]], b, a], stone, 0, 0.86)
    f.face([a, b, mid], stone, 0, 0.86)
    const band = (p, h, reach) => [p[0] - (b[2] - a[2]) * reach, h, p[2] + (b[0] - a[0]) * reach]
    for (let i = 1; i < 49; i++) {
      const y = i * 0.193
      f.face([band(a, y, 0.002), band(b, y, 0.002), band(b, y + 0.014, 0.002), band(a, y + 0.014, 0.002)], deep)
    }
    for (const y of [3.72, 8.2]) {
      f.face([band(a, y, 0.004), band(b, y, 0.004), band(b, y + 0.38, 0.004), band(a, y + 0.38, 0.004)], sill, 0, 0.85)
    }
  }
  const t = (height - (a[1] + b[1]) / 2) / (ridge[1] - (a[1] + b[1]) / 2)
  const peak = [mid[0], height, mid[2]]
  const meet = [mid[0] * (1 - t) + ridge[0] * t, height, mid[2] * (1 - t) + ridge[2] * t]
  const shift = ([x, y, z]) => [x + (b[2] - a[2]) * -0.023, y, z + (b[0] - a[0]) * 0.023]
  for (const p of [a, b]) {
    f.face([p, peak, meet], slate, 5, p === a ? 0.92 : 0.8)
    const cap = ([x, y, z], rise) => [x - (b[2] - a[2]) * 0.008, y + rise, z + (b[0] - a[0]) * 0.008]
    const low = cap(p, front ? 0.68 : 0.04), high = cap(mid, 0.04)
    const foot = ([x, y, z]) => [x, y - 0.214, z]
    f.face([low, high, shift(high), shift(low)], sill)
    f.face([shift(low), shift(high), shift(peak), shift(p)], stone)
    f.face([low, high, foot(high), foot(low)], trim)
    f.face([foot(low), foot(high), shift(foot(high)), shift(foot(low))], deep)
    f.face([low, shift(low), shift(foot(low)), foot(low)], sill)
  }
}

export function draw(m, { ring }) {
  const f = rowFrame(m, ring[0], ring[1], -0.68)
  tower(f)
  greatWindow(rowFrame(m, ring[2], ring[3], -0.68))
  // Local points [along tower, elevation, out]. The chamfers and
  // small flat southwest extension follow the matched tile corners.
  const a = [5.85, 9.55, -3.647], b = [16.861, 9.55, -3.51]
  const c = [22.367, 10.32, -9.394], d = [21.954, 10.32, -18.031]
  const e = [17.033, 9.73, -23.227], g = [5.574, 9.73, -23.296]
  const peak = [12.6, 21.54, -13.43], end = [-0.94, 21.54, -13.43]
  for (const [s, t, crest, height] of [[b, c, 15.71, 14.94], [c, d, 15.75, 14.95], [d, e, 15.74, 14.93]]) {
    f.face([s, t, peak], slate, 5, 0.89)
    gable(f, s, t, peak, crest, height)
  }
  gable(f, a, b, [11.45, 21.54, -13.43], 17.46, 16.41, true)
  gable(f, e, g, [11.26, 21.54, -13.43], 17.38, 16.41)
  const s = [-0.826, 12.33, -5.368], t = [-1.076, 9.73, -23.37]
  f.face([a, b, peak, end], slate, 5)
  f.face([a, end, s], slate, 5)
  f.face([e, g, end, peak], slate, 5, 0.86)
  f.face([g, t, end], slate, 5, 0.86)
  f.face([s, end, t], stone, 0, 0.76)
  const base = p => [p[0], -0.82, p[2]]
  f.face([s, t, base(t), base(s)], stone, 0, 0.76)
  f.face([s, a, base(a), base(s)], stone)
  f.face([t, g, base(g), base(t)], stone)
  const terrace = [[-1.101, 9.25, -25.016], [5.746, 9.25, -25.154], [5.574, 9.25, -23.296], [-1.076, 9.25, -23.37]]
  f.face(terrace, slate, 5)
  for (let i = 0; i < 4; i++) {
    const u = terrace[i], v = terrace[(i + 1) % 4]
    f.face([u, v, base(v), base(u)], stone, 0, 0.81)
  }
}
