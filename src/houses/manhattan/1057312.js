import earcut from 'earcut'
import { TILE } from '../../geo.js'
import { rowFrame } from '../../row-frame.js'

const brick = 0x815545, stone = 0xd2c3a9, trim = 0xe6dac1, shadow = 0x544137
const frame = 0x998c79, pane = 0x516575

function elevation({ face, box, length }, fit, side) {
  const panel = (l, y, r, t, z, color, kind) =>
    face([[l, y, z], [r, y, z], [r, t, z], [l, t, z]], color, kind)
  const stacks = fit.stacks[side]
  let bottom = -0.46
  for (let row = 13; row >= 0; row--) {
    const center = fit.topCenter - row * fit.spacing
    const base = row === 13, y = center - (base ? 1.24 : 0.9), t = center + 0.93
    const wall = base ? stone : brick
    panel(0, bottom, length, y, 0, wall)
    let edge = 0
    for (const x of stacks) {
      const narrow = side === 2 && x === stacks[0]
      const half = narrow ? 0.57 : 0.98, l = x - half, r = x + half
      panel(edge, y, l, t, 0, wall)
      edge = r
      // A deep painted frame with a separate light on each side of the mullion.
      panel(l, y, r, t, -0.19, frame)
      panel(l + 0.07, y + 0.07, r - 0.07, t - 0.07, -0.175, pane, 9.375)
      if (!narrow) panel(x - 0.052, y, x + 0.052, t, -0.14, trim)
      panel(l, center - 0.03, r, center + 0.03, -0.125, frame)
      for (const a of [l, r]) face([[a, y, 0], [a, t, 0], [a, t, -0.19], [a, y, -0.19]], shadow)
      face([[l, t, 0], [r, t, 0], [r, t, -0.19], [l, t, -0.19]], shadow)
      face([[l, y, 0.105], [r, y, 0.105], [r, y, -0.19], [l, y, -0.19]], stone)
      panel(l, y - 0.107, r, y, 0.105, stone)
      if (row === 0) {
        // Pale two-storey surrounds interrupted by the dark brick piers.
        for (const a of [l - 0.245, r]) {
          box(a, 40.13, -0.06, a + 0.245, 46.12, 0.13, stone)
          box(a - 0.054, 45.63, 0.12, a + 0.30, 45.89, 0.205, trim)
        }
        box(l, 42.39, -0.04, r, 43.71, 0.092, stone)
        panel(l + 0.19, 42.61, r - 0.19, 43.48, 0.107, 0xb7a284)
      }
    }
    panel(edge, y, length, t, 0, wall)
    bottom = t
  }
  panel(0, bottom, length, fit.roof, 0, brick)
  for (const [y, h, d, color] of [
    [3.53, 3.86, 0.18, trim], [36.66, 36.86, 0.132, stone],
    [39.56, 39.81, 0.156, shadow], [39.81, 40.21, 0.34, trim],
    [45.94, 46.52, 0.22, stone], [46.52, 46.71, 0.285, shadow], [46.71, 47, 0.49, trim],
  ]) box(0, y, -0.19, length, h, d, color)
  if (side !== 2) {
    const l = side ? 0 : 4.8, r = side ? 2.8 : length
    box(l, 29.25, -0.02, r, 29.48, 0.34, shadow)
    box(l, 29.48, -0.04, r, 29.72, 0.47, stone)
  }
}

export function draw(batch, { ring, fit }) {
  const [a, b] = ring, f = rowFrame(batch, a, b, -0.68)
  const scale = (TILE / 4096) ** 2 / f.length
  const u = (b[0] - a[0]) * scale, v = (b[1] - a[1]) * scale
  const outline = ring.map(([x, z]) => [(x - a[0]) * u + (z - a[1]) * v, (x - a[0]) * v - (z - a[1]) * u])
  function shell(path, base, h, skip) {
    const top = path.map(([x, d]) => [x, h, -d]), indices = earcut(path.flat())
    for (let i = 0; i < indices.length; i += 3)
      f.face(indices.slice(i, i + 3).map(j => top[j]), 0x878380, 5)
    for (let j = skip; j < top.length; j++) {
      const p = top[j], q = top[(j + 1) % top.length]
      f.face([[p[0], base, p[2]], [q[0], base, q[2]], q, p], brick)
    }
  }
  shell(outline, -0.46, fit.roof, 3)
  shell(fit.upper, fit.roof, fit.penthouse, 0)
  // Laser clusters, not an identification of the roof equipment.
  f.box(7.84, fit.roof, -7.19, 10, 52.41, -4.47, 0xa29280)
  f.box(5.39, fit.roof, -25.31, 6.91, 52.67, -22.7, 0x988a80)
  f.box(-6.43, fit.roof, -26.88, -3.09, 56.95, -24.08, 0x796755)
  for (let i = 0; i < 3; i++) elevation(rowFrame(batch, ring[i], ring[i + 1], -0.68), fit, i)
}
