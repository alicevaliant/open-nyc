import earcut from 'earcut'
import { bars } from '../../kit/bars.js'
import { panel } from '../../kit/panel.js'
import { rectReveal, sashFrame } from '../../kit/sash.js'
import { TILE } from '../../geo.js'
import { rowFrame } from '../../row-frame.js'

const grade = -0.68
const limestone = 0x9e8069, pale = 0xb1957c, joint = 0x705b4b, umber = 0x826955
const clay = 0xae765d, bronze = 0x413835, iron = 0x302d2d

// The long outer L, facing the square and most of Park Avenue, is a separate
// extrusion. This part reaches the street only at the north end of the avenue face.
function shoulder(batch, ring, roof) {
  const corners = ring.map(([x, z]) =>
    batch.vertex(x * TILE / 4096, grade + roof, z * TILE / 4096, 0x786f67, 1, 5))
  for (const i of earcut(ring.flat())) batch.indices.push(corners[i])
  for (let i = 1; i < ring.length; i++) {
    const side = rowFrame(batch, ring[i], ring[(i + 1) % ring.length], grade)
    const w = side.length
    side.face([[0,-1,0],[w,-1,0],[w,roof,0],[0,roof,0]], 0xb49a82, 0, 0.86)
  }
}

function endBay(f, { roof, rows }) {
  const w = f.length
  const band = (y, h, depth, tint) => f.box(0, y, -0.02, w, h, depth, tint)
  // The last pier extends to the seam with the generated part, not another light.
  const l = 1.62, r = 6.77
  const lining = { to: -0.26, color: joint, light: [1, 0.8, 0.55, 0.73] }
  function lowerScreen(h) {
    const z = -0.34
    panel(f, l, 0, r, h, z, 0x293039, 9.375)
    rectReveal(f, l, 0, r, h, { ...lining, to: z })
    for (let i = 0; i <= 4; i++) {
      const x = l + (r - l) * i / 4
      f.box(x - 0.071, 0, z, x + 0.071, h, z + 0.08, bronze)
    }
    for (const v of [0.04, h * 0.72, h - 0.05])
      f.box(l, v - 0.035, z, r, v + 0.035, z + 0.05, iron)
    f.box(l - 0.065, -0.1, z, r + 0.065, 0, 0.08, umber)
    f.box(l, h, z, r, h + 0.08, 0.01, bronze)
    f.box(l, 0, z, r, 0.32, -0.23, bronze)
    f.box(l, 2.85, z, r, 3.03, -0.16, bronze)
  }

  // Three distinct head shadows on the avenue. Use the clearer south face
  // for the width of the uprights and the change of material at the base.
  const post = 0.35, pitch = (r - l + post) / 3
  function triplet(y, h) {
    const base = y < 9
    const glass = base ? 0x293039 : y > 35 ? 0x576b78 : 0x354458
    for (let i = 0; i < 3; i++) {
      const a = l + i * pitch, b = a + pitch - post
      panel(f, a, y, b, h, lining.to, glass, 9.375)
      rectReveal(f, a, y, b, h, lining)
      sashFrame(f, a, y, b, h, {
        stiles: [0.06, -0.235, bronze],
        rails: [0.08, -0.225, iron], at: [y, h - 0.08],
      })
      const mid = (y + h) / 2
      f.box(a, mid - 0.05, lining.to, b, mid + 0.05, -0.18, iron)
    }
    bars(f, { x: l - post / 2, first: 1, pitch, count: 2 }, [
      [post / 2, y, h, 0, base ? 0.025 : 0.078, base ? bronze : limestone],
    ])
    f.box(l, y - 0.12, 0, r, y, 0.145, base ? bronze : limestone)
    f.box(l, h, 0, r, h + 0.1, 0.08, umber)
  }
  panel(f, 0, -1, w, 0, 0, umber)
  let bottom = 0
  for (const [y,h] of [[0,4.1], ...rows]) {
    const stone = y > 59 ? clay : joint
    if (y > bottom) panel(f, 0, bottom, w, y, 0, stone)
    panel(f, 0, y, l, h, 0, stone)
    panel(f, r, y, w, h, 0, stone)
    if (y) triplet(y, h)
    else lowerScreen(h)
    bottom = h
  }
  panel(f, 0, bottom, w, roof, 0, joint)
  // Ashlar piers, recessed third-storey panels and ruled spandrels.
  for (const [a,b] of [[0,l],[r,w]]) {
    for (let i = 0; i < 17; i++)
      f.box(a, i * 0.54, 0, b, i * 0.54 + 0.495, 0.11, limestone)
    f.box(a, 0, 0, b, 0.34, 0.19, umber)
    f.box(a, 9.48, 0, b, 12.92, 0.11, pale)
    panel(f, a + 0.17, 9.9, b - 0.17, 12.43, 0.115, joint)
    panel(f, a + 0.23, 10, b - 0.23, 12.35, 0.122, limestone)
    f.box(a, 13.42, 0, b, 59.22, 0.078, pale)
    for (let i = 0; i < 60; i++)
      panel(f, a, 13.5 + i * 0.76, b, 13.53 + i * 0.76, 0.086, limestone)
    for (const x of [a + 0.12, b - 0.16]) {
      panel(f, x, 13.45, x + 0.045, 59.2, 0.09, limestone)
      f.box(x, 59.64, 0, x + 0.045, 67.1, 0.08, pale)
    }
  }
  for (const [i,[,h]] of rows.entries()) {
    if (i < 2 || i > 11) continue
    const y = rows[i + 1][0]
    panel(f, l, h + 0.11, r, y - 0.18, 0.012, joint)
    for (let j = 0; j < 6; j++) {
      const x = l + (r - l) * j / 6
      panel(f, x + 0.026, h + 0.16, x + (r - l) / 6 - 0.026, y - 0.23, 0.04, limestone)
    }
  }
  for (const y of [4.48, 9.2, 13.22, 59.4]) {
    band(y - 0.15, y, 0.2, joint)
    band(y, y + 0.15, 0.32, pale)
  }
  // Four blocks below the third-floor sill, in line with the openings' edges.
  bars(f, { x: l - post / 2, pitch, count: 4 }, [
    [0.13, 8.83, 9.05, 0, 0.22, umber],
    [0.17, 9.05, 9.2, 0.2, 0.31, limestone],
  ])
  band(67.1, 67.36, 0.19, pale)
  band(67.36, 68.48, 0.12, umber)
  band(68.48, 68.7, 0.35, joint)
  for (let i = 0; i < 13; i++) {
    const x = (i + 0.5) * w / 13
    f.box(x - 0.12, 67.7, 0.12, x + 0.12, 68.28, 0.17, limestone)
    f.box(x - 0.14, 68.7, 0, x + 0.14, 69.38, 0.63, umber)
  }
  band(69.38, 69.72, 0.88, bronze)
  band(69.72, 70.01, 0.98, joint)
}

export function draw(batch, { ring, fit }) {
  shoulder(batch, ring, fit.roof)
  endBay(rowFrame(batch, ring[0], ring[1], grade), fit)
}
