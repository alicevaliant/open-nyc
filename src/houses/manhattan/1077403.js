import earcut from 'earcut'
import { TILE } from '../../geo.js'
import { rowFrame } from '../../row-frame.js'
import { wallPlan } from '../../facades.js'

const brick = 0xac5946, red = 0x843e33, trim = 0xc98265, bevel = 0x572c2b
const stone = 0x74534a, light = 0x936b56, iron = 0x28342f, green = 0x254d43
const sash = 0xeee9dc, glass = 0x384851, roof = 0x645e5a, grade = -0.68

function rect(f, l, y, r, h, z, color, kind = 0) {
  const points = [[l, y, z], [r, y, z], [r, h, z], [l, h, z]]
  if (color === brick && z === 0) f.bond(points)
  else f.face(points, color, kind)
}

function mass(m, f, spec) {
  const { ring, fit } = spec, [a, b] = ring
  const unit = TILE / 4096
  const u = (b[0] - a[0]) * unit / f.length, v = (b[1] - a[1]) * unit / f.length
  const bond = wallPlan(f.length, fit.roof + grade, 1, f.length, 8, 1900, 'blank')
  f.bond = points => m.quad(...points.map(([x, y]) =>
    m.vertex(a[0] * unit + u * x, grade + y, a[1] * unit + v * x, brick, 3, bond.code, x / 2.4),
  ))
  const plan = ring.map(([x, z]) => [((x - a[0]) * u + (z - a[1]) * v) * unit, ((x - a[0]) * v - (z - a[1]) * u) * unit])
  function cap(points, h) {
    const indices = earcut(points.flat())
    for (let i = 0; i < indices.length; i += 3) {
      f.face(indices.slice(i, i + 3).map(j => [points[j][0], h, -points[j][1]]), roof, 5)
    }
  }
  function wall([x, d], [X, D], low, high) {
    const length = Math.hypot(X - x, D - d)
    const map = wallPlan(length, high - 0.68, 1, low < 0 ? length : 0, 8, 1900)
    const vertex = (l, depth, y, bay) => m.vertex(
      a[0] * unit + u * l + v * depth, y + grade, a[1] * unit + v * l - u * depth,
      brick, 3, map.code, bay,
    )
    m.quad(vertex(x, d, low, map.left), vertex(X, D, low, map.left + map.bays),
      vertex(X, D, high, map.left + map.bays), vertex(x, d, high, map.left))
  }
  // Stop the lower lip before the separate generated stack beginning at y=33.
  const [p, q, r, s, t] = plan
  const left = [36.2, r[1] + (s[1] - r[1]) * (36.2 - r[0]) / (s[0] - r[0])]
  const right = [s[0] + (t[0] - s[0]) * (3 - s[1]) / (t[1] - s[1]), 3]
  const back = [36.2, 3]
  cap([p, q, r, left, back, right, ...plan.slice(4)], fit.roof)
  cap([left, s, right, back], 28.95)
  wall(q, r, -0.5, fit.roof)
  wall(r, left, -0.5, fit.roof)
  wall(left, s, -0.5, 28.95)
  wall(s, right, -0.5, 28.95)
  wall(left, back, 28.95, fit.roof)
  wall(back, right, 28.95, fit.roof)
  wall(right, t, -0.5, fit.roof)
  for (let i = 4; i < plan.length; i++) wall(plan[i], plan[(i + 1) % plan.length], -0.5, fit.roof)
  f.box(4.3, fit.roof, -6.7, 11, 34.75, -0.1, red)
  f.box(4.3, 34.75, -6.7, 11, 35.94, -3.65, brick)
  f.box(6.1, 34.75, -3.48, 8.98, 42.26, -0.38, brick)
  f.box(6, 42.26, -3.58, 9.08, 42.4, -0.28, roof)
}

function window(f, l, b, r, h, z, columns) {
  rect(f, l, b, r, h, z, glass, 9.375)
  for (let i = 0; i <= columns; i++) {
    const x = l + (r - l) * i / columns, w = i === 0 || i === columns ? 0.041 : 0.014
    rect(f, x - w, b, x + w, h, z + 0.02, sash)
  }
  for (let i = 0; i <= 4; i++) {
    const y = b + (h - b) * i / 4, w = i % 2 ? 0.011 : 0.034
    rect(f, l, y - w, r, y + w, z + 0.03, sash)
  }
}

// The broad bay springs a full course below the smaller arches. Build the
// exposed soffits, alternating brick faces and a second projecting rim.
function arcade(f, fit, i, l, r) {
  const x = fit.axes[i], w = fit.radii[i], y = fit.springs[i], outer = fit.outer[i]
  const middle = i === 1, door = i === 2, base = middle ? y : door ? 3.27 : 2.37
  const { face, box } = f, z = -0.43
  const point = (j, a, d) => {
    const t = j * Math.PI / 20
    const height = fit.heads[i] + a * (fit.crowns[i] - fit.heads[i])
    return [x + (w + a * (outer - w)) * Math.cos(t), y + (height - y) * Math.sin(t), d]
  }
  for (let j = 0; j < 20; j++) {
    const strip = (a, d, b, e, color) => face([point(j, a, d), point(j + 1, a, d), point(j + 1, b, e), point(j, b, e)], color)
    face([[x, y, z], point(j, 0, z), point(j + 1, 0, z)], iron)
    strip(0, z, 0, 0.04, bevel)
    strip(0, 0.04, 0.81, 0.08, [brick, trim, brick, 0xb8664c][j % 4])
    strip(0.81, 0.08, 0.96, 0.21, j % 2 ? bevel : red)
    strip(0.96, 0.21, 1, 0.11, light)
    strip(1, 0.11, 1, 0, bevel)
    const a = point(j, 1, 0), b = point(j + 1, 1, 0)
    face([a, b, [b[0], 8.45, 0], [a[0], 8.45, 0]], middle ? brick : red)
  }
  for (const [a, b] of [[l, x - outer], [x + outer, r]]) rect(f, a, y, b, 8.45, 0, middle ? brick : red)
  if (!middle) {
    rect(f, l, base, x - w, y, 0, brick)
    rect(f, x + w, base, r, y, 0, brick)
    for (const p of [x - w, x + w]) face([[p, base, z], [p, y, z], [p, y, 0.04], [p, base, 0.04]], bevel)
    rect(f, x - w, base, x + w, y, z, iron)
    for (const a of [x - w, x + 0.04]) window(f, a + 0.035, base + 0.04, a + w - 0.1, 4.28, -0.31, 3)
    box(x - w, 4.67, z, x + w, 4.83, -0.07, sash)
    box(x - w - 0.12, base - 0.15, z, x + w + 0.12, base, 0.14, stone)
    for (const s of [-1, 1]) {
      const cx = x + s * (w + 0.32)
      box(cx - 0.34, y - 0.14, -0.04, cx + 0.34, y + 0.05, 0.23, stone)
    }
  }
  const lights = middle ? [x - 0.43, x + 0.43] : [x]
  for (const c of lights) {
    window(f, c - 0.39, 4.85, c + 0.39, 6.16, -0.27, 3)
    box(c - 0.36, 6.21, -0.35, c + 0.36, 6.58, -0.14, light)
    for (let j = 0; j < 4; j++) rect(f, c - 0.33, 6.24 + j * 0.08, c + 0.33, 6.3 + j * 0.08, -0.13, iron)
  }
  if (middle) {
    // Non-lettered cast panel and alternating rough blocks at the springers.
    box(x - w, 3.65, -0.48, x + w, 4.76, 0.06, green)
    for (const s of [-1, 1]) {
      const a = x + s * (w - 0.1)
      box(a - 0.045, 3.66, 0.05, a + 0.045, 4.69, 0.13, iron)
      for (const h of [3.8, 4.56]) box(a - 0.045, h, 0.13, a + 0.045, h + 0.08, 0.18, light)
    }
    for (const h of [3.66, 4.69]) box(x - w, h, 0.05, x + w, h + 0.08, 0.13, iron)
    for (const s of [-1, 1]) {
      const c = x + s * 2.21
      for (let j = 0; j < 5; j++) {
        const h = 0.12 + 1.04 * j
        box(c - 0.43, h, -0.04, c + 0.43, h + 0.42, 0.34, j % 2 ? light : stone)
        rect(f, c - 0.34, h + 0.03, c + 0.31, h + 0.17, 0.35, stone)
      }
    }
  }
  if (door) {
    rect(f, l, -0.45, x - 0.86, 3.27, 0, brick)
    rect(f, x + 0.86, -0.45, r, 3.27, 0, brick)
    rect(f, x - 0.86, 2.45, x + 0.86, base, 0, brick)
    box(x - 0.86, -0.5, -0.42, x + 0.86, 2.45, -0.31, sash)
    for (const p of [x - 0.86, x + 0.86]) face([[p, 0, z], [p, 2.45, z], [p, 2.45, 0], [p, 0, 0]], red)
    box(x - 0.92, 2.39, -0.42, x + 0.92, 2.53, 0.08, red)
    for (const dx of [-0.59, 0.59]) box(x + dx - 0.04, 0, -0.32, x + dx + 0.04, 2.39, -0.22, sash)
    rect(f, x - 0.55, 0, x + 0.55, 2.38, -0.28, 0xd6d4cc)
    box(x + 0.39, 0.94, -0.28, x + 0.45, 1.18, -0.14, iron)
  } else {
    rect(f, l, -0.45, r, base, 0, brick)
    const centers = middle ? [x - 1.05, x + 1.05] : [x]
    for (const c of centers) {
      const half = middle ? 0.74 : 1.11, h = middle ? 2.93 : 1.23
      rect(f, c - half, 0.26, c + half, h, 0.02, glass, 9.375)
      for (let a = c - half; a < c + half; a += 0.13) rect(f, a, 0.26, a + 0.04, h, 0.09, iron)
      box(c - half - 0.1, h, -0.02, c + half + 0.1, h + 0.18, 0.2, stone)
    }
  }
}

// Small square relief tiles stop at the projecting brick archivolts.
function frieze(f, fit) {
  for (let x = 10.62; x < f.length - 0.13; x += 0.31) {
    for (let y = 5.89; y < 8.35; y += 0.31) {
      if (fit.axes.some((cx, i) => {
        const dx = (x - cx) / (fit.outer[i] + 0.2)
        const dy = (y - fit.springs[i]) / (fit.crowns[i] - fit.springs[i] + 0.22)
        return dx * dx + dy * dy < 1
      })) continue
      rect(f, x - 0.144, y - 0.144, x + 0.144, y + 0.144, 0.13, 0x9c4839)
      const a = [[x, y - 0.103], [x + 0.103, y], [x, y + 0.103], [x - 0.103, y]]
      for (let j = 0; j < 4; j++) f.face([[...a[j], 0.13], [...a[(j + 1) % 4], 0.13], [x, y, 0.21]], [bevel, red, trim, brick][j])
    }
  }
}

function upper(f, fit) {
  const { box, face, length } = f
  for (let j = 0; j < 6; j++) {
    const y = 8.57 + 4.08 * j, h = y + 2.08
    rect(f, 0, y - 0.12, length, y, 0, brick)
    box(0, y - 0.19, -0.06, length, y - 0.08, 0.2, stone)
    let left = 0
    for (const [i, cx] of fit.axes.entries()) for (const s of [-1, 1]) {
      const x = cx + s * (i === 1 ? 0.99 : 0.84), w = i === 1 ? 0.69 : 0.54
      rect(f, left, y, x - w, h, 0, brick)
      for (const a of [x - w, x + w]) face([[a, y, 0], [a, h, 0], [a, h, -0.29], [a, y, -0.29]], bevel)
      window(f, x - w, y, x + w, h, -0.23, 2)
      const arc = (k, rise, depth) => [x + w * (k - 2) / 2, h + rise - 0.04 * (k - 2) ** 2, depth]
      for (let k = 0; k < 4; k++) {
        face([arc(k, 0, -0.05), arc(k + 1, 0, -0.05), arc(k + 1, 0.18, 0.08), arc(k, 0.18, 0.08)], red)
        face([arc(k, 0.18, 0.08), arc(k + 1, 0.18, 0.08), [arc(k + 1, 0, 0)[0], h + 0.2, 0], [arc(k, 0, 0)[0], h + 0.2, 0]], brick)
      }
      left = x + w
    }
    rect(f, left, y, length, h, 0, brick)
    rect(f, 0, h, length, j === 5 ? fit.roof : y + 3.96, 0, brick)
  }
  for (const x of [0.3, 4.65, 10.29, 14.5, 18.56, length - 0.28]) {
    box(x - 0.23, 8.45, -0.04, x + 0.23, fit.roof, 0.12, brick)
    box(x - 0.13, 8.45, 0.12, x + 0.13, fit.roof, 0.21, red)
  }
  box(0, fit.roof - 0.37, -0.02, length, fit.roof, 0.32, stone)
}

export function draw(batch, spec) {
  const { fit, ring } = spec
  const f = rowFrame(batch, ring[0], ring[1], grade)
  mass(batch, f, spec)
  const edges = [0, 4.61, 10.37, 14.47, 18.55, f.length]
  for (let i = 0; i < fit.axes.length; i++) arcade(f, fit, i, edges[i], edges[i + 1])
  for (const x of [4.61, 10.37]) {
    f.box(x - 0.16, 0, -0.03, x + 0.16, 8.45, 0.17, brick)
    f.box(x - 0.08, 0, 0.16, x + 0.08, 8.45, 0.25, red)
  }
  frieze(f, fit)
  upper(f, fit)
}
