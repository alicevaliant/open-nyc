import { TILE } from '../../geo.js'
import { rowFrame } from '../../row-frame.js'
import { roofCap } from '../../kit/roofs.js'
import { panel } from '../../kit/panel.js'
import { archHead } from '../../kit/arches.js'
import { corniceBands } from '../../kit/cornice.js'
import { dividedLight } from '../../kit/windows.js'

const plaster = 0xc9c0ac, stone = 0xe0d5bd, shade = 0x8b806f
const iron = 0x29292a, bronze = 0x443e39, glass = 0x475564

// The projecting glass-block frontage hides the west bay in the photograph.
// Cut only the visible stack of openings into this wall.
function opening(f, bottom, spring, radius, rise, lower) {
  const x = 3.81, l = x - radius, r = x + radius
  const { box } = f
  dividedLight(f, l, bottom, r, spring, -0.158, glass, {
    trim: iron,
    bars: [
      { columns: lower ? 4 : 1, half: () => 0.026, z: -0.124 },
      { rows: lower ? 5 : 2, half: () => 0.034, z: -0.119 },
    ],
  })
  for (const edge of [l, r]) {
    const left = edge === l ? edge - 0.07 : edge
    box(left, bottom, -0.17, left + 0.07, spring, 0.028, shade)
    box(left, bottom, 0.028, left + 0.07, spring, 0.077, stone)
  }
  if (!lower) box(l - 0.15, bottom - 0.085, -0.18, r + 0.15, bottom, 0.18, stone)
  const top = spring + rise + 0.27
  panel(f, 0, bottom, l, top, 0, plaster)
  panel(f, r, bottom, f.length, top, 0, plaster)
  archHead(f, { x, spring, radius, rise, segments: 16 }, ({ fan, band, spandrel }) => {
    fan(-0.156, glass, 9.375)
    band(0, -0.156, 0, 0.02, bronze)
    band(0, 0.02, 0.078, 0.102, shade)
    band(0.078, 0.102, 0.155, 0.111, stone)
    band(0.155, 0.111, 0.155, 0, shade)
    spandrel(top, plaster)
  })
  return top
}

function rail({ box }, l, r, depth, bottom, height, count) {
  const top = bottom + height
  box(l, bottom - 0.145, -0.04, r, bottom - 0.057, depth + 0.029, bronze)
  box(l, top, depth - 0.018, r, top + 0.045, depth + 0.02, iron)
  for (let i = 0; i <= count; i++) {
    const x = l + (r - l) * i / count
    box(x - 0.014, bottom - 0.06, depth - 0.014, x + 0.014, top, depth + 0.014, iron)
    if (i === 0 || i === count) box(x - 0.02, top, 0, x + 0.02, top + 0.045, depth, iron)
  }
}

export function draw(batch, { ring }) {
  const [a, b] = ring
  const f = rowFrame(batch, a, b, -0.68)
  const { face, box, length: w } = f
  const scale = TILE / 4096, u = (b[0] - a[0]) * scale / w, v = (b[1] - a[1]) * scale / w
  const plan = ring.map(([x, z]) => [
    ((x - a[0]) * u + (z - a[1]) * v) * scale,
    ((z - a[1]) * u - (x - a[0]) * v) * scale,
  ])
  const rim = roofCap(f, plan, (_, z) => 13.288 + 0.0614 * z, 0x80786e)
  const foot = rim.map(([x, , z]) => [x, -1.32, z])
  for (let i = 1; i <= 3; i++) {
    const j = (i + 1) % 4
    face([foot[i], foot[j], rim[j], rim[i]], plaster, 0, 0.81)
  }
  let y = -1.32
  for (const args of [[3, 5.16, 0.59, 0.21, true], [6.64, 8.48, 0.55, 0.18], [9.71, 11.35, 0.55, 0.19]]) {
    panel(f, 0, y, w, args[0], 0, plaster)
    y = opening(f, ...args)
  }
  panel(f, 0, y, w, 13.288, 0, plaster)
  rail(f, 2.05, 4.99, 0.54, 6.64, 0.77, 21)
  rail(f, 3.21, 4.41, 0.21, 9.71, 0.44, 9)
  for (const base of [3.04, 6.72, 9.78]) {
    box(2.16, base, 0.01, 2.85, base + 0.44, 0.047, bronze)
    for (let j = 1; j <= 4; j++) {
      const h = base + 0.085 * j
      box(2.18, h, 0.047, 2.83, h + 0.027, 0.071, shade)
    }
  }
  for (const [x, h] of [[2.63, 1.91], [4.05, 2.02]]) {
    panel(f, x - 0.44, 0, x + 0.44, h, 0.028, iron)
    panel(f, x - 0.365, 0.15, x + 0.365, h - 0.08, 0.046, 0x303639, 9.375)
  }
  box(0, 2.417, 0, w, 2.51, 0.158, stone)
  box(0, 2.907, -0.18, w, 3, 0.18, stone)
  corniceBands(f, 0, w, 12.06, [
    [12.16, 0, 0.17, iron], [12.24, 0, 0.215, bronze], [12.33, 0, 0.127, iron],
    [13.04, 0, 0.092, bronze], [13.17, 0, 0.36, iron], [13.32, -0.15, 0.46, bronze],
    [13.44, -0.18, 0.52, iron],
  ])
  for (const x of [2.77, 5.05]) {
    box(x - 0.083, 11.96, 0.117, x + 0.083, 13.045, 0.262, iron)
    box(x - 0.107, 12.56, 0.26, x + 0.107, 13.048, 0.35, bronze)
    box(x - 0.122, 12.77, 0.345, x + 0.122, 13.048, 0.398, iron)
  }
}
