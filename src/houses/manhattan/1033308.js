import earcut from 'earcut'
import { TILE } from '../../geo.js'
import { rowFrame } from '../../row-frame.js'

// Broadway, north to south. Negative centres mark the narrow lights.
const broadway = [3.06, 7.32, -10.15, 12.52, 15.13, 17.82, -19.94, 22.14, 24.17, 26.94,
  28.87, 31.78, 34.56, 36.53, 39.49, 41.49, -43.55, 45.77, 48.32, 50.88, -53.07, 56.08, 60.27]
const street = [2.99, 4.88, 9.17, 12.27, 13.96, 16.95, -18.42, 19.49, 22.84,
  26.25, 28.11, 30.49, 32.21, 34.65, 36.59, 40.7, 42.49]
const stone = 0xe3d5bf, limestone = 0xf7ebd8, brick = 0x9b604e, quoin = 0xae705b
const frame = 0x302c2b, shade = 0x594743, copper = 0x475657, slate = 0x857e77
const setback = 2.06

function elevation({ face, box, length: w }, side) {
  const panel = (l, y, r, h, z, tint, kind = 0) =>
    face([[l, y, z], [r, y, z], [r, h, z], [l, h, z]], tint, kind)
  const bays = side ? street : broadway
  function rank(sill, head, lights, base = false) {
    const tint = base ? stone : brick
    let left = 0
    for (const [x, width] of lights) {
      const l = x - width / 2, r = x + width / 2
      panel(left, sill, l, head, 0, tint)
      left = r
      const z = sill === 0 ? -0.42 : -0.19
      const corners = [[l, sill], [r, sill], [r, head], [l, head]]
      for (let j = 0; j < 4; j++) {
        const a = corners[j], b = corners[(j + 1) % 4]
        face([[...a, 0], [...b, 0], [...b, z], [...a, z]], j ? shade : limestone, 0, [1, 0.8, 0.65, 0.94][j])
      }
      panel(l, sill, r, head, z, base ? 0x374349 : 0x536777, 9.375)
      if (width > 0.6) {
        const mid = sill === 0 ? head - 0.95 : (sill + head) / 2
        panel(l, mid, r, mid + 0.09, z + 0.05, frame)
      }
      if (sill === 0) {
        if (width < 4) {
          // Splayed stone joints over the narrow ground openings.
          for (let j = -3; j <= 3; j++) {
            const a = x + width * j / 6, b = a + 0.14 * j
            face([[a, head, 0.035], [a + 0.032, head, 0.035], [b + 0.032, 5.37, 0.035], [b, 5.37, 0.035]], 0xa89478)
          }
        }
        const n = Math.max(2, Math.round(width / 1.45))
        for (let j = 1; j < n; j++) {
          const p = l + width * j / n
          box(p - 0.065, 0, z, p + 0.065, head, z + 0.18, frame)
        }
        panel(l, 0, r, 0.31, z + 0.04, frame)
      } else panel(l - 0.06, sill - 0.1, r + 0.06, sill, 0.065, limestone)
    }
    panel(left, sill, w, head, 0, tint)
  }
  panel(0, -1.4, w, 0, 0, stone)
  rank(0, 4.62, side ? [[4.1, 3.4], [10.4, 3.1]] :
    [[4.9, 5.6], [12.5, 5.8], [20.8, 6.6], [33.2, 15.8], [45, 5.6], [51.1, 4.7], [56.45, 2.55], [60.35, 2.35]], true)
  panel(0, 4.62, w, 6.15, 0, stone)
  for (const y of [4.75, 5.37, 5.98, 8.54]) panel(0, y, w, y + 0.035, 0.02, 0xafa18c)
  rank(6.15, 8.23, bays.map((x) => [Math.abs(x), x < 0 ? 0.41 : 1.19]), true)
  panel(0, 8.23, w, 9.18, 0, stone)
  let prev = 9.18
  for (let n = 0; n < 10; n++) {
    const y = 9.81 + n * 3.543
    panel(0, prev, w, y, 0, brick)
    rank(y, y + 2.1, bays.map((x) => [Math.abs(x), x < 0 ? 0.39 : 1.17]))
    prev = y + 2.1
  }
  panel(0, prev, w, 44.48, 0, brick)
  panel(0, 44.48, w, 47.68, 0, stone)
  // Staggered corner blocks, pale belts and the perforated zone below the eaves.
  for (let i = 0; i < 52; i++) {
    const y = 9.19 + 0.676 * i, width = i % 2 ? 0.99 : 1.34
    if (side) panel(0, y, width, y + 0.64, 0.044, quoin)
    else panel(w - width, y, w, y + 0.64, 0.044, quoin)
  }
  for (const [y, h, depth] of [[8.83, 9.23, 0.42], [15.92, 16.27, 0.37], [37.68, 38.01, 0.21], [44.34, 44.59, 0.27]]) {
    box(0, y, -0.04, w, h, depth, stone)
    box(0, h, -0.03, w, h + 0.09, depth + 0.1, limestone)
  }
  for (let x = 3.1; x < w - 1; x += 6.1) panel(x, 45.37, x + 0.65, 45.92, 0.055, shade)
  for (let x = 0.65; x < w - 0.2; x += 1.24) {
    box(x - 0.13, 46.51, -0.04, x + 0.13, 47.64, 2.04, copper)
  }
  if (side) return
  for (const [l, r] of [[11.5, 19.5], [25.9, 37.4], [43, 51.9]]) {
    box(l, 15.68, 0, r, 16.19, 1.09, stone)
    box(l, 16.19, 0.88, r, 17.01, 1, shade)
    box(l, 16.97, 0.82, r, 17.11, 1.11, limestone)
    for (let x = l; x < r - 0.08; x += 0.38) panel(x, 16.2, x + 0.102, 16.98, 1.04, stone)
    for (const x of [l + 0.19, r - 0.19]) box(x - 0.18, 14.89, 0, x + 0.18, 16.1, 0.78, stone)
  }
}

export function draw(batch, { ring, fit }) {
  const [a, b] = ring
  const f = rowFrame(batch, a, b, -0.68)
  const { face, box, length: w } = f
  const theta = Math.atan2(b[1] - a[1], b[0] - a[0])
  const u = Math.cos(theta) * TILE / 4096, v = Math.sin(theta) * TILE / 4096
  const plan = ring.map(([x, z]) => [u * (x - a[0]) + v * (z - a[1]), v * (x - a[0]) - u * (z - a[1])])
  plan[0] = [0, setback]
  plan[1] = [w, setback]
  plan[2][0] = w
  function tier(outline, y, h) {
    const pt = ([x, d], level) => [x, level, -d]
    for (let i = 2; i < outline.length; i++) {
      const p = outline[i], q = outline[(i + 1) % outline.length]
      face([pt(p, y), pt(q, y), pt(q, h), pt(p, h)], brick, 1, 0.85)
    }
    const indices = earcut(outline.flat())
    for (let i = 0; i < indices.length; i += 3) face(indices.slice(i, i + 3).map(j => pt(outline[j], h)), slate, 5)
  }
  tier(plan, -1.4, fit.court)
  tier([...plan.slice(0, 3), [47.8, 51.72], [47.8, 37], [52.67, 37], [52.67, 11.3],
    [12.45, 11.3], [12.45, 41], [17.84, 41], ...plan.slice(8)], fit.court, fit.roof)
  for (const [l, r, d, back, height] of [[4.6, 11.93, 10.17, 15.9, 50.99], [52.75, 60, 10.65, 15.9, 50.92],
    [6.21, 13.99, 41.95, 45.9, 54.99], [50.3, 57.93, 42, 47.05, 54.95]]) {
    box(l, fit.roof, -back, r, height - 0.14, -d, 0xa37d68)
    box(l - 0.09, height - 0.14, -back - 0.1, r + 0.09, height, -d + 0.1, slate, 5)
  }
  const offset = setback / (TILE / 4096)
  const inward = ([x, z]) => [x + offset * Math.sin(theta), z - offset * Math.cos(theta)]
  const corner = inward(b), end = [corner[0] + (plan[2][1] - setback) * Math.sin(theta) * 4096 / TILE,
    corner[1] - (plan[2][1] - setback) * Math.cos(theta) * 4096 / TILE]
  elevation(rowFrame(batch, inward(a), corner, -0.68), false)
  elevation(rowFrame(batch, corner, end, -0.68), true)
  for (const [l, bottom, r, top] of [[2.55, 47.36, 2.55, 47.61], [2.8, 47.61, 2.8, 48.02]]) {
    box(-l, bottom, -setback - 0.02, w + r, top, l - setback, copper)
    box(w - 0.03, bottom, -plan[2][1], w + r - 0.01, top, -setback - 0.02, copper)
  }
}
