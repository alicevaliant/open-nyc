import { brickFace, rowFrame } from '../../row-frame.js'
import { panel } from '../../kit/panel.js'
import { dividedLight } from '../../kit/windows.js'
import { cappedSteps } from '../../kit/entrances.js'
import { corniceBands } from '../../kit/cornice.js'

const brick = 0xc0735b, shadow = 0x693f34, sill = 0x987662, cap = 0xb69580
const iron = 0x282933, rail = 0x44444b, attic = 0x505363, sash = 0xece5d6

function shell({ length: w, face }) {
  // The rear edge of the map ring is offset 17 cm to the west.
  const p = (x, d, h) => [x - 0.168412 * d / 21.276103, h, -d]
  for (const [a, b, ha, hb] of [
    [0, 0.85, 15.18, 15.66], [0.85, 7.9, 15.66, 16.407], [7.9, 15.6, 16.407, 15.63],
    [15.6, 19.3, 13.54, 13.1], [19.3, 21.276103, 10.86, 10.86],
  ]) {
    face([p(0, a, ha), p(w, a, ha), p(w, b, hb), p(0, b, hb)], 0x665e59, 5)
    for (const x of [0, w]) {
      face([p(x, a, -0.6), p(x, b, -0.6), p(x, b, hb), p(x, a, ha)], 0x925846)
    }
  }
  for (const [d, low, high] of [[15.6, 13.54, 15.63], [19.3, 10.86, 13.1], [21.276103, -0.6, 10.86]]) {
    face([p(0, d, low), p(w, d, low), p(w, d, high), p(0, d, high)], 0x995b4b)
  }
}

function entry(f, l, r) {
  const { box } = f
  panel(f, l, 2, r, 4.94, -0.13, iron)
  panel(f, l + 0.09, 4.24, r - 0.09, 4.84, -0.1, 0x514942, 9.375)
  for (const edge of [l, r]) {
    box(edge - 0.095, 2, -0.01, edge + 0.095, 4.95, 0.17, sill)
    box(edge - 0.13, 4.8, 0.12, edge + 0.13, 4.95, 0.23, cap)
  }
  // Paired light spots in the entrance shadow; fittings unresolved.
  for (const x of [l + 0.15, r - 0.15]) {
    box(x - 0.086, 3.86, -0.11, x + 0.086, 4.09, 0.1, 0xffdc9f)
  }
}

function elevation(f) {
  const { length: w, face, box } = f
  panel(f, 0, -0.6, w, 2, 0, 0x80655a)
  let prev = 2
  for (const [bottom, top] of [[2, 4.94], [6.74, 8.96], [10.34, 12.49], [14.28, 14.84]]) {
    const low = bottom === 2, high = bottom > 14
    if (!low) panel(f, 0, prev, w, bottom, 0, brick, brickFace)
    let start = 0
    for (const x of [1.17, 3.54, 6.05]) {
      const door = low && x === 1.17
      const half = door ? 0.76 : low ? 0.65 : 0.59
      const l = x - half, r = x + half
      panel(f, start, bottom, l, top, 0, high ? attic : brick, high ? 0 : brickFace)
      for (const j of [l, r]) {
        face([[j, bottom, 0], [j, top, 0], [j, top, -0.13], [j, bottom, -0.13]], shadow)
      }
      if (low) face([[l, 2, 0], [r, 2, 0], [r, 2, -0.13], [l, 2, -0.13]], sill)
      const trim = high ? attic : sash
      if (door) entry(f, l, r)
      else {
        dividedLight(f, l, bottom, r, top, -0.13, 0x45535c, { trim, bars: [
          { columns: high ? 2 : 3, z: -0.106, half: 0.027 },
          { rows: high ? 1 : low ? 6 : 4, z: -0.1, half: i => i === (low ? 3 : 2) ? 0.049 : 0.024 },
        ] })
        for (const j of [l, r]) box(j - 0.04, bottom, -0.12, j + 0.04, top, -0.04, trim)
      }
      if (!low) box(l - 0.085, bottom - 0.09, -0.15, r + 0.085, bottom, 0.13, high ? attic : sill)
      if (!high) corniceBands(f, l - 0.1, r + 0.1, top, [
        [top + 0.14, -0.14, 0.1, sill], [top + 0.2, 0, 0.15, shadow], [top + 0.31, 0, 0.23, cap],
      ])
      start = r
    }
    panel(f, start, bottom, w, top, 0, high ? attic : brick, high ? 0 : brickFace)
    prev = top
  }
  corniceBands(f, 0, w, 14.02, [[14.12, -0.04, 0.15, rail], [14.21, 0, 0.22, attic]])
  corniceBands(f, 0, w, 14.84, [[14.95, -0.15, 0.17, iron], [15.08, -0.08, 0.36, attic], [15.18, -0.01, 0.49, rail]])
}

function balcony(f) {
  const { box, face } = f
  box(0.13, -0.42, 0, 2.28, 2, 0.98, sill)
  const end = cappedSteps(f, {
    start: 0.98, height: 2, risers: 11, run: 0.265, bottom: -0.42, thickness: 0.051, nosing: 0.03,
    body: [0.16, 2.25, sill], tread: [0.13, 2.28, cap],
  })
  for (const x of [0.21, 2.2]) {
    const bar = (z, y) => box(x - 0.025, y, z - 0.024, x + 0.025, y + 0.97, z + 0.024, iron)
    for (let i = 0; i <= 20; i++) bar(0.98 + i * 0.1325, 2 - i / 11)
    for (const j of [x - 0.037, x + 0.037]) {
      face([[j, 2.93, 0.98], [j, 1.112, end], [j, 1.18, end], [j, 2.998, 0.98]], iron)
    }
    face([[x - 0.037, 2.998, 0.98], [x + 0.037, 2.998, 0.98], [x + 0.037, 1.18, end], [x - 0.037, 1.18, end]], rail)
  }
  // The balcony continues the landing in front of the two tall lights.
  box(2.28, 1.83, 0, 7.19, 2, 1.03, rail)
  box(2.28, 1.88, 1.02, 7.19, 1.95, 1.08, iron)
  for (const h of [2.08, 2.79, 2.94]) {
    box(2.19, h, 0.92, 7.14, h + 0.051, 1.02, iron)
    for (const x of [0.21, 7.1]) box(x - 0.041, h, 0, x + 0.041, h + 0.051, 0.97, iron)
  }
  for (let i = 0; i <= 36; i++) {
    const x = 2.2 + 4.9 * i / 36
    box(x - 0.021, 1.99, 0.95, x + 0.021, 2.96, 0.99, iron)
    if (i % 3 === 0) box(x - 0.051, 2.37, 0.916, x + 0.051, 2.51, 1.023, rail)
  }
  for (const x of [0.21, 7.1]) for (let i = 1; i <= 7; i++) {
    box(x - 0.02, 2, 0.135 * i, x + 0.02, 2.96, 0.135 * i + 0.04, iron)
  }
}

export function draw(batch, { ring }) {
  const f = rowFrame(batch, ring[0], ring[1], -0.68)
  shell(f)
  elevation(f)
  balcony(f)
}
