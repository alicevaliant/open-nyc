import { TILE } from './geo.js'
import { rowFrame } from './row-frame.js'

const brick = 0xa85645,
  chalk = 0xeee9df,
  shadow = 0xb9aca0,
  white = 0xf7f4e8,
  iron = 0x24242a,
  brass = 0xba8a51

// Rectified opening edges on Grove: left, sill, right, head. The right-hand
// hole takes the door, its recessed lining and the whole overlight.
const basement = [[0.66, 0.04, 1.5, 1], [2.61, 0.04, 3.45, 1]]
const entry = [4.39, 1.55, 5.51, 4.31]
const windows = [
  [0.63, 2.24, 1.6, 4.16], [2.55, 2.28, 3.53, 4.19],
  [0.65, 5.67, 1.59, 7.5], [2.55, 5.71, 3.53, 7.53], [4.42, 5.71, 5.39, 7.54],
  [0.68, 9, 1.62, 10.59], [2.56, 9.01, 3.51, 10.62], [4.45, 9.03, 5.41, 10.62],
]

function panel(f, l, y, r, h, z, color, kind = 0) {
  f.face([[l, y, z], [r, y, z], [r, h, z], [l, h, z]], color, kind)
}

function facade(f, top) {
  const holes = [...basement, ...windows, entry]
  // Split the courses at the actual sills and heads. No backing wall runs
  // across a light, including the slots behind the two basement grilles.
  const base = 1.55
  const lines = new Set([-1.4, base, top])
  for (const [, y, , h] of holes) {
    lines.add(y)
    lines.add(h)
  }
  for (let i = 1; base + i * 0.076 < top; i++) lines.add(base + i * 0.076)
  const heights = [...lines].sort((a, b) => a - b)
  for (let j = 1; j < heights.length; j++) {
    const y = heights[j - 1], h = heights[j]
    const cuts = [0, f.length]
    for (const [l, sill, r, head] of holes) if (y >= sill && h <= head) cuts.push(l, r)
    cuts.sort((a, b) => a - b)
    const row = Math.round((h - base) / 0.076)
    for (let k = 0; k < cuts.length; k += 2) {
      const l = cuts[k], r = cuts[k + 1]
      if (h <= base) {
        panel(f, l, y, r, h, 0, 0xdcd9d2)
        continue
      }
      const joint = Math.abs(h - base - row * 0.076) < 0.001 ? Math.min(0.009, (h - y) / 2) : 0
      const tint = [brick, 0x9f5041, 0xad5947, 0xa55244, 0xaa5744][(row + k) % 5]
      panel(f, l, y, r, h - joint, 0, tint)
      if (joint) panel(f, l, h - joint, r, h, 0, 0xc7866c)
      // Pick out a few staggered perpends rather than tile every stretcher.
      for (let x = 0.11 * ((row * 5) % 8); x < r - 0.03; x += 0.88) {
        if (x > l + 0.03) panel(f, x, y, x + 0.009, h - joint, 0.007, 0xbd745e)
      }
    }
  }
  for (const hole of holes) {
    const [l, y, r, h] = hole
    const d = hole === entry ? -0.38 : -0.17
    const edge = [[l, y], [r, y], [r, h], [l, h]]
    for (let j = 0; j < 4; j++) {
      const a = edge[j], b = edge[(j + 1) % 4]
      f.face([[...a, 0], [...b, 0], [...b, d], [...a, d]], chalk, 0, [0.85, 0.68, 0.48, 0.73][j])
    }
  }
}

function sash(f, [l, y, r, h], i) {
  const { box } = f
  const x = (r + l) / 2, mid = (y + h) / 2
  const small = i < 0, raised = i === 3 ? 0.18 : 0
  const warm = i === 3 || i === 6
  const glass = small ? 0x444c4d : i < 2 ? 0x384959 : warm ? 0xb19c81 : 0x81929e
  panel(f, l, y + raised, r, h, -0.17, glass, warm ? 9.25 : 9.375)
  if (raised) panel(f, l, y, r, y + raised, -0.17, 0x1e1a1a)
  for (const a of [l, r - 0.061]) box(a, y, -0.178, a + 0.061, h, -0.036, chalk)
  for (const b of [y + raised, h - 0.06]) box(l + 0.06, b, -0.16, r - 0.06, b + 0.06, -0.045, chalk)
  box(l + 0.06, mid - 0.026, -0.16, r - 0.06, mid + 0.026, -0.065, shadow)
  for (let j = 1; j <= 2; j++) {
    const a = l + 0.06 + (j * (r - l - 0.12)) / 3
    panel(f, a - 0.009, y + raised, a + 0.009, h, -0.115, white)
  }
  if (small) {
    box(l - 0.05, h, -0.04, r + 0.05, h + 0.064, 0.047, shadow)
    for (let j = 0; j < 10; j++) {
      const a = l + 0.021 + ((r - l - 0.042) * j) / 9
      box(a - 0.012, 0.02, 0.056, a + 0.012, 1.03, 0.082, iron)
    }
    for (const b of [0.13, 0.95]) box(l - 0.04, b, -0.02, r + 0.04, b + 0.034, 0.091, iron)
    return
  }
  for (const b of [(mid + h) / 2, (mid + y + raised) / 2]) {
    panel(f, l + 0.06, b - 0.01, r - 0.06, b + 0.01, -0.101, white)
  }
  box(l - 0.074, y - 0.115, -0.05, r + 0.074, y, 0.135, chalk)
  box(l - 0.11, h, -0.025, r + 0.11, h + 0.13, 0.084, chalk)
  box(l - 0.15, h + 0.13, -0.017, r + 0.15, h + 0.19, 0.147, white)
  box(l - 0.18, h + 0.19, -0.027, r + 0.18, h + 0.264, 0.161, 0xd5ccbe)
  box(l - 0.22, h + 0.264, -0.03, r + 0.22, h + 0.333, 0.219, white)
  if (i === 7) {
    // The projecting unit in the upper right light sits on two dark feet.
    for (const a of [x - 0.17, x + 0.14]) box(a, y, -0.1, a + 0.03, y + 0.055, 0.22, iron)
    box(x - 0.216, y + 0.055, -0.14, x + 0.216, y + 0.38, 0.248, chalk)
    for (let j = 0; j < 7; j++) {
      const b = y + 0.093 + j * 0.036
      panel(f, x - 0.176, b, x + 0.176, b + 0.022, 0.254, 0x797575)
    }
  }
}

function shutter(f, l, y) {
  const r = l + 0.36, h = y + 1.81
  f.box(l, y, 0.017, r, h, 0.082, 0x1b2124)
  for (const b of [y + 0.067, y + 0.962]) {
    for (let j = 0; j < 13; j++) {
      const a = b + j * 0.061
      f.face([[l + 0.04, a, 0.103], [r - 0.04, a, 0.103],
        [r - 0.04, a + 0.053, 0.082], [l + 0.04, a + 0.053, 0.082]], 0x303538)
    }
  }
  for (const b of [y + 0.15, h - 0.15]) f.box(l, b, -0.02, r, b + 0.04, 0.023, iron)
}

// A ring in the plane of the door (or, rotated, in a stair end post).
function loop(f, x, y, z, radius, tint, side = false) {
  const at = (i, r) => {
    const a = (i * Math.PI) / 6
    const d = r * Math.cos(a), h = y + r * Math.sin(a)
    return side ? [x, h, z + d] : [x + d, h, z]
  }
  for (let i = 0; i < 12; i++) {
    f.face([at(i, radius), at(i + 1, radius), at(i + 1, radius - 0.017), at(i, radius - 0.017)], tint)
  }
}

function doorway(f) {
  const { box } = f
  const [l, y, r, h] = entry, x = (l + r) / 2
  // The narrow timber leaf is well behind the two broad pilasters.
  panel(f, l, y, r, 3.99, -0.38, 0x583320)
  for (const a of [l, r - 0.135]) {
    box(a, y, -0.39, a + 0.135, 3.99, -0.094, chalk)
    box(a + 0.021, y, -0.1, a + 0.107, 3.72, -0.063, white)
  }
  box(l, 3.68, -0.36, r, 4, -0.078, chalk)
  box(l, 3.71, -0.08, r, 3.775, -0.041, white)
  box(l, 3.95, -0.28, r, 4.02, -0.028, white)
  panel(f, l, 4, r, h, -0.38, 0x2f383a, 9.375)
  for (let j = 1; j < 3; j++) {
    const a = l + (j * (r - l)) / 3
    box(a - 0.016, 4, -0.384, a + 0.016, h, -0.293, chalk)
  }
  for (const a of [l - 0.29, r]) {
    box(a, 1.32, -0.027, a + 0.29, 4.1, 0.161, chalk)
    box(a - 0.017, 4.1, -0.033, a + 0.307, 4.15, 0.2, shadow)
    box(a - 0.009, 4.15, -0.029, a + 0.299, 4.28, 0.187, white)
    box(a - 0.034, 4.28, -0.042, a + 0.324, 4.35, 0.236, chalk)
  }
  box(4.075, 4.31, -0.04, 5.824, 5.01, 0.155, chalk)
  box(4.02, 5.01, -0.053, 5.86, 5.087, 0.232, shadow)
  box(3.97, 5.087, -0.05, 5.88, 5.167, 0.336, white)
  box(4.2, 5.167, -0.04, 5.68, 5.225, 0.252, chalk)

  // Four raised fields, beveled into dark rails. The brass slot is below
  // the ring; the handle is at the left edge, not on the center stile.
  for (const a of [x - 0.344, x + 0.079]) {
    for (const [b, top] of [[1.83, 2.34], [2.57, 3.55]]) {
      const edge = (t, z) => [[a + t, b + t, z], [a + 0.265 - t, b + t, z],
        [a + 0.265 - t, top - t, z], [a + t, top - t, z]]
      const outer = edge(0, -0.379), inner = edge(0.041, -0.34)
      for (let j = 0; j < 4; j++) {
        const k = (j + 1) % 4
        f.face([outer[j], outer[k], inner[k], inner[j]], 0x875436, 0, [0.54, 0.82, 1.18, 0.76][j])
      }
      f.face(inner, 0x64351f)
    }
  }
  box(x - 0.422, y, -0.39, x + 0.422, 1.75, -0.357, 0x85715a)
  box(x - 0.118, 2.412, -0.388, x + 0.118, 2.492, -0.334, brass)
  panel(f, x - 0.091, 2.438, x + 0.091, 2.475, -0.329, 0x2c211c)
  box(x - 0.406, 2.4, -0.383, x - 0.353, 2.506, -0.299, brass)
  box(x - 0.025, 3.017, -0.389, x + 0.025, 3.084, -0.302, brass)
  loop(f, x, 2.98, -0.296, 0.072, brass)

  // A single lantern to the right of the door.
  box(5.505, 3.26, -0.1, 5.554, 3.607, 0.206, iron)
  box(5.449, 3.379, 0.18, 5.6, 3.556, 0.317, 0xffda90, 9)
  for (const b of [3.352, 3.556]) box(5.433, b, 0.162, 5.618, b + 0.027, 0.338, iron)
  for (const a of [5.444, 5.59]) box(a, 3.37, 0.308, a + 0.014, 3.565, 0.326, iron)
}

function stoop(f) {
  const { box, face } = f
  const l = 4.035, r = 5.861, rise = 0.222, run = 0.241, landing = 0.432
  const deck = 6 * rise, end = landing + run * 5
  box(4.34, deck, -0.38, 5.56, 1.55, 0.119, 0x635247)
  // Solid side cheeks below the overhanging noses, no coincident risers.
  for (let i = 0; i < 6; i++) {
    const z = end - i * run, h = rise * (i + 1)
    const back = i === 5 ? 0 : z - run
    face([[l, -0.23, z], [l, -0.23, back], [l, h, back], [l, h, z]], 0x827063)
    face([[r, -0.23, z], [r, -0.23, back], [r, h, back], [r, h, z]], 0x716258)
    const low = i ? h - rise : -0.23
    panel(f, l, low, r, h, z, 0x795f51)
    box(l - 0.016, h - 0.048, back, r + 0.016, h, z + 0.03, 0xab9888)
  }
  for (const x of [l + 0.069, r - 0.069]) {
    const foot = end - 0.074, upper = landing - 0.074
    const cap = deck + 0.79
    box(x - 0.032, cap, 0, x + 0.032, cap + 0.06, upper, iron)
    box(x - 0.015, deck, 0.22, x + 0.015, cap, 0.252, iron)
    const rail = (side, h) => [[x + side, cap + h, upper], [x + side, rise + 0.79 + h, foot]]
    for (const a of [-0.031, 0.031]) face([...rail(a, 0), ...rail(a, 0.06).reverse()], iron)
    for (const h of [0, 0.06]) face([...rail(-0.031, h), ...rail(0.031, h).reverse()], 0x363539)
    for (let j = 0; j < 6; j++) {
      const z = foot - j * run, b = (j + 1) * rise
      const t = j === 0 || j === 5 ? 0.034 : 0.018
      box(x - t, b, z - t, x + t, b + 0.816, z + t, iron)
      if (j === 0) {
        box(x - 0.06, b, z - 0.06, x + 0.06, b + 0.109, z + 0.06, iron)
        box(x - 0.047, b + 0.78, z - 0.047, x + 0.047, b + 0.874, z + 0.047, iron)
      }
      if (j < 5) {
        for (const h of [0.32, 0.65]) loop(f, x, b + h, z - run / 2, 0.112, iron, true)
      }
    }
  }
  // Tapered earthenware on the right edge of the landing.
  const pot = (i, h, radius) => [5.531 + Math.cos(i * Math.PI / 5) * radius,
    deck + h, 0.253 + Math.sin(i * Math.PI / 5) * radius]
  for (let i = 0; i < 10; i++) {
    const band = (h, radius) => [pot(i, h, radius), pot(i + 1, h, radius)]
    face([...band(0, 0.108), ...band(0.21, 0.167).reverse()], 0xa65336)
    face([...band(0.21, 0.167), ...band(0.265, 0.183).reverse()], 0xcd754a)
    face([...band(0.265, 0.183), pot(0, 0.237, 0)], 0x55382c)
  }
}

function areaRails(f) {
  const { box } = f
  for (const [l, r] of [[0.065, 1.713], [2.665, 3.992]]) {
    for (const x of [l, r]) {
      box(x - 0.026, -0.08, 1.038, x + 0.026, 1.162, 1.092, iron)
      for (const y of [0.15, 0.99]) box(x - 0.019, y, 0, x + 0.019, y + 0.036, 1.056, iron)
      for (let i = 1; i <= 7; i++) {
        const z = (1.057 * i) / 8
        box(x - 0.011, 0.15, z - 0.011, x + 0.011, 1.106, z + 0.011, iron)
      }
    }
    for (const y of [0.125, 0.295, 0.99]) box(l, y, 1.045, r, y + 0.033, 1.084, iron)
    const count = Math.round((r - l) / 0.134)
    for (let i = 1; i < count; i++) {
      const x = l + ((r - l) * i) / count
      box(x - 0.011, 0.127, 1.052, x + 0.011, 1.136, 1.075, iron)
      const m = x - (r - l) / (2 * count)
      f.face([[m - 0.06, 0.225, 1.065], [m, 0.15, 1.065],
        [m + 0.06, 0.225, 1.065], [m, 0.30, 1.065]], 0x373738)
    }
  }
}

// Trace the bare stems rather than planting foliage across the sashes.
// A triangular section twists with the path; the tips taper to fine twigs.
function vine(f) {
  function branch(path, radius, z) {
    // Ease the longer spans without displacing the measured forks.
    const points = [path[0]]
    for (let i = 1; i < path.length; i++) {
      const [x, y] = path[i - 1], [u, v] = path[i]
      const bend = 0.048 * Math.sin(5 * i + 11 * u)
      points.push([(u + x) / 2 + bend * (v - y), (v + y) / 2 - bend * (u - x)], path[i])
    }
    let prev
    for (let i = 0; i < points.length; i++) {
      const [x, y] = points[i]
      const a = points[Math.max(0, i - 1)], b = points[Math.min(i + 1, points.length - 1)]
      const r = radius * (1 - (0.78 * i) / (points.length - 1))
      const s = r / Math.hypot(b[0] - a[0], b[1] - a[1])
      const dx = (b[1] - a[1]) * s, dy = (a[0] - b[0]) * s
      const d = z + 0.013 * Math.sin(i * 2)
      const section = [[x - dx, y - dy, d], [x, y, d + r], [x + dx, y + dy, d]]
      if (prev) {
        for (let j = 0; j < 3; j++) {
          const k = (j + 1) % 3
          f.face([prev[j], prev[k], section[k], section[j]], [0x594138, 0x7a5d4e, 0x432e2b][j])
        }
      }
      prev = section
    }
  }
  branch([[2.53, -0.05], [2.52, 0.63], [2.36, 1.27], [2.08, 1.69], [1.91, 2.07],
    [2.05, 2.44], [2.23, 3.28], [2.14, 3.91], [2.27, 4.46], [2.48, 4.84], [2.51, 5.29],
    [2.35, 5.92], [2.16, 6.65], [2.13, 7.49], [2.4, 8.11], [2.52, 8.95], [2.38, 9.63],
    [2.09, 10.11], [1.95, 10.87], [2, 11.18]], 0.046, 0.126)
  branch([[2.34, -0.03], [2.42, 0.36], [2.33, 1.05], [2.03, 1.36], [1.49, 1.51],
    [1.18, 1.91], [1.01, 2], [0.66, 1.81], [0.46, 1.42], [0.24, 1.14]], 0.029, 0.117)
  branch([[2.08, 1.69], [2.22, 2.11], [2.02, 2.83], [2.16, 3.56], [2.27, 4.46],
    [1.98, 5.05], [1.54, 5.39], [1.09, 5.16], [0.85, 4.91], [0.49, 4.86]], 0.022, 0.111)
  branch([[1.91, 2.07], [1.41, 1.96], [1.01, 2], [0.47, 2.04], [0.26, 2.17]], 0.018, 0.117)
  branch([[2.36, 1.27], [2.62, 1.59], [2.74, 1.97], [3.53, 2.1], [3.97, 2.27]], 0.016, 0.12)
  branch([[2.51, 5.29], [2.91, 5.48], [3.33, 5.39], [3.94, 5.22], [3.84, 6.16],
    [4.02, 6.79], [3.81, 7.68], [4.04, 8.51], [3.92, 9.07], [4.05, 9.85], [3.78, 10.64],
    [3.99, 11.09], [2.88, 11.14], [2, 11.18]], 0.022, 0.094)
  branch([[2.35, 5.92], [2.32, 6.89], [2.43, 7.61], [2.4, 8.11], [1.92, 8.01],
    [1.51, 8.45], [0.95, 8.61], [0.43, 8.39], [0.16, 8.43]], 0.018, 0.113)
  branch([[2.52, 0.63], [2.38, 0.43], [2.05, 0.21], [1.93, 0], [1.77, -0.05]], 0.023, 0.122)
  branch([[2.05, 2.44], [1.88, 2.66], [1.85, 2.92], [2.05, 3.29], [2.14, 3.91]], 0.016, 0.128)
  branch([[2.27, 4.46], [1.94, 4.18], [1.63, 4.07], [1.43, 4.05], [1.15, 4.09]], 0.014, 0.139)
  branch([[2.48, 4.84], [2.67, 5.05], [3.08, 5.1], [3.51, 5.08], [3.91, 4.91]], 0.016, 0.136)
  branch([[2.51, 5.29], [2.19, 5.42], [2.04, 5.92], [1.79, 6.26], [1.75, 6.66]], 0.019, 0.124)
  branch([[2.13, 7.49], [1.91, 7.87], [1.75, 8.46], [1.48, 8.8], [1.38, 9.23]], 0.015, 0.125)
  branch([[2.16, 6.65], [2.39, 7.14], [2.27, 7.76], [2.14, 8.17], [2.2, 8.94],
    [2.35, 9.44], [2.24, 10.09], [2.09, 10.48], [2.17, 10.82]], 0.021, 0.116)
  branch([[3.94, 5.22], [4.12, 5.56], [4.11, 6.19], [4.27, 6.64], [4.13, 7.11]], 0.017, 0.099)
  branch([[3.81, 7.68], [3.98, 7.99], [3.84, 8.48], [4.02, 9.17], [3.9, 9.83],
    [4.07, 10.27], [3.92, 10.67], [3.45, 11.03]], 0.015, 0.105)
  branch([[2.4, 8.11], [2.9, 8.56], [3.32, 8.42], [4.04, 8.51], [4.44, 8.27]], 0.013, 0.112)
}

function crown(f, h) {
  const { box, length: w } = f
  box(0.31, h - 1.06, -0.018, w - 0.46, h - 0.92, 0.142, white)
  box(0.29, h - 0.92, -0.014, w - 0.44, h - 0.851, 0.184, chalk)
  box(0.318, h - 0.851, -0.021, w - 0.468, h - 0.478, 0.096, 0xede2d0)
  box(0.161, h - 0.478, -0.03, w - 0.199, h - 0.381, 0.205, shadow)
  box(0.097, h - 0.381, -0.014, w - 0.158, h - 0.289, 0.266, chalk)
  box(0.038, h - 0.289, -0.024, w - 0.089, h - 0.108, 0.341, white)
  box(0.003, h - 0.108, -0.027, w, h, 0.382, 0x363339)
}

export function draw(m, { ring, fit }) {
  const [a, b] = ring
  const f = rowFrame(m, a, b, -0.68)
  const { face, box } = f
  const { frontHeight, slope } = fit
  // Use both mapped rear corners, not a shared nominal house depth.
  const unit = TILE / 4096
  const u = ((b[0] - a[0]) * unit) / f.length, v = ((b[1] - a[1]) * unit) / f.length
  const roof = ring.map(([i, j]) => {
    const dx = (i - a[0]) * unit, dz = (j - a[1]) * unit
    const d = dx * v - dz * u
    return [dx * u + dz * v, frontHeight + d * slope, -d]
  })
  face(roof, 0x817875, 5)
  const bottom = ([x, , z]) => [x, -1.4, z]
  for (let i = 1; i < 4; i++) {
    const p = roof[i], q = roof[(i + 1) % 4]
    face([p, q, bottom(q), bottom(p)], brick, 0, 0.74)
  }
  // The narrow group above the aft roof is clear of the shared wall.
  box(5.52, 11, -10.04, 6.01, 12.57, -8.94, 0x8c493d)
  box(5.572, 12.57, -9.79, 5.95, 13.49, -9.04, brick)
  box(5.522, 13.49, -9.84, 6, 13.64, -8.99, 0x74635b)
  facade(f, frontHeight)
  crown(f, frontHeight)
  for (const opening of basement) sash(f, opening, -1)
  windows.forEach((opening, i) => sash(f, opening, i))
  shutter(f, 0.249, 2.32)
  shutter(f, 2.165, 2.36)
  shutter(f, 3.557, 2.36)
  doorway(f)
  stoop(f)
  areaRails(f)
  vine(f)
}
