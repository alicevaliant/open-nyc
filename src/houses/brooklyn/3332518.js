import earcut from 'earcut'
import { rowFrame } from '../../row-frame.js'
import { rectReveal } from '../../kit/sash.js'
import { panel } from '../../kit/panel.js'

const stone = 0xcabca9, highlight = 0xdfd5c4, shade = 0x988b7f, joint = 0xb5a895
const iron = 0x24272a, glass = 0x58636b, patina = 0x527362, oxidized = 0x354b40

function spandrel(f, l, r, y, top) {
  const w = (r - l) / 4
  // Four dark fields over a projecting green belt; the rib feet widen
  // into the belt, rather than continuing down through the lower frieze.
  panel(f, l, y, r, top, 0.088, oxidized)
  const belt = y + 0.51
  rectReveal(f, l, belt - 0.12, r, belt, {
    from: 0.088, to: 0.21, color: patina, light: [0.63, 0.82, 1.1, 0.82],
  })
  panel(f, l, belt - 0.12, r, belt, 0.21, patina)
  panel(f, l, top - 0.1, r, top, 0.133, patina)
  for (let i = 0; i <= 4; i++) {
    const x = l + i * w
    panel(f, x - 0.035, belt, x + 0.035, top - 0.1, 0.126, patina)
    f.face([[x - 0.082, belt, 0.198], [x + 0.082, belt, 0.198],
      [x + 0.035, belt + 0.19, 0.133], [x - 0.035, belt + 0.19, 0.133]], 0x779183)
    if (i < 4) panel(f, x + 0.056, y + 0.1, x + w - 0.056, belt - 0.18, 0.101, 0x293c35)
  }
  panel(f, l, y, r, y + 0.084, 0.145, patina)
  f.face([[l, y, 0.045], [r, y, 0.045], [r, y, 0.145], [l, y, 0.145]], oxidized, 0, 0.62)
}

function rail(f, l, r, base, h, z, n) {
  for (const y of [base, base + h]) f.box(l, y, z - 0.07, r, y + 0.063, z, iron)
  for (let i = 0; i <= n; i++) {
    const x = l + (r - l) * i / n
    panel(f, x - 0.022, base, x + 0.022, base + h, z - 0.015, iron)
  }
}

function bay(f, x, radius) {
  const l = x - radius, r = x + radius
  // Paired lower sash with a single, much paler transom. Its opening
  // is cut through the wall band, unlike the shallow attic lights.
  const a = l + 0.12, b = r - 0.12
  rectReveal(f, a, 10.38, b, 12.92, {
    from: 0, to: -0.21, color: shade, light: [1.04, 0.84, 0.54, 0.75],
  })
  panel(f, a, 10.38, b, 12.92, -0.21, iron)
  panel(f, a + 0.08, 10.46, b - 0.08, 12.29, -0.185, 0x313b46, 9.375)
  panel(f, x - 0.044, 10.46, x + 0.044, 12.29, -0.145, iron)
  panel(f, a + 0.08, 12.4, b - 0.08, 12.82, -0.185, 0x847c70)

  const left = l + 0.265, right = r - 0.265
  panel(f, left - 0.082, 28.86, right + 0.082, 30.18, 0.019, iron)
  panel(f, left, 28.91, right, 30.08, 0.044, glass, 9.375)
  panel(f, left, 29.49, right, 29.56, 0.055, iron)
  for (let j = 1; j < 3; j++) {
    const m = left + (right - left) * j / 3
    panel(f, m - 0.031, 28.91, m + 0.031, 29.49, 0.065, iron)
  }
  // A dark back plane, with the stone edges brought forward on both sides.
  panel(f, l - 0.11, 13.98, r + 0.11, 27.26, 0.016, iron)
  for (const u of [l - 0.21, r + 0.085]) f.box(u, 13.96, -0.04, u + 0.125, 27.4, 0.224, stone)
  f.box(l - 0.25, 13.86, -0.02, r + 0.25, 14.06, 0.3, joint)
  f.box(l - 0.25, 14.04, 0, r + 0.25, 14.12, 0.33, patina)
  for (const [y, h, next] of [[14.18, 16.19, 17.9], [17.9, 19.98, 21.56], [21.56, 23.66, 25.32], [25.32, 27.21, 0]]) {
    panel(f, l, y, r, h, 0.045, glass, 9.375)
    panel(f, l, (y + h) / 2 - 0.04, r, (y + h) / 2 + 0.04, 0.072, iron)
    for (let j = 1; j <= 3; j++) {
      const u = l + (r - l) * j / 4
      panel(f, u - 0.033, y, u + 0.033, h, 0.078, iron)
    }
    if (next) spandrel(f, l, r, h + 0.073, next - 0.084)
  }
  const arc = (i, lift, z) => {
    const t = i / 4 - 1
    return [x + t * radius, 27.12 + 0.18 * (1 - t * t) + lift, z]
  }
  for (let i = 0; i < 8; i++) {
    for (const [a, b, z, color] of [[-0.09, 0, 0.084, iron], [0, 0.28, 0.22, joint]]) {
      f.face([arc(i, a, z), arc(i + 1, a, z), arc(i + 1, b, z), arc(i, b, z)], color)
    }
    f.face([arc(i, 0, 0.22), arc(i + 1, 0, 0.22), arc(i + 1, 0, 0.04), arc(i, 0, 0.04)], shade)
  }
  rail(f, l - 0.21, r + 0.21, 28.57, 0.72, 0.255, 7)
  f.box(x - 0.31, 32.38, -0.43, x + 0.31, 33.75, 0.093, stone)
}

function pier(f, x, width) {
  const l = x - width / 2, r = x + width / 2
  f.box(l, 10.35, -0.68, r, 34.21, 0.42, stone)
  f.box(l + 0.095, 11.45, 0.4, r - 0.095, 33.91, 0.51, highlight)
  f.box(l + 0.13, 33.91, -0.3, r - 0.13, 34.48, 0.29, joint)
  for (let h = 12; h < 33; h += 1.02) panel(f, l + 0.095, h, r - 0.095, h + 0.018, 0.519, stone)
  f.face([[l + 0.15, 26.72, 0.53], [r - 0.15, 26.72, 0.53], [x, 26.01, 0.53]], joint)
}

function balcony(f, l, r) {
  f.box(l, 9.94, -0.06, r, 10.31, 0.96, stone)
  f.box(l - 0.04, 10.22, 0.25, r + 0.04, 10.34, 1.02, highlight)
  for (let x = l + 0.14; x < r; x += 0.48) f.box(x, 9.72, 0.16, x + 0.18, 9.96, 0.81, joint)
  rail(f, l, r, 10.35, 0.93, 0.93, 30)
  for (const x of [l, r]) f.box(x - 0.03, 11.28, 0, x + 0.03, 11.34, 0.92, iron)
  for (let i = 0; i < 15; i++) {
    const x = l + (r - l) * (i + 0.5) / 15
    const p = (j, rad) => [x + rad * Math.cos(j * Math.PI / 4), 10.83 + rad * Math.sin(j * Math.PI / 4), 0.94]
    for (let j = 0; j < 8; j++) f.face([p(j, 0.09), p(j + 1, 0.09), p(j + 1, 0.135), p(j, 0.135)], iron)
  }
}

function wall(f, curved, centers, radius) {
  const { box, length: w } = f
  // The photograph cuts off in the sign band. No tenant names or door claims.
  panel(f, 0, -0.68, w, 10.38, 0, stone)
  panel(f, 0, 12.92, w, 32.45, 0, stone)
  let start = 0
  function jamb(end) {
    panel(f, start, 10.38, end, 12.92, 0, stone)
    for (const h of [11.13, 12.15]) panel(f, start, h, end, h + 0.024, 0.011, joint)
  }
  for (const x of centers) {
    jamb(x - radius + 0.12)
    bay(f, x, radius)
    start = x + radius - 0.12
  }
  jamb(w)
  panel(f, 0, -0.4, w, 5.46, 0.014, 0x464949)
  panel(f, 0, 5.46, w, 9.85, 0.014, shade)
  if (!curved) for (const [y, top, d, color] of [
    [9.89, 10.13, 0.32, joint], [10.13, 10.34, 0.4, highlight],
    [28.22, 28.45, 0.24, joint], [28.45, 28.6, 0.35, highlight],
    [31.97, 33.26, 0.075, stone], [33.22, 33.39, 0.17, highlight],
  ]) box(-0.022, y, -0.36, w + 0.022, top, d, color)
  for (const h of [13.17, 13.83, 27.64, 31.35]) panel(f, 0, h, w, h + 0.024, 0.011, joint)
}

// Continuous projecting stone courses turn the corner outside the three
// flatter bay faces. Return the ledges into the chord walls, not open fins.
function roundCorner({ face }) {
  const p = (i, y, d) => {
    const t = i * Math.PI / 36
    return [27.3 + (6.4 + d) * Math.sin(t), y, -6.4 + (6.4 + d) * Math.cos(t)]
  }
  for (let i = 0; i < 18; i++) {
    for (const [y, h, d, color] of [
      [9.89, 10.13, 0.23, joint], [10.13, 10.34, 0.31, highlight],
      [28.21, 28.45, 0.09, joint], [28.45, 28.6, 0.15, highlight],
      [31.97, 33.26, 0.075, stone], [33.22, 33.39, 0.17, highlight],
    ]) {
      face([p(i, y, d), p(i + 1, y, d), p(i + 1, h, d), p(i, h, d)], color)
      for (const level of [y, h]) {
        face([p(i, level, d), p(i + 1, level, d), p(i + 1, level, -0.35), p(i, level, -0.35)], color, 0, level === y ? 0.71 : 1.07)
      }
    }
  }
}

function roof({ box, face }, plan) {
  const triangles = earcut(plan.flat())
  const at = (i) => [plan[i][0], 32.45, plan[i][1]]
  for (let j = 0; j < triangles.length; j += 3) face(triangles.slice(j, j + 3).map(at), 0x777574)
  // The stepped back wall and courts follow the single matched footprint.
  for (let i = 5; i < plan.length; i++) {
    const j = (i + 1) % plan.length, [x, z] = plan[i], [u, v] = plan[j]
    face([[x, -0.68, z], [u, -0.68, v], at(j), at(i)], shade)
  }
  for (const [x, z, r, d, top] of [
    [0.25, -7.8, 2.74, -3.7, 35.03], [9.42, -13.9, 17.4, -8.1, 34.28],
    [10.02, -13.76, 13.65, -8.37, 38.37], [27.83, -13.93, 30.97, -8.28, 36.6],
    [26.14, -28.68, 33.62, -21.61, 37.14], [0.18, -21.62, 9.31, -17.91, 37.3],
    [5.03, -20.21, 7.98, -18.24, 41.91],
  ]) {
    box(x, 32.39, z, r, top - 0.18, d, 0x998d81)
    box(x - 0.06, top - 0.18, z - 0.06, r + 0.06, top, d + 0.06, 0x6e6a64)
  }
}

export function draw(batch, { ring }) {
  const f = rowFrame(batch, ring[0], ring[1], -0.68)
  const dx = (ring[1][0] - ring[0][0]) / f.length, dz = (ring[1][1] - ring[0][1]) / f.length
  const corner = (i) => {
    const t = i * Math.PI / 6
    return [27.3 + 6.4 * Math.sin(t), -6.4 + 6.4 * Math.cos(t)]
  }
  const plan = [[0, 0], corner(0), corner(1), corner(2), corner(3),
    [33.78, -29.24], [25.89, -28.72], [26, -21.64], [-0.13, -22.87]]
  const grid = ([x, z]) => [ring[0][0] + dx * x - dz * z, ring[0][1] + dz * x + dx * z]
  roof(f, plan)
  roundCorner(f)
  // Two short piers straddle the chord seams. Their heads interrupt
  // the attic rail but stop below the coping, unlike the main pylons.
  for (const i of [1, 2]) {
    const [x, z] = corner(i), t = i * Math.PI / 6
    const side = rowFrame(batch, grid([x, z]), grid([x + Math.cos(t), z - Math.sin(t)]), -0.68)
    side.box(-0.31, 13.92, -0.16, 0.57, 29.75, 0.23, joint)
    side.box(-0.26, 14.02, 0.22, 0.52, 29.59, 0.284, stone)
    side.box(-0.33, 29.59, -0.05, 0.59, 29.78, 0.32, joint)
    side.face([[-0.09, 26.72, 0.304], [0.35, 26.72, 0.304], [0.13, 26.12, 0.304]], joint)
  }
  for (let i = 0; i < 5; i++) {
    const side = rowFrame(batch, grid(plan[i]), grid(plan[i + 1]), -0.68)
    if (i === 0) {
      const centers = [4.33, 13.14, 21.95].flatMap(x => [x - 2.54, x, x + 2.54])
      wall(side, false, centers, 0.846)
      for (const x of [0.57, 8.76, 17.53, 26.44]) pier(side, x, 1.02)
      balcony(side, 19.13, 25.33)
    } else if (i === 4) {
      wall(side, false, [2.74, 5.4, 8.06, 11.62, 14.28], 0.82)
      for (const x of [0.76, 9.85, 16.09]) pier(side, x, 1.11)
    } else {
      wall(side, true, [side.length / 2 + 0.144], 0.915)
    }
  }
}
