import { TILE } from './geo.js'
import { Batch } from './tiles.js'

// Yorkville Bank, 1511 Third Avenue. Interpret the painted masonry and the
// two 1920s portals, not the lost central entrance. References: LPC LP-2510,
// Bone/Levine's Yorkville Bank Building restoration photos. Heights estimated.
const ashlar = 0xdbcbb6,
  marble = 0xf5e6ce,
  brick = 0xbeae9d,
  granite = 0x978f89,
  shadow = 0x786757,
  bronze = 0x443b35,
  brass = 0xd7a660,
  iron = 0x282a2d,
  canvas = 0x182533,
  glass = 0x557380,
  glow = 9
const sides = [-1, 1]

// Streets meet at (1062,591) in 14/4826/6156, OSM feature 35827030.
// Measure u away from the corner along each actual wall; d towards the curb.
// The tile keeps the entire shell, including its roof, shared walls and BIN.
function elevation(m, avenue) {
  const scale = TILE / 4096
  const [dx, dz] = avenue ? [25, -45] : [71, 40]
  const len = Math.hypot(dx, dz),
    width = len * scale
  const out = avenue ? -1 : 1
  const sun = avenue ? 0.84 : 0.99
  function face(points, color, light = 1, kind = 0) {
    const ids = points.map(([u, y, d]) =>
      m.vertex(
        (8192 + 1062) * scale + (dx * u - out * dz * d) / len,
        y - 0.68,
        (591 - 16384) * scale + (dz * u + out * dx * d) / len,
        color,
        light * sun,
        kind,
      ),
    )
    if (ids.length === 3) m.indices.push(...ids)
    else m.quad(...ids)
  }
  // x center, bottom, top, front. Leave off hidden backs and flat paint returns.
  function panel(x, w, lo, hi, d, color, back, kind) {
    const l = x - w / 2,
      r = x + w / 2
    face(
      [
        [l, lo, d],
        [r, lo, d],
        [r, hi, d],
        [l, hi, d],
      ],
      color,
      1,
      kind,
    )
    if (back == null) return
    for (const a of [l, r])
      face(
        [
          [a, lo, back],
          [a, lo, d],
          [a, hi, d],
          [a, hi, back],
        ],
        color,
        a === l ? 0.74 : 0.84,
      )
    for (const y of [lo, hi])
      face(
        [
          [l, y, back],
          [r, y, back],
          [r, y, d],
          [l, y, d],
        ],
        color,
        y === lo ? 0.59 : 1.16,
      )
  }
  // Exact intersection of the parallel offsets even though the corner
  // isn't quite square. Step the whole facade profile in a single sweep.
  const miter = Math.tan(Math.acos((25 * 71 - 45 * 40) / (Math.hypot(25, 45) * Math.hypot(71, 40))) / 2)
  let prev = [-1.34, 0]
  function band(h, d, color) {
    const [y, a] = prev
    const left = (h, d) => [-d / miter, h, d]
    face(
      [left(y, a), [width, y, a], [width, h, d], left(h, d)],
      color,
      y === h ? (d > a ? 0.57 : 1.15) : 1,
    )
    if (y !== h && a === d)
      face(
        [
          [width, y, 0],
          [width, h, 0],
          [width, h, d],
          [width, y, d],
        ],
        color,
        0.75,
      )
    prev = [h, d]
  }
  // Granite base, plain pilaster field, Doric frieze, brick, deep crown.
  for (const course of [
    [-1.34, 0.18, granite],
    [1.04, 0.18, granite],
    [1.04, 0.13, ashlar],
    [6.44, 0.13, ashlar],
    [6.44, 0.29, ashlar],
    [6.57, 0.29, marble],
    [6.57, 0.18, brick],
    [7.31, 0.18, ashlar],
    [7.31, 0.43, shadow],
    [7.48, 0.43, brick],
    [7.48, 0.69, ashlar],
    [7.61, 0.69, marble],
    [7.61, 0.78, granite],
    [7.74, 0.78, ashlar],
    [7.74, 0.19, ashlar],
    [8.19, 0.19, ashlar],
    [8.19, 0.28, brick],
    [8.3, 0.28, marble],
    [8.3, 0.11, ashlar],
    [20.56, 0.11, brick],
    [20.56, 0.17, ashlar],
    [21.26, 0.17, ashlar],
    [21.26, 0.35, shadow],
    [21.55, 0.35, brick],
    [21.55, 0.56, brick],
    [21.69, 0.56, marble],
    [21.69, 1.03, ashlar],
    [21.91, 1.03, marble],
    [21.91, 0.93, ashlar],
    [22.42, 0.93, brick],
    [22.42, 1.08, ashlar],
    [22.61, 1.08, marble],
    [22.61, 0.32, ashlar],
    [22.68, 0.32, ashlar],
    [22.68, 0, granite],
  ])
    band(...course)
  const count = avenue ? 4 : 7
  const pitch = (width - 2.88) / count
  for (let i = 0; i < count * 4; i++) {
    const x = ((i + 0.38) * pitch) / 4
    panel(x, 0.49, 6.67, 7.31, 0.285, marble, 0.17)
    for (const s of sides) panel(x + s * 0.09, 0.048, 6.68, 7.29, 0.292, brick)
    panel(x, 0.55, 6.65, 6.72, 0.318, ashlar, 0.23)
  }
  const teeth = Math.floor(width / 0.32)
  for (let i = 0; i < teeth; i++) {
    const x = ((i + 0.5) * width) / teeth
    panel(x, 0.18, 21.22, 21.55, 0.49, marble, 0.14)
    panel(x, 0.105, 7.22, 7.36, 0.38, marble, 0.17)
    face(
      [
        [x - 0.14, 22.16, 0.944],
        [x, 22.38, 0.944],
        [x + 0.14, 22.16, 0.944],
        [x, 21.96, 0.944],
      ],
      ashlar,
    )
  }
  return { face, panel, width, count, pitch, avenue }
}

function pediment({ face, panel }, x, y, d, r, stone, trim) {
  panel(x, 2 * r, y - 0.14, y, d, trim, d - 0.28)
  const p = (s, h, z) => [x + s * r, y + (1 - Math.abs(s)) * r * 0.39 + h, z]
  face([p(-1, 0, d - 0.06), p(0, 0, d - 0.06), p(1, 0, d - 0.06)], stone, 0.79)
  for (const s of sides) {
    face([p(s, 0, d), p(0, 0, d), p(0, 0.12, d), p(s, 0.12, d)], trim)
    face([p(s, 0, d), p(0, 0, d), p(0, 0, d - 0.28), p(s, 0, d - 0.28)], trim, 0.64)
    face([p(s, 0.12, d), p(0, 0.12, d), p(0, 0.12, d - 0.28), p(s, 0.12, d - 0.28)], trim, 1.12)
  }
}

function sash(wall, x, floor, shade) {
  const { face, panel } = wall
  const y = [8.32, 12.93, 17.26][floor],
    t = y + 3.04
  panel(x, 2.86, y, t + 0.6, 0.22, ashlar, 0.1)
  panel(x, 2.41, y, t + 0.12, 0.245, shadow, 0.21)
  panel(x, 2.16, y, t, 0.27, iron)
  panel(x, 2.01, y + 0.06, t - 0.08, 0.285, shade ? glass : 0x83959c)
  panel(x - 0.57, 0.77, y + 0.1, t - 0.11, 0.298, 0x849da7)
  panel(x + 0.51, 0.9, y + 1.56, t - 0.12, 0.299, 0x96abb4)
  panel(x, 0.072, y, t, 0.32, bronze)
  panel(x, 2.12, y + 1.46, y + 1.55, 0.33, bronze)
  panel(x, 3.06, y - 0.04, y + 0.1, 0.52, marble, 0.18)
  panel(x, 2.99, t + 0.07, t + 0.17, 0.424, marble, 0.16)
  for (const s of sides) {
    panel(x + s * 1.31, 0.29, y + 0.08, t + 0.08, 0.39, ashlar, 0.21)
    panel(x + s * 1.18, 0.075, y + 0.1, t + 0.08, 0.422, marble)
    if (floor !== 1) {
      panel(x + s * 1.29, 0.3, t + 0.15, t + 0.61, 0.461, brick, 0.21)
      panel(x + s * 1.29, 0.37, t + 0.42, t + 0.65, 0.53, ashlar, 0.38)
    }
  }
  if (!floor) pediment(wall, x, t + 0.76, 0.64, 1.598, brick, marble)
  else {
    panel(x, 3.22, t + 0.63, t + 0.78, 0.54, marble, 0.1)
    if (floor === 2) {
      panel(x, 0.38, t - 0.14, t + 0.62, 0.48, ashlar, 0.21)
      panel(x, 0.49, t + 0.38, t + 0.65, 0.58, marble, 0.36)
    } else
      for (const a of [-1.22, -0.41, 0.41, 1.22])
        panel(x + a, 0.32, t + 0.2, t + 0.62, 0.35, marble, 0.2)
  }
  if (!shade) return
  // Two planes of taut black fabric folded over the stays.
  const half = 1.04
  const edge = (h, d, color, Y, D) =>
    face(
      [
        [x - half, h, d],
        [x + half, h, d],
        [x + half, Y, D],
        [x - half, Y, D],
      ],
      color,
    )
  edge(t, 0.21, canvas, t - 0.76, 0.79)
  edge(t - 0.76, 0.79, 0x253443, t - 1.52, 1.31)
  edge(t - 1.52, 1.31, iron, t - 1.61, 1.31)
  for (const s of sides) {
    const u = x + s * 0.97
    face(
      [
        [u, t - 1.51, 0.3],
        [u, t - 1.56, 0.3],
        [u, t - 1.56, 1.3],
        [u, t - 1.51, 1.3],
      ],
      granite,
    )
  }
}

// Rings in the spandrels, with a shaded dished centre and projecting boss.
function roundel({ face }, x, y) {
  const p = (i, r, d) => [x + r * Math.cos((i * Math.PI) / 6), y + r * Math.sin((i * Math.PI) / 6), d]
  for (let i = 0; i < 12; i++) {
    face([p(i, 0.29, 0.12), p(i + 1, 0.29, 0.12), p(i + 1, 0.29, 0.27), p(i, 0.29, 0.27)], brick, 0.8)
    face(
      [p(i, 0.29, 0.27), p(i + 1, 0.29, 0.27), p(i + 1, 0.225, 0.32), p(i, 0.225, 0.32)],
      marble,
      i < 6 ? 1.07 : 0.86,
    )
    face(
      [p(i, 0.225, 0.32), p(i + 1, 0.225, 0.32), p(i + 1, 0.12, 0.275), p(i, 0.12, 0.275)],
      brick,
      i < 6 ? 0.78 : 1.1,
    )
    face([p(i, 0.12, 0.275), p(i + 1, 0.12, 0.275), [x, y, 0.356]], ashlar, i < 6 ? 1.1 : 0.84)
  }
}

const spring = 4.22,
  radius = 1.72
function arch(wall, x, entry, vent) {
  const { panel, face } = wall
  const at = (i, r, d) => [
    x + r * Math.cos((i * Math.PI) / 18),
    spring + r * Math.sin((i * Math.PI) / 18),
    d,
  ]
  for (let i = 0; i < 18; i++) {
    const band = (a, d, b, e, c, l) =>
      face([at(i, a, d), at(i + 1, a, d), at(i + 1, b, e), at(i, b, e)], c, l)
    face([[x, spring, 0.19], at(i, radius, 0.19), at(i + 1, radius, 0.19)], vent ? iron : glass)
    band(radius - 0.09, 0.206, radius, 0.206, iron)
    band(radius, 0.19, radius, 0.414, brick, 0.66 + 0.13 * Math.cos((i * Math.PI) / 18))
    band(radius, 0.414, radius + 0.125, 0.414, marble)
    band(radius + 0.125, 0.414, radius + 0.23, 0.34, ashlar, 0.88)
    band(radius + 0.23, 0.34, radius + 0.29, 0.39, marble)
    band(radius + 0.29, 0.39, radius + 0.29, 0.115, brick)
  }
  for (const s of sides) {
    panel(x + s * (radius + 0.15), 0.3, 0.02, spring, 0.408, ashlar, 0.117)
    panel(x + s * (radius + 0.15), 0.48, spring - 0.11, spring + 0.03, 0.486, marble, 0.11)
    panel(x + s * (radius + 0.15), 0.37, spring - 0.28, spring - 0.18, 0.447, brick, 0.13)
    roundel(wall, x + s * 1.82, 5.965)
  }
  panel(x, radius * 2, 0.03, spring, 0.171, entry ? bronze : iron)
  panel(x, radius * 2, spring - 0.085, spring + 0.027, 0.29, bronze, 0.145)
  if (vent) {
    for (let i = 1; i < 14; i++)
      panel(
        x,
        2 * Math.sqrt((radius - 0.1) ** 2 - (i * 0.115) ** 2),
        spring + i * 0.115,
        spring + i * 0.115 + 0.037,
        0.23,
        granite,
      )
  } else {
    panel(x, 0.064, spring + 0.03, spring + radius - 0.08, 0.224, bronze)
    for (const s of sides) panel(x + s * 0.97, 0.049, spring + 0.03, spring + 1.29, 0.224, bronze)
  }
}

// Cast-bronze leaves folded open either side of the glass vestibule. An
// address in place of the tenant's logo hangs from the arched transom.
function portal(wall, x) {
  const { panel, face, avenue } = wall
  const sill = avenue ? 0.16 : 0.39
  for (let i = 0; i < (avenue ? 1 : 3); i++)
    panel(x, 3.28, -0.04, sill - i * 0.13, 0.64 + i * 0.31, granite, i === 0 ? 0.01 : 0.33 + i * 0.31)
  if (!avenue) ramp(wall, x + 1.628)
  panel(x, 2.18, sill, 3.64, 0.21, 0x20272a)
  panel(x, 1.98, 2.83, 3.51, 0.24, glass)
  panel(x, 1.96, 3.32, 3.41, 0.246, 0xffcc87, null, glow)
  for (const s of sides) {
    const a = x + s * 0.51,
      leaf = x + s * 1.37
    panel(a, 0.92, sill + 0.07, 2.72, 0.25, 0x445f67)
    panel(a, 0.86, sill + 0.09, sill + 0.28, 0.265, granite)
    panel(a, 0.89, 1.22, 1.3, 0.268, bronze)
    panel(x + s * 0.155, 0.055, 1.05, 1.67, 0.324, brass, 0.247)
    panel(leaf, 0.58, sill + 0.04, 3.63, 0.36, bronze, 0.15)
    for (const [low, high] of [
      [sill + 0.18, 1.01],
      [1.13, 2.64],
      [2.76, 3.43],
    ]) {
      panel(leaf, 0.48, low, high, 0.388, 0x937653, 0.35)
      panel(leaf, 0.395, low + 0.048, high - 0.048, 0.4, iron)
      const mid = (low + high) / 2
      face(
        [
          [leaf - 0.133, mid, 0.419],
          [leaf, high - 0.092, 0.419],
          [leaf + 0.133, mid, 0.419],
          [leaf, low + 0.092, 0.419],
        ],
        0x8b6a49,
      )
    }
    panel(x + s * 1.048, 0.086, sill, 3.62, 0.382, 0xa58253, 0.182)
  }
  pediment(wall, x, 3.786, 0.557, 1.115, bronze, 0x907353)
  panel(x, 1.34, 4.45, 5.38, 0.35, canvas, 0.18)
  // 1511 reads left-to-right from either pavement.
  const dir = avenue ? -1 : 1
  for (let i = 0; i < 4; i++) {
    const u = x + dir * (i - 1.5) * 0.298
    const line = (a, b, l, h) => panel(u + (dir * (a + b)) / 2, b - a, l, h, 0.378, marble, null, glow)
    if (i === 1) {
      for (const h of [4.682, 4.88, 5.078]) line(-0.102, 0.102, h, h + 0.046)
      line(-0.102, -0.057, 4.926, 5.078)
      line(0.057, 0.102, 4.728, 4.88)
    } else {
      line(-0.025, 0.025, 4.728, 5.124)
      line(-0.087, -0.025, 5.05, 5.105)
      line(-0.08, 0.08, 4.682, 4.728)
    }
  }
}

// Return of the granite ramp, parallel to the shop windows on East 85th.
function ramp({ face, panel }, x) {
  const length = 5.86
  const p = (u, y, d) => [x + u, 0.39 * (1 - u / length) + y, d]
  function slope(y, d, depth, height, tint) {
    face([p(0, y, d), p(length, y, d), p(length, y + height, d), p(0, y + height, d)], tint, 0.9)
    face(
      [
        p(0, y + height, d),
        p(length, y + height, d),
        p(length, y + height, d - depth),
        p(0, y + height, d - depth),
      ],
      tint,
      1.06,
    )
    for (const u of [0, length])
      face(
        [p(u, y, d - depth), p(u, y, d), p(u, y + height, d), p(u, y + height, d - depth)],
        tint,
        0.75,
      )
  }
  slope(-0.46, 1.246, 1.145, 0.46, granite)
  slope(0.08, 1.216, 0.048, 0.06, iron)
  slope(0.89, 1.234, 0.086, 0.075, bronze)
  for (let i = 0; i < 32; i++) {
    const u = (length * (i + 0.5)) / 32,
      y = p(u, 0, 0)[1]
    panel(x + u, i % 8 === 0 ? 0.078 : 0.032, y - 0.013, y + 0.938, 1.21, iron, 1.17)
  }
}

function canopy({ panel, face }, x) {
  panel(x, 3.08, 0.01, 3.32, 0.216, 0x1f353d)
  for (const s of sides) {
    panel(x + s * 0.665, 1.19, 0.17, 2.65, 0.25, glass)
    panel(x + s * 0.17, 0.06, 0.94, 1.54, 0.345, brass, 0.25)
    panel(x + s * 1.53, 0.295, 1.46, 2.26, 0.394, brass, 0.18)
    panel(x + s * 1.53, 0.218, 1.56, 2.16, 0.411, 0xffdda1, null, glow)
    const a = x + s * 1.31
    face(
      [
        [a, 4.14, 0.21],
        [a, 4.07, 0.21],
        [a, 3.36, 1.58],
        [a, 3.43, 1.58],
      ],
      bronze,
    )
  }
  panel(x, 3.37, 3, 3.42, 1.61, canvas, 0.145)
  panel(x, 3.31, 3.075, 3.126, 1.627, brass)
  for (let i = -5; i <= 5; i++) panel(x + i * 0.266, 0.085, 3.236, 3.314, 1.635, marble, null, glow)
}

// Lit display boxes. Two rails of light and a pair of dressed forms seen
// through the reflections; vary the knits rather than repeating one poster.
function displayWindow({ panel, face }, x, i) {
  panel(x, 3.43, 0.02, 1.02, 0.244, granite, 0.1)
  panel(x, 3.53, 0.93, 1.09, 0.344, ashlar, 0.16)
  panel(x, 3.25, 1.17, 4.05, 0.193, 0x527383)
  panel(x, 2.86, 1.24, 3.78, 0.212, 0xd49561, null, glow)
  panel(x, 2.6, 1.34, 3.68, 0.223, 0xffda9c, null, glow)
  panel(x, 2.86, 1.22, 1.31, 0.31, marble, 0.19)
  panel(x, 2.66, 3.65, 3.72, 0.247, 0xfff7cb, null, glow)
  const knits = [0xab473b, 0x153350, 0xf0debf, 0x3c675f]
  for (const s of sides) {
    const u = x + s * 0.59
    panel(u, 0.6, 1.32, 1.38, 0.267, bronze)
    for (const l of sides) panel(u + l * 0.113, 0.175, 1.38, 2.29, 0.257, i % 2 ? 0x415477 : 0x564738)
    panel(u, 0.18, 2.78, 3.1, 0.252, ashlar)
    panel(u, 0.24, 2.95, 3.17, 0.257, marble)
    const tint = knits[(i + (s > 0 ? 2 : 0)) % 4]
    panel(u, 0.53, 2.16, 2.855, 0.273, tint)
    for (const l of sides)
      face(
        [
          [u + l * 0.265, 2.855, 0.273],
          [u + l * 0.517, 2.336, 0.273],
          [u + l * 0.381, 2.265, 0.273],
          [u + l * 0.265, 2.52, 0.273],
        ],
        tint,
        0.88,
      )
    if (s > 0)
      for (let j = 0; j < 3; j++) panel(u, 0.53, 2.41 + j * 0.104, 2.467 + j * 0.104, 0.291, marble)
    else panel(u, 0.032, 2.16, 2.855, 0.291, brass)
    panel(x + s * 1.43, 0.06, 1.12, 4.14, 0.293, iron)
    panel(x + s * 1.547, 0.057, 1.19, 4.03, 0.26, 0x9db8c2)
  }
}

export function yorkville() {
  const m = new Batch()
  for (const avenue of [true, false]) {
    const wall = elevation(m, avenue)
    const { panel, count, pitch, width } = wall
    for (let i = 0; i <= count; i++) {
      const u = 0.86 + i * pitch
      panel(u, 0.68, -0.01, 1.146, 0.36, granite, 0.13)
      panel(u, 0.47, 1.13, 6.32, 0.319, ashlar, 0.12)
      panel(u, 0.61, 6.11, 6.31, 0.375, brick, 0.115)
      panel(u, 0.77, 6.28, 6.4, 0.42, marble, 0.12)
      if (i === count) break
      const x = u + pitch / 2,
        gym = !avenue && i === count - 1
      arch(wall, x, i === 0, gym)
      if (!i) portal(wall, x)
      else if (gym) canopy(wall, x)
      else displayWindow(wall, x, i)
      for (let floor = 0; floor < 3; floor++) sash(wall, x, floor, i < 5)
    }
    // Narrow end bay against the neighbouring building.
    for (const y of [1.15, 3.95, 8.48, 13.1, 17.44]) {
      const h = y < 8 ? 2.15 : 2.73
      panel(width - 0.91, 1.02, y, y + h, 0.192, shadow, 0.1)
      panel(width - 0.91, 0.79, y + 0.11, y + h - 0.12, 0.203, y < 8 ? iron : glass)
      panel(width - 0.91, 0.82, y + h / 2, y + h / 2 + 0.08, 0.216, ashlar)
    }
  }
  return m.pack()
}
