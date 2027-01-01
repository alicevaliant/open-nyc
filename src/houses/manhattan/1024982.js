import earcut from 'earcut'
import { TILE } from '../../geo.js'
import { rowFrame } from '../../row-frame.js'
import { panel } from '../../kit/panel.js'
import { wallPlan } from '../../facades.js'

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

function light(f, l, y, r, h, count, sharedSill) {
  const d = -0.18, mid = (h + y) / 2
  f.face([[l, y, 0], [l, y, d], [l, h, d], [l, h, 0]], shadow)
  f.face([[r, y, 0], [r, y, d], [r, h, d], [r, h, 0]], brick)
  f.face([[l, h, 0], [l, h, d], [r, h, d], [r, h, 0]], iron)
  const lip = sharedSill ? 0 : 0.05
  f.face([[l, y, lip], [l, y, d], [r, y, d], [r, y, lip]], cap)
  if (!sharedSill) panel(f, l, y - 0.064, r, y, lip, pale)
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

// Tangent of half the turn from Ninth to 44th. At projection d the
// two faces meet d * mitre beyond their common footprint vertex.
function cornerMitre([a, b, c]) {
  const x = b[0] - a[0], z = b[1] - a[1], u = c[0] - b[0], v = c[1] - b[1]
  return (z * u - x * v) / (Math.hypot(x, z) * Math.hypot(u, v) + x * u + z * v)
}

// A returned course with its back on the wall plane. Only the two
// edges meeting at the avenue corner use mitred rather than closed ends.
function course({ face, length }, l, r, y, h, d, color, mitre = 0) {
  const left = l === 0 && mitre < 0 ? l + mitre * d : l
  const right = r === length && mitre > 0 ? r + mitre * d : r
  const edge = [[l, 0], [left, d], [right, d], [r, 0]]
  const row = t => edge.map(([x, z]) => [x, t, z])
  const low = row(y), high = row(h)
  face(low, color, 0, 0.49)
  face(high, color, 0, 1.06)
  function side(i, light) {
    face([low[i], low[i + 1], high[i + 1], high[i]], color, 0, light)
  }
  if (l === left) side(0, 0.74)
  side(1, 1)
  if (r === right) side(2, 0.83)
}

// The three transverse ribs and three narrower uprights were previously
// disjoint sheets. Return them to the dark field, retaining their pitches
// and crest depths; the narrow ribs have a folded section for raking light.
function spandrel(f, l, y, r, h) {
  panel(f, l, y, r, h, 0, shadow)
  for (let j = 1; j <= 3; j++) {
    const x = l + j * (r - l) / 4, t = y + j * (h - y) / 4
    course(f, l, r, t - 0.07, t + 0.07, 0.093, cap)
    const end = s => [[x - 0.049, s, 0], [x, s, 0.116], [x + 0.049, s, 0]]
    const a = end(y), b = end(h - 0.064)
    f.face(a, brick, 0, 0.49)
    f.face(b, brick, 0, 1.06)
    f.face([a[0], a[1], b[1], b[0]], brick, 0, 0.68)
    f.face([a[1], a[2], b[2], b[1]], brick)
  }
}

function frontage(f, rows, center, n, pitch, mitre = 0) {
  const w = f.length, { box } = f
  let prev = 5.1
  for (const [i, [y, h]] of rows.entries()) {
    const cuts = openings(center, i, n, pitch, w)
    const color = i < 2 ? pale : brick
    let left = 0, solid = 0
    for (const [l, r, count] of cuts) {
      panel(f, left, y, l, h, 0, i === 0 ? pale : brick)
      light(f, l, y, r, h, count, i === 1)
      left = r
      if (count === 4 && i >= 2) {
        panel(f, solid, prev, l, y, 0, color)
        spandrel(f, l, prev, r, y)
        solid = r
      }
    }
    panel(f, solid, prev, w, y, 0, color)
    panel(f, left, y, w, h, 0, i === 0 ? pale : brick)
    prev = h
  }
  panel(f, 0, prev, w, 48.6, 0, brick)
  for (const [y, t, depth] of [[5.13, 0.16, 0.19], [6.26, 0.17, 0.12], [9.04, 0.11, 0.08], [10.18, 0.21, 0.17]]) {
    course(f, 0, w, y, y + t, depth, pale, mitre)
  }
  for (const y of [38.14, 38.52, 44.63, 44.95, 47.76, 48.19]) {
    const bands = !n ? [[0, w]] : n === 9 ? [[0, center - 2.32], [center + 8 * pitch + 2.32, w]] : [[0, center - 2.32]]
    for (const [l, r] of bands) course(f, l, r, y, y + 0.15, 0.12, cap, mitre)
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
  const mitre = cornerMitre(ring)
  const frame = (r, i) => rowFrame(m, r[i], r[(i + 1) % r.length], grade)
  for (let i = 0; i < ring.length; i++) {
    const f = frame(ring, i)
    const street = i === 0 ? 20 : i <= 3 || i === 9 ? 9 : 0
    base(m, ring[i], ring[(i + 1) % ring.length], street)
    if (i === 0) frontage(f, fit.rows, 7.1, 9, 5.6, mitre)
    else if (i === 1) frontage(f, fit.rows, 8.91, 3, 5.09, -mitre)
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
