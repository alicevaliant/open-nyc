import { rowFrame } from '../../row-frame.js'
import { archHead } from '../../kit/arches.js'
import { rectReveal, sashFrame } from '../../kit/sash.js'
import { panel } from '../../kit/panel.js'
import { TILE } from '../../geo.js'
import { bars } from '../../kit/bars.js'
import { trimBands } from '../../kit/trim.js'

// x follows the chord of the three mapped bow faces, d increases into the lot.
function shell(f, ring, { brow, rim, strip, cap }) {
  const { face, box, length: w } = f
  const [a, , , , , tail] = ring
  const k = TILE / 4096, u = (ring[3][0] - a[0]) * k / w, v = (ring[3][1] - a[1]) * k / w
  function local([x, z], h) {
    const dx = (x - a[0]) * k, dz = (z - a[1]) * k
    return [dx * u + dz * v, h, dz * u - dx * v]
  }
  const [offset, , end] = local(tail, 0)
  const at = (d, h, side) => [side * w - offset * d / end, h, -d]
  const run = (d, h) => [at(d, h, 0), at(d, h, 1)]
  const fall = d => 17.56 - 0.062 * d
  const sections = [[0, brow], [0.61, brow], [0.61, rim], [0.96, rim], [0.96, strip],
    [1.77, strip], [1.77, cap], [6.12, cap], [6.12, fall(6.12)], [-end, fall(-end)], [-end, -0.64]]
  for (let i = 1; i < sections.length; i++) {
    const [d, h] = sections[i - 1], [e, j] = sections[i]
    const [l, r] = run(d, h), [p, q] = run(e, j)
    if (d === e && h === brow) setback(f, l[0], r[0], h, j, -d)
    else if (d === e) face([l, r, q, p], wall)
    else {
      face([l, r, q, p], slate, 5)
      for (const side of [0, 1]) face([at(d, -0.64, side), at(e, -0.64, side),
        at(e, j, side), at(d, h, side)], wall, 0, side ? 0.91 : 0.81)
    }
  }
  face([[1, brow, 0], [3.85, brow, 1.42], [6.54, brow, 0]], slate, 5)
  box(2.65, 16.7, -12.6, 3.85, 18.74, -9, slate, 5)
  box(0.45, 16.55, -14.8, 1.35, 18.47, -13.2, slate, 5)
}

const wall = 0x846357, slate = 0x807a76, stone = 0xddd5c4, pale = 0xf4ecdc,
  plinth = 0xb9ad9e, joint = 0x988a7a, iron = 0x292830, dark = 0x49434a, pane = 0x544f4e

// Two separate dark heads and central dividers above the bow. The cornice
// hides the lower edges; stop the lights short of the ledge.
function setback(f, left, right, brow, rim, z) {
  const b = 14.53, t = 16.05, cladding = 0xc6d3da, glass = z - 0.15
  function pier(l, r) {
    panel(f, l, brow, r, t, z, cladding)
    for (const y of [14.95, 15.5]) panel(f, l, y, r, y + 0.04, z + 0.012, 0x798992)
  }
  let edge = left
  for (const x of [3.65, 6.23]) {
    const l = x - 0.79, r = x + 0.79
    pier(edge, l)
    panel(f, l, brow, r, b, z, cladding)
    rectReveal(f, l, b, r, t, { from: z, to: z - 0.05, color: dark })
    panel(f, l, b, r, t, glass, 0xbed6df, 9.375)
    sashFrame(f, l, b + 0.07, r, t - 0.12, { stiles: [0.074, glass, z - 0.05, iron] })
    f.box(x - 0.038, b + 0.07, glass, x + 0.038, t - 0.12, z - 0.034, iron)
    f.box(l, t - 0.12, glass, r, t, z + 0.045, iron)
    f.box(l, b, glass, r, b + 0.07, z + 0.049, iron)
    edge = r
  }
  pier(edge, right)
  panel(f, left, t, right, rim, z, cladding)
  for (const y of [t, 16.6, 17.15, 17.7]) panel(f, left, y, right, y + 0.04, z + 0.012, 0x798992)
}

function arcade(f) {
  const { face, box, length } = f
  panel(f, 0, -0.64, length, 2.1, 0, plinth)
  panel(f, 5.91, 0.11, 6.99, 1.44, 0.012, iron)
  for (let i = 0; i < 7; i++) box(6 + i * 0.15, 0.12, 0, 6.032 + i * 0.15, 1.44, 0.064, dark)
  box(0, 2.06, -0.025, length, 2.14, 0.075, stone)
  let left = 0
  const b = 2.14, y = 4.13, w = 0.71, rise = 0.8, t = 5.62, axes = [1.37, 3.89, 6.47]
  for (const x of axes) {
    const l = x - w, r = x + w
    panel(f, left, b, l, t, 0, stone)
    panel(f, l, b, r, y, -0.19, pane, 9.375)
    for (const u of [l, r]) {
      face([[u, b, 0], [u, y, 0], [u, y, -0.19], [u, b, -0.19]], joint)
      box(u - 0.032, b, -0.2, u + 0.032, y, -0.106, iron)
    }
    box(l, b - 0.056, -0.2, r, b, 0.082, dark)
    box(l, y - 0.043, -0.2, r, y + 0.024, -0.095, iron)
    box(x - 0.044, b, -0.19, x + 0.044, y, -0.086, iron)
    archHead(f, { x, spring: y, radius: w, rise, segments: 16 }, head => {
      head.spandrel(t, stone)
      head.band(0, 0, 0, -0.106, joint)
      head.band(0, -0.106, -0.062, -0.106, iron)
      head.band(-0.062, -0.106, -0.062, -0.19, dark)
      head.fan(-0.19, 0x546567, 9.375)
    })
    if (x > 2) {
      box(x - 0.53, 1.57, 0, x + 0.53, 1.83, 0.29, plinth)
      for (let j = 0; j < 3; j++) panel(f, x - 0.43, 1.62 + j * 0.065, x + 0.43,
        1.648 + j * 0.065, 0.303, dark)
    }
    left = r
  }
  panel(f, left, b, length, t, 0, stone)
  for (let i = 1; i <= 10; i++) {
    const h = b + 0.327 * i
    // Above the spring the joints reach further in as the arch narrows.
    let start = 0
    if (h < y + rise) {
      const half = w * Math.sqrt(1 - (Math.max(0, h - y) / rise) ** 2)
      for (const x of axes) {
        panel(f, start, h, x - half, h + 0.044, 0.012, joint)
        start = x + half
      }
    }
    panel(f, start, h, length, h + 0.044, 0.012, joint)
  }
  for (const x of [1.37, 6.47]) {
    box(x - 0.058, 4.96, -0.01, x + 0.058, 5.58, 0.17, iron)
    for (const s of [-1, 1]) {
      face([[x, 4.98, 0.13], [x + 0.69 * s, 5.53, 0.13],
        [x + 0.53 * s, 5.53, 0.13], [x, 5.11, 0.13]], iron)
      for (let i = 0; i < 10; i++) {
        const at = (j, r) => [x + s * 0.23 + Math.cos(j * Math.PI / 5) * r,
          5.38 + Math.sin(j * Math.PI / 5) * r, 0.156]
        face([at(i, 0.167), at(i + 1, 0.167), at(i + 1, 0.119), at(i, 0.119)], dark)
      }
    }
  }
}

function facet(f, opening, left) {
  const { length: w, box } = f
  box(0, 5.62, 0, w, 6.02, 0.12, plinth)
  for (const h of [5.65, 5.99, 6.78, 12.94]) box(0, h, -0.014, w, h + 0.084, 0.174, pale)
  if (opening) {
    const m = w / 2 - (left ? 0.12 : 0), l = m - 0.91, r = m + 0.91
    // Narrow stepped upright runs past both openings at the outer fold.
    const edge = left ? 0.19 : w - 0.19
    box(edge - 0.18, 6.86, -0.012, edge + 0.18, 13.38, 0.068, stone)
    box(edge - 0.082, 6.86, 0.05, edge + 0.082, 13.38, 0.132, pale)
    for (const [u, v] of [[0, l], [r, w]]) panel(f, u, 5.62, v, 13.38, 0, stone)
    for (const [b, t] of [[5.62, 6.91], [9.17, 10.6], [12.67, 13.38]]) panel(f, l, b, r, t, 0, stone)
    for (const [b, t] of [[6.91, 9.17], [10.6, 12.67]]) {
      panel(f, l, b, r, t, -0.142, pane, 9.375)
      for (const u of [l, r]) {
        box(u - 0.036, b, -0.149, u + 0.036, t, 0.013, iron)
        const a = u === l ? l - 0.17 : r + 0.04
        box(a, b, -0.02, a + 0.13, t + 0.18, 0.065, pale)
      }
      box(l - 0.19, t, -0.15, r + 0.19, t + 0.16, 0.098, pale)
      box(l - 0.21, b - 0.104, -0.16, r + 0.21, b, 0.186, pale)
      box(l, b + 1.07, -0.145, r, b + 1.14, -0.05, iron)
    }
    panel(f, l, 6.1, r, 6.77, 0.021, joint)
    bars(f, { x: l + 0.13, count: 7, pitch: 0.26 }, [
      [0.047, 6.085, 6.806, 0, 0.093, stone], [0.081, 6.22, 6.45, 0.08, 0.127, pale],
    ])
  } else panel(f, 0, 5.62, w, 13.38, 0, stone)
  trimBands(f, 0, w, [
    [13.38, 14.22, 0, -0.01, 0.14, dark],
    [13.38, 13.38 + 0.1, 0, 0, 0.21, iron], [13.91, 13.91 + 0.1, 0, 0, 0.42, iron],
    [14.12, 14.12 + 0.1, 0, 0, 0.49, iron],
  ])
  const n = Math.round(w / 0.42)
  for (let j = 0; j < n; j++) {
    const x = (j + 0.5) * w / n
    box(x - 0.07, 13.53, 0.1, x + 0.07, 13.92, 0.36, iron)
    f.face([[x - 0.14, 5.86, 0.133], [x, 5.745, 0.133], [x + 0.14, 5.86, 0.133],
      [x, 5.966, 0.133]], stone)
  }
}

export function draw(batch, { ring, fit }) {
  const f = rowFrame(batch, ring[0], ring[3], -0.68)
  shell(f, ring, fit)
  arcade(f)
  const { box, face, length: w } = f
  const toGrid = ([x, z]) => ring[0].map((a, i) => {
    const along = ring[3][i] - a, across = ring[3][1 - i] - ring[0][1 - i]
    return a + (x * along + z * across * (i ? 1 : -1)) / w
  })
  const bow = [[0, 0], [1, 0], [3.85, 1.42], [6.54, 0], [w, 0]].map(toGrid)
  for (let i = 1; i < 5; i++) facet(rowFrame(batch, bow[i - 1], bow[i], -0.68), i === 2 || i === 3, i === 2)
  face([[1, 5.62, 0], [3.85, 5.62, 1.42], [6.54, 5.62, 0]], joint)
  for (let i = 0; i < 5; i++) {
    const x = 2.05 + i * 0.9, z = 1.42 - Math.abs(x - 3.85) * 0.53
    box(x - 0.09, 5.37, -0.015, x + 0.09, 5.65, z, plinth)
    box(x - 0.12, 5.53, 0, x + 0.12, 5.63, z + 0.05, pale)
  }
}
