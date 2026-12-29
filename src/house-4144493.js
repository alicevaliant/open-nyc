import earcut from 'earcut'
import { TILE } from './geo.js'
import { rowFrame } from './row-frame.js'

const brick = 0xd5ad98, buff = 0xeac9ad, shade = 0x9d735e, dark = 0x463a36
const sash = 0xddc692, glass = 0x435261, iron = 0x373131

function panel({ face }, l, y, r, h, d, color, kind = 0) {
  face([[l, y, d], [r, y, d], [r, h, d], [l, h, d]], color, kind)
}

// A narrow, inset course with a repeating row of blind panels.
function band(f, y) {
  const w = f.length, n = Math.round(w / 0.47)
  f.box(0, y, -0.02, w, y + 0.1, 0.095, buff)
  f.box(0, y + 0.58, -0.02, w, y + 0.67, 0.112, buff)
  panel(f, 0, y + 0.1, w, y + 0.58, 0.024, shade)
  for (let j = 0; j < n; j++)
    panel(f, w * j / n + 0.042, y + 0.145, w * (j + 1) / n - 0.042, y + 0.53, 0.05, brick)
}

function window(f, x, sill) {
  const h = sill + 1.52, l = x - 0.85, r = x + 0.85
  f.box(l - 0.08, sill - 0.09, -0.02, r + 0.08, h + 0.095, 0.06, shade)
  panel(f, l, sill, r, h, 0.075, glass, 9.375)
  f.box(l - 0.11, sill - 0.125, 0.02, r + 0.11, sill, 0.205, buff)
  f.box(l - 0.1, h, 0.02, r + 0.1, h + 0.14, 0.138, buff)
  f.box(l, sill + 0.49, 0.067, r, sill + 0.566, 0.123, sash)
  panel(f, x - 0.035, sill, x + 0.035, sill + 0.495, 0.105, sash)
}

// Fanlight over the divided lower lights. A much flatter segment spans the entry.
function arch(f, x, door = false) {
  const { face, box } = f
  const r = door ? 1.68 : 1.57, spring = door ? 4.64 : 5.98, base = door ? 0.78 : 1.88
  const rise = door ? 0.53 : r, z = door ? 0.87 : 0.075
  const arc = (i, margin, d) => [x + (r + margin) * Math.cos(i * Math.PI / 20),
    spring + (rise + margin) * Math.sin(i * Math.PI / 20), z + d]
  const edge = (offset) => [x + offset, spring, z + 0.057]
  panel(f, x - r, base, x + r, spring, z, 0x273039, 9.375)
  for (let i = 0; i < 20; i++) {
    face([[x, spring, z], arc(i, 0, 0), arc(i + 1, 0, 0)], 0x273039, 9.375)
    face([arc(i, 0, 0), arc(i + 1, 0, 0), arc(i + 1, 0, 0.21), arc(i, 0, 0.21)], dark)
    face([arc(i, 0, 0.21), arc(i + 1, 0, 0.21), arc(i + 1, 0.19, 0.21), arc(i, 0.19, 0.21)], buff)
    if (!door) {
      face([arc(i, -0.72, 0.043), arc(i + 1, -0.72, 0.043), arc(i + 1, -0.78, 0.043), arc(i, -0.78, 0.043)], sash)
      if (i % 4 === 2) face([edge(-0.03), edge(0.03), arc(i + 0.12, 0, 0.057), arc(i - 0.12, 0, 0.057)], sash)
    }
  }
  for (const side of [-1, 1]) {
    const u = x + side * (r + 0.1)
    box(u - 0.1, base, z - 0.074, u + 0.1, spring, z + 0.21, buff)
    box(u + side * 0.32 - 0.055, base, z - 0.074, u + side * 0.32 + 0.055, spring + rise + 0.48, z + 0.096, shade)
  }
  box(x - r - 0.48, spring + rise + 0.46, z - 0.074, x + r + 0.48, spring + rise + 0.56, z + 0.112, shade)
  box(x - r - 0.24, base - 0.12, z - 0.05, x + r + 0.24, base, z + 0.29, buff)
  for (const y of door ? [3.22, 3.58, spring] : [2.98, 4.16, 5.29, spring])
    box(x - r, y - 0.04, z, x + r, y + 0.04, z + 0.1, sash)
  for (const dx of door ? [-1.1, 0, 1.1] : [-0.77, 0, 0.77])
    box(x + dx - 0.036, base, z, x + dx + 0.036, spring, z + 0.08, sash)
  if (door) for (const dx of [-0.14, 0.14]) box(x + dx - 0.027, 1.71, z, x + dx + 0.027, 2.16, z + 0.19, buff)
}

export function draw(batch, { ring, fit }) {
  const [a, b] = ring, grade = -0.68, scale = TILE / 4096
  const f = rowFrame(batch, a, b, grade), { face, box } = f
  const u = (b[0] - a[0]) * scale / f.length, v = (b[1] - a[1]) * scale / f.length
  const plan = ring.map(([x, z]) => [((x - a[0]) * u + (z - a[1]) * v) * scale,
    ((x - a[0]) * v - (z - a[1]) * u) * scale])
  const grid = ([x, d]) => [a[0] + (u * x + v * d) / scale, a[1] + (v * x - u * d) / scale]
  const frame = (p, q) => rowFrame(batch, grid(p), grid(q), grade)
  const point = ([x, d], y) => [x, y, -d]
  function slab(loop, base, h, color) {
    const indices = earcut(loop.flat())
    for (let i = 0; i < indices.length; i += 3)
      face(indices.slice(i, i + 3).map(k => point(loop[k], h)), color)
    for (let i = 0; i < loop.length; i++) {
      const p = loop[i], q = loop[(i + 1) % loop.length]
      face([point(p, base), point(q, base), point(q, h), point(p, h)], brick, 0, q[1] < p[1] ? 0.78 : 1)
    }
  }
  function coping(edge, y, rise = 1.02) {
    edge.box(0, y, -0.31, edge.length, y + rise, -0.002, brick)
    edge.box(-0.035, y + rise - 0.09, -0.335, edge.length + 0.035, y + rise + 0.025, 0.081, buff)
  }

  // Breaks run back from 76th Avenue. The tallest storey occupies only
  // part of the teaching wing; the low hall follows the recessed lot line.
  const [low, fourth, fifth, sixth, hall] = fit.roof
  const l = d => [d * plan[11][0] / plan[11][1], d]
  const r = d => [f.length + (plan[2][0] - f.length) * d / plan[2][1], d]
  const wing = (first, last) => [l(first), r(first), r(25.35), [23, 25.35], [23, last], l(last)]
  slab(plan, -1.32, low, 0x897d73)
  slab([l(4.8), r(4.8), ...plan.slice(2, 11), [15, 51.33], [15, 47.1], l(47.1)], low, hall, 0x88827b)
  slab(wing(4.8, 47.1), hall, fourth, 0x91847c)
  slab(wing(8.2, 43.55), fourth, fifth, 0x938982)
  const peak = [[4.5, 11.55], r(11.55), r(26.05), [4.5, 26.05]]
  slab(peak, fifth, sixth, 0x887c72)
  for (const [i, p] of peak.entries()) coping(frame(p, peak[(i + 1) % 4]), sixth)
  for (const [d, h] of [[0, low], [4.8, fourth], [8.2, fifth]]) {
    const end = frame(l(d), r(d))
    coping(end, h, d ? 1.02 : 0.84)
    if (d === 4.8) {
      for (const x of [3.3, 6.35, 9.4, 12.45, 15.5])
        for (const y of fit.sills.slice(1, 4)) window(end, x, y)
      for (const y of [8.12, 11.5, 14.91]) band(end, y)
    }
  }
  for (const [p, q, h] of [[r(0), r(4.8), low], [r(4.8), r(8.2), fourth], [r(8.2), r(11.55), fifth],
    [l(43.55), l(8.2), fifth], [[23, 25.35], [23, 43.55], fifth], [[23, 43.55], l(43.55), fifth],
    [[23, 47.1], l(47.1), fourth], [[23, 43.55], [23, 47.1], fourth]]) coping(frame(p, q), h)

  const court = frame(r(0), plan[2])
  window(court, 4.46, 1.52)
  for (let i = 0; i < fit.axes.length; i++) {
    for (let j = 0; j < fit.sills.length; j++) {
      if (!i && (j < 2 || j === 5)) continue
      window(court, fit.axes[i], fit.sills[j])
    }
  }
  for (const [d, y] of [[0, 5.33], [4.8, 8.12], [4.8, 11.5], [4.8, 14.91], [8.2, 18.28], [11.55, 21.57]])
    band(frame(r(d), r(d > 11 ? 26.05 : 22.35)), y)
  court.box(6.65, 0.69, -0.04, 12.44, 7.72, 0.85, brick)
  court.box(6.55, 7.65, 0, 12.54, 7.82, 1.04, buff)
  arch(court, 9.55, true)
  const far = frame([23, 25.35], [23, 43.55])
  for (const y of [12.99, 16.43]) for (let j = 0; j < 5; j++) window(far, 2 + j * 3.35, y)
  for (const y of [11.5, 14.91, 18.28]) band(far, y)

  for (let i = 2; i < 10; i++) {
    const edge = frame(plan[i], plan[i + 1])
    coping(edge, hall)
    if (i === 9) {
      for (const d of fit.arches) arch(edge, d - plan[9][1])
      for (const x of [0.32, 7.78, 15.21, 22.64, edge.length - 0.32]) {
        edge.box(x - 0.25, 0, 0, x + 0.25, 10.16, 0.32, brick)
        edge.box(x - 0.33, 10.08, -0.1, x + 0.33, 10.24, 0.4, buff)
      }
    } else if (edge.length > 5) {
      arch(edge, edge.length / 2)
      for (const x of [0.24, edge.length - 0.24]) {
        edge.box(x - 0.18, 0.7, -0.02, x + 0.18, 10.14, 0.28, brick)
        edge.box(x - 0.24, 10.08, -0.11, x + 0.24, 10.22, 0.35, buff)
      }
    }
  }

  // A chamfer on the raised court turns the approach toward the corner.
  // Its split wall leaves a clear flight up from sidewalk grade.
  const p = [34.3, 0], q = [40.6, 6.35]
  const deck = [plan[1], p, q, [41, 20.25], plan[9], ...plan.slice(2, 9).reverse()]
  // The lane mesh stops short of the forecourt; carry the bottom riser
  // out to that paving instead of leaving a drop to the base plane.
  slab([plan[1], [17.65, -6.2], [45.38, -6.2], [45.38, 20.25], [41, 20.25], q, p],
    -1.32, -0.03, 0xbab1a1)
  slab(deck, -1.32, fit.terrace, 0xc7b8aa)
  const stair = frame(p, q), mid = stair.length / 2
  for (let j = 1; j <= 5; j++) {
    stair.box(mid - 2.26, -1.32, (j - 1) * 0.31, mid + 2.26, fit.terrace * (1 - j / 6), j * 0.31, buff)
  }
  for (const [edge, left, right] of [[frame(plan[1], p), 0, 16.6], [frame(q, [41, 20.25]), 0, 13.9],
    [stair, 0, mid - 2.26], [stair, mid + 2.26, stair.length]]) {
    edge.box(left, -0.08, -0.24, right, 1.11, 0.012, brick)
    edge.box(left, 1.11, -0.29, right, 1.18, 0.067, buff)
    edge.box(left, 1.72, -0.14, right, 1.77, -0.07, iron)
    for (let x = left; x < right - 0.035; x += 0.21)
      panel(edge, x, 1.18, x + 0.035, 1.72, -0.095, iron)
  }
}
