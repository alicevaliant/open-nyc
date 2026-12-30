import { rowFrame } from '../../row-frame.js'

// 25 West 52nd: the photo covers the portal. The return and court are massing.
export function draw(batch, spec) {
  const [a, b] = spec.ring
  const { length, face: emit, box: block } = rowFrame(batch, a, b, -0.68)
  const c = length / 2
  const face = (pts, ...args) => emit(pts.map(([x, y, z]) => [x + c, y, z]), ...args)
  const box = (x, y, z, r, h, t, ...args) => block(x + c, y, z, r + c, h, t, ...args)
  const stone = 0xd0cabe, light = 0xe6e2d9, shade = 0xa9a293, joint = 0x776f65
  const bronze = 0x514330, glass = 0x263437, brass = 0x98815c
  const spring = 4.55, radius = 2.16, jamb = 4.6, back = -1.18

  // Keep the separately mapped tower. Close the narrow street slab and the low rear roofs
  // at its edges, with the slight taper of the two lot walls.
  function slab(l, r, front, rear, h) {
    const pt = (i, y, d) => {
      const t = d / 29
      return [i - c + t * (-0.116 + 0.395 * i / length), y, -d * (28.969 + 0.221 * i / length) / 29]
    }
    const corners = [[l, front], [r, front], [r, rear], [l, rear]]
    const roof = corners.map(([x, d]) => pt(x, h, d))
    const base = corners.map(([x, d]) => pt(x, -1.4, d))
    face(roof, 0x908d85)
    for (let i = 0; i < 4; i++) {
      const j = (i + 1) % 4
      face([base[i], base[j], roof[j], roof[i]], shade)
    }
  }
  slab(0, length, 1.25, 2.72, 24.87)
  slab(0, 4, 22.12, 29, 7.22)
  slab(4, 14, 22.12, 29, 6.15)
  slab(14, length, 22.12, 29, 8.12)
  box(-c, 8.95, -1.3, c, 25.42, 0, stone)
  for (const [l, r, h] of [[-c, -5.1, 26.82], [-1.73, 1.73, 26.56], [5.8, c, 26.82]])
    box(l, 25.4, -1.4, r, h, 0, stone)
  for (const y of [10.55, 22.04]) {
    box(-5.1, y - 0.26, 0, 5.8, y, 0.6, shade)
    box(-5.21, y, 0, 5.91, y + 0.11, 0.68, light)
  }

  // Ashlar on either side of a recessed bank of doors. Courses continue to the string.
  for (const sign of [-1, 1]) {
    const sides = (l, r) => sign < 0 ? [-r, -l] : [l, r]
    function pier(l, r, y, h, z, t, color) {
      const [p, q] = sides(l, r)
      box(p, y, z, q, h, t, color)
    }
    pier(jamb, c, -1.4, 3.8, -1.29, 0, shade)
    pier(radius, c, 3.8, 8.95, -1.29, 0, stone)
    for (let i = 0; i < 21; i++) {
      if (i === 8) continue
      const y = i < 8 ? i * 0.475 : spring + (i - 9) * 0.5
      const start = i < 8 ? jamb : radius
      pier(start, c, y, y + 0.018, 0, 0.014, joint)
      for (let x = start + (i % 2 ? 0.44 : 0.89); x < c; x += 0.89)
        pier(x, x + 0.018, y + 0.013, y + (i < 8 ? 0.475 : 0.5), 0, 0.012, joint)
    }
    pier(radius, c, spring - 0.15, spring, 0, 0.18, light)
    pier(radius, c, spring - 0.19, spring - 0.15, 0, 0.1, joint)
    const x = sign * 2.45
    box(x - 0.43, 3.54, -0.48, x + 0.43, 3.82, 0.49, stone)
    box(x - 0.34, 3.48, -0.35, x + 0.34, 3.56, 0.35, shade)
    for (let i = 0; i < 20; i++) {
      function pt(n, y, r) {
        const angle = Math.PI * n / 10
        return [x + r * Math.cos(angle), y, 0.02 + r * Math.sin(angle)]
      }
      for (let j = 0; j < 6; j++) {
        const y = j * 0.58, h = y + 0.56
        const lum = 0.91 + 0.095 * Math.sin((i + 2) * Math.PI / 10)
        face([pt(i, y, 0.31), pt(i + 1, y, 0.31), pt(i + 1, h, 0.31), pt(i, h, 0.31)], light, 0, lum)
        face([pt(i, h, 0.31), pt(i + 1, h, 0.31), pt(i + 1, h + 0.02, 0.31), pt(i, h + 0.02, 0.31)], shade)
      }
    }
  }

  // Two depths of alternating rustication around the elliptical barrel.
  const arch = (i, t, z) => {
    const angle = i * Math.PI / 19
    return [(radius + t) * Math.cos(angle), spring + (2.93 + t) * Math.sin(angle), z]
  }
  for (let i = 0; i < 19; i++) {
    const a = i + 0.025, b = i + 0.975, t = i % 2 ? 1.27 : 0.77, z = i % 2 ? 0.42 : 0.26
    const p = arch(i, 0, 0), q = arch(i + 1, 0, 0)
    face([p, q, [q[0], 8.95, 0], [p[0], 8.95, 0]], stone)
    face([p, q, arch(i + 1, 0, back), arch(i, 0, back)], shade, 0, 0.77)
    face([p, q, arch(i + 1, t, 0.018), arch(i, t, 0.018)], joint)
    const ring = [arch(a, 0, z), arch(b, 0, z), arch(b, t, z), arch(a, t, z)]
    face(ring, light)
    for (let j = 0; j < 4; j++) {
      const p = ring[j], q = ring[(j + 1) % 4]
      face([p, q, [q[0], q[1], 0], [p[0], p[1], 0]], shade, 0, 0.84)
    }
    if (i > 3 && i < 15) {
      const patch = (w, dz, color, offset) => face([
        arch(i + 0.5 - w, offset, -0.44 - dz), arch(i + 0.5 + w, offset, -0.44 - dz),
        arch(i + 0.5 + w, offset, -0.44 + dz), arch(i + 0.5 - w, offset, -0.44 + dz),
      ], color)
      patch(0.24, 0.09, bronze, -0.023)
      patch(0.11, 0.05, 0xffe5aa, -0.032)
    }
  }
  box(-radius, 3.8, -1.31, radius, 8.95, back, shade)
  box(-radius, 4.35, back, radius, 4.48, -1, stone)
  for (let i = 0; i < 48; i++) {
    const mark = (j, r) => [r * Math.cos(j * Math.PI / 24), 5.74 + r * Math.sin(j * Math.PI / 24), -1.13]
    for (const r of [0.9, 1, 1.32])
      face([mark(i, r), mark(i + 1, r), mark(i + 1, r + 0.022), mark(i, r + 0.022)], joint)
  }
  box(-0.008, 4.84, back, 0.008, 6.64, -1.12, joint)

  box(-jamb, -0.1, -1.29, jamb, 0.035, 0, shade)
  box(-jamb, 0, -1.24, jamb, 3.8, back, glass, 9.375)
  for (const y of [0.06, 2.43, 3.62]) {
    box(-jamb, y, back, jamb, y + 0.11, -1.01, bronze)
    box(-jamb, y + 0.07, -1.02, jamb, y + 0.09, -0.99, brass)
  }
  for (const x of [-4.53, -2.72, -2.26, -1.18, 1.18, 2.26, 2.72, 4.53])
    box(x - 0.06, 0, back, x + 0.06, 3.73, -1.035, bronze)
  for (const sign of [-1, 1]) {
    const x = sign * 3.62
    box(x - 0.06, 0, back, x + 0.06, 2.43, -1.035, bronze)
    for (const center of [x, sign * 1.72])
      box(center - 0.46, 1, back, center + 0.46, 1.09, -0.94, brass)
    const edge = sign * 0.8
    face([[0, 0.08, -0.49], [edge, 0.08, -1], [edge, 2.42, -1], [0, 2.42, -0.49]], 0x222b2c, 9.375)
    box(edge - 0.04, 0, -1.06, edge + 0.04, 2.43, -0.94, bronze)
  }
  box(-0.05, 0, -0.54, 0.05, 2.45, -0.43, brass)
}
