import { TILE } from '../../geo.js'
import { rowFrame } from '../../row-frame.js'
import { wallPlan } from '../../facades.js'

const grade = -0.68
const limestone = 0xe8ddc5, molding = 0xeee5d5, shade = 0x948678
const bronze = 0x825328, gold = 0xe5ad49, glint = 0xffdb81, sash = 0x282329

export function draw(batch, spec) {
  const { ring, fit } = spec
  const { roof, rear, step, axes, lights } = fit
  const { length: w, face, box } = rowFrame(batch, ring[0], ring[1], grade)
  const unit = TILE / 4096
  function vertex(i, h, color, light, kind, u) {
    const [x, z] = ring[i]
    return batch.vertex(x * unit, h + grade, z * unit, color, light, kind, u)
  }
  function cap(h, tris) {
    for (const i of tris) batch.indices.push(vertex(i, h, 0xd4cbbb, 1, 5, 0))
  }
  // Only the L-shaped base. The tower and its shoulders are other map parts.
  cap(roof, [0, 1, 7, 7, 1, 2, 7, 2, 3])
  cap(rear, [5, 6, 7, 5, 7, 3, 5, 3, 4])
  box(-26.9, rear, -57.9, -8.2, step, -44.9, shade)
  // Keep procedural returns and the mixed-use lower strip. Match the original
  // tile edge order so the shop wall retains its bay phase at street level.
  function wall(a, b, bottom, top, street = false) {
    const dx = (ring[b][0] - ring[a][0]) * unit, dz = (ring[b][1] - ring[a][1]) * unit
    const len = Math.hypot(dx, dz)
    const { code, left, bays } = wallPlan(len, a === 1 ? 32 : top + grade, 1,
      street ? 20 : 0, 26, 1921, 'shop', 'mixed')
    const sun = (-dz * 0.86 - dx * 0.51) / len
    const light = 0.74 + 0.25 * Math.max(0, sun) + 0.09 * sun
    batch.quad(
      vertex(a, bottom, limestone, 4 + light * 0.75, code, left),
      vertex(b, bottom, limestone, 4 + light * 0.75, code, left + bays),
      vertex(b, top, limestone, 4 + light, code, left + bays),
      vertex(a, top, limestone, 4 + light, code, left),
    )
  }
  wall(1, 0, -1.32, 3.63, true)
  wall(2, 1, -1.32, roof, true)
  wall(3, 2, -1.32, roof)
  wall(7, 3, rear, roof)
  wall(0, 7, -1.32, roof)
  for (let i = 4; i <= 7; i++) wall(i, i - 1, -1.32, rear)

  function panel(l, y, r, h, d, color, kind = 0) {
    face([[l, y, d], [r, y, d], [r, h, d], [l, h, d]], color, kind)
  }
  function course(y, h, d, color) {
    box(0, y, -0.01, w, h, d, color)
  }
  panel(0, 3.63, w, roof, 0, 0xe3dbcf)
  // Projecting brackets below the cornices isolate the first and attic rows.
  for (const [base, depth, count] of [[9.91, 0.42, 56], [35.43, 0.81, 48]]) {
    course(base, base + 0.06, 0.21, shade)
    course(base + 0.06, base + 0.36, 0.15, 0x796c5d)
    for (let i = 0; i < count; i++) {
      const x = ((i + 0.5) * w) / count
      box(x - 0.11, base + 0.06, 0.14, x + 0.11, base + 0.37, depth * 0.86, limestone)
    }
    course(base + 0.36, base + 0.5, depth, molding)
    course(base + 0.5, base + 0.57, depth - 0.06, shade)
  }
  for (const [low, high] of [[13.04, 14.2], [31.85, 33.15]]) {
    course(low, low + 0.11, 0.18, gold)
    course(low + 0.11, high - 0.32, 0.1, limestone)
    course(high - 0.32, high - 0.19, 0.19, shade)
    course(high - 0.19, high - 0.07, 0.26, gold)
    course(high - 0.07, high, 0.26, molding)
  }
  course(36, 36.86, 0.34, limestone)
  for (let i = 0; i < 48; i++) {
    const x = ((i + 0.5) * w) / 48
    panel(x - 0.18, 36.05, x + 0.18, 36.68, 0.35, shade)
    panel(x - 0.14, 36.06, x + 0.14, 36.56, 0.37, limestone)
  }
  course(36.86, 37.12, 0.6, molding)
  course(37.12, roof, 0.16, shade)
  for (let i = 0; i < 68; i++) {
    const x = ((i + 0.5) * w) / 68
    box(x - 0.1, 37.12, 0.15, x + 0.1, 38.15, 0.33, limestone)
  }
  course(38.04, 38.24, 0.42, molding)

  // One lattice per row, switching sides in the left-hand pair.
  function grille(x, y, h) {
    for (const s of [-1, 1]) {
      for (let k = -3; k <= 11; k++) {
        const a = Math.max(0, (k - 2) * 0.26), b = Math.min(h - y, (k + 2) * 0.26)
        if (b <= a) continue
        const u = x + s * (k * 0.26 - a), v = x + s * (k * 0.26 - b)
        face([[u, y + a, 0.068], [u + 0.029, y + a, 0.068],
          [v + 0.029, y + b, 0.068], [v, y + b, 0.068]], 0x786955)
      }
    }
  }
  function spandrel(x, y, h) {
    const mid = (h + y) / 2
    box(x - 0.59, y, 0.02, x + 0.59, h, 0.09, gold)
    panel(x - 0.52, y + 0.1, x + 0.52, h - 0.1, 0.1, bronze)
    for (const s of [-1, 1]) {
      for (const t of [-1, 1]) {
        face([[x, mid, 0.13], [x + s * 0.25, mid, 0.13],
          [x + s * 0.55, mid + t * 0.47, 0.13], [x + s * 0.22, mid + t * 0.32, 0.13]], gold)
      }
    }
    face([[x - 0.21, mid, 0.16], [x, mid + 0.41, 0.16],
      [x + 0.21, mid, 0.16], [x, mid - 0.41, 0.16]], glint)
  }
  for (const [i, x] of axes.entries()) {
    for (const [j, [y, h]] of lights.entries()) {
      const l = x - 0.59, r = x + 0.59
      panel(l, y, r, h, 0.036, sash)
      if (i === [1, 0, 0, 0, 1, 1, 1][j]) grille(x, y, h)
      else {
        panel(l + 0.065, y + 0.07, r - 0.065, h - 0.08, 0.052, j > 3 ? 0x6893b2 : 0x465b69, 9.375)
        panel(l, h - 0.6, r, h - 0.51, 0.077, sash)
      }
      box(l - 0.02, y - 0.055, 0, r + 0.02, y, 0.11, shade)
      if (i >= 2 && i <= 7 && j >= 1 && j <= 4) spandrel(x, h, lights[j + 1][0] - 0.06)
    }
  }

  // Only the heads of the tall openings. Independently surveyed street shops
  // occupy the original plane below; the photo belongs to an earlier date.
  for (const x of [8.9, 13.98, 19.13, 24.25]) {
    const l = x - 1.98, r = x + 1.98
    panel(l, 3.63, r, 8.46, 0.04, sash)
    panel(l + 0.08, 3.65, r - 0.08, 8.22, 0.057, 0x384851, 9.375)
    panel(l, 7.06, r, 7.18, 0.072, sash)
    panel(l, 8.22, r, 8.48, 0.085, sash)
    for (const [center, sign] of [[l + 0.45, -1], [r - 0.45, 1]]) {
      const arc = (k, rad, d) => [center + sign * rad * Math.cos(k * Math.PI / 12),
        8.44 + rad * Math.sin(k * Math.PI / 12), d]
      for (let k = 0; k < 6; k++) {
        face([[center, 8.44, 0.1], arc(k, 0.45, 0.1), arc(k + 1, 0.45, 0.1)], sash)
        face([arc(k, 0.45, 0.15), arc(k, 0.57, 0.15), arc(k + 1, 0.57, 0.15), arc(k + 1, 0.45, 0.15)], k % 2 ? shade : limestone)
      }
    }
    panel(l + 0.45, 8.44, r - 0.45, 8.89, 0.11, sash)
    box(l + 0.45, 8.89, 0.01, r - 0.45, 9.01, 0.15, shade)
  }
  box(1.1, 5.65, -0.01, 6.3, 5.79, 0.26, shade)
  box(1.1, 5.79, -0.01, 6.3, 5.94, 0.34, molding)
  for (const x of [1.54, 2.98, 4.42, 5.86]) {
    box(x - 0.1, 5.94, 0, x + 0.1, 8.16, 0.2, limestone)
    box(x - 0.14, 8.03, 0.02, x + 0.14, 8.17, 0.24, shade)
    box(x - 0.16, 8.17, 0.02, x + 0.16, 8.23, 0.27, molding)
  }
  for (const x of [2.26, 3.7, 5.14]) {
    panel(x - 0.61, 5.94, x + 0.61, 8.16, 0.052, 0x534a3e)
    const arc = (k, r, d) => [x + r * Math.cos(k * Math.PI / 12), 8.16 + r * Math.sin(k * Math.PI / 12), d]
    for (let k = 0; k < 12; k++) {
      face([[x, 8.16, 0.052], arc(k, 0.61, 0.052), arc(k + 1, 0.61, 0.052)], 0x534a3e)
      face([arc(k, 0.61, 0.14), arc(k, 0.72, 0.23), arc(k + 1, 0.72, 0.23), arc(k + 1, 0.61, 0.14)], k % 2 ? molding : shade)
    }
    box(x - 0.35, 5.94, 0.03, x + 0.35, 6.18, 0.23, shade)
    face([[x - 0.25, 6.18, 0.16], [x + 0.21, 6.18, 0.16], [x + 0.28, 7.72, 0.21], [x - 0.16, 7.72, 0.21]], gold)
    face([[x - 0.22, 7.54, 0.22], [x + 0.33, 7.16, 0.22],
      [x + 0.24, 7.57, 0.23], [x - 0.15, 7.76, 0.23]], glint)
    face([[x - 0.26, 6.18, 0.23], [x - 0.12, 6.18, 0.23], [x + 0.12, 7.43, 0.23]], bronze)
    box(x - 0.1, 7.72, 0.08, x + 0.17, 8.06, 0.24, gold)
  }
}
