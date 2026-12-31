import { TILE } from '../../geo.js'
import { wallPlan } from '../../facades.js'
import { rowFrame } from '../../row-frame.js'
import { archHead } from '../../kit/arches.js'
import { panel } from '../../kit/panel.js'
import { corniceBands } from '../../kit/cornice.js'
import { rectReveal, sashFrame } from '../../kit/sash.js'

const iron = 0x302d35, sill = 0xa47463, stone = 0xb6907e, cream = 0xe7e5df
const green = 0x86a9a0, shutter = 0x445d57, shade = 0x57342f
const grade = -0.68

// The blank masonry shader supplies the bond but not the windows.
function frontWall(m, a, b, h, holes) {
  const f = rowFrame(m, a, b, grade)
  const code = wallPlan(f.length, h, 1, f.length, 3, 0, 'blank').code
  function brick(x, y) {
    const point = (i) => (a[i] + (b[i] - a[i]) * x / f.length) * TILE / 4096
    return m.vertex(point(0), y + grade, point(1), 0xbf6960, 3, code, x / 2.39)
  }
  const cuts = [...new Set([-0.5, h, ...holes.flatMap(([, y, , t]) => [y, t])])].sort((u, v) => u - v)
  for (let i = 1; i < cuts.length; i++) {
    const y = cuts[i - 1], top = cuts[i]
    const edges = [0, f.length]
    for (const [l, low, r, high] of holes) if (low <= y && top <= high) edges.push(l, r)
    edges.sort((u, v) => u - v)
    for (let j = 0; j < edges.length; j += 2) {
      const l = edges[j], r = edges[j + 1]
      if (top <= 1.1) panel(f, l, y, r, top, 0, 0xbd9078)
      else m.quad(brick(l, y), brick(r, y), brick(r, top), brick(l, top))
    }
  }
  for (const [l, y, r, t] of holes)
    rectReveal(f, l, y, r, t, { to: -0.35, color: shade, light: [1, 0.81, 0.52, 0.73] })
  return f
}

// Only the top of the west basement opening is visible behind the iron fence.
function basement(f, [l, y, r, h]) {
  panel(f, l, y, r, h, -0.26, 0x303641, 9.375)
  sashFrame(f, l, y, r, h, {
    stiles: [0.069, -0.28, -0.108, 0x897d70],
    rails: [0.063, -0.28, -0.108, 0x897d70], at: [h - 0.063], inset: 0.069,
  })
  for (const t of [0.25, 0.5, 0.75]) {
    const x = l + (r - l) * t
    f.box(x - 0.016, y, -0.267, x + 0.016, h - 0.06, -0.215, 0xa7a392)
  }
  f.box(l + 0.064, 0.28, -0.268, r - 0.064, 0.315, -0.2, 0xa7a392)
}

function sash(f, [l, y, r, h], rows) {
  const { box, face } = f, mid = (y + h) / 2
  sashFrame(f, l, y, r, h, { stiles: [0.065, -0.23, -0.053, cream] })
  for (const [low, high, z] of [[y, mid, -0.17], [mid, h, -0.198]]) {
    panel(f, l + 0.054, low, r - 0.054, high, z, rows === 2 ? 0x748499 : 0x536478, 9.375)
    for (const x of [l + (r - l) / 3, r - (r - l) / 3]) {
      box(x - 0.011, low, z - 0.005, x + 0.011, high, z + 0.023, cream)
    }
    for (let i = 1; i < rows; i++) {
      const t = low + (high - low) * i / rows
      box(l + 0.06, t - 0.011, z - 0.005, r - 0.06, t + 0.011, z + 0.024, cream)
    }
  }
  sashFrame(f, l, y, r, h, {
    rails: [0.056, -0.21, -0.094, cream], at: [y, mid - 0.028, h - 0.056], inset: 0.06,
  })
  box(l - 0.078, y - 0.11, -0.22, r + 0.078, y, 0.103, sill)
  box(l - 0.05, y - 0.146, -0.02, r + 0.05, y - 0.11, 0.066, shade)
  const trap = (z) => [[l, h, z], [r, h, z], [r + 0.082, h + 0.21, z], [l - 0.082, h + 0.21, z]]
  const a = trap(0.034), b = trap(-0.01)
  face(a, stone)
  for (let i = 0; i < 4; i++) {
    const j = (i + 1) % 4
    face([a[i], a[j], b[j], b[i]], stone, 0, i === 0 ? 0.47 : 0.76)
  }
}

function shutters(f, [l, y, r, h]) {
  for (const x of [l - 0.594, r + 0.01]) {
    f.box(x, y, 0, x + 0.582, h, 0.072, shutter)
    for (const [b, t] of [[y + 0.1, y + 0.84], [y + 0.96, y + 1.12], [y + 1.25, h - 0.38], [h - 0.28, h - 0.11]]) {
      panel(f, x + 0.069, b, x + 0.513, t, 0.079, 0x273730)
      f.box(x + 0.091, b + 0.029, 0.076, x + 0.49, t - 0.029, 0.099, 0x526963)
    }
  }
}

function door(f, [l, y, r, h]) {
  const { face, box } = f, x = (l + r) / 2, spring = h - 0.76, head = spring - 0.37
  panel(f, l, y, r, h, -0.34, green)
  for (const side of [-1, 1]) {
    const sideLight = x + side * 0.68
    panel(f, sideLight - 0.12, y + 0.81, sideLight + 0.12, head, -0.31, 0x24323a, 9.375)
    for (const u of [0.51, 0.866]) {
      const p = x + side * u
      box(p - 0.064, y, -0.345, p + 0.064, head, -0.092, green)
      box(p - 0.076, head - 0.077, -0.195, p + 0.076, head, -0.06, 0xb2c9b8)
    }
    box(sideLight - 0.126, y + 0.74, -0.35, sideLight + 0.126, y + 0.81, -0.216, green)
  }
  box(l + 0.044, head, -0.35, r - 0.044, spring, -0.122, green)
  box(l + 0.03, spring - 0.068, -0.13, r - 0.03, spring, -0.043, 0xbcd4c8)
  const arc = (i, radius, z) => [x + radius * Math.cos(i * Math.PI / 20), spring + radius * 0.72 * Math.sin(i * Math.PI / 20), z]
  for (let i = 0; i < 20; i++) {
    face([[x, spring, -0.27], arc(i, 0.816, -0.27), arc(i + 1, 0.816, -0.27)], 0x25373a, 9.375)
    const edge = (a, z, b, d, color) => face([arc(i, a, z), arc(i + 1, a, z), arc(i + 1, b, d), arc(i, b, d)], color)
    edge(0.816, -0.28, 0.816, -0.11, shutter)
    edge(0.816, -0.11, 0.903, -0.068, green)
    edge(0.903, -0.068, 0.952, -0.32, 0x56766d)
  }
  panel(f, x - 0.459, y, x + 0.459, head, -0.266, 0x151a20)
  for (const p of [x - 0.407, x + 0.03]) for (const t of [y + 0.1, y + 1.04]) {
    box(p, t, -0.27, p + 0.377, t + 0.824, -0.233, 0x23242a)
  }
  box(x - 0.162, y + 0.69, -0.24, x + 0.162, y + 0.785, -0.182, 0xbc9560)
  box(l - 0.13, h, -0.02, r + 0.13, h + 0.22, 0.104, 0x885f52)
  box(l - 0.166, h + 0.22, -0.02, r + 0.166, h + 0.287, 0.142, stone)
}

function stoop({ box, face }) {
  box(6.34, -0.11, -0.32, 8.71, 1.1, 0.74, stone)
  for (let i = 1; i <= 5; i++) {
    const z = 0.74 + i * 0.265, top = 1.1 * (6 - i) / 6
    box(6.34, -0.13, z - 0.265, 8.71, top, z, sill)
    box(6.31, top - 0.05, z - 0.264, 8.74, top + 0.002, z + 0.023, stone)
  }
  for (const x of [6.385, 8.665]) {
    const rail = z => 1.84 - 0.692 * Math.max(0, z - 0.74)
    for (const y of [0, -0.12]) {
      const section = z => [[x - 0.022, y + rail(z), z], [x + 0.022, y + rail(z), z],
        [x + 0.022, y + rail(z) + 0.037, z], [x - 0.022, y + rail(z) + 0.037, z]]
      box(x - 0.022, 1.84 + y, 0, x + 0.022, 1.877 + y, 0.74, iron)
      for (let j = 0; j < 4; j++) {
        const l = section(0.74), r = section(2.01), k = (j + 1) % 4
        face([l[j], l[k], r[k], r[j]], iron)
      }
    }
    for (let j = 1; j <= 15; j++) {
      const z = 0.134 * j, t = j === 15 ? 0.032 : 0.013
      box(x - t, rail(z) - 0.92, z - t, x + t, rail(z) + t, z + t, iron)
    }
  }
  for (const y of [0.15, 1, 1.19]) box(0, y, 1.24, 6.39, y + 0.035, 1.28, iron)
  for (let i = 0; i <= 40; i++) {
    const x = 0.046 + i * 0.157, t = i % 10 === 0 ? 0.026 : 0.013
    box(x - t, -0.07, 1.26 - t, x + t, 1.27, 1.26 + t, iron)
    box(x - 0.031, 1.23, 1.229, x + 0.031, 1.287, 1.291, iron)
  }
  for (const [x, width] of [[3.17, 0.61], [4.51, 0.4]]) {
    box(x - width / 2, 1.25, -0.01, x + width / 2, 1.62, 0.053, 0x473d39)
    box(x - width / 2 + 0.03, 1.28, 0.05, x + width / 2 - 0.03, 1.59, 0.064, 0x615044)
  }
}

function dormer(f, x, [eave, slope]) {
  const { box, face } = f, spring = 14.61, glass = -0.515, front = -0.37
  const l = x - 0.411, r = x + 0.411
  // The upper light follows the round head. Return the lining to the
  // recessed glass; carry the projecting lip back into the roof plane.
  archHead(f, { x, spring, radius: 0.411, rise: 0.17, segments: 16 }, ({ fan, band }) => {
    fan(glass, 0x475b68, 9.375)
    band(0, glass, 0, front, 0x919aa2)
    band(0, front, 0.05, front + 0.026, cream)
    band(0.05, front + 0.026, 0.071, front, 0xa3aab1)
    band(0.071, front, 0.32, front, cream)
    band(0.32, front, 0.366, front + 0.027, 0xb7b9bc)
    band(0.366, front + 0.027, 0.366, -5.04, 0x666975)
  })
  box(x - 0.754, 12.61, -0.66, x + 0.754, 12.94, front, cream)
  box(l - 0.069, 12.86, -0.55, r + 0.069, 12.94, front + 0.054, 0xc1c6ca)
  for (const side of [-1, 1]) {
    const p = x + side * 0.5825
    box(p - 0.1715, 12.94, -0.64, p + 0.1715, spring, front, cream)
    box(p - 0.1945, 14.55, -0.66, p + 0.1945, spring, front + 0.047, 0xc9c9ca)
    const soffit = width => [x + side * width, spring]
    face([[...soffit(0.724), -0.66], [...soffit(0.777), -0.66],
      [...soffit(0.777), -4.1], [...soffit(0.724), -4.1]], 0x747e8a)
    const u = x + side * 0.137
    box(u - 0.013, 12.94, glass - 0.005, u + 0.013, 14.77, glass + 0.04, cream)
    // Slight laps read as parallel courses on the exposed triangular cheek.
    const edge = (y, width) => {
      const t = x + side * width
      return [[t, y, -0.64], [t, y, -(y - eave) / slope - 0.08]]
    }
    for (let i = 0; i < 7; i++) {
      const low = spring - (i + 1) * 0.26
      const [a, b] = edge(low, 0.752), [c, d] = edge(low + 0.26, 0.724)
      face([a, b, d, c], 0xbac3cf)
      const [e, g] = edge(low, 0.724)
      face([a, b, g, e], 0x747e8a)
    }
  }
  panel(f, l, 12.94, r, spring, glass, 0x475b68, 9.375)
  for (const t of [13.42, 13.87, 14.3]) box(l, t, glass - 0.006, r, t + (t === 13.87 ? 0.05 : 0.023), glass + 0.05, cream)
}

function shell(f, fit) {
  const { box, face, length } = f
  const [a, b, c, e] = fit.planes, ridge = (c - a) / (b - e)
  // The gable ends slope slightly out of square; keep the notched rear outline.
  const left = d => -0.13561 * d / 15.41423, right = d => length - 0.42943 * d / 18.60104
  const depth = 15.595 + (15.595 - 15.41423) * (right(15.7) - 5.31135) / 5.447
  const roof = (x, d) => [x, Math.min(a + b * d, c + e * d), -d]
  const l = roof(left(ridge), ridge), r = roof(right(ridge), ridge)
  const p = roof(left(15.41423), 15.41423), q = roof(right(depth), depth)
  face([roof(0, 0), roof(length, 0), r, l], 0x686574, 5)
  face([l, r, q, p], 0x686574, 5)
  const wall = (s, t, y = -0.5) => face([[s[0], y, s[2]], [t[0], y, t[2]], t, s], 0x93534e)
  for (const [s, t] of [[roof(0, 0), l], [l, p], [roof(length, 0), r], [r, q]]) wall(s, t)
  const notch = roof(5.31135, 15.595)
  wall(p, notch)
  wall(notch, q, 10.15)
  const wing = [notch, q, [8.63378, 0, -18.60104], [5.46956, 0, -18.75925]].map(([x, , z]) => [x, 10.15, z])
  face(wing, 0x817e80, 5)
  for (let i = 1; i <= 3; i++) wall(wing[i], wing[(i + 1) % 4])
  box(1.98, 12.31, -15.41, 5.89, 14.56, -11.28, 0x736c6a, 5)
  for (const x of [2.96, 6.08]) dormer(f, x, fit.planes)
  corniceBands(f, 0, length, 12.02, [
    [12.08, -0.23, 0.16, 0x908a82],
    [12.34, -0.23, 0.104, cream],
    [12.44, -0.23, 0.31, 0xb4b4b9],
    [12.56, -0.23, 0.382, cream],
  ])
}

export function draw(m, { ring: [a, b], fit }) {
  const [parlor, entry, middle, upper] = fit.levels.map(([y, h, width, ...axes]) =>
    axes.map(x => [x - width / 2, y, x + width / 2, h]))
  const low = [1.19, -0.18, 2.23, 0.73]
  const f = frontWall(m, a, b, fit.planes[0], [low, ...parlor, ...entry, ...middle, ...upper])
  basement(f, low)
  for (const hole of [...parlor, ...middle, ...upper]) sash(f, hole, hole[1] > 9 ? 2 : 3)
  for (const hole of parlor) shutters(f, hole)
  door(f, entry[0])
  stoop(f)
  shell(f, fit)
}
