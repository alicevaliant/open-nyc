import { panel } from '../../kit/panel.js'
import { rectReveal } from '../../kit/sash.js'
import { roofCap } from '../../kit/roofs.js'
import { lettering } from '../../lettering.js'
import { rowFrame } from '../../row-frame.js'
import { TILE } from '../../geo.js'

const stone = 0xd2c7b7, metal = 0xb1bcbd, joint = 0x827b70,
  shadow = 0x423e39, brown = 0x816e60, lintel = 0xa9a295

function shell(f, ring) {
  const { face, box } = f
  const [[a, b], [c, d]] = ring, span = Math.hypot(c - a, d - b)
  const u = (c - a) / span, v = (d - b) / span
  const plan = ring.map(([x, z]) => [
    ((x - a) * u + (z - b) * v) * TILE / 4096,
    ((z - b) * u - (x - a) * v) * TILE / 4096,
  ])
  const top = roofCap(f, plan, (x, z) => 11.533 + 0.00421 * z, 0x85827b)
  for (let i = 1; i < top.length; i++) {
    const j = (i + 1) % top.length
    const [x, z] = plan[i], [r, s] = plan[j]
    face([[x, -0.63, z], [r, -0.63, s], top[j], top[i]], 0xb5a697, 0, 0.87)
  }
  // Higher patch at the far end of the narrow return.
  box(-12.6, 11.26, -27.85, -7.12, 14.4, -25.29, 0xa39185)
  box(-12.65, 14.4, -27.9, -7.07, 14.5, -25.24, lintel, 5)
  box(0, 11.5, -0.35, f.length, 12.34, -0.05, stone)
  box(0, 12.34, -0.39, f.length, 12.38, 0.024, metal)
}

// Course edges remain continuous across the two banks of windows.
function wall(f) {
  const { length: w } = f
  const shades = [0xd4cfc6, 0xc4bdb2, 0xd2caba, 0xcac3b6, 0xbeb9b1]
  const ys = [-0.63, 0.73, 1.55, 2.36, 3.16, 4, 4.78, 5.665,
    6.45, 7.32, 8, 8.81, 9.65, 10.42, 11.37, 12.34]
  const piers = [0xcbcac6, 0xcac6c0, 0xc1c1bc, 0xd2cfca]
  function course(l, r, y, h, cuts, i, palette = shades) {
    if (r <= l) return
    panel(f, l, y, r, h, -0.026, 0xa89f94)
    const bounds = [l, ...cuts, r]
    for (let j = 0; j < bounds.length - 1; j++) {
      const colour = palette[(i + 2 * j) % palette.length]
      panel(f, bounds[j] + 0.006, y + 0.006, bounds[j + 1] - 0.006, h - 0.006, 0,
        y < 0.73 ? joint : colour)
    }
  }
  for (let i = 1; i < ys.length; i++) {
    const y = ys[i - 1], h = ys[i]
    if (h <= 4) {
      course(0, 1, y, h, [], i, piers)
      course(4.88, 5.32, y, h, [], i + 2)
      course(5.32, 6.72, y, h, [], i + 1, piers)
      course(8.09, w, y, h, [], i + 3, piers)
      if (h === 4) course(6.72, 8.09, 3.51, h, [], i + 1)
    } else {
      const left = y >= 8.81 && h <= 10.42 ? 1.254 : 1.19
      course(0, left, y, h, [], i, piers)
      course(8.08, w, y, h, [], i + 2, piers)
      if ((y >= 5.665 && h <= 7.32) || (y >= 8.81 && h <= 10.42)) continue
      course(1.19, 8.08, y, h, [2.58, 3.94, 5.32, 6.7], i)
    }
  }
}

function bank(f, y, h, upper) {
  const { box } = f
  const l = upper ? 1.254 : 1.19, r = 8.08
  const lines = upper ? [1.319, 2.4, 3.55, 4.68, 5.81, 6.93, 8.02] : [1.26, 2.38, 3.52, 4.68, 5.85, 6.96, 8.02]
  box(l - 0.025, y, -0.29, l + 0.023, h, 0.004, stone)
  box(r - 0.02, y, -0.29, r + 0.03, h, 0.004, stone)
  box(l, h - 0.114, -0.29, r, h, 0.005, shadow)
  box(l, h - 0.164, -0.2, r, h - 0.114, -0.055, metal)
  box(l, y, -0.29, r, y + 0.069, 0.038, metal)
  for (let i = 0; i < 6; i++) {
    const a = lines[i], b = lines[i + 1]
    panel(f, a, y + 0.06, b, h - 0.12, -0.206, upper ? [brown, 0x6f665b, 0x635853][i % 3] : 0x4e4542, 9.375)
    if (!upper) {
      panel(f, a, y + 0.064, b, y + 0.34, -0.18, 0x868484, 9.375)
      panel(f, a, y + 0.34, b, y + 0.37, -0.16, shadow)
    }
  }
  // In the photograph the warm strips cross the glazing behind the uprights.
  const lights = upper ? [[1.33, 3.76, 9.93]] : [[2.4, 3.78, 6.46], [4.7, 6.22, 6.85]]
  for (const [a, b, level] of lights)
    panel(f, a, level - 0.04, b, level + 0.04, -0.19, 0xd1b787)
  for (const x of lines) {
    box(x - 0.057, y + 0.05, -0.25, x + 0.057, h - 0.15, -0.042, metal)
    panel(f, x - 0.05, y + 0.07, x - 0.025, h - 0.165, -0.04, 0xe6e3db)
  }
}

function portals(f) {
  const { box } = f
  // The stone surround sits proud of the courses. Its head darkens towards
  // the top; the dark line just inside the jamb is distinct from the stone.
  rectReveal(f, 1, -0.63, 4.88, 4.34, { from: -0.026, to: 0.136, color: stone, light: [0.6, 0.76, 1, 0.84] })
  for (const [l, r] of [[1, 1.32], [4.54, 4.88]]) {
    panel(f, l, -0.63, r, 0.73, 0.136, joint)
    panel(f, l, 0.73, r, 4, 0.136, 0xccc9bf)
  }
  const patina = [0xb7b4aa, 0xafaca2, 0xa6a499, 0x9e9c90, 0x949487, 0x8c8c80, 0x87877b]
  const step = 0.34 / patina.length
  patina.forEach((tone, i) => panel(f, 1, 4 + i * step, 4.88, 4 + (i + 1) * step, 0.136, tone))
  rectReveal(f, 1.32, -0.63, 4.54, 4, {
    from: 0.136, to: -0.24, color: stone, light: [0.8, 0.7, 0.54, 0.91],
  })
  rectReveal(f, 1.32, -0.63, 4.54, 4, { from: -0.24, to: -0.34, color: 0x191918 })
  panel(f, 1.32, -0.63, 4.54, 4, -0.34, 0x252c31)
  box(1.29, -0.11, -0.35, 4.57, 0.06, 0.15, joint)

  // The smaller opening has a narrow stepped rim and two short side tabs.
  panel(f, 6.72, -0.63, 8.09, 3.51, -0.24, 0x191819)
  rectReveal(f, 6.72, -0.63, 8.09, 3.51, { from: -0.12, to: -0.24, color: 0x554d45 })
  for (const x of [6.72, 8.03]) box(x, -0.63, -0.12, x + 0.06, 3.47, 0.035, 0x79736d)
  box(6.72, 3.47, -0.12, 8.09, 3.51, 0.045, 0x3e322c)
  box(6.76, 3.405, -0.14, 8.05, 3.48, -0.02, 0x77695e)
  for (const x of [6.6, 8.09]) box(x, 3.32, -0.025, x + 0.12, 3.39, 0.09, shadow)
  box(6.7, -0.15, -0.3, 8.1, 0.04, 0.08, joint)
  lettering(f, 'FORT TRYON JEWISH CENTER', 4.63, 4.96, 0.014, 6.83, 0.32, 0x766e60, 0.6, 0)
}

function relief(f) {
  const { box, face } = f
  const mark = 0x9a8b79
  box(4.48, 10.94, -0.01, 4.84, 10.99, 0.048, mark)
  box(4.61, 10.97, -0.01, 4.71, 11.38, 0.04, mark)
  box(3.96, 11.33, -0.02, 5.36, 11.37, 0.046, mark)
  for (let i = -3; i <= 3; i++) {
    const x = 4.66 + i * 0.23
    box(x - 0.018, 11.34, -0.02, x + 0.018, 11.9, 0.056, mark)
    box(x - 0.07, 11.87, -0.01, x + 0.07, 11.92, 0.065, joint)
    box(x - 0.045, 11.3, -0.02, x + 0.045, 11.38, 0.06, mark)
  }
  for (const x of [3.4, 5.92]) {
    box(x - 0.04, 10.49, -0.04, x + 0.04, 10.61, 0.26, shadow)
    box(x - 0.11, 10.54, 0.22, x + 0.11, 10.68, 0.37, joint)
  }
  face([[3.39, 10.61, 0.058], [4.02, 11.34, 0.058],
    [4.045, 11.34, 0.058], [3.415, 10.61, 0.058]], joint)
  panel(f, 4.94, 10.57, 5.92, 10.594, 0.058, joint)
  const point = (i, r, z) => {
    const t = i * Math.PI / 12
    return [4.64 + r * Math.cos(t), 8.45 + 1.24 * r * Math.sin(t), z]
  }
  for (let i = 0; i < 24; i++) {
    const a = point(i, 0.17, 0.065), b = point(i + 1, 0.17, 0.065)
    face([a, b, [4.64, 8.45, 0.11]], joint)
    face([a, b, point(i + 1, 0.199, 0.05), point(i, 0.199, 0.05)], metal)
    face([point(i, 0.199, 0.05), point(i + 1, 0.199, 0.05),
      point(i + 1, 0.199, 0), point(i, 0.199, 0)], shadow)
  }
  box(4.61, 8.27, 0.05, 4.67, 8.69, 0.15, metal)
}

export function draw(m, { ring }) {
  const f = rowFrame(m, ring[0], ring[1], -0.68)
  shell(f, ring)
  wall(f)
  bank(f, 5.665, 7.32, false)
  bank(f, 8.81, 10.42, true)
  portals(f)
  relief(f)
}
