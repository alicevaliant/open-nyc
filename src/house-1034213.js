import { TILE } from './geo.js'
import { rowFrame } from './row-frame.js'

const brick = 0x9f5042, stone = 0xd3bc98, light = 0xe9d9b9, shade = 0x98846a
const copper = 0x86604d, ridge = 0xb68565, dark = 0x392d29, iron = 0x322f33
const glass = 0x43515c, patina = 0x5c826f

function panel({ face }, l, b, r, t, z, color, kind = 0) {
  face([[l, b, z], [r, b, z], [r, t, z], [l, t, z]], color, kind)
}

// Follow both party lines through the steep roof, lower well and rear block.
function shell(f, ring, { cornice, peak, well, rear }) {
  const { face, length: w } = f
  const dx = ring[1][0] - ring[0][0], dz = ring[1][1] - ring[0][1]
  const k = TILE / (4096 * Math.hypot(dx, dz))
  function end([x, z]) {
    const a = x - ring[0][0], b = z - ring[0][1]
    return [(a * dx + b * dz) * k, (a * dz - b * dx) * k]
  }
  const [rx, rd] = end(ring[2]), [lx, ld] = end(ring[3])
  let last = [[0, cornice, 0], [w, cornice, 0]]
  for (const [depth, h] of [[0.42, 39.63], [2.52, 44.75], [3.23, peak], [5.93, peak],
    [5.93, well], [12.55, well], [12.55, rear], [null, rear]]) {
    const next = [[lx * (depth ?? ld) / ld, h, -(depth ?? ld)],
      [w + (rx - w) * (depth ?? rd) / rd, h, -(depth ?? rd)]]
    face([last[0], last[1], next[1], next[0]], depth && depth < 3.3 ? 0x5c5758 : 0x978e85, 5)
    if (last[0][2] !== next[0][2]) {
      for (const i of [0, 1]) {
        const [x, y, z] = last[i], [a, b, c] = next[i]
        face([[x, -0.6, z], [a, -0.6, c], [a, b, c], [x, y, z]], brick, 0, 0.84)
      }
    }
    last = next
  }
  face([[lx, -0.6, -ld], [rx, -0.6, -rd], last[1], last[0]], brick, 0, 0.79)
  panel(f, 0, -0.6, w, 11.4, 0, stone)
  panel(f, 0, 11.4, w, cornice, 0, brick)
}

// Three oblique faces share the same moulding profile. Distances below are
// fractions along each facet and metres proud of its glazing plane.
function oriel(f, x, levels) {
  const { face, box } = f
  const path = [[-1.36, 0.035], [-0.78, 0.72], [0.78, 0.72], [1.36, 0.035]]
  for (let i = 0; i < 3; i++) {
    const [a, z] = path[i], [c, v] = path[i + 1]
    const p = (u, h, relief) => [x + (a + u * (c - a)) * (1 + relief * 0.32), h, z + u * (v - z) + relief]
    function strip(l, b, r, t, d, tint, kind = 0) {
      face([p(l, b, d), p(r, b, d), p(r, t, d), p(l, t, d)], tint, kind, i === 1 ? 1 : 0.82)
    }
    function course(y, h, d, color) {
      strip(0, y, 1, y + h, d, color)
      for (const t of [y, y + h]) face([p(0, t, 0), p(1, t, 0), p(1, t, d), p(0, t, d)], dark)
    }
    for (const [j, y] of levels.entries()) {
      strip(0, y - 1.16, 1, y + 1.09, 0, dark)
      strip(0.12, y - 1, 0.88, y + 0.99, 0.012, glass, 9.375)
      strip(0.08, y, 0.92, y + 0.084, 0.046, dark)
      for (const a of [0.04, 0.87]) strip(a, y - 1.06, a + 0.09, y + 1.02, 0.061, copper)
      course(y + 1.075, 0.14, 0.132, dark)
      course(y + 1.215, 0.105, 0.186, ridge)
      strip(0, y + 1.32, 1, y + 1.98, 0, copper)
      strip(0.08, y + 1.38, 0.92, y + 1.95, 0.021, dark)
      strip(0.12, y + 1.43, 0.88, y + 1.89, 0.043, copper)
      course(y + 1.98, 0.125, 0.081, ridge)
      if (i === 1 && (j === 1 || j === 4)) {
        face([p(-0.03, y + 1.32, 0.17), p(1.03, y + 1.32, 0.17), p(0.5, y + 1.8, 0.17)], ridge)
        face([p(0.11, y + 1.37, 0.18), p(0.89, y + 1.37, 0.18), p(0.5, y + 1.68, 0.18)], dark)
      }
    }
  }
  for (const [u, d] of path) {
    for (const y of levels) {
      box(x + u - 0.051, y - 1.13, d - 0.042, x + u + 0.051, y + 1.08, d + 0.104, copper)
      for (const t of [y - 1.14, y + 0.92]) box(x + u - 0.086, t, d, x + u + 0.086, t + 0.15, d + 0.13, dark)
    }
  }
  const h = levels.at(-1) + 2.105
  face(path.map(([a, z]) => [x + a, h, z]), dark)
}

function attic(f, centers, h) {
  const { box, length: w } = f
  for (const x of centers) {
    panel(f, x - 1.45, 30.74, x + 1.45, 32.76, 0.053, dark)
    for (const [l, r] of [[-1.34, -0.78], [-0.64, 0.64], [0.78, 1.34]]) {
      panel(f, x + l, 30.91, x + r, 32.57, 0.065, glass, 9.375)
    }
    box(x - 1.56, 32.76, 0, x + 1.56, 32.96, 0.18, light)
    box(x - 1.49, h, -0.69, x + 1.49, 38.95, 0.056, copper)
    box(x - 1.56, 38.8, -0.68, x + 1.56, 39.07, 0.18, ridge)
    panel(f, x - 1.26, 35.5, x + 1.26, 38.45, 0.088, dark)
    for (const l of [-1.16, 0.085]) panel(f, x + l, 35.63, x + l + 1.075, 38.28, 0.102, glass, 9.375)
  }
  box(0, 32.96, -0.03, w, 33.68, 0.24, stone)
  box(0, 33.68, -0.03, w, 34.28, 0.71, shade)
  for (let i = 0; i < 45; i++) {
    const x = w * (i + 0.5) / 45
    box(x - 0.114, 33.77, 0.66, x + 0.114, 34.27, 0.95, light)
  }
  for (const x of [0.59, 1.37, 5.57, 10.08, w - 1.37, w - 0.59]) {
    box(x - 0.28, 32.81, 0.07, x + 0.28, 34.28, 0.89, stone)
    box(x - 0.34, 33.42, 0.84, x + 0.34, 34.24, 1.2, light)
    box(x - 0.19, 33.56, 1.19, x + 0.19, 33.95, 1.26, shade)
  }
  box(-0.06, 34.26, 0, w + 0.06, 34.48, 1.34, light)
  box(-0.08, 34.48, 0, w + 0.08, 34.86, 1.48, shade)
  box(-0.12, 34.86, 0, w + 0.12, h, 1.56, patina)
}

function pedestal(f, centers) {
  const { box, face, length: w } = f
  for (let i = 0; i < 18; i++) panel(f, 0, i * 0.63, w, i * 0.63 + 0.026, 0.025, shade)
  for (const x of [0, w - 0.44]) {
    box(x, -0.37, -0.03, x + 0.44, 33.1, 0.136, light)
    for (let j = 0; j < 24; j++) {
      const u = x === 0 ? x + 0.44 : x - 0.15, y = 11.42 + 0.9 * j
      box(u, y, 0, u + 0.15, y + 0.41, 0.13, stone)
    }
  }
  box(0, 6.07, -0.02, w, 6.29, 0.32, light)
  box(0, 11.04, -0.02, w, 11.47, 0.31, light)
  for (const [i, x] of centers.entries()) {
    // Only the upper pair is documented; repeat its divisions below the crop.
    for (const [b, t] of [[0.94, 5.5], [6.42, 9.84]]) {
      for (const l of [x - 1.55, x + 0.12]) {
        panel(f, l, b, l + 1.43, t, 0.058, dark)
        panel(f, l + 0.12, b + 0.12, l + 1.31, t - 0.15, 0.076, glass, 9.375)
        box(l, t - 1.19, 0, l + 1.43, t - 1.04, 0.134, iron)
        for (const u of [l - 0.075, l + 1.43]) box(u, b, 0, u + 0.075, t, 0.16, stone)
      }
    }
    box(x - 1.72, 11.04, 0, x + 1.72, 11.47, 0.96, light)
    // Approximate the shield and flanking masks with folded scrolls.
    for (const s of [-1, 1]) {
      const a = (u, h, d) => [x + s * u, h, d]
      face([a(0.21, 9.92, 0.33), a(0.76, 10.21, 0.41), a(1.63, 11.04, 0.93), a(0.26, 11.04, 0.89)], stone)
      face([a(0.37, 10.23, 0.62), a(0.91, 10.44, 0.72), a(1.26, 10.94, 0.99), a(0.69, 10.89, 0.97)], shade)
      face([a(0.51, 10.44, 0.73), a(0.8, 10.51, 0.82), a(1.1, 10.91, 1), a(0.77, 10.86, 0.98)], light)
    }
    const p = (i, r, z) => [x + r * Math.cos(i * Math.PI / 8), 10.51 + r * 0.78 * Math.sin(i * Math.PI / 8), z]
    for (let j = 0; j < 16; j++) {
      face([p(j, 0.63, 0.91), p(j + 1, 0.63, 0.91), p(j + 1, 0.45, 1.02), p(j, 0.45, 1.02)], j % 2 ? shade : light)
      face([p(j, 0.45, 1.02), p(j + 1, 0.45, 1.02), [x, 10.51, 1.14]], stone)
    }
    if (i === 1) {
      for (let j = -9; j <= 9; j++) {
        const a = x + j * 0.18
        box(a - 0.017, 11.47, 0.91, a + 0.017, 12.28, 0.95, iron)
      }
      for (const y of [11.57, 12.16, 12.27]) box(x - 1.65, y, 0.92, x + 1.65, y + 0.045, 0.97, iron)
    } else {
      for (const u of [x - 0.18, x + 0.18]) panel(f, u - 0.071, 10.53, u + 0.071, 10.63, 1.15, dark)
      box(x - 0.14, 10.34, 1.08, x + 0.14, 10.56, 1.23, shade)
    }
  }
}

export function draw(batch, { ring, fit }) {
  const f = rowFrame(batch, ring[0], ring[1], -0.68)
  const { centers, levels, roofs } = fit
  shell(f, ring, roofs)
  pedestal(f, centers)
  for (const x of centers) oriel(f, x, levels)
  for (const y of levels) {
    panel(f, 5.3, y - 0.56, 5.74, y + 0.56, 0.027, dark)
    panel(f, 5.36, y - 0.48, 5.68, y + 0.48, 0.046, glass, 9.375)
  }
  attic(f, centers, roofs.cornice)
}
