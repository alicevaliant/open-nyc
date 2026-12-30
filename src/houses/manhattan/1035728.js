import { rowFrame } from '../../row-frame.js'
import { TILE } from '../../geo.js'
import { wallPlan } from '../../facades.js'
import { panel } from '../../kit/panel.js'
import { corniceBands } from '../../kit/cornice.js'
import { dividedLight } from '../../kit/windows.js'
import { roofCap } from '../../kit/roofs.js'

const stone = 0xc6bfae, trim = 0xe8dfcc, shadow = 0x80776f
const bronze = 0x433d3a, iron = 0x383638, relief = 0x80786e
const roof = 150 // Join the underside of the existing two-stage north setback.

// Keep a procedural surface outside the scope of the photograph.
function ordinary(m, a, b, length, top) {
  const { code, left, bays } = wallPlan(length, roof, 1, 0, 42, 1931)
  const corner = ([x, z], y, u, light) =>
    m.vertex(x * TILE / 4096, y, z * TILE / 4096, 0xd1cbb7, light, code, u)
  m.quad(corner(a, -2, left, 0.64), corner(b, -2, left + bays, 0.64),
    corner(b, top, left + bays, 0.89), corner(a, top, left, 0.89))
}

function crest(f, x, y, half) {
  f.box(x - half - 0.16, y, 0, x + half + 0.16, y + 0.19, 0.29, trim)
  for (const [radius, rise, depth, color] of [
    [half + 0.15, 1.49, 0.18, trim], [half, 1.16, 0.22, shadow], [half * 0.52, 0.77, 0.26, stone],
  ]) {
    f.face([[x - radius, y + 0.18, depth], [x + radius, y + 0.18, depth], [x, y + rise, depth]], color)
  }
  f.box(x - 0.13, y + 1.26, 0, x + 0.13, y + 1.9, 0.25, trim)
  f.box(x - 0.28, y + 1.72, 0, x + 0.28, y + 1.86, 0.31, trim)
}

function ribbon(f, x, width, fit, base) {
  const l = x - width / 2, r = x + width / 2, top = roof - 3.6
  const pair = width > 2
  panel(f, l, base, r, top, -0.29, bronze)
  for (const a of [l, r]) {
    f.face([[a, base, 0], [a, top, 0], [a, top, -0.29], [a, base, -0.29]], shadow)
  }
  panel(f, l, top, r, roof, 0, stone)
  crest(f, x, top, width / 2)
  for (let j = 0; j < fit.rows; j++) {
    const h = top - j * fit.pitch, y = h - 2.04
    dividedLight(f, l + 0.055, y, r - 0.055, h, -0.23,
      j % 3 === 1 ? 0x8093a1 : 0x455668, {
        trim: iron, bars: [{ rows: 2, half: 0.053, z: -0.19 },
          { columns: pair ? 2 : 1, half: 0.06, z: -0.18 }],
      })
    const pale = j === 1 || j === 2
    const count = pair ? 4 : 2
    f.box(l, y - 1.3, -0.27, r, y - 0.11, pale ? 0.07 : -0.09, pale ? trim : bronze)
    for (let i = 0; i < count; i++) {
      const a = l + (i + 0.5) * width / count, d = pale ? 0.09 : -0.07
      f.face([[a - 0.24, y - 0.7, d], [a, y - 1.15, d], [a + 0.24, y - 0.7, d],
        [a, y - 0.25, d]], pale ? relief : 0x655e55)
    }
  }
}

function elevation(f, centers, fit, base, east) {
  const w = f.length
  let edge = 0
  for (const [i, x] of centers.entries()) {
    const width = east && i === 3 ? 2.11 : 1.16
    panel(f, edge, base, x - width / 2, roof, 0, stone)
    ribbon(f, x, width, fit, base)
    edge = x + width / 2
    const a = x - width / 2 - 0.6
    f.box(a, roof - 3.24, -0.04, a + 0.26, roof + 0.14, 0.22, trim)
  }
  panel(f, edge, base, w, roof, 0, stone)
  corniceBands(f, 0, east ? 8.25 : w, roof - 8.38, [
    [roof - 8.16, -0.29, 0.19, stone], [roof - 8.01, -0.29, 0.27, trim],
  ])
  f.box(0, roof - 0.24, -0.1, w, roof, 0.12, trim)
}

// The mast lands on the lower, southern half of this part, not the raised cap.
function aerial(f) {
  const cx = 9.55, cz = -3.18
  const pole = (x, z, y, h, half) => f.box(cx + x - half, y, cz + z - half,
    cx + x + half, h, cz + z + half, iron)
  pole(0, 0, roof, 188.55, 0.14)
  for (const sign of [-1, 1]) {
    for (const other of [-1, 1]) pole(sign, other, roof, 176, 0.11)
    for (const swap of [false, true]) {
      const pt = (a, y) => [cx + (swap ? sign : a), y, cz + (swap ? a : sign)]
      for (let i = 0; i < 10; i++) {
        const y = roof + 2.58 * i, a = i % 2 ? 1 : -1
        f.face([pt(-1, y), pt(1, y), pt(1, y + 0.17), pt(-1, y + 0.17)], bronze)
        f.face([pt(a, y), pt(-a, y + 2.58), pt(-a, y + 2.77), pt(a, y + 0.19)], iron)
      }
    }
  }
  const point = (i, y, r) => [cx + r * Math.cos(i * Math.PI / 8), y, cz + r * Math.sin(i * Math.PI / 8)]
  for (let i = 0; i < 16; i++) {
    for (const y of [169.6, 172.3, 175.1]) {
      f.face([point(i, y, 2.18), point(i + 1, y, 2.18), point(i + 1, y + 0.19, 2.18),
        point(i, y + 0.19, 2.18)], iron)
    }
    f.face([point(i, 169.6, 2.18), point(i + 1, 169.6, 2.18), [cx, 169.6, cz]], bronze)
    const [x, , z] = point(i, 0, 2.14)
    pole(x - cx, z - cz, 169.6, 175.2, 0.052)
  }
}

export function draw(m, { ring, fit }) {
  const base = roof - 3.6 - fit.rows * fit.pitch
  for (const [i, a] of ring.entries()) {
    const b = ring[(i + 1) % 4], f = rowFrame(m, a, b)
    ordinary(m, a, b, f.length, i === 0 || i === 3 ? base : roof)
    if (i === 0) elevation(f, fit.centers, fit, base, true)
    if (i === 3) {
      elevation(f, [0.1, 0.26, 0.42, 0.58, 0.74, 0.9].map(t => t * f.length), fit, base, false)
      aerial(f)
    }
  }
  const frame = rowFrame(m, [0, 0], [1, 0])
  roofCap(frame, ring.map(pair => pair.map(k => k * TILE / 4096)), roof, 0x88817a)
}
