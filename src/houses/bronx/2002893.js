import { rowFrame } from '../../row-frame.js'
import { panel } from '../../kit/panel.js'
import { rectReveal } from '../../kit/sash.js'
import { rakeBands, traceryBar } from '../../kit/rake.js'
import { archHead } from '../../kit/arches.js'
import { lettering } from '../../lettering.js'

const plaster = 0xe5d6c3, ashlar = 0xd9c8b5, brown = 0xaf9986, light = 0xf1e4d4, shade = 0x907765
const metal = 0x342f33, pane = 0x3e474f, sill = 0xb4aea2, roof = 0x827870

// Splayed joints above the round heads; the fanlights continue the iron sash.
function arch(f, x, z, half, entry, wing, central) {
  const { face, box } = f
  const rad = entry ? 1.076 : 0.957, spring = 5.51 - rad, y = entry ? 1.44 : 1.98
  const l = x - rad, r = x + rad
  const wall = entry ? z + 0.4 : z
  const jamb = (a, b) => {
    box(a, 1.355, z - 0.312, b, 6.522, wall, ashlar)
    for (let i = 1; i < 7; i++) {
      const t = 1.44 + 0.445 * i
      panel(f, a, t, b, t + 0.045, wall + 0.018, 0x947c6e)
    }
  }
  jamb(x - half, l)
  jamb(r, x + half)
  if (!entry) box(l, 1.38, z - 0.31, r, y, wall + 0.105, ashlar)
  panel(f, l, y, r, spring + 0.016, z - 0.135, entry ? metal : pane, entry ? 0 : 9.375)
  for (const a of [l + 0.05, x, r - 0.05]) panel(f, a - 0.043, y, a + 0.043, spring, z - 0.054, metal)
  panel(f, l, y + 0.86, r, y + 0.936, z - 0.038, metal)
  if (!central) panel(f, l, spring - 0.05, r, spring + 0.026, z - 0.038, metal)
  if (!wing) {
    for (const a of [x - 0.52, x + 0.52]) panel(f, a - 0.017, y, a + 0.017, spring, z - 0.031, metal)
    for (const t of [y + 0.428, y + 1.743]) panel(f, l, t, r, t + 0.027, z - 0.024, metal)
  }
  if (central) {
    // Paired pale folds behind the lower sash leave a dark wedge at center.
    for (const side of [-1, 1]) {
      const fold = (u, v) => [x + side * u, v, z - 0.105]
      const top = spring - 0.08
      traceryBar(f, [x + side * 0.35, spring + 0.35], [x + side * 0.65, spring + 0.65], 0.06, z - 0.039, metal)
      face([fold(0.87, y), fold(0.93, y), fold(0.93, top), fold(0.48, top)], 0xb59b80)
      face([fold(0.76, y), fold(0.87, y), fold(0.48, top), fold(0.34, top)], 0xdcc6a9)
    }
    panel(f, l, spring - 0.105, r, spring + 0.016, z - 0.012, metal)
    panel(f, x - 0.047, spring, x + 0.047, spring + rad - 0.044, z - 0.044, metal)
    archHead(f, { x, spring, radius: rad / 2, segments: 8 }, ({ band }) => {
      band(0, z - 0.052, 0.065, z - 0.052, metal)
    })
  }
  const n = wing ? 8 : 12
  const arc = (i, w, depth) => [x + w * Math.cos(i * Math.PI / n), spring + w * Math.sin(i * Math.PI / n), depth]
  for (let i = 0; i < n; i++) {
    const a = arc(i, rad, z - 0.135), b = arc(i + 1, rad, z - 0.135)
    const c = arc(i, rad, wall), d = arc(i + 1, rad, wall)
    face([[x, spring, z - 0.135], a, b], pane, 9.375)
    face([a, b, d, c], shade)
    face([c, d, [d[0], 6.522, wall], [c[0], 6.522, wall]], ashlar)
    face([arc(i, rad - 0.078, z - 0.065), arc(i, rad, z - 0.065), arc(i + 1, rad, z - 0.065), arc(i + 1, rad - 0.078, z - 0.065)], metal)
    if (i % 2 === 1) {
      if (!central) face([[x, spring, z - 0.039], arc(i, rad, z - 0.039), arc(i + 0.127, rad, z - 0.039)], metal)
      const outer = Math.min((half - 0.04) / Math.abs(Math.cos(i * Math.PI / n)), 1.93)
      face([arc(i, rad, wall + 0.013), arc(i, outer, wall + 0.013), arc(i + 0.075, outer, wall + 0.013), arc(i + 0.098, rad, wall + 0.013)], brown)
    }
  }
  if (!entry) return
  for (const t of [x - 0.842, x + 0.074]) {
    panel(f, t, 1.504, t + 0.768, 4.096, z - 0.114, 0x4a4039)
    panel(f, t + 0.068, 2.011, t + 0.7, 3.93, z - 0.092, 0x302b2d)
  }
  for (const j of [-1, 1]) {
    const a = x + 1.661 * j
    box(a - 0.033, 4.76, wall, a + 0.033, 4.841, wall + 0.637, metal)
    box(a - 0.022, 4.19, wall + 0.519, a + 0.022, 4.8, wall + 0.568, metal)
    box(a - 0.185, 3.64, wall + 0.356, a + 0.185, 4.206, wall + 0.727, metal)
    panel(f, a - 0.12, 3.711, a + 0.12, 4.11, wall + 0.731, 0xb4a481)
  }
  face([[x - 0.15, 5.5, wall + 0.067], [x + 0.15, 5.5, wall + 0.067], [x + 0.471, 6.522, wall + 0.067], [x - 0.471, 6.522, wall + 0.067]], light)
}

// On the projecting block the two tiers sit inside the wall, not on it.
function upper(f, x, z, y, h, pediment, half) {
  const { face } = f
  const w = pediment ? 0.709 : 0.646, l = x - w, r = x + w
  const back = half ? z - 0.2 : z + 0.02
  const stile = half ? 0.045 : 0.027, rail = half ? 0.08 : 0.045
  const sash = half ? 0x514c4d : metal
  const lip = pediment ? 0.13 : 0
  if (half) {
    panel(f, x - half, y, l, h, z, plaster)
    panel(f, r, y, x + half, h, z, plaster)
    rectReveal(f, l, y, r, h, { from: back, to: z, color: brown, light: [1, 0.72, 0.48, 0.82] })
    rectReveal(f, l - 0.17, y - 0.123, r + 0.17, y, { from: z, to: z + 0.16, color: brown, light: [0.58, 0.85, 1.1, 0.76] })
  }
  panel(f, l, y, r, h, back, sash)
  panel(f, l + 0.062, y + 0.058, r - 0.062, h - 0.067, back + 0.019, half ? 0x758598 : pane, 9.375)
  panel(f, x - stile, y, x + stile, h, back + 0.044, sash)
  for (const t of [0.28, 0.66]) {
    const u = y + (h - y) * t
    panel(f, l, u, r, u + rail, back + 0.048, sash)
  }
  panel(f, l - 0.17, y - 0.123, r + 0.17, y, z + 0.16, brown)
  if (!pediment) return
  for (const t of [l - 0.133, r]) {
    panel(f, t, y, t + 0.133, h + 0.493, z + lip, brown)
    panel(f, t - 0.038, h, t + 0.177, h + 0.178, z + 0.16, light)
  }
  for (const t of [l - 0.133, r + 0.133]) {
    face([[t, y, z], [t, y, z + lip], [t, h + 0.424, z + lip], [t, h + 0.424, z]], shade)
  }
  for (const t of [l, r]) {
    face([[t, y, z], [t, y, z + lip], [t, h, z + lip], [t, h, z]], shade)
  }
  face([[l, h, z], [l, h, z + lip], [r, h, z + lip], [r, h, z]], shade, 0, 0.64)
  panel(f, l, h, r, h + 0.424, z + lip, 0xb59f89)
  f.box(l - 0.364, h + 0.424, z - 0.02, r + 0.364, h + 0.555, z + 0.41, light)
  const n = pediment === 'round' ? 8 : 2
  const p = (i, offset) => {
    const t = 2 * i / n - 1
    return [x + t * 1.073, h + 0.555 + 0.485 * (1 - t * t), z + offset]
  }
  for (let i = 0; i < n; i++) {
    const a = p(i, 0.14), b = p(i + 1, 0.14)
    const base = h + 0.555
    const fill = [a, b]
    if (i + 1 < n) fill.push([b[0], base, b[2]])
    if (i > 0) fill.push([a[0], base, a[2]])
    face(fill, shade)
    face([a, b, p(i + 1, 0.46), p(i, 0.46)], 0x695449)
    rakeBands(f, a, b, [[0, 0.15, z + 0.46, light]], { back: z })
  }
  for (const i of [0, n]) {
    const [t, base] = p(i, 0)
    face([[t, base, z], [t, base + 0.15, z], [t, base + 0.15, z + 0.46], [t, base, z + 0.46]], brown)
  }
}

function facade(f, l, r, z, back, n, wing) {
  const { box, face } = f
  const w = (r - l) / n
  box(l, -0.41, back, r, 14.606, z - 0.308, ashlar)
  box(l, -0.4, z - 0.31, r, 1.435, z, brown)
  const tiers = wing ? [[7.22, 9.49], [11.572, 13.86]] : [[7.587, 10.22], [11.81, 14.249]]
  if (wing) box(l, 6.52, z - 0.32, r, 14.606, z, plaster)
  else {
    rectReveal(f, l, 6.52, r, 14.606, { from: z - 0.308, to: z, color: plaster })
    for (const [y, h] of [[6.52, tiers[0][0]], [tiers[0][1], tiers[1][0]], [tiers[1][1], 14.606]]) {
      panel(f, l, y, r, h, z, plaster)
    }
  }
  for (let i = 0; i < n; i++) {
    const x = l + (i + 0.5) * w, portal = !wing && (i === 3 || i === 9)
    arch(f, x, z, w / 2, portal, wing, !wing && i > 3 && i < 9)
    const half = wing ? 0 : w / 2
    upper(f, x, z, ...tiers[0], wing ? null : i % 2 ? 'point' : 'round', half)
    upper(f, x, z, ...tiers[1], null, half)
    if (wing && i % 2 === 0) {
      for (const y of [7.22, 11.572]) panel(f, x + 1.943, y, x + 2.275, y + 2.208, z + 0.028, 0x594b45)
    }
    if (portal) {
      box(x - w / 2, 6.5, z - 0.147, x + w / 2, 6.76, z + 0.591, light)
      box(x - w / 2, 7.215, z - 0.163, x + w / 2, 7.36, z + 0.57, light)
      for (let j = -8; j <= 8; j++) {
        const t = x + j * 0.237
        panel(f, t - 0.061, 6.731, t + 0.061, 7.221, z + 0.521, brown)
      }
    }
  }
  for (const [y, h, d, color] of [[6.416, 6.555, 0.194, brown], [6.555, 6.639, 0.317, light], [7.087, 7.194, 0.285, brown], [7.194, 7.331, 0.332, light], [14.45, 14.59, 0.201, brown], [15.199, 15.342, 0.396, brown], [15.34, 15.453, 0.686, shade], [15.453, 15.735, 0.89, light], [15.735, 15.816, 0.918, brown]]) {
    box(l - 0.05, y, z - 0.167, r + 0.05, h, z + d, color)
  }
  box(l, 14.59, z - 0.388, r, 16.682, z, ashlar)
  box(l - 0.054, 16.682, z - 0.45, r + 0.054, 16.762, z + 0.093, light)
  box(l, 14.57, back, r, 16.72, back + 0.38, ashlar)
  for (const t of [l, r - 0.37]) box(t, 14.59, back, t + 0.37, 16.68, z, ashlar)
  for (let i = 0; i < 5 * n; i++) {
    const t = l + (i + 0.5) * w / 5
    panel(f, t - 0.111, 15.08, t + 0.111, 15.381, z + 0.48, shade)
    face([[t - 0.111, 15.08, z + 0.48], [t + 0.111, 15.08, z + 0.48], [t + 0.111, 15.426, z + 0.753], [t - 0.111, 15.426, z + 0.753]], brown)
  }
  face([[l, 14.61, back], [r, 14.61, back], [r, 14.61, z - 0.317], [l, 14.61, z - 0.317]], roof, 5)
}

function highRoof({ box, face }) {
  // Shallow hips rise from within the parapet; the low wings have no such cap.
  box(1.998, 14.602, -17.63, 55.086, 17.81, -2.461, 0xb6a493)
  const a = [1.93, 17.824, -2.46], b = [55.16, 17.824, -2.46]
  const c = [55.16, 17.854, -17.68], d = [1.93, 17.854, -17.68]
  const p = [9.6, 19.733, -10.17], q = [47.5, 19.733, -10.17]
  face([a, b, q, p], roof, 5)
  face([b, c, q], roof, 5, 0.87)
  face([c, d, p, q], roof, 5, 0.95)
  face([d, a, p], roof, 5, 0.8)
  for (const [x, z, w, h] of [[6.55, -9.99, 2.61, 21.44], [28.69, -10.39, 2.51, 21.41], [51.14, -9.99, 2.16, 21.49], [24.02, -14.78, 3.8, 21.28], [41.13, -15, 4.02, 21.22]]) {
    box(x - w / 2, 17.8, z - 1.351, x + w / 2, h - 0.102, z + 1.351, 0xab9d91)
    box(x - w / 2 - 0.07, h - 0.102, z - 1.41, x + w / 2 + 0.07, h, z + 1.41, roof, 5)
  }
  for (const t of [0.14, 44.72]) {
    box(t, -0.41, -23.06, t + 13.76, 7.223, -19.91, brown)
    box(t - 0.067, 7.223, -23.118, t + 13.827, 7.314, -19.91, roof, 5)
  }
}

function terrace({ box, face }) {
  box(-3.58, -0.44, -3.46, 62.08, 1.317, 5.94, 0x9f968e)
  box(-3.711, 1.317, -3.49, 62.211, 1.44, 6.053, sill)
  for (let j = 0; j < 8; j++) {
    const z = 6.05 + j * 0.435, y = (8 - j) * 0.16
    box(23.34 - j * 0.462, -0.422, z, 35.18 + j * 0.462, y - 0.032, z + 0.435, 0x817970)
    box(23.32 - j * 0.462, y - 0.044, z, 35.2 + j * 0.462, y, z + 0.458, 0xc0b6ab)
    for (const s of [-1, 1]) {
      const x = (s < 0 ? -3.711 : 62.211) + s * 0.35 * j
      box(x + Math.min(s * 0.35, 0), -0.404, 2.089, x + Math.max(s * 0.35, 0), y, 5.97, sill)
    }
  }
  for (const [l, r] of [[-3.58, 22.95], [35.57, 62.08]]) {
    box(l, 1.44, 5.507, r, 1.678, 5.936, 0xaaa299)
    box(l, 2.237, 5.435, r, 2.353, 6.011, sill)
    for (let i = 0; i <= 7; i++) {
      const t = l + (r - l) * i / 7
      box(t - 0.19, 1.426, 5.412, t + 0.19, 2.371, 6.033, sill)
      if (i === 7) break
      for (let j = 1; j <= 10; j++) {
        const u = t + j * (r - l) / 77
        for (const [a, b, w, v] of [[1.675, 1.906, 0.092, 0.055], [1.906, 2.018, 0.055, 0.092], [2.018, 2.239, 0.092, 0.047]]) {
          face([[u - w, a, 5.888], [u + w, a, 5.888], [u + v, b, 5.888], [u - v, b, 5.888]], sill)
        }
      }
    }
  }
  for (const x of [-3.58, 22.95, 35.57, 62.08]) {
    box(x - 0.336, 1.43, 5.601, x + 0.336, 2.449, 6.51, sill)
    box(x - 0.39, 2.449, 5.55, x + 0.39, 2.543, 6.59, light)
    for (const [a, b, w, v] of [[2.543, 2.842, 0.154, 0.117], [2.842, 3.284, 0.117, 0.454], [3.284, 3.764, 0.454, 0.359], [3.764, 3.957, 0.359, 0.448]]) {
      const p = (i, y, radius) => [x + radius * Math.cos(i * Math.PI / 4), y, 6.07 + radius * Math.sin(i * Math.PI / 4)]
      for (let i = 0; i < 8; i++) face([p(i, a, w), p(i + 1, a, w), p(i + 1, b, v), p(i, b, v)], 0xada99f)
    }
  }
}

export function draw(batch, { ring }) {
  const f = rowFrame(batch, ring[0], ring[1], -1.78)
  facade(f, -29.401, 0, -3.35, -16.42, 7, true)
  facade(f, 0, f.length, 0, -20.03, 13, false)
  facade(f, f.length, 88.227, -3.45, -16.59, 7, true)
  lettering(f, 'ANDREW FREEDMAN HOME', 29.273, 14.743, 0.06, 13.55, 0.371, 0x655343, 0.89, 0)
  highRoof(f)
  terrace(f)
}
