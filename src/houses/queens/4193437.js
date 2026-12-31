import { archHead } from '../../kit/arches.js'
import { lancetHalf } from '../../kit/lancet.js'
import { traceryBar } from '../../kit/rake.js'
import { rowFrame } from '../../row-frame.js'

const timber = 0x443635, sill = 0x958578, stucco = 0xead8bd, stone = 0x685f5b
const slate = 0x4c4a55, copper = 0x77a397, glass = 0x4b5965, iron = 0x30292b

// Local coordinates in metres: x right, h above grade and d back into the site.
function frame(batch, a, b) {
  const f = rowFrame(batch, a, b, -0.73)
  const face = (points, color, kind = 0, light = 1) =>
    f.face(points.map(([x, h, d]) => [x, h, -d]), color, kind, light)
  const box = (x, y, d, X, Y, D, color) => f.box(x, y, -D, X, Y, -d, color)
  const panel = (l, y, r, h, d, color, kind) => face([[l, y, d], [r, y, d], [r, h, d], [l, h, d]], color, kind)
  return { face, box, panel, length: f.length }
}

function mass(f, { ridge, peak, pitch, drift }) {
  const { face, box } = f
  // Keep the steep slate surfaces in the same finish as the apron, not the generic roof membrane.
  const top = (poly, color = slate, light = 1) => face(poly, color, color === slate ? 0 : 5, light)
  function wall([x, y, d], [X, Y, D]) {
    face([[x, -1.35, d], [X, -1.35, D], [X, Y, D], [x, y, d]], stone, 0, 0.87)
  }
  const spine = d => [ridge + drift * d, peak, d]
  const edge = (d, s) => [ridge + drift * d + s * 3.8, peak - pitch * 3.8, d]
  for (const side of [-1, 1]) {
    top([spine(2.42), edge(2.42, side), edge(32.45, side), spine(32.45)], slate, side < 0 ? 1.08 : 0.86)
    wall(edge(2.9, side), edge(32.45, side))
    const outer = d => [side < 0 ? -2.76 + 0.016 * (d - 3.25) : 12.41 + 0.02 * (d - 3.25), 3.77, d]
    top([edge(3.1, side), outer(3.1), outer(19.1), edge(19.1, side)], slate, side < 0 ? 1.13 : 0.9)
    wall(outer(3.25), outer(19.1))
    wall(edge(3.25, side), outer(3.25))
    for (const d of [3.05, 3.24]) {
      const [l, y] = edge(d, side), [r, h] = outer(d)
      face([[l, y, d], [r, h, d], [r, h - 0.23, d], [l, y - 0.23, d]], timber)
    }
  }
  // The front returns meet the lower roof behind the porch.
  f.panel(-1.8, -1.35, 12.12, 3.92, 3.29, stone)
  for (const [l, r] of [[-1.77, 1.45], [9.03, 12.04]]) {
    face([[l, 3.88, 3.24], [r, 3.88, 3.24], [r, r < 2 ? 5.4 : 3.93, 3.24], [l, l < 0 ? 3.94 : 5.4, 3.24]], stone)
  }
  for (const side of [-1, 1]) {
    const x = side < 0 ? -1.77 : 12.04
    for (let j = 0; j < 5; j++) {
      const y = 4.04 + j * 0.27, l = x - side * j * 0.56, r = x - side * 3
      face([[l, y, 3.21], [r, y, 3.21], [r, y + 0.021, 3.21], [l, y + 0.021, 3.21]], sill)
    }
  }
  // Cross roof: raised shoulders on both sides of the ridge.
  for (const d of [19.18, 24.3]) {
    top([[-2.55, 5.77, d], [12.5, 5.77, d], [12.5, 9.86, 21.74], [-2.55, 9.86, 21.74]], slate, d < 20 ? 1 : 0.8)
    for (const x of [-2.55, 12.5]) wall([x, 5.77, d], [x, 9.86, 21.74])
  }
  box(-2.45, -1.35, 18.85, 12.25, 5.76, 24.4, stone)
  box(-2.29, -1.35, 24.4, 8.46, 5.85, 31.61, stone)
  box(8.46, -1.35, 24.4, 11.59, 3.79, 33.35, stone)
  const apse = [edge(32.45, -1), [0.57, 5.79, 31.64], [0.82, 5.79, 33.94], [3.51, 5.79, 36.41],
    [5.94, 5.79, 36.58], [8.25, 5.79, 34.9], [8.7, 5.79, 33.33], edge(32.45, 1)]
  for (let i = 1; i < apse.length; i++) {
    top([apse[i - 1], apse[i], spine(32.45)], slate, 0.81 + i * 0.04)
    wall(apse[i - 1], apse[i])
  }
  // The annex has a shallow step, not a continuation of the tall gable.
  const hall = (d, h) => [[11.58 - 0.015 * (d - 26), h, d], [23.08 - 0.014 * (d - 18.8), h, d]]
  for (const [a, b, y, h] of [[18.74, 26.3, 3.87, 3.8], [26.3, 48.76, 3.41, 3.31]]) {
    const [l, r] = hall(a, y), [L, R] = hall(b, h)
    wall(l, r); wall(r, R); wall(R, L); wall(L, l)
    top([l, r, R, L], 0x817c72)
  }
  // Shallow hip over the bevelled entrance bay.
  const A = [-0.22, 2.77, -0.32], B = [10.54, 2.77, -0.32]
  const L = [1.45, 4.22, 2.96], R = [9.03, 4.22, 2.96]
  for (const [a, b, c, peak] of [
    [A, [-1.82, 2.77, 0.88], [-1.97, 2.77, 3.36], L],
    [B, [12.2, 2.77, 1.26], [12.22, 2.77, 3.35], R],
  ]) {
    top([a, b, c, peak])
    const lip = ([x, , d]) => [x, 2.63, d]
    face([a, b, lip(b), lip(a)], timber)
    face([b, c, lip(c), lip(b)], timber)
  }
  box(-0.22, 2.63, -0.34, 10.54, 2.78, -0.13, timber)
  // Contiguous courses avoid parallel surfaces flickering in the street view.
  const course = (a, b, p) => a.map((v, i) => v + (b[i] - v) * p)
  for (let j = 0; j < 12; j++) {
    const p = j / 12, q = (j + 1) / 12
    face([course(A, L, p), course(B, R, p), course(B, R, q), course(A, L, q)], j % 2 ? slate : 0x585562)
  }
}

function fieldstone({ face, panel }, width, height, d, step, offset = 0) {
  panel(offset, -1.35, offset + width, height, d, 0x93867b)
  // Irregular joints are illustrative. The tower has noticeably smaller stones.
  const count = Math.round(height / step), rise = height / count
  for (let j = -Math.floor(1.35 / rise); j < count; j++) {
    const y = j * rise, h = y + rise, cols = Math.round(width / (step * 1.48)) + Math.abs(j) % 2
    const seam = i => i === 0 || i === cols ? i * width / cols :
      (i + 0.26 * Math.sin(i * 47 + j * 13)) * width / cols
    for (let i = 0; i < cols; i++) {
      const l = offset + seam(i) + 0.011, r = offset + seam(i + 1) - 0.011, z = d - 0.016
      face([[l, y + 0.012, z], [r, y + 0.008, z], [r - 0.009, h - 0.016, z], [l + 0.015, h - 0.008, z]],
        0x635d59, 0, 0.81 + 0.21 * Math.sin(i * 11 + j * 57))
    }
  }
}

function doorway({ panel, box }, x, width, base, h, d) {
  const w = width / 2
  panel(x - w - 0.06, base, x + w + 0.06, h, d - 0.03, iron)
  for (const s of [-1, 1]) {
    const u = x + w * s / 2
    box(u - w * 0.48, base + 0.03, d - 0.055, u + w * 0.48, h - 0.04, d, timber)
    for (let j = 0; j < 3; j++) {
      const y = base + 0.13 + j * (h - base - 0.15) / 3
      panel(u - w * 0.36, y, u + w * 0.36, y + (h - base - 0.4) / 3, d - 0.065, 0x332827)
    }
    const p = x + 0.084 * s
    box(p - 0.012, base + 0.81, d - 0.122, p + 0.012, base + 1.07, d - 0.06, 0xb89868)
  }
  box(x - w - 0.17, -1.35, d - 0.48, x + w + 0.17, base - 0.11, d, stone)
  box(x - w - 0.1, base - 0.11, d - 0.21, x + w + 0.1, base, d, sill)
}

function light(f, x, y, h, w, d, large = false) {
  const { face, box, panel } = f, r = w / 2, spring = h - 1.35 * r
  panel(x - r, y, x + r, spring, d, glass, 9.375)
  for (const sign of [-1, 1]) {
    lancetHalf(f, { x, spring, side: sign, radius: r, rise: 1.35 * r, segments: 8 }, section => {
      section.fan(d, glass, 9.375)
      if (large) {
        section.band(0, d, 0, d - 0.13, iron)
        section.course(0, 0.075, d - 0.13, timber)
        section.band(0.075, d - 0.13, 0.075, d + 0.21, timber)
      } else section.course(0, 0.048, d - 0.018, timber)
    })
    const p = x + (r + 0.033) * sign
    box(p - 0.04, y, d - (large ? 0.13 : 0.055), p + 0.04, spring, d + (large ? 0.21 : 0.04), timber)
  }
  if (large) {
    // A full-width rail under the pointed head; the upright stops here.
    for (const t of [5.73, 7.16]) box(x - r, t - 0.026, d - 0.048, x + r, t + 0.026, d, timber)
    box(x - 0.029, y, d - 0.038, x + 0.029, 7.16, d, iron)
    return
  }
  const dy = (spring - y) / 3
  for (let t = y + dy; t < spring + 0.01; t += dy) panel(x - r, t - 0.014, x + r, t + 0.014, d - 0.009, iron)
  box(x - 0.024, y, d - 0.032, x + 0.024, h - 0.026, d, iron)
}

function entrance(f, fit) {
  const { box, length } = f
  fieldstone(f, length, 2.74, 0, 0.374)
  for (const x of [2.48, 8.25]) doorway(f, x, 1.36, 0.23, 2.6, 0)
  for (const x of fit.triple) light(f, x, 1.53, 2.59, 0.51, -0.061)
  box(4.37, 1.39, -0.173, 6.47, 1.53, 0, sill)
}

function gable(f, fit) {
  const { face, box, panel } = f, d = 2.92, x = 5.23
  panel(1.43, 2, 9.05, 5.53, d, stucco)
  face([[1.43, 5.53, d], [x, 11.98, d], [9.05, 5.53, d]], stucco)
  panel(1.43, 4.18, 9.05, 4.65, d - 0.01, slate)
  for (const h of [4.69, 5.75, 8.44]) {
    const r = h > 8 ? 2.02 : 3.8
    box(x - r, h - 0.11, d - 0.17, x + r, h + 0.11, d, timber)
  }
  for (const s of [-1, 1]) {
    for (const r of [1.43, 1.99, 2.55, 3.1, 3.69]) {
      const p = x + s * r
      box(p - 0.087, 4.65, d - 0.16, p + 0.087, 11.87 - 1.68 * r, d - 0.01, timber)
    }
    // The lowest brace lands on the tie above each light, not on the central post.
    for (const [a, y, b, h] of [[0.62, 8.44, 1.52, 9.14], [0, 8.64, 1.26, 9.61], [0, 9.2, 1, 9.96]]) {
      traceryBar(f, [x + s * a, y], [x + s * b, h], 0.19, 2.78, timber, { back: d, shade: iron })
    }
    const p = x + s * 3.98
    face([[x, 12.16, 2.39], [p, 5.51, 2.39], [p - s * 0.33, 5.51, 2.39], [x, 11.47, 2.39]], timber)
    face([[x, 11.47, 2.39], [p - s * 0.33, 5.51, 2.39], [p - s * 0.33, 5.51, d], [x, 11.47, d]], iron)
  }
  // A bowed soffit below the little triangular opening, with two shadowed panels behind it.
  archHead(f, { x, spring: 9.67, radius: 0.87, rise: 0.52, segments: 12 }, section => {
    section.band(0, 2.45, 0, 2.87, iron)
    section.band(0, 2.45, 0.17, 2.45, timber)
  })
  panel(4.57, 9.68, 5.89, 10.48, 2.84, iron)
  box(4.48, 9.57, 2.73, 5.98, 9.72, d, timber)
  box(4.56, 10.31, 2.42, 5.9, 10.49, d, timber)
  face([[4.46, 10.47, 2.86], [6, 10.47, 2.86], [x, 11.72, 2.86]], iron)
  for (const p of [4.98, 5.48]) box(p - 0.04, 10.47, 2.79, p + 0.04, 11.19, 2.88, timber)
  box(5.13, 8.37, 2.74, 5.33, 11.62, d, timber)
  box(5.16, 11.93, 2.69, 5.3, 12.94, 2.85, timber)
  box(4.95, 12.57, 2.66, 5.51, 12.7, 2.87, timber)
  box(3.76, 4.61, 2.5, 6.84, 4.77, d, timber)
  for (const p of fit.lights) light(f, p, 4.77, 8.24, 1.34, d - 0.21, true)
}

function tower(f, fit) {
  const { box, face } = f, x = 14.95, d = 15.46
  box(12.31, -1.35, 11.26, 17.38, 7.03, 18.66, stone)
  box(17.38, -1.35, 12.54, 18.52, 6.35, 17.9, stone)
  for (const p of [12.28, 17.55]) {
    box(p - 0.36, -0.35, 11.09, p + 0.36, 7.34, 12.61, stone)
    fieldstone(f, 0.72, 7.34, 11.075, 0.25, p - 0.36)
    box(p - 0.4, 7.34, 11.04, p + 0.4, 7.46, 12.64, sill)
  }
  doorway(f, 15.02, 1.06, 0.28, 2.67, 11.10)
  // Continue the sill down to the lower rendered court behind the sidewalk.
  for (let j = 1; j <= 8; j++)
    box(14.25, -1.35, 10.62 - j * 0.27, 15.79, 0.17 - 0.168 * j, 10.62 - (j - 1) * 0.27, sill)
  box(14.25, 2.65, 10.8, 15.79, 2.99, 11.27, timber)
  box(14.18, 2.99, 10.75, 15.86, 3.1, 11.28, sill)
  for (const u of [14.625, 15.355]) light(f, u, 4.04, 5.69, 0.41, 11.08)
  box(14.33, 3.91, 11.05, 15.7, 4.03, 11.25, sill)
  box(12.49, 6.09, 10.59, 17.49, 6.26, 11.71, timber)
  for (let i = -3; i <= 3; i++) box(14.9 + 0.21 * i, 5.72, 10.66, 14.99 + 0.21 * i, 6.09, 11.27, timber)
  face([[12.48, 6.26, 10.59], [17.49, 6.26, 10.59], [17.49, 7.21, 12.42], [12.48, 7.21, 12.42]], slate)
  // Keep all eight facets; successive short strips suggest folded metal courses.
  const at = (i, t) => {
    const angle = (2 * i + 1) * Math.PI / 8
    return [x + (1 - t) * 3.18 * Math.sin(angle), 7.03 + (fit.spire - 7.03) * t, d - (1 - t) * 3.18 * Math.cos(angle)]
  }
  for (let i = 0; i < 8; i++) {
    for (let j = 0; j < 30; j++) {
      const t = j / 30, u = (j + 1) / 30, points = [at(i, t), at(i + 1, t), at(i + 1, u)]
      if (j < 29) points.push(at(i, u))
      face(points, j % 2 ? copper : 0x7fab9e, 0, 0.93 + 0.15 * Math.sin(i * Math.PI / 4))
    }
  }
  box(14.91, fit.spire, 15.41, 14.99, 19.54, 15.51, timber)
  dormer(f, x)
  for (const s of [-1, 1]) {
    const q = x + s * 2.53
    box(q - 0.12, 8.04, 15.09, q + 0.12, 8.89, 15.84, 0x456357)
    box(q - 0.41, 8.86, 14.88, q + 0.41, 9.34, 16.03, copper)
  }
}

function dormer(f, x) {
  const { face, box } = f, spring = 9.32, peak = 10.25
  const half = y => 0.45 + (spring - y) * 0.12
  const side = (s, y, d) => [x + s * half(y), y, d]
  const base = 7.68
  face([side(-1, base, 12.4), side(1, base, 12.4), side(1, spring, 12.4), side(-1, spring, 12.4)], iron)
  for (const s of [-1, 1]) {
    const a = side(s, base, 12.25), b = side(s, spring, 12.25)
    face([a, b, side(s, spring, 13.3), side(s, base, 13.3)], 0x486a61)
    traceryBar(f, a, b, 0.115, 12.22, timber, { back: 12.43, shade: iron })
    const eave = x + s * 0.57
    face([[eave, spring, 12.12], [x, peak, 12.12], [x, peak, 13.51], [eave, spring, 13.51]], copper)
    traceryBar(f, [eave, spring], [x, peak], 0.063, 12.1, 0x395049, { back: 12.2, shade: iron })
  }
  // The dark round head cuts into the triangular copper face.
  const apex = [x, peak, 12.17]
  for (const s of [-1, 1]) {
    face([[x + s * 0.57, spring, 12.17], [x + s * 0.312, spring, 12.17], apex], copper)
  }
  const arc = i => [x + 0.312 * Math.cos(i * Math.PI / 10), spring + 0.29 * Math.sin(i * Math.PI / 10), 12.17]
  for (let i = 0; i < 10; i++) face([arc(i), arc(i + 1), apex], copper)
  archHead(f, { x, spring, radius: 0.312, rise: 0.29, segments: 10 }, section => {
    section.fan(12.4, iron)
    section.band(0, 12.4, 0, 12.17, iron)
    section.band(0, 12.17, 0.054, 12.1, 0x456357)
  })
  box(x - 0.71, 7.62, 12.16, x + 0.71, 7.74, 12.61, timber)
  for (let j = 1; j <= 5; j++) {
    const y = base + (spring - base) * j / 5, r = half(y)
    face([[x - r, y, 12.4], [x + r, y, 12.4], [x + r, y - 0.085, 12.23], [x - r, y - 0.085, 12.23]], slate)
  }
}

export function draw(batch, spec) {
  const { ring, fit } = spec
  const f = frame(batch, ring[0], ring[1])
  mass(f, fit)
  entrance(f, fit)
  gable(f, fit)
  for (const i of [1, 2, 23, 24]) {
    const p = frame(batch, ring[i], ring[(i + 1) % ring.length])
    fieldstone(p, p.length, 2.77, 0, 0.376)
    if (i === 1) {
      for (const x of [0.54, 1.35]) light(p, x, 1.49, 2.59, 0.61, -0.056)
      p.box(0.08, 1.36, -0.178, 1.82, 1.49, 0, sill)
    }
  }
  tower(f, fit)
  const t = frame(batch, ring[5], ring[6])
  fieldstone(t, t.length, 6.25, 0.05, 0.252)
}
