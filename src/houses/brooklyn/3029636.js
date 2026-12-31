import earcut from 'earcut'
import { rowFrame } from '../../row-frame.js'
import { panel } from '../../kit/panel.js'
import { frontPlan } from '../../kit/plan.js'
import { bars } from '../../kit/bars.js'
import { rectReveal, sashFrame } from '../../kit/sash.js'
import { trimBands } from '../../kit/trim.js'

const brick = 0xcaa77e, buff = 0xd2b992, pale = 0xe5d5b9, shadow = 0x846b52
const stone = 0xbaa484, cream = 0xf1e4ca, sash = 0xe6e2d7, iron = 0x35393a
const verde = 0x29443e, brass = 0xc49e5e, slate = 0x716962

function envelope(f, ring, { terrace, penthouse, cornice }) {
  const { face, box, length: w } = f
  const plan = frontPlan(ring)
  function solid(points, base, top, first) {
    const cap = points.map(([x, z]) => [x, top, z])
    const triangles = earcut(points.flat())
    for (let i = 0; i < triangles.length; i += 3) {
      face([cap[triangles[i]], cap[triangles[i + 1]], cap[triangles[i + 2]]], slate, 5)
    }
    for (let i = first; i < points.length; i++) {
      const j = (i + 1) % points.length, [x, z] = points[i], [X, Z] = points[j]
      face([[x, base, z], [X, base, Z], cap[j], cap[i]], brick, 0,
        Math.abs(X - x) > Math.abs(Z - z) ? 0.85 : 0.73)
    }
  }
  // Leave only the parkway elevation open for the pierced wall below.
  solid(plan, -1.4, terrace, 1)
  box(0, terrace, -0.37, w, cornice, 0, brick)
  solid([[3.85, -3.4], [26.15, -3.4], [26.15, -10], [23.15, -10], [23.15, -19.1],
    [13.45, -19.1], [13.45, -28.7], [3.85, -28.7]], terrace, penthouse, 0)
  for (const [l, z, r, d, h] of [[9.2, -15.9, 16.1, -13.25, 46.1], [17.8, -18.9, 23.2, -13.25, 51.4]]) {
    box(l, penthouse, z, r, h - 0.15, d, stone)
    box(l - 0.09, h - 0.15, z - 0.09, r + 0.09, h, d + 0.09, slate)
  }
}

function reveal(f, l, r, y, h, depth) {
  rectReveal(f, l, y, r, h, { to: -depth, color: shadow, light: [0.92, 0.92, 0.65, 0.92] })
}

function light(f, l, r, y, h, i, j) {
  const m = (y + h) / 2
  reveal(f, l, r, y, h, 0.18)
  panel(f, l, y, r, h, -0.18, sash)
  panel(f, l + 0.065, y + 0.06, r - 0.065, m - 0.022, -0.15, j < 3 ? 0x2e353d : 0x44535d, 9.375)
  panel(f, l + 0.065, m + 0.022, r - 0.065, h - 0.06, -0.165, j < 2 ? 0x3c444c : 0x73828a, 9.375)
  panel(f, l, m - 0.03, r, m + 0.03, -0.125, sash)
  f.box(l - 0.09, y - 0.09, -0.17, r + 0.09, y, 0.123, pale)
  panel(f, l - 0.06, h, r + 0.06, h + 0.085, 0.016, stone)
  if (j === 3) {
    // Pale upright strips stand proud of the darker fields between the window groups.
    sashFrame(f, l - 0.155, 10.8, r + 0.155, 12.92, { stiles: [0.155, 0, 0.095, pale] })
  } else if (j < 3 || j > 9) {
    sashFrame(f, l - 0.083, y, r + 0.083, h, { stiles: [0.083, 0.041, pale] })
  }
  // The pale boxes are sporadic, not continuous strips across the windows.
  if ((j === 5 && [0, 3, 4, 5, 8].includes(i)) || (j === 6 && [2, 10, 11, 12].includes(i)) ||
    (j === 7 && i === 12) || (j === 11 && i === 12)) {
    const x = (l + r) / 2
    f.box(x - 0.3, y, -0.14, x + 0.3, y + 0.37, 0.24, sash)
    panel(f, x - 0.24, y + 0.05, x + 0.24, y + 0.31, 0.25, 0x706f68)
  }
}

function entrance(f, l, r, h, top) {
  const { box } = f, x = (l + r) / 2
  reveal(f, l, r, 0, h, 0.43)
  panel(f, l, 0, r, h, -0.43, iron)
  for (const t of [l, r - 0.27]) box(t, 0, -0.43, t + 0.27, h, 0.115, stone)
  for (const t of [x - 1.13, x + 0.03]) {
    box(t, 0.035, -0.425, t + 1.1, 2.68, -0.35, 0x574435)
    panel(f, t + 0.09, 0.39, t + 1.01, 2.53, -0.33, 0x222d33, 9.25)
  }
  box(l - 0.2, h - 0.03, -0.42, r + 0.2, h + 0.2, 0.18, pale)
  // The scan gives a much wider and deeper canopy than the partly obscured door.
  box(10.68, top - 0.68, 0.02, 20.39, top - 0.08, 5.89, verde)
  box(10.61, top - 0.08, -0.03, 20.46, top, 5.97, iron)
  for (const t of [top - 0.61, top - 0.18]) box(10.66, t, 5.89, 20.41, t + 0.027, 5.92, brass)
  for (let i = 0; i < 31; i++) {
    const t = 10.86 + i * 0.31
    panel(f, t, top - 0.45, t + 0.093, top - 0.32, 5.905, brass)
  }
  for (const t of [10.91, 20.04]) {
    box(t, -0.26, 5.51, t + 0.13, top - 0.68, 5.64, verde)
    box(t - 0.08, -0.22, 5.43, t + 0.21, 0.37, 5.72, iron)
  }
}

function facade(f, fit) {
  const { axes, heights, rows, terrace } = fit, w = f.length
  let base = -1.4
  rows.forEach((cy, j) => {
    const y = cy - heights[j] / 2, h = cy + heights[j] / 2
    const finish = j < 3 ? buff : j === 3 ? stone : brick
    let left = 0
    if (j === 0) {
      panel(f, 0, base, w, 0, 0, finish)
      panel(f, 0, 0, 13.27, y, 0, finish)
      panel(f, 17.47, 0, w, y, 0, finish)
    } else panel(f, 0, base, w, y, 0, j === 3 ? buff : finish)
    for (let i = 0; i < axes.length; i++) {
      if (j === 0 && (i === 5 || i === 7)) continue
      const entry = j === 0 && i === 6
      const half = i === 0 || i === 12 ? 0.655 : 0.56
      const l = entry ? 13.27 : axes[i] - half, r = entry ? 17.47 : axes[i] + half
      panel(f, left, y, l, h, 0, finish)
      if (entry) entrance(f, l, r, h, fit.canopy)
      else light(f, l, r, y, h, i, j)
      left = r
    }
    panel(f, left, y, w, h, 0, finish)
    base = h
  })
  panel(f, 0, base, w, terrace, 0, brick)
}

function balcony(f, x, half) {
  const { box } = f
  box(x - half, 3.22, -0.025, x + half, 3.41, 0.34, stone)
  panel(f, x - half, 3.41, x + half, 3.96, 0.085, shadow)
  box(x - half - 0.05, 3.96, -0.03, x + half + 0.05, 4.06, 0.39, pale)
  bars(f, { x, count: 7, span: half - 0.095, divisions: 3, first: -3 }, [
    [0.066, 3.41, 3.96, 0.148, 0.306, buff],
  ])
}

function hood(f, x, curved) {
  const { face, box } = f
  const n = curved ? 10 : 2
  function point(t, rise, z) {
    const u = 2 * t / n - 1
    return [x + u * 0.99, 6.63 + rise + 0.31 * (1 - u * u), z]
  }
  sashFrame(f, x - 0.84, 4.06, x + 0.84, 6.52, { stiles: [0.175, 0, 0.17, stone] })
  box(x - 1, 6.52, -0.01, x + 1, 6.63, 0.32, pale)
  for (let j = 0; j < n; j++) {
    const a = point(j, 0, 0.17), b = point(j + 1, 0, 0.17)
    face([[a[0], 6.57, 0.17], [b[0], 6.57, 0.17], b, a], shadow)
    const c = point(j, 0, 0.43), d = point(j + 1, 0, 0.43)
    const e = point(j + 1, 0.125, 0.43), g = point(j, 0.125, 0.43)
    face([a, b, d, c], shadow, 0, 0.7)
    face([c, d, e, g], pale)
    face([g, e, point(j + 1, 0.125, 0), point(j, 0.125, 0)], stone)
  }
  for (const t of [0, n]) {
    face([point(t, 0, 0), point(t, 0, 0.43), point(t, 0.125, 0.43), point(t, 0.125, 0)], stone)
  }
}

function courses(f, { axes, cornice }) {
  const { box, length: w } = f
  for (const i of [0, 1, 2, 3, 9, 10, 11, 12]) balcony(f, axes[i], i === 0 || i === 12 ? 0.92 : 0.82)
  for (const i of [0, 4, 6, 8, 12]) {
    const x = axes[i]
    hood(f, x, i === 4 || i === 8)
    box(x - 0.79, 36.87, 0, x + 0.79, 37.15, 0.22, stone)
    box(x - 0.9, 37.12, 0, x + 0.9, 37.22, 0.3, pale)
    for (const k of [-0.65, 0.53]) box(x + k, 35.95, 0, x + k + 0.12, 36.87, 0.12, pale)
  }
  trimBands(f, 0, w, [
    [9.98, 10.1, 0, 0, 0.15, pale], [10.1, 10.58, 0, 0, 0.07, stone],
    [10.58, 10.8, 0, 0, 0.38, pale], [12.92, 13.05, 0, 0, 0.12, shadow],
    [13.05, 13.22, 0, 0, 0.23, cream], [33.56, 33.77, 0, 0, 0.23, pale],
    [39.73, 39.93, 0, 0, 0.15, stone], [39.93, 40.54, 0, 0, 0.17, buff],
    [40.54, 40.98, 0, 0, 0.21, shadow], [40.98, cornice, 0, 0, 0.54, pale],
  ])
  for (const [l, r] of [[0, 13.27], [17.47, w]]) {
    trimBands(f, l, r, [
      [0.33, 0.48, 0, 0, 0.07, stone], [3.36, 3.49, 0, 0, 0.08, stone],
      [3.94, 4.06, 0, 0, 0.08, stone],
    ])
  }
  box(11.01, 26.5, 0, 19.74, 26.83, 0.105, stone)
  // The larger motifs below the fourth row repeat more slowly than the roof brackets.
  bars(f, { x: 0, count: 43, span: w, first: 0.5 }, [[0.17, 10.12, 10.58, 0.07, 0.265, pale]])
  bars(f, { x: 0, count: 49, span: w, first: 0.5 }, [[0.13, 40.56, 40.98, 0.21, 0.47, pale]])
}

export function draw(batch, { ring, fit }) {
  const f = rowFrame(batch, ring[0], ring[1], -0.68)
  envelope(f, ring, fit)
  facade(f, fit)
  courses(f, fit)
}
