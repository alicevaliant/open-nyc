import earcut from 'earcut'
import { rowFrame } from '../../row-frame.js'
import { TILE } from '../../geo.js'
import { lettering } from '../../lettering.js'
import { trimBands } from '../../kit/trim.js'
import { roundel } from '../../kit/roundels.js'
import { rakeBands } from '../../kit/rake.js'

const stone = 0xa79a88, ashlar = 0xc5b8a1, trim = 0xd9ceb9, brick = 0xb77152
const slate = 0x525659, recess = 0x393732, iron = 0x322f2d, pane = 0x344754

// Align the longitudinal roof angles with the measured pitches; the ridge
// shifts slightly toward the right aisle as it runs back from Sullivan.
function structure({ face, box }, ring) {
  const [a, b] = ring, dx = b[0] - a[0], dz = b[1] - a[1]
  const unit = TILE / 4096 / Math.hypot(dx, dz)
  const plan = ring.map(([x, z]) => [
    ((x - a[0]) * dx + (z - a[1]) * dz) * unit,
    ((z - a[1]) * dx - (x - a[0]) * dz) * unit,
  ])
  const at = (i, h) => [plan[i][0], h, plan[i][1]]
  const foot = ([x, , z], y) => [x, y, z]
  const wall = (a, b, h, color) => face([foot(a, h), foot(b, h), b, a], color)
  for (let i = 0; i < plan.length; i++) {
    const j = (i + 1) % plan.length
    if (i === 1 || j === 0) continue
    wall(at(i, 10), at(j, 10), -1.36, i === 0 ? stone : brick)
  }
  const cap = earcut(plan.flat())
  for (let i = 0; i < cap.length; i += 3) face(cap.slice(i, i + 3).map(j => at(j, 10)), slate)
  for (const left of [true, false]) {
    const slope = left ? (x, d) => 14.284 + 0.502 * x - 0.01165 * d : (x, d) => 24.534 - 0.474 * x + 0.00783 * d
    const aisle = (i) => at(i, slope(plan[i][0], -plan[i][1]))
    const u = aisle(left ? 0 : 1), v = aisle(left ? 15 : 2)
    const x = left ? 4.08 : 18.04, back = x + 0.79
    const s = [x, slope(x, 0), 0], t = [back, slope(back, 36.8), -36.8]
    face([u, v, t, s], slate)
    wall(u, v, -1.36, brick)
    wall(s, u, 10, stone)
    wall(t, v, 10, brick)
    const eave = [x, 23.76, 0], endEave = [back, 23.76, -36.8]
    face([s, t, endEave, eave], brick)
    wall(eave, [11.12, 23.76, 0], 10, stone)
    // Returns flatten into a narrow shelf along the right clerestory.
    const start = left ? eave : [17.33, 23.76, 0]
    const end = left ? endEave : [18.16, 23.76, -36.8]
    if (!left) face([start, end, endEave, eave], slate)
    face([start, end, [11.56, 29, -36.8], [10.74, 29, 0]], slate)
    wall(eave, [10.74, 29, 0], 23.72, stone)
    // The hipped end beyond the last regular bay falls to the rear annex.
    const corner = [back, 23.76, -43.85], top = [11.56, 29, -36.8]
    face([end, corner, top], slate)
    if (!left) face([end, endEave, corner], slate)
    wall(endEave, corner, 10, brick)
    wall(corner, [11.56, 23.76, -43.85], 10, brick)
  }
  face([[4.87, 23.76, -43.85], [18.83, 23.76, -43.85], [11.56, 29, -36.8]], slate)
  box(0.03, 9.94, -46.62, 4.94, 23.65, -41.63, brick)
  box(0, 23.65, -46.64, 4.99, 23.85, -41.59, slate)
}

function panel({ face }, l, r, y, h, z, color, kind = 0) {
  face([[l, y, z], [r, y, z], [r, h, z], [l, h, z]], color, kind)
}

// Sector of a circular moulding or light, including its inner reveal.
function arc({ face }, x, y, outer, inner, z, dz, color, kind = 0, span = Math.PI, n = 12) {
  const p = (i, r, d) => [x + r * Math.cos(i * span / n), y + r * Math.sin(i * span / n), d]
  for (let i = 0; i < n; i++) {
    const edge = [p(i, outer, z), p(i + 1, outer, z)]
    if (inner) {
      const l = p(i, inner, z), r = p(i + 1, inner, z)
      face([...edge, r, l], color, kind)
      if (dz) face([l, r, p(i + 1, inner, z - dz), p(i, inner, z - dz)], color, 0, 0.69)
    } else face([...edge, [x, y, z]], color, kind)
  }
}

function arched(f, x, y, spring, r, z, color, kind = 0) {
  panel(f, x - r, x + r, y, spring, z, color, kind)
  arc(f, x, spring, r, 0, z, 0, color, kind)
}

function window(f, x, y, h, r, width, color) {
  const spring = h - r
  arched(f, x, y, spring, r, 0.031, pane, 9.25)
  arc(f, x, spring, r + width, r, 0.16, 0.17, color)
  for (const s of [-1, 1]) {
    const q = x + r * s
    f.box(Math.min(q, q + s * width), y, -0.05, Math.max(q, q + s * width), spring, 0.16, color)
    panel(f, x + s * r / 3 - 0.035, x + s * r / 3 + 0.035, y, h - 0.05 * r, 0.054, iron)
  }
  panel(f, x - r, x + r, spring - 0.063, spring + 0.063, 0.065, iron)
  f.box(x - r - width, y - 0.13, -0.07, x + r + width, y, 0.23, stone)
}

function houston(batch, ring, grade) {
  const lower = rowFrame(batch, ring[15], ring[0], grade)
  const move = ([x, z], shift) => {
    const [[ax, az], [bx, bz]] = ring
    const d = shift * 4096 / TILE / Math.hypot(bx - ax, bz - az)
    return [x + d * (bx - ax), z + d * (bz - az)]
  }
  const upper = rowFrame(batch, move(ring[15], 4.74), move(ring[0], 4.08), grade)
  const w = lower.length
  lower.box(0, -1.34, -0.08, w, 3.03, 0.048, 0x8f8270)
  for (let j = 0; j < 7; j++) {
    const x = w - 4.15 - j * 4.72
    window(lower, x, 5.2, 12.18, 0.98, 0.09, 0x8b533e)
    window(upper, x, 16.76, 22.8, 0.97, 0.19, trim)
    for (let row = 1; row < 6; row++) {
      const y = 16.76 + row * 0.84
      panel(upper, x - 0.97, x + 0.97, y, y + 0.045, 0.056, iron)
    }
    for (const s of [-1, 1]) panel(lower, x + s * 0.32 - 0.05, x + s * 0.32 + 0.05, 5.21, 11.21, 0.07, 0x634938)
    if (j > 1) arched(lower, x, -0.13, 1.59, 1.05, 0.073, recess)
  }
  for (const x of [2.04, 16.2, 30.36]) lower.box(x, 3, 0, x + 0.11, 14, 0.19, iron)
  trimBands(lower, 0, w, [
    [3.03, 3.03 + 0.16, 0, -0.04, 0.16, stone],
    [13.61, 13.61 + 0.16, 0, -0.04, 0.19, 0x965840],
    [13.86, 13.86 + 0.16, 0, -0.04, 0.27, slate],
  ])
  upper.box(0, 23.5, -0.18, w, 23.76, 0.31, slate)
  for (let j = 0; j < 3; j++) {
    const x = 7 + 9 * j
    upper.box(x, 23.75, -0.75, x + 0.55, 24.42, 0, slate)
    upper.box(x - 0.08, 24.42, -0.81, x + 0.63, 24.55, 0.06, iron)
  }
  lower.box(13.21, 12.32, 0, 24.43, 13.32, 0.24, 0xede9df)
  lettering(lower, 'PEACE TO THE WORLD', 18.82, 12.54, 0.266, 10.49, 0.58, iron)
}

const turn = 2 * Math.PI

function oculus(f, x, y, outer, inner, z, dz, color, kind, segments) {
  roundel(f, { x, y, segments }, ({ fan, band }) => {
    if (inner) {
      band(outer, z, inner, z, color, kind)
      if (dz) band(inner, z, inner, z - dz, color, 0, 0.69)
    } else fan(outer, z, color, kind)
  })
}

function rose(f, x, y) {
  const { face } = f
  oculus(f, x, y, 4.02, 0, 0.047, 0, 0x273748, 9.25, 48)
  oculus(f, x, y, 4.29, 4.02, 0.28, 0.25, ashlar, 0, 48)
  oculus(f, x, y, 0.89, 0.59, 0.33, 0.27, ashlar, 0, 32)
  for (let i = 0; i < 16; i++) {
    const a = i * turn / 16
    const pt = (r, u, d) => [x + r * Math.cos(a) - u * Math.sin(a), y + r * Math.sin(a) + u * Math.cos(a), d]
    face([pt(0.08, -0.035, 0.227), pt(4.05, -0.084, 0.227), pt(4.05, 0.084, 0.227), pt(0.08, 0.035, 0.227)], stone)
    oculus(f, x + 3.31 * Math.cos(a + Math.PI / 16), y + 3.31 * Math.sin(a + Math.PI / 16), 0.67, 0.56, 0.195, 0, stone, 0, 12)
  }
  for (const [r, s, z, color] of [[5.99, 5.63, 1.05, ashlar], [5.63, 5.15, 0.79, stone], [5.15, 4.77, 0.5, trim], [4.77, 4.44, 0.26, stone]]) {
    arc(f, x, y, r, s, z, 0.31, color, 0, Math.PI, 32)
  }
}

function cross({ box }, x, y, z, h) {
  box(x - h * 0.065, y, z - 0.09, x + h * 0.065, y + h, z + 0.09, trim)
  box(x - h * 0.29, y + h * 0.59, z - 0.11, x + h * 0.29, y + h * 0.71, z + 0.11, trim)
}

function turned({ face }, x, z, rings, n, color) {
  const p = (i, [y, r]) => [x + r * Math.cos(turn * i / n), y, z + r * Math.sin(turn * i / n)]
  for (let j = 1; j < rings.length; j++) {
    const a = rings[j - 1], b = rings[j]
    for (let i = 0; i < n; i++) {
      face([p(i, a), p(i + 1, a), p(i + 1, b), p(i, b)], color, 0, 0.93 + 0.12 * Math.cos(turn * i / n))
      if (j + 1 === rings.length) face([p(i, b), p(i + 1, b), [x, b[0], z]], color)
    }
  }
}

function turret(f, x) {
  turned(f, x, 0.07, [[-1.35, 0.95], [16.86, 0.95], [17, 1.05], [17.19, 1.05], [17.27, 0.85],
    [19.59, 0.85], [19.69, 0.94], [19.81, 0.94], [19.9, 0.85], [20.26, 0.85]], 8, stone)
  turned(f, x, 0.07, [[20.26, 0.96], [20.46, 0.96], [20.57, 0.81], [20.84, 0.78], [21.12, 0.59], [21.32, 0.17]], 8, 0x999994)
  cross(f, x, 21.32, 0.07, 1.1)
}

function gallery(f, x) {
  const { face, box } = f
  face([[3.44, 24.73, 1.19], [18.64, 24.73, 1.19], [x, 30.44, 1.19]], stone)
  for (const end of [3.44, 18.64]) {
    face([[end, 24.73, 1.25], [x, 30.44, 1.25], [x, 30.44, -1], [end, 24.73, -1]], slate)
    rakeBands(f, [end, 24.73], [x, 30.44], [[-0.32, 0, 1.3, ashlar]])
  }
  for (let i = -3; i <= 3; i++) {
    const u = x + 1.24 * i, h = 28.44 - Math.abs(i) * 0.89
    arched(f, u, 24.76, h - 0.49, 0.48, 1.23, recess)
    arc(f, u, h - 0.49, 0.61, 0.48, 1.41, 0.18, trim)
    for (const s of [-1, 1]) box(u + s * 0.565 - 0.074, 24.76, 1.19, u + s * 0.565 + 0.074, h - 0.49, 1.42, ashlar)
  }
  box(3.41, 24.51, -0.29, 18.66, 24.78, 1.53, trim)
  box(3.68, 24.19, -0.3, 18.51, 24.5, 1.24, stone)
  cross(f, x, 30.37, 1.11, 1.84)
}

function entrance(f, x) {
  const { box, face } = f
  for (const i of [-1, 0, 1]) {
    const u = x + i * 4.04, spring = i ? 5.34 : 5.96, r = i ? 1.17 : 1.63, z = i ? 1.14 : 1.79
    box(u - 2.03, 1.22, -0.03, u + 2.03, i ? 8.63 : 10.04, z - 0.73, ashlar)
    arched(f, u, 1.35, spring, r, z - 0.69, recess)
    for (const s of [-1, 1]) {
      panel(f, u + s * 0.024, u + s * (r - 0.08), 1.43, spring, z - 0.65, 0x563d31)
      const a = u + s * r
      face([[a, 1.33, z], [a, spring, z], [a, spring, z - 0.75], [a, 1.33, z - 0.75]], stone)
      const q = a + s * 0.31
      turned(f, q, z - 0.11, [[1.22, 0.41], [1.96, 0.41], [2.13, 0.31], [spring - 0.44, 0.31], [spring - 0.18, 0.43], [spring, 0.43]], 10, ashlar)
      box(q - 0.46, spring, z - 0.65, q + 0.46, spring + 0.15, z + 0.38, trim)
    }
    arc(f, u, spring, r + 0.46, r, z, 0.73, ashlar, 0, Math.PI, 20)
    arc(f, u, spring, r + 0.59, r + 0.46, z + 0.09, 0.12, stone, 0, Math.PI, 20)
    const top = i ? 8.62 : 10.04
    box(u - 2.05, top - 0.18, -0.05, u + 2.05, top, z + 0.09, stone)
  }
  face([[x - 2.42, 10.04, 1.75], [x + 2.42, 10.04, 1.75], [x, 12.56, 1.75]], stone)
  for (const s of [-1, 1]) {
    const end = x + s * 2.42
    face([[end, 10.04, 1.85], [x, 12.56, 1.85], [x, 12.56, -0.08], [end, 10.04, -0.08]], slate)
    rakeBands(f, [end, 10.04], [x, 12.56], [[0, -0.24, 1.86, trim]])
    oculus(f, x + s * 1.44, 8.91, 0.42, 0.27, 1.18, 0.13, stone, 0, 16)
  }
  // A light standing figure and console at the center of the dark gable.
  turned(f, x, 2.01, [[8.02, 0.12], [8.72, 0.64], [8.83, 0.64]], 10, ashlar)
  turned(f, x, 2.01, [[8.83, 0.41], [9.25, 0.34], [10.53, 0.25], [10.74, 0.41], [10.93, 0.15], [11.17, 0.2], [11.39, 0.09]], 8, 0xf4f4ed)
  turned(f, x + 0.29, 2.19, [[10.33, 0.21], [10.75, 0.15], [10.88, 0.07]], 8, trim)
  for (let j = 0; j < 8; j++) {
    const z = 1.35 + j * 0.238, y = 1.36 - j * 0.17
    box(x - 6.04, -0.57, 0, x + 6.04, y, z, stone)
    for (const offset of [-5.92, -2.03, 2.03, 5.92]) {
      const a = x + offset
      box(a - 0.035, y - 0.13, z - 0.13, a + 0.035, y + 0.89, z - 0.076, iron)
      if (!j) face([[a, 2.2, 1.22], [a, 2.3, 1.22], [a, 1.11, 2.89], [a, 1.01, 2.89]], iron)
    }
  }
}

export function draw(batch, { ring, fit }) {
  const f = rowFrame(batch, ring[0], ring[1], fit.grade), x = 11.07
  structure(f, ring)
  houston(batch, ring, fit.grade)
  f.box(3.53, 10, -1.36, 18.59, 24.21, 0.01, stone)
  for (const s of [-1, 1]) {
    const u = x + s * 6.69
    f.box(u - 0.77, -1.33, -1.26, u + 0.77, 24.25, 1.15, stone)
    for (let j = 0; j < 46; j++) {
      const y = 0.3 + j * 0.516
      panel(f, u - 0.76, u + 0.76, y, y + 0.018, 1.17, 0x867662)
      const split = u + (j % 2 ? 0.28 : -0.28)
      panel(f, split, split + 0.024, y + 0.018, y + 0.516, 1.17, 0x867662)
    }
    f.box(u - 0.94, 17.35, -1.49, u + 0.94, 17.64, 1.34, ashlar)
    const side = x + s * 8.78
    f.box(side - 1.91, -1.33, -1.7, side + 1.91, 16.42, -0.046, stone)
    f.box(side - 1.95, 16.42, -1.73, side + 1.95, 16.7, 0.32, ashlar)
    window(f, side, 8, 13.61, 0.94, 0.24, ashlar)
    for (const dx of [-0.53, 0.53]) {
      arched(f, side + dx, 3.5, 6.29, 0.44, 0.06, ashlar)
      arc(f, side + dx, 6.29, 0.54, 0.44, 0.21, 0.14, trim)
    }
    for (const dx of [-0.72, 0, 0.72]) arched(f, side + dx, 14.27, 15.53, 0.27, 0.04, recess)
    arched(f, side, -0.1, 1.47, 0.74, 0.074, recess)
    turret(f, s < 0 ? 0.18 : 21.55)
  }
  rose(f, x, 17.57)
  gallery(f, x)
  entrance(f, x)
}
