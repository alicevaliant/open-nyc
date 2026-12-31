import { archHead } from '../../kit/arches.js'
import { corniceBands } from '../../kit/cornice.js'
import { panel as pane } from '../../kit/panel.js'
import { roundel } from '../../kit/roundels.js'
import { rectReveal, sashFrame } from '../../kit/sash.js'
import { rowFrame } from '../../row-frame.js'

// 23rd Avenue. The scan resolves a taller gable between two lower pitches.
// Dimensions in metres, d positive away from the street.
export function draw(batch, spec) {
  const f = rowFrame(batch, spec.ring[0], spec.ring[1], -0.68)
  const { face, box } = f
  const mid = 5.48
  const wall = 0xbebbb5, roof = 0x924c38, edge = 0xe1ded5

  // Keep the changes of width at the ends of the aisles and the clipped apse.
  function pitch(left, plan, ridge, slope) {
    const height = x => ridge - slope * Math.abs(x - mid)
    const p = (i, y = height(plan[i][0])) => [plan[i][0], y, -plan[i][1]]
    const n = plan.length
    for (let i = 1; i < n - 1; i++) face([p(0), p(i), p(i + 1)], roof, -1, left ? 0.9 : 1.06)
    for (let i = 0; i < n - 1; i++) {
      if (plan[i][1] === plan[i + 1][1] && plan[i][1] < 3) continue
      const light = left ? 0.81 : 0.91
      const e = (j, h) => p(j, height(plan[j][0]) - h)
      face([p(i, -0.26), p(i + 1, -0.26), e(i + 1, 0.18), e(i, 0.18)], wall, -1, light)
      face([e(i, 0.18), e(i + 1, 0.18), p(i + 1), p(i)], edge, 0, light)
    }
  }
  for (const left of [true, false]) {
    const x = left ? 2.22 : 8.74
    pitch(left, [[mid, 1.24], [x, 1.24], [x, 27.38], [left ? 3.38 : 7.22, 28.67], [mid, 28.67]], 10.7, 0.4)
    const outer = left ? -0.94 : 11.83, back = left ? -0.13 : 10.75
    pitch(left, [[x, 2.64], [outer, 2.64], [outer, 19.05], [x, 19.05]], 9.24, 0.396)
    pitch(left, [[x, 19.05], [back, 19.05], [back, 27.38], [x, 27.38]], 9.24, 0.396)
  }

  const dark = 0x393839, glass = 0x262128, gold = 0xe8b667, marble = 0xf8f4eb
  const panel = pane.bind(null, f)
  function cross(x, y, z, size, color) {
    const w = size / 14
    box(x - w, y, z - w, x + w, y + size, z + w, color)
    box(x - 5 * w, y + 7 * w, z - w, x + 5 * w, y + 9 * w, z + w + 0.003, color)
  }
  function arc(x, y, radius, z, color, width = 0, kind = 0, rise = 0) {
    archHead(f, { x, spring: y, radius, rise: radius + rise, segments: 16 }, ({ band, fan }) => {
      if (width) band(0, z, -width, z, color)
      else fan(z, color, kind)
    })
  }
  // Perforated screens: pale annuli and crossed bars over dark lights.
  function screen(frame, x, y, rows, z, single = false) {
    const w = single ? 0.155 : 0.322
    const spring = y + rows * 0.303
    pane(frame, x - w, y, x + w, spring, z, glass, 9.25)
    archHead(frame, { x, spring, radius: w, segments: 16 }, ({ fan }) => fan(z, glass, 9.25))
    function rose(cx, cy) {
      roundel(frame, { x: cx, y: cy, segments: 8 }, ({ band }) =>
        band(0.156, z + 0.016, 0.10, z + 0.016, marble))
      pane(frame, cx - 0.02, cy - 0.107, cx + 0.02, cy + 0.107, z + 0.021, marble)
      pane(frame, cx - 0.107, cy - 0.02, cx + 0.107, cy + 0.02, z + 0.024, marble)
    }
    for (let i = 0; i < rows; i++) {
      for (const offset of single ? [0] : [-0.155, 0.155]) rose(x + offset, y + 0.16 + i * 0.303)
    }
    if (!single) rose(x, spring + 0.11)
    return { radius: w, spring }
  }
  // At the inner faces only the stretch above the nave roof is visible.
  // Read the shorter light in a frame running back from the front corner.
  function returnLight(cx) {
    const side = cx < mid ? 1 : -1
    const frame = {
      face(points, color, kind) {
        face(points.map(([d, y, out]) => [cx + side * (1.39 + out), y, -d]), color, kind, 0.85)
      },
    }
    const x = 1.34, sill = 9.77
    const { radius, spring } = screen(frame, x, sill, 5, 0.015)
    archHead(frame, { x, spring, radius, segments: 16 }, ({ band }) => {
      band(0, 0.015, 0, 0.05, dark)
      band(0, 0.05, 0.11, 0.05, dark)
      band(0.11, 0.05, 0.11, 0, dark)
    })
    for (const sign of [-1, 1]) {
      const d = x + sign * radius, outer = d + sign * 0.11
      pane(frame, d, sill, outer, spring, 0.05, dark)
      frame.face([[d, sill, 0.015], [d, spring, 0.015], [d, spring, 0.05], [d, sill, 0.05]], dark)
      frame.face([[outer, sill, 0], [outer, spring, 0], [outer, spring, 0.05], [outer, sill, 0.05]], dark)
    }
    const w = radius + 0.11
    pane(frame, x - w, sill - 0.05, x + w, sill, 0.05, dark)
    rectReveal(frame, x - w, sill - 0.05, x + w, sill, { to: 0.05, color: dark })
  }
  function inset(cx, y, top, icon) {
    const half = icon ? 0.42 : 0.36
    const spring = top - half
    const w = half + 0.096
    arc(cx, spring, w, 0.047, dark, 0.11)
    for (const s of [-1, 1]) {
      const x = cx + s * (w - 0.05)
      box(x - 0.05, y, 0, x + 0.05, spring, 0.048, dark)
    }
    panel(cx - w, y - 0.05, cx + w, y, 0.05, dark)
    if (!icon) {
      screen(f, cx, y, y > 8 ? 7 : 4, 0.015)
      return
    }
    panel(cx - half, y, cx + half, spring, 0.012, gold)
    arc(cx, spring, half, 0.012, gold)
    const cloth = cx < mid ? 0x36527a : 0x296451
    arc(cx, spring - 0.13, 0.23, 0.035, marble)
    panel(cx - 0.1, spring - 0.26, cx + 0.1, spring - 0.035, 0.046, 0x936044)
    face([[cx - 0.31, y, 0.05], [cx + 0.32, y, 0.05], [cx + 0.16, spring - 0.23, 0.05], [cx - 0.11, spring - 0.23, 0.05]], cloth)
    panel(cx - 0.09, y + 0.09, cx - 0.04, spring - 0.28, 0.062, gold)
  }
  for (const cx of [1.28, 9.68]) {
    box(cx - 1.39, -0.22, -2.68, cx + 1.39, 12, 0, wall, -1)
    box(cx - 1.43, -0.24, -2.72, cx + 1.43, 0.38, 0.07, dark)
    for (let i = 0; i < 66; i++) {
      const y = 0.38 + i * 0.176
      const width = i % 2 ? 0.17 : 0.31
      for (const x of [cx - 1.39, cx + 1.39 - width]) panel(x, y, x + width, y + 0.158, 0.026, dark)
    }
    for (let y = 1; y < 12; y += 0.95) panel(cx - 1.38, y, cx + 1.38, y + 0.012, 0.009, 0x938f89)
    inset(cx, 1.85, 3.84, true)
    inset(cx, 5.05, 6.64, false)
    inset(cx, 9.22, 11.73, false)
    returnLight(cx)
    // Both sloping eaves rise to the central cap; the front gable hides most of the finial.
    for (const z of [0, -2.68]) face([[cx - 1.39, 12, z], [cx + 1.39, 12, z], [cx, 12.56, z]], wall)
    for (const s of [-1, 1]) {
      const x = cx + s * 1.465
      face([[cx, 12.64, 0.25], [x, 12.08, 0.25], [x, 12.08, -2.87], [cx, 12.64, -2.87]], dark)
      face([[cx, 12.64, 0.25], [x, 12.08, 0.25], [x, 11.96, 0.25], [cx, 12.52, 0.25]], dark)
      face([[x, 12.08, 0.25], [x, 12.08, -2.87], [x, 11.96, -2.87], [x, 11.96, 0.25]], dark)
    }
    cross(cx, 12.56, -1.18, 0.53, gold)
  }
  panel(2.22, 0, 8.74, 9.396, -1.24, wall, -1)
  face([[2.22, 9.396, -1.24], [8.74, 9.396, -1.24], [mid, 10.7, -1.24]], wall)
  cross(mid, 10.65, -1.21, 0.77, marble)
  arc(mid, 8.06, 1.2, -1.17, dark, 0.18)
  for (const s of [-1, 1]) {
    const x = mid + s * 1.11
    box(x - 0.09, 6.2, -1.24, x + 0.09, 8.06, -1.16, dark)
    panel(Math.min(x, mid + s * 2.85), 7.97, Math.max(x, mid + s * 2.85), 8.14, -1.18, dark)
    screen(f, mid + s * 0.7, 6.98, 3, -1.19, true)
    const end = mid + s * 3.26
    face([[mid, 10.7, -1.16], [end, 9.396, -1.16], [end, 9.32, -1.16], [mid, 10.624, -1.16]], roof)
  }
  screen(f, mid, 6.88, 6, -1.19)

  const sill = 1.78, spring = 4.48
  function leaf(x, w) {
    // A single upper field crosses the stile between the two lower panels.
    const wood = 0xbd743d, left = x - w, right = x + w
    const relief = { from: -1.06, to: -1.1, color: 0x94512d, light: [1.16, 0.8, 0.64, 0.95] }
    const inner = 0.7 * w, stile = 0.11 * w
    box(left, sill, -1.16, right, 4.09, -1.1, 0xd39151)
    rectReveal(f, left, sill, right, 4.09, relief)
    sashFrame(f, left, sill, right, 4.09, { stiles: [w - inner, -1.06, wood] })
    for (const [base, top] of [[sill, 2.05], [2.82, 3.06], [3.9, 4.09]])
      panel(x - inner, base, x + inner, top, -1.06, wood)
    panel(x - stile, 2.05, x + stile, 2.82, -1.06, wood)
    rectReveal(f, x - inner, 2.05, x - stile, 2.82, relief)
    rectReveal(f, x + stile, 2.05, x + inner, 2.82, relief)
    rectReveal(f, x - inner, 3.06, x + inner, 3.9, relief)
    cross(x, 3.32, -1.0675, 0.455, 0x784227)
  }
  const jambs = [2.76, 4.21, 6.75, 8.2]
  box(2.61, -0.21, -1.28, 8.35, sill, 0.52, edge)
  for (const x of jambs) {
    const w = Math.abs(x - mid) < 2 ? 0.15 : 0.08
    box(x - w, sill, -0.05, x + w, spring, 0.32, marble)
    for (const y of [sill, spring - 0.13]) box(x - w - 0.04, y, -0.08, x + w + 0.04, y + 0.13, 0.36, edge)
    box(x - w, spring, -1.24, x + w, 6.17, 0.28, gold)
  }
  for (const [cx, radius] of [[3.45, 0.61], [mid, 1.12], [7.51, 0.61]]) {
    // Cut a real soffit through the gold spandrel. The doors stand behind the columns.
    const extra = cx === mid ? 0.38 : 0.08
    const at = (i, z) => [cx + radius * Math.cos(i * Math.PI / 20), spring + (radius + extra) * Math.sin(i * Math.PI / 20), z]
    for (let i = 0; i < 20; i++) {
      const p = at(i, 0.28), q = at(i + 1, 0.28)
      face([p, q, [q[0], 6.17, 0.28], [p[0], 6.17, 0.28]], gold)
      face([p, q, at(i + 1, -1.18), at(i, -1.18)], edge, 0, 0.72)
    }
    arc(cx, spring, radius + 0.17, 0.365, marble, 0.175, 0, extra)
    arc(cx, spring, radius + 0.135, 0.375, edge, 0.033, 0, extra)
    arc(cx, spring, radius, -1.16, 0xbc813e, 0, 0, extra)
    arc(cx, spring + 0.04, radius * 0.56, -1.13, gold)
    panel(cx - radius, sill, cx + radius, 4.11, -1.15, 0x241b19)
    corniceBands(f, cx - radius, cx + radius, 4.11, [
      [4.18, -1.2, -0.98, marble],
      [4.41, -1.2, -1.035, cx === mid ? gold : 0xb67443],
      [spring, -1.2, -0.98, edge],
    ])
    if (cx === mid) leaf(5, 0.47) // the right leaf stands open
    else for (const s of [-1, 1]) leaf(cx + s * 0.5 * radius, radius * 0.48)
  }
  for (const x of [2.67, 7.13]) box(x, 5.93, -1.24, x + 1.16, 6.17, 0.304, marble)
  for (const s of [-1, 1]) {
    const x = mid + s * 1.67
    face([[x, 6.16, 0.35], [mid, 6.16, 0.35], [mid, 6.95, 0.35], [x, 6.54, 0.35]], gold)
    face([[x, 6.54, 0.36], [mid, 6.95, 0.36], [mid, 7.16, 0.36], [x, 6.75, 0.36]], marble)
    face([[x, 6.75, 0.36], [mid, 7.16, 0.36], [mid, 6.68, -1.24], [x, 6.61, -1.24]], edge)
    face([[x, 6.75, 0.36], [x, 6.61, -1.24], [x, 6.17, -1.24], [x, 6.17, 0.36]], marble)
  }
  for (const s of [-1, 0, 1]) {
    const x = mid + 0.84 * s, y = 6.58 - 0.19 * Math.abs(s)
    arc(x, y, 0.205, 0.38, edge)
    panel(x - 0.127, y - 0.17, x + 0.127, y, 0.39, [0xa44232, 0x526883, 0x54704a][s + 1])
    panel(x - 0.063, y - 0.02, x + 0.063, y + 0.11, 0.402, 0x94512d)
  }
  for (let i = 1; i <= 10; i++) {
    const z = 0.52 + 0.275 * i
    const y = sill * (11 - i) / 11
    box(2.63, -0.23, z - 0.275, 8.33, y, z, edge)
    box(2.62, y - 0.04, z - 0.27, 8.34, y + 0.008, z + 0.016, marble)
  }
  for (const x of [2.52, 8.24]) {
    for (const u of [x, x + 0.2]) face([[u, -0.21, 0], [u, -0.21, 3.28], [u, 0.94, 3.28], [u, 2.67, 0]], wall)
    face([[x, 2.67, 0], [x + 0.2, 2.67, 0], [x + 0.2, 0.94, 3.28], [x, 0.94, 3.28]], edge)
    panel(x, -0.21, x + 0.2, 0.94, 3.28, wall)
  }
  for (const x of [4.41, 6.55]) {
    for (const i of [0, 4, 9]) {
      const z = 0.52 + i * 0.275, y = sill * (11 - i) / 11
      box(x - 0.021, y - 0.18, z - 0.021, x + 0.021, y + 0.83, z + 0.021, dark)
    }
    for (const dx of [-0.025, 0.025]) {
      const u = x + dx
      face([[u, sill + 0.8, 0.52], [u, 1.12, 3], [u, 1.18, 3], [u, sill + 0.86, 0.52]], dark)
    }
    face([[x - 0.025, sill + 0.86, 0.52], [x + 0.025, sill + 0.86, 0.52], [x + 0.025, 1.18, 3], [x - 0.025, 1.18, 3]], dark)
  }
}
