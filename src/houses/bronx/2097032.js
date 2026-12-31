import earcut from 'earcut'
import { TILE } from '../../geo.js'
import { rowFrame } from '../../row-frame.js'
import { archHead } from '../../kit/arches.js'
import { panel } from '../../kit/panel.js'
import { rakeBands } from '../../kit/rake.js'
import { roundel } from '../../kit/roundels.js'

const ashlar = 0xb5a38d, stone = 0xcdbca4, trim = 0xe0d4c0, shadow = 0x817468
const roof = 0x665f57, bronze = 0x384038, copper = 0x699b83, glass = 0x445456

// Second elevation of a square pier: x runs out from the nave to the street.
function returnWall(f) {
  return {
    face: (points, ...args) => f.face(points.map(([x, y, z]) => [26 - z, y, x - 8.2]), ...args),
    box: (l, y, z, r, h, t, ...args) => f.box(26 - t, y, l - 8.2, 26 - z, h, r - 8.2, ...args),
  }
}

function round(f, x, y, z, r, width, color) {
  const point = (i, k, t) => [x + k * Math.cos(i * Math.PI / 12), y + k * Math.sin(i * Math.PI / 12), t]
  for (let i = 0; i < 12; i++) {
    f.face([[x, y, z], point(i, r, z), point(i + 1, r, z)], color, 9.25)
    const t = z + 0.075
    f.face([point(i, r, t), point(i + 1, r, t), point(i + 1, r + width, t), point(i, r + width, t)], i % 2 ? trim : stone)
    f.face([point(i, r, z), point(i + 1, r, z), point(i + 1, r, t), point(i, r, t)], shadow)
  }
}

function oculus(f, x, y, z, r, width, color) {
  const t = z + 0.075
  roundel(f, { x, y, segments: 24 }, ({ disc, band }, i) => {
    disc(r, z, color, 9.25)
    band(r, t, r + width, t, i % 2 ? trim : stone)
    band(r, z, r, t, shadow)
  })
}

function arch(f, x, y, z, spring, r) {
  const w = 0.13
  panel(f, x - r, y, x + r, spring, z, glass, 9.25)
  round(f, x, spring, z, r, w, glass)
  for (const l of [x - r - w, x + r]) f.box(l, y, z - 0.13, l + w, spring, z + 0.075, stone)
  f.box(x - r - w, y - 0.14, z - 0.14, x + r + w, y, z + 0.18, trim)
  panel(f, x - 0.028, y, x + 0.028, spring, z + 0.03, bronze)
  panel(f, x - r, spring - 0.07, x + r, spring, z + 0.04, bronze)
}

function courses(f, l, r, y, h, z) {
  for (; y < h; y += 0.38) {
    panel(f, l, y, r, y + 0.026, z, shadow)
    panel(f, l, y + 0.026, r, y + 0.048, z, trim)
  }
}

function cross({ box }, x, y, z, h) {
  box(x - h * 0.08, y, z - 0.1, x + h * 0.08, y + h, z + 0.1, trim)
  box(x - h * 0.32, y + h * 0.55, z - 0.11, x + h * 0.32, y + h * 0.71, z + 0.11, trim)
}

function transeptLight(f) {
  const { box } = f
  const x = 6.34, spring = 14.2, radius = 2.61
  const lead = 0x4a5354
  const uprights = [3.73, 4.21, 5.52, 7.16, 8.47, 8.95]
  const rails = [7.8, 9.1, 10.4, 11.62, 12.8, 13.86, 14.44, 15.7]
  // Two central mauve panes and a narrow transom just above the impost.
  const rows = [7.16, ...rails.filter(y => y < spring), spring]
  for (let i = 1; i < uprights.length; i++) {
    for (let j = 1; j < rows.length; j++) {
      const tint = i === 3 && (j === 5 || j === 6) ? 0x655968 : j <= 3 ? 0x738582 : 0x62727c
      panel(f, uprights[i - 1], rows[j - 1], uprights[i], rows[j], 0.06, tint, 9.25)
    }
  }
  archHead(f, { x, spring, radius, segments: 20 }, ({ fan, band }) => {
    fan(0.06, 0x62727c, 9.25)
    band(0, 0.06, 0, 0.31, shadow)
    band(0, 0.31, 0.32, 0.31, stone)
    band(0.32, 0.31, 0.32, 0, shadow)
  })
  for (const l of [3.41, 8.95]) box(l, 7.16, 0, l + 0.32, spring, 0.31, stone)
  box(3.32, 6.96, -0.05, 9.36, 7.16, 0.45, trim)
  for (const l of uprights.slice(1, -1)) {
    const top = spring + Math.sqrt(radius ** 2 - (l - x) ** 2)
    box(l - 0.063, 7.16, 0.04, l + 0.063, top, 0.13, lead)
  }
  for (const y of rails) {
    const r = Math.sqrt(radius ** 2 - Math.max(0, y - spring) ** 2)
    box(x - r, y - 0.06, 0.03, x + r, y + 0.06, 0.12, lead)
  }
}

function portal(f) {
  const { box } = f
  // The light spandrels sit forward of the shaded fanlight, behind the shafts.
  const surround = { face: (pts, ...args) => f.face(pts.map(([x, y, z]) => [x, y, z + 0.27]), ...args) }
  archHead(surround, { x: 6.47, spring: 1.84, radius: 1.56, rise: 1.66, segments: 16 }, ({ fan, band, spandrel }) => {
    fan(-0.22, 0x243137, 9.25)
    band(0, -0.22, 0, 0, shadow)
    spandrel(4.83, trim)
  })
  for (const l of [4.41, 8.03]) box(l, 0, 0, l + 0.5, 4.83, 0.27, trim)
  box(4.91, 0, -0.04, 8.03, 1.84, 0.08, 0x50352b)
  box(6.42, 0, 0.04, 6.52, 1.84, 0.12, bronze)
  for (const x of [4.91, 6.47]) panel(f, x + 0.14, 1.17, x + 1.42, 1.71, 0.105, 0x293438, 9.25)
  box(4.02, 4.83, -0.06, 8.96, 4.99, 0.69, shadow)
  box(3.1, 4.99, 0, 9.84, 6.37, 0.53, stone)
  box(3.03, 4.99, -0.08, 9.91, 5.24, 0.77, trim)
  for (const x of [4.53, 8.58]) {
    box(x - 0.32, -0.25, 0, x + 0.32, 0.51, 0.67, stone)
    lathe(f, x, 0.43, 12, [[0.51, 0.29], [4.45, 0.24], [4.51, 0.3], [4.72, 0.33]], trim)
    box(x - 0.43, 4.72, 0, x + 0.43, 4.83, 0.81, trim)
  }
}

function transept(f) {
  const { box, face, length: w } = f
  box(0, -0.63, -27.73, w, 16.91, 0, ashlar)
  for (const z of [0, -27.73]) face([[0, 16.91, z], [6.55, 21.05, z], [w, 16.91, z]], ashlar)
  for (const x of [0, w]) {
    face([[x, 16.91, 0], [6.55, 21.05, 0], [6.55, 21.05, -27.73], [x, 16.91, -27.73]], roof)
    const end = x === 0 ? -0.13 : w + 0.13
    face([[end, 16.82, 0.08], [6.5, 21.02, 0.08], [6.5, 21.85, 0.08], [end, 17.72, 0.08]], ashlar)
    for (const [y, t, z, color] of [[17.24, 0.19, 0.19, shadow], [17.43, 0.29, 0.27, trim]]) {
      rakeBands(f, [end, y], [6.5, y + 4.13], [[0, t, z, color, stone]], { back: -0.31 })
    }
  }
  cross(f, 6.5, 21.78, 0, 1.44)
  oculus(f, 6.48, 19.9, 0.05, 0.42, 0.17, glass)
  for (const [l, r] of [[0, 3.41], [9.27, w]]) {
    box(l, 6.65, -0.24, r, 17.32, 0.15, ashlar)
    // Projecting quoins alternate in length below the impost, not above it.
    for (let i = 0; i < 26; i++) {
      const y = 6.8 + i * 0.4
      const width = i < 17 && i % 2 ? 0.72 : 0.98
      box(l, y, 0.15, l + width, y + 0.33, 0.37, stone)
      box(r - width, y, 0.15, r, y + 0.33, 0.37, stone)
    }
    box(l - 0.04, 13.62, 0.06, r + 0.04, 13.82, 0.46, trim)
    box(l - 0.07, 17.19, 0, r + 0.07, 17.42, 0.54, stone)
  }
  transeptLight(f)
  box(0, 6.37, -0.05, w, 6.57, 0.56, shadow)
  box(-0.12, 6.57, -0.15, w + 0.12, 6.78, 0.68, trim)
  for (const [l, r] of [[0, 4.04], [8.95, w]]) {
    box(l, -0.6, -0.16, r, 6.37, 0.12, ashlar)
    for (let i = 0; i < 11; i++) {
      const y = i * 0.57
      box(l, y, 0.12, r, y + 0.48, 0.34, ashlar)
    }
  }
  portal(f)
}

function lathe(f, x, z, n, profile, color) {
  function at(i, [y, r]) {
    const a = (i + 0.5) * Math.PI * 2 / n
    return [x + r * Math.sin(a), y, z + r * Math.cos(a)]
  }
  for (let j = 1; j < profile.length; j++) {
    const a = profile[j - 1], b = profile[j]
    for (let i = 0; i < n; i++) {
      const points = [at(i, a), at(i + 1, a), at(i + 1, b)]
      if (b[1]) points.push(at(i, b))
      f.face(points, color, 0, 0.88 + 0.16 * Math.cos((i + 1) * 2 * Math.PI / n))
    }
  }
}

// Only the two faces identifiable in the photograph get opening relief.
function towerFace(f, l, z, side) {
  const { box } = f
  for (const p of [l, l + 6.38]) {
    box(p, 6.35, z - 0.04, p + 0.82, 24.16, z + 0.09, stone)
    courses(f, p, p + 0.82, 6.59, 24, z + 0.11)
  }
  if (!side) {
    arch(f, l + 3.6, 7, z + 0.06, 10.12, 0.92)
    for (let j = 0; j < 3; j++) {
      const x = l + 2.41 + j * 0.79
      box(x, 2, z - 0.12, x + 0.78, 3.96, z + 0.11, trim)
      panel(f, x + 0.12, 2.21, x + 0.66, 3.71, z + 0.145, bronze)
    }
    f.face([[l + 2, 3.96, z + 0.16], [l + 3.6, 4.93, z + 0.16], [l + 5.2, 3.96, z + 0.16]], trim)
    f.face([[l + 2.6, 4.09, z + 0.2], [l + 3.6, 4.69, z + 0.2], [l + 4.6, 4.09, z + 0.2]], shadow)
  }
  const mid = l + 3.6
  panel(f, mid - 0.56, 12.42, mid + 0.56, 14.49, z + 0.08, bronze)
  box(mid - 0.052, 12.42, z, mid + 0.052, 14.49, z + 0.14, roof)
  box(mid - 0.84, 14.49, z, mid + 0.84, 14.66, z + 0.16, trim)
  oculus(f, mid, 16.78, z + 0.09, 0.52, 0.26, glass)
  for (const x of [mid - 1.77, mid, mid + 1.77]) {
    box(x - 0.72, 20.55, z - 0.04, x + 0.72, 23.58, z + 0.06, stone)
    arch(f, x, 20.65, z + 0.1, 22.32, 0.38)
  }
}

function tower(f) {
  const { box, face } = f
  box(26, -0.58, -8.2, 33.2, 25.43, -0.96, ashlar)
  for (const [y, h, t, color] of [
    [6.24, 0.32, 0.26, trim], [11.32, 0.23, 0.31, trim], [11.55, 0.8, 0.11, stone],
    [12.35, 0.1, 0.21, trim], [14.66, 0.12, 0.13, stone], [19.03, 0.27, 0.19, shadow],
    [19.3, 0.25, 0.35, trim], [19.55, 1, 0.15, stone], [20.55, 0.12, 0.24, trim],
    [23.9, 0.19, 0.27, shadow], [24.09, 0.18, 0.4, copper], [25.43, 0.18, 0.17, stone],
  ]) box(26 - t, y, -8.2 - t, 33.2 + t, y + h, -0.96 + t, color)
  towerFace(f, 26, -0.96, false)
  towerFace(returnWall(f), 0, 0, true)
  const x = 29.6, z = -4.58
  lathe(f, x, z, 8, [[25.6, 3.17], [26, 3.11], [26.16, 2.95], [30.68, 2.95], [31.18, 3.39]], ashlar)
  for (let i = 0; i < 8; i++) {
    const a = Math.PI * i / 4, u = Math.cos(a), v = Math.sin(a)
    const facet = { face: (pts, ...args) => face(pts.map(([l, y, d]) => [x + u * l + v * d, y, z - v * l + u * d]), ...args) }
    panel(facet, -0.66, 26.21, 0.66, 27.54, 2.77, bronze)
    for (let j = 0; j < 7; j++) {
      const y = 26.24 + j * 0.18
      panel(facet, -0.62, y, 0.62, y + 0.06, 2.8, copper)
    }
    oculus(facet, 0, 28.67, 2.78, 0.53, 0.18, copper)
    lathe(f, x + u * 1.16 + v * 2.82, z - v * 1.16 + u * 2.82, 8,
      [[26, 0.26], [30, 0.2], [30.23, 0.32], [30.61, 0.32], [31.19, 0.53]], trim)
  }
  lathe(f, x, z, 8, [[31.18, 3.6], [31.45, 3.6], [31.54, 3], [32, 3], [32.14, 3.13]], copper)
  lathe(f, x, z, 16, [[32.14, 3.13], [32.93, 2.94], [33.86, 2.3], [34.7, 1.12], [35, 0.91],
    [36.96, 0.83], [37.23, 1.01], [37.89, 0.31], [38, 0]], copper)
  for (let i = 0; i < 8; i++) {
    const a = i * Math.PI / 4
    lathe(f, x + Math.sin(a), z + Math.cos(a), 5, [[34.94, 0.16], [37.39, 0.14], [37.6, 0]], bronze)
  }
  cross(f, x, 37.96, z, 1.11)
}

function aisle(f) {
  const { box } = f
  box(12.89, -0.61, -7.8, 26.2, 10.08, -0.9, ashlar)
  box(12.83, 10.08, -1.57, 26.36, 10.86, -0.85, stone)
  for (const y of [6.54, 10.03, 10.86]) box(12.9, y, -1.48, 26.33, y + 0.16, -0.6, trim)
  for (const x of [15.01, 19.45, 23.89]) {
    arch(f, x, 0.88, -0.78, 4.36, 1.11)
    for (const dx of [-0.82, 0.82]) arch(f, x + dx, 6.95, -0.72, 9.21, 0.49)
    arch(f, x, 11.66, -7.45, 14.82, 0.91)
  }
  for (const x of [17.2, 21.7]) {
    box(x - 0.32, 10.02, -7.79, x + 0.32, 16.95, -7.3, stone)
    courses(f, x - 0.32, x + 0.32, 11, 16.8, -7.27)
  }
}

export function draw(batch, spec) {
  const [a, b] = spec.ring
  const f = rowFrame(batch, a, b, -0.68)
  const { box, face } = f
  const u = (b[0] - a[0]) * TILE / (4096 * f.length), v = (b[1] - a[1]) * TILE / (4096 * f.length)
  const ring = spec.ring.map(([x, z]) => {
    const l = (x - a[0]) * TILE / 4096, d = (z - a[1]) * TILE / 4096
    return [l * u + d * v, d * u - l * v]
  })
  const top = ring.map(([x, z]) => [x, 9.74, z])
  const ids = earcut(ring.flat())
  for (let i = 0; i < ids.length; i += 3) face(ids.slice(i, i + 3).map(j => top[j]), roof)
  for (let i = 1; i < ring.length; i++) {
    const [x, z] = ring[i], [l, d] = ring[(i + 1) % ring.length]
    face([[x, -0.6, z], [l, -0.6, d], [l, 9.74, d], [x, 9.74, z]], ashlar)
  }
  // Nave, crossing and lower far tower, without inferred facade details.
  box(-10.19, 9.68, -18.68, 33.05, 17.34, -7.52, stone)
  for (const d of [-7.52, -18.68]) {
    face([[-10.19, 17.34, d], [33.05, 17.34, d], [33.05, 21.03, -13.08], [-10.19, 21.03, -13.08]], roof)
  }
  for (const x of [-10.19, 33.05]) face([[x, 17.34, -7.52], [x, 21.03, -13.08], [x, 17.34, -18.68]], stone)
  box(-10.23, 16.97, -7.59, 32.8, 17.33, -7.2, trim)
  lathe(f, 6.45, -13.5, 12, [[18.2, 3.66], [22, 3.46], [22.62, 2.17], [25.11, 1.94], [27.55, 0]], roof)
  box(28.92, 9.61, -25.21, 33.02, 19.06, -20.67, ashlar)
  lathe(f, 30.94, -22.91, 8, [[19, 2.11], [23.31, 1.67], [25.05, 0]], roof)
  transept(f)
  aisle(f)
  tower(f)
}
