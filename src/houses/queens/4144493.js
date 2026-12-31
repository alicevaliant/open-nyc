import earcut from 'earcut'
import { TILE } from '../../geo.js'
import { rowFrame } from '../../row-frame.js'
import { panel } from '../../kit/panel.js'
import { archHead } from '../../kit/arches.js'
import { bars } from '../../kit/bars.js'
import { traceryBar } from '../../kit/rake.js'
import { sashFrame } from '../../kit/sash.js'
import { trimBands } from '../../kit/trim.js'

const brick = 0xd5ad98, buff = 0xeac9ad, shade = 0x9d735e, dark = 0x463a36
const sash = 0xddc692, glass = 0x435261, iron = 0x373131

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

// The round heads inside the metalwork stop well below the shallow brick arches.
function arch(f, x, { base, spring, radius, rise, glassZ, rimZ, back }) {
  panel(f, x - radius, base, x + radius, spring, glassZ, 0x273039, 9.375)
  archHead(f, { x, spring, radius, rise, segments: 14 }, section => {
    section.fan(glassZ, 0x273039, 9.375)
    section.band(0, glassZ, 0, rimZ, dark)
    section.band(0, rimZ, 0.18, rimZ, buff)
    section.band(0.18, rimZ, 0.18, back, brick)
  })
  for (const side of [-1, 1]) {
    const u = x + side * (radius + 0.09)
    f.box(u - 0.09, base, back, u + 0.09, spring, rimZ, buff)
  }
}

function fanlight(f, x, y, z, inner, outer, run, top) {
  archHead(f, { x, spring: y, radius: inner, segments: 10 }, section => {
    section.band(0, z, 0.07, z, sash)
    section.band(outer - inner, z, outer - inner + 0.06, z, sash)
  })
  for (const s of [-1, 1]) {
    traceryBar(f, [x + s * inner * 0.5, y + inner * 0.86], [x + s * run, top], 0.074, z + 0.01, sash)
  }
}

function hallWindow(f, x) {
  arch(f, x, { base: 1.88, spring: 6.96, radius: 1.57, rise: 0.59, glassZ: 0.045, rimZ: 0.32, back: -0.01 })
  const { box } = f
  for (const s of [-1, 1]) {
    const u = x + s * 1.86
    box(u - 0.06, 1.88, -0.01, u + 0.06, 7.98, 0.16, shade)
  }
  box(x - 1.92, 7.98, -0.01, x + 1.92, 8.09, 0.16, shade)
  box(x - 1.94, 1.74, -0.02, x + 1.94, 1.88, 0.39, buff)

  // Three full rails. The higher short lights flank rather than bisect the fan.
  sashFrame(f, x - 1.57, 1.88, x + 1.57, 5.92, { rails: [0.09, 0.045, 0.16, sash], at: [2.92, 4.13, 5.38] })
  for (const r of [0.43, 0.69]) {
    sashFrame(f, x - r - 0.07, 1.88, x + r + 0.07, 5.92, { stiles: [0.07, 0.045, 0.125, 0xa48e68] })
  }
  for (const dx of [-1.57, 0.74]) panel(f, x + dx, 5.89, x + dx + 0.83, 5.96, 0.13, sash)
  fanlight(f, x, 5.92, 0.127, 0.43, 0.69, 0.78, 7.49)
}

function entrance(f) {
  const x = 9.29, left = x - 1.7, right = x + 1.7
  // Stop the brickwork behind the doors, returning the projecting sides to the glass.
  f.box(6.65, 0.69, -0.04, 12.44, 7.72, 0.34, brick)
  f.box(6.65, 0.7, 0.33, left - 0.18, 5.56, 0.85, brick)
  f.box(right + 0.18, 0.7, 0.33, 12.44, 5.56, 0.85, brick)
  f.box(6.65, 5.56, 0.33, 12.44, 7.72, 0.85, brick)
  const head = { spring: 4.51, radius: 1.7, rise: 0.64 }
  const pierFace = { face: (points, color) => f.face(points.map(([u, y]) => [u, y, 0.85]), color) }
  archHead(pierFace, { x, ...head, segments: 14 }, section => section.spandrel(5.56, brick))
  arch(f, x, { ...head, base: 0.78, glassZ: 0.38, rimZ: 0.96, back: 0.34 })
  sashFrame(f, left - 0.45, 0.78, right + 0.45, 5.56, { stiles: [0.27, 0.8, 1.04, buff] })
  trimBands(f, left, right, [
    [5.56, 5.86, 0.45, 0.8, 1.04, buff],
    [5.86, 5.99, 0.54, 0.8, 1.12, brick],
  ])
  trimBands(f, 6.65, 12.44, [
    [7.02, 7.11, 0, 0.81, 0.94, buff],
    [7.18, 7.61, 0, 0.81, 0.9, shade],
    [7.62, 7.82, 0.1, 0.81, 1.04, buff],
  ])
  bars(f, { x: 6.65, span: 5.79, count: 12, first: 0.5 }, [[0.19, 7.2, 7.59, 0.88, 0.98, brick]])

  // Paired tall doors, sidelights and the little fan over the transom.
  sashFrame(f, left, 0.78, right, 3.12, { stiles: [0.075, 0.38, 0.51, sash],
    rails: [0.095, 0.38, 0.52, sash], at: [3.06, 3.45, 4.46] })
  sashFrame(f, x - 0.98, 0.78, x + 0.98, 3.46, { stiles: [0.13, 0.38, 0.55, sash] })
  f.box(x - 0.04, 0.78, 0.38, x + 0.04, 3.06, 0.49, sash)
  fanlight(f, x, 3.53, 0.47, 0.36, 0.81, 0.92, 4.47)
  for (const dx of [-0.14, 0.14]) f.box(x + dx - 0.027, 1.71, 0.38, x + dx + 0.027, 2.16, 0.61, buff)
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
  entrance(court)
  const far = frame([23, 25.35], [23, 43.55])
  for (const y of [12.99, 16.43]) for (let j = 0; j < 5; j++) window(far, 2 + j * 3.35, y)
  for (const y of [11.5, 14.91, 18.28]) band(far, y)

  for (let i = 2; i < 10; i++) {
    const edge = frame(plan[i], plan[i + 1])
    coping(edge, hall)
    if (i === 9) {
      for (const d of fit.arches) hallWindow(edge, d - plan[9][1])
      for (const x of [0.32, 7.78, 15.21, 22.64, edge.length - 0.32]) {
        edge.box(x - 0.25, 0, 0, x + 0.25, 10.16, 0.32, brick)
        edge.box(x - 0.33, 10.08, -0.1, x + 0.33, 10.24, 0.4, buff)
      }
    } else if (edge.length > 5) {
      hallWindow(edge, edge.length / 2)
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
  const fence = frame(q, [41, 20.25])
  bars(fence, { x: 3.85, count: 2, pitch: 6.7 }, [
    [0.34, -0.08, 1.94, -0.44, 0.23, brick],
    [0.39, 1.94, 2.04, -0.49, 0.28, buff],
  ])
  for (const [edge, left, right] of [[frame(plan[1], p), 0, 16.6], [fence, 0, 13.9],
    [stair, 0, mid - 2.26], [stair, mid + 2.26, stair.length]]) {
    edge.box(left, -0.08, -0.24, right, 1.11, 0.012, brick)
    edge.box(left, 1.11, -0.29, right, 1.18, 0.067, buff)
    edge.box(left, 1.72, -0.14, right, 1.77, -0.07, iron)
    for (let x = left; x < right - 0.035; x += 0.21)
      panel(edge, x, 1.18, x + 0.035, 1.72, -0.095, iron)
  }
}
