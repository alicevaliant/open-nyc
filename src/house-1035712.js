import { rowFrame } from './row-frame.js'
import { TILE } from './geo.js'

const stone = 0xc6b7a5, trim = 0xe4d9c4, shadow = 0x746355, brick = 0x893f38,
  sash = 0x493e3a, glass = 0x405561, bronze = 0x897056, roof = 0x827c73

function panel({ face }, l, y, r, h, z, color, kind = 0) {
  face([[l, y, z], [r, y, z], [r, h, z], [l, h, z]], color, kind)
}

function shell({ face, box, length }, ring) {
  // Follow both tapering sides all the way to their original grid corners.
  const angle = Math.atan2(ring[1][1] - ring[0][1], ring[1][0] - ring[0][0])
  function corner(i, t, h) {
    const dx = (ring[i][0] - ring[0][0]) * TILE / 4096, dz = (ring[i][1] - ring[0][1]) * TILE / 4096
    const x = dx * Math.cos(angle) + dz * Math.sin(angle)
    const z = dz * Math.cos(angle) - dx * Math.sin(angle)
    return [x * t + (i === 2 ? length * (1 - t) : 0), h, z * t]
  }
  const base = ([x, , z]) => [x, -0.7, z]
  let l = corner(3, 0, 27.8), r = corner(2, 0, 27.8)
  for (const [t, h] of [[0.05, 30.67], [0.32, 30.67], [0.32, 23.39], [0.5, 23.39], [0.5, 30.22], [1, 30.22]]) {
    const a = corner(3, t, h), b = corner(2, t, h)
    if (a[2] === l[2]) face([l, r, b, a], shadow)
    else {
      face([l, r, b, a], t === 0.05 ? shadow : roof, t === 0.05 ? 0 : 5)
      face([base(l), base(a), a, l], brick, 0, 0.8)
      face([base(r), base(b), b, r], brick, 0, 0.7)
    }
    l = a
    r = b
  }
  face([base(r), base(l), l, r], brick)
  box(2, 30.6, -9, 6, 33.91, -6.1, roof)
  box(6, 23.38, -15.1, 9.6, 26.87, -10, roof)
  box(6, 30.18, -24, 10.4, 33.39, -17, roof)
}

// Both arcades have deep soffits. Only the wider portal carries a radial grille.
function arch(f, x, spring, radius, portal) {
  const { face } = f, field = portal ? brick : stone, band = portal ? 0.37 : 0.19
  const p = (i, r, z) => [x + r * Math.cos(i * Math.PI / 24), spring + r * Math.sin(i * Math.PI / 24), z]
  for (let i = 0; i < 24; i++) {
    const a = p(i, radius, 0), b = p(i + 1, radius, 0)
    const top = spring + radius + 0.02
    face([b, a, [a[0], top, 0], [b[0], top, 0]], field)
    face([a, b, p(i + 1, radius, -0.32), p(i, radius, -0.32)], shadow, 0, 0.76)
    face([[x, spring, -0.32], p(i, radius, -0.32), p(i + 1, radius, -0.32)], glass, 9.375)
    function arc(r, w, z, color) {
      face([p(i, r, z), p(i, r + w, z), p(i + 1, r + w, z), p(i + 1, r, z)], color)
    }
    arc(radius, band, 0.082, i % 3 ? trim : stone)
    arc(radius + band, 0.044, 0.11, shadow)
    if (portal) {
      for (const r of [0.42, 1.02, 1.65]) arc(r, 0.06, -0.214, trim)
      if (i % 2 === 0 && i) face([p(i, 0.1, -0.21), p(i, radius, -0.21), p(i + 0.26, radius, -0.21), p(i + 0.26, 0.1, -0.21)], trim)
    }
  }
  for (const j of [-1, 1]) f.box(x + j * radius - 0.15, spring - 0.1, -0.27, x + j * radius + 0.15, spring + 0.05, 0.17, trim)
}

function windowGrid(f, x, y, half, h, cols, rows, color = sash) {
  panel(f, x - half, y, x + half, h, -0.32, glass, 9.375)
  for (let i = 0; i <= cols; i++) {
    const u = x + half * (2 * i / cols - 1)
    panel(f, u - 0.032, y, u + 0.032, h, -0.25, color)
  }
  for (let i = 0; i <= rows; i++) {
    const v = y + (h - y) * i / rows
    panel(f, x - half, v - 0.035, x + half, v + 0.035, -0.24, color)
  }
}

function bay(f, x, left, right) {
  const { box, face } = f
  const pier = (l, y, r, t) => box(l, y, -0.38, r, t, 0, stone)
  pier(left, 9.1, right, 10.74)
  pier(left, 10.74, x - 1.25, 21.1)
  pier(x + 1.25, 10.74, right, 21.1)
  pier(left, 21.1, x - 1.25, 22.37)
  pier(x + 1.25, 21.1, right, 22.37)
  arch(f, x, 21.1, 1.25, false)
  for (const j of [-1, 1]) {
    const u = x + j * 0.97
    for (let i = 0; i < 12; i++) box(u - 0.28, 10.74 + i * (10.36 / 12), -0.38, u + 0.28, 10.74 + (i + 1) * (10.36 / 12), i % 2 ? 0.017 : 0.024, stone)
    box(u - 0.11, 13.08, -0.2, u + 0.11, 13.79, 0.18, shadow)
    box(u - 0.16, 13.6, -0.2, u + 0.16, 13.97, 0.42, trim)
    box(u - 0.13, 10.27, -0.02, u + 0.13, 10.66, 0.24, shadow)
  }
  for (const [y, h] of [[10.74, 13.09], [15.78, 17.59], [19.16, 21.1]]) windowGrid(f, x, y, 0.71, h, 3, 3)
  for (const [y, h] of [[13.09, 15.78], [17.59, 19.16]]) {
    box(x - 0.72, y, -0.36, x + 0.72, h, -0.21, shadow)
    panel(f, x - 0.6, y + 0.13, x + 0.6, h - 0.14, -0.18, 0xa89787)
  }
  box(x - 1.28, 10.59, -0.39, x + 1.28, 10.76, 0.38, trim)
  box(x - 1.43, 13.92, -0.29, x + 1.43, 14.11, 0.47, trim)
  const hood = z => [[x - 1.52, 14.1, z], [x + 1.52, 14.1, z], [x, 14.67, z]]
  const a = hood(0.51), b = hood(-0.24)
  face(a, stone)
  for (let i = 0; i < 3; i++) face([a[i], a[(i+1)%3], b[(i+1)%3], b[i]], i ? trim : shadow)
  face([[x - 1.06, 14.17, 0.54], [x + 1.06, 14.17, 0.54], [x, 14.54, 0.54]], shadow)
  pier(left, 22.37, right, 24.39)
  pier(left, 24.39, x - 0.89, 26.04)
  pier(x + 0.89, 24.39, right, 26.04)
  windowGrid(f, x, 24.39, 0.89, 26.04, 3, 2)
  box(x - 1.02, 24.28, -0.38, x + 1.02, 24.4, 0.16, trim)
  pier(left, 26.04, right, 27.8)
  box(x - 0.83, 27.68, -1.47, x + 0.83, 29.79, -0.16, stone)
  panel(f, x - 0.53, 27.86, x + 0.53, 29.58, -0.12, glass, 9.375)
  box(x - 0.97, 29.74, -1.46, x + 0.97, 29.93, -0.02, bronze)
}

function base(f, centers) {
  const { box, length } = f
  const red = (l, y, r, h) => box(l, y, -0.4, r, h, 0, brick)
  red(0, 2.63, 16.98, 5.37)
  red(0, 7.03, 16.98, 9.1)
  let left = 0
  for (const x of centers.slice(0, 4)) {
    red(left, 5.37, x - 0.68, 7.03)
    red(left, -0.7, x - 1.04, 2.63)
    red(x - 1.04, -0.7, x + 1.04, 0)
    red(x + 1.04, -0.7, x + 1.29, 2.63)
    red(x + 0.68, 5.37, x + 1.29, 7.03)
    left = x + 1.29
    windowGrid(f, x, 5.37, 0.68, 7.03, 2, 1, stone)
    windowGrid(f, x, 0, 1.04, 2.63, 2, 1)
    for (const y of [5.21, 7.03, 2.63]) {
      const half = y === 2.63 ? 1.17 : 0.82
      box(x - half, y, -0.35, x + half, y + 0.18, 0.1, stone)
    }
    box(x - 0.15, 6.99, 0.04, x + 0.15, 7.36, 0.14, trim)
  }
  red(left, -0.7, 16.98, 2.63)
  red(left, 5.37, 16.98, 7.03)
  red(21.38, -0.7, length, 9.1)
  red(16.98, 7.12, 21.38, 9.1)
  for (const x of [16.61, 21.38]) box(x, -0.4, -0.37, x + 0.37, 4.9, 0.08, trim)
  arch(f, 19.18, 4.9, 2.2, true)
  windowGrid(f, 19.18, 2.03, 2.2, 4.9, 6, 2, trim)
  windowGrid(f, 19.18, 0, 2.2, 2.03, 4, 1, bronze)
  box(18.99, 6.96, 0.05, 19.37, 7.55, 0.17, stone)
}

export function draw(m, { ring, fit }) {
  const f = rowFrame(m, ring[0], ring[1], -0.68)
  shell(f, ring)
  base(f, fit.centers)
  fit.centers.forEach((x, i) => bay(f, x, i ? x - 1.88 : 0, i === 5 ? f.length : x + 1.88))
  for (const [y, h, d, color] of [[8.95, 9.08, 0.17, trim], [9.08, 9.96, 0.24, shadow], [9.96, 10.17, 0.42, trim],
    [26.51, 26.65, 0.2, trim], [26.68, 27.31, 0.12, stone], [27.32, 27.56, 0.28, shadow], [27.56, 27.82, 0.46, trim]])
    f.box(0, y, -0.04, f.length, h, d, color)
  for (let x = 0.13; x < f.length - 0.18; x += 0.43) f.box(x, 9.24, 0.21, x + 0.15, 9.98, 0.32, stone)
}
