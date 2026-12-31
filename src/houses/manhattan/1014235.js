import { TILE } from '../../geo.js'
import { bars } from '../../kit/bars.js'
import { sashFrame } from '../../kit/sash.js'
import { rowFrame } from '../../row-frame.js'

// West 26th, west to east. The photo only shows part of the western field.
const fields = [[4.53, 15.93], [20.12, 30.22], [35.62, 46.01], [51.22, 61.19]]
const buff = 0xc8b69f, pale = 0xe4ded3, ash = 0x92877a, shadow = 0x5c514a
const steel = 0x455153, black = 0x282933, metal = 0x979994, rim = 0xdedcd0
const cyan = 0x6495b2, glass = 0x35444e

// A folded curtain between side guides. Draw only the exposed skin.
function shutter(f, l, y, r, h, depth) {
  const folds = 45, pitch = (h - y) / folds
  sashFrame(f, l, y, r, h, { stiles: [0.085, depth, -0.065, steel] })
  function strip(a, z, b, d, tint) {
    f.face([[l, a, z], [r, a, z], [r, b, d], [l, b, d]], tint)
  }
  // A fold spans about one pixel from across the street: keep the tonal range narrow.
  for (let i = 0; i < folds; i++) {
    const s = y + i * pitch, lip = depth + 0.045
    strip(s, depth, s + 0.014, lip, 0xa5a7a4)
    strip(s + 0.014, lip, s + 0.032, lip, 0xb0b2ae)
    strip(s + 0.032, lip, s + 0.048, depth, 0xb6b8b3)
    strip(s + 0.048, depth, s + pitch, depth, 0xadafab)
  }
}

// Folded blades between jamb channels. The tall grille has a dark unbladed head.
function grille(f, l, y, r, h, depth, tall) {
  const jamb = 0.04
  sashFrame(f, l, y, r, h, { stiles: [jamb, depth, -0.025, steel] })
  const a = l + jamb, b = r - jamb
  for (let i = 0; i < (tall ? 14 : 4); i++) {
    const s = tall ? h - 0.41 - i * 0.11 : h - 0.08 - i * 0.1
    f.face([[a, s, -0.04], [b, s, -0.04], [b, s + 0.045, depth], [a, s + 0.045, depth]], metal)
    f.face([[a, s - 0.018, -0.04], [b, s - 0.018, -0.04], [b, s, -0.04], [a, s, -0.04]], rim)
  }
}

function street(f, parapet) {
  const { face, box, length: w } = f
  function panel(l, y, r, h, z, tint, kind = 0) {
    face([[l, y, z], [r, y, z], [r, h, z], [l, h, z]], tint, kind)
  }
  const belt = 4.38
  panel(0, belt, w, parapet, 0, pale)
  // Fine vertical grain in the shadowed panels. The material behind it is unknown.
  for (const [l, end] of fields) {
    const r = Math.min(end, w), n = Math.round((r - l) / 0.159), dx = (r - l) / n
    box(l, 4.48, 0, r, 16.57, 0.145, steel)
    for (let i = 0; i < n; i++) {
      const x = l + i * dx, p = x + 0.58 * dx
      face([[x, 4.54, 0.147], [p, 4.54, 0.196], [p, 16.51, 0.196], [x, 16.51, 0.147]], 0x7d8989)
      face([[p, 4.54, 0.196], [x + dx, 4.54, 0.147], [x + dx, 16.51, 0.147], [p, 16.51, 0.196]], 0x717c7e)
    }
    box(l, 4.47, -0.02, r, 4.61, 0.235, steel)
  }
  box(0, parapet - 0.39, -0.13, w, parapet - 0.27, 0.24, ash)
  box(0, parapet - 0.27, -0.3, w, parapet, 0.28, buff)
  box(0, parapet - 0.035, -0.35, w, parapet + 0.055, 0.31, rim)
  box(0, 4.22, -0.05, w, 4.4, 0.44, ash)
  box(0, 4.4, -0.07, w, 4.48, 0.5, rim)

  // Rectified head heights and spans; vehicles obscure the thresholds.
  const openings = [
    [13.46, 1.12, 14.82, 3.41, 'light'], [16.62, 0.12, 20.31, 3.38, 'door'],
    [21.33, 1.09, 22.24, 3.42, 'light'], [23.32, 1.09, 24.26, 3.42, 'light'],
    [29.26, 0, 35.18, 3.72, 'roll'], [35.22, 0, 36.03, 3.49, 'door'],
    [37.48, 0.38, 38.79, 2.35, 'vent'], [39.55, 0, 42.05, 2.73, 'door'],
    [43.04, 0.63, 43.92, 1.49, 'panel'], [45.7, 2.72, 46.84, 3.16, 'slot'],
    [47.11, 0, 50.51, 2.96, 'door'], [50.93, 2.72, 51.95, 3.16, 'slot'],
    [55.02, 0, 58.52, 3.56, 'door'], [59.24, 0, 60.58, 2.29, 'door'],
  ]
  function pier(l, r, bottom = -1.4, top = belt) {
    panel(l, bottom, r, top, 0, buff)
    if (bottom <= 0 && top >= 0.26) panel(l, 0, r, 0.26, 0.015, ash)
    for (let i = 1; i < 7; i++) {
      const s = i * 0.6
      if (s >= bottom && s + 0.018 <= top) panel(l, s, r, s + 0.018, 0.015, ash)
    }
  }
  let edge = 0
  for (const [l, y, r, h, type] of openings) {
    pier(edge, l)
    pier(l, r, -1.4, y)
    pier(l, r, h, belt)
    edge = r
    const depth = type === 'door' ? -0.43 : -0.19
    const corners = [[l, y], [r, y], [r, h], [l, h]]
    for (let i = 0; i < 4; i++) {
      const a = corners[i], b = corners[(i + 1) % 4]
      face([[...a, 0], [...b, 0], [...b, depth], [...a, depth]], i ? shadow : ash, 0, [1, 0.73, 0.58, 0.85][i])
    }
    if (type === 'roll') shutter(f, l, y, r, h, depth)
    else if (type === 'vent' || type === 'slot') {
      panel(l, y, r, h, depth, black)
      grille(f, l, y, r, h, depth, type === 'vent')
    } else if (type === 'panel') panel(l, y, r, h, depth, steel)
    else {
      panel(l, y, r, h, depth, glass, 9.375)
      for (const x of [l, r - 0.08]) box(x, y, depth, x + 0.08, h, depth + 0.09, black)
      if (type === 'light') continue
      panel(l, y, r, y + 0.28, depth + 0.015, black)
      if (r - l > 1.5) {
        const mid = (r + l) / 2
        box(mid - 0.06, y, depth, mid + 0.06, h, depth + 0.125, black)
        box(l, h - 0.64, depth, r, h - 0.56, depth + 0.111, black)
        for (const x of [mid - 0.23, mid + 0.23]) box(x - 0.022, 0.84, depth, x + 0.022, 1.47, depth + 0.188, metal)
      }
    }
  }
  pier(edge, w)
  box(28.14, 3.84, -0.07, w, 4.04, 1.01, ash)
  box(28.12, 3.97, -0.04, w, 4.11, 1.09, rim)
  box(32.13, 3.68, -0.11, w, 3.88, 1.64, steel)
  box(32.09, 3.67, 1.59, w, 3.92, 1.72, cyan)
  box(w - 0.08, 3.67, 0, w + 0.02, 3.92, 1.58, cyan)
  for (const center of [10.22, 24.12, 40.04]) {
    // Stepped arms stand clear of the ribbed fields.
    bars(f, { x: center, first: -1, pitch: 1.94, count: 3 }, [
      [0.056, 4.47, 4.59, 0.23, 0.32, black],
      [0.04, 4.56, 4.63, 0.26, 0.49, black],
      [0.046, 4.6, 4.82, 0.42, 0.5, black],
      [0.17, 4.76, 4.99, 0.4, 0.615, black],
    ])
  }
}

export function draw(batch, { ring, fit }) {
  const [a, b] = ring
  const f = rowFrame(batch, a, b, -0.68)
  const { face, box } = f
  const dx = b[0] - a[0], dz = b[1] - a[1], factor = TILE / (4096 * Math.hypot(dx, dz))
  const [A, B, C, D] = ring.map(([x, z]) => [((x - a[0]) * dx + (z - a[1]) * dz) * factor,
    ((x - a[0]) * dz - (z - a[1]) * dx) * factor])
  function at([x, d], y) { return [x, y, -d] }
  function wall(p, q, y, h, tint) {
    face([at(p, y), at(q, y), at(q, h), at(p, h)], tint, 0, 0.83)
  }
  function along(p, q, d) { return [p[0] + d * (q[0] - p[0]) / q[1], d] }
  function section(p, q, r, s, h) {
    face([p, q, r, s].map(point => at(point, h)), 0x938c83, 5)
    wall(q, r, -1.4, h, buff)
    wall(s, p, -1.4, h, buff)
  }
  const L = along(A, D, 2.42), R = along(B, C, 2.42)
  section(A, B, R, L, fit.step)
  wall(L, R, fit.step, fit.main, ash)
  section(L, R, C, D, fit.main)
  wall(C, D, -1.4, fit.main, buff)
  box(0, fit.step - 0.02, -0.13, f.length, fit.parapet - 0.28, -0.005, ash)
  street(f, fit.parapet)
  // Approximate raised clusters. Leave the mixed centre as simple blocks.
  for (const [l, r, front, back, h] of [[0.91, 3.88, 5.24, 9.15, 19.925], [24.99, 29.27, 5.28, 12.81, 20.215],
    [30.79, 35.3, 9.4, 19.55, 20.235], [30.14, 34.59, 19.55, 25.05, 19.91],
    [51.34, 55.16, 4.7, 8.22, 20.655], [55.16, 59.6, 7.84, 11.31, 20.69],
    [2.14, 5.48, 22.3, 27.42, 20.395], [54.6, 58.81, 20.72, 24.95, 20.575]]) {
    box(l, fit.main, -back, r, h - 0.14, -front, metal)
    box(l - 0.08, h - 0.14, -back - 0.09, r + 0.08, h, -front + 0.09, rim, 5)
    box(l + 0.27, h - 1.53, -front, r - 0.27, h - 0.47, -front + 0.023, steel)
  }
}
