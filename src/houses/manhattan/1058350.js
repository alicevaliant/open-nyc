import earcut from 'earcut'
import { rowFrame } from '../../row-frame.js'

// Break pitch at the measured aisle lines rather than carrying the nave to the eaves.
function church({ face, box }, [front, back]) {
  const foot = ([x, , z]) => [x, -0.75, z]
  const wall = (a, b) => face([foot(a), foot(b), b, a], brick)
  for (let i = 1; i < front.length; i++) {
    const a = front[i - 1], b = front[i], c = back[i], d = back[i - 1]
    face([a, b, c, d], 0x68615d, 5)
    wall(a, b)
    wall(c, d)
  }
  for (const i of [0, 4]) wall(front[i], back[i])

  const wing = [[7.518, -26.476], [26.428, -26.476], [26.324, -31.782],
    [27.73, -32.048], [27.989, -35.302], [15.241, -34.929], [12.603, -35.013],
    [12.657, -29.342], [9.403, -29.6], [9.274, -27.974], [7.252, -27.882]]
  const rim = wing.map(([x, z]) => [x, 9.15, z])
  for (let i = 1; i < rim.length; i++) wall(rim[i - 1], rim[i])
  wall(rim.at(-1), rim[0])
  const indices = earcut(wing.flat())
  for (let i = 0; i < indices.length; i += 3)
    face(indices.slice(i, i + 3).map((j) => rim[j]), 0x817974, 5)
  for (const x of [8.49, 18.1]) {
    box(x - 0.92, 9, -27.84, x + 0.92, 23.2, -26.35, brick)
    box(x - 1, 23.2, -27.93, x + 1, 23.48, -26.25, stone)
  }
}

const brick = 0x72635c, rubble = 0x827169, stone = 0xd5c6b4, shade = 0xa69584,
  cap = 0xede0ca, joint = 0x584b45, glass = 0x303849, iron = 0x282326

// Short two-centred arches at the porch and a much steeper one at the window.
function arch({ face }, x, y, r, rise, z, color, rim, depth = 0, kind = 0) {
  const steps = r > 3 ? 16 : 6
  function point(i, extra, d) {
    const t = i / steps
    return [x + (r + extra) * (1 - t * t), y + (rise + extra) * t * (1.62 - 0.62 * t), z + d]
  }
  for (const s of [-1, 1]) {
    const p = (i, extra = 0, d = 0) => {
      const [u, h, w] = point(i, extra, d)
      return [x + s * (u - x), h, w]
    }
    for (let i = 0; i < steps; i++) {
      const j = i + 1
      if (rim) {
        face([p(i), p(j), p(j, rim, depth), p(i, rim, depth)], color, kind)
        if (depth) face([p(i), p(j), p(j, 0, depth), p(i, 0, depth)], shade, kind, 0.74)
      } else face([[x, y, z], p(i), p(j)], color, kind)
    }
  }
}

function westWindow(m) {
  const { face, box } = m
  const pane = (x, a, y, b, z, color, kind = 0) =>
    face([[x, a, z], [y, a, z], [y, b, z], [x, b, z]], color, kind)
  const mid = 13.5
  box(9, 7.45, -0.03, 18, 18.69, 0.16, stone)
  for (let i = 0; i < 16; i++) {
    const x = 9.282 + i * 0.5625
    pane(x - 0.266, 14.13, x + 0.266, 18.18, 0.18, 0xc7b6a6)
    arch(m, x, 18.18, 0.266, 0.36, 0.18, 0xc7b6a6)
    arch(m, x, 18.18, 0.266, 0.36, 0.181, shade, 0.025)
  }
  for (let i = 0; i < 11; i++) for (const x of [8.79, 18])
    box(x, 7.49 + i * 0.6, 0, x + 0.21, 7.78 + i * 0.6, 0.157, stone)
  const spring = 14.1
  pane(9.83, 8.58, 17.17, spring, 0.2, glass, 9.375)
  arch(m, mid, spring, 3.67, 3.25, 0.2, glass, 0, 0, 9.375)
  for (let i = 0; i < 4; i++) {
    const z = 0.219 + i * 0.092, r = 3.67 + 0.186 * i
    arch(m, mid, spring, r, 3.25 + i * 0.186, z, i % 2 ? cap : stone, 0.186, 0.086)
    for (const x of [mid - r - 0.186, mid + r]) box(x, 8.49 - i * 0.252, 0.19,
      x + 0.186, spring, z + 0.086, i % 2 ? stone : shade)
    box(mid - r - 0.19, 8.32 - i * 0.252, 0.16, mid + r + 0.19, 8.57 - i * 0.252,
      z + 0.091, i % 2 ? stone : shade)
  }
  for (let i = 0; i < 7; i++) {
    const x = mid + (i - 3) * 1.035
    arch(m, x, 13.68, 0.44, 0.43, 0.25, cap, 0.075)
    for (let j = 1; j < 6; j++) pane(x - 0.47, 8.58 + j * 0.85, x + 0.47, 8.62 + j * 0.85, 0.227, iron)
    for (const y of [10.1, 12.58]) pane(x - 0.47, y, x + 0.47, y + 0.029, 0.233, shade)
  }
  for (let i = 0; i <= 7; i++) {
    const x = mid + (i - 3.5) * 1.035, heavy = i === 2 || i === 5, t = heavy ? 0.113 : 0.063
    box(x - t, 8.55, 0.21, x + t, heavy ? 16.65 : 13.86, heavy ? 0.36 : 0.29, stone)
  }
  for (let i = 0; i < 6; i++) {
    const x = mid + (i - 2.5) * 0.48
    for (const y of [15.27, 16.4]) {
      arch(m, x, y, 0.19, 0.27, 0.25, stone, 0.059)
      for (const s of [-1, 1]) pane(x + s * 0.211 - 0.033, y === 15.27 ? 13.98 : 15.55,
        x + s * 0.211 + 0.033, y, 0.252, cap)
    }
  }
  for (const s of [-1, 1]) for (const [dx, y, r] of [[2.17, 14.21, 0.22], [2.74, 14.21, 0.22],
    [2.45, 14.84, 0.408], [2.09, 15.5, 0.23], [0.42, 16.89, 0.265]]) {
    const p = (i, t) => [mid + s * dx + Math.cos(i * Math.PI / 6) * t, y + Math.sin(i * Math.PI / 6) * t, 0.258]
    for (let i = 0; i < 12; i++) face([p(i, r), p(i + 1, r), p(i + 1, r + 0.085), p(i, r + 0.085)], stone)
  }
}

function pinnacles(m, x, base, tip) {
  const { face, box } = m
  box(x - 0.71, base - 0.24, -0.57, x + 0.71, base, 0.58, cap)
  box(x - 0.49, base, -0.39, x + 0.49, base + 1.35, 0.36, shade)
  for (const dx of [-0.42, 0, 0.42]) {
    box(x + dx - 0.07, base, 0.32, x + dx + 0.07, base + 1.57, 0.475, cap)
    box(x + dx - 0.11, base + 1.33, 0.28, x + dx + 0.11, base + 1.48, 0.51, stone)
  }
  const p = (i) => [x + 0.71 * Math.sin(Math.PI * i / 4), base + 1.35, 0.54 * Math.cos(Math.PI * i / 4)]
  for (let i = 0; i < 8; i++)
    face([p(i), p(i + 1), [x, tip, 0]], i % 2 ? stone : shade)
  for (let i = 0; i < 5; i++) {
    const r = 0.52 - i * 0.105, y = base + 1.42 + i * (tip - base - 1.65) / 4
    for (const s of [-1, 1]) box(x + s * r - 0.115, y, -0.12, x + s * r + 0.115, y + 0.16, 0.11, cap)
  }
  box(x - 0.066, tip - 0.52, -0.072, x + 0.066, tip + 0.07, 0.072, stone)
}

function front(m) {
  const { box, face, length: w } = m
  for (const [l, r, low, h] of [[0, w, 10.5, 11.62], [1.52, 24.7, 11.62, 15.38], [7.38, 19.81, 15.38, 18.75]]) {
    box(l, low, -0.51, r, h, 0.037, brick)
    box(l, h - 0.12, -0.56, r, h + 0.05, 0.123, stone)
  }
  // Scattered raised stones keep the field coarser than the pale, smoothly dressed trim.
  for (let row = 0; row < 65; row++) {
    const y = 0.79 + row * 0.265
    const l = y < 11.4 ? 0 : y < 15.1 ? 1.55 : 7.45
    const r = y < 11.4 ? w : y < 15.1 ? 24.6 : 19.7
    for (let i = 0; i < 22; i++) {
      const x = l + ((row * 7 + i * 31) % 23) * 1.24
      if (x + 0.61 > r || (x > 8.3 && x < 18)) continue
      face([[x, y, 0.05], [x + 0.61, y, 0.05], [x + 0.61, y + 0.205, 0.05], [x, y + 0.205, 0.05]],
        (i + row) % 3 ? 0x776862 : 0x695b54)
    }
  }
  // Main gable and raking coping, with inset vertical stone panel at its apex.
  for (const s of [-1, 1]) {
    const a = (off, z) => [13.5 + s * 5.48, 18.7 + off, z]
    const b = (off, z) => [13.5, 23.55 + off, z]
    face([a(0, 0.04), b(0, 0.04), [13.5, 18.7, 0.04]], rubble)
    face([a(0, 0.19), a(0.21, 0.19), b(0.21, 0.19), b(0, 0.19)], cap)
    face([a(0.21, 0.19), b(0.21, 0.19), b(0.21, -0.49), a(0.21, -0.49)], stone)
    face([a(0.21, -0.49), b(0.21, -0.49), b(-0.69, -0.49), a(-1.2, -0.49)], brick)
  }
  face([[11.42, 21.59, 0.061], [15.58, 21.59, 0.061], [13.5, 23.5, 0.061]], stone)
  for (let i = -4; i <= 4; i++) {
    const x = 13.5 + i * 0.42
    box(x - 0.031, 21.6, 0.03, x + 0.031, 23.52 - Math.abs(i) * 0.38, 0.11, shade)
  }
  box(13.36, 23.62, -0.34, 13.64, 25.13, 0.12, stone)
  box(12.98, 24.48, -0.36, 14.02, 24.765, 0.13, stone)
  for (const x of [13, 14]) box(x - 0.094, 24.35, -0.28, x + 0.094, 24.9, 0.03, cap)
  for (const [y, h, z] of [[0, 0.71, 0.076], [5.93, 6.09, 0.19], [13.92, 14.05, 0.14]]) {
    const edge = y > 10 ? 3.84 : 0
    for (const [l, r] of [[edge, 8.98], [18.02, w - edge]]) box(l, y, -0.16, r, h, z, shade)
  }
  for (const [x, axis] of [[1.96, 3.94], [6.17, 7.96], [19.36, 19.22], [24.1, 23.17]]) {
    const tall = axis > 7 && axis < 20, h = tall ? 19.31 : 15.93
    box(axis - 0.59, 14.06, -0.52, axis + 0.59, h - 0.16, 0.34, brick)
    box(x - 0.59, 0, -0.52, x + 0.59, 14.06, 0.405, brick)
    box(x - 0.63, 0, 0.36, x + 0.63, 8.25, 0.65, rubble)
    for (const y of [0.61, 5.97, 8.19]) box(x - 0.675, y, 0.315, x + 0.675, y + 0.139, 0.73, shade)
    box(x - 0.48, 12.39, 0.39, x + 0.48, 13.96, 0.483, stone)
    for (const i of [-0.224, 0.224]) arch(m, x + i, 13.48, 0.19, 0.29, 0.49, shade, 0.04)
    box(x - 0.022, 12.39, 0.38, x + 0.022, 13.51, 0.51, shade)
    face([[x - 0.59, 13.96, 0.52], [x + 0.59, 13.96, 0.52], [x, 15.34, 0.52]], stone)
    pinnacles(m, axis, h, tall ? 22.89 : 20.16)
  }
  for (const x of [3.84, 22.41]) {
    const y = 4.21
    box(x - 0.82, 1.95, 0, x + 0.82, y, 0.092, glass, 9.375)
    arch(m, x, y, 0.82, 0.48, 0.092, glass, 0, 0, 9.375)
    arch(m, x, y, 0.82, 0.48, 0.094, stone, 0.16, 0.18)
    for (const dx of [-0.98, 0.82]) box(x + dx, 1.9, 0, x + dx + 0.16, y, 0.274, stone)
    box(x - 1.03, 1.76, 0, x + 1.03, 1.97, 0.31, cap)
    box(x - 0.042, 1.93, 0, x + 0.042, 4.67, 0.153, shade)
  }
}

function entry(m) {
  const { box, face } = m
  box(8.1, 4.8, -0.1, 18.9, 5.98, 0.93, stone)
  box(8.02, 5.29, 0.89, 18.98, 5.43, 1.025, shade)
  for (let i = 0; i < 7; i++) {
    const x = 8.79 + i * 1.57
    box(x - 0.435, 5.98, 0.21, x + 0.435, 6.32, 0.93, stone)
    box(x - 0.493, 6.31, 0.18, x + 0.493, 6.41, 1.04, cap)
  }
  box(8.27, -0.49, 0, 18.73, 0.072, 1.28, shade)
  for (const x of [8.5, 18.5]) box(x - 0.52, -0.12, 0, x + 0.52, 5.98, 0.97, stone)
  for (const x of [10.5, 13.5, 16.5]) {
    box(x - 1.29, 0.06, 0, x + 1.29, 3.97, 0.108, joint)
    for (const s of [-1, 1]) {
      const t = x + s * 0.555
      box(t - 0.54, 0.06, 0.106, t + 0.54, 3.82, 0.136, 0x842d25)
      const l = s === -1 ? x - 1.5 : x + 1.29
      box(l, 0.06, 0.065, l + 0.21, 3.97, 0.935, stone)
      box(l - 0.03, 3.92, 0.1, l + 0.24, 4.035, 1.012, shade)
    }
    arch(m, x, 3.97, 1.29, 0.71, 0.109, 0x49291e)
    arch(m, x, 3.97, 1.29, 0.71, 0.11, stone, 0.16, 0.84)
    for (const s of [-1, 1]) {
      const p = (t) => [x + s * 1.5 * (1 - t * t), 3.97 + 0.862 * t * (1.62 - 0.62 * t), 0.926]
      for (let i = 0; i < 6; i++) {
        const a = p(i / 6), b = p((i + 1) / 6)
        face([a, b, [b[0], 5, 0.926], [a[0], 5, 0.926]], shade)
      }
    }
    for (let i = 0; i < 8; i++) {
      const t = x - 1.29 + i * 0.3225
      box(t, 0.07, 0.985, t + 0.031, 2.19, 1.015, iron)
      for (const s of [-1, 1]) {
        const l = s === 1 ? t : t + 0.3225, r = s === 1 ? t + 0.3225 : t
        face([[l, 0.31, 1.03], [l + 0.032, 0.31, 1.03], [r + 0.032, 2.17, 1.03], [r, 2.17, 1.03]], iron)
      }
    }
  }
}

export function draw(batch, spec) {
  const frame = rowFrame(batch, spec.ring[0], spec.ring[1], -0.68)
  church(frame, spec.fit.sections)
  front(frame)
  westWindow(frame)
  entry(frame)
}
