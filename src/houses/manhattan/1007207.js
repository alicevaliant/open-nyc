import { TILE } from '../../geo.js'
import { wallPlan } from '../../facades.js'
import { rowFrame } from '../../row-frame.js'
import { panel } from '../../kit/panel.js'
import { corniceBands } from '../../kit/cornice.js'
import { dividedLight } from '../../kit/windows.js'
import { bars } from '../../kit/bars.js'

const brick = 0xa15848, trim = 0xbd8471, reveal = 0x543a35, iron = 0x713831
const openings = [[0.65, 1.77], [2.24, 2.96], [3.41, 4.12], [4.57, 5.27], [5.73, 6.94]]

// Keep the generated three-bay mixed-use shop, including its reversed bay axis,
// on the original wall plane. The photo reading starts above it.
function shop(m, [a, b]) {
  const { left, bays, code } = wallPlan(7.533, 24, 1, 8, 5, 1888, 'loft', 'mixed')
  const corner = ([x, z], y, bay) => m.vertex(x * TILE / 4096, y, z * TILE / 4096,
    0xb37860, 2.669 + (y + 2) * 0.223 / 26, code, bay)
  m.quad(corner(b, -2, left), corner(a, -2, left + bays),
    corner(a, 3.62, left + bays), corner(b, 3.62, left))
}

function loft(f, bottom, patterned) {
  const { box } = f
  const top = bottom + 2.14
  panel(f, 0, top - 0.28, f.length, top + 0.25, 0.017, trim)
  for (const [i, [l, r]] of openings.entries()) {
    // Deep square lintels and bronze-colored recessed frames.
    panel(f, l - 0.035, bottom, r + 0.035, top + 0.075, 0.022, reveal)
    dividedLight(f, l + 0.055, bottom + 0.035, r - 0.045, top - 0.065,
      0.033, [0x58727a, 0x607c81, 0x506266, 0x789198, 0x445c64][i], {
        trim: 0x493e38, bars: [{ columns: 1, z: 0.046, half: 0.029 },
          { rows: 1, z: 0.049, half: 0.035 }],
      })
    box(l - 0.09, top + 0.025, 0.02, r + 0.09, top + 0.12, 0.105, 0x98675b)
    box(l - 0.025, bottom, 0.025, l + 0.02, top, 0.083, 0x7a5148)
  }
  box(0.5, bottom - 0.09, 0, 7.03, bottom, 0.145, trim)
  if (!patterned) return
  // The checker panel has two short fields flanking a continuous center field.
  for (const [l, r, n] of [[0.73, 1.74, 10], [2.2, 5.34, 30], [5.78, 6.89, 10]]) {
    panel(f, l - 0.06, top + 0.34, r + 0.06, top + 0.97, 0.026, 0x854839)
    panel(f, l, top + 0.41, r, top + 0.89, 0.03, 0x63332d)
    const dx = (r - l) / n
    for (let j = 0; j < 5; j++) {
      const h = top + 0.41 + 0.096 * j
      for (let k = j % 2; k < n; k += 2) {
        const x = l + k * dx
        box(x, h, 0.029, x + dx, h + 0.096, 0.094, 0xb66b53)
      }
    }
  }
}

function escape(f, y, flight) {
  const { box, face } = f
  // Slatted deck, with a stair well behind the outer guard.
  for (const z of [0.1, 0.94]) box(2.93, y - 0.11, z, 7.03, y, z + 0.045, iron)
  const halfSlat = 0.028
  bars(f, { x: 2.93 + halfSlat, count: 34, pitch: 0.12 }, (_, center) => {
    const left = center - halfSlat
    const depth = y > 6 && left > 4.73 && left < 5.97 ? 0.25 : 0.96
    return [[halfSlat, y - 0.04, y, 0.08, depth, iron]]
  })
  for (const x of [2.93, 4.08, 6.95]) {
    box(x, y - 0.16, 0, x + 0.055, y - 0.08, 1, iron)
    face([[x, y - 0.62, 0], [x, y - 0.55, 0], [x, y - 0.12, 0.94], [x, y - 0.18, 0.94]], iron)
  }
  for (const h of [y + 0.08, y + 1]) {
    box(2.93, h, 0.94, 7.03, h + 0.045, 0.99, 0x985049)
    for (const x of [2.93, 6.99]) box(x, h, 0, x + 0.04, h + 0.045, 0.94, iron)
  }
  for (let i = 0; i <= 26; i++) {
    const x = 2.93 + 0.156 * i
    box(x, y, 0.95, x + (i % 4 ? 0.019 : 0.046), y + 1, 0.978, iron)
  }
  if (!flight) return
  for (const z of [0.29, 0.87]) {
    for (const h of [y, y + 0.72]) {
      const t = h === y ? 0.11 : 0.027
      face([[4.22, h, z], [4.22 + t, h, z], [5.94 + t, h + 3.4, z], [5.94, h + 3.4, z]], iron)
    }
    for (const i of [0, 1]) box(4.22 + 1.72 * i, y + i * 3.4, z, 4.25 + 1.72 * i, y + i * 3.4 + 0.73, z + 0.023, iron)
  }
  for (let i = 1; i < 17; i++) {
    const x = 4.22 + i * 1.72 / 17
    box(x - 0.035, y + i * 0.2 - 0.033, 0.28, x + 0.136, y + i * 0.2, 0.89, iron)
  }
}

export function draw(m, spec) {
  const [a, b] = spec.ring
  const f = rowFrame(m, a, b, -0.68)
  const { face, length: w, box } = f
  shop(m, spec.ring)
  panel(f, 0, 4.3, w, 20.02, 0, brick)
  // Follow the slight skew of both mapped party walls.
  const edge = (x, d, h) => [x + 0.081581 * d / 27.492917, h, -d]
  for (const [start, end, height] of [[0, 0.62, 20.02], [0.62, 6.25, 18.72],
    [6.25, 18.7, 23], [18.7, 27.492917, 18.73]]) {
    const strip = (d, h) => [edge(0, d, h), edge(w, d, h)]
    face([...strip(start, height), ...strip(end, height).reverse()], 0x786f66, 5)
    for (const x of [0, w]) face([edge(x, start, -1.32), edge(x, end, -1.32),
      edge(x, end, height), edge(x, start, height)], 0x865648)
  }
  for (const [d, low, high] of [[0.62, 18.72, 20.02], [6.25, 18.72, 23],
    [18.7, 18.73, 23], [27.492917, -1.32, 18.73]]) {
    face([edge(0, d, low), edge(w, d, low), edge(w, d, high), edge(0, d, high)], 0x986d60)
  }
  box(1, 23, -13.8, 4.6, 25.4, -10.3, 0x8e8177)
  corniceBands(f, 0, w, 4.3, [[4.39, 0, 0.09, reveal], [4.87, 0, 0.074, trim], [4.93, 0, 0.125, 0xd19e89]])
  for (const x of [1.2, 2.6, 3.77, 4.92, 6.37]) {
    const t = x === 3.77 ? 0.24 : 0.15
    box(x - t, 4.63 - t, 0.074, x + t, 4.63 + t, 0.12, reveal)
    face([[x - t, 4.63, 0.123], [x, 4.63 + t, 0.123], [x + t, 4.63, 0.123], [x, 4.63 - t, 0.123]], trim)
  }
  for (let i = 0; i < 4; i++) {
    loft(f, 4.96 + 3.4 * i, i === 0)
    escape(f, 4.92 + 3.4 * i, i < 3)
  }
  for (const x of [2.96, 3.52]) box(x, 4.31, 1, x + 0.034, 10.03, 1.04, iron)
  for (let i = 0; i < 17; i++) box(2.98, 4.39 + i * 0.34, 1.01, 3.54, 4.42 + i * 0.34, 1.04, iron)
}
