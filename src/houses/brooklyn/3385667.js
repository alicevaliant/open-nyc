import { lettering } from '../../lettering.js'
import earcut from 'earcut'
import { rowFrame } from '../../row-frame.js'
import { bars } from '../../kit/bars.js'
import { panel } from '../../kit/panel.js'
import { rectReveal, sashFrame } from '../../kit/sash.js'
import { dividedLight } from '../../kit/windows.js'

// Local x increases west along Avenue X. Depth in plan is positive into the lot.
const brick = 0xa95644, wing = 0xb46449, roof = 0x764138, cap = 0xaaa49c

function shell({ face, box }) {
  // Split the plan where the low east wing abuts the taller roof.
  const plan = [
    [0, 0], [102.923, 0], [103.061, 19.65], [54.543, 19.447], [54.531, 16.246],
    [47.234, 16.402], [47.246, 19.602], [10.634, 19.482], [10.604, 28.636],
    [5.547, 28.462], [5.206, 23.023], [0.215, 23.298], [0.543, 25.537],
    [-18.211, 25.543], [-18.503, -1.403], [-0.197, -1.343],
  ]
  const point = ([x, d], y) => [x, y, -d]
  const wall = (a, b, y, h, tint) => face([point(a, y), point(b, y), point(b, h), point(a, h)], tint)
  function flat(path, height, tint) {
    const ids = earcut(path.flat())
    for (let i = 0; i < ids.length; i += 3)
      face(ids.slice(i, i + 3).map((id) => point(path[id], height)), tint, 5)
  }
  const left = [-5.75, 0], rear = [-5.75, 19.48], split = [0.22, 19.48]
  const parts = [
    [[left, ...plan.slice(0, 8), rear], 12.28, brick],
    [[split, ...plan.slice(11), plan[0], left, rear], 8.37, wing],
    [[split, ...plan.slice(7, 12)], 5.27, wing],
  ]
  for (const [path, height, tint] of parts) {
    for (let i = height === 12.28 ? 2 : 0; i < path.length; i++)
      wall(path[i], path[(i + 1) % path.length], -1.32, height, tint)
    flat(path, height, roof)
  }

  // Two hips separated by a near-vertical rise. Stop the back skirt at the notch.
  function band(outer, inner, tint, kind) {
    for (let i = 0; i < 4; i++) {
      const j = (i + 1) % 4
      const strip = (a, b, c, d) => face(c[0] === d[0] && c[2] === d[2] ? [a, b, c] : [a, b, c, d], tint, kind, [1, 0.86, 0.8, 0.91][i])
      if (i !== 2) strip(outer[i], outer[j], inner[j], inner[i])
      else for (const [l, r] of [[outer[3][0], 47.22], [54.54, outer[2][0]]]) {
        const at = (row, x) => [Math.min(row[2][0], Math.max(row[3][0], x)), row[2][1], row[2][2]]
        strip(at(outer, r), at(outer, l), at(inner, l), at(inner, r))
      }
    }
  }
  const rim = (l, r, d, back, h) => [[l, h, -d], [r, h, -d], [r, h, -back], [l, h, -back]]
  const lip = rim(-3.45, 100.15, 2.1, 16.75, 12.87)
  const high = rim(-3.45, 100.15, 2.1, 16.75, 14.62)
  band(rim(-5.75, 102.92, 0, 19.48, 12.28), lip, roof, 5)
  band(lip, high, brick, 0)
  band(high, rim(3.88, 92.82, 9.425, 9.425, 16.67), roof, 5)

  // The central roof breaks into a high perimeter, a lower well with two pairs
  // of raised strips, and a taller block turning around the rear cutout.
  box(27.3, 11, -19.35, 44.6, 15.81, -6.1, brick)
  for (const x of [27.3, 43.95]) box(x, 15.8, -18.7, x + 0.65, 19.18, -6.7, wing)
  for (const z of [-19.35, -6.7]) {
    box(27.3, 15.8, z, 44.6, 19.18, z + 0.62, wing)
    box(27.22, 19.18, z - 0.1, 44.68, 19.28, z + 0.72, cap)
  }
  for (const z of [-16.3, -11.1]) for (const x of [29.2, 37.1])
    box(x, 15.8, z, x + 5.1, 18, z + 2, roof)
  box(43.5, 11, -16.24, 54.6, 20.06, -8.97, brick)
  box(43.5, 11, -19.47, 47.23, 20.06, -16.24, brick)
  box(43.6, 20, -11.8, 44.7, 21.96, -9.9, wing)
}

export function draw(batch, { ring }) {
  const f = rowFrame(batch, ring[0], ring[1], -0.68)
  shell(f)
  front(f)
}

const frame = 0x416060, shade = 0x68352e, red = 0xb84839, pale = 0xd4d7cc
const teal = 0x598986, tile = 0x81a49e

// Raised frame with a return down to the glass. The sill runs below both jambs.
function surround(f, l, r, y, d) {
  const t = y + 1.5
  rectReveal(f, l - 0.06, y - 0.06, r + 0.06, t + 0.06, { from: d, to: d + 0.1, color: frame })
  rectReveal(f, l, y, r, t, { from: d + 0.1, to: d + 0.04, color: frame })
  sashFrame(f, l - 0.06, y - 0.06, r + 0.06, t + 0.06, {
    stiles: [0.06, d + 0.1, teal], rails: [0.06, d + 0.1, teal], at: [y - 0.06, t], inset: 0.06,
  })
  f.box(l - 0.07, y - 0.1, d, r + 0.07, y - 0.06, d + 0.14, 0x8d998e)
}

function lights(f, l, r, y, count) {
  surround(f, l, r, y, 0)
  dividedLight(f, l, y, r, y + 1.5, 0.04, 0x213542, {
    trim: teal, edges: false,
    bars: [{ columns: count, z: 0.09, half: 0.06 }, { rows: 2, z: 0.07, half: 0.022 }],
  })
}

function gallery(f, y, d) {
  // The rails stop at the broad, undivided fields behind the round columns.
  const jamb = 57.55
  surround(f, 44.83, jamb, y, d)
  panel(f, 44.83, y, 45.85, y + 1.5, d + 0.04, 0x844740)
  for (const [l, r] of [[48.7, 49.8], [53.5, 54.67]]) panel(f, l, y, r, y + 1.5, d + 0.04, 0xb49e9b)
  for (const [l, r, n] of [[45.85, 48.7, 3], [49.8, 53.5, 4], [54.67, jamb, 3]]) {
    panel(f, l, y, r, y + 1.5, d + 0.04, 0x213542, 9.375)
    panel(f, l, y + 0.728, r, y + 0.772, d + 0.07, teal)
    bars(f, { x: l, count: r === jamb ? n : n + 1, span: r - l, divisions: n }, [
      [0.065, y, y + 1.5, d + 0.035, d + 0.1, teal],
    ])
  }
}

function flank(f, l, r, x) {
  const end = x + 0.74
  panel(f, l, -1.32, x, 12.28, 0, brick)
  panel(f, end, -1.32, r, 12.28, 0, brick)
  panel(f, x, -1.32, end, 0, 0, brick)
  panel(f, x, 10.62, end, 12.28, 0, brick)
  rectReveal(f, x, 0, end, 10.62, { to: -0.15, color: wing, light: [1, 0.68, 0.55, 1] })
  panel(f, x, 0, end, 10.62, -0.15, 0x803d36)
  for (const y of [10.36, 10.47, 10.58]) f.box(x, y, -0.15, end, y + 0.04, -0.09, shade)
  f.box(x + 0.18, 8.86, -0.15, x + 0.56, 9.04, 0.55, pale)
  panel(f, x + 0.23, 11.05, x + 0.51, 11.42, 0.02, frame)
}

function front(f) {
  const { box, face } = f
  const l = 44.7, r = 58.35, h = 10.42, d = -1.86
  flank(f, -5.75, l, 43.48)
  flank(f, r, f.length, 58.74)
  // Only the right slot shows a small fitting above the ledge.
  box(59, 9.7, -0.15, 59.22, 9.9, 0.04, cap)
  box(59.04, 9.74, 0.04, 59.18, 9.86, 0.15, pale)
  panel(f, l, h, r, 12.28, 0, brick)
  // The upper gallery spans the opening. Below the coping only the doorway
  // stays back: the ground-floor lights sit just outside the canopy returns.
  panel(f, l, 4.6, r, h, d, 0x883b32)
  panel(f, 48.75, -1.32, 54.58, 3.57, d, 0x883b32)
  for (const x of [l, r]) face([[x, 4.6, 0], [x, 4.6, d], [x, h, d], [x, h, 0]], brick)
  for (const x of [48.75, 54.58]) face([[x, 0, 0], [x, 0, d], [x, 3.57, d], [x, 3.57, 0]], shade)
  for (const [a, b] of [[l, 48.75], [54.58, r]]) {
    panel(f, a, -1.32, b, 4.6, 0, brick)
    face([[a, 4.6, 0], [b, 4.6, 0], [b, 4.6, d], [a, 4.6, d]], roof)
    box(a, 4.6, -0.22, b, 5.08, 0.04, brick)
    box(a, 5.08, -0.25, b, 5.23, 0.08, 0x854234)
  }
  face([[l, h, 0], [r, h, 0], [r, h, d], [l, h, d]], shade)
  box(-5.75, 11.88, 0, f.length, 12.02, 0.1, shade)
  box(-5.75, 12.01, -0.15, f.length, 12.46, 0.2, 0x963d34)

  // The flanking runs beyond the tree and crop repeat the visible sash pitch.
  for (const [a, b, n] of [[1, 9.3, 10], [10.4, 18.7, 10], [19.8, 28.1, 10],
    [29.2, 35.55, 8], [36.6, 43.14, 8], [60, 66.55, 8], [67.6, 74.15, 8],
    [75.2, 83.5, 10], [84.55, 92.85, 10], [93.9, 102.2, 10]]) {
    for (const y of [1.26, 5.11, 8.71]) lights(f, a, b, y, n)
    for (let j = 0; j < 5; j++) box(a, 10.36 + j * 0.13, 0, b, 10.43 + j * 0.13, 0.11, shade)
  }
  for (const y of [5.11, 8.71]) gallery(f, y, d)
  for (const x of [45.1, 54.8]) lights(f, x, x + 3.4, 1.26, 4)
  panel(f, 49.42, 0, 53.63, 3.05, d + 0.02, frame)
  for (const x of [49.48, 50.51, 51.54, 52.57]) {
    panel(f, x, 0.12, x + 0.98, 2.38, d + 0.04, 0x213135, 9.375)
    panel(f, x, 2.45, x + 0.98, 2.99, d + 0.04, 0x29343b, 9.375)
    box(x, 1, d + 0.02, x + 0.98, 1.07, d + 0.12, cap)
  }
  // Two exposed round uprights rather than a filled wall below the lintel.
  for (const x of [49.16, 54.03]) {
    const point = (i, y) => [x + 0.32 * Math.cos(i * Math.PI / 8), y, -0.42 + 0.32 * Math.sin(i * Math.PI / 8)]
    for (let i = 0; i < 16; i++)
      face([point(i, 0), point(i + 1, 0), point(i + 1, h), point(i, h)], red, 0, 0.92 + 0.14 * Math.cos(i * Math.PI / 8))
  }
  // Round plaques flanking the two civic inscriptions; no conjectural seal art.
  for (const x of [46.24, 56.82]) for (const [radius, z, tint] of [[0.61, 0.045, shade], [0.56, 0.095, pale], [0.51, 0.12, 0x747d80]]) {
    const point = (i) => [x + radius * Math.cos(i * Math.PI / 12), 11.29 + radius * Math.sin(i * Math.PI / 12), z]
    for (let i = 0; i < 24; i++) face([[x, 11.29, z], point(i), point(i + 1)], tint)
  }
  lettering(f, 'P.S. 721 BROOKLYN', 51.55, 11.29, 0.09, 7.42, 0.44, 0xfff7e4, 1.2, 0)
  lettering(f, 'OCCUPATIONAL TRAINING CENTER', 51.55, 10.84, 0.09, 7.42, 0.29, 0xfff7e4, 1.16, 0)
  for (const x of [48.79, 53.9]) {
    box(x, -0.35, 3.64, x + 0.64, 3.47, 4.25, wing)
    box(x - 0.03, 3.47, 3.61, x + 0.67, 3.57, 4.28, tile)
    box(x + 0.24, 3.14, 4.25, x + 0.4, 3.32, 4.27, frame)
  }
  box(48.75, 3.57, d, 54.58, 4.6, 4.26, brick)
  box(48.75, 4.6, 3.95, 54.58, 5.2, 4.26, brick)
  for (const x of [48.75, 54.26]) box(x, 4.6, d, x + 0.32, 5.2, 3.95, brick)
  for (const [y, t, tint] of [[4.06, 4.24, tile], [4.65, 4.72, shade], [5.08, 5.23, 0x854234]]) {
    box(48.72, y, 4.24, 54.61, t, 4.3, tint)
    for (const x of [48.72, 54.56]) box(x, y, 0, x + 0.05, t, 4.24, tint)
  }
  // Red screen on the high perimeter; pale vertical dividers visible above the eave.
  panel(f, 27.3, 16, 44.6, 19.17, -6.04, red)
  for (let i = 0; i <= 7; i++) {
    const x = 27.36 + i * 2.44
    box(x, 15.9, -6.12, x + 0.12, 19.2, -5.94, pale)
  }
}
