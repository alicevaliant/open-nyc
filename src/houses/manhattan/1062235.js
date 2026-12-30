import { rowFrame } from '../../row-frame.js'
import { wallPlan } from '../../facades.js'
import { TILE } from '../../geo.js'

const grade = -0.68

// Two laser planes, with the ridge drifting left relative to the front normal.
// Preserve the skew and taper of the mapped rear wall rather than squaring it.
function nave(f, [[a, b], [c, d], ...rear], wall, slate) {
  const scale = TILE / 4096
  const u = (c - a) * scale / f.length, v = (d - b) * scale / f.length
  const [[rx, rz], [lx, lz]] = rear.map(([x, z]) => [
    ((x - a) * u + (z - b) * v) * scale,
    ((z - b) * u - (x - a) * v) * scale,
  ])
  const at = (x, z) => x - 7.488 - 0.021 * z
  const t = -at(lx, lz) / (at(rx, rz) - at(lx, lz))
  function edge(x, z) {
    const dist = at(x, z)
    return [x, 11.927 - 0.806 * Math.abs(dist) + 0.003 * dist, z]
  }
  const l = edge(0, 0), r = edge(f.length, 0), ridge = edge(7.488, 0)
  const bl = edge(lx, lz), br = edge(rx, rz), peak = edge(lx + (rx - lx) * t, lz + (rz - lz) * t)
  const bottom = ([x, , z]) => [x, -1.4, z]
  for (const [start, end] of [[bl, l], [r, br], [br, bl]])
    f.face([bottom(start), bottom(end), end, start], wall, 0, 0.84)
  f.face([br, bl, peak], wall)
  f.face([l, ridge, peak, bl], slate)
  f.face([ridge, r, br, peak], slate, 0, 0.83)
}

const brick = 0xaf5844, stone = 0xe4d4be, cast = 0xbcafa3, red = 0xcd8e6d
const shade = 0x462e28, glass = 0x26313b, base = 0x393d46

export function draw(batch, { ring }) {
  const f = rowFrame(batch, ring[0], ring[1], grade)
  const { face, box, length: w } = f, mid = w / 2
  nave(f, ring, 0x975344, 0x585557)

  const rect = (x, y, r, h, z, color, kind = 0) =>
    face([[x, y, z], [r, y, z], [r, h, z], [x, h, z]], color, kind)
  function line(x, y, r, h, width, z, color) {
    const scale = width / (2 * Math.hypot(r - x, h - y))
    const u = (y - h) * scale, v = (r - x) * scale
    face([[x - u, y - v, z], [r - u, h - v, z], [r + u, h + v, z], [x + u, y + v, z]], color)
  }
  function arc(x, y, radius, inside, z, color, full = false, steps = 12) {
    function p(i, r) {
      const a = i * Math.PI / steps
      return [x + r * Math.cos(a), y + r * Math.sin(a), z]
    }
    for (let i = 0; i < steps * (full ? 2 : 1); i++) {
      const tri = [p(i, inside), p(i, radius), p(i + 1, radius)]
      if (inside) tri.push(p(i + 1, inside))
      face(tri, color)
    }
  }
  function detail(x, y, z) {
    box(x - 0.06, y, z, x + 0.06, y + 0.36, z + 0.1, cast)
    for (const s of [-1, 0, 1]) {
      line(x, y + 0.24, x + s * 0.14, y + 0.44, 0.08, z + 0.12, stone)
      arc(x + s * 0.14, y + 0.44, 0.082, 0, z + 0.14, cast, true, 4)
    }
  }

  // Brick in the shared blank-wall shader. Project the bond continuously
  // across the stepped parapet and thicken it back over the nave.
  const bond = wallPlan(w, 9.4, 1, w, 2, 1899, 'blank')
  const [[ax, az], [bx, bz]] = ring
  function course(l, y, r, h) {
    const point = (x, height) => batch.vertex(
      (ax + (bx - ax) * x / w) * TILE / 4096, grade + height,
      (az + (bz - az) * x / w) * TILE / 4096, brick, 2.94, bond.code, x / 2.4,
    )
    batch.quad(point(l, y), point(r, y), point(r, h), point(l, h))
    face([[l, y, -0.38], [l, h, -0.38], [r, h, -0.38], [r, y, -0.38]], brick, 0, 0.75)
    for (const x of [l, r])
      face([[x, y, 0], [x, h, 0], [x, h, -0.38], [x, y, -0.38]], brick, 0, 0.85)
  }
  let bottom = -1.4, inset = 0
  for (let i = 0; i <= 9; i++) {
    const next = i === 9 ? mid : 2.04 + 0.646 * i
    const h = i ? 10 + (i - 1) * 0.54 : 9.35
    course(inset, bottom, w - inset, h)
    for (const s of [1, -1]) {
      const a = s > 0 ? inset : w - next, b = s > 0 ? next : w - inset
      box(a - 0.045, h - 0.09, -0.43, b + 0.045, h + 0.055, 0.105, cast)
      box(a, h - 0.54, 0.01, b, h - 0.47, 0.09, stone)
      if (i) {
        const x = s > 0 ? a : b
        box(x - 0.034, bottom - 0.54, 0.01, x + 0.034, h - 0.5, 0.09, cast)
      }
    }
    inset = next
    bottom = h
  }
  const cy = 10.72
  arc(mid, cy, 1.08, 0, 0.032, 0x201c1d, true, 20)
  arc(mid, cy, 1.1, 0.84, 0.06, shade, true, 20)
  arc(mid, cy, 1.13, 0.92, 0.13, stone, true, 20)
  arc(mid, cy, 1.24, 1.1, 0.21, cast, false, 20)
  for (const x of [mid - 0.21, mid + 0.21]) rect(x - 0.022, cy - 0.83, x + 0.022, cy + 0.55, 0.054, cast)
  rect(mid - 0.2, cy + 0.18, mid + 0.2, cy + 0.22, 0.066, cast)
  rect(mid - 0.023, cy - 0.08, mid + 0.023, cy + 0.2, 0.074, cast)
  arc(mid, cy - 0.14, 0.135, 0, 0.079, cast)
  face([[mid - 0.2, cy - 0.35, 0.08], [mid + 0.2, cy - 0.35, 0.08],
    [mid + 0.13, cy - 0.14, 0.08], [mid - 0.13, cy - 0.14, 0.08]], stone)

  box(mid - 3.58, 6.99, 0, mid + 3.58, 7.105, 0.21, stone)
  box(mid - 3.34, 8.67, 0, mid + 3.34, 9.07, 0.145, cast)
  box(mid - 3.37, 9.045, 0, mid + 3.37, 9.15, 0.23, stone)
  for (const x of [mid - 2.22, mid + 2.22]) detail(x, 9.1, 0.15)
  for (let i = 0; i < 8; i++) {
    const x = mid + (i - 3.5) * 0.895
    rect(x - 0.27, 7.1, x + 0.27, 8.56, 0.08, shade)
    arc(x, 8.56, 0.43, 0.268, 0.157, cast)
    arc(x, 8.56, 0.268, 0, 0.152, shade)
    for (const s of [-1, 1]) {
      const l = x + 0.105 * s
      rect(l - 0.084, 7.11, l + 0.084, 8.31, 0.097, glass, 9.375)
      line(l - 0.1, 8.3, l, 8.48, 0.044, 0.114, red)
      line(l + 0.1, 8.3, l, 8.48, 0.044, 0.114, red)
    }
    rect(x - 0.023, 7.1, x + 0.023, 8.39, 0.12, red)
    arc(x, 8.55, 0.106, 0.073, 0.166, red, true, 6)
  }

  // Stone at street level and two sets of three small lights under six
  // traceried ones. The outer arch bends back into a pointed finial.
  function plinth(l, r, z) {
    box(l, -0.4, 0, r, 0.31, z + 0.04, base)
    box(l, 0.31, 0, r, 1.46, z - 0.04, 0x847f79)
    const n = Math.round((r - l) / 0.9), dx = (r - l) / n
    for (let j = 0; j < 3; j++) {
      const y = 0.31 + j * 0.38
      for (let i = 0; i < n; i++) {
        const x = l + dx * i
        box(x, y, z - 0.04, x + dx - 0.014, y + 0.365, z, [cast, 0xb6aba4, 0xc6bcb6][(i + j) % 3])
      }
    }
  }
  plinth(0, mid - 3.34, 0.26)
  plinth(mid + 3.34, w, 0.26)
  box(0.12, 6, 0, w - 0.12, 6.115, 0.13, stone)
  for (const x of [2.31, w - 2.09]) {
    box(x - 1.17, 1.61, 0, x + 1.17, 1.82, 0.23, stone)
    for (const offset of [-0.82, 0, 0.82]) {
      const a = x + offset
      rect(a - 0.26, 1.82, a + 0.26, 3.36, 0.04, shade)
      rect(a - 0.21, 1.86, a + 0.21, 3.28, 0.064, glass, 9.375)
      for (const y of [2.36, 2.91]) rect(a - 0.25, y, a + 0.25, y + 0.05, 0.093, shade)
    }
    box(x - 1.31, 3.32, -0.02, x + 1.31, 3.78, 0.21, cast)
    box(x - 1.45, 3.64, 0, x + 1.45, 3.76, 0.26, stone)
    box(x - 1.22, 4.01, 0, x + 1.22, 4.17, 0.18, cast)
    rect(x - 1.19, 4.17, x + 1.19, 6.14, 0.145, shade)
    for (const sign of [-1, 1]) {
      const path = [[1.2, 6.03], [1.15, 6.29], [1.04, 6.5], [0.82, 6.7], [0.18, 7.09], [0, 7.24]]
      for (let i = 1; i < path.length; i++) {
        const [a, y] = path[i - 1], [b, h] = path[i]
        const l = x + a * sign, r = x + b * sign
        face([[l, 6.015, 0.161], [r, 6.015, 0.161], [r, h, 0.161], [l, y, 0.161]], shade)
        line(l, y + 0.12, r, h + 0.12, 0.31, 0.237, cast)
        line(l + 0.19 * sign, y + 0.28, r + 0.19 * sign, h + 0.28, 0.12, 0.281, stone)
      }
      const a = x + sign * 1.53
      for (let i = 0; i < 4; i++)
        box(a - 0.32, 3.75 + i * 0.365, 0, a + 0.32, 4.1 + i * 0.365, 0.38 - i * 0.062, cast)
    }
    detail(x, 7.45, 0.21)
    for (let i = 0; i < 6; i++) {
      const a = x + (i - 2.5) * 0.39
      rect(a - 0.155, 4.66, a + 0.155, 5.97, 0.188, glass, 9.375)
      rect(a - 0.195, 4.57, a - 0.15, 6.05, 0.212, red)
      rect(a - 0.16, 5.28, a + 0.16, 5.314, 0.214, red)
      arc(a, 4.4, 0.191, 0.107, 0.2, red, true, 5)
      const h = 6.96 - Math.abs(a - x) * 0.59
      for (const sign of [-1, 1]) {
        line(a, 6.19, a + 0.175 * sign, 5.96, 0.053, 0.237, red)
        line(a, 6.19, a + 0.175 * sign, h, 0.04, 0.24, red)
      }
      arc(a, h - 0.115, 0.105, 0.065, 0.253, red, true, 5)
    }
  }

  box(mid - 3.28, -0.22, 0, mid + 3.28, 0.15, 1, base)
  for (const x of [mid - 2.1, mid, mid + 2.1]) {
    rect(x - 0.78, 0.15, x + 0.78, 3.68, 0.035, 0x211d1b)
    for (const s of [-1, 1]) {
      const a = x + 0.33 * s
      box(a - 0.325, 0.15, 0.04, a + 0.325, 2.37, 0.105, 0x54382a)
      arc(a, 1.87, 0.097, 0, 0.13, glass, true, 8)
      rect(x + s * 0.116, 0.88, x + s * 0.116 + 0.025, 1.29, 0.13, cast)
    }
    box(x - 0.71, 2.35, 0, x + 0.71, 2.44, 0.19, shade)
    rect(x - 0.61, 2.44, x + 0.61, 3.22, 0.11, glass, 9.375)
    box(x - 0.024, 2.89, 0.41, x + 0.024, 3.46, 0.46, shade)
    box(x - 0.106, 2.7, 0.325, x + 0.106, 2.94, 0.53, 0xf0d49c, 9.25)
    box(x - 0.14, 2.93, 0.3, x + 0.14, 3, 0.56, base)
  }
  for (const dx of [-3.15, -1.05, 1.05, 3.15]) {
    const x = mid + dx
    plinth(x - 0.48, x + 0.48, 0.92)
    box(x - 0.43, 1.45, 0, x + 0.43, 3.77, 0.84, brick)
    box(x - 0.48, 2.34, 0, x + 0.48, 2.71, 0.91, stone)
    for (const offset of [-0.23, 0.23]) {
      const u = x + offset
      box(u - 0.087, 2.58, 0.78, u + 0.087, 3.75, 1.03, brick)
      box(u - 0.105, 3.31, 0.81, u + 0.105, 3.7, 1.16, red)
      box(u - 0.125, 2.57, 0.84, u + 0.125, 2.72, 1.13, stone)
    }
  }
  box(mid - 3.53, 3.52, 0, mid + 3.53, 3.7, 1.21, shade)
  box(mid - 3.77, 5.18, 0, mid + 3.77, 5.29, 0.23, stone)
  for (const x of [mid - 3.63, mid + 3.63])
    face([[x, 3.7, 0], [x, 3.7, 1.2], [x, 5.2, 0.08]], cast)
  // Scalloped rows on the inclined porch roof.
  const slope = (x, t, z = 0) => [mid + x, 3.67 + 1.54 * t, 1.22 - 1.14 * t + z]
  face([slope(-3.62, 0), slope(3.62, 0), slope(3.62, 1), slope(-3.62, 1)], 0x803f37)
  for (let i = 0; i < 11; i++) {
    const t = i / 11
    for (let j = 0; j < 40; j++) {
      const x = (j - 20) * 0.181
      face([slope(x, t + 0.019, 0.037), slope(x + 0.088, t, 0.037),
        slope(x + 0.177, t + 0.019, 0.037)], 0xce6b53)
      face([slope(x, t + 0.019, 0.037), slope(x + 0.177, t + 0.019, 0.037),
        slope(x + 0.177, t + 0.09, 0.037), slope(x, t + 0.09, 0.037)], 0xcb6852)
    }
  }
}
