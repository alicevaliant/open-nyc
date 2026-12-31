import { wallPlan } from '../../facades.js'
import { brickFace, rowFrame } from '../../row-frame.js'
import { panel } from '../../kit/panel.js'
import { sashFrame } from '../../kit/sash.js'
import { dividedLight } from '../../kit/windows.js'
import { lettering } from '../../lettering.js'

const red = 0x9d5347, pale = 0xceaf86, cap = 0xd5c09f, navy = 0x273e5b,
  shadow = 0x24272e, glass = 0x435467, steel = 0xd4d8de, cement = 0xa6a09c

// The threshold is set back from the sandstone bands. Blue stiles,
// broad kick plates and a silver pull on each of the three leaves.
function entrance(f, l, r, sill, lintel) {
  const { box, face } = f
  for (const x of [l, r]) {
    face([[x, sill, 0], [x, lintel, 0], [x, lintel, -0.38], [x, sill, -0.38]], red, 0, 0.57)
  }
  // Carry the landing to the sill, and turn the pale courses into both jambs.
  face([[l, sill, 0], [r, sill, 0], [r, sill, -0.38], [l, sill, -0.38]], cement)
  for (const y of [1.575, 2.255, 2.935]) {
    box(l - 0.02, y, -0.38, l + 0.014, y + 0.198, 0, pale)
    box(r - 0.014, y, -0.38, r + 0.26, y + 0.198, 0.021, pale)
  }
  box(l, lintel - 0.065, -0.4, r, lintel, 0.015, shadow)
  panel(f, l, sill, r, lintel, -0.38, shadow)
  panel(f, l + 0.085, lintel - 0.265, r - 0.085, lintel - 0.12, -0.35, cement)
  const w = 0.92
  for (let i = 0; i < 3; i++) {
    const a = l + 0.07 + w * i, b = a + w - 0.014
    const left = a + 0.14, right = b - 0.14
    sashFrame(f, a, sill, b, lintel - 0.27, { stiles: [0.14, -0.38, -0.282, navy] })
    box(left, sill, -0.38, right, sill + 0.22, -0.282, navy)
    box(left, sill + 0.84, -0.38, right, sill + 0.955, -0.282, navy)
    box(left, lintel - 0.45, -0.38, right, lintel - 0.27, -0.282, navy)
    panel(f, left, sill + 0.22, right, sill + 0.84, -0.325, glass, 9.375)
    panel(f, left, sill + 0.955, right, lintel - 0.45, -0.325, glass, 9.375)
    const x = a + 0.112
    for (const y of [sill + 0.79, sill + 1.024]) box(x, y, -0.29, x + 0.018, y + 0.018, -0.202, steel)
    box(x, sill + 0.79, -0.21, x + 0.018, sill + 1.042, -0.192, steel)
  }
  for (const x of [l + 0.67, r - 0.72]) {
    box(x - 0.108, lintel + 0.35, -0.03, x + 0.108, lintel + 0.56, 0.13, shadow)
    panel(f, x - 0.085, lintel + 0.377, x + 0.085, lintel + 0.525, 0.139, 0x847d62)
  }
}

function inscriptions(f, x) {
  for (const [s, y, w, h] of [
    ['GOOD SHEPHERD', 3.415, 1.95, 0.142], ['SERVICES', 3.19, 0.96, 0.138],
    ['SOUTH BROOKLYN COMMUNITY HIGH SCHOOL', 2.725, 4.28, 0.137],
    ['RED HOOK FAMILY COUNSELING PROGRAM', 2.525, 4.04, 0.13],
  ]) lettering(f, s, x, y, 0.057, w, h, steel, s === 'GOOD SHEPHERD' ? 1.25 : 0.7, 0)
  for (let i = -2; i <= 2; i++) {
    const point = (a, d) => [x + Math.sin(a) * d, 3.968 + Math.cos(a) * d, 0.061]
    const a = i * 0.6
    f.face([point(a - 0.21, 0.088), point(a + 0.21, 0.088), point(a + 0.21, 0.32), point(a - 0.21, 0.32)], steel)
  }
}

// Rectangular sloping sections, also used on edge for the stair handrails.
function slope({ face }, x, y, r, h, z, w, thickness, color) {
  const side = (t) => [[x, y, t], [r, h, t], [r, h - thickness, t], [x, y - thickness, t]]
  const a = side(z), b = side(z + w)
  face(a, color)
  face(b, color)
  for (let i = 0; i < 4; i++) {
    const j = (i + 1) % 4
    face([a[i], a[j], b[j], b[i]], color, 0, i === 0 ? 1.06 : 0.83)
  }
}

function approach(f) {
  const { box } = f
  const rise = 1.475 / 8
  box(8.67, -0.5, 0, 12.08, 1.475, 1.71, cement)
  for (let i = 1; i <= 7; i++) {
    const d = 3.88 - (i - 1) * 0.31
    box(9, -0.5, d - 0.31, 12.05, i * rise, d, cement)
    box(8.983, i * rise - 0.044, d, 12.067, i * rise, d + 0.024, 0xc6c3bd)
  }
  for (const x of [8.69, 12.05]) {
    box(x, -0.5, 0, x + 0.31, 1.06, 3.88, red)
    box(x, 0.56, 3.87, x + 0.31, 0.76, 3.898, pale)
    box(x - 0.02, 1.06, -0.02, x + 0.33, 1.14, 3.91, cap)
  }
  const edge = { face: (p, ...args) => f.face(p.map(([d, y, x]) => [x, y, d]), ...args) }
  for (const x of [9.05, 10.53, 11.983]) {
    const left = x === 9.05
    const h = left ? 2.18 : 2.39, foot = left ? 0.935 : 1.075
    slope(edge, 1.53, h, 3.75, foot, x - 0.021, 0.042, 0.048, navy)
    for (const [d, y, top] of [[1.53, 1.46, h], [2.63, 0.698, (h + foot) / 2]]) {
      box(x - 0.021, y, d - 0.021, x + 0.021, top - 0.01, d + 0.021, navy)
    }
    // The left rail turns into the cheek wall rather than piercing the tread.
    if (left) box(8.99, foot - 0.048, 3.73, x + 0.021, foot, 3.77, navy)
    else box(x - 0.021, 0.155, 3.73, x + 0.021, foot - 0.01, 3.77, navy)
  }

  box(-3.19, -0.55, 0, -1.14, 0.665, 3.55, cement)
  box(-3.42, -0.55, 0, -3.19, 1.12, 3.76, red)
  box(-3.19, -0.55, 3.55, 0, 1.15, 3.78, red)
  box(-3.19, -0.55, -0.05, 0, 1.03, 0.17, red)
  box(-1.14, -0.55, 1.22, 0, 1.73, 2.51, red)
  slope(f, -1.14, 0.665, 8.69, 1.475, 0, 1.22, 2.1, cement)
  slope(f, -1.14, 0.665, 8.69, 0.024, 2.51, 1.04, 1.1, cement)
  for (const [r, z, h] of [[9, 2.51, 1.735], [7.16, 3.78, 1.15]]) {
    box(0, -0.49, z - 0.26, r, h - 0.085, z, red)
    box(-0.024, h - 0.09, z - 0.28, r + 0.022, h, z + 0.026, cap)
    panel(f, 0, 0.57, r, 0.765, z + 0.012, pale)
    if (r === 9) panel(f, 0, 1.36, r, 1.54, z + 0.012, pale)
  }
  box(0, -0.52, 1.22, 8.68, 1.58, 2.25, red)
  box(8.68, -0.52, 1.71, 8.72, 1.74, 2.34, red)
  // On the low run the last visible bar is a wall return, not a post.
  slope(f, 0.12, 1.35, 7.58, 0.83, 2.58, 0.043, 0.046, navy)
  for (let i = 0; i < 6; i++) {
    const x = 0.12 + i * 1.49
    box(x, 1.31 - 0.07 * x, 2.50, x + 0.032, 1.34 - 0.07 * x, 2.59, navy)
  }
  // The rising rail levels off before meeting the flight; a second bar
  // runs below that horizontal end, above the coping.
  slope(f, 0.12, 1.56, 7.96, 2.18, 1.123, 0.043, 0.046, navy)
  for (const x of [0.12, 1.78, 3.44, 5.1, 6.68, 7.96]) {
    box(x, 0.66 + 0.082 * (x + 1.14), 1.123, x + 0.032, 1.53 + 0.079 * x, 1.156, navy)
  }
  for (const [x, y] of [[7.96, 2.18], [6.68, 1.9]]) {
    box(x, y - 0.046, 1.123, 9.07, y, 1.166, navy)
    box(9.03, y - 0.046, 1.156, 9.07, y, 1.54, navy)
  }
}

function portal(f) {
  const { box } = f
  panel(f, 0, -1.33, 9, 5.32, 0, red, brickFace)
  panel(f, 12.05, -1.33, 12.31, 5.32, 0, red, brickFace)
  panel(f, 9, 3.65, 12.05, 5.32, 0, red, brickFace)
  panel(f, 9, -1.33, 12.05, 1.475, 0, red)
  for (const y of [2.255, 2.935, 3.615, 4.295, 5.01]) {
    const r = y < 3.61 ? 9 : 12.31
    box(0, y, -0.074, r, y + 0.198, 0.021, pale)
  }
  box(0, 4.77, -0.285, 12.31, 5.295, -0.008, red)
  box(-0.018, 5.19, -0.34, 12.31, 5.34, 0.038, cap)
  for (const y of [5.41, 5.71]) box(0.58, y, -0.17, 11.8, y + 0.033, -0.133, navy)
  for (let i = 0; i < 7; i++) box(0.58 + i * 1.866, 5.32, -0.17, 0.612 + i * 1.866, 5.72, -0.133, navy)
  entrance(f, 9, 12.05, 1.475, 3.65)
  inscriptions(f, 5.4)
  approach(f)
}

// The curved band at the left of the gridded window and its raised rim
// are legible in the photo and in the laser plan, respectively.
function drum({ face, box }) {
  const center = [6.42, 6.84], radius = 2.09
  const path = Array.from({ length: 17 }, (_, i) => {
    const a = i * Math.PI / 16
    return [center[0] - radius * Math.sin(a), center[1] + radius * Math.cos(a)]
  })
  path.push([9.54, 4.34], [9.54, 8.93])
  for (let i = 0; i < path.length; i++) {
    const a = path[i], b = path[(i + 1) % path.length]
    const p = ([x, d], y, t = 1) => [6.42 + t * (x - 6.42), y, -(6.84 + t * (d - 6.84))]
    const side = (lo, hi, t, c) => face([p(a, lo, t), p(b, lo, t), p(b, hi, t), p(a, hi, t)], c, 0, 0.88 + 0.12 * i / 18)
    side(4.82, 18.23, 1, red)
    side(17.17, 18.23, 0.9, red)
    face([p(a, 18.23), p(b, 18.23), p(b, 18.23, 0.9), p(a, 18.23, 0.9)], cap)
    face([p(center, 17.17), p(a, 17.17, 0.9), p(b, 17.17, 0.9)], 0x908783, 5)
    for (let n = 0; n < 16; n++) side(6.65 + n * 0.68, 6.79 + n * 0.68, 1.007, pale)
  }
  box(9.42, 4.8, -9.12, 12.54, 14.47, -4.37, red)
  landingWindow({ face, box })
}

function landingWindow(f) {
  const { box } = f
  box(9.48, 5.24, -4.43, 11.92, 14.21, -4.304, navy)
  // Two main lights. The small square panes only fill a narrow band;
  // each pair of columns merges below it and opens out again above it.
  for (const l of [9.545, 10.7]) {
    const r = l + 1.155
    const light = (bottom, top, columns, rows) => dividedLight(f, l, bottom, r, top, -4.262, 0x667381, {
      trim: navy, edges: false,
      bars: [{ columns, z: -4.23, half: 0.014 }, { rows, z: -4.224, half: 0.014 }],
    })
    light(5.29, 8.12, 2, 10)
    light(8.12, 8.66, 4, 2)
    panel(f, l, 8.66, r, 9.23, -4.262, 0x586778, 9.375)
    // Keep a simple inferred grid above the crop.
    light(9.23, 14.14, 4, 16)
  }
  for (const x of [9.545, 10.7, 11.855]) box(x - 0.037, 5.28, -4.32, x + 0.037, 14.15, -4.192, navy)
  for (const y of [8.12, 8.66, 9.23]) box(9.545, y - 0.027, -4.3, 11.855, y + 0.027, -4.205, navy)
}

function mass(f, batch) {
  const { face, box, length } = f
  // Local footprint coordinates (x, depth). Retain the ordinary generated
  // masonry on walls outside the photograph instead of fitting unseen bays.
  function level(plan, h, base, omit = -1) {
    const point = ([x, d], y) => [x, y, -d]
    face(plan.map((p) => point(p, h)), 0x948f88, 5)
    for (let i = 0; i < 4; i++) {
      if (i === omit) continue
      const a = plan[i], b = plan[(i + 1) % 4]
      const { left, bays, code } = wallPlan(Math.hypot(a[0] - b[0], a[1] - b[1]), h - 0.68, 1, 0)
      face([point(a, base), point(b, base), point(b, h), point(a, h)], red, code, i === 0 ? 1 : 0.82)
      const u = batch.detail.length - 12
      for (let j = 0; j < 4; j++) batch.detail[u + j * 3] = left + (j === 1 || j === 2 ? bays : 0)
    }
  }
  level([[0, 0], [12.31, 0], [12.441, 13.953], [-0.076, 13.795]], 4.85, -1.33, 0)
  level([[12.441, 13.953], [35.02, 13.953], [35.061, 26.611], [12.283, 26.47]], 4.95, -1.33)
  level([[12.31, 0], [length, 0], [35.02, 14], [12.441, 14]], 11.6, -1.33)
  level([[12.33, 3.42], [34.98, 3.42], [35, 16.1], [12.44, 16.1]], 14.47, 4.92)
  level([[16.05, 6.57], [31, 6.57], [31, 26.57], [16.05, 26.49]], 18.72, 4.93)
  for (const [l, d, w, y, h] of [[12.31, 0, length, 11.6, 12.19], [12.33, 3.42, 34.98, 14.47, 15.23], [16.05, 6.57, 31, 18.72, 19.06]]) {
    box(l, y, -d - 0.32, w, h - 0.068, -d, red)
    box(l, h - 0.068, -d - 0.36, w, h, 0.045 - d, cap)
  }
  box(12.31, 5.17, -0.06, length, 5.39, 0.19, pale)
  box(12.28, 11.53, -13.78, 15.9, 15.66, -11.92, 0xa28b79)
  for (const x of [19.36, 26.59]) {
    box(x, 18.7, -17.15, x + 1.59, 20.26, -11.74, 0x756e6b)
    box(x - 0.03, 20.25, -17.18, x + 1.62, 20.33, -11.71, 0xc0b8a6)
  }
}

export function draw(batch, { ring }) {
  const f = rowFrame(batch, ring[0], ring[1], -0.68)
  mass(f, batch)
  drum(f)
  portal(f)
}
