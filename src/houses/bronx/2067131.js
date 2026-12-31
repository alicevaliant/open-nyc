import { brickFace, rowFrame } from '../../row-frame.js'
import { lettering } from '../../lettering.js'
import { archHead } from '../../kit/arches.js'
import { panel } from '../../kit/panel.js'
import { rakeBands } from '../../kit/rake.js'
import { rectReveal } from '../../kit/sash.js'

const brick = 0xaa5433, burnt = 0x813b29, stone = 0xb7a389, trim = 0xf3e7cf
const dark = 0x392e2a, roof = 0x564335, glass = 0x3f5054, iron = 0x312d2c

// The brick head and its white sash have slightly different segmental curves.
function sash({ face, box }, x, y, h, z, w, attic) {
  const l = x - w / 2, r = l + w
  box(l - 0.03, y - 0.035, z - 0.146, r + 0.03, h, z - 0.114, dark)
  box(l, y, z - 0.11, r, h - 0.03, z - 0.094, glass, 9.375)
  for (const u of [l, x, r]) {
    const t = u === x ? 0.014 : 0.034
    box(u - t, y, z - 0.11, u + t, h - 0.02, z - 0.065, trim)
  }
  const rail = y + (h - y) * (attic ? 0.48 : 0.55)
  for (const b of [rail, y]) box(l, b - 0.025, z - 0.093, r, b + 0.028, z - 0.046, trim)
  box(l - 0.27, y - 0.115, z - 0.16, r + 0.27, y, z + 0.139, stone)
  box(l - 0.25, y - 0.055, z + 0.13, r + 0.25, y + 0.01, z + 0.15, trim)
  const arc = (t, dy, dz) => [x + (w / 2 + 0.06 + dy * 0.37) * t, h + dy - 0.085 * t * t, z + dz]
  for (let j = -7; j < 7; j++) {
    const a = j / 7, b = (j + 1) / 7
    for (const [u, v, dz, color] of [[-0.045, 0.045, -0.04, trim], [0.04, 0.14, 0.012, dark], [0.14, 0.307, 0.034, j % 2 ? burnt : 0x9b492e]]) {
      face([arc(a, u, dz), arc(b, u, dz), arc(b, v, dz), arc(a, v, dz)], color)
    }
  }
}

function bracket({ box }, x, y, z) {
  box(x - 0.086, y - 0.71, z - 0.026, x + 0.086, y, z + 0.203, trim)
  box(x - 0.084, y - 0.43, z + 0.17, x + 0.084, y, z + 0.346, 0xe4d6c0)
  box(x - 0.113, y - 0.165, z + 0.203, x + 0.113, y, z + 0.481, trim)
  box(x - 0.064, y - 0.82, z + 0.049, x + 0.064, y - 0.706, z + 0.153, trim)
}

// Front and back gable ends, with projecting rakes over the public face.
function gable(f, x, z, run, y, peak, overhang) {
  const { face } = f
  face([[x - run, y, z], [x + run, y, z], [x, peak, z]], brick)
  if (!overhang) return
  const lip = z + overhang
  for (const s of [-1, 1]) {
    const end = x + s * run
    rakeBands(f, [x, peak], [end, y], [
      [-0.41, -0.12, lip - 0.045, trim],
      [-0.12, -0.035, lip - 0.01, 0xfff5df],
      [-0.035, 0.015, lip, dark],
    ])
    face([[x, peak - 0.41, z], [end, y - 0.41, z],
      [end, y - 0.41, lip - 0.045], [x, peak - 0.41, lip - 0.045]], 0xb9a38a)
  }
}

// Each blind panel beside an attic light is a shallow step in the brick,
// not a frame laid over the gable. The outer jamb ends below the rake.
function atticPanel(f, x, side, z, run, eave, peak) {
  const edge = x + side * run, jamb = x + side * 0.51
  const inner = x + side * 0.72, outer = x + side * 2.13
  const y = 7.09, h = 8.86, slope = (peak - eave) / run
  const left = Math.min(inner, outer), right = Math.max(inner, outer)
  f.face([[outer, eave, z], [edge, eave, z], [outer, peak - slope * 2.13, z]], brick, brickFace)
  f.face([[jamb, h, z], [outer, h, z], [outer, peak - slope * 2.13, z],
    [jamb, peak - slope * 0.51, z]], brick, brickFace)
  panel(f, Math.min(jamb, inner), eave, Math.max(jamb, inner), h, z, brick, brickFace)
  panel(f, left, eave, right, y, z, brick, brickFace)
  rectReveal(f, left, y, right, h, { from: z, to: z - 0.091, color: burnt, light: [1.2, 0.91, 0.65, 0.8] })
  panel(f, left, y, right, h, z - 0.091, brick, brickFace, 0.93)
}

function wing(f, l, r, z, back, x, bays) {
  const { box, face } = f, peak = 12.42, eave = 7.04, run = 4.64
  box(l, -1.42, back, r, eave, z - 0.185, brick)
  box(l, -1.41, z - 0.19, r, 1.26, z + 0.012, stone)
  for (let i = 0; i < 4; i++) {
    const y = 0.305 * i
    box(l, y, z + 0.012, r, y + 0.017, z + 0.03, 0x8d7864)
    for (let j = l + 0.3 + (i % 2) * 0.32; j < r; j += 0.63) {
      box(j, y, z + 0.013, j + 0.016, y + 0.3, z + 0.021, 0x907a67)
    }
  }
  box(l - 0.04, 1.26, z - 0.2, r + 0.045, 1.47, z + 0.105, trim)
  function wall(a, b, y, h) {
    panel(f, a, y, b, h, z, brick, brickFace)
    rectReveal(f, a, y, b, h, { from: z, to: z - 0.193, color: burnt, light: [0.65, 0.83, 1, 0.76] })
  }
  wall(l, r, 1.47, 2.81)
  let start = l
  for (const t of bays) {
    const a = t - 0.56, b = t + 0.56
    wall(start, a, 2.81, 5.17)
    sash(f, t, 2.81, 5.118, z, 1.023, false)
    start = b
  }
  wall(start, r, 2.81, 5.17)
  wall(l, r, 5.17, eave)
  box(x - 0.807, 5.644, z, x + 0.807, 6.256, z + 0.049, 0xe6cfad)
  for (const t of [x - 0.695, x + 0.695]) {
    box(t - 0.55, 0.018, z + 0.02, t + 0.55, 1.245, z + 0.055, dark)
    box(t - 0.46, 0.077, z + 0.05, t + 0.46, 1.18, z + 0.07, glass, 9.375)
    for (let i = -3; i <= 3; i++) box(t + 0.146 * i, 0.04, z + 0.06, t + 0.033 + 0.146 * i, 1.197, z + 0.094, iron)
    box(t - 0.54, 0.665, z + 0.06, t + 0.54, 0.705, z + 0.1, iron)
  }
  for (const y of [1.74, 3.17, 4.96, 5.21, 6.62]) {
    for (const t of [l, r - 0.565]) box(t, y, z - 0.01, t + 0.565, y + 0.046, z + 0.03, burnt)
  }
  gable(f, x, z - 0.192, run, eave, peak, 0.832)
  gable(f, x, back, run, eave, peak)
  // The attic sash interrupts the flush outer leaf of the gable.
  const m = x - 0.51, n = x + 0.51
  for (const s of [-1, 1]) {
    const t = x + s * run
    atticPanel(f, x, s, z, run, eave, peak)
    face([[t, eave, z], [x, peak, z], [x, peak, z - 0.19], [t, eave, z - 0.19]], burnt)
    face([[x, peak, z + 0.64], [t, eave, z + 0.64], [t, eave, back - 0.23], [x, peak, back - 0.23]], roof, 5)
    for (const t of [0.16, 1.55, 1.86, 3.31, 3.62]) bracket(f, x + s * t, peak - 0.28 - 1.16 * t, z)
  }
  wall(m, n, eave, 7.19)
  wall(m, n, 9.05, peak - 0.591)
  face([[m, peak - 0.591, z], [n, peak - 0.591, z], [x, peak, z]], brick, brickFace)
  sash(f, x, 7.19, 9.025, z, 0.92, true)
  for (const [a, b] of [[l - 0.28, l + 1.92], [r - 1.92, r + 0.28]]) {
    for (const t of [a + 0.35, a + 0.63, b - 0.63, b - 0.35]) bracket(f, t, 6.979, z)
    box(a, 6.91, z - 0.26, b, 7.065, z + 0.56, trim)
    box(a - 0.035, 7.065, z - 0.26, b + 0.035, 7.24, z + 0.6, 0xe7dcc6)
  }
  for (const j of [l, r]) box(j - 0.22, 6.894, back - 0.21, j + 0.22, 7.085, z, trim)
}

function crossing(f) {
  const { box, face } = f
  const l = 0.08, r = 22.06, x = 10.88, d = -6.97
  box(9.12, -1.405, -10.49, 12.74, 6.87, -3.46, brick)
  for (const j of [l, r]) face([[j, 6.86, d - 3.6], [j, 6.86, d + 3.6], [j, 11.38, d]], brick)
  for (const z of [d - 3.6, d + 3.6]) {
    face([[l, 6.86, z], [r, 6.86, z], [r, 11.38, d], [l, 11.38, d]], roof, 5, 0.48)
  }
  box(x - 1.08, 9.61, d - 1.08, x + 1.08, 13.96, d + 1.08, roof)
  for (const y of [11.97, 12.067, 13.86]) box(x - 1.136, y, d - 1.136, x + 1.136, y + 0.068, d + 1.136, trim)
  box(x - 1, 12.85, d + 1.08, x + 1, 13.897, d + 1.105, trim)
  archHead(f, { x, spring: 12.93, radius: 0.68, rise: 0.62, segments: 12 }, ({ fan }) => fan(d + 1.118, dark))
  for (let i = 0; i < 5; i++) {
    const a = 0.68 * Math.sqrt(1 - (i / 5) ** 2), y = 12.93 + i * 0.118
    face([[x - a, y, d + 1.208], [x + a, y, d + 1.208],
      [x + a, y + 0.077, d + 1.12], [x - a, y + 0.077, d + 1.12]], 0xe7d8bc)
  }
  box(x - 1.425, 13.906, d - 1.425, x + 1.425, 14.025, d + 1.425, 0xddcfb9)
  const tier = (w, y) => [[x - w, y, d - w], [x + w, y, d - w], [x + w, y, d + w], [x - w, y, d + w]]
  for (const [a, b] of [[tier(1.46, 14.025), tier(0.855, 14.47)], [tier(0.855, 14.47), tier(0.028, 18.49)]]) {
    for (let i = 0; i < 4; i++) {
      const j = (i + 1) % 4
      face([a[i], a[j], b[j], b[i]], 0x916c4c, 0, [0.71, 0.85, 1, 0.8][i])
    }
  }
  box(x - 0.028, 18.47, d - 0.03, x + 0.028, 19.34, d + 0.03, iron)
  face([[x - 0.22, 19.34, d], [x + 0.239, 19.19, d], [x - 0.139, 19.04, d]], 0xa6753d)

  // Short roof dormer below the shingled lantern.
  const z = -2.05
  box(x - 0.709, 5.48, -5.22, x + 0.709, 8.46, z, burnt)
  gable(f, x, z + 0.008, 0.96, 8.288, 9.64, 0.442)
  for (const s of [-1, 1]) {
    const t = x + 0.96 * s
    face([[x, 9.64, z + 0.45], [t, 8.288, z + 0.45], [t, 8.288, -5.92], [x, 9.64, -5.92]], roof, 5)
    bracket(f, x + 0.663 * s, 8.375, z)
    for (const u of [0.936, 1.213]) bracket(f, x + s * u, 6.823, z)
    box(x + s * 1.038 - 0.409, 6.767, z - 1.55, x + s * 1.038 + 0.409, 6.974, z + 0.362, trim)
  }
  sash(f, x, 6.355, 8.037, z + 0.179, 0.882, false)
  // The little white bow sits proud of the red tympanum, above a straight tie.
  box(x - 0.68, 8.505, z + 0.26, x + 0.68, 8.58, z + 0.445, trim)
  archHead(f, { x, spring: 8.58, radius: 0.416, rise: 0.346, segments: 12 }, ({ band }) => {
    band(0, z + 0.31, 0, z + 0.447, 0xb4a187)
    band(0, z + 0.447, 0.083, z + 0.447, trim)
    band(0.083, z + 0.447, 0.083, z + 0.31, 0xdac9b0)
  })
}

function entrance(f) {
  const { face, box } = f
  const x = 10.9, z = -1.72
  box(9.07, -1.4, -3.55, 12.76, 5.6, z - 0.16, burnt)
  box(9.07, 1.28, z - 0.17, 12.76, 4.54, z, trim)
  box(9.07, 4.54, z - 0.17, 12.76, 5.46, z, 0xaa9578)
  box(9.07, 5.18, z, 12.76, 5.287, z + 0.456, trim)
  for (const s of [-1, 1]) {
    const u = x + s * 0.487
    box(u - 0.478, 1.3, z, u + 0.478, 3.585, z + 0.077, 0x9b382a)
    box(u - 0.478, 1.31, z + 0.077, u + 0.478, 1.466, z + 0.097, iron)
    for (const center of [u - 0.186, u + 0.186]) {
      for (const [low, high] of [[1.61, 2.195], [2.312, 3.419]]) {
        box(center - 0.16, low, z + 0.077, center + 0.16, high, z + 0.095, 0x803729)
        box(center - 0.124, low + 0.036, z + 0.095, center + 0.124, high - 0.036, z + 0.119, 0xae4b3b)
      }
    }
    const handle = u - 0.345 * s
    box(handle - 0.025, 2.14, z + 0.07, handle + 0.025, 2.534, z + 0.132, 0xcaa575)
    const a = x + 1.365 * s
    box(a - 0.314, 2.419, z, a + 0.314, 4.496, z + 0.037, glass, 9.375)
    box(a - 0.017, 2.407, z + 0.035, a + 0.017, 4.5, z + 0.067, trim)
    for (let j = 1; j < 5; j++) {
      const y = 2.419 + 0.414 * j
      box(a - 0.316, y, z + 0.035, a + 0.316, y + 0.022, z + 0.067, trim)
    }
    box(u - 0.42, 3.689, z, u + 0.42, 4.498, z + 0.037, glass, 9.375)
    box(u - 0.421, 4.08, z + 0.035, u + 0.421, 4.103, z + 0.062, trim)
    box(u - 0.013, 3.689, z + 0.035, u + 0.013, 4.503, z + 0.074, trim)
    const post = x + 1.766 * s, shoulder = x + 0.884 * s
    box(post - 0.076, 1.31, z, post + 0.076, 5.18, z + 0.426, trim)
    box(post - 0.092, 4.11, z - 0.022, post + 0.092, 4.197, z + 0.458, 0xe7d9c1)
    face([[post, 4.235, z + 0.43], [post, 5.18, z + 0.43], [shoulder, 5.18, z + 0.43]], trim)
    face([[post, 4.235, z + 0.43], [shoulder, 5.18, z + 0.43],
      [shoulder, 5.18, z + 0.235], [post, 4.235, z + 0.235]], 0xb7a38b)
  }
  box(9.8, 4.587, z, 12, 4.951, z + 0.085, dark)
  lettering(f, 'PUBLIC SCHOOL 15', x, 4.682, z + 0.094, 1.983, 0.163, 0xfffae5, 1, 0)
  box(9.05, 5.287, -3.55, 12.78, 5.503, -1.23, 0xe2d3b7)
  box(9.045, 5.503, -3.55, 12.794, 5.675, -1.19, trim)
  box(x - 0.159, 5.07, -1.565, x + 0.159, 5.311, -1.319, 0xffedbc)
  // Returns near the front run from a 1.31 m landing to grade over about 2 m.
  box(9.065, -1.39, z - 0.02, 12.76, 1.31, -0.18, stone)
  for (let i = 0; i < 7; i++) {
    const a = -0.18 + i * 0.29
    const y = (7 - i) * 1.31 / 8
    box(9.29, -1.38, a, 12.51, y, a + 0.29, 0x917e66)
    box(9.28, y - 0.038, a, 12.52, y + 0.002, a + 0.301, 0xd6c2ab)
  }
  for (const t of [9.345, 10.902, 12.458]) {
    for (let i = 0; i <= 2; i++) {
      const a = -0.147 + i * 0.95
      box(t - 0.028, 0, a, t + 0.028, 2.226 - 0.553 * i, a + 0.056, iron)
    }
    for (const u of [t - 0.028, t + 0.028]) {
      face([[u, 2.19, -0.28], [u, 1.04, 1.846], [u, 1.136, 1.846], [u, 2.286, -0.28]], iron)
    }
  }
}

export function draw(batch, { ring }) {
  const f = rowFrame(batch, ring[0], ring[1], -0.68)
  wing(f, 0, 9.12, 0, -14.54, 4.57, [1.74, 4.33, 6.88])
  wing(f, 12.74, 22.25, 0.17, -13.94, 17.18, [14.85, 17.27, 19.69])
  // The campus setback has only the base plane in the map. The path meets
  // the Dyre walk below its surface, not the middle of the carriageway.
  for (const [a, b, color] of [[0, 9.28, 0x798848], [9.28, 12.52, 0xb5a895], [12.52, 22.25, 0x798848]]) {
    f.box(a, -1.42, -0.23, b, -0.014, 2.08, color)
    f.face([[a, -0.014, 2.08], [b, -0.014, 2.08], [b, -0.38, 13.94], [a, -0.38, 13.94]], color)
  }
  for (const x of [0, 22.25]) f.face([[x, -1.42, 2.08], [x, -1.42, 13.94], [x, -0.38, 13.94], [x, -0.014, 2.08]], 0x70674e)
  crossing(f)
  entrance(f)
}
