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
  const top = (poly, color = slate, light = 1) => face(poly, color, 5, light)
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
  top([A, [-1.82, 2.77, 0.88], [-1.97, 2.77, 3.36], L], slate, 1.13)
  top([B, [12.2, 2.77, 1.26], [12.22, 2.77, 3.35], R], slate, 0.86)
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
    const at = (i, out, depth) => [x + sign * (r + out) * (1 - (i / 8) ** 2),
      spring + (1.35 * r + out) * i / 8, d - depth]
    for (let i = 0; i < 8; i++) {
      face([[x, spring, d], at(i, 0, 0), at(i + 1, 0, 0)], glass, 9.375)
      face([at(i, 0, 0.018), at(i, 0.048, 0.018), at(i + 1, 0.048, 0.018), at(i + 1, 0, 0.018)], timber)
    }
    const p = x + (r + 0.033) * sign
    box(p - 0.04, y, d - 0.055, p + 0.04, spring, d + 0.04, timber)
  }
  const dy = (spring - y) / (large ? 4 : 3)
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
    const r = h > 8 ? 2.15 : 3.8
    box(x - r, h - 0.11, d - 0.17, x + r, h + 0.11, d, timber)
  }
  for (const s of [-1, 1]) {
    for (const r of [1.43, 1.99, 2.55, 3.1, 3.69]) {
      const p = x + s * r
      box(p - 0.087, 4.65, d - 0.16, p + 0.087, 11.87 - 1.68 * r, d - 0.01, timber)
    }
    for (const [y, r] of [[8.42, 1.37], [9.18, 1.12], [9.9, 0.76]]) {
      const p = x + s * r
      face([[x, y, d - 0.11], [p, y + r * 0.84, d - 0.11], [p, y + r * 0.84 + 0.19, d - 0.11], [x, y + 0.19, d - 0.11]], timber)
    }
    const p = x + s * 3.98
    face([[x, 12.16, 2.39], [p, 5.51, 2.39], [p - s * 0.33, 5.51, 2.39], [x, 11.47, 2.39]], timber)
    face([[x, 11.47, 2.39], [p - s * 0.33, 5.51, 2.39], [p - s * 0.33, 5.51, d], [x, 11.47, d]], iron)
  }
  face([[4.46, 10.47, 2.86], [6, 10.47, 2.86], [x, 11.72, 2.86]], iron)
  for (const p of [4.98, 5.48]) box(p - 0.04, 10.47, 2.79, p + 0.04, 11.19, 2.88, timber)
  box(5.13, 8.37, 2.74, 5.33, 11.62, d, timber)
  box(5.16, 11.93, 2.69, 5.3, 12.94, 2.85, timber)
  box(4.95, 12.57, 2.66, 5.51, 12.7, 2.87, timber)
  panel(3.8, 4.68, 6.68, 5.96, d - 0.181, timber)
  for (const p of fit.lights) light(f, p, 4.77, 8.24, 1.34, d - 0.21, true)
}

function tower(f, fit) {
  const { box, face, panel } = f, x = 14.95, d = 15.46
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
  face([[12.48, 6.26, 10.59], [17.49, 6.26, 10.59], [17.49, 7.21, 12.42], [12.48, 7.21, 12.42]], slate, 5)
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
  // The projecting louver in the forward face of the spire.
  panel(14.4, 7.16, 15.5, 8.72, 12.32, iron)
  face([[14.4, 8.72, 12.32], [15.5, 8.72, 12.32], [x, 9.32, 12.32]], iron)
  for (let j = 0; j < 6; j++) box(14.43, 7.26 + 0.277 * j, 12.27, 15.47, 7.33 + 0.277 * j, 12.41, stone)
  for (const s of [-1, 1]) {
    const q = x + s * 2.53
    box(q - 0.12, 8.04, 15.09, q + 0.12, 8.89, 15.84, 0x456357)
    box(q - 0.41, 8.86, 14.88, q + 0.41, 9.34, 16.03, copper)
    const r = x + s * 0.63
    box(r - 0.09, 7.05, 12.28, r + 0.09, 8.72, 13.26, copper)
    face([[r + s * 0.16, 8.72, 12.18], [x, 9.57, 12.18], [x, 9.57, 13.51], [r + s * 0.16, 8.72, 13.51]], copper)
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
