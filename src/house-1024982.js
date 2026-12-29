import earcut from 'earcut'
import { TILE } from './geo.js'
import { rowFrame } from './row-frame.js'
import { wallPlan } from './facades.js'

const grade = -0.68, unit = TILE / 4096
const brick = 0x998375, pale = 0xe6e4db, cap = 0xb69c87, shadow = 0x584842
const iron = 0x2e2c32, glass = 0x576578, roof = 0x736e67

// Keep the map's retail shader and original footprint at street level.
function base(m, a, b, width) {
  const span = Math.hypot(b[0] - a[0], b[1] - a[1]) * unit
  const { code, left, bays } = wallPlan(span, 58, 1, width, 13, 1929, undefined, 'retail')
  const pt = ([x, z], y, u) => m.vertex(x * unit, y, z * unit, 0x978b7b, 0.72, code, u)
  m.quad(pt(b, -2, left), pt(a, -2, left + bays), pt(a, 5.1 + grade, left + bays), pt(b, 5.1 + grade, left))
}

function panel(f, l, y, r, h, z, color, kind = 0) {
  f.face([[l, y, z], [r, y, z], [r, h, z], [l, h, z]], color, kind)
}

function light(f, l, y, r, h, count) {
  const d = -0.18, mid = (h + y) / 2
  f.face([[l, y, 0], [l, y, d], [l, h, d], [l, h, 0]], shadow)
  f.face([[r, y, 0], [r, y, d], [r, h, d], [r, h, 0]], brick)
  f.face([[l, h, 0], [l, h, d], [r, h, d], [r, h, 0]], iron)
  f.face([[l, y, 0.05], [l, y, d], [r, y, d], [r, y, 0.05]], cap)
  panel(f, l, y - 0.064, r, y, 0.05, pale)
  panel(f, l, y, r, h, d, glass, 9.375)
  panel(f, l, mid - 0.034, r, mid + 0.034, -0.146, iron)
  for (let i = 1; i < count; i++) {
    const x = l + (r - l) * i / count
    panel(f, x - 0.068, y, x + 0.068, h, -0.114, iron)
  }
}

// Main windows are strips of four. In the attic each strip gives way to
// three separate openings; the masonry jambs continue past the roof line.
function openings(center, row, n, pitch, w) {
  const cuts = []
  const split = (x, number, step, half) => {
    for (let i = 0; i < number; i++) {
      const p = x + (i - (number - 1) / 2) * step
      cuts.push([p - half, p + half, 1])
    }
  }
  for (let i = 0; i < n; i++) {
    const x = center + i * pitch
    if (row < 9) cuts.push([x - 2.19, x + 2.19, 4])
    else split(x, 3, 1.57, 0.545)
  }
  if (n) split(n === 9 ? w - 3.31 : 3.26, 2, 1.94, 0.6)
  if (n === 9) split(2.16, 2, 1.84, 0.57)
  if (!n) split(w / 2, 3, 1.43, 0.45)
  return cuts.sort((a, b) => a[0] - b[0])
}

function frontage(f, rows, center, n, pitch) {
  const w = f.length, { box } = f
  let prev = 5.1
  for (const [i, [y, h]] of rows.entries()) {
    const cuts = openings(center, i, n, pitch, w)
    const color = i < 2 ? pale : brick
    panel(f, 0, prev, w, y, 0, color)
    let left = 0
    for (const [l, r, count] of cuts) {
      panel(f, left, y, l, h, 0, i === 0 ? pale : brick)
      light(f, l, y, r, h, count)
      left = r
      if (count === 4 && i >= 2) {
        panel(f, l, prev, r, y, 0.023, shadow)
        for (let j = 1; j <= 3; j++) {
          const x = l + j * (r - l) / 4, z = prev + j * (y - prev) / 4
          panel(f, l, z - 0.07, r, z + 0.07, 0.093, cap)
          panel(f, x - 0.049, prev, x + 0.049, y, 0.116, brick)
        }
      }
    }
    panel(f, left, y, w, h, 0, i === 0 ? pale : brick)
    prev = h
  }
  panel(f, 0, prev, w, 48.6, 0, brick)
  for (const [y, t, depth] of [[5.13, 0.16, 0.19], [6.26, 0.17, 0.12], [9.04, 0.11, 0.08], [10.18, 0.21, 0.17]]) {
    box(0, y, -0.03, w, y + t, depth, pale)
  }
  for (const y of [38.14, 38.52, 44.63, 44.95, 47.76, 48.19]) {
    const bands = !n ? [[0, w]] : n === 9 ? [[0, center - 2.32], [center + 8 * pitch + 2.32, w]] : [[0, center - 2.32]]
    for (const [l, r] of bands) box(l, y, -0.024, r, y + 0.15, 0.12, cap)
  }
  for (let i = 0; i < n; i++) {
    const x = center + pitch * i
    for (const dx of [-2.24, -0.79, 0.79, 2.24]) {
      box(x + dx - 0.122, 38.05, -0.03, x + dx + 0.122, 48.89, 0.15, cap)
      for (const y of [47.31, 47.63, 47.95, 48.27, 48.59]) panel(f, x + dx - 0.12, y, x + dx + 0.12, y + 0.11, 0.164, shadow)
    }
  }
}

function slab(m, ring, y) {
  const ids = ring.map(([x, z]) => m.vertex(x * unit, y + grade, z * unit, roof, 1, 5))
  m.indices.push(...earcut(ring.flat()).map(i => ids[i]))
}

export function draw(m, { ring, fit }) {
  const frame = (r, i) => rowFrame(m, r[i], r[(i + 1) % r.length], grade)
  for (let i = 0; i < ring.length; i++) {
    const f = frame(ring, i)
    const street = i === 0 ? 20 : i <= 3 || i === 9 ? 9 : 0
    base(m, ring[i], ring[(i + 1) % ring.length], street)
    if (i === 0) frontage(f, fit.rows, 7.1, 9, 5.6)
    else if (i === 1) frontage(f, fit.rows, 8.91, 3, 5.09)
    else if (i === 3) frontage(f, fit.rows, 0, 0, 0)
    else panel(f, 0, 5.1, f.length, 48.6, 0, brick)
    f.box(0, 47, -0.27, f.length, 48.6, -0.012, brick)
  }
  slab(m, ring, 47)
  const avenue = frame(ring, 0)
  for (const [l, r] of [[3, 19.8], [40.5, 57]]) {
    avenue.box(l, 46.98, -26, r, 50.3, -22.6, brick)
  }
  // The map still draws both upper parts starting at absolute y=57.
  // Close only the space below each footprint, not a second copy of either.
  for (const footprint of fit.supports) {
    for (let i = 0; i < footprint.length; i++) {
      const f = frame(footprint, i)
      panel(f, 0, 47, f.length, 57 - grade, 0, brick)
    }
  }
}
