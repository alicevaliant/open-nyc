import earcut from 'earcut'
import { panel } from '../../kit/panel.js'
import { turned } from '../../kit/profiles.js'
import { rakeBands } from '../../kit/rake.js'
import { rectReveal, sashFrame } from '../../kit/sash.js'
import { TILE } from '../../geo.js'
import { rowFrame } from '../../row-frame.js'

const stone = 0xafa89f, ash = 0x978e85, trim = 0xddd4c6, shadow = 0x675f5a
const slate = 0x546674, copper = 0x71948c, glass = 0x384854

// Work across the two outer gables. The inset court is not quite parallel
// to this baseline; the masonry below uses each mapped wall's own frame.
function mass(batch, { ring, fit }) {
  const { face, length } = rowFrame(batch, ring[10], ring[1], -0.68)
  const k = TILE / 4096, [x, z] = ring[10]
  const u = (ring[1][0] - x) * k / length, v = (ring[1][1] - z) * k / length
  const [A, B, C, D, E, F, G, H, I, J, K, L, M, N, O] = ring.map(([a, b]) =>
    [((a - x) * u + (b - z) * v) * k, ((a - x) * v - (b - z) * u) * k])
  const pt = ([x, d], h) => [x, h, -d]
  const to = ([x, d], [a, b], t) => [x + (a - x) * t, d + (b - d) * t]
  const slice = (p, q, d) => to(p, q, (d - p[1]) / (q[1] - p[1]))
  const right = d => slice(B, C, d)
  const wall = (p, q, h, t = h, base = -1.4) =>
    face([pt(p, base), pt(q, base), pt(q, t), pt(p, h)], ash)
  const slope = (l, r, h, p, q, t) => face([pt(l, h), pt(r, h), pt(q, t), pt(p, t)], slate, 5)
  const wing = (p, q, l, r, peak) => {
    const mid = to(p, q, 0.5), c = to(l, r, 0.5)
    wall(p, mid, fit.eave, peak)
    wall(mid, q, peak, fit.eave)
    slope(p, l, fit.eave, mid, c, peak)
    slope(mid, c, peak, q, r, fit.eave)
    face([pt(l, fit.eave), pt(l, fit.shoulder), pt(c, peak)], slate, 5)
    face([pt(r, fit.eave), pt(r, fit.shoulder), pt(c, peak)], slate, 5)
  }
  const l = slice(K, J, 5.5), r = right(5.5), lm = [M[0], 5.5], rn = [N[0], 5.5], ro = [O[0], 5.5]
  // Gables terminate at the common shallow roof. The short returns
  // wrap the wing slope into the slates above the entrance range.
  wing(K, L, l, lm, fit.shoulder)
  wing(A, B, ro, r, fit.shoulder)
  wall(K, l, fit.eave)
  wall(B, r, fit.eave)
  for (const [p, q, t] of [[L, M, lm], [A, O, ro]]) {
    face([pt(p, fit.eave), pt(q, fit.eave), pt(t, fit.eave)], slate, 5)
    face([pt(q, fit.eave), pt(t, fit.eave), pt(t, fit.shoulder)], slate, 5)
  }
  slope(M, N, fit.eave, lm, rn, fit.shoulder)
  slope(N, O, fit.eave, rn, ro, fit.shoulder)
  const split = [G[0], 13.4], west = slice(K, J, 13.4)
  // Share every shoulder and ridge vertex with the adjoining pitches.
  // Rounding a single long edge separately opens slivers at these joins.
  const shoulder = [l, to(l, lm, 0.5), lm, rn, ro, to(ro, r, 0.5), r]
  for (let i = 1; i < shoulder.length; i++) {
    face([pt(shoulder[i - 1], fit.shoulder), pt(shoulder[i], fit.shoulder), pt(split, fit.ridge)], slate, 5)
  }
  face([pt(west, fit.ridge), pt(split, fit.ridge), pt(l, fit.shoulder)], slate, 5)
  face([pt(split, fit.ridge), pt(right(13.4), fit.ridge), pt(r, fit.shoulder)], slate, 5)
  wall(l, west, fit.shoulder, fit.ridge)
  wall(r, right(13.4), fit.shoulder, fit.ridge)
  // A low strip lies inside the west notch. Only the taller eastern
  // volume carries the second pitch to the rear break.
  wall(west, split, fit.ridge, fit.ridge, fit.court)
  const b = slice(G, F, 21.8)
  const m = (G[1] - 13.4) / (21.8 - 13.4), hip = fit.ridge * (1 - m) + fit.hip * m
  slope(split, right(13.4), fit.ridge, G, right(G[1]), hip)
  slope(G, right(G[1]), hip, b, right(21.8), fit.hip)
  wall(split, G, fit.ridge, hip, fit.court)
  wall(G, b, hip, fit.hip)
  wall(right(13.4), right(21.8), fit.ridge, fit.hip)
  for (const [p, q] of [[west, J], [J, I], [I, H], [H, G]]) wall(p, q, fit.court)
  for (const poly of [[west, split, I, J], [split, G, H, I]]) face(poly.map(p => pt(p, fit.court)), slate, 5)
  const edge = [F[0], 24.5], end = to(D, C, (F[0] - D[0]) / (C[0] - D[0]))
  slope(b, right(21.8), fit.hip, edge, right(24.5), 15.2)
  wall(right(21.8), right(24.5), fit.hip, 15.2)
  const step = fit.hip + (15.2 - fit.hip) * (F[1] - 21.8) / 2.7
  wall(b, F, fit.hip, step)
  wall(F, edge, step, 15.2, fit.west)
  wall(edge, right(24.5), 15.2, 15.2, fit.rear)
  slope(edge, right(24.5), fit.rear, end, C, fit.rear)
  slope(E, F, fit.west, D, end, fit.west)
  wall(edge, end, fit.west, fit.west, fit.rear)
  for (const [l, r] of [[E, F], [D, E], [D, end]]) wall(l, r, fit.west)
  wall(right(24.5), C, fit.rear)
  wall(end, C, fit.rear)
}

function cut(f, outline, openings, z, color) {
  const points = outline.slice(), starts = []
  for (const hole of openings) {
    starts.push(points.length)
    points.push(...hole)
  }
  const ids = earcut(points.flat(), starts)
  for (let j = 0; j < ids.length; j += 3) f.face(ids.slice(j, j + 3).map(i => [...points[i], z]), color)
}

const rect = (l, y, r, h) => [[l, y], [r, y], [r, h], [l, h]]
function reveal({ face }, shape, z, back, c = shadow) {
  let a = shape.at(-1)
  for (const b of shape) {
    face([[...a, back], [...b, back], [...b, z], [...a, z]], c)
    a = b
  }
}

function lights(f, x, w, y, h, n, z) {
  const l = x - w / 2, r = x + w / 2, b = z - 0.28
  panel(f, l, y, r, h, b, glass, 9.375)
  rectReveal(f, l, y, r, h, { from: b, to: z, color: stone, light: [1, 0.8, 0.45, 0.66] })
  sashFrame(f, l, y, r, h, {
    stiles: [0.065, b + 0.014, shadow], rails: [0.084, b + 0.018, shadow], at: [y, h - 0.084],
  })
  // The two full-depth piers separate the pairs from the single centre
  // light. One such pier divides the four attic lights into two pairs.
  for (let j = 1; j < n; j++) {
    const pier = n === 5 ? j === 2 || j === 3 : n === 4 && j === 2
    const p = l + w * j / n, d = pier ? 0.125 : 0.069
    f.box(p - d, y, b, p + d, h, pier ? z : z - 0.108, trim)
  }
  if (h < 14) {
    const t = h - 0.845
    f.box(l, t, b, r, t + 0.11, z - 0.09, trim)
  }
  const rail = y + (h < 14 ? 0.68 : 0.71)
  f.box(l, rail, b, r, rail + 0.058, b + 0.064, shadow)
  f.box(l - 0.06, y - 0.077, b, r + 0.06, y, z + 0.085, shadow)
  return rect(l, y, r, h)
}

function arch(f, x, z, entry = false) {
  const r = entry ? 1.56 : 1.18, rise = entry ? 1.96 : 1.41
  const y = entry ? 0.1 : 0.89, spring = 2.31, b = z - (entry ? 1.14 : 0.34)
  const curve = (i, d) => {
    const a = Math.PI * i / 16
    return [x + (r + d) * Math.cos(a), spring + (rise + d) * Math.sin(a)]
  }
  const hole = [[x - r, y], [x + r, y]]
  for (let i = 0; i <= 16; i++) hole.push(curve(i, 0))
  reveal(f, hole, z, b, ash)
  cut(f, hole, [], b, entry ? 0x262628 : glass)
  for (let i = 0; i < 16; i++) {
    for (const [inner, outer, back, depth, color] of [[0, 0.11, 0, 0.05, stone], [0.11, 0.23, 0.05, 0.137, trim]]) {
      const p = curve(i, inner), q = curve(i + 1, inner)
      f.face([p, q, curve(i + 1, outer), curve(i, outer)].map(t => [...t, z + depth]), color)
      f.face([[...p, z + back], [...q, z + back], [...q, z + depth], [...p, z + depth]], shadow)
    }
    const p = curve(i, 0.23), q = curve(i + 1, 0.23)
    f.face([[...p, z], [...q, z], [...q, z + 0.137], [...p, z + 0.137]], ash)
  }
  for (const d of [-1, 1]) {
    const c = x + d * (r + 0.108)
    f.box(c - 0.108, y, z, c + 0.108, spring, z + 0.077, trim)
    f.box(c - 0.16, spring - 0.113, z, c + 0.16, spring, z + 0.182, stone)
  }
  f.box(x - r, spring - 0.111, b, x + r, spring, b + 0.16, entry ? shadow : trim)
  f.box(x - 0.055, y, b, x + 0.055, spring + rise, b + 0.134, entry ? shadow : trim)
  return hole
}

function ballFinial(f, x, z, top) {
  const profile = [[-0.05, 0.15], [0.17, 0.15], [0.22, 0.066], [0.28, 0.066],
    [0.36, 0.137], [0.45, 0.114], [0.49, 0.064]]
  turned(f, x, z, { profile: profile.map(([y, r]) => [top + y, r]), color: stone, segments: 8 })
  const rim = a => [x + 0.064 * Math.cos(a), top + 0.49, z + 0.064 * Math.sin(a)]
  for (let i = 0; i < 8; i++) f.face([rim(i * Math.PI / 4), rim((i + 1) * Math.PI / 4), [x, top + 0.51, z]], stone)
}

function gable(f, x, r, z, base, top, major, holes) {
  const outline = [[x - r, base], [x + r, base], [x + r, top - r], [x, top], [x - r, top - r]]
  cut(f, outline, holes, z, stone)
  for (const sign of [-1, 1]) {
    const e = x + r * sign
    f.face([[e, base, z], [e, top - r, z], [e, top - r, -1.77], [e, base, major ? 0 : -1.77]], ash)
    f.face([[e, top - r, z], [x, top, z], [x, top, -3], [e, top - r, -1.77]], slate, 5)
    const knee = top - r
    rakeBands(f, [e, knee], [x, top], [[-0.08, 0, z + 0.055, shadow]], { back: z + 0.12 })
    rakeBands(f, [e, knee], [x, top], [[0, 0.12, z + 0.12, trim]], { back: z - 0.3 })
    f.face([[e, knee, z - 0.3], [x, top, z - 0.3], [x, top + 0.12, z - 0.3], [e, knee + 0.12, z - 0.3]], ash)
    f.face([[e, knee - 0.08, z], [x, top - 0.08, z], [x, top - 0.08, z + 0.055], [e, knee - 0.08, z + 0.055]], shadow)
    f.box(e - 0.12, knee - 0.48, z - 0.21, e + 0.12, knee, z + 0.105, stone)
    f.box(e - 0.17, knee, z - 0.25, e + 0.17, knee + 0.135, z + 0.155, trim)
  }
  if (!major) ballFinial(f, x, z - 0.125, top)
  else {
    f.box(x - 0.17, top, z - 0.31, x + 0.17, top + 0.34, z + 0.07, stone)
    f.box(x - 0.065, top + 0.34, z - 0.2, x + 0.065, top + 1.05, z - 0.07, shadow)
    f.box(x - 0.265, top + 0.70, z - 0.2, x + 0.265, top + 0.81, z - 0.07, shadow)
  }
}

function bands({ box }, l, r, z, main) {
  for (const y of [5.35, 9.68, main ? 13.66 : 14.13]) {
    box(l, y - 0.08, z - 0.01, r, y + 0.035, z + 0.123, shadow)
    box(l, y + 0.035, z - 0.01, r, y + 0.13, z + 0.193, trim)
    box(l, y + 0.13, z - 0.01, r, y + 0.169, z + 0.122, copper)
  }
}

function side(f, l, r, eave) {
  const holes = []
  for (const offset of [0.25, 0.75]) {
    const x = l + (r - l) * offset
    holes.push(arch(f, x, 0))
    for (const [y, t] of [[5.89, 8.3], [10.12, 12.55]]) holes.push(lights(f, x, 2.38, y, t, 3, 0))
    const attic = lights(f, x, 1.76, eave + 0.08, 15.91, 2, 0.31)
    gable(f, x, 1.242, 0.31, eave - 0.12, 17.33, false, [attic])
  }
  cut(f, rect(l, -1.4, r, eave), holes, 0, stone)
  bands(f, l, r, 0, false)
  f.box(l, 13.64, 0, r, 13.73, 0.112, trim)
}

// Narrow relief letters read in the lintel, not a sign overlay.
function inscription({ face }, x) {
  const glyphs = {
    T: ['0626', '1610'], R: ['0006262404', '0420'], I: ['0020', '0626', '1016'],
    N: ['00062026'], Y: ['061326', '1310'], S: ['260603232000'], C: ['26060020'],
    H: ['0006', '0323', '2026'], O: ['0006262000'], L: ['060020'],
  }
  for (const [i, ch] of [...'TRINITY SCHOOL'].entries()) {
    for (const line of glyphs[ch] ?? []) {
      const point = j => [x - 1.928 + 0.285 * i + 0.075 * Number(line[j]), 4.825 + 0.054 * Number(line[j + 1])]
      for (let j = 2; j < line.length; j += 2) {
        const [a, b] = point(j - 2), [c, d] = point(j)
        const k = 0.019 / Math.hypot(c - a, b - d), u = k * (b - d), v = k * (c - a)
        face([[a - u, b - v, 1.054], [c - u, d - v, 1.054], [c + u, d + v, 1.054], [a + u, b + v, 1.054]], trim)
      }
    }
  }
}

function portal(f, start) {
  const { box, face } = f, x = start + 3.48, z = 0.36
  const holes = [arch(f, x, z, true), lights(f, x, 4.16, 5.89, 8.3, 5, z),
    lights(f, x, 4.16, 10.12, 12.55, 5, z), lights(f, x, 2.7, 14.32, 15.92, 4, z)]
  gable(f, x, 3.48, z, -1.4, 18.77, true, holes)
  bands(f, start, f.length, z, true)
  for (const u of [-2.802, -2.079, 2.079, 2.802]) {
    const p = x + u
    const edge = (i, y, r) => [p + r * Math.cos(i * Math.PI / 6), y, 0.744 + r * Math.sin(i * Math.PI / 6)]
    for (let i = 0; i < 12; i++) {
      face([edge(i, 0.39, 0.236), edge(i + 1, 0.39, 0.236), edge(i + 1, 4.31, 0.177), edge(i, 4.31, 0.177)], trim, 0, 0.87 + 0.13 * Math.sin(i * Math.PI / 6))
    }
    for (const [y, t, r, color] of [[-0.23, 0.39, 0.28, stone], [4.31, 4.402, 0.222, trim], [4.402, 4.51, 0.26, ash], [4.51, 4.64, 0.29, trim]]) {
      box(p - r, y, 0.744 - r, p + r, t, 0.744 + r, color)
    }
  }
  box(start + 0.12, 4.64, z, f.length - 0.12, 4.76, 1.16, trim)
  box(start + 0.13, 4.76, z, f.length - 0.13, 5.26, 1.04, ash)
  box(start + 0.07, 5.26, z, f.length - 0.07, 5.37, 1.19, trim)
  inscription(f, x)
  box(start - 0.06, 0, 0.28, start + 0.06, 15.5, 0.49, copper)
  box(start + 2.02, 16.12, z, start + 4.94, 16.24, 0.493, trim)
}

export function draw(batch, spec) {
  const { ring, fit } = spec
  mass(batch, spec)
  const frame = i => rowFrame(batch, ring[i], ring[(i + 1) % ring.length], -0.68)
  const left = frame(12), right = frame(13)
  side(left, 0, left.length - 6.96, fit.eave)
  portal(left, left.length - 6.96)
  side(right, 0, right.length, fit.eave)
  for (const i of [11, 14]) {
    const f = frame(i), w = f.length
    const openings = i === 14 ? [[1.2, 3.89], [5.89, 8.3], [10.12, 12.55]].map(([y, h]) =>
      lights(f, w / 2, 1.32, y, h, 2, 0)) : []
    cut(f, rect(0, -1.4, w, fit.eave), openings, 0, stone)
    bands(f, 0, w, 0, false)
  }
  for (const i of [0, 10]) {
    const f = frame(i)
    bands(f, 0, f.length, 0, false)
  }
}
