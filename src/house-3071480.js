import { rowFrame } from './row-frame.js'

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

function pane({ face }, l, y, r, top, z, color, kind = 0) {
  face([[l, y, z], [r, y, z], [r, top, z], [l, top, z]], color, kind)
}

function sash(f, l, y, r, top, barred) {
  const { box } = f
  const center = (l + r) / 2
  pane(f, l, y, r, top, -0.165, iron)
  pane(f, l + 0.055, y + 0.05, r - 0.055, top - 0.06, -0.14, barred ? 0x343336 : 0x53616e, 9.25)
  box(l - 0.024, y - 0.05, -0.19, r + 0.024, y, barred ? 0.012 : 0.059, barred ? reveal : sill)
  if (barred) {
    for (let i = 0; i < 7; i++) {
      const x = center + ((r - l) * (i - 3)) / 7
      box(x - 0.011, y, -0.04, x + 0.011, top, 0.014, iron)
    }
    for (const h of [y + 0.035, y + 0.47, top - 0.035]) box(l, h, -0.043, r, h + 0.027, 0.022, iron)
  } else {
    box(center - 0.043, y, -0.165, center + 0.043, top - 0.46, -0.073, iron)
    for (const h of [y + 0.8, top - 0.498]) box(l, h, -0.17, r, h + 0.061, -0.061, iron)
  }
}

function entry(f) {
  const { box, face } = f
  const l = 10.84, r = 12.54
  box(l, -0.04, -0.45, r, 0.061, 0.05, stone)
  box(l, 0.061, -0.42, r, 2.24, -0.228, 0x382a2e)
  for (const x of [l, r - 0.263]) {
    box(x, 0.05, -0.37, x + 0.263, 1.6, 0.008, base)
    box(x, 1.6, -0.37, x + 0.263, 2.25, 0.008, brick)
    for (let h = 1.66; h < 2.25; h += 0.079) pane(f, x, h, x + 0.263, h + 0.009, 0.015, sill)
  }
  pane(f, l, 2.25, r, 4.33, -0.229, 0x485766, 9.25)
  for (const h of [2.21, 3.73, 4.27]) box(l, h, -0.33, r, h + 0.068, -0.055, gate)
  for (const x of [l, r - 0.053]) box(x, 2.25, -0.25, x + 0.053, 4.33, -0.065, gate)
  // Fine upright bars with paired shoulders over the door and in the tall light.
  function bend(cx, cy, rad, lo, hi) {
    const p = (t, radius) => [cx + radius * Math.cos(t), cy + radius * Math.sin(t), -0.106]
    for (let i = 0; i < 12; i++) {
      const a = lo + (i * (hi - lo)) / 12, b = a + (hi - lo) / 12
      face([p(a, rad), p(b, rad), p(b, rad - 0.024), p(a, rad - 0.024)], gate)
    }
  }
  for (const s of [-1, 1]) {
    const x = 11.69 + s * 0.375
    bend(x, 3.18, 0.36, 0, Math.PI)
    for (const dx of [-0.347, 0, 0.347]) box(x + dx - 0.012, 2.26, -0.16, x + dx + 0.012, dx ? 3.18 : 3.74, -0.111, gate)
    const edge = 11.69 + s * 0.557
    for (const rad of [0.32, 0.44]) {
      const xx = edge - s * (rad - 0.012)
      box(xx - 0.012, 0.06, -0.16, xx + 0.012, 1.3, -0.111, gate)
      bend(edge, 1.3, rad, s > 0 ? Math.PI / 2 : 0, s > 0 ? Math.PI : Math.PI / 2)
    }
    box(edge - 0.017, 0.06, -0.24, edge + 0.017, 2.23, -0.102, gate)
  }
  for (const h of [0.09, 1, 1.12, 2.14]) box(l + 0.26, h, -0.20, r - 0.26, h + 0.027, -0.082, gate)
  for (let x = l + 0.1; x < r; x += 0.071) pane(f, x, 3.79, x + 0.015, 4.3, -0.1, gate)
  box(l - 0.19, 4.32, -0.21, r + 0.2, 4.46, 0.265, sill)
  box(12.67, 2.69, 0, 12.82, 3.14, 0.104, iron)
  box(12.68, 1.11, 0, 13.02, 1.48, 0.147, stone)
}

function street(f) {
  const door = [10.84, 12.54]
  const low = [1.19, 2.94, 4.78, 6.73, 8.63, 10.35, 15.26, 16.96, 18.61, 20.31, 22.01]
    .map(x => [x - 0.46, x + 0.46])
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
