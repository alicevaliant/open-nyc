import earcut from 'earcut'
import { TILE } from './geo.js'
import { rowFrame } from './row-frame.js'

const buff = 0xd2b996, base = 0x956b55, trim = 0x795040, shade = 0x593a34
const light = 0xe3d0af, terra = 0xaf7d5e, iron = 0x303338, glass = 9.375

function panel(f, l, b, r, t, z, color, kind = 0) {
  f.face([[l, b, z], [r, b, z], [r, t, z], [l, t, z]], color, kind)
}

// First Avenue frame, depth positive into lot. Split off the low rear
// court and terrace the tower in both directions above the old walls.
function shell(f, ring) {
  const [[ax, az], [bx, bz]] = ring
  const u = (bx - ax) * TILE / 4096 / f.length, v = (bz - az) * TILE / 4096 / f.length
  const [, b, c, d, e, g, h, j] = ring.map(([x, z]) => {
    const dx = (x - ax) * TILE / 4096, dz = (z - az) * TILE / 4096
    return [dx * u + dz * v, dx * v - dz * u]
  })
  function block(path, bottom, top, color) {
    const roof = path.map(([x, depth]) => [x, top, -depth])
    const ii = earcut(path.flat())
    for (let i = 0; i < ii.length; i += 3) f.face(ii.slice(i, i + 3).map(n => roof[n]), 0x88837f, 5)
    for (let i = 0; i < roof.length; i++) {
      const p = roof[i], q = roof[(i + 1) % roof.length]
      f.face([p, q, [q[0], bottom, q[2]], [p[0], bottom, p[2]]], color)
    }
  }
  const rear = [[37.72, 21.3], [21.11, 21.3]]
  block([rear[0], c, d, rear[1]], -1.3, 5.43, terra)
  block([[0, 0], b, ...rear, d, e, g, h, j], -1.3, 18.91, 0xbca386)
  const rose = 0xb28976
  const tier = (x, depth, y, top) => block([[x, depth], [37.5, depth], [37.5, 21.1],
    [20.87, 21.1], [20.87, 37.2], [x, 37.2]], y, top, rose)
  tier(5.58, 4.91, 18.91, 44.02)
  let y = 44.02
  for (const [x, depth, top] of [[7.5, 6.4, 50.2], [8.8, 7.1, 54.09], [9.9, 7.7, 57.23],
    [11, 8.4, 60.45], [12.8, 9.1, 63.42], [13.8, 9.9, 67.02], [15.6, 10.9, 70.43]]) {
    tier(x, depth, y, top)
    f.box(x, top - 0.26, -depth - 0.1, 37.5, top, -depth + 0.08, 0x917866)
    f.box(x - 0.08, top - 0.26, -37.2, x + 0.1, top, -depth, 0x917866)
    y = top
  }
  f.box(17.6, 70.43, -30.1, 20.75, 73.63, -14.3, terra)
  f.box(19.3, 70.43, -20.7, 31.1, 77.2, -13.8, 0x866f61)
  f.box(22.1, 77.2, -19.7, 27.8, 82.4, -16.3, 0x7f7670)

  // Visible portion of the tower: narrow salmon piers and dark triplets.
  function grid(left, right, depth, count, side) {
    const bay = (right - left) / count
    const strip = (a, b, l, t, z, color, kind = 0) => {
      if (side) f.face([[z, b, -a], [z, b, -l], [z, t, -l], [z, t, -a]], color, kind)
      else panel(f, a, b, l, t, z, color, kind)
    }
    for (let i = 0; i < count; i++) {
      const l = left + bay * i + 0.33, r = l + bay - 0.66
      for (let row = 0; row < 7; row++) {
        const b = 20.22 + row * 3.28, t = b + 2.48, z = depth - (side ? 0.025 : -0.025)
        strip(l, b, r, t, depth, iron)
        for (let k = 0; k < 3; k++) {
          const a = l + k * (r - l) / 3 + 0.075
          strip(a, b + 0.13, a + (r - l) / 3 - 0.15, t - 0.12, z, (row + i) % 3 ? 0x7491a3 : 0x668597, glass)
        }
        strip(l, b + 0.57, r, b + 0.64, depth + (side ? -0.05 : 0.05), iron)
      }
    }
  }
  grid(5.6, 37.5, -4.86, 9, false)
  grid(5, 37.2, 5.53, 10, true)
}

// Shallow segmented heads, round arcade and square lights share deep side
// jambs. The terminal gables have their own paired miniature arcade.
function lightwell(f, x, width, b, top, rise, small = false) {
  const r = width / 2, l = x - r, h = top - rise
  const color = small ? 0x30363a : b < 1 ? 0x3d515a : 0x3d5458
  panel(f, l, b, x + r, h, 0.031, color, glass)
  for (const edge of [l, x + r]) {
    f.face([[edge, b, 0.03], [edge, h, 0.03], [edge, h, 0.15], [edge, b, 0.15]], trim)
    panel(f, edge - 0.045, b, edge + 0.045, h, 0.152, shade)
  }
  if (rise) {
    const n = small ? 6 : 8
    function arc(i, radius, lift, z) {
      const a = i * Math.PI / n
      return [x - radius * Math.cos(a), h + lift * Math.sin(a), z]
    }
    for (let i = 0; i < n; i++) {
      const p = arc(i, r, rise, 0.031), q = arc(i + 1, r, rise, 0.031)
      const a = arc(i, r, rise, 0.15), c = arc(i + 1, r, rise, 0.15)
      f.face([p, q, [x, h, 0.031]], color, glass)
      f.face([p, q, c, a], shade)
      f.face([a, c, arc(i + 1, r + 0.12, rise + 0.18, 0.15), arc(i, r + 0.12, rise + 0.18, 0.15)], i % 2 ? trim : shade)
    }
  } else panel(f, l - 0.11, h, x + r + 0.11, h + 0.17, 0.155, shade)
  if (small) return
  for (const y of [b + (h - b) * 0.45, h - 0.65]) panel(f, l, y, x + r, y + 0.07, 0.083, iron)
  for (const t of [0.33, 0.67]) panel(f, l + t * width, b, l + t * width + 0.055, h, 0.071, iron)
  panel(f, l - 0.1, b - 0.098, x + r + 0.1, b, 0.157, trim)
}

function bands(f, stops) {
  const w = f.length
  panel(f, 0, -1.3, w, 4.97, 0.011, base)
  panel(f, 0, 4.97, w, 18.91, 0.011, buff)
  f.box(0, 18.9, -0.38, w, 20.27, 0.013, buff)
  for (const h of [0.52, 4.96, 9.93, 14.34, 18.56, 20.1]) {
    f.box(0, h - 0.15, -0.05, w, h, 0.246, h < 1 ? light : shade)
    f.box(0, h, -0.05, w, h + 0.083, 0.28, h < 1 ? light : terra)
  }
  for (const x of stops) {
    f.box(x - 0.3, 0.55, -0.05, x + 0.3, 20.3, 0.177, buff)
    for (let i = 0; i < 9; i++) panel(f, x - 0.32, 0.58 + i * 0.47, x + 0.32, 1 + i * 0.47, 0.19, base)
    for (const y of [4.85, 9.81, 14.23, 18.44]) panel(f, x - 0.33, y, x + 0.33, y + 0.18, 0.225, trim)
  }
  for (let x = 0.36; x < w - 0.15; x += 0.38) {
    panel(f, x - 0.09, 4.59, x + 0.09, 4.81, 0.088, shade)
    panel(f, x - 0.11, 19.53, x + 0.11, 19.95, 0.1, trim)
  }
}

function gable(f, x, r, top) {
  const a = [x - r, 20.2, 0.133], b = [x + r, 20.2, 0.133], c = [x, top, 0.133]
  f.face([a, b, c], buff)
  for (const p of [a, b]) {
    const lift = ([l, y], z) => [l, y + 0.215, z]
    f.face([p, c, lift(c, 0.31), lift(p, 0.31)], trim)
    f.face([lift(p, 0.31), lift(c, 0.31), lift(c, -0.54), lift(p, -0.54)], shade)
  }
  f.box(x - 0.11, top, -0.31, x + 0.11, top + 0.45, 0.32, terra)
  for (const t of [-0.46, 0.46]) {
    const view = { face: (ps, ...args) => f.face(ps.map(([a, y, z]) => [a, y, z + 0.236]), ...args) }
    lightwell(view, x + t, 0.64, 20.21, 21.11, 0.33, true)
  }
}

function avenue(f) {
  bands(f, [0.33, 8.77, 16.2, 20.51, 28.74, f.length - 0.33])
  const groups = [[2.1, 4.48, 6.94], [10.26, 12.56, 14.92], [21.73, 23.95, 26.26], [31.05, 33.38, 35.71]]
  for (const [i, group] of groups.entries()) {
    const end = i === 0 || i === 3
    for (const x of group) {
      lightwell(f, x, 1.49, 0.57, 4.09, 0.77)
      lightwell(f, x, 1.38, 5.48, 8.62, 0)
      lightwell(f, x, 1.37, 10.22, 13.04, 0.39)
      lightwell(f, x, 1.39, 14.72, end ? 17.54 : 17.3, 0.34)
      for (const y of [3.64, 8.14, 12.41]) {
        panel(f, x + 0.84, y, x + 1.37, y + 0.31, 0.084, trim)
        const l = x + 1.1
        f.face([[l - 0.15, y + 0.15, 0.09], [l, y, 0.09], [l + 0.15, y + 0.15, 0.09], [l, y + 0.3, 0.09]], terra)
      }
    }
    if (end) gable(f, group[1], 4.35, i ? 22.9 : 23.13)
    else f.box(group[0] - 1.26, 20.16, -0.43, group[2] + 1.31, 20.42, 0.3, shade)
  }
  lightwell(f, 18.37, 2.2, 0.18, 4.21, 0.98)
  lightwell(f, 18.37, 2.16, 7.09, 15.06, 1.06)
  for (const y of [9.1, 11.1, 13.2]) f.box(17.26, y, 0, 19.48, y + 0.12, 0.124, iron)
  for (const x of [17.31, 18.37, 19.43]) lightwell(f, x, 0.79, 16.38, 17.82, 0.39, true)
  f.box(16.11, 20.3, -0.5, 20.61, 21.04, 0.17, trim)
  for (const x of [16.22, 20.48]) {
    f.box(x - 0.12, 15.18, 0, x + 0.12, 21.49, 0.3, terra)
    for (const y of [15.32, 18.11, 20.97, 21.49]) f.box(x - 0.21, y, -0.26, x + 0.21, y + 0.16, 0.38, shade)
  }
}

function street(f) {
  bands(f, [0.32, 15.55, 19.1, f.length - 0.35])
  for (const x of [1.57, 3.63, 5.73, 8.22, 10.71, 12.64, 14.41, 16.85, 20.31, 21.96, 23.53]) {
    lightwell(f, x, 1.04, 10.28, 12.77, x > 16 ? 0.42 : 0)
    if (x < 18) lightwell(f, x, 1.17, 14.72, 17.77, x > 16 ? 0.55 : 0)
  }
  lightwell(f, 21.87, 4.55, 14.75, 17.69, 0)
  for (const x of [1.53, 3.72, 5.68, 8.4, 11.4, 13.73, 16.63, 20.29, 23.55]) {
    lightwell(f, x, 1.18, 5.49, 8.38, 0)
    lightwell(f, x, 1.23, 0.54, 4.06, 0.54)
  }
}

export function draw(batch, spec) {
  const [a, b, , , , left, right, start] = spec.ring
  const f = rowFrame(batch, a, b, -0.68)
  shell(f, spec.ring)
  avenue(f)
  street(rowFrame(batch, start, a, -0.68))
  const west = rowFrame(batch, left, right, -0.68)
  bands(west, [0.32, west.length - 0.32])
  for (const x of [2.65, 5.69, 8.82]) {
    lightwell(west, x, 1.23, 0.56, 4.07, 0.41)
    for (const y of [5.46, 10.23, 14.65]) lightwell(west, x, 1.37, y, y + 2.91, y > 14 ? 0.47 : 0)
  }
}
