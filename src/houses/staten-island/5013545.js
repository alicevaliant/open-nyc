import earcut from 'earcut'
import { rowFrame } from '../../row-frame.js'
import { roundel } from '../../kit/roundels.js'

const stone = [0x545455, 0x56575a, 0x595853, 0x494e52, 0x66615d, 0x5d5b58]
const joint = 0x787571, trim = 0x92816e, cap = 0xafa08b, dark = 0x383638
const slate = 0x969390, iron = 0x393638
const circle = (x, h, r, n = 32) => Array.from({ length: n }, (_, i) => {
  const t = i * 2 * Math.PI / n
  return [x + r * Math.cos(t), h + r * Math.sin(t)]
})
function lancet(x, sill, spring, peak, r) {
  const y = (spring + peak) / 2
  return [[x - r, sill], [x + r, sill], [x + r, spring], [x + r * 0.73, y],
    [x, peak], [x - r * 0.73, y], [x - r, spring]]
}

// The right light and the opening over the rose pinch in above each
// shoulder. Each pair gives the outer and inner edges of the same stone.
function cusped(x, sill, spring, peak, r, inset, depth) {
  const profile = [
    [1, 0, 1, 0], [0.98, 0.16, 0.87, 0.13], [0.91, 0.3, 1, 0.26],
    [0.8, 0.4, 0.94, 0.4], [0.67, 0.48, 0.74, 0.51], [0.63, 0.6, 0.45, 0.56],
    [0.54, 0.77, 0.52, 0.7], [0.33, 0.91, 0.39, 0.86],
  ]
  function contour(i, width, bottom, base, top) {
    const side = sign => [[x + sign * width, bottom], ...profile.map(p =>
      [x + sign * width * p[i], base + (top - base) * p[i + 1]])]
    return [...side(1), [x, top], ...side(-1).reverse()]
  }
  return [contour(0, r, sill, spring, peak),
    contour(2, r - inset, sill + 0.26, spring - 0.12, peak - 0.38), depth]
}

// Neither the glass under cusped stonework nor the pierced rose can be
// filled with a triangle fan from a corner.
function fill(face, outline, openings, z, color, kind = 0) {
  const points = outline.slice(), holes = []
  for (const hole of openings) {
    holes.push(points.length)
    points.push(...hole)
  }
  const triangles = earcut(points.flat(), holes)
  for (let i = 0; i < triangles.length; i += 3) {
    face(triangles.slice(i, i + 3).map(k => [...points[k], z]), color, kind)
  }
}

// Frontage frame on the west end, transverse frame on the small porch.
// Both use actual cut-outs, with a chamfer and darker inner reveal.
function endWall(face, outline, apertures, span, courses) {
  for (const [outer, inner, depth, glass = 0x293542] of apertures) {
    const middle = (p, i) => p.map((a, j) => (a + inner[i][j]) / 2)
    const mid = outer.map(middle)
    for (let i = 0; i < outer.length; i++) {
      const j = (i + 1) % outer.length
      face([[...outer[i], 0], [...outer[j], 0], [...mid[j], 0.088], [...mid[i], 0.088]],
        outer.length === 32 && i % 2 === 0 ? stone[3] : trim)
      face([[...mid[i], 0.088], [...mid[j], 0.088], [...inner[j], -0.058], [...inner[i], -0.058]], cap)
      face([[...inner[i], -0.058], [...inner[j], -0.058], [...inner[j], depth], [...inner[i], depth]], dark)
    }
    fill(face, inner, [], depth, glass, 9.375)
  }
  fill(face, outline, apertures.map(([outer]) => outer), 0, stone[1])
  // Fit the courses between the actual opening contours, not through the glass.
  for (let i = 0, y = -0.45; y < courses; i++) {
    const top = y + [0.244, 0.36, 0.255, 0.304][i % 4]
    let pieces = [span(top)]
    for (const [outer] of apertures) {
      const xs = []
      for (let j = 0; j < outer.length; j++) {
        const [a, b] = outer[j], [c, d] = outer[(j + 1) % outer.length]
        if (b >= y && b <= top) xs.push(a)
        for (const h of [y, top]) {
          if ((b < h) !== (d < h)) xs.push(a + (h - b) / (d - b) * (c - a))
        }
      }
      if (!xs.length) continue
      pieces = pieces.flatMap(([l, r]) => [[l, Math.min(r, ...xs)], [Math.max(l, ...xs), r]])
    }
    for (const [l, r] of pieces) {
      if (l + 0.05 > r) continue
      face([[l, y, 0.008], [r, y, 0.008], [r, y + 0.016, 0.008], [l, y + 0.016, 0.008]], joint)
      for (let j = 0, a = l; a + 0.055 < r; j++) {
        const k = (i * 37 + j * 13 + i * j * 7) % 41
        let b = Math.min(r, a + 0.42 + k * 0.019)
        if (b + 0.16 > r) b = r
        const z = 0.017 + (k % 4) * 0.004
        face([[a, y + 0.018, z], [b - 0.018, y + 0.018, z], [b - 0.018, top, z], [a, top, z]], stone[k % 6])
        a = b
      }
    }
    y = top
  }
}

// A shaped block across the thickness of a coping or buttress.
function block(face, profile, d, half, color) {
  fill(face, profile, [], -d - half, color)
  fill(face, profile, [], -d + half, color)
  for (let i = 0; i < profile.length; i++) {
    const a = profile[i], b = profile[(i + 1) % profile.length]
    face([[...a, -d - half], [...b, -d - half], [...b, -d + half], [...a, -d + half]],
      color, 0, b[0] > a[0] ? 0.68 : 1.08)
  }
}

function rim(face, x, y, z, radius, thickness, count, color) {
  roundel({ face }, { x, y, segments: count }, ({ band }) =>
    band(radius - thickness, z, radius, z, color))
}

export function draw(batch, spec) {
  const { box, face } = rowFrame(batch, ...spec.ring.slice(0, 2), -0.68)
  const { nave, wing, porch, rose } = spec.fit
  // x across nave or wing, d into the lot. The porch swaps axes.
  const point = ([x, y, d]) => [x, y, -d]
  const side = ([d, y, x]) => [x, y, -d]
  const ridge = (p, d) => p[0] + d * p[1]
  const roof = (p, x, d) => {
    const v = x - ridge(p, d)
    return p[2] + Math.min(v * p[3], -v * p[4])
  }
  function pitch(p, start, end, left, right, to, close) {
    const at = (i, d) => {
      const x = ridge(p, d) + i
      return to([x, roof(p, x, d), d])
    }
    for (const i of [left, right]) {
      const a = at(i, start), b = at(i, end)
      face([a, b, at(0, end), at(0, start)], slate, 0, i < 0 ? 0.82 : 1.05)
      face([a, b, [b[0], -0.45, b[2]], [a[0], -0.45, a[2]]], stone[1], 0, i < 0 ? 0.82 : 1)
      // Continue coursing over the photographed southern return and the
      // porch flanks. Side lights project beyond this thin facing layer.
      if (p === porch || (p === nave && i > 0)) {
        const endOfFace = p === nave ? 27.11 : end
        for (let y = -0.45, row = 0; y < a[1]; row++) {
          const h = Math.min(a[1], y + [0.244, 0.36, 0.255, 0.304][row % 4])
          for (let d = start, col = 0; d + 0.04 < endOfFace && h - y > 0.025; col++) {
            const k = (row * 17 + col * 31 + col * row * 5) % 43
            const t = Math.min(endOfFace, d + 0.55 + k * 0.015)
            const block = (s, height) => to([ridge(p, s) + i + Math.sign(i) * 0.014, height, s])
            face([block(d, y), block(t - 0.016, y), block(t - 0.016, h - 0.017), block(d, h - 0.017)], stone[k % 6])
            d = t
          }
          y = h
        }
      }
      const line = (j, d, lift = 0.011) => {
        const a = at(j, d)
        a[1] += lift
        return a
      }
      for (let j = 0.24; j < Math.abs(i); j += 0.206) {
        const t = Math.sign(i) * j
        face([line(t, start), line(t, end), line(t + 0.015, end), line(t + 0.015, start)], 0x827d79)
      }
      face([line(i, start, 0.076), line(i, end, 0.076), line(i * 1.014, end, 0.018), line(i * 1.014, start, 0.018)], dark)
    }
    for (const d of close) {
      const a = at(left, d), b = at(right, d)
      face([a, at(0, d), b], stone[1])
      face([a, b, [b[0], -0.45, b[2]], [a[0], -0.45, a[2]]], stone[0])
    }
  }
  const left = -6.075, right = 6.105
  pitch(nave, 0, 33.37, left, right, point, [33.37])
  pitch(wing, 27.11, 45.17, -3.57, 3.66, point, [27.11, 45.17])
  box(13.13, -0.45, -33.35, 13.75, 5.81, -27.14, stone[0])
  pitch(porch, 12.19, 18.143, -2.07, 2.07, side, [])

  const [cx, cy, radius] = rose, xl = cx + left, xr = cx + right
  const yl = roof(nave, xl, 0), yr = roof(nave, xr, 0)
  const openings = [
    [circle(cx, cy, radius + 0.52), circle(cx, cy, radius), -0.285, 0x536967],
    cusped(cx, 10.51, 11.29, 12.62, 0.78, 0.32, -0.33),
    cusped(9.78, 3, 5.55, 6.76, 0.625, 0.275, -0.31),
    [lancet(3.45, 3, 6.83, 7.8, 0.58), lancet(3.45, 3.23, 6.71, 7.34, 0.34), -0.31],
  ]
  endWall(face, [[xl, -0.45], [xr, -0.45], [xr, yr], [cx, nave[2]], [xl, yl]], openings,
    y => [Math.max(xl, cx + (y - nave[2]) / nave[3]), Math.min(xr, cx - (y - nave[2]) / nave[4])], 13.8)
  // Continuous stone web behind the alternating voussoirs. Return the
  // cut edges to the glass, which sits farther back in the central light.
  roundel({ face }, { x: cx, y: cy, segments: 32 }, ({ band }) => {
    band(radius, -0.1, 1.66, -0.08, trim)
    band(1.66, -0.08, 1.66, -0.162, dark)
  })
  const lights = [circle(cx, cy, 0.71, 24)]
  roundel({ face }, { x: cx, y: cy, segments: 24 }, ({ band }) => {
    band(0.71, -0.162, 0.67, -0.202, trim)
    band(0.67, -0.202, 0.67, -0.285, iron)
  })
  for (let i = 0; i < 8; i++) {
    const t = i * Math.PI / 4, x = cx + 1.204 * Math.cos(t), y = cy + 1.204 * Math.sin(t)
    lights.push(circle(x, y, 0.4, 16))
    roundel({ face }, { x, y, segments: 16 }, ({ band, disc }, j) => {
      band(0.4, -0.162, 0.37, -0.188, trim)
      band(0.37, -0.188, 0.37, -0.22, iron)
      disc(0.37, -0.22, j % 3 ? 0x536967 : 0x617477, 9.375)
    })
  }
  fill(face, circle(cx, cy, 1.66), lights, -0.162, stone[5])
  box(cx - 0.74, cy - 0.026, -0.204, cx + 0.74, cy + 0.026, -0.129, iron)
  const porchFace = (pts, ...args) => face(pts.map(([x, y, z]) => side([x, y, 18.143 + z])), ...args)
  const px = ridge(porch, 18.143), pl = px - 2.07, pr = px + 2.07
  endWall(porchFace, [[pl, -0.45], [pr, -0.45], [pr, roof(porch, pr, 18.143)], [px, porch[2]],
    [pl, roof(porch, pl, 18.143)]], [[circle(px, 5.66, 0.664), circle(px, 5.66, 0.493), -0.206]],
    y => [Math.max(pl, px + (y - porch[2]) / porch[3]), Math.min(pr, px - (y - porch[2]) / porch[4])], 6.97)
  for (let i = 0; i < 5; i++) {
    const t = i * Math.PI * 0.4
    rim(porchFace, px + 0.269 * Math.sin(t), 5.66 + 0.269 * Math.cos(t), -0.119, 0.194, 0.06, 12, trim)
  }

  // Slate steps under the offset stone copings. The high rib carries a
  // pierced wheel while the front and trailing ends carry crosses.
  function coping(p, d, l, r, to, lift) {
    for (const edge of [l, r]) {
      const at = (t, z, h) => {
        const x = ridge(p, d) + edge * t
        return to([x, roof(p, x, d) + h, d + z])
      }
      const count = Math.ceil(Math.abs(edge) * 2.85)
      for (let i = 0; i < count; i++) {
        const a = i / count, b = (i + 1) / count
        const h = lift + (i % 2 ? 0.028 : 0)
        face([at(a, -0.178, h), at(b, -0.178, h), at(b, 0.178, h), at(a, 0.178, h)], i % 2 ? trim : cap)
        for (const z of [-0.178, 0.178]) {
          face([at(a, z, -0.05), at(b, z, -0.05), at(b, z, h), at(a, z, h)], i % 2 ? stone[2] : stone[4])
        }
      }
      face([at(1, -0.178, -0.05), at(1, 0.178, -0.05), at(1, 0.178, lift), at(1, -0.178, lift)], trim)
    }
  }
  coping(nave, 0, left, right, point, 0.46)
  coping(nave, 26.46, left, right, point, 0.24)
  coping(nave, 33.37, left, right, point, 0.32)
  coping(porch, 18.12, -2.07, 2.07, side, 0.43)
  // Two small projections about a third and two thirds down the visible
  // rake. The last slab turns up above a much broader supporting stone.
  for (const fraction of [1 / 3, 2 / 3]) {
    const x = cx + right * fraction, y = roof(nave, x, 0) + 0.46
    block(face, [[x - 0.1, y + 0.08], [x + 0.13, y - 0.22], [x + 0.23, y + 0.02],
      [x + 0.14, y + 0.23], [x - 0.01, y + 0.1]], 0, 0.13, stone[4])
  }
  block(face, [[xr - 0.41, yr - 0.65], [xr + 0.04, yr - 0.65], [xr + 0.31, yr - 0.38],
    [xr + 0.31, yr + 0.32], [xr - 0.41, yr + 0.53]], 0, 0.17, stone[4])
  block(face, [[xr - 0.12, yr + 0.28], [xr + 0.34, yr + 0.24], [xr + 0.23, yr + 0.56],
    [xr + 0.08, yr + 0.55], [xr - 0.12, yr + 0.46]], 0, 0.175, trim)
  for (const d of [0, 26.46, 33.37]) {
    const x = ridge(nave, d), z = -d
    box(x - 0.22, 14.08, z - 0.216, x + 0.22, 14.68, z + 0.216, trim)
    box(x - 0.149, 14.67, z - 0.146, x + 0.149, 14.84, z + 0.146, cap)
    if (d === 26.46) {
      box(x - 0.085, 14.77, z - 0.078, x + 0.085, 15.28, z + 0.078, trim)
      rim(face, x, 15.55, z, 0.39, 0.105, 20, trim)
      box(x - 0.065, 15.2, z - 0.065, x + 0.065, 15.91, z + 0.065, trim)
      box(x - 0.326, 15.49, z - 0.07, x + 0.326, 15.61, z + 0.07, trim)
    } else {
      box(x - 0.082, 14.81, z - 0.081, x + 0.082, 15.97, z + 0.081, cap)
      box(x - 0.438, 15.49, z - 0.088, x + 0.438, 15.65, z + 0.088, cap)
      if (d) rim(face, x, 15.58, z, 0.272, 0.09, 16, cap)
    }
  }
  box(17.91, 7.15, -px - 0.198, 18.32, 7.83, -px + 0.198, trim)
  box(18.04, 7.82, -px - 0.051, 18.18, 8.61, -px + 0.051, cap)
  box(18.04, 8.31, -px - 0.255, 18.18, 8.42, -px + 0.255, cap)

  // Buttress setbacks reach the outer envelope, not the inset wall plane.
  for (const sign of [-1, 1]) {
    const sideX = sign < 0 ? xl : xr
    for (const d of [0.44, 7.34, 11.64, 15.96, 20.26, 24.56]) {
      const x = sideX + d * nave[1]
      // The two clear south shoulders finish below the lancet heads,
      // with two sloping stones instead of a stack of horizontal shelves.
      if (sign > 0 && (d === 15.96 || d === 20.26)) {
        box(x - 0.04, -0.45, -d - 0.32, x + 0.73, 3.58, -d + 0.32, stone[2])
        // The upper courses turn the corner beneath the weathering.
        for (const [low, high, color] of [[2.37, 2.77, stone[4]], [2.79, 3.1, stone[3]], [3.12, 3.56, stone[5]]]) {
          box(x, low, -d - 0.33, x + 0.745, high, -d + 0.33, color)
        }
        block(face, [[x - 0.04, 3.58], [x + 0.73, 3.58], [x + 0.73, 3.72], [x - 0.04, 4.49]],
          d, 0.32, stone[0])
        for (let step = 0; step < 2; step++) {
          const a = x - 0.03 + step * 0.4, y = 4.61 - step * 0.4
          block(face, [[a, y - 0.14], [a + 0.4, y - 0.54], [a + 0.42, y - 0.38], [a, y]],
            d, 0.355, step ? trim : cap)
        }
        continue
      }
      for (const [low, high, reach] of [[-0.45, 2.71, 0.73], [2.71, 4.43, 0.55], [4.43, 5.83, 0.32]]) {
        const l = sign > 0 ? x - 0.04 : x - reach, r = sign > 0 ? x + reach : x + 0.04
        box(l, low, -d - 0.32, r, high, -d + 0.32, stone[2])
        box(l - 0.026, high - 0.12, -d - 0.357, r + 0.026, high, -d + 0.357, trim)
      }
    }
  }
  for (const d of [18.11, 22.41]) {
    const light = lancet(d, 1.8, 4.69, 5.48, 0.47)
    const rim = lancet(d, 1.62, 4.78, 5.74, 0.64)
    const edge = ([t, y], offset) => [xr + t * nave[1] + offset, y, -t]
    for (let i = 0; i < light.length; i++) {
      const j = (i + 1) % light.length
      face([edge(light[i], 0.027), edge(light[j], 0.027), edge(rim[j], 0.132), edge(rim[i], 0.132)], trim)
      if (i > 1) face([light[0], light[i - 1], light[i]].map(p => edge(p, 0.027)), 0x2e3439, 9.375)
    }
    const x = xr + d * nave[1]
    box(x, 1.8, -d - 0.028, x + 0.069, 5.43, -d + 0.028, dark)
    for (const y of [2.74, 3.74, 4.72]) box(x, y, -d - 0.462, x + 0.082, y + 0.031, -d + 0.462, dark)
  }
}
