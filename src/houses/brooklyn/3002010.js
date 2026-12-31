import earcut from 'earcut'
import { rowFrame } from '../../row-frame.js'
import { panel } from '../../kit/panel.js'
import { trimBands } from '../../kit/trim.js'
import { rakeBands } from '../../kit/rake.js'
import { TILE } from '../../geo.js'

const stone = 0xcac1ae, light = 0xe3dccb, shadow = 0x998f7d, dark = 0x574f46
const metal = 0x383739, pane = 0x566769

function grille(f, center, y, h) {
  const a = center - 0.75, b = center + 0.75
  panel(f, a, y, b, h, 0.079, 0x312d2b)
  for (let x = a; x <= b + 0.01; x += 0.25) panel(f, x - 0.023, y, x + 0.023, h, 0.11, light)
  for (let t = y; t < h; t += 0.25) panel(f, a, t, b, t + 0.045, 0.114, stone)
  f.box(a - 0.06, y - 0.41, 0.02, b + 0.06, y, 0.151, stone)
  for (let i = -1; i <= 1; i++) {
    const x = center + 0.51 * i
    f.face([[x - 0.24, h, 0.121], [x + 0.24, h, 0.121],
      [x + 0.26 + 0.14 * i, h + 0.77, 0.121], [x - 0.26 + 0.14 * i, h + 0.77, 0.121]], light)
  }
}

function arch(f, x, radius, spring, y, entry = false) {
  const { face, box } = f
  const l = x - radius, r = x + radius, glass = entry ? shadow : pane
  const p = (i, rad, z) => [x + rad * Math.cos(i * Math.PI / 20), spring + rad * Math.sin(i * Math.PI / 20), z]
  panel(f, l, y, r, spring, 0.071, glass, entry ? 0 : 9.375)
  for (let i = 0; i < 20; i++) {
    face([[x, spring, 0.071], p(i, radius, 0.071), p(i + 1, radius, 0.071)], glass, entry ? 0 : 9.375)
    face([p(i, radius, 0.069), p(i + 1, radius, 0.069), p(i + 1, radius, 0.25), p(i, radius, 0.25)], dark)
    face([p(i, radius, 0.25), p(i + 1, radius, 0.25), p(i + 0.96, radius + 0.76, 0.17), p(i + 0.04, radius + 0.76, 0.17)], i % 2 ? stone : light)
  }
  for (const a of [l - 0.41, r]) box(a, y, 0.04, a + 0.41, spring, 0.25, stone)
  if (!entry) {
    box(l, y - 0.43, 0.03, r, y, 0.18, shadow)
    for (let i = -3; i <= 3; i++) {
      const dx = radius * i / 4, t = i % 2 ? 0.026 : 0.057
      panel(f, x + dx - t, y, x + dx + t, spring + Math.sqrt(radius ** 2 - dx ** 2), 0.114, metal)
    }
    for (const h of [4.3, 5.65, 6.7, spring]) panel(f, l, h, r, h + 0.058, 0.13, metal)
    return
  }
  // Pierrepont portal: the door sits inside the taller arched surround.
  panel(f, x - 1.36, 0, x + 1.36, 5.58, 0.127, 0x231f20)
  for (const a of [x - 1.68, x + 1.36]) box(a, 0, 0.073, a + 0.32, 5.78, 0.28, stone)
  for (const a of [x - 0.64, x + 0.64]) {
    panel(f, a - 0.56, 0.29, a + 0.56, 4.62, 0.141, 0x342f2b)
    box(a - 0.037, 0.91, 0.144, a + 0.037, 1.42, 0.216, 0xb19965)
  }
  box(l, 5.56, 0.065, r, 6.27, 0.28, stone)
  box(l - 0.08, 6.22, 0.083, r + 0.08, 6.38, 0.393, light)
  for (let i = -5; i <= 5; i++) {
    const a = x + i * 0.29
    panel(f, a - 0.11, 6.38, a + 0.11, 8.14 - 0.043 * i * i, 0.139, stone)
  }
}

function column(f, x) {
  const { box, face } = f
  const p = (i, y, r) => [x + r * Math.cos(i * Math.PI / 6), y, 0.27 + r * Math.sin(i * Math.PI / 6)]
  for (let i = 0; i < 12; i++) {
    face([p(i, 13.95, 0.51), p(i + 1, 13.95, 0.51), p(i + 1, 20.13, 0.419), p(i, 20.13, 0.419)],
      light, 0, 0.84 + 0.15 * Math.cos((i - 2) * Math.PI / 6))
  }
  for (const [y, Y, r, tint] of [[13.39, 13.82, 0.625, stone], [13.82, 14.04, 0.55, light],
    [20.08, 20.24, 0.492, shadow], [20.24, 20.8, 0.552, stone], [20.78, 20.99, 0.66, light]]) {
    box(x - r, y, 0, x + r, Y, 0.27 + r, tint)
  }
  capital(f, x, 0.855)
}

function capital(f, x, z) {
  for (const off of [-0.38, 0, 0.38]) {
    const a = x + off
    f.face([[a, 20.23, z], [a + 0.17, 20.58, z + 0.058], [a, 20.79, z + 0.025],
      [a - 0.17, 20.58, z + 0.058]], light)
  }
}

// The flat shafts at the ends of the order stand proud of the coursed wall,
// but well behind the round columns. A second shaft turns the corner.
function pilaster(f, x, corner = false) {
  for (const [y, h, half, out, color] of [
    [13.39, 13.82, 0.54, 0.29, stone], [13.82, 14.16, 0.5, 0.37, light],
    [14.16, 20.22, 0.415, 0.265, light], [20.22, 20.78, 0.51, 0.305, shadow],
    [20.78, 20.99, 0.595, 0.417, light],
  ]) {
    const back = corner ? x - half - f.length : 0
    f.box(x - half, y, back, corner ? f.length + out : x + half, h, out, color)
  }
  capital(f, x, 0.308)
}

function balustrade(f, x, pairs) {
  const half = (pairs + 0.5) * 0.275
  panel(f, x - half, 13.44, x + half, 14.03, 0.127, dark)
  for (let j = -pairs; j <= pairs; j++) {
    const a = x + j * 0.275
    f.face([[a - 0.115, 13.42, 0.173], [a + 0.115, 13.42, 0.173],
      [a + 0.049, 13.99, 0.173], [a - 0.049, 13.99, 0.173]], light)
  }
}

function upper(f, start, n, step) {
  for (let i = 0; i < n; i++) {
    const x = start + step * i
    panel(f, x - 1.06, 14.09, x + 1.06, 19.48, 0.078, metal)
    for (const a of [x - 0.493, x + 0.493]) {
      for (const [y, h] of [[14.18, 14.8], [14.91, 16.48], [17.07, 18.01], [18.12, 19.39]]) {
        panel(f, a - 0.456, y, a + 0.456, h, 0.106, pane, 9.375)
      }
    }
    for (const a of [x - 1.17, x + 1.05]) f.box(a, 14.04, 0.04, a + 0.12, 19.48, 0.242, shadow)
    for (const y of [14.02, 16.91]) panel(f, x - 1.08, y, x + 1.08, y + 0.124, 0.151, dark)
    f.box(x - 1.17, 19.48, 0, x + 1.17, 20.08, 0.234, stone)
    balustrade(f, x, 3)
    if (i) column(f, x - step / 2)
  }
}

// Clinton: the triangular hood belongs to the lower light, not the pair.
function hoodedBay(f, x) {
  balustrade(f, x, 2)
  for (const [y, h, rail] of [[14.12, 16.43, 15.01], [18.0, 19.86, 18.91]]) {
    panel(f, x - 0.635, y, x + 0.635, h, 0.086, pane, 9.375)
    panel(f, x - 0.035, y, x + 0.035, h, 0.132, metal)
    panel(f, x - 0.64, rail, x + 0.64, rail + 0.091, 0.133, metal)
  }
  for (const a of [x - 0.91, x + 0.635]) f.box(a, 14.12, 0, a + 0.275, 16.48, 0.269, light)
  for (const a of [x - 0.77, x + 0.635]) f.box(a, 18, 0, a + 0.135, 19.86, 0.24, stone)
  trimBands(f, x, x, [
    [16.43, 16.62, 0.975, 0, 0.36, light], [16.62, 16.77, 1.08, 0, 0.28, stone],
    [16.77, 16.91, 1.38, 0, 0.421, light], [17.86, 18, 0.79, 0, 0.244, stone],
    [19.86, 20.06, 0.77, 0, 0.24, stone],
  ])
  const l = x - 1.43, r = x + 1.43
  f.face([[l, 16.91, 0.238], [r, 16.91, 0.238], [x, 17.77, 0.238]], shadow)
  for (const end of [l, r]) {
    f.face([[end, 16.91, 0.238], [x, 17.77, 0.238], [x, 17.77, 0.44], [end, 16.91, 0.44]], dark)
    rakeBands(f, [end, 16.91], [x, 17.77], [[0, 0.185, 0.44, light]], { back: 0 })
  }
  f.face([[x - 0.18, 16.39, 0.37], [x + 0.18, 16.39, 0.37],
    [x + 0.35, 17.43, 0.52], [x - 0.35, 17.43, 0.52]], stone)
}

function street(f, l, r, front) {
  const { box } = f
  box(l, -1.32, -0.25, r, 1.15, 0.058, shadow)
  panel(f, l, 1.15, r, 12.49, 0.014, dark)
  for (let i = 0; i < 18; i++) {
    const y = 1.15 + 0.63 * i
    for (let x = l - (i % 2) * 1.32; x < r; x += 2.64) {
      panel(f, Math.max(l, x), y, Math.min(x + 2.61, r), y + 0.586, 0.049, i % 3 ? 0xb8ac97 : 0xbdb39e, 0.25)
    }
  }
  // String course breaks at the portal and each arched window.
  const cuts = front ? [[15.06, 19.46]] : Array.from({ length: 7 }, (_, i) => [9.31 + i * 6.033, 12.61 + i * 6.033])
  let left = l
  for (const [a, b] of [...cuts, [r, r]]) {
    box(left, 7.28, 0.01, a, 7.62, 0.131, shadow)
    box(left, 7.62, 0.01, a, 7.76, 0.181, stone)
    left = b
  }
  for (let y = 14.25; y < 21.08; y += 0.613) panel(f, l, y, r, y + 0.025, 0.019, shadow)
  for (const [y, h, out, color] of [
    [12.28, 12.42, 0.157, shadow], [12.42, 12.61, 0.229, light], [12.61, 13.4, 0.129, stone],
    [13.93, 14.12, 0.218, light], [20.99, 21.27, 0.18, stone], [21.27, 21.44, 0.27, light],
    [21.44, 21.97, 0.142, shadow], [21.97, 22.25, 0.45, stone], [22.53, 22.76, 0.77, light],
    [22.76, 23.18, 0.87, stone], [23.18, 23.35, 0.95, dark],
  ]) box(l - out, y, -0.1, r + out, h, out, color)
  for (let x = l + 0.15; x < r; x += 0.69) box(x - 0.129, 22.2, 0, x + 0.129, 22.54, 0.727, stone)
  for (const x of front ? [12.45, 21.72] : [5.03, 53.08]) {
    grille(f, x, 2.19, 5.52)
    grille(f, x, 9.02, 10.51)
  }
  if (front) {
    for (const x of [10.52, 12.54, 22.41]) pilaster(f, x)
    pilaster(f, 24.49, true)
    upper(f, 14.32, 3, 3.23)
    arch(f, 17.26, 2.2, 7.15, 0, true)
  } else {
    capital(f, 0.42, 0.308)
    pilaster(f, r - 0.42)
    for (const x of [1.64, 7.26]) {
      pilaster(f, x)
      pilaster(f, r - x)
    }
    hoodedBay(f, 4.55)
    hoodedBay(f, r - 4.55)
    upper(f, 8.99, 13, 3.345)
    for (const [a, b] of cuts) arch(f, (a + b) / 2, 1.65, 7.86, 2.88)
  }
}

export function draw(batch, spec) {
  const [a, b, c] = spec.ring
  const f = rowFrame(batch, a, b, -0.68)
  const dx = b[0] - a[0], dz = b[1] - a[1], scale = TILE / (4096 * Math.hypot(dx, dz))
  const corners = spec.ring.map(([x, z]) => [((x - a[0]) * dx + (z - a[1]) * dz) * scale,
    ((z - a[1]) * dx - (x - a[0]) * dz) * scale])
  const face = f.face
  function mass(ring, low, high, color) {
    const indices = earcut(ring.flat())
    const top = ring.map(([x, z]) => [x, high, z])
    for (let i = 0; i < indices.length; i += 3) face(indices.slice(i, i + 3).map(j => top[j]), 0x736c63)
    for (let i = 0; i < ring.length; i++) {
      const j = (i + 1) % ring.length, [x, z] = ring[i], [X, Z] = ring[j]
      face([[x, low, z], [X, low, Z], top[j], top[i]], color, 0.25)
    }
  }
  mass(corners, -1.32, 21.1, stone)
  mass([[9.99, 0], ...corners.slice(1, 5)], 21.1, 23.35, stone)
  street(f, 9.99, f.length, true)
  const side = rowFrame(batch, b, c, -0.68)
  street(side, 0, side.length, false)
  // Only the top of one light and the coursing on the lower wing enter the photograph.
  for (let y = 13.52; y < 20.96; y += 0.61) panel(f, 0, y, 9.99, y + 0.033, 0.024, shadow)
  f.box(0, 20.65, -0.09, 9.99, 21.1, 0.325, light)
  f.box(0, 13.36, -0.09, 9.99, 13.56, 0.216, light)
  panel(f, 6.19, 17.95, 7.62, 19.53, 0.07, pane, 9.375)
  f.box(6.07, 17.86, 0, 7.73, 17.95, 0.177, stone)

  // Narrow shoulders stay level where the measured hip ends inside the eaves.
  const near = [17.294, 26.89, -7.77], far = [17.954, 26.89, -50.33]
  const A = [10.074, 23.35, 0], B = [24.274, 23.35, 0]
  const C = [25.175, 23.35, -58.1], D = [10.975, 23.35, -58.1]
  face([A, B, near], 0x756658)
  face([B, C, far, near], 0x837364)
  face([C, D, far], 0x695f53)
  face([D, A, near, far], 0x70685e)
  f.box(8.19, 21.1, -20.92, 10.33, 28.38, -17.15, 0xa89b89)
}
