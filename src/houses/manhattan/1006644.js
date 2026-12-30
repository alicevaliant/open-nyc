import { rowFrame } from '../../row-frame.js'

const buff = 0xd0ab84, cream = 0xecd7ae, granite = 0x948b83, recess = 0x503f38
const pane = 0x40505e, bronze = 0x403b35, lead = 0x736f70, copper = 0x66928c
const pi = Math.PI

// A second plane running down Taras Shevchenko Place, or one facet of a lantern.
function plane(f, x, z, a = 0) {
  const c = Math.cos(a), s = Math.sin(a)
  return (points, ...finish) => f.face(points.map(([u, h, v]) =>
    [x + c * u + s * v, h, z - s * u + c * v]), ...finish)
}

function panel(face, l, y, r, h, z, color, kind = 0) {
  face([[l, y, z], [r, y, z], [r, h, z], [l, h, z]], color, kind)
}

// Raised curved ring with returns to the wall; the same profile scales from
// the little blind arches under the coping to the broad gable mouldings.
function curve(face, x, y, w, rise, z, trim, color, fill, kind = 0) {
  const steps = w > 2 ? 24 : w > 0.4 ? 12 : 6
  function p(i, offset, d) {
    const a = i * pi / steps
    return [x + (w + offset) * Math.cos(a), y + (rise + offset) * Math.sin(a), d]
  }
  for (let i = 0; i < steps; i++) {
    const j = i + 1
    if (fill) face([[x, y, z / 3], p(i, 0, z / 3), p(j, 0, z / 3)], fill, kind)
    face([p(i, 0, z), p(i, trim, z), p(j, trim, z), p(j, 0, z)], color)
    for (const r of [0, trim]) face([p(i, r, z), p(j, r, z), p(j, r, 0), p(i, r, 0)], r ? granite : recess)
  }
}

function light(face, x, sill, crown, w, divisions = 0, glass = pane) {
  const rise = w * 1.18, y = crown - rise, t = Math.min(0.18, w * 0.35)
  panel(face, x - w, sill, x + w, y, 0.06, glass, 9.375)
  curve(face, x, y, w, rise, 0.18, t, cream, glass, 9.375)
  for (const [edge, s] of [[x - w, -1], [x + w, 1]]) {
    panel(face, edge, sill, edge + s * t, y, 0.18, cream)
    face([[edge, sill, 0.06], [edge, y, 0.06], [edge, y, 0.18], [edge, sill, 0.18]], recess)
  }
  panel(face, x - w - t, sill - 0.1, x + w + t, sill, 0.21, granite)
  for (let i = 1; i <= divisions; i++) {
    const h = sill + i * (y - sill) / divisions
    panel(face, x - w, h - 0.04, x + w, h + 0.04, 0.09, bronze)
  }
  if (w > 1) for (const dx of [-0.48, 0, 0.48])
    panel(face, x + w * dx - 0.04, sill, x + w * dx + 0.04, crown - rise * dx * dx, 0.1, bronze)
}

function lantern(f, x, z, base, neck, radius, cap) {
  const n = 8, w = radius * Math.tan(pi / n)
  const at = (i, r, h) => {
    const a = (i * 2 - 1) * pi / n
    return [x + r * Math.sin(a) / Math.cos(pi / n), h, z + r * Math.cos(a) / Math.cos(pi / n)]
  }
  for (let i = 0; i < n; i++) {
    const face = plane(f, x + radius * Math.sin(i * pi / 4), z + radius * Math.cos(i * pi / 4), i * pi / 4)
    panel(face, -w, base, w, neck, 0, granite)
    f.face([[x, base, z], at(i, radius, base), at(i + 1, radius, base)], granite)
    light(face, 0, base + 0.26, neck - 0.34, w * 0.49, 4, recess)
    panel(face, -w, neck - 0.23, w, neck - 0.13, 0.04, cream)
    for (let k = 0; k < 6; k++) {
      const point = (j, t) => at(j, radius * Math.cos(t * pi / 12), neck + (cap - neck) * Math.sin(t * pi / 12))
      const q = [point(i, k), point(i + 1, k), point(i + 1, k + 1)]
      if (k < 5) q.push(point(i, k + 1))
      f.face(q, lead, 0, 0.85 + k * 0.05)
    }
  }
  f.box(x - 0.04, cap - 0.1, z - 0.04, x + 0.04, cap + 1.03, z + 0.04, bronze)
  f.box(x - 0.31, cap + 0.66, z - 0.04, x + 0.31, cap + 0.74, z + 0.04, bronze)
}

function corner(f, x, width, near) {
  f.box(x, -0.6, -3.1, x + width, 10.44, 0, buff)
  f.box(x + 0.14, 10.4, -2.96, x + width - 0.14, 11.63, -0.14, buff)
  const front = plane(f, x, 0), flank = plane(f, x + width, 0, pi / 2)
  for (const face of [front, flank]) {
    panel(face, 0, -0.32, width, 2.25, 0.02, granite)
    panel(face, 0, 2.25, width, 2.32, 0.04, cream)
    for (let i = -1; i <= 1; i++) light(face, width / 2 + i * 0.64, 6.53, i ? 8.28 : 8.6, 0.223)
    curve(face, width / 2, 10.4, 1.44, 1, 0.13, 0.11, granite, buff)
    for (const offset of [0, 2.55]) for (let i = 0; i < 4; i++)
      panel(face, offset + i * 0.14, 8.03, offset + i * 0.14 + 0.06, 8.24, 0.04, recess)
  }
  if (near) {
    light(flank, 1.45, 1.48, 2.74, 0.19, 0, recess)
    curve(front, 1.54, 2.35, 0.72, 0.82, 0.13, 0.09, cream, buff)
    panel(front, 1, 0, 2.08, 2.35, 0.075, 0x835128)
    for (const y of [0.22, 1.09]) panel(front, 1.1, y, 1.98, y + 0.72, 0.09, 0x62381f)
  }
  lantern(f, x + width / 2, -1.55, 11.42, 13.85, 1.08, 15.15)
}

function barrel(face, x, w, depth, spring, rise) {
  const p = (i, z) => [x + w * Math.cos(i * pi / 20), spring + rise * Math.sin(i * pi / 20), z]
  for (let i = 0; i < 20; i++) {
    face([p(i, 0), p(i + 1, 0), p(i + 1, -depth), p(i, -depth)], lead)
    for (const z of [0, -depth]) face([[x, spring, z], p(i, z), p(i + 1, z)], buff)
  }
}

// The upper map part starts at world y=33. Keep it generated. Carry the drum
// into its underside rather than put a second cupola through the map block.
function crossing(f) {
  const n = 16, r = 7.15, w = r * Math.tan(pi / n)
  for (let i = 0; i < n; i++) {
    const a = (2 * i + 1) * pi / n
    const face = plane(f, 11 + r * Math.sin(a), -14.35 + r * Math.cos(a), a)
    panel(face, -w, 16.5, w, 23.85, 0, cream)
    panel(face, -w, 18.1, w, 18.35, 0.06, granite)
    light(face, 0, 19.1, 22.36, 0.78, 2)
    curve(face, 0, 21.6, w - 0.1, 1.5, 0.13, 0.1, lead)
    panel(face, -w, 23.85, w, 33.7, 0, copper)
    panel(face, -w, 23.85, -w + 0.08, 33.7, 0.045, lead)
  }
  f.box(3.58, 33.48, -21.71, 18.46, 33.7, -5.91, lead)
}

// Only the right contours survive the tree canopy. Carry the curved head and
// circular grille rhythm across the hidden portion, not an iconographic scene.
function portal(f, x) {
  const front = f.face
  panel(front, x - 4.68, 5.4, x + 4.68, 12.16, 0.06, pane, 9.375)
  curve(front, x, 12.16, 4.68, 2.9, 0.21, 0.17, granite, pane, 9.375)
  for (let i = -4; i <= 4; i++) {
    const a = x + i * 1.03
    const crown = 12.1 + 2.9 * Math.sqrt(1 - (i / 4.56) ** 2)
    panel(front, a - 0.03, 5.4, a + 0.03, crown, 0.09, bronze)
    for (let h = 6.05; h < crown - 0.34; h += 1.06) {
      const p = (j, r) => [a + r * Math.sin(j * pi / 5), h + r * Math.cos(j * pi / 5), 0.12]
      for (let j = 0; j < 10; j++) front([p(j, 0.43), p(j, 0.49), p(j + 1, 0.49), p(j + 1, 0.43)], 0x464344)
    }
  }
  for (const s of [-1, 1]) {
    const a = x + s * 4.87
    f.box(a - 0.16, -0.3, 0, a + 0.16, 12.23, 0.27, cream)
    f.box(a - 0.29, 12.15, 0, a + 0.29, 12.41, 0.36, granite)
    const pier = x + s * 6.14
    f.box(pier - 0.38, -0.2, -0.1, pier + 0.38, 15.78, 0.29, buff)
    f.box(pier - 0.51, 15.78, -0.1, pier + 0.51, 15.98, 0.4, granite)
    f.box(pier - 0.39, -0.2, 0, pier + 0.39, 2.29, 0.33, granite)
    for (let i = 0; i < 3; i++) {
      const z = 0.32 + i * 0.48
      f.box(x + s * 2.37 - 0.026, 0.7 - i * 0.23, z, x + s * 2.37 + 0.026, 1.83 - i * 0.23, z + 0.05, bronze)
    }
    const rail = x + s * 2.37
    front([[rail, 1.94, 0], [rail, 1, 2.04], [rail, 1.08, 2.04], [rail, 2.02, 0]], granite)
  }
  // Narrow shadowed gate and stone landings under a warm band.
  panel(front, x - 4.61, 0, x + 4.61, 5.2, 0.05, granite)
  panel(front, x - 2.16, 0.8, x + 2.16, 4.97, 0.09, bronze)
  for (let i = -13; i <= 13; i++) {
    const a = x + i * 0.15
    panel(front, a - 0.026, 0.8, a + 0.026, 4.95, 0.12, recess)
  }
  for (let i = 0; i < 18; i++) {
    const h = 1.07 + i * 0.21
    panel(front, x - 2.12, h, x + 2.12, h + 0.047, 0.14, 0x58534e)
  }
  for (const side of [-1, 1]) {
    const edge = x + side * 2.06
    panel(front, edge - 0.07, 1, edge + 0.07, 4.97, 0.18, recess)
    for (let i = 0; i < 5; i++) {
      const c = x + side * 3.31, y = 1.02 + i * 0.77
      panel(front, c - 0.87, y, c + 0.87, y + 0.025, 0.06, lead)
    }
  }
  for (const dx of [-4.4, -2.24, 2.24, 4.4]) f.box(x + dx - 0.19, 0, 0, x + dx + 0.19, 5, 0.46, cream)
  f.box(x - 4.66, 4.96, 0, x + 4.66, 5.27, 0.52, granite)
  f.box(x - 4.6, 5.27, 0, x + 4.6, 6.03, 0.26, 0xba8946)
  for (let i = 0; i < 6; i++) f.box(x - 4.67, -0.16, i * 0.34, x + 4.67, 0.15 * (6 - i), 0.34 * (i + 1), granite)
}

export function draw(m, { ring: [a, b], fit }) {
  const f = rowFrame(m, a, b, -0.68)
  const { length: W, face, box } = f, x = W / 2
  const side = plane(f, W - 0.22, 0, pi / 2)
  // Lower rear terrace, two deep recesses and apse under the longer barrel.
  box(0, -1.4, -34.02, 21.93, 5.15, -3.1, buff)
  box(0.01, 5.15, -6.25, 21.94, 6.3, -3.1, buff)
  box(5.8, 5.15, -32.25, 16.5, 13.01, -26.5, buff)
  barrel(plane(f, 0, -26.5), x, 5.35, 5.75, 13, 2.5)
  box(3.1, -1.4, -27.6, W - 3.1, 14.49, 0, buff)
  barrel(face, x, x - 3.1, 27.6, 14.49, 3.3)
  box(-0.08, 5.15, -22.55, W - 0.22, 14.44, -6.1, buff)
  barrel(side, 14.325, 8.225, W - 0.14, 14.44, 3.3)
  for (const end of [face, side]) {
    const cx = end === face ? x : 14.325
    curve(end, cx, 14.43, 7.48, 4.26, 0.32, 0.22, granite, buff)
    for (const s of [-1, 1]) {
      const edge = cx + s * 7.52
      panel(end, edge - 0.47, 5.2, edge + 0.47, 14.45, 0.08, buff)
      for (const dx of [-0.31, 0, 0.31]) curve(end, edge + dx, 13.95, 0.119, 0.22, 0.15, 0.03, cream, recess)
    }
  }
  portal(f, x)
  corner(f, 0, 3.1, false)
  corner(f, W - 3.1, 3.1, true)
  box(x - 1.35, 17.73, -1.4, x + 1.35, 18.54, 0, buff)
  lantern(f, x, 0, 18.42, 21.64, 1.31, 22.86)
  const [sill, center, wing] = fit.transept
  light(side, 14.325, sill, center, 1.86, 4, 0x746561)
  for (const d of [10.34, 18.31]) light(side, d, sill, wing, 0.77, 4, 0x746561)
  for (const d of [6.28, 22.14]) box(W - 0.27, 5.16, -d - 0.25, W - 0.09, 14.46, -d + 0.25, buff)
  box(3, 14.5, -22.86, 19.27, 16.93, -5.98, buff)
  crossing(f)
}
