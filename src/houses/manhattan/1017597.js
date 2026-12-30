import earcut from 'earcut'
import { rowFrame } from '../../row-frame.js'

const brick = 0xe1ddd0, pale = 0xf3ebda, reveal = 0xaba79f, shadow = 0x858486
const iron = 0x24252a, spandrel = 0x363741, pane = 0x536372, sky = 0x738a9b

// Local x runs south on Madison, depth east on 40th. Keep the irregular rear spur.
function mass(f, plan, low, high, color = brick) {
  const point = ([x, d], y) => [x, y, -d]
  for (const [i, a] of plan.entries()) {
    const b = plan[(i + 1) % plan.length]
    f.face([point(a, low), point(b, low), point(b, high), point(a, high)], color, 0,
      Math.abs(a[0] - b[0]) > Math.abs(a[1] - b[1]) ? 1 : 0.81)
  }
  const index = earcut(plan.flat())
  for (let i = 0; i < index.length; i += 3)
    f.face(index.slice(i, i + 3).map(j => point(plan[j], high)), 0x817d78, 5)
}

function plates(f, ring, levels) {
  const [[x, z], [X, Z]] = ring
  const u = X - x, v = Z - z, unit = f.length / (u * u + v * v)
  const plan = ring.map(([a, b]) => [((a - x) * u + (b - z) * v) * unit, ((a - x) * v - (b - z) * u) * unit])
  const [base, step, shoulder, court, ledge, neck, back, annex, cap, rim, top] = levels
  const tier = (l, d, r, end, low, high) => mass(f, [[l, d], [r, d], [r, end], [l, end]], low, high)
  mass(f, plan, -1.32, 12.75, 0x37393d)
  const well = [[-0.032, 31.9], [4.05, 31.9], [4.05, 13.3], [-0.013, 13.3]]
  mass(f, [...plan, ...well], 12.75, base)
  mass(f, [[3.95, 1.1], [18.4, 1.1], [18.4, 2.72], [21.85, 2.72], [21.85, 45.5],
    [0.9, 45.5], [0.9, 31.9], [4.05, 31.9], [4.05, 13.3], [0.9, 13.3], [0.9, 2.72], [3.95, 2.72]], base, step)
  tier(4.7, 3.7, 21.85, 45.5, step, shoulder)
  tier(4.7, 12.25, 21.85, 45.5, shoulder, court)
  tier(7.4, 6.2, 21.85, 12.25, shoulder, ledge)
  tier(7.4, 12.25, 21.85, 45.5, court, back)
  tier(10.45, 6.2, 18.85, 9.1, ledge, neck)
  tier(7.4, 9.1, 21.85, 12.25, ledge, back)
  mass(f, plan.slice(2, 6), base, annex, reveal)
  tier(7.4, 12.55, 21.85, 32.6, back, cap)
  tier(7.4, 14.5, 21.85, 31.5, cap, rim)
  tier(10.1, 12.55, 19.35, 14.5, cap, rim)
  tier(10.1, 14.5, 19.35, 30.45, rim, top)
}

// Draw strips on either elevation. Matched, projecting pier edges leave the glazing behind.
function wall(f, origin, depth, turn = false) {
  const pt = turn ? (x, y, z) => [origin - z, y, -depth + x] : (x, y, z) => [origin + x, y, -depth + z]
  const panel = (a, y, b, h, z, color, kind = 0) =>
    f.face([pt(a, y, z), pt(b, y, z), pt(b, h, z), pt(a, h, z)], color, kind, turn ? 0.82 : 1)
  function jamb(x, low, high, side) {
    const end = x + side * 0.105
    f.face([pt(x, low, 0.035), pt(x, high, 0.035), pt(x, high, 0.198), pt(x, low, 0.198)], reveal)
    panel(x, low, end, high, 0.198, side < 0 ? pale : brick)
    f.face([pt(end, low, -0.01), pt(end, high, -0.01), pt(end, high, 0.198), pt(end, low, 0.198)], brick)
  }
  function ribbon(x, width, low, high, centers, style) {
    const l = x - width / 2, r = x + width / 2
    panel(l, low, r, high, 0.034, spandrel)
    jamb(l, low, high, -1)
    jamb(r, low, high, 1)
    for (const y of centers) {
      const pair = style === 'main' || style === 'pair'
      const h = pair ? 1.08 : 0.99
      panel(l + 0.06, y - h, r - 0.06, y + h, 0.065, y > 50 ? sky : pane, 9.375)
      panel(l, y - 0.06, r, y + 0.06, 0.102, iron)
      if (pair) panel(x - 0.065, y - h, x + 0.065, y + h, 0.115, iron)
      if (style === 'simple') continue
      panel(l, y - h - 0.08, r, y - h + 0.02, 0.13, iron)
      panel(l, y + h - 0.03, r, y + h + 0.1, 0.135, y > 50 ? pale : iron)
      if (style === 'main' && y < 37) {
        for (let j = 1; j < 6; j++) {
          const a = l + width * j / 6
          panel(a, y + h + 0.12, a + 0.036, y + h + 1.16, 0.082, iron)
        }
      }
    }
  }
  function frieze(x, y, w) {
    const l = x - w / 2, r = x + w / 2
    panel(l, y, r, y + 0.98, 0.094, shadow)
    for (const a of [y, y + 0.85]) panel(l, a, r, a + 0.13, 0.155, pale)
    panel(x - w * 0.16, y + 0.12, x + w * 0.16, y + 0.87, 0.16, brick)
    for (const s of [-1, 1]) {
      const a = x + s * w * 0.4
      panel(a - 0.105, y + 0.35, a + 0.105, y + 0.86, 0.154, brick)
    }
  }
  return { panel, ribbon, frieze }
}

const series = (first, n, pitch = 3.49) => Array.from({ length: n }, (_, j) => first + pitch * j)

function avenue(f, fit) {
  const { panel, ribbon, frieze } = wall(f, 0, 0)
  const centers = series(fit.topWindow, 10, -fit.pitch)
  for (const x of fit.axes) {
    // The photograph cuts off above street level. Carry only the vertical rhythm down.
    panel(x - 1.23, 0.4, x + 1.23, 9.05, 0.03, iron)
    for (const y of [0.66, 5.18]) {
      panel(x - 1.12, y, x + 1.12, y + 3.4, 0.057, pane, 9.375)
      panel(x - 0.062, y, x + 0.062, y + 3.4, 0.085, iron)
    }
    ribbon(x, fit.lowerWidth, 9.38, 44.25, centers, 'main')
    frieze(x, 39.93, fit.lowerWidth)
    frieze(x, 43.24, fit.lowerWidth)
  }
  for (const [i, l] of [0, ...fit.axes.map(x => x + 0.93)].entries()) {
    const r = i < 6 ? fit.axes[i] - 0.93 : f.length
    panel(l, 9.38, r, 12.75, 0.018, brick)
  }
  f.box(0, 44.4, -0.23, f.length, 45.12, 0.06, brick)
  f.box(0, 45.1, -0.26, f.length, 45.22, 0.12, shadow)
  f.box(0, 9.22, -0.1, f.length, 9.39, 0.175, iron)
  const second = wall(f, 0, 1.1)
  for (const x of series(6.34, 4, 3.26)) second.ribbon(x, 1.81, 44.6, 51.56, [45.96, 49.46], 'pair')
  const third = wall(f, 0, 3.7)
  for (const x of series(6.7, 5, 3.29)) third.ribbon(x, 1.67, 51.8, 61.84, [53.5, 57, 60.5], 'single')
  const neck = wall(f, 0, 6.2)
  for (const [i, x] of series(8.95, 5, 2.87).entries()) {
    const middle = i > 0 && i < 4
    neck.ribbon(x, 1.46, 62.16, middle ? 76.1 : 72.95,
      middle ? [64, 67.5, 71, 74.5] : [64, 67.5, 71], 'single')
    neck.frieze(x, 69, 1.46)
    if (middle) neck.frieze(x, 72.48, 1.46)
  }
  for (const [l, r, d, h] of [[4, 18.4, 1.1, 51.6], [4.7, 21.85, 3.7, 62], [10.45, 18.85, 6.2, 76.5]]) {
    f.box(l, h, -d - 0.28, r, h + 0.76, -d + 0.025, brick)
    f.box(l, h + 0.72, -d - 0.31, r, h + 0.84, -d + 0.095, shadow)
  }
}

function shaft(f) {
  const front = wall(f, 0, 12.55), side = wall(f, 7.4, 32.6, true)
  for (const [j, x] of series(8.95, 5, 2.84).entries()) {
    const middle = j > 0 && j < 4
    front.ribbon(x, 1.44, 83.25, middle ? 149.93 : 140.72, series(85.3, middle ? 19 : 16), 'single')
    if (middle) front.frieze(x, 148.6, 1.44)
    else wall(f, 0, 14.5).ribbon(x, 1.34, 141.3, 149.72, [144.7, 148.2], 'single')
  }
  for (const x of series(1.8, 7, 2.74))
    side.ribbon(x, 1.38, 83.25, 140.72, series(85.3, 16), 'single')
  for (const x of series(3, 5, 2.74))
    side.ribbon(x, 1.38, 141.1, 149.75, [144.7, 148.2], 'single')
  const crown = wall(f, 0, 14.5)
  for (const x of series(11.79, 3, 2.84)) {
    crown.ribbon(x, 1.44, 150.24, 153.95, [152], 'single')
    crown.frieze(x, 153.23, 1.44)
  }
  // The rear and south sides are inferred from the exposed corner rhythm.
  for (const [s, z] of [[-1, 32.6], [1, 12.55]]) {
    for (const u of series(1.8, s === -1 ? 5 : 7, 2.74)) {
      const panel = (a, b, d, color, kind = 0) => {
        const p = (x, y) => s === -1 ? [7.4 + x, y, -z - d] : [21.85 + d, y, -z - x]
        f.face([p(u - 0.69, a), p(u + 0.69, a), p(u + 0.69, b), p(u - 0.69, b)], color, kind, 0.83)
      }
      panel(83.3, 140.9, 0.04, spandrel)
      for (const y of series(85.3, 16)) panel(y - 1, y + 1, 0.073, pane, 9.375)
    }
  }
}

function returns(f) {
  for (const d of [13.3, 45.6]) {
    const side = wall(f, -0.045, d, true)
    for (const x of series(1.8, 4, 3.21)) {
      side.ribbon(x, 1.59, 12.8, 44.32, series(14.03, 9), 'simple')
      if (d - x > 3) wall(f, 0.9, d, true).ribbon(x, 1.59, 44.6, 51.47, [46, 49.46], 'simple')
    }
  }
  for (const x of series(1.7, 5, 3.52)) {
    wall(f, 4.05, 31.9, true).ribbon(x, 1.75, 12.8, 51.53, series(14.03, 11), 'simple')
    wall(f, 4.7, 31.9, true).ribbon(x, 1.75, 51.67, 65.3, series(53.5, 4), 'simple')
    wall(f, 7.4, 31.9, true).ribbon(x, 1.58, 65.65, 83.15, series(67.5, 5), 'simple')
  }
  for (const x of series(1.7, 4, 3.14)) {
    wall(f, 4.7, 45.5, true).ribbon(x, 1.6, 51.64, 65.2, series(53.5, 4), 'simple')
    wall(f, 7.4, 45.5, true).ribbon(x, 1.6, 65.61, 83.1, series(67.5, 5), 'simple')
  }
}

export function draw(batch, { ring, fit }) {
  const f = rowFrame(batch, ring[0], ring[1], fit.grade)
  plates(f, ring, fit.roof)
  avenue(f, fit)
  returns(f)
  shaft(f)
}
