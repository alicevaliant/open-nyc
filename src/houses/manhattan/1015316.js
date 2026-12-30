import { rowFrame } from '../../row-frame.js'

// x to viewer's right on West 16th, depth positive toward apse.
function sanctuary({ face }) {
  const wall = (a, b, h, k = h, bottom = -0.4) =>
    face([[a[0], bottom, -a[1]], [b[0], bottom, -b[1]], [b[0], k, -b[1]], [a[0], h, -a[1]]], masonry, 0, 0.82)
  const plane = (...p) => face(p, slate, 5)
  const ridge = 31.03, spring = 25.99, mid = 7.95, crossing = 42.19
  for (const sign of [-1, 1]) {
    const x = mid + sign * 7.13, back = sign < 0 ? -10.48 : 25.55
    const front = sign < 0 ? -4.05 : 19.66, end = sign < 0 ? -4.24 : 20.05
    wall([front, 4.6], [end, 35.1], 16.86, 16.76)
    plane([front, 16.86, -4.6], [end, 16.76, -35.1], [x, 18.3, -35.1], [x, 18.3, -4.6])
    wall([x, 4.6], [x, 35.1], spring, spring, 17.8)
    plane([x, spring, -4.6], [x, spring, -35.1], [mid, ridge, -crossing], [mid, ridge, -4.6])
    for (const d of [35.1, 49.28]) {
      wall([x, d], [back, d], spring)
      wall([back, d], [back, crossing], spring, ridge)
      plane([mid, ridge, -crossing], [x, spring, -d], [back, spring, -d], [back, ridge, -crossing])
    }
    wall([x, 49.28], [x, 54], spring)
    plane([mid, ridge, -crossing], [x, spring, -49.28], [x, spring, -54], [mid, ridge, -54])
  }
  const rim = [[0.82, 54], [2.1, 58], [5.85, 60.6], [10.11, 60.37], [13.66, 57.68], [15.08, 54]]
  for (let i = 1; i < rim.length; i++) {
    const a = rim[i - 1], b = rim[i]
    wall(a, b, spring)
    plane([a[0], spring, -a[1]], [b[0], spring, -b[1]], [mid, ridge, -54])
  }
}

const masonry = 0xb5a48b, slate = 0x676263, ashlar = 0xd8c9ad, light = 0xecdcb9
const trim = 0xcab998, shade = 0x806f62, recess = 0x413935, iron = 0x383638

export function draw(batch, spec) {
  const f = rowFrame(batch, ...spec.ring.slice(0, 2), -0.68)
  const { box, face } = f
  sanctuary(f)
  const panel = (l, y, r, h, z, color, kind = 0) =>
    face([[l, y, z], [r, y, z], [r, h, z], [l, h, z]], color, kind)
  // Annular moulding with an actual soffit; shadowed joints on the outer band.
  function arc(x, y, r, width, z, color, depth = 0, joints = false) {
    const n = r > 3 ? 32 : r >= 1.7 ? 16 : r < 0.5 ? 8 : 12
    const p = (i, radius, t = z) => [x + radius * Math.cos(i * Math.PI / n), y + radius * Math.sin(i * Math.PI / n), t]
    for (let i = 0; i < n; i++) {
      const a = p(i, r), b = p(i + 1, r)
      if (r === 0) face([a, p(i, width), p(i + 1, width)], color)
      else face([a, p(i, r + width), p(i + 1, r + width), b], color)
      if (depth) {
        face([a, b, p(i + 1, r, z - depth), p(i, r, z - depth)], shade)
        face([p(i, r + width), p(i + 1, r + width), p(i + 1, r + width, z - depth), p(i, r + width, z - depth)], masonry)
      }
      if (joints) face([p(i, r, z + 0.01), p(i, r + width, z + 0.01), p(i + 0.055, r + width, z + 0.01), p(i + 0.055, r, z + 0.01)], shade)
    }
  }
  const wall = -4.45
  function opening(x, bottom, spring, r, door = false) {
    panel(x - r, bottom, x + r, spring, wall + 0.025, recess)
    arc(x, spring, 0, r, wall + 0.03, recess)
    arc(x, spring, r, 0.21, wall + 0.23, trim, 0.23, true)
    arc(x, spring, r + 0.21, 0.11, wall + 0.3, light, 0.16)
    for (const a of [x - r - 0.21, x + r]) {
      box(a, bottom, wall, a + 0.21, spring, wall + 0.2, ashlar)
      box(a - 0.09, spring - 0.19, wall, a + 0.3, spring, wall + 0.31, light)
    }
    box(x - 0.14, spring + r - 0.04, wall, x + 0.14, spring + r + 0.49, wall + 0.38, light)
    box(x - r - 0.36, bottom - 0.13, wall, x + r + 0.36, bottom, wall + 0.31, trim)
    if (door) {
      for (const a of [x - r, x]) {
        panel(a + 0.035, bottom, a + r - 0.035, spring, wall + 0.05, 0x574838)
        for (let i = 0; i < 3; i++) panel(a + 0.12, bottom + 0.19 + i, a + r - 0.12, bottom + 1 + i, wall + 0.07, 0x2f2b2a)
      }
      box(x - r - 0.35, spring - 0.17, wall, x + r + 0.35, spring + 0.01, wall + 0.28, ashlar)
    } else {
      panel(x - r + 0.09, bottom + 0.12, x + r - 0.09, spring, wall + 0.06, 0x50616a, 9.375)
      arc(x, spring, 0, r - 0.09, wall + 0.06, 0x556672)
      panel(x - 0.04, bottom, x + 0.04, spring + r, wall + 0.08, iron)
      panel(x - r, spring - 0.44, x + r, spring - 0.36, wall + 0.08, iron)
    }
  }
  // West 16th front, rising behind the porch.
  box(-4.05, -0.41, -4.8, 19.66, 16.8, wall, ashlar)
  box(0, 16.79, -4.81, 15.4, 26.25, wall, ashlar)
  for (const [x, r] of [[-1.85, 0.93], [3.23, 1.24], [7.5, 1.35], [11.77, 1.24], [16.9, 0.93]])
    opening(x, 2, 5.7, r, true)
  for (const [x, y, h, r] of [[-1.85, 11.58, 13.87, 0.81], [3.2, 11.4, 13.74, 0.81], [7.5, 13.2, 16.3, 0.9], [11.8, 11.4, 13.74, 0.81], [16.9, 11.58, 13.87, 0.81]])
    opening(x, y, h, r)
  for (const [l, r, top] of [[-4.05, -3.04, 16.8], [0, 1.03, 25.8], [4.65, 5.67, 17.35], [9.33, 10.35, 17.35], [14.37, 15.4, 25.8], [18.45, 19.66, 16.8]]) {
    box(l, 0, wall - 0.14, r, top, wall + 0.18, masonry)
    for (let y = 0; y + 0.44 < top; y += 0.5) box(l, y, wall + 0.17, r, y + 0.46, wall + 0.37, trim)
    box(l - 0.12, top - 0.33, wall, r + 0.12, top, wall + 0.51, light)
  }
  for (const [l, r] of [[-4.25, 0.4], [15, 19.86]]) {
    for (const y of [9.8, 16.68]) {
      box(l, y - 0.46, -5.01, r, y, wall + 0.4, shade)
      box(l, y, -5.1, r, y + 0.28, wall + 0.6, light)
    }
    const x = l < 0 ? -3.48 : 18.96
    box(x - 0.55, 16.96, -5.03, x + 0.55, 18.49, wall + 0.2, trim)
    arc(x, 18.49, 0, 0.65, wall + 0.26, ashlar)
    const edge = l < 0 ? 0 : 15.4, sign = l < 0 ? -1 : 1
    const p = (i, rise) => [edge + sign * 3.35 * i, 17.17 + 5.5 * (1 - i) ** 3 + rise, wall - 0.05]
    for (let i = 0; i < 10; i++) {
      const a = i / 10, b = (i + 1) / 10
      face([p(a, 0), p(b, 0), p(b, 0.46), p(a, 0.46)], trim)
      face([p(a, 0), p(b, 0), [p(b, 0)[0], 16.79, wall - 0.05], [p(a, 0)[0], 16.79, wall - 0.05]], ashlar)
    }
  }
  for (const [r, w, z, c] of [[3.34, 0.34, 0.21, trim], [3.68, 0.18, 0.35, light], [5.53, 0.18, 0.18, shade], [5.71, 0.58, 0.42, trim], [6.29, 0.24, 0.53, light]])
    arc(7.64, 16.68, r, w, wall + z, c, z, w > 0.3)
  for (let j = 0; j < 19; j++) {
    const a = j * Math.PI / 18
    arc(7.64 + 4.34 * Math.cos(a), 16.68 + 4.34 * Math.sin(a), 0.14, 0.12, wall + 0.12, masonry)
  }
  for (const [l, r] of [[4.34, 6.05], [8.95, 10.66]]) {
    box(l, 17.31, wall, r, 17.92, wall + 0.58, shade)
    box(l - 0.15, 17.92, wall, r + 0.15, 18.19, wall + 0.66, light)
    const x = (l + r) / 2
    face([[x - 1.25, 18.19, wall + 0.55], [x, 19.18, wall + 0.55], [x + 1.25, 18.19, wall + 0.55]], trim)
  }
  for (let i = 0; i < 10; i++) {
    const x = 1.92 + 1.28 * i
    panel(x - 0.34, 23.88, x + 0.34, 25.06, wall + 0.03, recess)
    arc(x, 25.06, 0, 0.34, wall + 0.03, recess)
    arc(x, 25.06, 0.34, 0.14, wall + 0.14, trim)
  }
  box(0.65, 23.64, wall, 14.75, 23.88, wall + 0.23, light)
  box(-0.42, 25.62, -5.55, 15.82, 26.17, wall + 0.47, shade)
  box(-0.65, 26.17, -5.75, 16.05, 26.54, wall + 0.76, light)
  face([[0, 26.47, wall], [15.4, 26.47, wall], [7.95, 31.55, wall]], trim)
  for (const x of [-0.62, 16.01]) {
    const p = (t, h, z) => [x + t * (7.95 - x), 26.33 + t * 5.27 + h, wall + z]
    for (const [lo, hi, z, c] of [[-0.84, -0.2, 0.24, shade], [-0.2, 0.12, 0.5, light], [0.12, 0.36, 0.66, trim]]) {
      face([p(0, lo, z), p(1, lo, z), p(1, hi, z), p(0, hi, z)], c)
      face([p(0, hi, z), p(1, hi, z), p(1, hi, -1.1), p(0, hi, -1.1)], c)
    }
    for (let j = 0; j < 15; j++) {
      const [a, h] = p((j + 0.5) / 15, -0.65, 0)
      box(a - 0.1, h, wall, a + 0.1, h + 0.39, wall + 0.46, ashlar)
      box(a - 0.1, 25.72, wall, a + 0.1, 26.17, wall + 0.62, ashlar)
    }
  }
  box(7.42, 31.2, -5.35, 8.48, 32.75, -4.05, masonry)
  box(7.8, 32.75, -4.98, 8.1, 35.5, -4.61, iron)
  box(7.17, 34.44, -4.98, 8.73, 34.73, -4.61, iron)

  // A three-bay portico. Keep the arcades open to the dark doors behind.
  box(0, -0.4, -4.55, 15, 2, -0.42, masonry)
  for (let i = 0; i < 10; i++) {
    const y = 2 - i * 0.2
    box(0.74, -0.25, -0.43 + i * 0.26, 14.26, y, -0.17 + i * 0.26, i % 2 ? trim : masonry)
    for (const l of [-3.24, 15.26]) box(l, -0.31, -3.58 + i * 0.3, l + 2.9, y, -3.27 + i * 0.3, masonry)
  }
  for (const l of [-3.24, 15.26]) box(l, -0.39, -4.53, l + 2.9, 2, -3.58, masonry)
  for (const x of [0.59, 5.365, 9.635, 14.41]) {
    const corner = x < 1 || x > 14
    const slab = (r, y, h, color) => box(x - r, y, -0.63 - r, x + r, h, r - 0.63, color)
    slab(corner ? 0.68 : 0.53, corner ? -0.4 : 2, 2.85, trim)
    slab(corner ? 0.71 : 0.57, 2.85, 3.08, light)
    if (corner) {
      slab(0.56, 3.08, 5.78, ashlar)
      for (let j = 0; j < 4; j++) slab(0.61, 3.18 + j * 0.66, 3.53 + j * 0.66, trim)
    } else {
      const p = (i, y, r) => [x + r * Math.cos(i * Math.PI / 6), y, -0.63 + r * Math.sin(i * Math.PI / 6)]
      for (let i = 0; i < 12; i++)
        face([p(i, 3.08, 0.34), p(i + 1, 3.08, 0.34), p(i + 1, 5.78, 0.29), p(i, 5.78, 0.29)], light)
    }
    slab(corner ? 0.64 : 0.42, 5.78, 6.04, masonry)
    slab(corner ? 0.72 : 0.48, 6.04, 6.14, light)
    slab(corner ? 0.59 : 0.36, 6.14, 8.17, trim)
  }
  for (const x of [3.23, 7.5, 11.77]) {
    const p = i => [x + 1.76 * Math.cos(i * Math.PI / 16), 6.06 + 1.76 * Math.sin(i * Math.PI / 16), -0.04]
    for (let i = 0; i < 16; i++) {
      const a = p(i), b = p(i + 1)
      face([a, b, [b[0], 8.36, b[2]], [a[0], 8.36, a[2]]], ashlar)
    }
    arc(x, 6.06, 1.76, 0.23, 0.08, trim, 1.31, true)
    arc(x, 6.06, 1.99, 0.13, 0.16, light, 0.2)
    box(x - 0.17, 7.8, -0.14, x + 0.17, 8.52, 0.23, light)
  }
  for (const side of [-1, 1]) {
    const edge = side < 0 ? 0 : 15
    const arch = (i, r, spin) => [edge + side * spin, 6.06 + r * Math.sin(i * Math.PI / 16), -2.73 + r * Math.cos(i * Math.PI / 16)]
    for (let i = 0; i < 16; i++) {
      const a = arch(i, 1.51, 0.05), b = arch(i + 1, 1.51, 0.05)
      face([a, b, arch(i + 1, 1.51, -0.64), arch(i, 1.51, -0.64)], shade)
      face([a, b, arch(i + 1, 1.79, 0.05), arch(i, 1.79, 0.05)], trim)
      face([arch(i, 1.51, 0), arch(i + 1, 1.51, 0), [edge, 8.25, b[2]], [edge, 8.25, a[2]]], ashlar)
    }
  }
  for (const [y, h, s, c] of [[8.16, 8.96, 0, ashlar], [8.96, 9.16, 0.12, shade], [9.16, 9.48, 0.26, trim], [9.48, 9.68, 0.41, shade], [9.68, 9.86, 0.51, light]])
    box(-s, y, wall, 15 + s, h, s, c)
  for (let j = 0; j < 40; j++) {
    const x = 0.18 + j * 0.375
    box(x - 0.09, 8.58, -0.03, x + 0.09, 8.96, 0.14, masonry)
    box(x - 0.072, 9.86, -0.15, x + 0.072, 10.47, 0.02, trim)
  }
  box(0, 10.47, -0.23, 15, 10.63, 0.15, light)
  for (const x of [0, 5.14, 9.41, 14.55]) box(x, 9.86, -0.35, x + 0.45, 10.69, 0.17, ashlar)
}
