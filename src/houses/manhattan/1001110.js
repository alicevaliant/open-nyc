import { TILE } from '../../geo.js'
import { wallPlan } from '../../facades.js'
import { rowFrame } from '../../row-frame.js'
import { panel } from '../../kit/panel.js'
import { trimBands } from '../../kit/trim.js'
import { archHead } from '../../kit/arches.js'
import { traceryBar } from '../../kit/rake.js'
import { sashFrame } from '../../kit/sash.js'
import { bars } from '../../kit/bars.js'

const stone = 0x947972, trim = 0x775f58, base = 0x654d49, shadow = 0x392f32
const paint = 0xf1ede6, iron = 0x272932, brass = 0xc8a670, glass = 0x414554
const grade = -0.68

// Cut the wall at both jambs. The rounded pieces above each light are filled below.
function wall(f, holes) {
  const cuts = [...new Set([-0.5, 4.45, 11.7, ...holes.flatMap(([, y, , h]) => [y, h])])].sort((a, b) => a - b)
  for (let i = 1; i < cuts.length; i++) {
    const y = cuts[i - 1], t = cuts[i], ends = [0, f.length]
    for (const [l, low, r, high] of holes) if (low <= y && t <= high) ends.push(l, r)
    ends.sort((a, b) => a - b)
    for (let j = 0; j < ends.length; j += 2) panel(f, ends[j], y, ends[j + 1], t, 0, y < 4.45 ? base : stone)
  }
  for (const [l, y, r, h] of holes) {
    const corners = [[l, y], [r, y], [r, h], [l, h]]
    for (let i = 0; i < 4; i++) {
      const a = corners[i], b = corners[(i + 1) % 4]
      f.face([[...a, 0], [...b, 0], [...b, -0.33], [...a, -0.33]], i === 1 ? trim : shadow)
    }
  }
}

const lead = 0x726c62, stained = 0x26262b, spring = 8.55

function arch(f, x, center) {
  const radius = 0.65, rise = 9.45 - spring
  archHead(f, { x, spring, radius, rise, segments: 20 }, ({ band, fan, spandrel }) => {
    spandrel(9.5, stone)
    band(0, -0.13, 0, 0.04, shadow)
    band(0, 0.04, 0.12, 0.082, trim)
    band(0.12, 0.082, 0.16, -0.006, stone)
    band(-0.075, -0.13, 0, -0.13, paint)
    band(-0.075, -0.13, -0.075, -0.22, paint)
    fan(-0.22, stained, 9.375)
    for (const offset of [-0.44, -0.26]) band(offset, -0.19, offset + 0.025, -0.19, lead)
    if (center) band(0.18, 0.01, 0.25, 0.061, base)
  })
  for (let i = 1; i < 10; i++) {
    const a = Math.PI * i / 10
    const onRay = scale => [x + scale * 0.59 * Math.cos(a), spring + scale * 0.84 * Math.sin(a)]
    traceryBar(f, onRay(0.14), onRay(1), 0.023, -0.17, lead)
  }
  if (center) f.box(x - 0.108, 9.41, -0.05, x + 0.108, 9.73, 0.12, trim)
}

// Long leads with small lozenges at the joints, not a field of diagonal bars.
function light(f, x, y, radius, spring, split) {
  const l = x - radius, r = x + radius
  panel(f, l, y, r, spring, -0.22, stained, 9.375)
  const stile = split ? 0.08 : 0.045
  sashFrame(f, l, y, r, spring, {
    stiles: [stile, -0.23, -0.085, paint],
    rails: [0.075, -0.225, -0.07, paint],
    at: split ? [y, 6.31, spring - 0.075] : [y, spring - 0.075],
  })
  if (split) {
    f.box(x - 0.05, y, -0.23, x + 0.05, spring, -0.052, paint)
    sashFrame(f, l, y, r, spring, {
      rails: [0.055, -0.215, -0.115, 0xa29a8d], at: [4.07, 7.81], inset: stile,
    })
  }
  for (const a of [l + stile, r - stile - 0.09]) panel(f, a, y, a + 0.09, spring, -0.205, 0x805b35)
  const panes = split ? [[l + stile, x - 0.05], [x + 0.05, r - stile]] : [[l + stile, r - stile]]
  for (const [a, b] of panes) {
    const count = split ? 5 : 3
    for (let i = 1; i < count; i++) {
      const u = a + (b - a) * i / count
      panel(f, u - 0.012, y, u + 0.012, spring, -0.188, lead)
      for (let t = 7.71; t > y + 0.1; t -= 0.3) {
        f.face([[u, t - 0.06, -0.18], [u + 0.033, t, -0.18], [u, t + 0.06, -0.18], [u - 0.033, t, -0.18]], lead)
      }
    }
  }
}

function basement(f, p) {
  const l = p - 0.68, r = p + 0.68
  panel(f, l, 0.49, r, 1.75, -0.2, glass, 9.375)
  panel(f, l, 1.02, r, 1.75, -0.191, 0x806940)
  sashFrame(f, l, 0.49, r, 1.75, {
    stiles: [0.095, -0.21, -0.115, paint],
    rails: [0.072, -0.205, -0.11, paint], at: [0.49, 0.984, 1.678],
  })
  f.box(p - 0.074, 0.51, -0.22, p + 0.074, 1.72, -0.1, paint)
  f.box(l - 0.23, 1.75, -0.01, r + 0.23, 1.98, 0.052, base)
  bars(f, { x: p, pitch: 0.148, first: -4, count: 9 }, [[0.017, 0.49, 1.75, -0.027, 0.018, iron]])
  for (const y of [0.48, 0.62, 1.56, 1.72]) f.box(l - 0.01, y, -0.038, r + 0.01, y + 0.04, 0.024, iron)
}

function portico(f, x) {
  const { box } = f
  panel(f, x - 1.21, 0.42, x + 1.21, 3.05, -0.32, 0xdcded6)
  for (const s of [-1, 1]) {
    for (const a of [0.3, 0.88]) {
      const u = x + a * s
      for (const [y, h] of [[0.57, 1.36], [1.54, 2.89]]) box(u - 0.23, y, -0.33, u + 0.23, h, -0.287, paint)
    }
    box(x + s * 0.09 - 0.023, 1.21, -0.32, x + s * 0.09 + 0.023, 1.45, -0.22, iron)
    const p = x + s * 1.61
    box(p - 0.34, -0.13, -0.04, p + 0.34, 3.08, 0.51, base)
    box(p - 0.377, 2.94, -0.02, p + 0.377, 3.14, 0.61, trim)
    box(p - 0.044, 2.82, 0.57, p + 0.044, 3.21, 0.88, iron)
    box(p - 0.099, 2.91, 0.76, p + 0.099, 3.15, 0.96, 0xffce74)
    box(p - 0.13, 3.15, 0.72, p + 0.13, 3.22, 0.99, iron)
    box(p - 0.095, 2.88, 0.75, p + 0.095, 2.92, 0.97, iron)
    const q = x + s * 2.68
    box(q - 0.51, 0.56, -0.01, q + 0.51, 1.98, 0.12, iron)
    panel(f, q - 0.4, 0.74, q + 0.4, 1.76, 0.132, s < 0 ? 0xbac5cb : shadow)
    box(q - 0.52, 2.14, 0, q + 0.52, 2.6, 0.084, 0xd7cdc1)
  }
  for (let i = 0; i < 3; i++) box(x - 1.27, -0.05, i ? 0.59 + (i - 1) * 0.29 : -0.34, x + 1.27, 0.42 - i * 0.14, 0.59 + i * 0.29, trim)
  trimBands(f, x, x, [
    [3.05, 3.71, 2, -0.05, 0.59, base],
    [3.7, 3.86, 2.11, -0.05, 0.73, shadow],
    [3.86, 3.96, 2.16, -0.05, 0.78, trim],
  ])
  box(x - 0.41, 4.21, 0.04, x - 0.34, 4.89, 1.14, iron)
  box(x - 0.43, 4.98, 0.02, x - 0.32, 5.05, 1.28, iron)
  for (const z of [0.12, 1.04]) box(x - 0.424, 4.79, z, x - 0.33, 4.82, z + 0.085, brass)
  for (const z of [0.23, 1.02]) box(x - 0.39, 4.87, z, x - 0.36, 5.03, z + 0.03, brass)
}

function shell(m, f, [a, b, c, d], ridge) {
  const { face, box, length: w } = f
  const l = [0, 11.7, 0], r = [w, 12.28, 0], peak = [w / 2, ridge, 0]
  const backL = [-1.71, 11.7, -23.477], backR = [11.443, 12.28, -23.781], backPeak = [4.866, ridge, -23.629]
  face([l, peak, backPeak, backL], 0x736c69, 5)
  face([peak, r, backR, backPeak], 0x726c70, 5)
  face([backL, backPeak, backR], 0x965e50)
  for (const [start, end, low, high] of [[b, c, r, backR], [c, d, backR, backL], [d, a, backL, l]]) {
    const side = rowFrame(m, start, end, grade), span = side.length
    const code = wallPlan(span, 12, 1, span, 3, 0, 'blank').code
    const vertex = (p, h, u) => m.vertex(p[0] * TILE / 4096, h + grade, p[1] * TILE / 4096, 0xaa6752, 3, code, u / 2.4)
    m.quad(vertex(start, -0.5, 0), vertex(end, -0.5, span), vertex(end, high[1], span), vertex(start, low[1], 0))
    if (start === b) {
      side.box(0.43, 0, 0, 0.56, 12.34, 0.14, 0xc6c3c0)
      side.box(2.53, 8.13, 0, 3.37, 8.65, 0.24, 0x8f8981)
      for (const p of [16.5, 20.6]) {
        panel(side, p - 0.76, 3.12, p + 0.76, 8.55, 0.014, shadow)
        for (let i = 0; i < 12; i++) {
          const point = j => [p + 0.76 * Math.cos(j * Math.PI / 12), 8.55 + 0.76 * Math.sin(j * Math.PI / 12), 0.014]
          side.face([[p, 8.55, 0.014], point(i), point(i + 1)], shadow)
        }
        side.box(p - 0.86, 3, 0, p + 0.86, 3.12, 0.16, trim)
      }
    }
  }
  // Low two-step rise in the laser returns; not visible from John Street.
  box(5.29, 13.67, -11.65, 7.5, 14.87, -9.18, 0x685f5b)
  box(5.56, 14.86, -11.26, 7.23, 15.82, -9.57, 0x8c837c)
}

function gable(f, ridge) {
  const { face, box, length: w } = f, x = w / 2
  face([[0, 11.7, 0], [w, 11.7, 0], [x, ridge, 0]], stone)
  face([[x, ridge, 0], [w, 11.7, 0], [w, 12.28, 0]], stone)
  trimBands(f, 0, w, [
    [10.11, 10.11 + 0.14, -0.57, -0.03, 0.105, trim],
    [10.42, 10.42 + 0.08, -0.57, -0.03, 0.156, base],
    [11.33, 11.33 + 0.21, 0, -0.03, 0.24, trim],
    [11.54, 11.54 + 0.19, 0, -0.03, 0.43, shadow],
    [11.73, 11.73 + 0.13, 0, -0.03, 0.53, base],
  ])
  for (const s of [-1, 1]) {
    for (const [y, h, z, col] of [[-0.38, -0.2, 0.26, shadow], [-0.2, 0, 0.42, trim], [0, 0.08, 0.51, 0xbebfc0]]) {
      const edge = (dy, t) => [[x, ridge + dy, t], [x + s * (x + 0.1), 12.16 + dy, t]]
      const [a, b] = edge(y, z), [c, d] = edge(h, z), [e, g] = edge(y, -0.02), [i, j] = edge(h, -0.02)
      face([a, b, d, c], col)
      face([a, b, g, e], col, 0, 0.6)
      face([c, d, j, i], col)
      face([b, d, j, g], col)
    }
  }
  const point = (i, add, z) => [x + (1.64 + add) * Math.cos(i * Math.PI / 20), 11.84 + (1.04 + add) * Math.sin(i * Math.PI / 20), z]
  for (let i = 0; i < 20; i++) {
    face([[x, 11.84, 0.015], point(i, 0, 0.015), point(i + 1, 0, 0.015)], glass, 9.375)
    face([point(i, 0, 0.06), point(i + 1, 0, 0.06), point(i + 1, 0.17, 0.15), point(i, 0.17, 0.15)], base)
  }
  for (const u of [-0.61, 0.61]) box(x + u - 0.055, 11.84, 0, x + u + 0.055, 12.81, 0.092, paint)
  box(x - 0.14, 12.84, 0, x + 0.14, 13.21, 0.19, trim)
}

export function draw(m, { ring, fit }) {
  const f = rowFrame(m, ring[0], ring[1], grade), { box } = f
  const [left, x, right] = fit.axes, holes = [[x - 1.21, 0.42, x + 1.21, 3.05]]
  for (const p of fit.axes) {
    const y = p === x ? 3.96 : 3.16
    holes.push([p - 0.65, y, p + 0.65, 9.5])
    arch(f, p, p === x)
    light(f, p, y, 0.65, spring, true)
    for (const s of [-1, 1]) {
      const q = p + 0.81 * s
      box(q - 0.16, y, -0.04, q + 0.16, spring, 0.055, trim)
      box(q - 0.2, spring - 0.04, -0.05, q + 0.2, spring + 0.03, 0.094, base)
    }
  }
  for (const s of [-1, 1]) {
    const p = x + s * 1.31, q = x + s * 0.87
    holes.push([p - 0.205, 3.96, p + 0.205, 8.08])
    light(f, p, 3.96, 0.205, 8.08, false)
    box(q - 0.19, 3.96, 0.056, q + 0.19, 8.2, 0.29, stone)
    const u = x + s * 1.65
    box(u - 0.14, 3.96, -0.03, u + 0.14, 8.08, 0.1, trim)
    box(q - 0.27, 7.97, 0.04, q + 0.27, 8.12, 0.32, base)
    trimBands(f, p, p, [
      [8.08, 8.3, 0.7, -0.05, 0.35, trim],
      [8.3, 8.48, 0.74, -0.03, 0.44, base],
      [8.48, 8.59, 0.79, -0.02, 0.57, shadow],
    ])
  }
  for (const p of [left, right]) {
    box(p - 1, 3.02, -0.14, p + 1, 3.16, 0.18, trim)
    for (const u of [-0.81, 0.81]) box(p + u - 0.105, 2.86, 0, p + u + 0.105, 3.02, 0.13, shadow)
    holes.push([p - 0.68, 0.49, p + 0.68, 1.75])
    basement(f, p)
  }
  box(11.87, 1.64, 0, 12.51, 2.03, 0.07, 0x89765d)
  wall(f, holes)
  portico(f, x)
  shell(m, f, ring, fit.ridge)
  gable(f, fit.ridge)
}
