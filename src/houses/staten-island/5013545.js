import earcut from 'earcut'
import { rowFrame } from '../../row-frame.js'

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

// Frontage frame on the west end, transverse frame on the small porch.
// Both use actual cut-outs, with a chamfer and darker inner reveal.
function endWall(face, outline, apertures, span, courses) {
  const all = outline.slice(), holes = []
  for (const [outer, inner, depth] of apertures) {
    holes.push(all.length)
    all.push(...outer)
    const middle = (p, i) => p.map((a, j) => (a + inner[i][j]) / 2)
    const mid = outer.map(middle)
    for (let i = 0; i < outer.length; i++) {
      const j = (i + 1) % outer.length
      face([[...outer[i], 0], [...outer[j], 0], [...mid[j], 0.088], [...mid[i], 0.088]],
        outer.length > 10 && i % 2 === 0 ? stone[3] : trim)
      face([[...mid[i], 0.088], [...mid[j], 0.088], [...inner[j], -0.058], [...inner[i], -0.058]], cap)
      face([[...inner[i], -0.058], [...inner[j], -0.058], [...inner[j], depth], [...inner[i], depth]], dark)
    }
    for (let i = 2; i < inner.length; i++) {
      face([inner[0], inner[i - 1], inner[i]].map(p => [...p, depth]), 0x293542, 9.375)
    }
  }
  const triangles = earcut(all.flat(), holes)
  for (let i = 0; i < triangles.length; i += 3) {
    face(triangles.slice(i, i + 3).map(k => [...all[k], 0]), stone[1])
  }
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

function rim(face, x, y, z, radius, thickness, count, color) {
  const inner = circle(x, y, radius - thickness, count), outer = circle(x, y, radius, count)
  for (let i = 0; i < count; i++) {
    const j = (i + 1) % count
    face([inner[i], inner[j], outer[j], outer[i]].map(p => [...p, z]), color)
  }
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
    [circle(cx, cy, radius + 0.52), circle(cx, cy, radius), -0.285],
    [lancet(cx, 10.51, 11.69, 12.62, 0.78), lancet(cx, 10.81, 11.61, 12.26, 0.46), -0.33],
    [lancet(9.78, 3, 5.72, 6.76, 0.625), lancet(9.78, 3.23, 5.58, 6.28, 0.35), -0.31],
    [lancet(3.45, 3, 6.83, 7.8, 0.58), lancet(3.45, 3.23, 6.71, 7.34, 0.34), -0.31],
  ]
  endWall(face, [[xl, -0.45], [xr, -0.45], [xr, yr], [cx, nave[2]], [xl, yl]], openings,
    y => [Math.max(xl, cx + (y - nave[2]) / nave[3]), Math.min(xr, cx - (y - nave[2]) / nave[4])], 13.8)
  rim(face, cx, cy, -0.192, radius, 0.079, 32, dark)
  rim(face, cx, cy, -0.162, 0.818, 0.095, 28, iron)
  for (let i = 0; i < 8; i++) {
    const t = i * Math.PI / 4, x = cx + 1.204 * Math.cos(t), y = cy + 1.204 * Math.sin(t)
    rim(face, x, y, -0.151, 0.464, 0.075, 20, dark)
    const v = circle(x, y, 0.389, 20)
    for (let j = 0; j < 20; j++) {
      face([[x, y, -0.22], [...v[j], -0.22], [...v[(j + 1) % 20], -0.22]], j % 3 ? 0x536967 : 0x617477, 9.375)
    }
  }
  for (const x of [cx - 0.21, cx + 0.21]) rim(face, x, 11.42, -0.18, 0.23, 0.048, 14, trim)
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
