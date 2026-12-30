import earcut from 'earcut'
import { rowFrame } from '../../row-frame.js'

const brick = 0xac6449, lightBrick = 0xcb957e, panel = 0x974937
const limestone = 0xe6d6c3, granite = 0xb1a191, trim = 0xf2e8d6
const shade = 0x7c665b, sash = 0x302e30, bronze = 0x24413f, green = 0x235249

// Unroll from the east end of East 20th, around the three narrow arches,
// then down Broadway. Tangency and radius fitted to the four map corners.
const tangent = 32.2083, radius = 4.2165, angle = 1.858805
const arcEnd = tangent + radius * angle
const widths = [tangent - 1.08, 1.08 * 2 + radius * angle, 23.5833 - 1.08]
function point(s, h, out = 0) {
  if (s <= tangent) return [s, h, out]
  const theta = Math.min((s - tangent) / radius, angle), tail = Math.max(0, s - arcEnd)
  const u = Math.cos(theta), v = Math.sin(theta)
  return [tangent + (radius + out) * v + tail * u, h, (radius + out) * u - radius - tail * v]
}

function frontage(frame) {
  const face = (pts, color, kind, tone) => frame.face(pts.map(p => point(...p)), color, kind, tone)
  function band(l, r, low, high, z, color, kind = 0) {
    face([[l, low, z], [r, low, z], [r, high, z], [l, high, z]], color, kind)
  }
  function course(l, r, y, h, z, color) {
    band(l, r, y, h, z, color)
    for (const b of [y, h]) face([[l, b, -0.01], [r, b, -0.01], [r, b, z], [l, b, z]], color, 0, b === h ? 1 : 0.71)
  }
  return { face, band, course }
}

function windowBay({ face, band }, l, r, corner, rows, bay) {
  const n = corner ? 1 : 3, x = (l + r) / 2, pitch = corner ? 1.6 : 1.49
  const a = x - n * pitch / 2, b = x + n * pitch / 2
  for (const [y, h, color] of [[11.98, 25.43, brick], [25.43, 44.15, lightBrick]]) {
    band(l, a, y, h, 0, color)
    band(b, r, y, h, 0, color)
    if (y > 25) {
      for (const t of [a - 0.37, b + 0.18]) band(t, t + 0.19, y, h, 0.012, panel)
    }
  }
  band(a, b, 11.98, 44.15, -0.28, shade)
  for (let i = 0; i <= n; i++) {
    const t = a + i * pitch
    band(t - 0.107, t + 0.107, 12.17, 42.96, 0.077, limestone)
    for (const d of [-0.107, 0.107]) {
      const p = t + d
      face([[p, 12.17, -0.25], [p, 42.96, -0.25], [p, 42.96, 0.077], [p, 12.17, 0.077]], granite)
    }
  }
  let prev = 12.13
  for (const [j, [sill, head]] of rows.entries()) {
    band(a, b, prev, sill, 0.085, limestone)
    if (sill - prev > 0.57) {
      const y = prev + 0.14, h = sill - 0.14
      band(a + 0.12, b - 0.12, y, h, 0.094, j > 3 ? 0xb96c57 : panel)
      if (corner) {
        const m = (y + h) / 2
        face([[x - 0.48, m], [x, y], [x + 0.48, m], [x, h]].map(([s,t]) => [s,t,0.105]), brick)
      }
    }
    prev = head
    for (const y of [sill, head]) face([[a, y, -0.24], [a, y, 0.085], [b, y, 0.085], [b, y, -0.24]], y === sill ? trim : granite)
    for (let i = 0; i < n; i++) {
      const p = a + pitch * i + 0.107, q = p + pitch - 0.214, m = (head + sill) / 2
      band(p, q, sill, head, -0.21, (i + j + bay) % 3 ? 0x525f68 : 0x46515b, 9.375)
      band(p, q, m - 0.058, m + 0.058, -0.162, sash)
      band(p, q, head - 0.091, head, -0.174, sash)
      if (j >= 4 && j < 7 && ((bay === 6 && corner) || (i + 2 * bay + j) % 7 === 0)) {
        band(p + 0.04, q - 0.18, sill, sill + 0.52, 0.21, granite)
        band(p + 0.12, q - 0.31, sill + 0.08, sill + 0.44, 0.23, sash)
        face([[p + 0.04, sill, 0.21], [q - 0.18, sill, 0.21], [q - 0.18, sill, -0.21], [p + 0.04, sill, -0.21]], shade)
      }
    }
  }
  band(a, b, prev, 44.15, 0.03, lightBrick)
}

function arcade({ face, band, course }, l, r, corner, bay) {
  const x = (l + r) / 2, w = corner ? 1.23 : 2.66, h = corner ? 2.08 : 2.68
  const left = x - w, right = x + w, spring = corner ? 8.63 : 7.62
  const depth = corner ? -0.96 : -0.51
  for (const [p, q] of [[l, left], [right, r]]) {
    band(p, q, -0.85, spring, 0, granite)
    band(p, q, spring, 11.98, 0, brick)
    const a = p === l ? q : p
    face([[a, -0.85, 0], [a, spring, 0], [a, spring, depth], [a, -0.85, depth]], shade)
    course(p, q, spring - 0.34, spring, 0.18, limestone)
    course(p, q, 0, 0.44, 0.12, shade)
    if (corner) {
      for (let i = 0; i < 6; i++) course(p, q, 1.04 + i * 1.23, 1.23 + i * 1.23, 0.08, trim)
    } else {
      for (let i = 1; i < 12; i++) band(p, q, i * 0.6, i * 0.6 + 0.023, 0.02, shade)
    }
  }
  band(left, right, -0.8, spring, depth, 0x34464b, 9.375)
  const n = corner ? 12 : 24
  const pt = (i, d, z) => {
    const t = i * Math.PI / n
    return [x + (w + d) * Math.cos(t), spring + (h + d) * Math.sin(t), z]
  }
  for (let i = 0; i < n; i++) {
    const a = pt(i, 0, 0), b = pt(i + 1, 0, 0)
    face([a, b, [b[0], 11.98, 0], [a[0], 11.98, 0]], brick)
    face([a, b, pt(i + 1, 0, depth), pt(i, 0, depth)], granite)
    face([[x, spring, depth], pt(i, 0, depth), pt(i + 1, 0, depth)], 0x34464b, 9.375)
    face([pt(i, 0, 0.041), pt(i + 1, 0, 0.041), pt(i + 1, 0.31, 0.041), pt(i, 0.31, 0.041)], corner || i % 2 ? trim : panel)
    if (!corner) face([pt(i, 0.42, 0.028), pt(i + 1, 0.42, 0.028), pt(i + 1, 0.55, 0.028), pt(i, 0.55, 0.028)], limestone)
  }
  const z = depth + 0.057
  for (let i = -1; i <= 1; i++) {
    const s = x + w * i / 2
    band(s - 0.042, s + 0.042, 0, spring + (i === 0 ? h : h * 0.86), z, sash)
  }
  band(left, right, spring - 0.11, spring + 0.086, z, sash)
  band(left, right, 5.52, 6.32, z, bronze)
  const door = bay === 5 || bay === 9
  if (door) {
    band(x - 1.15, x + 1.15, 0, 3.53, z + 0.018, bronze)
    for (const sign of [-1, 1]) {
      const s = x + sign * 0.53
      band(s - 0.46, s + 0.46, 0.36, 3.22, z + 0.041, 0x758387, 9.375)
      band(x + sign * 0.18 - 0.032, 1, x + sign * 0.18 + 0.032, 1.62, z + 0.057, limestone)
    }
  } else band(left, right, 0, 0.66, z + 0.02, bronze)
  const edge = bay > 7 ? 0.035 : 0.91
  face([[left, 5.57, z], [right, 5.57, z], [right, 3.98, edge], [left, 3.98, edge]], green)
  band(left, right, 3.83, 3.98, edge, bronze)
  for (const a of [left, right]) face([[a, 5.57, z], [a, 3.85, edge], [a, 3.85, z]], bronze)
}

function street(f, rows) {
  const surface = frontage(f)
  let s = 0, bay = 0
  for (const [i, width] of widths.entries()) {
    const count = i === 0 ? 4 : 3
    for (let j = 0; j < count; j++, bay++) {
      const end = s + width / count
      arcade(surface, s, end, i === 1, bay)
      windowBay(surface, s, end, i === 1, rows, bay)
      s = end
    }
  }
  const seams = [0, ...Array.from({ length: 13 }, (_, j) => tangent + j * (arcEnd - tangent) / 12), s]
  for (let i = 1; i < seams.length; i++) {
    const strip = (...args) => surface.course(seams[i - 1], seams[i], ...args)
    strip(11.82, 12.19, 0.29, limestone)
    strip(12.19, 12.32, 0.38, trim)
    strip(25.22, 25.42, 0.22, trim)
    strip(39.62, 39.98, 0.33, panel)
    strip(42.79, 43.1, 0.32, limestone)
    strip(44.03, 44.19, 0.16, shade)
  }
  for (let i = 0; i < 168; i++) surface.band(i * s / 168, (i + 0.51) * s / 168, 11.85, 12.09, 0.301, shade)
}

// Circular clusters elevated above the main roof. Support frames and
// cladding are inferred; neither tank is visible in the street photograph.
function tank({ face, box }, x, d, r, peak) {
  for (const i of [-1, 1]) for (const j of [-1, 1]) {
    const a = x + i * r * 0.52, b = -d + j * r * 0.52
    box(a - 0.1, 43.55, b - 0.1, a + 0.1, peak - 5.8, b + 0.1, sash)
  }
  const p = (i, y, extra = 0) => [x + (r + extra) * Math.cos(i * Math.PI / 8), y, -d + (r + extra) * Math.sin(i * Math.PI / 8)]
  for (let i = 0; i < 16; i++) {
    const side = (y, h, a, color) => face([p(i, y, a), p(i + 1, y, a), p(i + 1, h, a), p(i, h, a)], color)
    side(peak - 6.17, peak - 1.12, 0, i % 2 ? shade : 0x887462)
    for (const b of [5.93, 4.52, 2.85, 1.28]) side(peak - b, peak - b + 0.065, 0.024, sash)
    face([p(i, peak - 1.12), p(i + 1, peak - 1.12), [x, peak, -d]], 0x615952)
    face([p(i, peak - 6.17), p(i + 1, peak - 6.17), [x, peak - 6.17, -d]], sash)
  }
}

export function draw(batch, spec) {
  const { ring, fit } = spec
  const f = rowFrame(batch, ring[0], ring[1], -0.68)
  const { box, face } = f
  const [[x, z], [X, Z]] = ring, u = X - x, v = Z - z, scale = f.length / (u * u + v * v)
  const rear = ring.slice(5).map(([i, j]) => [((i - x) * u + (j - z) * v) * scale, ((j - z) * u - (i - x) * v) * scale])
  const roof = [[0, 0]]
  for (let i = 0; i <= 12; i++) {
    const [a, , b] = point(tangent + (arcEnd - tangent) * i / 12, 0)
    roof.push([a, b])
  }
  roof.push(...rear)
  const top = (j, y) => [roof[j][0], y, roof[j][1]]
  const idx = earcut(roof.flat())
  for (let i = 0; i < idx.length; i += 3) face(idx.slice(i, i + 3).map(j => top(j, 43.57)), 0x736e68)
  for (let i = 0; i < roof.length; i++) {
    const j = (i + 1) % roof.length
    if (i >= 14) face([top(i, -1), top(j, -1), top(j, 44.15), top(i, 44.15)], brick)
    else face([top(i, 43.57), top(j, 43.57), top(j, 44.15), top(i, 44.15)], lightBrick)
  }
  street(f, fit.rows)
  for (const [l, r, front, back, h] of fit.raises) box(l, 43.56, -back, r, h, -front, granite)
  for (const t of fit.tanks) tank(f, ...t)
}
