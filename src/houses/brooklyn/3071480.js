import { rowFrame } from '../../row-frame.js'
import { bars } from '../../kit/bars.js'
import { traceryBar } from '../../kit/rake.js'
import { sashFrame } from '../../kit/sash.js'
import { panel } from '../../kit/panel.js'

const render = 0xeaddc3, sill = 0xd1c3aa, base = 0x682f40, iron = 0x312c2b
const reveal = 0x4c4140, gate = 0xd0c9bb, brick = 0xa45c45, stone = 0x91897d

// A wall field with actual returns into the openings, x in frontage metres.
function row({ box, length }, y, top, openings, color) {
  let start = 0
  for (const [l, r] of openings) {
    box(start, y, -0.29, l, top, 0, color)
    start = r
  }
  box(start, y, -0.29, length, top, 0, color)
}

function sash(f, l, y, r, top, barred) {
  const { box } = f
  const center = (l + r) / 2
  panel(f, l, y, r, top, -0.165, iron)
  panel(f, l + 0.055, y + 0.05, r - 0.055, top - 0.06, -0.14, barred ? 0x343336 : 0x53616e, 9.25)
  box(l - 0.024, y - 0.05, -0.19, r + 0.024, y, barred ? 0.012 : 0.059, barred ? reveal : sill)
  if (barred) {
    const pairs = r - l > 1.5 ? 2 : 1
    if (pairs === 2) box(center - 0.025, y, -0.165, center + 0.025, top, -0.075, iron)
    bars(f, { x: l, span: r - l, first: 0.5, count: 7 * pairs }, [[0.011, y, top, -0.04, 0.014, iron]])
    for (const h of [y + 0.035, y + 0.43, top - 0.035]) box(l, h, -0.043, r, h + 0.027, 0.022, iron)
  } else {
    if (y < 3) sashFrame(f, l, y, r, top, {
      stiles: [0.055, -0.165, -0.08, iron], rails: [0.05, -0.165, -0.08, iron],
      at: [y, top - 0.05], inset: 0.055,
    })
    box(center - 0.043, y, -0.165, center + 0.043, top - 0.50, -0.073, iron)
    for (const h of [y + 0.69, top - 0.55]) box(l, h, -0.17, r, h + 0.061, -0.061, iron)
  }
}

// Circular strips, including the two reveals visible from a side approach.
function bend({ face }, cx, cy, radius, lo, hi, steps) {
  function section(t) {
    const p = (r, z) => [cx + r * Math.cos(t), cy + r * Math.sin(t), z]
    return [p(radius + 0.012, -0.14), p(radius + 0.012, -0.106),
      p(radius - 0.012, -0.106), p(radius - 0.012, -0.14)]
  }
  let a = section(lo)
  for (let i = 1; i <= steps; i++) {
    const b = section(lo + i * (hi - lo) / steps)
    for (let j = 0; j < 3; j++) face([a[j], b[j], b[j + 1], a[j + 1]], gate, 0, j === 1 ? 1 : 0.72)
    a = b
  }
}

function entry(f) {
  const { box } = f
  const l = 10.84, r = 12.54, center = (l + r) / 2
  box(l, -0.04, -0.45, r, 0.061, 0.05, stone)
  box(l, 0.061, -0.42, r, 2.24, -0.228, 0x382a2e)
  for (const x of [l, r - 0.36]) {
    box(x, -0.04, -0.37, x + 0.36, 1.54, 0.18, base)
    box(x, 1.54, -0.37, x + 0.36, 2.23, 0.072, brick)
    for (let h = 1.6; h < 2.21; h += 0.079) panel(f, x, h, x + 0.36, h + 0.01, 0.078, sill)
  }
  // The cream surround drops below the window sills to the plinth.
  for (const x of [l - 0.3, r]) {
    box(x, 1.54, -0.08, x + 0.3, 4.32, 0.094, render)
    box(x, 1.51, -0.08, x + 0.3, 1.56, 0.122, sill)
  }
  panel(f, l, 2.25, r, 4.33, -0.229, 0x485766, 9.25)
  box(l, 2.21, -0.33, r, 2.28, 0.085, gate)
  for (const h of [3.70, 4.26]) box(l, h, -0.33, r, h + 0.068, -0.055, gate)
  for (const x of [l, r - 0.053]) box(x, 2.25, -0.25, x + 0.053, 4.33, -0.065, gate)
  const upright = (x, y, h) => box(x - 0.012, y, -0.14, x + 0.012, h, -0.106, gate)
  for (const s of [-1, 1]) {
    const start = s > 0 ? Math.PI / 2 : 0
    // Two complete arches with through-bars, flanked by half arches.
    const x = center + s * 0.29
    bend(f, x, 3.22, 0.235, 0, Math.PI, 10)
    bend(f, center + s * 0.81, 3.22, 0.235, start, start + Math.PI / 2, 5)
    upright(x, 2.27, 3.72)
    for (const dx of [0.055, 0.525, 0.575]) upright(center + s * dx, 2.27, 3.22)

    // Paired uprights turn out toward the jambs above the waist rails.
    const edge = center + s * 0.465
    box(edge - 0.019, 0.06, -0.24, edge + 0.019, 2.23, -0.102, gate)
    for (const [radius, spring] of [[0.325, 1.54], [0.245, 1.47]]) {
      const leg = edge - s * radius
      upright(leg, 0.09, 1.02)
      upright(leg, 1.15, spring)
      bend(f, edge, spring, radius, start, start + Math.PI / 2, 6)
    }
  }
  // Shallow segment at the head of the gate, distinct from the straight lintel.
  const angle = Math.asin(0.465 / 1.4)
  bend(f, center, 0.72, 1.4, Math.PI / 2 - angle, Math.PI / 2 + angle, 10)
  for (const h of [0.09, 1, 1.14, 2.16]) box(l + 0.36, h, -0.20, r - 0.36, h + 0.027, -0.082, gate)
  // Short diagonal grille fitted between the two rails.
  const joint = (a, b) => traceryBar(f, a, b, 0.017, -0.106, gate, { back: -0.14, shade: stone })
  joint([center - 0.065, 1.02], [center + 0.065, 1.146])
  for (const s of [-1, 1]) {
    const tip = [center + s * 0.13, 1.083]
    for (const h of [1.02, 1.146]) joint(tip, [center + s * 0.065, h])
    joint([center, 1.083 - s * 0.063], [center + s * 0.098, 1.083 + s * 0.032])
  }
  for (let x = l + 0.1; x < r; x += 0.071) panel(f, x, 3.75, x + 0.015, 4.28, -0.1, gate)
  box(l - 0.32, 4.32, -0.21, r + 0.32, 4.46, 0.265, sill)
  box(12.67, 2.69, 0, 12.82, 3.14, 0.16, iron)
  box(12.68, 1.11, 0, 13.02, 1.48, 0.147, stone)
}

function street(f) {
  const door = [10.84, 12.54]
  // The cropped west opening has two guards with no masonry pier between.
  const low = [
    [0.73, 1.65], [2.48, 3.40], [3.69, 5.59], [6.21, 7.23], [8.13, 9.13], [10.12, 10.79],
    [14.77, 15.76], [16.47, 17.50], [18.10, 19.08], [19.85, 20.77], [21.55, 22.47],
  ]
  const windows = [1.41, 3.65, 5.87, 8.29, 15.6, 17.98, 20.32, 22.39].map(x => [x - 0.61, x + 0.61])
  const withDoor = (list) => list.concat([door]).sort(([a], [b]) => a - b)
  row(f, -1.41, 0.105, [door], base)
  row(f, 0.105, 1.01, withDoor(low), base)
  for (const [l, r] of low) sash(f, l, 0.105, r, 1.01, true)
  row(f, 1.01, 2.37, [door], base)
  entry(f)
  for (const y of [2.37, 6.47, 10.46]) {
    const lights = y < 3 ? windows : [...windows.slice(0, 4), [11.27, 12.49], ...windows.slice(4)]
    row(f, y, y + 1.99, y < 3 ? withDoor(lights) : lights, render)
    for (const [l, r] of lights) sash(f, l, y, r, y + 1.99, false)
    const h = y < 3 ? 6.47 : y < 7 ? 10.46 : 13.68
    row(f, y + 1.99, h, [], render)
    f.box(0, y + 1.99, -0.096, f.length, y + 2.043, 0.04, sill)
  }
  f.box(0, 13.68, -0.35, f.length, 13.76, 0.067, stone)
}

export function draw(batch, { ring }) {
  const f = rowFrame(batch, ring[0], ring[1], -0.68)
  street(f)
  // Depth steps and rear court inferred from laser sections. Keep the small
  // west return on the rear wing rather than stretching the main frontage.
  function mass(l, r, d, end, h, color) {
    f.box(l, -1.41, -end, r, h - 0.067, -d, color)
    f.box(l, h - 0.067, -end, r, h, -d, 0x887f73, 5)
  }
  mass(0, f.length, 0.29, 16.65, 12.63, render)
  mass(0, 13.7, 16.65, 20.19, 12.63, render)
  mass(0, 4.18, 20.19, 30.69, 5.1, stone)
  mass(-6.52, 0, 23.35, 30.69, 5.1, stone)
  mass(4.18, 7.51, 20.19, 30.69, 8.89, stone)
  mass(7.51, 23.8, 22.24, 30.69, 7.66, stone)
  for (const [l, r, d, end, h] of [[0, 2.31, 0.29, 3.91, 15.73], [6, 8, 6, 9, 13.62], [9.81, 13.45, 16.36, 19.8, 14.64]]) {
    f.box(l, 12.6, -end, r, h - 0.107, -d, sill)
    f.box(l - 0.043, h - 0.107, -end - 0.035, r + 0.043, h, -d + 0.035, stone)
  }
}
