import earcut from 'earcut'
import { rowFrame } from './row-frame.js'
import { TILE } from './geo.js'

const brick = 0x906b56, umber = 0x6e5043, pale = 0xe2d3bc, buff = 0xc4b39e
const reveal = 0x51433d, sash = 0xe4dfd1, shadow = 0x38353a, glass = 0x495c68

function mass({ face, box, length: w }, { ring, fit }) {
  const { terrace, setback, crown } = fit
  const [[a, b], [c, d]] = ring
  const u = (c - a) * TILE / (4096 * w), v = (d - b) * TILE / (4096 * w)
  const plan = ring.map(([x, z]) => [u * (x - a) + v * (z - b), v * (x - a) - u * (z - b)]
    .map(n => n * TILE / 4096))
  const at = (i, y) => [plan[i][0], y, -plan[i][1]]
  for (let i = 1; i < plan.length; i++) {
    const j = (i + 1) % plan.length
    face([at(i, -0.65), at(j, -0.65), at(j, terrace), at(i, terrace)], umber)
  }
  const roof = earcut(plan.flat())
  for (let i = 0; i < roof.length; i += 3)
    face(roof.slice(i, i + 3).map(j => at(j, terrace)), 0x877d75, 5)

  function rise(l, r, front, back, y, h, color) {
    const corners = [[l, -front], [r, -front], [r, -back], [l, -back]]
    const top = corners.map(([x, z]) => [x, h, z])
    face(top, 0x938880, 5)
    for (let i = 0; i < 4; i++) {
      const j = (i + 1) % 4
      face([[top[i][0], y, top[i][2]], [top[j][0], y, top[j][2]], top[j], top[i]], color, 0,
        [1, 0.72, 0.84, 0.78][i])
    }
  }
  rise(0.62, 34.58, 1.55, 8.91, terrace, setback, brick)
  rise(4.02, 30.89, 8.91, 18.94, terrace, setback, umber)
  rise(10.3, 23.85, 11.69, 15.55, setback, 53.86, umber)
  rise(15, 20.56, 7.98, 11.69, setback, 55.27, brick)
  rise(13.31, 15.74, 11.69, 15.55, 53.86, 56.85, brick)
  rise(20.14, 23.75, 11.69, 13.98, 53.86, 56.5, brick)
  for (const x of [9.16, 24.51]) {
    rise(x, x + 0.86, 2.31, 5.56, setback, 56.15, umber)
    box(x - 0.05, 55.9, -5.6, x + 0.91, 56.4, -2.26, pale)
  }
  rise(14.21, 20.84, 1.34, 7.98, setback, crown, brick)
  for (const [l, r] of [[8.5, 14.21], [20.84, 26.5]]) {
    box(l, 50.4, -1.84, r, 51.14, -1.46, brick)
    box(l, 51.08, -1.89, r, 51.26, -1.36, pale)
  }
  for (const [x, half] of [[15.66, 0.47], [17.53, 0.96], [19.4, 0.47]]) {
    box(x - half - 0.1, 51.52, -1.4, x + half + 0.1, 54.2, -1.25, buff)
    box(x - half, 51.71, -1.27, x + half, 54.04, -1.18, glass, 9.375)
    box(x - half, 52.92, -1.21, x + half, 52.99, -1.14, sash)
  }
  box(14.13, 54.32, -1.49, 20.92, 54.55, -1.06, pale)
  box(14.16, crown - 0.45, -1.47, 20.89, crown + 0.05, -1.16, pale)
  for (const x of [15.68, 19.39]) box(x - 0.42, 55.1, -1.4, x + 0.42, 59.62, -1.26, shadow)
  for (const x of [16.94, 17.52, 18.1]) {
    box(x - 0.18, 56.42, -1.43, x + 0.18, 61.39, -1.01, pale)
    box(x - 0.11, 56.76, -1.04, x + 0.11, 61.33, -0.93, buff)
  }
}

// Continuous masonry between the openings. Keep the two existing street signs
// and their awnings in front of an uninterrupted, flush lower wall.
function facade({ face, box, length: w }, { terrace, rows, bays }) {
  const panel = (l, r, y, h, z, color, kind = 0) =>
    face([[l, y, z], [r, y, z], [r, h, z], [l, h, z]], color, kind)
  for (const l of [0, 7, 14, 21, 28]) {
    panel(l, l + 0.31, -0.65, 4.22, 0, buff)
    panel(l + 0.31, l === 28 ? w : l + 7, -0.65, 4.22, 0, 0x414747)
  }
  function window(l, r, y, h, count, end) {
    const depth = -0.18
    for (const x of [l, r])
      face([[x, y, 0], [x, h, 0], [x, h, depth], [x, y, depth]], reveal)
    for (const t of [y, h])
      face([[l, t, 0], [r, t, 0], [r, t, depth], [l, t, depth]], t === y ? buff : shadow)
    panel(l, r, y, h, depth, sash)
    panel(l + 0.053, r - 0.053, y + 0.07, h - 0.07, -0.16, glass, 9.375)
    const bar = y + 0.82
    panel(l, r, bar, bar + 0.055, -0.128, sash)
    for (let k = 1; k < (end ? 4 : count); k++) {
      const x = l + (r - l) * k / (end ? 4 : count)
      const half = end ? 0.018 : 0.05
      panel(x - half, x + half, end ? bar : y, h, -0.112, sash)
    }
    box(l - 0.054, y - 0.09, -0.14, r + 0.054, y + 0.02, 0.095, buff)
  }
  let last = 4.22
  rows.forEach((center, i) => {
    const y = center - 0.82, h = center + 0.82
    const color = i ? brick : pale
    panel(0, w, last, y, 0, i < 2 ? pale : brick)
    let left = 0
    bays.forEach(([x, width, count], j) => {
      const l = x - width / 2, r = x + width / 2
      panel(left, l, y, h, 0, color)
      window(l, r, y, h, i ? count : Math.min(count, 2), j === 0 || j === 10)
      left = r
    })
    panel(left, w, y, h, 0, color)
    last = h
  })
  panel(0, w, last, terrace, 0, brick)
  for (const y of [4.32, 6.83, 7.13, 42.63, 45.74]) {
    box(0, y, -0.08, w, y + 0.14, 0.16, buff)
    box(0, y + 0.14, -0.04, w, y + 0.24, 0.24, pale)
  }
  box(0, terrace - 0.05, -0.28, w, 47.56, 0, brick)
  box(0, 47.51, -0.33, w, 47.72, 0.15, pale)

  function pier(x, base, top) {
    box(x - 0.21, base, -0.015, x + 0.21, top, 0.22, umber)
    box(x - 0.09, base, 0.18, x + 0.09, top, 0.31, brick)
    for (const h of [base, top - 0.5]) {
      box(x - 0.23, h, 0, x + 0.23, h + 0.5, 0.35, buff)
      box(x - 0.28, h + 0.24, 0, x + 0.28, h + 0.38, 0.41, pale)
    }
  }
  for (const x of [13.97, 15.93, 17.89, 19.85, 21.82]) pier(x, 6.65, 42.81)
  for (const x of [1.09, 3.55, 31.97, 34.43]) pier(x, 6.74, 47.6)
  for (const x of [14.94, 16.92, 18.86, 20.84]) {
    for (const y of rows.slice(1, 12)) {
      panel(x - 0.7, x + 0.7, y + 0.85, y + 1.73, 0.015, umber)
      box(x - 0.08, y + 0.9, 0, x + 0.08, y + 1.7, 0.12, brick)
    }
    for (let k = 0; k < 8; k++) {
      const p = (i, r) => [x + r * Math.cos(i * Math.PI / 8), 39.61 + r * Math.sin(i * Math.PI / 8), 0.18]
      face([p(k, 0.53), p(k + 1, 0.53), p(k + 1, 0.82), p(k, 0.82)], pale)
    }
  }
  for (const [x, y, radius] of [[2.32, 42.67, 0.94], [33.2, 42.67, 0.94],
    [16.92, 37.62, 0.79], [18.86, 37.62, 0.79]]) {
    const p = (i, h) => [x + radius * Math.cos(i * Math.PI / 8), y + h, 0.1 + 0.67 * Math.sin(i * Math.PI / 8)]
    for (let i = 0; i < 8; i++) {
      face([p(i, 0), p(i + 1, 0), p(i + 1, 0.59), p(i, 0.59)], i % 2 ? pale : buff)
      face([[x, y, 0.02], p(i, 0), p(i + 1, 0)], reveal)
      face([p(i, 0.59), p(i + 1, 0.59), p(i + 1, 0.85), p(i, 0.85)], shadow)
    }
  }
}

export function draw(batch, spec) {
  const f = rowFrame(batch, spec.ring[0], spec.ring[1], -0.68)
  mass(f, spec)
  facade(f, spec.fit)
}
