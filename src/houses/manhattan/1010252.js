import { rowFrame } from '../../row-frame.js'
import { TILE } from '../../geo.js'

const plaster = 0xe4cfaa, stone = 0xf3efe6, shade = 0xb5ada1, iron = 0x39343a

// Cut the round head back through the outer trim to a radial fanlight.
function light({ face, box }, x) {
  const spring = 6.68
  const arc = (i, r, z) => [x + r * Math.cos(i * Math.PI / 20), spring + r * Math.sin(i * Math.PI / 20), z]
  for (let i = 0; i < 20; i++) {
    const band = (r, z, R, Z, color) => face([arc(i, r, z), arc(i + 1, r, z), arc(i + 1, R, Z), arc(i, R, Z)], color)
    face([[x, spring, 0.022], arc(i, 0.76, 0.022), arc(i + 1, 0.76, 0.022)], 0x43404a, 9.375)
    band(0.32, 0.08, 0.38, 0.08, stone)
    band(0.74, 0.016, 0.74, 0.17, shade)
    band(0.74, 0.17, 0.84, 0.17, stone)
    band(0.84, 0.17, 0.9, 0.105, shade)
    band(0.9, 0.105, 1.04, 0.105, stone)
    band(1.04, 0.105, 1.04, 0, shade)
  }
  for (const i of [5, 10, 15])
    face([arc(i - 1, 0.1, 0.089), arc(i - 0.24, 0.76, 0.089), arc(i + 0.24, 0.76, 0.089), arc(i + 1, 0.1, 0.089)], stone)
  box(x - 0.125, 7.49, 0.07, x + 0.125, 7.81, 0.22, stone)
  box(x - 0.75, 2.8, 0.006, x + 0.75, spring, 0.023, 0x494553, 9.375)
  for (const s of [-1, 1]) {
    const c = x + s * 0.89
    box(c - 0.15, 2.72, -0.03, c + 0.15, spring, 0.12, stone)
    const bar = x + s * 0.397
    box(bar - 0.037, 2.8, 0.02, bar + 0.037, spring, 0.123, stone)
  }
  for (const y of [2.83, 3.14, 3.99, 4.3, 5.13, 5.4, 6.31, 6.6])
    box(x - 0.76, y, 0.015, x + 0.76, y + 0.074, 0.118, stone)
  box(x - 1.08, 2.57, -0.02, x + 1.08, 2.82, 0.21, stone)
  box(x - 0.51, 8.1, -0.02, x + 0.51, 8.72, 0.079, stone)
  box(x - 1.02, 1.29, -0.02, x + 1.02, 2.34, 0.12, iron)
  for (const y of [1.32, 2.26]) box(x - 1.01, y, 0.1, x + 1.01, y + 0.044, 0.16, 0x887155)
}

function column({ face, box }, x) {
  const point = (i, y, r) => [x + r * Math.cos(i * Math.PI / 20), y, -0.48 + r * Math.sin(i * Math.PI / 20)]
  const courses = [[1.21, 0.56], [8.67, 0.477], [8.72, 0.53], [8.8, 0.5], [9.05, 0.68], [9.17, 0.69]]
  for (let k = 1; k < courses.length; k++) {
    const p = (i, level) => {
      const [y, r] = courses[level]
      return point(i, y, r - (level < 2 && i % 2 ? 0.035 : 0))
    }
    for (let i = 0; i < 40; i++)
      face([p(i, k - 1), p(i + 1, k - 1), p(i + 1, k), p(i, k)], stone, 0,
        (i % 2 && k === 1 ? 0.76 : 0.95) + 0.12 * Math.sin(i * Math.PI / 20))
  }
  box(x - 0.73, 9.15, -1.2, x + 0.73, 9.53, 0.25, stone)
}

export function draw(batch, { ring, fit }) {
  const [a, b, , d] = ring
  const f = rowFrame(batch, a, b, -0.68), { face, box, length: w } = f
  const angle = Math.atan2(b[1] - a[1], b[0] - a[0])
  const dx = (d[0] - a[0]) * TILE / 4096, dz = (d[1] - a[1]) * TILE / 4096
  const shift = dx * Math.cos(angle) + dz * Math.sin(angle)
  const depth = dx * Math.sin(angle) - dz * Math.cos(angle)
  const { ridge, eave } = fit, mid = w / 2
  // Front and back gables are offset along the lot. The ridge follows the side walls.
  const rear = ([x, y]) => [x + shift, y, -depth]
  const outline = [[0, -0.5, 0], [0, eave, 0], [mid, ridge, 0], [w, eave, 0], [w, -0.5, 0]]
  for (let i = 0; i < 4; i++) {
    const l = outline[i], r = outline[i + 1], roof = i === 1 || i === 2
    face([l, r, rear(r), rear(l)], roof ? 0x766e68 : 0xbca785, roof ? 5 : 0, i < 2 ? 0.85 : 1)
  }
  face([outline[0], outline[1], outline[3], outline[4]].map(rear), plaster)
  for (const gable of [outline.slice(1, 4), outline.slice(1, 4).map(rear)]) face(gable, plaster)
  const left = 4.72, right = w - left, back = -3.62
  box(0, -0.5, -0.12, left, 9.52, 0, plaster)
  box(right, -0.5, -0.12, w, 9.52, 0, plaster)
  box(left, 1.23, back - 0.21, right, 9.55, back, 0xc5ad89)
  for (const x of [left, right]) face([[x, 1.24, back], [x, 1.24, 0], [x, 9.52, 0], [x, 9.52, back]], 0xb59d7c)
  for (let i = 0; i < 8; i++) {
    const z = 1.38 - i * 0.264, y = (i + 1) * 0.155
    box(left, -0.38, back, right, y, z, 0x978c85)
    box(left, y - 0.047, z - 0.21, right, y + 0.005, z + 0.024, stone)
  }
  box(left, 0.1, back, right, 1.24, -0.5, 0xa19689)
  for (const x of [0, right]) box(x, 1.05, -0.04, x + left, 1.21, 0.155, stone)
  for (const x of fit.windowAxes) light(f, x)
  for (const x of fit.pierAxes) {
    box(x - 0.48, 0, -0.83, x + 0.48, 8.93, 0.14, stone)
    for (let i = 0; i < 4; i++) {
      const r = 0.5 + i * 0.056
      box(x - r, 8.89 + i * 0.155, -1.12, x + r, 9.04 + i * 0.155, 0.18 + i * 0.047, stone)
    }
  }
  for (const x of fit.columnAxes) column(f, x)
  // The paired red leaves sit well behind the shafts, below the niche.
  box(mid - 1.64, 1.24, back - 0.06, mid + 1.64, 5.04, back + 0.14, shade)
  for (const s of [-1, 1]) {
    const x = mid + s * 0.633
    box(x - 0.625, 1.24, back, x + 0.625, 4.54, back + 0.18, 0xa31c24)
    box(x - 0.42, 1.69, back + 0.17, x + 0.42, 4.17, back + 0.22, 0xbf2526)
    box(x - 0.067, 2.8, back + 0.2, x + 0.067, 2.96, back + 0.3, 0xd6ae61)
    const jamb = mid + s * 1.47
    box(jamb - 0.17, 1.24, back + 0.13, jamb + 0.17, 4.61, back + 0.37, stone)
  }
  for (const y of [4.5, 4.95, 5.24]) box(mid - 1.88, y, back, mid + 1.88, y + 0.14, back + 0.47, stone)
  box(left, 7.54, back, right, 7.78, back + 0.11, shade)
  box(mid - 0.73, 5.38, back + 0.04, mid + 0.73, 7.84, back + 0.16, 0x726960)
  for (const x of [mid - 0.78, mid + 0.54]) box(x, 5.38, back + 0.14, x + 0.24, 7.85, back + 0.35, shade)
  for (let i = 0; i < 16; i++) {
    const at = (t, r) => [mid + r * Math.cos(t * Math.PI / 16), 7.84 + r * Math.sin(t * Math.PI / 16), back + 0.22]
    face([at(i, 0), at(i, 0.54), at(i + 1, 0.54)], 0x726960)
    face([at(i, 0.54), at(i, 0.78), at(i + 1, 0.78), at(i + 1, 0.54)], shade)
  }
  box(mid - 0.17, 5.6, back + 0.13, mid + 0.17, 6.81, back + 0.39, shade)
  box(mid - 0.11, 6.8, back + 0.14, mid + 0.11, 7.11, back + 0.38, shade)
  // Quoins and the iron fences of the two side bays.
  for (const s of [-1, 1]) {
    for (let i = 0; i < 32; i++) {
      const x = s < 0 ? 0 : w, stop = x - s * (i % 2 ? 0.29 : 0.48)
      box(Math.min(x, stop), 1.23 + i * 0.258, -0.06, Math.max(x, stop), 1.46 + i * 0.258, 0.096, stone)
    }
    const l = s < 0 ? 0 : right
    for (let i = 0; i <= 32; i++) {
      const x = l + i * left / 32
      box(x, 0, 1.24, x + 0.029, 1.61, 1.28, iron)
    }
    for (const y of [0.1, 1.24, 1.43]) box(l, y, 1.22, l + left, y + 0.052, 1.29, iron)
    const x = mid + s * 5.72
    box(x - 0.34, -0.3, -0.1, x + 0.34, 1.22, 1.39, plaster)
    box(x - 0.38, 1.22, -0.13, x + 0.38, 1.32, 1.43, stone)
  }
  for (const x of [left + 0.12, mid - 1.6, mid + 1.6, right - 0.12]) {
    for (const [z, y] of [[1.2, 0.15], [-0.52, 1.24]]) box(x - 0.029, y, z, x + 0.029, y + 0.87, z + 0.063, iron)
    for (const u of [x - 0.03, x + 0.03]) face([[u, 1, 1.26], [u, 1.09, 1.26], [u, 2.13, -0.5], [u, 2.04, -0.5]], iron)
  }
  box(0, 9.52, back - 0.24, w, eave, 0, stone)
  box(-0.07, 9.52, -0.3, w + 0.07, 10.22, 0.29, stone)
  box(-0.07, 10.22, 0, w + 0.07, 10.91, 0.14, shade)
  for (let i = 0; i <= 15; i++) {
    const x = 0.21 + i * (w - 0.42) / 15
    for (const off of [-0.14, 0, 0.14]) box(x + off - 0.052, 10.18, 0.12, x + off + 0.052, 10.92, 0.31, stone)
    box(x - 0.25, 10.13, 0.11, x + 0.25, 10.22, 0.34, stone)
  }
  for (const [y, h, z, color] of [[10.91, 11.06, 0.48, shade], [11.06, 11.31, 0.56, stone], [11.31, 11.43, 0.69, shade], [11.43, 11.64, 0.74, stone]])
    box(-z * 0.55, y, -0.1, w + z * 0.55, h, z, color)
  for (const x of [-0.36, w + 0.36]) {
    const at = (y, z) => [[x, eave - 0.12 + y, z], [mid, ridge + y, z]]
    for (const [y, z, h, t, color] of [[-0.61, 0.02, -0.61, 0.55, shade], [-0.61, 0.55, -0.41, 0.55, stone], [-0.41, 0.55, -0.26, 0.68, shade], [-0.26, 0.68, 0.02, 0.68, stone], [0.02, 0.68, 0.02, -0.01, stone]])
      face([...at(y, z), ...at(h, t).reverse()], color)
  }
  box(mid - 0.27, 12.31, -0.04, mid + 0.27, 12.76, 0.08, stone)
  box(mid - 0.087, ridge - 0.09, -0.19, mid + 0.087, 17.12, 0.08, 0x80776c)
  box(mid - 0.59, 16.28, -0.16, mid + 0.59, 16.47, 0.12, 0x80776c)
}
