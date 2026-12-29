import { TILE } from './geo.js'
import { wallPlan } from './facades.js'
import { rowFrame } from './row-frame.js'

const iron = 0x332f32, lintel = 0x554744, shade = 0x4a302b, ivory = 0xe4ded0
const grade = -0.68

function panel({ face }, l, y, r, h, z, color, kind = 0) {
  face([[l, y, z], [r, y, z], [r, h, z], [l, h, z]], color, kind)
}

// The blank masonry shader supplies the bond but not the windows.
function frontWall(m, a, b, h, holes) {
  const f = rowFrame(m, a, b, grade)
  const code = wallPlan(f.length, h, 1, f.length, 4, 0, 'blank').code
  function brick(x, y) {
    const point = (i) => (a[i] + (b[i] - a[i]) * x / f.length) * TILE / 4096
    return m.vertex(point(0), y + grade, point(1), 0xb36349, 3, code, x / 2.39)
  }
  const cuts = [...new Set([-0.5, h, ...holes.flatMap(([, y, , t]) => [y, t])])].sort((u, v) => u - v)
  for (let i = 1; i < cuts.length; i++) {
    const y = cuts[i - 1], top = cuts[i]
    const edges = [0, f.length]
    for (const [l, low, r, high] of holes) if (low <= y && top <= high) edges.push(l, r)
    edges.sort((u, v) => u - v)
    for (let j = 0; j < edges.length; j += 2) {
      const l = edges[j], r = edges[j + 1]
      m.quad(brick(l, y), brick(r, y), brick(r, top), brick(l, top))
    }
  }
  for (const [l, y, r, t] of holes) {
    const corners = [[l, y], [r, y], [r, t], [l, t]]
    for (let i = 0; i < 4; i++) {
      const p = corners[i], q = corners[(i + 1) % 4]
      f.face([[...p, 0], [...q, 0], [...q, -0.35], [...p, -0.35]], shade, 0, [1, 0.81, 0.52, 0.73][i])
    }
  }
  return f
}

function windowBay(f, [l, y, r, h]) {
  const { box } = f, mid = (y + h) / 2
  for (const [s, t, z] of [[y, mid, -0.146], [mid, h, -0.184]]) {
    panel(f, l, s, r, t, z, s === y ? 0x485260 : 0x788692, 9.375)
    if (s === mid) {
      for (const x of [l + (r - l) / 3, r - (r - l) / 3]) {
        box(x - 0.011, mid, z, x + 0.011, h, z + 0.033, ivory)
      }
      box(l, (s + t) / 2, z, r, (s + t) / 2 + 0.025, z + 0.035, ivory)
    }
  }
  for (const x of [l, r - 0.055]) box(x, y, -0.21, x + 0.055, h, -0.063, ivory)
  for (const t of [y, mid, h - 0.058]) box(l, t, -0.21, r, t + 0.058, -0.085, ivory)
  box(l - 0.075, y - 0.12, -0.23, r + 0.075, y, 0.115, lintel)
  box(l - 0.065, h, -0.1, r + 0.065, h + 0.18, 0.092, lintel)
  box(l - 0.104, h + 0.18, -0.01, r + 0.104, h + 0.24, 0.144, iron)
  box(l - 0.153, h + 0.24, -0.02, r + 0.153, h + 0.31, 0.21, 0x69574e)
}

function entrance(f) {
  const { box, face } = f, spring = 3.56
  // Fill only the spandrels above the semicircle, leaving the light recessed.
  const arc = (i, r, z) => [1.2 + r * Math.cos(i * Math.PI / 24), spring + r * Math.sin(i * Math.PI / 24), z]
  for (let i = 0; i < 24; i++) {
    const p = arc(i, 0.9, 0), q = arc(i + 1, 0.9, 0)
    const band = (a, z, b, d, color) => face([arc(i, a, z), arc(i + 1, a, z), arc(i + 1, b, d), arc(i, b, d)], color)
    const edge = [p, q]
    if (i !== 11) edge.push([q[0], 4.46, 0])
    if (i !== 12) edge.push([p[0], 4.46, 0])
    face(edge, 0xb36349)
    face([[1.2, spring, -0.258], arc(i, 0.8, -0.258), arc(i + 1, 0.8, -0.258)], 0x97693a)
    band(0.79, -0.26, 0.79, -0.07, 0xb8ae9d)
    band(0.79, -0.07, 0.9, -0.042, ivory)
    band(0.9, -0.05, 0.9, 0.135, shade)
    band(0.9, 0.135, 1.09, 0.135, lintel)
    band(1.09, 0.135, 1.09, -0.012, iron)
  }
  panel(f, 0.3, 1.15, 2.1, spring, -0.318, 0x233044, 9.375)
  box(0.71, 1.15, -0.306, 1.69, 3.29, -0.248, 0x192a42)
  for (const t of [1.27, 1.89, 2.51]) {
    box(0.8, t, -0.25, 1.6, t + 0.53, -0.221, 0x3a4558)
    box(0.85, t + 0.05, -0.23, 1.55, t + 0.48, -0.202, 0x243450)
  }
  for (const x of [0.33, 0.67, 1.73, 2.07]) {
    box(x - 0.055, 1.15, -0.324, x + 0.055, 3.32, -0.043, ivory)
    box(x - 0.088, 3.2, -0.32, x + 0.088, 3.32, 0.021, ivory)
    box(x - 0.084, 1.15, -0.32, x + 0.084, 1.34, 0.021, ivory)
  }
  for (const x of [0.5, 1.9]) for (const y of [1.84, 2.3, 2.76]) box(x - 0.12, y, -0.32, x + 0.12, y + 0.038, -0.194, ivory)
  box(0.28, 3.31, -0.32, 2.12, spring, 0.03, ivory)
  for (const x of [0.205, 2.195]) {
    box(x - 0.095, 1.15, -0.06, x + 0.095, spring, 0.117, lintel)
    box(x - 0.122, 3.48, -0.02, x + 0.122, spring, 0.164, iron)
  }
  for (let i = 0; i < 7; i++) {
    const z = 0.68 + 0.253 * i, h = 1.15 * (1 - i / 7)
    box(0.13, -0.22, i ? z - 0.253 : -0.35, 2.25, h, z, 0x867770)
    box(0.12, h - 0.04, z - 0.244, 2.26, h + 0.002, z + 0.026, 0xb6a699)
  }
  for (const x of [0.185, 2.2]) {
    const rail = z => 2.01 - 0.649 * Math.max(0, z - 0.68)
    box(x - 0.023, 1.99, 0, x + 0.023, 2.035, 0.68, iron)
    for (const u of [x - 0.023, x + 0.023]) {
      face([[u, 1.99, 0.68], [u, rail(2.2) - 0.02, 2.2], [u, rail(2.2) + 0.025, 2.2], [u, 2.035, 0.68]], iron)
    }
    for (let j = 0; j < 17; j++) {
      const z = 0.088 + j * 0.13
      box(x - 0.016, rail(z) - 0.93, z - 0.016, x + 0.016, rail(z) + 0.027, z + 0.016, iron)
    }
  }
  for (const y of [0.15, 0.83, 0.96]) box(2.25, y, 1.04, f.length, y + 0.034, 1.078, iron)
  for (let i = 0; i < 35; i++) {
    const x = 2.28 + i * 0.146
    box(x - 0.012, -0.06, 1.046, x + 0.012, 1.058, 1.071, iron)
  }
}

function escapes({ box, face }) {
  for (const [l, r, y] of [[0.5, 2.39, 5.62], [0.46, 4.51, 9.09], [2.77, 4.47, 12.09]]) {
    for (let i = 0; i < 9; i++) box(l, y - 0.054, 0.12 * i, r, y, 0.12 * i + 0.081, iron)
    box(l, y - 0.126, 1, r, y, 1.061, lintel)
    for (const t of [0.09, 0.81, 0.94]) {
      box(l, y + t, 1.01, r, y + t + 0.034, 1.045, iron)
      for (const x of [l, r]) box(x - 0.02, y + t, 0, x + 0.02, y + t + 0.034, 1.045, iron)
    }
    const n = Math.ceil((r - l) / 0.129)
    for (let i = 0; i <= n; i++) {
      const x = l + (r - l) * i / n
      box(x - 0.013, y, 1.01, x + 0.013, y + 0.942, 1.042, iron)
    }
    for (const x of [l, r]) {
      for (let i = 1; i < 8; i++) box(x - 0.012, y, i * 0.13, x + 0.012, y + 0.94, i * 0.13 + 0.024, iron)
      for (const s of [-0.026, 0.026]) face([[x + s, y - 0.77, 0], [x + s, y - 0.082, 1.024],
        [x + s, y - 0.02, 1.024], [x + s, y - 0.704, 0]], iron)
      box(x - 0.029, y - 0.108, 0, x + 0.029, y - 0.047, 1.06, iron)
    }
  }
  for (const [x, y, h] of [[1.05, 5.6, 9.09], [3.23, 9.09, 12.09]]) {
    for (const u of [x, x + 0.515]) box(u, y, 0.921, u + 0.032, h, 0.96, iron)
    for (let t = y + 0.27; t < h; t += 0.29) box(x, t, 0.925, x + 0.54, t + 0.028, 0.957, iron)
  }
}

function roof({ face, box, length }, profile) {
  // Carry depth breaks to the two skewed edges, then join the unequal rear endpoints.
  const wall = (a, b) => face([[a[0], -0.5, a[2]], [b[0], -0.5, b[2]], b, a], 0x925448)
  const sections = profile.map(([d, y]) => [
    [0.67365 * d / 13.42, y, -Math.min(d, 13.41686)],
    [length + 0.8982 * Math.min(1, d / 13.02389), y, -Math.min(d, 13.02389)],
  ])
  for (let i = 1; i < sections.length; i++) {
    const [a, b] = sections[i - 1], [l, r] = sections[i]
    face([a, b, r, l], 0x716c68, 5)
    wall(a, l)
    wall(b, r)
    if (i === sections.length - 1) wall(r, l)
  }
  const raised = [[2.22, 15.92], [4.02, 17.47], [5.58, 17.94], [8.04, 17.94], [9.43, 16.39]]
  for (let i = 1; i < raised.length; i++) {
    const [d, y] = raised[i - 1], [e, h] = raised[i]
    const a = [0.51, y, -d], b = [2.12, y, -d], c = [2.12, h, -e], g = [0.51, h, -e]
    face([a, b, c, g], 0x77736d, 5)
    for (const [s, t] of [[a, g], [b, c], ...(i === 1 ? [[a, b]] : []), ...(i === raised.length - 1 ? [[g, c]] : [])]) {
      face([[s[0], 14.83, s[2]], [t[0], 14.83, t[2]], t, s], 0x786a64)
    }
  }
  for (const [low, high, z, tint] of [[14.66, 14.75, 0.16, lintel], [14.75, 15.14, 0.09, 0x514b48],
    [15.14, 15.32, 0.24, iron], [15.32, 15.48, 0.4, 0x655d55], [15.48, 15.7, 0.52, 0x484444]]) {
    box(0, low, -0.03, length, high, z, tint)
  }
  for (let i = 0; i < 20; i++) {
    const x = (i + 0.5) * length / 20
    box(x - 0.066, 14.93, 0.07, x + 0.066, 15.35, 0.308, 0x6d6358)
  }
}

export function draw(m, { ring: [a, b], fit }) {
  const holes = fit.levels.flatMap(([y, h, w, ...axes]) => axes.map(x => [x - w / 2, y, x + w / 2, h]))
  const f = frontWall(m, a, b, fit.roof[0][1], [...holes, fit.entry])
  for (const aperture of holes) windowBay(f, aperture)
  entrance(f)
  escapes(f)
  roof(f, fit.roof)
  f.box(0, -0.36, -0.04, f.length, 1.03, 0.057, 0xbab3a4)
  f.box(0, 1.03, -0.07, f.length, 1.14, 0.117, ivory)
  for (const t of [1.6, 2.18]) {
    f.box(4.53, t, 0, 5.04, t + 0.325, 0.055, 0x7c5e40)
    f.box(4.56, t + 0.025, 0.05, 5.01, t + 0.3, 0.062, iron)
  }
  f.box(4.6, 5.39, 0, 5.21, 5.78, 0.045, iron)
  for (const t of [5.41, 5.52, 5.63, 5.74]) f.box(4.61, t, 0.04, 5.2, t + 0.03, 0.067, 0x978d80)
}
