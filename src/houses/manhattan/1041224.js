import { TILE } from '../../geo.js'
import { rowFrame } from '../../row-frame.js'
import { panel } from '../../kit/panel.js'
import { dividedLight } from '../../kit/windows.js'
import { corniceBands } from '../../kit/cornice.js'
import { archHead } from '../../kit/arches.js'
import { roofCap } from '../../kit/roofs.js'

const stone = 0xd3c6b3, trim = 0xeddfc9, returnStone = 0xab9d8c, joint = 0x857568
const sash = 0x29292a, pane = 0x435461, slate = 0x645e58

// An elongated octagon, with a dark bevel between the sash and the outer lip.
function attic(f, x) {
  const path = [[-0.41, -0.56], [0.41, -0.56], [0.66, -0.29], [0.66, 0.29], [0.41, 0.56], [-0.41, 0.56], [-0.66, 0.29], [-0.66, -0.29]]
  function p(i, scale, d) {
    const [u, v] = path[i % 8]
    return [x + u * scale, 16.6 + v * scale, d]
  }
  for (let i = 0; i < 8; i++) {
    f.face([p(i, 1, 0.057), p(i + 1, 1, 0.057), [x, 16.6, 0.057]], pane, 9.375)
    for (const [a, b, c, d, color] of [[1, 0.057, 1.1, 0.095, sash], [1.1, 0.095, 1.22, 0.18, joint],
      [1.22, 0.18, 1.4, 0.18, trim], [1.4, 0.18, 1.4, 0, returnStone]]) {
      f.face([p(i, a, b), p(i, c, d), p(i + 1, c, d), p(i + 1, a, b)], color)
    }
  }
  for (const dx of [-0.32, 0, 0.32]) panel(f, x + dx - 0.025, 16.04, x + dx + 0.025, 17.16, 0.081, sash)
}

function light(f, x, y, h, r, tall = false) {
  const l = x - r, b = x + r
  panel(f, l - 0.18, y - 0.09, b + 0.18, h + 0.18, 0.027, returnStone)
  panel(f, l - 0.09, y, b + 0.09, h + 0.08, 0.04, sash)
  dividedLight(f, l, y, b, h, 0.058, pane, { trim: sash, edges: false, bars: [
    {columns: 4, z: 0.084, half: i => i === 2 ? 0.033 : 0.015},
    {rows: tall ? 6 : 4, z: 0.094, half: i => i === (tall ? 3 : 2) ? 0.046 : 0.016},
  ] })
  for (const a of [l - 0.19, b + 0.07]) panel(f, a, y, a + 0.12, h + 0.13, 0.116, trim)
  f.box(l - 0.22, y - 0.09, -0.02, b + 0.22, y, 0.18, trim)
  if (!tall) return
  corniceBands(f, l - 0.33, b + 0.33, h + 0.08, [[h + 0.43, 0, 0.15, stone], [h + 0.53, 0, 0.21, joint],
    [h + 0.61, 0, 0.26, trim], [h + 0.72, 0, 0.36, stone]])
  f.box(l - 0.14, y + 0.72, 0.19, b + 0.14, y + 0.79, 0.31, sash)
  for (let j = 0; j <= 10; j++) {
    const a = l - 0.09 + (2 * r + 0.18) * j / 10
    panel(f, a - 0.022, y, a + 0.022, y + 0.74, 0.25, sash)
  }
}

function arch(f, x, door) {
  const r = door ? 0.85 : 0.71, y = door ? 0.07 : 1.77, spring = 3.46
  panel(f, x - r - 0.13, y - 0.08, x + r + 0.13, spring, 0.051, returnStone)
  panel(f, x - r, y, x + r, spring, 0.067, door ? 0x322821 : pane, door ? 0 : 9.375)
  archHead(f, {x, spring, radius: r, rise: 0.83, segments: 12}, ({fan, band}) => {
    fan(0.067, door ? sash : pane, door ? 0 : 9.375)
    band(0, 0.067, 0.08, 0.14, sash)
    band(0.08, 0.14, 0.2, 0.16, trim)
    band(0.2, 0.16, 0.28, 0.055, returnStone)
  })
  for (const a of [x - r - 0.19, x + r + 0.08]) f.box(a, y, -0.02, a + 0.11, spring, 0.152, trim)
  for (let i = -3; i <= 3; i++) {
    const a = x + i * r / 4
    panel(f, a - 0.023, y, a + 0.023, spring + 0.83 * Math.sqrt(1 - (i / 4) ** 2), 0.105, sash)
  }
  panel(f, x - r, spring - 0.047, x + r, spring + 0.045, 0.112, sash)
  panel(f, x - r, y + 0.6, x + r, y + 0.64, 0.111, sash)
  f.face([[x - 0.13, 4.37, 0.19], [x + 0.13, 4.37, 0.19], [x + 0.27, 5.02, 0.19], [x - 0.27, 5.02, 0.19]], trim)
  if (door) {
    f.box(x - 1, 0.01, 0, x + 1, 0.12, 0.32, stone)
    for (const s of [-1, 1]) {
      const a = x + s * 1.28
      f.box(a - 0.075, 2.28, 0.05, a + 0.075, 2.79, 0.3, sash)
      panel(f, a - 0.053, 2.34, a + 0.053, 2.72, 0.316, 0xf7dfb6)
    }
  } else f.box(x - r - 0.12, y - 0.09, 0, x + r + 0.12, y, 0.155, stone)
}

function street(f, front) {
  const w = f.length, end = front ? 11.28 : w
  for (let j = 0; j < 10; j++) panel(f, 0, 0.84 + 0.425 * j, w, 0.866 + 0.425 * j, 0.017, joint)
  for (let j = 1; j < 19; j++) panel(f, 0, 6 + 0.64 * j, w, 6.014 + 0.64 * j, 0.012, returnStone)
  corniceBands(f, 0, w, 0.02, [[0.69, 0, 0.08, returnStone], [0.84, 0, 0.135, trim]])
  corniceBands(f, 0, w, 5.05, [[5.16, 0, 0.14, joint], [5.57, 0, 0.12, stone],
    [5.68, 0, 0.21, returnStone], [5.83, 0, 0.26, trim]])
  for (let x = 0.31;x < w - 0.15;x += 0.66) {
    panel(f, x - 0.14, 5.21, x + 0.14, 5.45, 0.14, returnStone)
    panel(f, x - 0.095, 5.24, x + 0.095, 5.49, 0.165, trim)
  }
  corniceBands(f, 0, w, 15.23, [[15.32, 0, 0.12, returnStone], [15.43, 0, 0.16, trim]])
  corniceBands(f, -0.22, end + 0.22, 17.92, [[18.08, -0.02, 0.16, trim], [18.54, -0.02, 0.26, joint],
    [18.64, -0.02, 0.45, returnStone], [18.78, -0.02, 0.51, trim]])
  for (let x = 0.21;x < end;x += 0.36) {
    panel(f, x - 0.095, 18.15, x + 0.095, 18.52, 0.39, stone)
    panel(f, x - 0.06, 18.82, x + 0.06, 19.63, 0.026, trim)
  }
  f.box(0, 19.59, -0.29, end, 19.74, 0.1, trim)
  if (front) corniceBands(f, end, w, 18.03, [[18.22, 0, 0.19, returnStone], [18.34, 0, 0.28, trim]])
  const bays = front ? [1.91, 5.57, 9.18, 13, 15.67] : [2.28, 6.1, 9.93, 14.25, 18.3, 22.1, 25.95]
  for (const [i, axis] of bays.entries()) {
    const x = front ? axis : w - axis
    arch(f, x, front && i === 2)
    if (front && i>2) {
      for (const y of [5.86, 8.59, 11.73, 15.12]) light(f, x, y, y + 2.08, 0.56)
    } else {
      light(f, x, 5.9, 9.62, 0.73, true)
      light(f, x, 12.18, 14.36, 0.61)
      attic(f, x)
    }
  }
  const posts = front ? [0.24, 3.74, 7.38, 11.04] : [0.24, 4, 7.76, 11.7, 15.8, 19.7, 23.8, w - 0.24]
  for (const x of posts) f.box(x - 0.24, 18.76, -0.26, x + 0.24, 19.66, 0.07, stone)
}

export function draw(batch, spec) {
  const {ring} = spec, [a, b] = ring, unit = TILE / 4096
  const front = rowFrame(batch, a, b, -0.68), side = rowFrame(batch, ring.at(-1), a, -0.68)
  const u = (b[0] - a[0]) * unit / front.length, v = (b[1] - a[1]) * unit / front.length
  const plan = ring.map(([x, z]) => [(u * (x - a[0]) + v * (z - a[1])) * unit, (u * (z - a[1]) - v * (x - a[0])) * unit])
  const rim = roofCap(front, plan, 18.78, slate)
  for (let i = 0; i < rim.length; i++) {
    const p = rim[i], q = rim[(i + 1)%rim.length]
    front.face([[p[0], -1.32, p[2]], [q[0], -1.32, q[2]], q, p], stone)
  }
  // Approximate the high central returns without raising the photographed cornice.
  const base = [[0.5, -0.5], [17.2, -0.5], [17.2, -27], [0.5, -27]]
  const crown = roofCap(front, [[6, -6], [11.7, -6], [11.7, -21], [6, -21]], 24.39, slate)
  for (let i = 0; i < 4; i++) {
    const j = (i + 1)%4
    front.face([[base[i][0], 18.78, base[i][1]], [base[j][0], 18.78, base[j][1]], crown[j], crown[i]], slate, 5)
  }
  for (const z of [4.3, 10.94, 21.93]) {
    front.box(0.84, 18.78, -z - 0.31, 2.16, 22.92, -z + 0.31, stone)
    front.box(0.76, 22.92, -z - 0.39, 2.24, 23.12, -z + 0.39, trim)
  }
  street(front, true)
  street(side, false)
}
