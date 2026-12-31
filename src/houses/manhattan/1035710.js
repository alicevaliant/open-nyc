import { rowFrame } from '../../row-frame.js'
import { rectReveal } from '../../kit/sash.js'

// 11 East 52nd. Coordinates are frontage, height, depth in metres. Four
// separate inclines reset at the projecting lips of the glass wings.
const alloy = 0xece5d8, edge = 0xf2eee0, joint = 0x969895, dark = 0x213338
const seam = 0xc5c2ba
const glass = 9.375

export function draw(batch, { ring, fit }) {
  const f = rowFrame(batch, ring[0], ring[1], -0.68)
  const [[a, b], [c, e], [r, s]] = ring
  const w = f.length, m = w / 2, span = Math.hypot(c - a, e - b)
  const back = ((r - c) * (e - b) - (s - e) * (c - a)) * w / (span * span)
  const skew = ((r - c) * (c - a) + (s - e) * (e - b)) * w / (span * span * back)
  const point = (x, y, d) => [x + d * skew, y, -d]
  const face = (pts, color, kind = 0, light = 1) => f.face(pts.map(p => point(...p)), color, kind, light)
  function screen(l, y, r, h, depth, color, kind = 0) {
    const a = typeof depth === 'function' ? depth(y) : depth
    const b = typeof depth === 'function' ? depth(h) : depth
    face([[l, y, a], [r, y, a], [r, h, b], [l, h, b]], color, kind)
  }
  function block(l, y, d, r, h, t, color, top = color) {
    screen(l, y, r, h, d, color)
    for (const x of [l, r]) face([[x, y, d], [x, y, t], [x, h, t], [x, h, d]], color, 0, 0.73)
    face([[l, h, d], [r, h, d], [r, h, t], [l, h, t]], top, 0, 1.03)
    face([[l, y, d], [r, y, d], [r, y, t], [l, y, t]], color, 0, 0.48)
    screen(l, y, r, h, t, color)
  }

  function pair(inner, outer, bottom, top, front, end, color) {
    block(m - outer, bottom, front, m - inner, top, end, color)
    block(m + inner, bottom, front, m + outer, top, end, color)
  }

  const crown = h => 3.86 + (h - 44) * 0.137
  const runs = [
    [h => Math.max(0.65, 1.64 + (h - 13) * 0.123), [-0.62, 5.4, 9.1, 12.65, 16.16, 19.72, 23.14, 26.68, 27.85], 3],
    [h => 3.35 + (h - 29) * 0.135, [28.8, 33.26, 36.22], 4],
    [h => 3.55 + (h - 36) * 0.137, [36.22, 40.72, 43.84], 4],
    [crown, [43.84, 48.24, 51.81, 55.15, 58.47, 62.17, 65.33], 4],
  ]
  function sides(a, b, d, t, end) {
    for (const x of [0, w]) {
      face([[x, a, d], [x, b, t], [x, b, end], [x, a, end]], 0x898d8a, 0, x ? 0.92 : 0.8)
    }
  }
  for (const [depth, levels, bays] of runs) {
    const y = levels[0], h = levels.at(-1), foot = depth(y)
    const gap = y < 0 ? 0.18 : y < 40 ? 0.62 : 0.49
    const plane = delta => h => depth(h) + delta
    for (let i = 1; i < levels.length; i++) {
      const a = levels[i - 1], b = levels[i]
      sides(a, b, depth(a), depth(b), back)
      screen(m - gap, a, m + gap, b, plane(0.65), dark)
      for (const x of [m - gap, m + gap]) {
        face([[x, a, depth(a)], [x, b, depth(b)], [x, b, depth(b) + 0.65], [x, a, depth(a) + 0.65]], 0x4e5b5b)
      }
      for (const [l, r] of [[0, m - gap], [m + gap, w]]) {
        screen(l, a, r, b, depth, b < 26 ? 0x305960 : b < 44 ? 0x537e80 : 0x557c8f, glass)
        screen(l, b - 0.14, r, b, plane(-0.04), dark)
        screen(l, b - 0.1, r, b - 0.055, plane(-0.06), joint)
        if (y < 0 && i > 1) continue // The lower fins span multiple rows.
        for (let j = 0; j <= bays; j++) {
          const x = l + (r - l) * j / bays, width = j === 0 || j === bays ? 0.105 : 0.059
          screen(Math.max(l, x - width), a, Math.min(r, x + width), b, plane(-0.085), alloy)
        }
        if (y > 0 && i === 1) block(l, a, foot - 0.12, r, a + 0.93, foot + 1.25, edge)
      }
      if (y >= 28) {
        block(m - gap, a, depth(a) + 0.05, m + gap, a + 1.28, depth(a) + 0.77, alloy)
        screen(m - 0.095, a, m + 0.095, b, plane(-0.35), edge)
        for (const x of [m - 0.095, m + 0.095]) {
          face([[x, a, depth(a) - 0.35], [x, b, depth(b) - 0.35], [x, b, depth(b) + 0.66], [x, a, depth(a) + 0.66]], joint)
        }
      }
    }
    if (y < 0) {
      // Three exposed lights per side, between the fork and the wider edge
      // rail. Carry their returns up the single incline above the canopy.
      const rake = { face: (pts, ...args) => face(pts.map(([x, y, z]) => [x, y, depth(y) + z]), ...args) }
      for (const sign of [-1, 1]) {
        for (const [a, b] of [[1.45, 1.55], [2.2, 2.3], [2.95, 3.05], [3.75, m]]) {
          const [l, r] = sign < 0 ? [m - b, m - a] : [m + a, m + b]
          screen(l, levels[1], r, h, plane(-0.085), alloy)
          rectReveal(rake, l, levels[1], r, h, { from: -0.085, to: 0, color: joint })
        }
      }
    }
  }
  block(0, 27.85, 3.46, w, 28.8, back, dark)
  // The lower side panes continue below the crop. A shallow projecting
  // canopy follows the low laser returns; the entrance itself is unresolved.
  block(0.3, 5.16, -1.44, w - 0.3, fit.canopy, 1.09, joint)
  block(0.31, 5.35, -1.48, w - 0.31, fit.canopy, -1.4, edge)

  // The lower split is off centre. The cheeks step back from the blade
  // at the same height and carry two equal heads, each with an inner notch.
  for (const [l, r] of [[m - 1.42, m - 0.48], [m + 0.08, m + 1.42]]) {
    block(l, 5.45, 1.08, r, 18.59, 2.5, alloy)
    for (let y = 5.72; y < 18.57; y += 0.27) screen(l, y, r, y + 0.018, 1.065, seam)
  }
  block(m - 0.77, 18.59, 1.72, m + 0.77, 20.29, 2.83, dark)
  pair(0.77, 1.42, 18.59, 20.29, 1.08, 2.65, alloy)
  pair(0.45, 1.42, 20.29, 20.78, 0.78, 2.83, edge)
  block(m - 0.12, 5.45, 0.32, m + 0.12, 22.1, 1.82, edge)
  block(m - 2.58, 22.06, 0.37, m + 2.58, 26.765, 3.54, dark)
  const pieces = [[-2.58, 22.06, 2.58, 23.16], [-2.58, 23.16, -0.115, 24.25], [0.115, 23.16, 2.58, 24.25],
    [-2.58, 24.25, -1.34, 24.83], [1.34, 24.25, 2.58, 24.83], [-2.58, 24.83, 2.58, fit.mask]]
  for (const [l, a, r, b] of pieces) {
    block(m + l, a, 0, m + r, b, 0.45, alloy)
    for (let y = 22.22; y < b; y += 0.25) if (y >= a) screen(m + l, y, m + r, y + 0.024, -0.012, seam)
  }
  for (const x of [m - 2.58, m + 2.46]) block(x, 22.06, 0.45, x + 0.12, fit.mask, 3.36, joint)

  // Narrow frame follows the two shoulders as well as the stem of the T.
  block(m - 1.42, 24.83, -0.05, m + 1.42, 24.91, 0, edge)
  block(m - 0.195, 23.08, -0.05, m + 0.195, 23.16, 0, edge)
  pair(1.34, 1.42, 24.17, 24.83, -0.05, 0, edge)
  pair(0.195, 1.34, 24.17, 24.25, -0.05, 0, edge)
  pair(0.115, 0.195, 23.16, 24.25, -0.05, 0, edge)

  // Slotted crown with two tapering shadows beside the central blade.
  const top = fit.crown
  sides(65.33, fit.roof, crown(65.33), crown(fit.roof), back)
  sides(fit.roof, top, crown(fit.roof), crown(top), 10.44)
  screen(0, 65.33, w, top, h => crown(h) + 0.24, dark)
  const sill = crown(65.33)
  face([[0, 65.33, sill], [w, 65.33, sill], [w, 65.33, sill + 0.24], [0, 65.33, sill + 0.24]], dark)
  for (const x of [m - 0.48, m + 0.48]) {
    face([[x, 65.33, sill], [x, 65.33, sill + 0.24], [x, top, crown(top) + 0.24], [x, top, crown(top)]], joint)
  }
  for (const [l, r] of [[0, m - 0.48], [m + 0.48, w]]) {
    for (const [a, b] of [[65.33, 66.69], [68.27, 69.77], [71.45, 77.39], [78.68, top]]) screen(l, a, r, b, crown, alloy)
    const x = l ? w : 0, sign = l ? -1 : 1
    screen(Math.min(x, x + sign * 1.68), 66.69, Math.max(x, x + sign * 1.68), 68.27, crown, alloy)
    face([[x, 69.77, crown(69.77)], [x + sign * 3.42, 69.77, crown(69.77)], [x + sign, 71.45, crown(71.45)], [x, 71.45, crown(71.45)]], alloy)
  }
  screen(m - 0.095, 65.33, m + 0.095, top, h => crown(h) - 0.13, edge)
  screen(m - 0.48, 83.5, m + 0.48, top, crown, alloy)
  screen(0, -0.62, w, fit.roof, back, 0x898782)
  const roof = 0x727778
  for (const [y, d, t] of [[top, crown(top), 10.44], [fit.roof, 10.44, back]]) {
    face([[0, y, d], [w, y, d], [w, y, t], [0, y, t]], roof, 5)
  }
  screen(0, fit.roof, w, top, 10.44, joint)
  block(1.96, fit.roof, 12.94, 5.24, 84.495, 16.49, joint, roof)
}
