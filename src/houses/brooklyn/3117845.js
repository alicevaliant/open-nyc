import earcut from 'earcut'
import { rowFrame } from '../../row-frame.js'

const ashlar = 0xe0cba6, cream = 0xf1e1be, shade = 0xa38a6c, joint = 0x856e55
const bronze = 0x5a3e2e, brass = 0xd2a257, light = 0xf3d68e, black = 0x272325
const cx = 6.804

// Split perpendicular to the diagonal run of the auditorium, then along
// the ridge and the two changes of pitch. Heights relative to Flatbush.
function massing({ face, length }, ring) {
  const [[x0, z0], [x1, z1]] = ring
  const dx = x1 - x0, dz = z1 - z0, k = length / (dx * dx + dz * dz)
  const lot = ring.map(([x, z]) => [k * (dx * (x - x0) + dz * (z - z0)), k * (dx * (z - z0) - dz * (x - x0))])
  const across = ([x, z]) => x - 0.96783 * (z + 60) + 2.88
  const along = ([x, z]) => 0.88 * x + z + 60
  function cut(poly, axis, boundary, dir) {
    const result = []
    for (const [i, p] of poly.entries()) {
      const q = poly[(i + 1) % poly.length]
      const a = dir * (axis(p) - boundary), b = dir * (axis(q) - boundary)
      if (a >= 0) result.push(p)
      if (a * b < 0) result.push(p.map((v, j) => v + (q[j] - v) * a / (a - b)))
    }
    return result
  }
  function solid(poly, base, height) {
    const roof = poly.map(p => [p[0], height(p), p[1]])
    const tris = earcut(poly.flat())
    for (let i = 0; i < tris.length; i += 3) face(tris.slice(i, i + 3).map(j => roof[j]), 0x81796d, 5)
    for (const [i, p] of roof.entries()) {
      const q = roof[(i + 1) % roof.length]
      face([[p[0], base, p[2]], [q[0], base, q[2]], q, p], 0xae8973)
    }
  }
  solid(lot, -0.43, () => 11.22)
  const hall = cut(cut(lot, along, 26, -1), along, -32, 1)
  const main = cut(hall, across, 36, -1)
  const breaks = [-42, -13.535, 0, 13.535, 36]
  for (let i = 1; i < breaks.length; i++) {
    solid(cut(cut(main, across, breaks[i - 1], 1), across, breaks[i], -1), 11.22, p => {
      const w = Math.abs(across(p))
      return 24.912 - 0.0323 * w - 0.20356 * Math.max(w - 13.535, 0)
    })
  }
  solid(cut(lot, along, -32, -1), 11.22, () => 12.1)
  solid(cut(cut(lot, along, -32, -1), along, -42, 1), 12.1, () => 22.4)
  const apron = cut(lot, along, 26, 1)
  solid(cut(apron, p => p[0], 23, -1), 11.22, () => 14.03)
  const shoulder = cut(cut(apron, along, 49, -1), across, -20, 1)
  solid(cut(shoulder, across, 28, -1), 11.22, p => 17.52 - 0.141 * (along(p) - 26))
}

export function draw(batch, spec) {
  const frame = rowFrame(batch, spec.ring[0], spec.ring[1], -0.68)
  massing(frame, spec.ring)
  const { box, face, length } = frame
  const rect = (l, y, r, h, z, color, kind = 0) =>
    face([[l, y, z], [r, y, z], [r, h, z], [l, h, z]], color, kind)
  const arc = (x, y, rx, ry, z, a) => [x + rx * Math.cos(a), y + ry * Math.sin(a), z]
  function oval(x, y, rx, ry, z, color, n = 16) {
    for (let i = 0; i < n; i++) {
      const p = a => arc(x, y, rx, ry, z, a * 2 * Math.PI / n)
      face([[x, y, z], p(i), p(i + 1)], color)
    }
  }
  // Open-bottomed arch moulding, with an outer return and a shaded intrados.
  function band(x, y, rx, ry, w, z, d, color) {
    for (let i = 0; i < 24; i++) {
      const p = (j, off, depth) => arc(x, y, rx + off, ry + off, depth, j * Math.PI / 24)
      const a = p(i, 0, d), b = p(i, w, d), c = p(i + 1, w, d), e = p(i + 1, 0, d)
      face([a, b, c, e], color)
      face([b, c, p(i + 1, w, z), p(i, w, z)], ashlar)
      face([a, e, p(i + 1, 0, z), p(i, 0, z)], joint)
    }
  }
  function rosette(x, y, size, z, color) {
    oval(x, y, size, size, z, shade)
    for (let i = 0; i < 8; i++) {
      const p = (a, r) => arc(x, y, r * size, r * size, z + 0.025, (i + a) * Math.PI / 4)
      face([p(-0.4, 0.5), p(0, 0.96), p(0.4, 0.5), p(0, 0.11)], color)
    }
    oval(x, y, size * 0.25, size * 0.25, z + 0.042, color, 8)
  }

  // A buff brick band turns the right corner. Follow the slight taper of
  // the mapped return rather than extending a perpendicular panel past it.
  const side = (depth, y, relief) => [length + 0.024 * depth + relief, y, -depth]
  function strip(a, b, y, h, d, color) {
    face([side(a, y, d), side(b, y, d), side(b, h, d), side(a, h, d)], color)
  }
  strip(0, 20.9, -0.13, 0.58, 0.038, black)
  strip(0, 20.9, 0.58, 5.06, 0.033, 0x946d57)
  strip(0, 20.9, 5.06, 5.83, 0.038, ashlar)
  strip(0, 20.9, 5.83, 13.89, 0.032, 0xa5806f)
  for (const a of [0.2, 4.95]) {
    strip(a, a + 0.78, 0.58, 5.06, 0.19, 0xa57b61)
    strip(a, a + 0.78, 5.06, 13.89, 0.19, ashlar)
    for (const b of [a, a + 0.78]) face([side(b, 0.58, 0), side(b, 0.58, 0.19),
      side(b, 13.89, 0.19), side(b, 13.89, 0)], shade)
  }
  for (let i = 0; i < 8; i++) strip(0.02, 11.2, 5.08 + i * 0.094, 5.103 + i * 0.094, 0.049, shade)

  // Door divisions below the canopy and a bowed centre bay.
  rect(0, -0.1, length, 5.4, 0.02, bronze)
  for (const side of [-1, 1]) {
    for (let i = 0; i < 4; i++) {
      const x = cx + side * (1.54 + i * 1.08)
      rect(x - 0.49, 0.19, x + 0.49, 2.74, 0.08, 0x383637, 9.375)
      rect(x - 0.49, 2.88, x + 0.49, 4.14, 0.08, 0x474543, 9.375)
      box(x - 0.58, -0.12, 0.02, x - 0.50, 4.2, 0.15, bronze)
      box(x + side * 0.34 - 0.025, 0.96, 0.08, x + side * 0.34 + 0.025, 1.36, 0.18, brass)
    }
    const x = cx + side * 5.77
    box(x - 0.41, -0.15, 0, x + 0.41, 4.65, 0.2, bronze)
    for (const y of [1.1, 2.08, 3.06]) rect(x - 0.31, y, x + 0.31, y + 0.87, 0.23, black)
  }
  for (let i = 0; i < 10; i++) {
    const p = (j, y) => [cx + 1.03 * Math.cos(j * Math.PI / 10), y, 0.25 + Math.sin(j * Math.PI / 10) * 0.82]
    for (const [a, b, col] of [[0, 1, bronze], [1, 2.88, black], [2.88, 3.13, brass], [3.13, 4.67, bronze]])
      face([p(i, a), p(i + 1, a), p(i + 1, b), p(i, b)], col)
  }

  // The front reads as three masonry heights above the lower entrance roof.
  box(0, 4.02, -3.24, length, 15.38, 0.14, shade)
  box(cx - 4.43, 15.38, -3.15, cx + 4.43, 17.72, 0.14, ashlar)
  for (let i = 0; i < 32; i++) {
    const at = (j, d) => arc(cx, 17.68, 4.43, 2.59, d, Math.PI * j / 32)
    for (const z of [0.14, -2.3]) face([[cx, 17.68, z], at(i, z), at(i + 1, z)], ashlar)
    face([at(i, 0.14), at(i + 1, 0.14), at(i + 1, -2.3), at(i, -2.3)], shade)
  }
  band(cx, 17.68, 4.27, 2.46, 0.22, 0.12, 0.55, cream)
  for (const side of [-1, 1]) {
    const outer = cx + 6.24 * side, pier = cx + side * 3.47
    for (let i = 0; i < 21; i++) {
      const y = 5.1 + i * 0.424
      const l = side > 0 ? pier + 0.66 : outer + 0.53
      const r = side > 0 ? outer - 0.53 : pier - 0.66
      const jointX = (l + r) / 2 + (i % 2 ? 0.32 : -0.32)
      box(l, y, 0.14, jointX - 0.02, y + 0.39, 0.23, ashlar)
      box(jointX + 0.02, y, 0.14, r, y + 0.39, 0.23, ashlar)
    }
    box(outer - 0.54, 4.02, -0.3, outer + 0.54, 15.35, 0.42, ashlar)
    const a = side > 0 ? pier : outer, b = side > 0 ? outer : pier
    box(a - 0.58, 14.04, 0.14, b + 0.58, 15.28, 0.31, ashlar)
    for (const y of [14, 14.18, 15.06, 15.33]) box(a - 0.57, y, 0.29, b + 0.57, y + 0.09, 0.49, cream)
    for (let i = 0; i < 4; i++) rosette(a + 0.9 * i, 14.64, 0.29, 0.45, cream)
    for (const [y, w, h, color] of [[15.42, 0.43, 0.22, shade], [15.64, 0.58, 0.19, cream],
      [15.83, 0.49, 0.73, ashlar], [16.56, 0.43, 0.1, cream]]) {
      box(outer - w, y, -0.69, outer + w, y + h, 0.38, color)
    }
    rosette(outer, 16.19, 0.22, 0.41, cream)
    rosette(cx + side * 5.22, 15.93, 0.48, 0.28, cream)
    box(pier - 0.71, 5.1, 0.14, pier + 0.71, 17.63, 0.52, ashlar)
    for (const x of [pier - 0.61, pier + 0.61]) box(x - 0.05, 5.2, 0.52, x + 0.05, 17.65, 0.61, cream)
    for (const y of [10.35, 12.9, 14.59, 16.2]) {
      box(pier - 0.58, y, 0.52, pier + 0.58, y + 0.055, 0.65, cream)
      box(pier - 0.58, y - 0.11, 0.52, pier + 0.58, y - 0.05, 0.6, shade)
    }
    for (const y of [8.91, 11.58, 13.72, 15.4, 16.89]) rosette(pier, y, 0.49, 0.55, cream)
    for (const y of [17.36, 17.6, 17.8]) box(pier - 0.84, y, 0.12, pier + 0.84, y + 0.12, 0.82, cream)
    for (let i = -4; i <= 4; i++) {
      const x = pier + i * 0.16
      box(x - 0.045, 17.49, 0.55, x + 0.045, 17.59, 0.76, ashlar)
    }
  }

  // Recessed dark panel: reduce the warm relief to paired leaves, roundels
  // and a fluted head. No lettering, show graphics or freestanding signs.
  rect(cx - 1.64, 5.9, cx + 1.64, 15.14, 0.17, black)
  for (let i = 0; i < 24; i++) {
    const p = j => arc(cx, 15.14, 1.64, 2.08, 0.17, Math.PI * j / 24)
    face([[cx, 15.14, 0.17], p(i), p(i + 1)], black)
  }
  let off = 0
  for (const [w, d, color] of [[0.12, 0.33, shade], [0.18, 0.44, cream], [0.09, 0.32, joint],
    [0.2, 0.51, ashlar], [0.1, 0.59, cream], [0.31, 0.31, ashlar]]) {
    const radius = 1.64 + off
    band(cx, 15.14, radius, 2.08 + off, w, 0.14, d, color)
    for (const l of [cx - radius - w, cx + radius]) box(l, 5.4, 0.14, l + w, 15.14, d, color)
    off += w
  }
  for (const side of [-1, 1]) {
    for (let i = 0; i < 19; i++) {
      const y = 7.28 + i * 0.41
      oval(cx + 2.48 * side, y, 0.09, 0.135, 0.35, cream, 8)
      const a = side * (1.07 + 0.25 * Math.cos(i * 0.78))
      face([[cx + a, y - 0.4, 0.22], [cx + 1.49 * side, y + 0.26, 0.22],
        [cx + a, y, 0.22], [cx + 0.74 * a, y + 0.25, 0.22]], brass)
    }
    for (const y of [8.3, 10.54, 12.89, 14.91]) rosette(cx + side * 1.1, y, 0.37, 0.23, brass)
  }
  for (const [y, r] of [[8.55, 0.72], [10.7, 0.9], [12.87, 0.64], [14.28, 0.73], [16.33, 0.53]]) {
    oval(cx, y, r, r * 1.14, 0.18, brass)
    oval(cx, y, r - 0.09, r * 1.14 - 0.09, 0.2, bronze)
    rosette(cx, y, r * 0.83, 0.23, light)
  }
  band(cx, 15.15, 1.27, 1.77, 0.19, 0.17, 0.24, brass)
  oval(cx, 19.8, 1.02, 1.31, 0.6, shade, 24)
  oval(cx, 19.8, 0.86, 1.18, 0.68, cream, 24)
  oval(cx, 19.8, 0.63, 0.89, 0.72, ashlar, 24)
  for (const side of [-1, 1]) rosette(cx + 1.2 * side, 18.79, 0.46, 0.55, cream)
  rosette(cx, 20.83, 0.31, 0.74, cream)

  // Raised central sweep, rolled metal edges and a second crest on the
  // short return. Preserve the rhythm of the unlettered fascia.
  const edge = (i, level, offset) => {
    const t = (i - 16) / 16, rise = Math.cos(t * Math.PI / 2) ** 4
    return [cx + t * 6.62, 4.14 + level + 1.2 * rise, 3.88 + 0.4 * rise + offset]
  }
  const bands = [[0, 0.08, brass], [0.08, 0.13, light], [0.13, 0.24, bronze], [0.24, 1.44, black],
    [1.44, 1.49, light], [1.49, 1.56, brass], [1.56, 2.08, bronze], [2.08, 2.17, brass]]
  for (let i = 0; i < 32; i++) {
    for (const [a, b, color] of bands) {
      face([edge(i, a, 0), edge(i + 1, a, 0), edge(i + 1, b, 0), edge(i, b, 0)], color)
    }
    for (const a of [0, 2.17]) {
      const p = edge(i, a, 0), q = edge(i + 1, a, 0)
      face([p, q, [q[0], q[1], 0.05], [p[0], p[1], 0.05]], a ? joint : bronze)
    }
    if (i % 2 === 0) {
      const [x, y, z] = edge(i + 1, 2.23, 0.055)
      rosette(x, y, 0.125, z, brass)
    }
    for (const d of [0.62, 1.97, 3.59]) {
      const [x, y] = edge(i + 0.5, 0, 0)
      face([[x - 0.036, y - 0.029, d], [x, y - 0.029, d + 0.036],
        [x + 0.036, y - 0.029, d], [x, y - 0.029, d - 0.036]], light)
    }
  }
  for (const i of [0, 32]) {
    const [x] = edge(i, 0, 0)
    for (let j = 0; j < 12; j++) {
      const p = (k, y) => [x, 4.14 + y + Math.max(y - 1.4, 0) * Math.sin(k * Math.PI / 12), 0.05 + k * 3.83 / 12]
      for (const [a, b, color] of bands) face([p(j, a), p(j + 1, a), p(j + 1, b), p(j, b)], color)
    }
  }
  rosette(cx, 7.63, 0.37, 4.38, brass)
  for (const side of [-1, 1]) rosette(cx + side * 0.51, 7.58, 0.2, 4.35, light)
}
