import earcut from 'earcut'
import { rowFrame } from '../../row-frame.js'
import { TILE } from '../../geo.js'
import { trimBands } from '../../kit/trim.js'
import { roundel } from '../../kit/roundels.js'
import { rakeBands } from '../../kit/rake.js'

const stone = 0xc5ab90, gold = 0xddc3a1, shade = 0x856a59, dark = 0x594f4a
const slate = 0x504f55, glass = 0x43454b, door = 0x302524

function panel({ face }, l, r, y, h, z = 0, color = stone, kind = 0) {
  face([[l, y, z], [r, y, z], [r, h, z], [l, h, z]], color, kind)
}

function ring(f, x, y, z, radius, w, color, segments = 20) {
  roundel(f, { x, y, segments }, ({ band }) => band(radius, z, radius + w, z, color))
}

// Line a real opening. A small offset between the two arcs produces the
// pointed heads at the three portals and the great window above them.
function opening(f, x, r, sill, spring, rise, top, depth, layers, color, pointed = false) {
  const { face } = f, n = pointed ? 16 : 8
  panel(f, x - r, x + r, sill, spring, -depth, color, color === glass ? 9.375 : 0)
  face([[x - r, sill, 0], [x + r, sill, 0], [x + r, sill, -depth], [x - r, sill, -depth]], shade)
  const point = (i, add, z) => {
    const t = i * Math.PI / n
    const u = Math.cos(t), v = Math.sin(t)
    return [x - (r + add) * u, spring + (rise + add) * v * (pointed ? 1 - Math.abs(u) * 0.36 : 1), z]
  }
  for (let i = 0; i < n; i++) {
    const a = point(i, 0, 0), b = point(i + 1, 0, 0)
    face([a, b, [b[0], top, 0], [a[0], top, 0]], stone)
    face([a, b, point(i + 1, 0, -depth), point(i, 0, -depth)], shade)
    face([[x, spring, -depth], point(i, 0, -depth), point(i + 1, 0, -depth)], color, color === glass ? 9.375 : 0)
    for (const [lo, hi, z, paint] of layers) {
      face([point(i, lo, z), point(i + 1, lo, z), point(i + 1, hi, z), point(i, hi, z)], paint)
      face([point(i, lo, z), point(i + 1, lo, z), point(i + 1, lo, 0), point(i, lo, 0)], shade)
    }
  }
  for (const dir of [-1, 1]) {
    const u = x + dir * r
    face([[u, sill, 0], [u, spring, 0], [u, spring, -depth], [u, sill, -depth]], shade)
    for (const [lo, hi, z, paint] of layers) {
      const l = u + dir * lo, h = u + dir * hi
      panel(f, l, h, sill, spring, z, paint)
      face([[l, sill, z], [l, spring, z], [l, spring, 0], [l, sill, 0]], shade)
      panel(f, l - 0.028, h + 0.028, spring - 0.14, spring + 0.024, z + 0.042, dark)
    }
  }
}

function band(f, l, r, y, h, axes, radius, spring, rise, depth, layers, color = glass) {
  let last = l
  for (const x of axes) {
    panel(f, last, x - radius, y, h)
    opening(f, x, radius, y, spring, rise, h, depth, layers, color)
    last = x + radius
  }
  panel(f, last, r, y, h)
}

function tower(f, l, r, singleSlit, axes) {
  const { box, face } = f, x = (l + r) / 2
  const pair = [x - 0.96, x + 0.96], five = [-2, -1, 0, 1, 2].map(i => x + 0.72 * i)
  const roll = [[0, 0.152, 0.123, gold]]
  panel(f, l, r, -0.45, 4.28)
  band(f, l, r, 4.28, 6.88, singleSlit ? [x + 0.45] : pair, 0.147, 5.53, 0.175, 0.27, [])
  band(f, l, r, 6.88, 10.58, pair, 0.38, 9.14, 0.42, 0.32, roll)
  panel(f, l, r, 10.58, 11.45)
  band(f, l, r, 11.45, 13.95, five, 0.219, 12.69, 0.225, 0.27, [[0, 0.128, 0.124, gold]])
  band(f, l, r, 13.95, 19.84, axes, 0.373, 18.05, 0.405, 0.52, [[0, 0.155, 0.119, gold], [0.176, 0.289, 0.192, stone]])
  panel(f, l, r, 19.84, 22.15)
  for (const u of axes) {
    for (const y of [15.3, 16.58, 17.82]) panel(f, u - 0.52, u + 0.52, y, y + 0.084, 0.138, dark)
  }
  trimBands(f, l, r, [
    [3.61, 3.61 + 0.136, 0.02, -0.04, 0.16, shade],
    [6.81, 6.81 + 0.14, 0.02, -0.04, 0.148, shade],
    [10.16, 10.16 + 0.137, 0.02, -0.04, 0.188, dark],
    [11.26, 11.26 + 0.197, 0.02, -0.04, 0.149, gold],
    [13.8, 13.8 + 0.183, 0.02, -0.04, 0.21, dark],
    [19.84, 19.84 + 0.132, 0.02, -0.04, 0.21, shade],
    [20.5, 20.5 + 0.185, 0.02, -0.04, 0.31, dark],
    [20.685, 20.685 + 0.107, 0.02, -0.04, 0.351, gold],
    [21.98, 21.98 + 0.17, 0.02, -0.04, 0.205, dark],
  ])
  for (const u of [l + 0.41, r - 0.41]) {
    for (const [y, h, z] of [[-0.45, 3.72, 0.54], [3.72, 6.92, 0.463], [6.92, 10.52, 0.381], [10.52, 13.9, 0.314], [13.9, 19.83, 0.226]]) {
      box(u - 0.397, y, -0.026, u + 0.397, h - 0.19, z, stone)
      const a = [u - 0.397, h - 0.19, z], b = [u + 0.397, h - 0.19, z]
      face([a, b, [b[0], h, z - 0.09], [a[0], h, z - 0.09]], gold)
      box(u - 0.413, h - 0.244, 0.05, u + 0.413, h - 0.181, z + 0.028, dark)
    }
    box(u - 0.115, 13.9, 0.2, u + 0.115, 19.72, 0.315, gold)
  }
}

function gable(f, x, r, spring, peak, z, paint) {
  const { face } = f
  const a = [x - r, spring, z], b = [x, peak, z], c = [x + r, spring, z]
  face([a, b, c], paint)
  for (const p of [a, c]) {
    face([p, b, [x, peak, 0], [p[0], spring, 0]], slate)
    rakeBands(f, [p[0], spring], [x, peak], [[0, -0.14, z + 0.04, dark]])
  }
}

function finial({ box }, x, y, h) {
  box(x - 0.084, y, 0.15, x + 0.084, y + h, 0.355, dark)
  box(x - 0.315, y + h * 0.53, 0.129, x + 0.315, y + h * 0.7, 0.386, dark)
  box(x - 0.19, y, 0.11, x + 0.19, y + 0.179, 0.411, dark)
}

function portals(f, axes) {
  const { box } = f
  let last = 6.34
  for (const [i, x] of axes.entries()) {
    const peak = i === 1 ? 7.61 : 7.34
    panel(f, last, x - 1.366, -0.45, 7.82)
    opening(f, x, 1.366, -0.45, 3.19, 2.026, 7.82, 0.74,
      [[0, 0.155, 0.083, gold], [0.173, 0.234, 0.144, shade], [0.246, 0.429, 0.256, stone]], shade, true)
    panel(f, x - 1.15, x + 1.15, -0.28, 2.87, -0.69, door)
    box(x - 0.034, -0.13, -0.69, x + 0.034, 2.87, -0.6, dark)
    box(x - 1.24, 2.82, -0.71, x + 1.24, 2.95, -0.55, gold)
    for (const u of [x - 1.54, x + 1.54]) {
      box(u - 0.16, -0.15, 0.045, u + 0.16, 0.92, 0.372, stone)
      for (const y of [0.86, 1.98, 3.02]) box(u - 0.17, y, 0.052, u + 0.17, y + 0.11, 0.303, shade)
    }
    box(x - 1.37, -0.11, -0.72, x + 1.37, 0.16, 0.383, shade)
    ring(f, x, 3.68, -0.51, 0.256, 0.1, gold, 12)
    gable(f, x, 1.894, 5.69, peak, 0.239, stone)
    finial(f, x, peak - 0.08, 0.812)
    last = x + 1.366
  }
  panel(f, last, 18.33, -0.45, 7.82)
}

function rose(f, x) {
  const { face, box } = f
  panel(f, 6.34, x - 2.9, 7.82, 17.78)
  panel(f, x + 2.9, 18.33, 7.82, 17.78)
  opening(f, x, 2.9, 7.82, 11.09, 4.98, 17.78, 1.03,
    [[0, 0.164, 0.092, gold], [0.194, 0.36, 0.162, stone], [0.376, 0.501, 0.221, gold], [0.52, 0.64, 0.266, shade]], glass, true)
  for (let i = 0; i < 5; i++) {
    const u = x - 2.82 + i * 1.41
    box(u - 0.066, 7.82, -1.055, u + 0.066, 11.17, -0.69, gold)
    for (const y of [9.14, 10.12, 11.02]) box(u - 0.098, y, -0.98, u + 0.098, y + 0.077, -0.63, dark)
  }
  for (const y of [9.14, 10.12]) box(x - 2.9, y, -1.04, x + 2.9, y + 0.054, -0.774, gold)
  for (const dir of [-1, 1]) {
    for (const offset of [0.704, 2.115, 1.41]) {
      const u = x + dir * offset, double = offset === 1.41
      const arc = (i, r) => [u + r * Math.cos(i * Math.PI / 12), 11.09 + (double ? 1.22 : 1.02) * r * Math.sin(i * Math.PI / 12), double ? -0.64 : -0.71]
      const size = double ? 1.304 : 0.601
      for (let i = 0; i < 12; i++) face([arc(i, size), arc(i + 1, size), arc(i + 1, size + 0.11), arc(i, size + 0.11)], gold)
    }
    ring(f, x + dir * 1.41, 12.09, -0.78, 0.482, 0.09, gold, 12)
    ring(f, x + dir * 1.73, 13.37, -0.735, 0.34, 0.084, gold, 12)
  }
  ring(f, x, 13.75, -0.756, 1.08, 0.147, gold)
  ring(f, x, 13.75, -0.702, 0.721, 0.12, stone)
  for (let i = 0; i < 6; i++) {
    const a = i * Math.PI / 3
    ring(f, x + 0.942 * Math.cos(a), 13.75 + 0.942 * Math.sin(a), -0.664, 0.123, 0.053, gold, 8)
  }
}

function crown(f, x) {
  const { box } = f
  const axes = Array.from({ length: 14 }, (_, i) => x - 5.37 + i * 0.83)
  band(f, 6.34, 18.33, 17.78, 20.45, axes, 0.239, 19.12, 0.33, 0.155, [[0, 0.123, 0.096, gold]], shade)
  for (const h of [7.75, 17.78, 20.22]) box(6.315, h, -0.156, 18.36, h + 0.12, 0.216, dark)
  for (const u of [x - 4, x + 4]) {
    box(u - 0.12, 11.01, -0.145, u + 0.12, 18.03, 0.225, gold)
    box(u - 0.209, 17.81, -0.213, u + 0.209, 21.88, 0.327, shade)
    for (const h of [17.87, 19.95, 21.47]) box(u - 0.35, h, -0.251, u + 0.35, h + 0.18, 0.431, dark)
    gable(f, u, 0.404, 21.88, 22.93, 0.414, shade)
  }
  f.face([[x - 4.01, 20.45, 0], [x + 4.01, 20.45, 0], [x + 4.01, 20.45, 0.145], [x - 4.01, 20.45, 0.145]], shade)
  gable(f, x, 4.01, 20.45, 24.98, 0.145, stone)
  ring(f, x, 22.025, 0.19, 0.65, 0.35, shade)
  ring(f, x, 22.025, 0.226, 0.79, 0.137, gold)
  for (let i = 0; i < 3; i++) ring(f, x + 0.31 * Math.sin(i * 2 * Math.PI / 3), 22.025 + 0.31 * Math.cos(i * 2 * Math.PI / 3), 0.244, 0.217, 0.075, dark, 12)
  finial(f, x, 24.89, 1.758)
}

function shell(batch, f, spec) {
  const { ring, fit } = spec, { face, length } = f
  const [a, b] = ring, s = TILE / 4096
  const ux = (b[0] - a[0]) * s / length, uz = (b[1] - a[1]) * s / length
  const p = ring.map(([x, z]) => [s * ((x - a[0]) * ux + (z - a[1]) * uz), s * ((x - a[0]) * uz - (z - a[1]) * ux)])
  function roof(poly, plane, omit = []) {
    const points = poly.map(([x, d]) => [x, plane(x, d), -d])
    const ids = earcut(poly.flat())
    for (let i = 0; i < ids.length; i += 3) face(ids.slice(i, i + 3).map(k => points[k]), slate, 5)
    for (let i = 0; i < points.length; i++) {
      if (omit.includes(i)) continue
      const a = points[i], b = points[(i + 1) % points.length]
      face([a, b, [b[0], -0.45, b[2]], [a[0], -0.45, a[2]]], stone, 0, 0.78)
    }
  }
  const plane = ([a, b, c]) => (x, d) => a + b * x + c * d
  // Split at the intersection of the measured slopes rather than assuming
  // the roof is centered on the wider tower frontage.
  function pitched(poly, pair, omitFront = false) {
    const [A, B] = pair.map(plane), gap = p => A(...p) - B(...p)
    for (const dir of [-1, 1]) {
      const part = []
      for (const [i, a] of poly.entries()) {
        const b = poly[(i + 1) % poly.length]
        if (gap(a) * dir >= 0) part.push(a)
        if (gap(a) * gap(b) < 0) {
          const t = gap(a) / (gap(a) - gap(b))
          part.push(a.map((v, j) => v + t * (b[j] - v)))
        }
      }
      // No wall between pitches: it would cut through the recessed rose.
      const omit = omitFront ? [0] : []
      for (let i = 0; i < part.length; i++) {
        const a = part[i], b = part[(i + 1) % part.length]
        if (Math.abs(gap(a)) + Math.abs(gap(b)) < 1e-6) omit.push(i)
      }
      roof(part, dir === -1 ? A : B, omit)
    }
  }
  const outer = p[25], east = p[2]
  const left = [6.34, 0], right = [18.33, 0], L = [6.34, outer[1]], R = [18.33, east[1]]
  roof([p[0], left, L, outer], () => 21.636, [0, 3])
  roof([right, p[1], east, R], () => 21.408, [0])
  for (const [lo, hi, h] of [[0, 6.34, 21.636], [18.33, length, 21.408]])
    f.box(lo, h - 0.034, -0.282, hi, 22.15, -0.012, stone)
  const corner = [p[5][0] - 0.021, p[12][1]]
  pitched([left, right, R, p[3], p[4], p[5], corner, p[12], p[13], p[14], outer, L], fit.nave, true)
  const back = [corner, p[6], p[7], p[8], p[9], p[10], p[11], p[12]]
  roof(back, () => 13.48)
  pitched(back, fit.chancel)
  // Cross roof ends at the short rear return. Keep the two ridges separate.
  pitched([[2.68, 32.21], [24.86, 32.21], [24.83, 41.5], [2.87, 41.5]], fit.cross)
  roof([outer, ...p.slice(14, 25)], plane(fit.annex))
  const side = rowFrame(batch, ring[25], ring[0], -0.68)
  tower(side, 0, side.length, false, [1.807, 3.196, 4.59])
}

export function draw(batch, spec) {
  const { ring: [a, b], fit } = spec
  const f = rowFrame(batch, a, b, -0.68)
  shell(batch, f, spec)
  tower(f, 0, 6.34, false, fit.triplets[0])
  tower(f, 18.33, f.length, true, fit.triplets[1])
  portals(f, fit.portals)
  rose(f, 12.07)
  crown(f, 12.11)
}
