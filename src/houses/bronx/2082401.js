import earcut, { flatten } from 'earcut'
import { rowFrame } from '../../row-frame.js'
import { frontPlan } from '../../kit/plan.js'
import { panel } from '../../kit/panel.js'
import { rectReveal, sashFrame } from '../../kit/sash.js'
import { trimBands } from '../../kit/trim.js'

const siding = 0xded3b6, line = 0xb9ad94, cream = 0xf5ecda, edge = 0xe5d7bb
const shade = 0x887d6d, trim = 0xfff7e8, slate = 0x756e6b, seam = 0x534e4e, pane = 0x57616a

// x along the long porch elevation; positive z toward the photographer.
// A quarter turn makes the same local tools face Belden Street.
function street({ face, box }) {
  return {
    box(l, y, a, r, h, b, c, kind) { box(a, y, -r, b, h, -l, c, kind) },
    face(points, ...args) { face(points.map(([x, y, z]) => [z, y, -x]), ...args) },
  }
}

function base(f, ring) {
  const outline = frontPlan(ring)
  const order = earcut(outline.flat())
  const at = (i, y) => [outline[i][0], y, outline[i][1]]
  for (let i = 0; i < order.length; i += 3) f.face(order.slice(i, i + 3).map(j => at(j, 1.31)), shade)
  for (let i = 0; i < outline.length; i++) {
    const j = (i + 1) % outline.length
    f.face([at(i, -0.5), at(j, -0.5), at(j, 1.31), at(i, 1.31)], shade)
    f.face([at(i, 1.31), at(j, 1.31), at(j, 1.46), at(i, 1.46)], edge)
  }
}

function beam({ face }, a, b, w, z, depth, c = trim) {
  const dx = b[0] - a[0], dy = b[1] - a[1], t = w / (2 * Math.hypot(dx, dy))
  const p = [[a, 1], [b, 1], [b, -1], [a, -1]].map(([[x, y], s]) => [x - s * dy * t, y + s * dx * t, z])
  face(p, c)
  const q = p.map(([x, y]) => [x, y, z - depth])
  face(q, c, 0, 0.81)
  for (let i = 0; i < 4; i++) {
    const j = (i + 1) % 4
    face([p[i], p[j], q[j], q[i]], edge, 0, 0.85)
  }
}

function wall({ face, box }, l, r, h, z, peak = h, bottom = -0.4) {
  if (bottom < h) box(l, bottom, z - 0.13, r, h, z, siding)
  if (peak > h) face([[l, h, z], [(l + r) / 2, peak, z], [r, h, z]], siding)
  for (let i = Math.max(9, Math.ceil(bottom / 0.15)); i * 0.15 < peak - 0.04; i++) {
    const y = i * 0.15, w = y > h ? (r - l) * (y - h) / (2 * (peak - h)) : 0
    face([[l + w, y, z + 0.01], [r - w, y, z + 0.01], [r - w, y + 0.019, z + 0.01], [l + w, y + 0.019, z + 0.01]], line)
  }
  for (const x of [l, r - 0.115]) if (bottom < h) box(x, Math.max(1.32, bottom), z - 0.02, x + 0.115, h, z + 0.052, cream)
}

function window(f, x, y, w, h, z, blind = false, wallZ = z) {
  const l = x - w / 2, r = x + w / 2, mid = (y + h) / 2
  // The pale casing stands clear of a dark lining and two stepped sashes.
  rectReveal(f, l - 0.088, y - 0.07, r + 0.088, h + 0.09, {
    from: wallZ, to: z + 0.23, color: edge, light: [0.62, 0.86, 1, 0.79],
  })
  sashFrame(f, l - 0.088, y - 0.07, r + 0.088, h + 0.09, { stiles: [0.088, z + 0.23, trim] })
  panel(f, l, y - 0.07, r, y, z + 0.23, trim)
  panel(f, l, h, r, h + 0.09, z + 0.23, trim)
  rectReveal(f, l, y, r, h, { from: z + 0.23, to: z + 0.12, color: shade })
  for (const [b, t, depth] of [[y, mid, 0.16], [mid, h, 0.12]]) {
    panel(f, l, b, r, t, z + depth, pane, 9.375)
    sashFrame(f, l, b, r, t, {
      stiles: [0.041, z + depth + 0.016, edge],
      rails: [0.04, z + depth + 0.016, edge], inset: 0.041, at: [b === y ? y : h - 0.04],
    })
  }
  trimBands(f, l, r, [
    [y - 0.103, y - 0.057, 0.107, z, z + 0.28, edge],
    [h + 0.08, h + 0.132, 0.117, z, z + 0.26, edge],
    [mid, mid + 0.055, 0, z + 0.115, z + 0.19, cream],
  ])
  if (blind) {
    for (let a = h - 0.087; a > h - 0.55; a -= 0.05) {
      panel(f, l + 0.041, a, r - 0.041, a + 0.043, z + 0.128, line)
    }
  }
}

// One half of the west verge: a lobed opening at the king post, a small
// eye at the shoulder and open spaces along the rake. Offsets down from apex.
function westVerge({ face }, x, high, lip) {
  const outline = [
    [0.03, 0.23], [2.86, 2.92], [2.86, 3.19], [2.58, 3.19], [2.55, 3.04],
    [2.35, 2.89], [2.08, 2.85], [2.02, 2.65], [1.84, 2.48], [1.73, 2.59],
    [1.56, 2.56], [1.48, 2.41], [1.5, 2.23], [1.27, 1.95], [0.95, 1.75],
    [0.63, 1.66], [0.19, 1.67], [0.13, 1.84], [0.03, 1.88],
  ]
  const openings = [
    [[0.12, 0.51], [0.39, 0.92], [0.12, 0.88]],
    [[0.3, 1.11], [0.32, 1.01], [0.42, 1], [0.46, 1.12], [0.55, 1.1], [0.61, 1.2],
      [0.54, 1.32], [0.46, 1.33], [0.51, 1.45], [0.44, 1.52], [0.31, 1.45], [0.25, 1.52],
      [0.17, 1.46], [0.21, 1.31], [0.12, 1.26], [0.14, 1.13], [0.21, 1.08]],
    [[0.76, 1.16], [1.14, 1.53], [0.65, 1.53]],
    [[1.1, 1.65], [1.36, 1.65], [1.72, 2.05], [1.6, 2.13], [1.39, 1.86]],
    [[1.57, 2.39], [1.6, 2.31], [1.68, 2.28], [1.76, 2.31], [1.79, 2.39],
      [1.76, 2.47], [1.68, 2.5], [1.6, 2.47]],
    [[2.08, 2.39], [2.43, 2.73], [2.17, 2.73]],
  ]
  const { vertices, holes } = flatten([outline, ...openings])
  const indices = earcut(vertices, holes)
  for (const sign of [-1, 1]) {
    const plane = z => Array.from({ length: vertices.length / 2 }, (_, i) =>
      [x + sign * vertices[i * 2], high - vertices[i * 2 + 1], z])
    const front = plane(lip), back = plane(lip - 0.1)
    for (let i = 0; i < indices.length; i += 3) {
      const tri = indices.slice(i, i + 3)
      face(tri.map(j => front[j]), trim)
      face(tri.map(j => back[j]), edge, 0, 0.83)
    }
    let start = 0
    for (const end of [...holes, front.length]) {
      for (let i = start; i < end; i++) {
        const j = i + 1 === end ? start : i + 1
        face([front[i], front[j], back[j], back[i]], edge, 0, 0.73)
      }
      start = end
    }
  }
}

// Two intersecting ridges plus a short dormer above the porch.
function gable(f, x, high, span, slope, z, back, role = 'west') {
  const { face, box } = f, h = high - span * slope, lip = z + 0.31
  const dormer = role === 'dormer'
  wall(f, x - span + 0.23, x + span - 0.23, h + slope * 0.23, z, high, dormer ? 6.91 : -0.4)
  for (const sign of [-1, 1]) {
    const e = x + sign * span
    // End the main eave at the dormer jambs rather than running it through the windows.
    const sections = role === 'street' && sign < 0
      ? [[back, 9.86, span], [9.86, 12.8, 2.68], [12.8, lip, span]] : [[back, lip, span]]
    const at = (u, d, rise = 0.018) => [x + sign * u, high - u * slope + rise, d]
    for (const [a, b, run] of sections) {
      face([[x, high, b], [x, high, a], at(run, a, 0), at(run, b, 0)], slate)
      for (let j = 0.12; j < run - 0.025; j += 0.12) {
        face([at(j, b), at(j, a), at(j + 0.015, a), at(j + 0.015, b)], seam)
      }
      if (run === span) box(e - 0.053, h - 0.1, a, e + 0.053, h, b, edge)
    }
    beam(f, [x, high], [e, h], 0.145, lip + 0.032, 0.26, cream)
    beam(f, [x, high - 0.13], [e, h - 0.13], 0.057, lip + 0.056, 0.15, shade)
    beam(f, [x, high - 0.21], [e, h - 0.21], 0.105, lip + 0.033, 0.15)
    if (role === 'west') continue
    // Scalloped braces below the verge; open spandrels at the peak.
    const scale = dormer ? 0.61 : 1
    const pt = (u, v) => [x + sign * u * scale, high - v * scale]
    const arc = [[0, 1.35], [0.55, 1.34], [1, 1.44], [1.41, 1.64], [1.72, 1.93], [1.84, 2.13]]
    for (let i = 1; i < arc.length; i++) beam(f, pt(...arc[i - 1]), pt(...arc[i]), 0.09, lip, 0.12)
    beam(f, pt(0.49, 0.73), pt(0.49, 1.34), 0.084, lip, 0.09)
    beam(f, pt(0.04, 1.26), pt(0.49, 0.88), 0.07, lip, 0.09)
    for (const u of [1.82, 2.43, 2.88]) {
      if (u * scale > span) continue
      const c = x + sign * u * scale, top = high - u * scale * slope - 0.17
      box(c - 0.065, top - 0.27, lip - 0.09, c + 0.065, top, lip, cream)
      box(c - 0.094, top - 0.28, lip - 0.11, c + 0.094, top - 0.21, lip + 0.018, trim)
    }
  }
  if (role === 'west') westVerge(f, x, high, lip)
  const drop = role === 'west' ? 1.9 : dormer ? 1.01 : 1.62
  box(x - 0.056, high - drop, lip - 0.11, x + 0.056, high + 0.13, lip + 0.02, trim)
  box(x - 0.074, high - 0.036, back, x + 0.074, high + 0.025, lip, seam)
}

function rail(f, a, b, y, z, h) {
  f.box(a, y, z - 0.12, b, y + 0.09, z, cream)
  f.box(a, y + h, z - 0.12, b, y + h + 0.09, z, trim)
  for (const i of [0, 1]) {
    const l = a + i * (b - a) / 2, r = l + (b - a) / 2
    beam(f, [l, y + 0.07], [r, y + h], 0.073, z, 0.06)
    beam(f, [l, y + h], [r, y + 0.07], 0.073, z - 0.064, 0.06)
  }
  for (const x of [a, (a + b) / 2, b]) f.box(x - 0.079, y - 0.03, z - 0.14, x + 0.079, y + h + 0.15, z + 0.026, trim)
}

function bay(f, end) {
  const { box, face } = f
  // The gutters wrap a shallow hipped skirt; three lights face the street.
  box(14.27, 1.27, -6.1, 15.47, 4.58, -2.11, siding)
  box(14.31, 1.24, -6.18, 15.59, 1.4, -2.05, edge)
  box(14.29, 4.48, -6.32, 15.78, 4.65, -1.94, edge)
  box(14.24, 4.64, -6.35, 15.82, 4.69, -1.91, seam)
  box(14.31, 5.06, -6.04, 15.58, 5.13, -2.21, cream)
  face([[15.82, 4.69, -1.91], [15.82, 4.69, -6.35], [15.58, 5.06, -6.04], [15.58, 5.06, -2.21]], slate)
  for (const [d, top] of [[1.91, 2.21], [6.35, 6.04]]) {
    face([[14.31, 4.69, -d], [15.82, 4.69, -d], [15.58, 5.06, -top], [14.31, 5.06, -top]], slate)
  }
  rail(end, 2.27, 5.96, 5.13, 15.54, 0.39)
  rail(f, 14.35, 15.49, 5.13, -2.23, 0.39)
  window(f, 14.89, 2.12, 0.54, 3.94, -2.11)
  for (const x of [2.81, 4.11, 5.41]) window(end, x, 2.12, x === 4.11 ? 0.99 : 0.71, 3.93, 15.47)
  // A short top light on the west return and paired supports below the eaves.
  box(14.65, 3.66, -2, 15.13, 3.7, -1.96, cream)
  for (const s of [-1, 1]) {
    const x = 14.89 + s * 0.45
    box(x - 0.046, 1.4, -2.11, x + 0.046, 4.48, -1.88, cream)
    beam(f, [x, 4], [x - s * 0.16, 4.48], 0.066, -1.85, 0.13)
    box(x - 0.067, 4, -2.11, x + 0.067, 4.07, -1.84, trim)
  }
  for (const x of [2.26, 3.4, 4.82, 5.99]) {
    for (const s of [-1, 1]) {
      const a = x + 0.066 * s
      end.box(a - 0.043, 1.4, 15.46, a + 0.043, 4.48, 15.71, cream)
      beam(end, [a, 4.03], [a + 0.15 * s, 4.49], 0.066, 15.75, 0.14)
    }
    end.box(x - 0.127, 4, 15.49, x + 0.127, 4.07, 15.76, trim)
  }
  // Only the middle opening has a low triangular head under the crossed boards.
  end.face([[3.53, 4.02, 15.71], [4.69, 4.02, 15.71], [4.11, 4.19, 15.71]], cream)
  for (const s of [-1, 1]) {
    beam(end, [4.11 + s * 0.58, 4.03], [4.11, 4.2], 0.055, 15.76, 0.1)
    beam(end, [4.11 + s * 0.6, 4.11], [4.11 - s * 0.6, 4.46], 0.083, 15.7 + s * 0.04, 0.075)
  }
}

function porch(f, end) {
  const { box, face } = f
  box(8.53, 1.13, -1.62, 14.36, 1.46, 0.05, edge)
  box(8.56, 4.34, -1.61, 14.38, 4.58, 0.035, line)
  face([[8.51, 4.63, 0.11], [14.49, 4.63, 0.11], [14.49, 4.94, -1.66], [8.51, 4.94, -1.66]], slate)
  box(8.56, 4.48, -0.13, 14.45, 4.65, 0.12, edge)
  const postProfile = [
    [1.41, 4.39, 0.077, -0.14, 0.035, cream],
    ...[1.43, 3.7, 4.29].map(y => [y, y + 0.085, 0.117, -0.17, 0.064, trim]),
  ]
  for (const a of [8.76, 11.32, 13.88]) trimBands(f, a, a, postProfile)
  for (const l of [8.76, 11.32]) {
    for (const s of [-1, 1]) {
      const x = l + 1.28 + s * 1.28
      beam(f, [x, 3.75], [x - s * 0.83, 4.37], 0.085, 0, 0.086)
      beam(f, [x, 4.37], [x - s * 0.52, 3.96], 0.074, -0.09, 0.086)
    }
    box(l + 0.52, 4.04, -0.1, l + 2.04, 4.12, -0.02, trim)
    box(l + 1.24, 3.97, -0.1, l + 1.32, 4.39, -0.02, trim)
  }
  // The return has a second post against the siding. Two rising braces
  // meet over a short tie with a central pendant and open triangular spaces.
  trimBands(end, 1.45, 1.45, postProfile.map(([y, h, w, a, b, color]) =>
    [y, h, w, 13.93 + a, 13.93 + b, color]))
  end.box(0.04, 4.23, 13.79, 1.48, 4.35, 13.98, edge)
  end.box(0.38, 3.99, 13.87, 1.12, 4.055, 13.96, trim)
  end.box(0.72, 3.92, 13.86, 0.78, 4.25, 13.97, trim)
  for (const a of [0.05, 1.45]) {
    beam(end, [a, 3.75], [0.75, 4.26], 0.079, 13.95, 0.09)
    beam(end, [a, 4.26], [(a + 0.75) / 2, 4.02], 0.068, 13.96, 0.08)
  }
  // Approximate connection between raised porch and the flattened lot grade.
  for (let i = 0; i < 8; i++) {
    const y = (8 - i) * 1.41 / 8, d = 0.34 + i * 0.265
    box(9.31, -0.4, d - 0.29, 10.89, y, d, shade)
    box(9.28, y - 0.052, d - 0.26, 10.92, y + 0.01, d + 0.036, edge)
  }
  // The central part of the opening sits behind a tree in the photograph.
  box(10.45, 1.4, -1.61, 11.76, 4.08, -1.41, edge)
  box(10.56, 1.42, -1.42, 11.65, 3.97, -1.37, 0x574e42)
  box(10.68, 2.6, -1.38, 11.53, 3.83, -1.34, pane, 9.375)
  window(f, 12.99, 2.01, 0.78, 3.95, -1.55)
}

export function draw(batch, { ring }) {
  const f = rowFrame(batch, ring[0], ring[1], -0.68), end = street(f)
  const { box, face } = f
  base(f, ring)
  // Low rear lean-to and connector behind the cross wing.
  box(0.08, -0.34, -7.01, 3.1, 6.22, -1.76, siding)
  box(0.04, 1.31, -1.76, 3.07, 4.01, -0.05, line)
  face([[0, 4.02, 0], [3.02, 4.02, 0], [3.02, 4.44, -1.87], [0, 4.44, -1.87]], slate)
  for (const z of [-1.63, -7.16]) {
    face([[0, 6.22, z], [3.14, 6.22, z], [3.14, 6.96, -4.25], [0, 6.96, -4.25]], slate)
  }
  face([[0.08, 6.22, -1.63], [0.08, 6.22, -7.16], [0.08, 6.96, -4.25]], siding)
  box(2.89, 1.27, -9.41, 8.67, 7.03, -0.11, siding)
  face([[2.89, 7.03, -9.41], [8.67, 7.03, -9.41], [5.78, 9.78, -9.41]], siding)
  gable(f, 5.78, 9.78, 3.12, 0.95, 0, -9.6)
  window(f, 5.92, 5.04, 1.01, 6.57, 0, true)
  window(f, 5.92, 2.08, 1.01, 3.68, 0)
  box(8.62, 1.3, -7.13, 14.3, 6.73, -1.62, siding)
  wall(f, 8.66, 14.32, 6.92, -1.55)
  gable(end, 4.24, 9.47, 3.19, 0.95, 14.42, 5.84, 'street')
  for (const d of [3.86, 4.62]) window(end, d, 5.25, 0.57, 6.58, 14.42, true)
  gable(f, 11.33, 8.37, 1.74, 1.02, -1.51, -3.4, 'dormer')
  for (const x of [10.95, 11.71]) window(f, x, 5.1, 0.56, 6.53, -1.51, true, -1.55)
  box(10.94, 8.52, -4.66, 11.6, 10.83, -3.86, 0x96664e)
  box(10.9, 10.83, -4.7, 11.64, 10.93, -3.82, shade)
  porch(f, end)
  bay(f, end)
}
