import earcut from 'earcut'
import { wallPlan } from './facades.js'
import { parkPoint } from './relief.js'
import { Batch } from './tiles.js'

// The Eldorado. Plan from 14/4825/6155, 2708795642 (© OpenStreetMap
// contributors, ODbL), squared up along the park. Instead of the tile's
// continuous 106 m roof, open the sky between the stepped towers.
// Bay groups, setbacks and ornament: https://s-media.nyc.gov/agencies/lpc/lp/1521.pdf
// (LPC LP-1521 pp. 4–6); profiles and
// colors interpreted from the views at en.wikipedia.org/wiki/The_El_Dorado.
const brick = 0xe0c6a0,
  buff = 0xedd6b4,
  clay = 0xae8d72,
  stone = 0xcda98e,
  cream = 0xffe8c5,
  shade = 0x876757,
  bronze = 0x483e39,
  iron = 0x30383d,
  gold = 0xd09859
const sides = [-1, 1]
const floor = (n) => -0.68 + (n - 1) * 3.44
const street = -12.25

// Local x is uptown, d is out toward the park. Rotate the same relief
// around each tower, including the faces visible across the narrow gap.
function frame(batch, center = 0, depth = 0, side = 0) {
  const c = [1, 0, -1, 0][side],
    s = [0, 1, 0, -1][side]
  const sun = [1, 0.83, 0.74, 0.91][side]
  function vertex([x, y, d], color, light = 1, kind = 0, u = 0) {
    const p = parkPoint(depth + c * d - s * x, 2558.3 + center + c * x + s * d)
    return batch.vertex(p.x, y, p.z, color, light, kind, u)
  }
  function face(points, color, light = 1, kind = 0) {
    const ids = points.map((p) => vertex(p, color, sun * light, kind))
    if (ids.length === 3) batch.indices.push(...ids)
    else batch.quad(...ids)
  }
  function panel(x, w, d, lo, hi, color, kind = 0) {
    const a = x - w / 2,
      b = x + w / 2
    face(
      [
        [a, lo, d],
        [b, lo, d],
        [b, hi, d],
        [a, hi, d],
      ],
      color,
      1,
      kind,
    )
  }
  function box(x, w, back, front, lo, hi, color) {
    const ring = (y) => [
      [x - w / 2, y, front],
      [x + w / 2, y, front],
      [x + w / 2, y, back],
      [x - w / 2, y, back],
    ]
    const a = ring(lo),
      b = ring(hi)
    face(a, color, 0.6)
    face(b, color, 1.07)
    for (let i = 0; i < 4; i++) {
      const j = (i + 1) % 4
      face([a[i], a[j], b[j], b[i]], color, [1, 0.76, 0.72, 0.88][i])
    }
  }
  return { batch, vertex, face, panel, box }
}

// Keep both light courts and the irregular western return. Roof caps
// inside the base also supply a solid footprint below the walker cutoff.
function base({ vertex, batch, face }) {
  const rear = [
    [-30.7, -70],
    [-12.5, -69.8],
    [-12.2, -67.4],
    [-5.5, -67.4],
    [-5.4, -50.5],
    [-13.7, -50.5],
    [-13.8, -29.2],
    [-6.5, -29.1],
    [-6.8, -36.2],
    [6.6, -36.4],
    [6.5, -29.1],
    [14.2, -29.2],
    [14.3, -50.5],
    [0.7, -50.7],
    [0.9, -65.3],
    [12.8, -65.2],
    [12.5, -67.6],
    [29.3, -68.1],
    [29.6, -61],
    [30.7, -61],
  ]
  const plan = [[30.7, street], [-30.7, street], ...rear]
  function cap(path, y, color) {
    const ids = path.map(([x, d]) => vertex([x, y, d], color))
    for (const i of earcut(path.flat())) batch.indices.push(ids[i])
  }
  cap(plan, 0.5, clay)
  cap(plan, floor(15), stone)
  cap(
    [
      [30.7, street],
      [16.4, street],
      [16.4, -14.6],
      [-16.4, -14.6],
      [-16.4, street],
      [-30.7, street],
      ...rear,
    ],
    floor(17),
    stone,
  )
  // Secondary elevations keep the city's fitted windows and brickwork.
  // Add one two-unit material band to retain the chosen masonry tint.
  for (let i = 1; i < plan.length; i++) {
    const [x, d] = plan[i],
      [X, D] = plan[(i + 1) % plan.length]
    const len = Math.hypot(X - x, D - d)
    const { left, bays, code } = wallPlan(len, floor(17), 1, 0, 16)
    const light = 2 + 0.84 + (0.12 * (D - d)) / len
    const at = (x, d, y, u) => vertex([x, y, d], brick, light, code, u)
    batch.quad(
      at(x, d, -1.55, left),
      at(X, D, -1.55, left + bays),
      at(X, D, floor(17), left + bays),
      at(x, d, floor(17), left),
    )
  }
  for (const s of sides)
    face(
      [
        [16.4 * s, floor(15), street],
        [16.4 * s, floor(15), -14.6],
        [16.4 * s, floor(17), -14.6],
        [16.4 * s, floor(17), street],
      ],
      clay,
    )
}

const panes = [0x4b5d6e, 0x738899, 0x415268, 0x374959, 0x8fa7b2, 0x667781, 0x576575]
function sash({ panel }, x, d, n, seed, w = 1.24) {
  const y = floor(n) + 0.67
  const k = (seed * 37 + n * 19 + n * seed * 3) % 53
  panel(x, w + 0.15, d + 0.05, y - 0.07, y + 2.22, iron)
  panel(x, w, d + 0.086, y, y + 2.05, panes[k % panes.length], k < 11 ? 9 : 0)
  panel(x, w, d + 0.124, y + 1.51, y + 1.6, iron)
  panel(x, 0.069, d + 0.123, y, y + 2.05, iron)
  panel(x, w + 0.24, d + 0.13, y - 0.13, y - 0.03, buff)
  if (n <= 4) {
    for (const s of sides) panel(x + s * 0.32, 0.04, d + 0.119, y, y + 2.05, iron)
    for (const h of [0.42, 0.97, 1.79]) panel(x, w, d + 0.127, y + h, y + h + 0.04, iron)
  }
}

// Three-sided terracotta balconies and their projecting keystones.
function balcony({ box, face }, x, d, y) {
  const p = (i, h) => [x + [-0.91, -0.58, 0.58, 0.91][i], y + h, d + [0, 0.92, 0.92, 0][i]]
  for (let i = 0; i < 3; i++)
    face([p(i, 0), p(i + 1, 0), p(i + 1, 0.76), p(i, 0.76)], gold, [0.89, 1, 0.72][i])
  face([p(0, 0), p(1, 0), p(2, 0), p(3, 0)], shade)
  box(x, 0.27, d - 0.03, d + 1, y - 0.31, y + 0.81, stone)
  box(x, 1.21, d + 0.85, d + 0.97, y + 0.71, y + 0.82, cream)
  for (const k of sides)
    for (const h of [0.04, 0.29, 0.54]) {
      const a = x + 0.129 * k,
        z = d + 1.035
      face(
        [
          [x, y + h, z],
          [a, y + h + 0.14, z],
          [a, y + h + 0.21, z],
          [x, y + h + 0.07, z],
        ],
        shade,
      )
    }
}

function grille({ box, panel }, x, d, y) {
  panel(x, 1.53, d + 0.07, y - 1.29, y + 0.19, shade)
  for (let i = 0; i < 4; i++) panel(x, 1.56, d + 0.12, y - 1.25 + 0.39 * i, y - 1.07 + 0.39 * i, buff)
  box(x, 0.23, d + 0.02, d + 0.32, y - 1.41, y + 0.49, stone)
}

function terraces(m) {
  const { batch, box } = m,
    y = floor(17)
  // Shallow returns around the two projecting corner terraces. Light
  // courts stay open all the way to the ground behind the towers.
  const rear = frame(batch, 0, -31.7, 2)
  for (let i = -12; i <= 12; i++) sash(rear, i * 2.16, 0, 17, i + 20)
  for (const s of sides) {
    const side = frame(batch, 27.7 * s, -23.6, s === 1 ? 1 : 3)
    for (let i = -3; i <= 3; i++) sash(side, 2.1 * i, 0, 17, i + 8)
    box(s * 30.54, 0.25, -60.95, street - 0.09, y - 0.05, y + 0.68, buff)
    box(s * 30.54, 0.31, -60.96, street - 0.08, y + 0.68, y + 0.81, clay)
    box(s * 23.58, 14.2, -60.85, -60.55, y - 0.03, y + 0.62, stone)
    box(s * 18.72, 8.62, -50.45, -50.18, y - 0.05, y + 0.61, buff)
    // Stair bulkhead, louvered service rooms and coping stones. These
    // are schematic; use the same language as the park-side shoulders.
    const x = s * 21
    box(x, 6.4, -48, -32.4, y - 0.1, y + 3.1, clay)
    box(x, 6.78, -48.2, -32.2, y + 3.1, y + 3.35, cream)
    box(x, 4.49, -44.52, -35.7, y + 3.34, y + 5.77, brick)
    box(x, 4.7, -44.65, -35.58, y + 5.77, y + 6, stone)
    for (const z of [-39, -42, -52.62, -55.75]) {
      const u = Math.abs(z) < 50 ? s * 26.57 : s * 20.1
      box(u, 2.11, z - 1.18, z + 1.18, y - 0.04, y + 1.05, shade)
      box(u, 2.21, z - 1.22, z + 1.22, y + 1.05, y + 1.22, iron)
      for (let i = -2; i <= 2; i++)
        box(u, 2.04, z + i * 0.42 - 0.09, z + i * 0.42 + 0.09, y + 1.2, y + 1.3, clay)
    }
    for (const a of sides) {
      const flank = frame(batch, x + 3.2 * a, -40.2, a === 1 ? 1 : 3)
      for (const u of [-5, 0, 5]) {
        flank.panel(u, 2.86, 0.04, y + 0.72, y + 2.21, iron)
        for (let i = 0; i < 4; i++)
          flank.panel(u, 2.98, 0.12, y + 0.83 + i * 0.36, y + 0.94 + i * 0.36, stone)
      }
    }
  }
  box(0, 14.77, -15.97, -15.76, floor(18), floor(18) + 0.48, buff)
  box(0, 14.77, -31.62, -31.46, floor(18), floor(18) + 0.52, stone)
}

function entrance({ face, panel, box }) {
  const d = street + 0.14
  for (const x of [-4.1, 0, 4.1]) {
    box(x, 3.55, street - 0.03, d, -1.4, 6.07, shade)
    box(x, 3.26, d - 0.04, d + 0.07, -1.3, 5.91, cream)
    // Chamfered corners of the three bronze portals, above paired doors.
    for (const s of sides) {
      const a = x + s * 1.28,
        b = x + s * 0.89
      panel(x + s * 0.68, 1.28, d + 0.12, -0.68, 1.89, bronze)
      panel(x + s * 0.68, 1.11, d + 0.15, -0.46, 1.76, iron)
      face(
        [
          [x, 1.95, d + 0.12],
          [a, 1.95, d + 0.12],
          [b, 2.38, d + 0.12],
          [x, 2.38, d + 0.12],
        ],
        0xffdf9d,
        1,
        9,
      )
      box(x + s * 0.128, 0.056, d + 0.14, d + 0.25, 0.23, 0.76, gold)
      for (const u of [0.37, 0.68, 0.99]) panel(x + s * u, 0.027, d + 0.178, -0.41, 1.73, 0xab9676)
      for (const u of [1.41, 1.52]) {
        panel(x + s * u, 0.033, d + 0.131, -0.59, 2.09, gold)
        face(
          [
            [x + s * u, 2.09, d + 0.131],
            [x + s * (u - 0.38), 2.51, d + 0.131],
            [x + s * (u - 0.4), 2.48, d + 0.131],
            [x + s * (u - 0.023), 2.07, d + 0.131],
          ],
          gold,
        )
      }
      for (const k of [-1, 1])
        for (const t of [0, 1]) {
          const u = x + s * 0.68 + k * 0.5,
            v = x + s * 0.68,
            y = -0.43 + t * 1.07
          for (const h of [-1, 1])
            face(
              [
                [u, y + 0.53, d + 0.19],
                [v, y + 0.53 + h * 0.51, d + 0.19],
                [v + 0.04, y + 0.53 + h * 0.51, d + 0.19],
                [u + 0.04, y + 0.53, d + 0.19],
              ],
              gold,
            )
        }
      for (const h of [0, 0.18, 0.36])
        face(
          [
            [x, 2.51 + h, d + 0.11],
            [x + 1.36 * s, 2.99 + h, d + 0.11],
            [x + 1.36 * s, 3.1 + h, d + 0.11],
            [x, 2.61 + h, d + 0.11],
          ],
          stone,
        )
    }
    box(x, 0.22, d - 0.09, d + 0.26, 5.91, 10.17, shade)
    box(x, 0.085, d + 0.24, d + 0.33, 6, 10.3, cream)
  }
  // Barrel canopy, light piping, and metal stanchions at the curb end.
  const point = (i, h, z) => [1.68 * Math.sin(i * 0.21), 1.98 + 1.13 * Math.cos(i * 0.21) + h, z]
  for (let i = -5; i < 5; i++) {
    const z = -9
    face(
      [point(i, 0, z), point(i + 1, 0, z), point(i + 1, 0, d), point(i, 0, d)],
      0x19494c,
      1 - i * 0.045,
    )
    face([point(i, 0, z), point(i + 1, 0, z), point(i + 1, -0.36, z), point(i, -0.36, z)], 0x13383f)
    face([point(i, -0.36, z), point(i + 1, -0.36, z), point(i + 1, -0.39, z), point(i, -0.39, z)], cream)
  }
  for (const s of sides) {
    const end = 5 * s
    face([point(end, 0, -9), point(end, -0.36, -9), point(end, -0.36, d), point(end, 0, d)], 0x173c3f)
    box(1.43 * s, 0.11, d + 0.07, -9.13, 2.18, 2.31, bronze)
    box(1.43 * s, 0.12, -9.16, -9.01, -1.05, -0.43, iron)
  }
  for (const s of sides) box(1.43 * s, 0.058, -9.12, -9.05, -1.15, 2.48, bronze)
  for (let i = -1; i <= 1; i++) {
    const x = i * 0.18
    for (const h of i < 0 ? [0, 1, 2] : [0, 2])
      panel(x, 0.12, -8.976, 2.8 + h * 0.1, 2.83 + h * 0.1, cream, 9)
    for (const s of i < 0 ? [1] : sides) panel(x + s * 0.059, 0.027, -8.975, 2.8, 3.03, cream, 9)
  }
}

function frontage(m) {
  const { panel, box, face } = m
  panel(0, 61.4, street, -1.55, floor(4), stone)
  panel(0, 61.4, street, floor(4), floor(15), brick)
  panel(0, 32.8, -14.6, floor(15), floor(17), buff)
  box(0, 61.55, street - 0.08, street + 0.23, 9.47, 9.64, buff)
  for (const s of sides) {
    panel(23.55 * s, 14.3, street, floor(15), floor(17), brick)
    for (let i = 0; i < 15; i++) {
      const x = (i + 0.5) * 2.048 * s
      const wing = i >= 8,
        ribbon = i === 3 || i === 4 || (i >= 10 && i <= 12)
      const d = street + (ribbon ? 0.05 : 0.18),
        top = wing ? 17 : 15
      if (ribbon) {
        panel(x, 2.05, d, floor(4), floor(top), clay)
        for (const k of sides) panel(x + k * 0.43, 0.087, d + 0.026, floor(4), floor(top), stone)
        grille(m, x, d, floor(top))
      } else panel(x, 2.048, d, floor(4), floor(top), i % 3 === 0 ? buff : brick)
      const baseDepth = i < 3 ? street + 0.24 : street
      for (let n = i < 3 ? 2 : 1; n <= 16; n++) {
        const depth = n < 4 ? baseDepth : n >= top ? -14.6 : d
        sash(m, x, depth, n, 16 + i * s)
      }
      if (i === 0 || i === 8 || i === 9 || i >= 13) balcony(m, x, d, floor(i === 0 ? 13 : 15) + 0.42)
      for (const t of sides)
        for (const off of [-0.51, 0.51]) {
          const a = x + off,
            b = a + t * 0.51
          face(
            [
              [a, 9.06, street + 0.063],
              [b, 9.45, street + 0.063],
              [b, 9.36, street + 0.063],
              [a, 8.97, street + 0.063],
            ],
            shade,
          )
        }
    }
    for (const i of [3, 5, 8, 10, 11, 12, 13]) {
      const y = floor(i >= 8 ? 17 : 15)
      box(i * 2.048 * s, 0.24, street - 0.015, street + 0.34, floor(4), y + 0.81, buff)
      box(i * 2.048 * s, 0.12, street + 0.26, street + 0.47, y - 2.37, y + 0.55, stone)
    }
    // The uppermost floor is set in from the long side elevations too.
    box(23.55 * s, 14.32, street - 0.21, street + 0.2, floor(17), floor(17) + 0.52, stone)
  }
  for (const y of [floor(15), floor(15) + 0.8])
    box(0, 32.77, street - 0.16, street + 0.03, y, y + 0.09, bronze)
  for (let i = -16; i <= 16; i++)
    box(i, 0.06, street - 0.05, street + 0.01, floor(15), floor(15) + 0.86, iron)
  box(0, 55.4, -31.7, -15.6, floor(17) - 0.04, floor(18), brick)
  for (let i = -13; i <= 13; i++) sash(m, i * 2, -15.6, 17, i + 14)
  terraces(m)
  entrance(m)
}

function shoulder(m, side, seed) {
  const { panel, face, box } = m
  const start = floor(18),
    end = floor(28)
  // Six bays. Pull the corner windows down a floor before the first
  // setback. The four narrower dark spandrels run through the parapet.
  for (let i = 0; i < 6; i++) {
    const x = [-5.74, -3.13, -1.01, 1.01, 3.13, 5.74][i]
    const corner = i === 0 || i === 5,
      d = corner ? 7.57 : 7.91
    const y = corner ? end : floor(29)
    if (!corner) panel(x, 1.74, d, start, y, clay)
    for (let n = 18; n < (corner ? 28 : 29); n++)
      sash(m, x, d, n, 12 + side * 7 + i + seed, corner ? 1.15 : 1.22)
    if (corner && side !== 2) balcony(m, x, d, floor(26) + 0.51)
    grille(m, x, d, y + 0.03)
    if (!corner) {
      // Peaked terra-cotta panels behind the upper grille.
      face(
        [
          [x - 0.92, y + 0.15, 7.87],
          [x + 0.92, y + 0.15, 7.87],
          [x, y + 1.09, 7.87],
        ],
        cream,
      )
    }
  }
  for (const i of [-2, -1, 0, 1, 2]) {
    const x = i * 2.1
    box(x, 0.42, 7.49, 8.09, start - 0.01, floor(29) + 0.94, brick)
    box(x, 0.21, 8, 8.23, end - 1.7, floor(29) + 1.44, buff)
    panel(x, 0.069, 8.28, end - 0.76, floor(29) + 0.98, shade)
  }
  for (const s of sides) {
    box(7.19 * s, 0.59, 7.34, 7.81, end - 2.86, end + 0.6, buff)
    box(6.69 * s, 0.4, 7.29, 7.82, end - 2.08, end + 0.27, stone)
  }
  // Penthouse behind a second set of alternating buttresses and flutes.
  for (const x of [-3.39, -1.13, 1.13, 3.39]) {
    panel(x, 1.87, 5.26, 96.47, 102.1, clay)
    panel(x, 1.42, 5.33, 97.62, 100.18, iron)
    panel(x, 1.14, 5.41, 97.81, 100.05, 0x576775)
    panel(x, 0.083, 5.46, 97.77, 100.09, bronze)
    grille(m, x, 5.27, 101.98)
  }
  for (let i = -2; i <= 2; i++) {
    const x = i * 2.26,
      h = Math.abs(i) === 2 ? 103.76 : 103.13
    box(x, 0.83, 4.98, 5.61, 95.46, h - 0.31, brick)
    box(x, 0.42, 5.18, 5.79, 95.34, h, buff)
    face(
      [
        [x - 0.17, 97.32, 5.83],
        [x + 0.17, 97.32, 5.83],
        [x, 101.26, 5.83],
      ],
      shade,
    )
    box(x, 0.23, 5.23, 5.64, h - 0.2, h + 0.19, stone)
  }
}

function pinnacle({ face, box }) {
  // Two octagonal lanterns. The diagonal facets are left unpierced.
  function drum(y, h, r, color) {
    const p = (i, a) => [
      r * Math.sin(((i - 0.5) * Math.PI) / 4),
      a,
      r * Math.cos(((i - 0.5) * Math.PI) / 4),
    ]
    for (let i = 0; i < 8; i++) {
      face(
        [p(i, y), p(i + 1, y), p(i + 1, h), p(i, h)],
        color,
        0.88 + 0.146 * Math.cos(((i + 1) * Math.PI) / 4),
      )
      face([p(i, h), p(i + 1, h), [0, h, 0]], color, 1.05)
    }
  }
  drum(101.93, 108.91, 3.16, brick)
  drum(108.91, 109.31, 3.3, bronze)
  drum(109.31, 113.18, 1.87, buff)
  drum(113.18, 113.79, 1.99, shade)
  // Broken metallic reflections on the stepped silver finial.
  for (let i = 0; i < 4; i++) drum(113.79 + i, 114.79 + i, 1.22 - i * 0.27, i % 2 ? 0xc7c2af : 0xe3ddc9)
  box(0, 0.24, -0.12, 0.12, 117.75, 118.32, cream)
}

function tower(batch, x) {
  const f = frame(batch, x, -23.3)
  f.box(0, 15, -7.5, 7.5, floor(18) - 0.2, floor(28), brick)
  // Cross-shaped setback at floor 28.
  f.box(0, 15.7, -4.6, 4.6, floor(28) - 0.08, floor(29), brick)
  f.box(0, 9.13, -7.85, 7.85, floor(28) - 0.1, floor(29) + 0.01, buff)
  f.box(0, 10.4, -5.2, 5.2, floor(29) - 0.23, 102.14, brick)
  pinnacle(f)
  for (let side = 0; side < 4; side++) {
    const m = frame(batch, x, -23.3, side)
    shoulder(m, side, x < 0 ? 4 : 17)
    const { box, panel, face } = m
    panel(0, 0.72, 2.99, 103.61, 107.82, bronze)
    for (const y of [104.51, 105.59, 106.67]) box(0, 1.4, 2.84, 3.5, y, y + 0.22, stone)
    panel(0, 0.52, 1.78, 109.4, 112.64, iron)
    for (const s of sides) {
      const wing = (x, y, d) => [s * x, y, d]
      face([wing(0.92, 109.24, 1.6), wing(0.92, 109.24, 2.32), wing(0.92, 111.32, 1.6)], stone)
      face(
        [
          wing(0.92, 109.24, 2.32),
          wing(0.51, 109.24, 2.32),
          wing(0.51, 111.32, 1.6),
          wing(0.92, 111.32, 1.6),
        ],
        buff,
      )
      face([wing(0.51, 109.24, 1.6), wing(0.51, 109.24, 2.32), wing(0.51, 111.32, 1.6)], shade)
    }
  }
}

export function eldorado() {
  const batch = new Batch()
  const m = frame(batch)
  base(m)
  frontage(m)
  for (const s of sides) tower(batch, s * 15.5)
  return batch.pack()
}
