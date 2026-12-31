import earcut from 'earcut'
import { TILE } from '../../geo.js'
import { archHead } from '../../kit/arches.js'
import { sweptRail } from '../../kit/profiles.js'
import { roundel } from '../../kit/roundels.js'
import { trimBands } from '../../kit/trim.js'
import { rowFrame } from '../../row-frame.js'

const ochre = 0xcaab6c, shade = 0x98763f, band = 0xb49155
const pale = 0xe7d7b6, slate = 0x383846, metal = 0x65606a, wood = 0x733b22
const recess = 0x68512e, stone = 0xd4b77f
const cx = 4.97, left = 3.12, right = 6.82

function body({ face, box, length: w }, ring) {
  const [a, b, , d] = ring
  const unit = (TILE / 4096) ** 2 / w
  const u = (b[0] - a[0]) * unit, v = (b[1] - a[1]) * unit
  const offset = (d[0] - a[0]) * u + (d[1] - a[1]) * v
  const depth = (d[0] - a[0]) * v - (d[1] - a[1]) * u
  const seam = (x, y, s) => [x + offset * s / depth, y, -s]
  const deck = 10.28, eave = 10.84, ridge = 12.812, pitch = 2.5
  for (const x of [0, w]) {
    face([seam(x, -0.7, 0), seam(x, -0.7, depth), seam(x, deck, depth), seam(x, deck, 0)], shade)
    face([seam(x, deck, 0), seam(x, eave, 0), seam(x, ridge, pitch), seam(x, deck, pitch)], band)
  }
  face([seam(0, deck, depth), seam(w, deck, depth), seam(w, -0.7, depth), seam(0, -0.7, depth)], band)
  face([seam(0, deck, pitch), seam(0, deck, depth), seam(w, deck, depth), seam(w, deck, pitch)], 0x837e76, 5)
  // Three short, raised strips down the central axis of the long low roof.
  for (const [x, z, h] of [[4.62, 10.3, 11.08], [4.52, 14.53, 11.1], [4.35, 18.75, 11.14]]) {
    box(x - 0.78, deck - 0.02, -z - 0.48, x + 0.78, h, -z + 0.48, 0x93938e, 5)
  }
  for (const [l, r, L, R] of [[0, left, offset * pitch / depth, left],
    [right, w, right, w + offset * pitch / depth]]) {
    face([[l, eave, 0], [r, eave, 0], [R, ridge, -pitch], [L, ridge, -pitch]], slate, 5)
    face([[L, deck, -pitch], [R, deck, -pitch], [R, ridge, -pitch], [L, ridge, -pitch]], shade)
    box(l, 10.68, -0.02, r, eave, 0.32, pale)
    for (let i = 0; i < 7; i++) {
      const x = l + (r - l) * (i + 0.5) / 7
      box(x - 0.082, 10.56, 0, x + 0.082, 10.68, 0.28, band)
    }
  }
  for (const x of [left, right]) {
    face([[x, deck, 0], [x, deck, -4.47], [x, 20.3, -4.47], [x, 20.3, 0]], band)
  }
  face([[left, deck, -4.47], [right, deck, -4.47], [right, 20.3, -4.47], [left, 20.3, -4.47]], shade)
  face([[left, 20.3, 0], [right, 20.3, 0], [right, 20.3, -4.47], [left, 20.3, -4.47]], band, 5)
}

function crown({ face, box }) {
  const z = -2.27
  function point(i, y, r) {
    const a = Math.PI * i / 16
    return [cx + Math.sin(a) * r, y, z + Math.cos(a) * r]
  }
  for (let i = 0; i < 32; i++) {
    for (const [y, r, h, s, color] of [
      [20.27, 1.82, 21.43, 1.82, ochre], [21.43, 1.82, 21.54, 2.06, slate],
      [21.54, 2.06, 21.66, 2.06, slate], [21.66, 2.06, 21.85, 1.89, metal],
      [21.85, 1.89, 24.31, 0.08, i % 2 ? slate : 0x464653],
    ]) {
      face([point(i, y, r), point(i + 1, y, r), point(i + 1, h, s), point(i, h, s)], color,
        y > 21 ? 5 : 0, 0.85 + 0.14 * Math.sin(i * Math.PI / 16))
    }
  }
  for (const x of [left + 0.25, right - 0.25]) {
    const corners = [[x - 0.26, 0.045], [x + 0.26, 0.045], [x + 0.26, -0.49], [x - 0.26, -0.49]]
    for (let j = 0; j < 4; j++) {
      const [a, b] = corners[j], [c, d] = corners[(j + 1) % 4]
      face([[a, 20.3, b], [c, 20.3, d], [x, 21.15, -0.22]], slate, 5, j ? 0.72 : 1)
    }
    box(x - 0.06, 21.08, -0.28, x + 0.06, 21.23, -0.16, metal)
  }
  box(cx - 0.11, 24.28, z - 0.11, cx + 0.11, 24.55, z + 0.11, metal)
  box(cx - 0.035, 24.54, z - 0.035, cx + 0.035, 25.62, z + 0.035, slate)
  box(cx - 0.52, 25.09, z - 0.044, cx + 0.09, 25.22, z + 0.044, metal)
  box(cx - 0.085, 25.58, z - 0.085, cx + 0.085, 25.76, z + 0.085, metal)
}

function rect(x, width, y, h) {
  const l = x - width / 2, r = x + width / 2
  return [[l, y], [r, y], [r, h], [l, h]]
}

function circle(x, y, radius, n = 32) {
  return Array.from({ length: n }, (_, i) => {
    const a = i * 2 * Math.PI / n
    return [x + radius * Math.cos(a), y + radius * Math.sin(a)]
  })
}

function cut({ face }, polygon, z, color, holes = []) {
  const pts = polygon.slice(), stops = []
  for (const hole of holes) {
    stops.push(pts.length)
    pts.push(...hole)
  }
  const indices = earcut(pts.flat(), stops)
  for (let i = 0; i < indices.length; i += 3) {
    face(indices.slice(i, i + 3).map((j) => [...pts[j], z]), color)
  }
}

function reveal({ face }, shape, z, outer, tint) {
  let p = shape.at(-1)
  for (const q of shape) {
    face([[...p, z], [...q, z], [...q, outer], [...p, outer]], tint)
    p = q
  }
}

// A pale boss in a sloping rim, repeated on the side heads and pier tablets.
function boss(f, x, y, back, radius) {
  roundel(f, { x, y, segments: 12 }, ({ band, disc }) => {
    band(radius, back, radius * 0.86, back + 0.05, 0xc8b28b)
    band(radius * 0.86, back + 0.05, radius * 0.68, back + 0.02, shade)
    disc(radius * 0.68, back + 0.02, pale)
  })
}

function wall(f) {
  const { box, length: w } = f
  const holes = []
  function aperture(shape, z, color, kind = 0) {
    holes.push(shape)
    reveal(f, shape, z, 0, kind ? 0x594930 : shade)
    if (kind) {
      const [[l, b], [r], [, t]] = shape
      for (const a of [l, r - 0.048]) box(a, b, z - 0.01, a + 0.048, t, z + 0.092, 0x302820)
      box(l, t - 0.076, z, r, t, z + 0.11, 0x302820)
    }
    if (shape.length === 4) f.face(shape.map((p) => [...p, z]), color, kind)
    else cut(f, shape, z, color)
  }
  for (const x of [0.96, 2.32, 7.39, 8.73]) {
    const sideDoor = x === 8.73
    aperture(rect(x, 0.84, 0.035, 1.22), -0.25, sideDoor ? 0x352d27 : 0x343333)
    if (!sideDoor) {
      for (let i = -2; i <= 2; i++) {
        const a = x + i * 0.152
        box(a - 0.014, 0.035, -0.145, a + 0.014, 1.22, -0.113, slate)
      }
    }
    aperture(rect(x, 0.88, 2.43, 4.03), -0.18, 0x484443, 9.375)
    box(x - 0.48, 2.36, -0.06, x + 0.48, 2.43, 0.069, band)
    box(x - 0.445, 4.17, -0.015, x + 0.445, 4.44, 0.033, pale)
  }
  for (const x of [1.68, 8.13]) {
    for (const dx of [-0.4, 0.4]) aperture(rect(x + dx, 0.55, 7.01, 8.12), -0.21, 0x37393e, 9.375)
    const hood = circle(x, 8.12, 0.7).slice(0, 17)
    cut(f, hood, 0.088, pale)
    reveal(f, hood, 0, 0.088, band)
    boss(f, x, 8.52, 0.088, 0.18)
    for (const s of [-1, 1]) {
      for (const y of [8.23, 8.38]) cut(f, circle(x + s * 0.39, y, 0.068, 8), 0.1, 0xc8b28b)
    }
  }
  aperture(rect(cx, 1.78, 0.5, 3.32), -0.57, wood)
  aperture(circle(cx, 7.54, 0.74), -0.29, 0x303139)
  for (const [r, inner, z, color] of [[1.03, 0.88, 0.18, band], [0.88, 0.74, 0.09, shade]]) {
    const edge = circle(cx, 7.54, r), hollow = circle(cx, 7.54, inner)
    cut(f, edge, z, color, [hollow])
    reveal(f, edge, 0, z, shade)
    reveal(f, hollow, inner === 0.74 ? 0 : 0.09, z, shade)
  }
  // Only the upper half projects forward to meet the pilaster caps.
  // The soffit follows the upper 16 edges of the full outer ring.
  archHead(f, { x: cx, spring: 7.54, radius: 1.03, segments: 16 }, ({ band }) => {
    band(0, 0.18, 0, 0.4, recess)
    band(0, 0.4, 0.055, 0.45, stone)
    band(0.055, 0.45, 0.237, 0.45, ochre)
    band(0.237, 0.45, 0.29, 0.38, stone)
    band(0.29, 0.38, 0.29, 0, shade)
  })
  aperture(rect(5.09, 0.44, 12.45, 14.33), -0.23, 0x354254, 9.25)
  for (const x of [4.17, 5.11, 5.98]) {
    aperture(rect(x, 0.62, 17.16, 18.88), -0.53, 0x232125)
    box(x - 0.32, 17.05, -0.02, x + 0.32, 17.16, 0.041, band)
    cut(f, [[x, 15.88], [x + 0.14, 16.12], [x, 16.36], [x - 0.14, 16.12]], 0.032, pale)
  }
  cut(f, [[0, -0.7], [w, -0.7], [w, 10.84], [right, 10.84], [right, 20.3],
    [left, 20.3], [left, 10.84], [0, 10.84]], 0, ochre, holes)
}

function entrance(f) {
  const { face, box, length: w } = f
  // Long pilasters terminate at the springing of the oculus hood.
  for (const x of [3.49, 6.51]) {
    box(x - 0.43, -0.21, -0.045, x + 0.43, 2.01, 0.33, band)
    box(x - 0.33, 2.01, -0.02, x + 0.33, 7.31, 0.26, ochre)
    trimBands(f, x, x, [
      [2.01, 2.1, 0.39, -0.02, 0.31, ochre],
      [7.31, 7.41, 0.39, -0.02, 0.34, shade],
      [7.54, 7.78, 0.35, -0.02, 0.32, band],
      [7.78, 7.86, 0.39, -0.02, 0.36, ochre],
    ])
    const l = x < cx ? x - 0.43 : cx + 1.03, r = x < cx ? cx - 1.03 : x + 0.43
    box(l, 7.41, -0.02, r, 7.54, 0.45, ochre)
    box(x - 0.25, 0.72, 0.33, x + 0.25, 1.46, 0.376, pale)
    box(x - 0.109, 1.69, 0.33, x + 0.109, 1.83, 0.38, slate)
    trimBands(f, x, x, [
      [5.84, 6.86, 0.106, 0.26, 0.324, pale],
      [5.96, 6.08, 0.16, 0.26, 0.369, pale],
      [6.86, 7.31, 0.217, 0.26, 0.34, pale],
    ])
    boss(f, x, 7.09, 0.34, 0.18)
    box(x - 0.212, 7.86, -0.012, x + 0.212, 20.29, 0.14, 0xc4a466)
    box(x - 0.155, 18.87, 0.14, x + 0.155, 20.18, 0.168, pale)
  }
  for (const x of [0.21, 1.65, 8.07, w - 0.39]) {
    box(x - 0.138, 1.15, -0.009, x + 0.138, 5.05, 0.119, ochre)
    box(x - 0.18, 5.05, -0.012, x + 0.18, 5.17, 0.18, band)
  }
  for (const x of [4.63, 5.55]) {
    box(x - 0.055, 15.71, -0.01, x + 0.055, 18.97, 0.094, band)
    box(x - 0.106, 15.68, 0, x + 0.106, 15.82, 0.13, shade)
  }
  box(4.76, 19.61, 0, 5.18, 20.06, 0.04, pale)
  box(4.15, 4.37, 0, 5.79, 4.65, 0.04, pale)
  // Dark transom, paneled leaves and paired pulls.
  box(4.08, 2.98, -0.57, 5.86, 3.32, -0.54, 0x332a22)
  box(cx - 0.039, 0.5, -0.57, cx + 0.039, 2.98, -0.494, 0x4f291a)
  for (const s of [-1, 1]) {
    const x = cx + s * 0.45, a = cx + s * 0.1
    for (let i = 0; i < 4; i++) {
      const y = 0.57 + i * 0.601
      box(x - 0.312, y, -0.57, x + 0.312, y + 0.494, -0.541, 0x542b1d)
      box(x - 0.27, y + 0.044, -0.541, x + 0.27, y + 0.45, -0.518, 0x87472a)
    }
    box(a - 0.023, 1.34, -0.56, a + 0.023, 1.67, -0.42, 0xcdaa57)
  }
  for (let j = 0; j < 3; j++) {
    box(4.02, -0.1, j === 2 ? -0.57 : 0, 5.92, (j + 1) / 6, 0.85 - j * 0.31, shade)
  }
  for (const y of [4.1, 4]) {
    face([[3.23, y, 0], [6.71, y, 0], [6.71, y - 0.35, 1.04], [3.23, y - 0.35, 1.04]], slate)
  }
  for (const x of [3.23, 6.71]) {
    face([[x, 4, 0], [x, 4.1, 0], [x, 3.75, 1.04], [x, 3.65, 1.04]], pale)
  }
  box(3.22, 3.61, 1, 6.72, 3.75, 1.09, pale)
  for (const x of [3.43, 6.51]) {
    box(x - 0.07, 2.78, 0.24, x + 0.07, 3.87, 0.36, pale)
    box(x - 0.1, 2.82, 0.26, x + 0.1, 2.94, 0.41, pale)
    box(x - 0.081, 3.43, 0.89, x + 0.081, 3.66, 1.046, pale)
    sweptRail(f, x, {
      path: [[0.34, 3.035], [0.95, 3.573]],
      section: [[-0.064, -0.08, stone], [0.064, -0.08, pale], [0.064, 0.08, pale], [-0.064, 0.08, pale]],
    })
  }
}

export function draw(batch, { ring }) {
  const f = rowFrame(batch, ring[0], ring[1], -0.68)
  body(f, ring)
  wall(f)
  entrance(f)
  crown(f)
}
