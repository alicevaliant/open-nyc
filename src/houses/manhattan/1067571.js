import earcut from 'earcut'
import { TILE } from '../../geo.js'
import { rowFrame } from '../../row-frame.js'

// The long return and the rear hall are separate roof systems. Preserve
// the narrow court and both small jogs in the map outline between them.
function roofs({ face, length: w }, ring) {
  const [a, b] = ring, s = TILE / 4096, u = (b[0] - a[0]) * s / w, v = (b[1] - a[1]) * s / w
  const p = ring.map(([x, z]) => [s * ((x - a[0]) * u + (z - a[1]) * v), s * ((x - a[0]) * v - (z - a[1]) * u)])
  const cross = (l, r, x) => [x, l[1] + (r[1] - l[1]) * (x - l[0]) / (r[0] - l[0])]
  const left = (d) => [p[13][0] * d / p[13][1], d]
  const seam = (x) => cross(p[3], p[2], x)
  const end = (x) => cross(p[9], p[8], x)
  const joint = (x) => [x, p[3][1]]
  const east = left(p[3][1])
  function part(plan, height, exposed = []) {
    const ids = earcut(plan.flat()), top = plan.map(([x, d]) => [x, height(x, d), -d])
    for (let i = 0; i < ids.length; i += 3) {
      face(ids.slice(i, i + 3).map((j) => top[j]), 0x675f5c, 5)
    }
    for (let i = 0; i < plan.length; i++) {
      const a = top[i], b = top[(i + 1) % plan.length]
      if (a[2] === 0 && b[2] === 0) continue
      const low = exposed.includes(i) ? -0.64 : 14
      face([[a[0], low, a[2]], [b[0], low, b[2]], b, a], 0x845045)
    }
  }
  part([[0, 0], [4.29, 0], joint(4.29), east], (x) => 15.33 + 0.449 * x, [3])
  part([[4.29, 0], [8.2, 0], joint(8.2), joint(4.29)], (x) => 17.25 - 0.383 * (x - 4.29))
  part([[8.2, 0], [22.7, 0], seam(22.7), p[3], joint(8.2)], (_, d) => 15.76 - 0.052 * d, [2])
  part([[22.7, 0], [26.85, 0], seam(26.85), seam(22.7)], (x) => 17.18 + 0.368 * (x - 26.85), [2])
  part([[26.85, 0], [w, 0], p[2], seam(26.85)], (x) => 17.18 - 0.34 * (x - 26.85), [1, 2])
  const west = [9.29, 14], step = [6.66, 14]
  part([east, joint(9.29), west, step, left(14)], () => 16, [4])
  part([left(14), step, p[11], p[12], p[13]], () => 18, [2, 3, 4])
  part([step, west, p[10], p[11]], () => 16.4, [2])
  part([joint(9.29), joint(15.38), end(15.38), p[9], p[10], west], (x) => 17.75 + 0.313 * (x - 15.38), [2, 3])
  part([joint(15.38), ...p.slice(3, 9), end(15.38)], (x) => 17.75 - 0.313 * (x - 15.38), [1, 2, 3, 4, 5, 6])
}

const brick = 0xb66550, stone = 0x907263, sill = 0x997c68, shade = 0x5a4036
const sash = 0xe7ddc9, wood = 0x363244, trim = 0x695545, glass = 0x3d4549

function panel({ face }, l, b, r, t, z, color) {
  face([[l, b, z], [r, b, z], [r, t, z], [l, t, z]], color)
}

function arc(x, y, radius, rise, n = 10) {
  return Array.from({ length: n + 1 }, (_, i) => {
    const a = Math.PI * i / n
    return [x - radius * Math.cos(a), y + rise * Math.sin(a)]
  })
}

function opening(x, i, floor, fit) {
  const wing = i < 2 || i > 6, twin = i === 4, door = !floor && !wing
  const b = wing && !floor ? 1 : fit.sills[floor]
  const t = fit.heads[floor] + (wing ? 0.25 : twin ? -0.1 : 0)
  const w = twin ? 1.13 : wing ? 0.74 : 0.54, l = x - w, r = x + w
  const round = wing || (door && !twin), spring = round ? t - w : t
  const head = round ? arc(x, spring, w, w) : [[l, t], [r, t]]
  return { x, l, r, w, b, t, spring, round, door, wing, twin, floor, shape: [[l, b], ...head, [r, b]] }
}

function fill({ face }, points, z, color, holes = [], kind = 0) {
  const plane = points.slice(), starts = []
  for (const hole of holes) {
    starts.push(plane.length)
    plane.push(...hole)
  }
  const ids = earcut(plane.flat(), starts)
  for (let i = 0; i < ids.length; i += 3) face(ids.slice(i, i + 3).map((k) => [...plane[k], z]), color, kind)
}

function entrance(f, { l, r, twin, x, b }) {
  const { box } = f
  const high = twin ? 2.42 : 2.65
  box(l, high, -0.285, r, high + 0.076, -0.12, sash)
  for (const a of (twin ? [l + 0.04, x + 0.02] : [l + 0.04])) {
    const end = a + (twin ? 1.07 : 1)
    box(a, b, -0.29, end, high, -0.16, wood)
    for (const u of [a + 0.14, end - 0.42]) {
      panel(f, u, 0.27, u + 0.28, 0.93, -0.15, 0x2b2937)
      panel(f, u, 1.12, u + 0.28, 1.96, -0.15, 0x25252d)
      panel(f, u, 2.03, u + 0.28, high - 0.09, -0.15, 0x292738)
      for (const h of [0.27, 1.12, 2.03]) panel(f, u, h, u + 0.28, h + 0.023, -0.14, 0x696069)
    }
    const pull = twin && a > x ? a + 0.09 : end - 0.09
    box(pull - 0.022, 0.95, -0.17, pull + 0.022, 1.21, -0.09, 0xc69b54)
  }
  if (twin) {
    for (const u of [l - 0.48, r]) box(u, -0.56, -0.05, u + 0.48, 3.46, 0.23, stone)
    box(l - 0.5, 3.35, -0.03, r + 0.5, 3.79, 0.24, sill)
    box(l - 0.52, 3.78, -0.02, r + 0.52, 4.23, 0.21, trim)
    panel(f, l - 0.42, 3.84, r + 0.42, 4.16, 0.23, 0x515668)
    box(l - 0.54, 4.21, -0.02, r + 0.54, 4.32, 0.29, stone)
    panel(f, l - 0.69, 1.49, l - 0.14, 1.78, 0.25, 0xb59155)
  } else {
    for (let i = 0; i < 5; i++) {
      const angle = i * Math.PI / 4
      const point = (a, d) => [x + d * Math.cos(a), 2.7 + d * Math.sin(a), -0.12]
      f.face([point(angle - 0.03, 0.04), point(angle + 0.03, 0.04), point(angle + 0.03, 0.51), point(angle - 0.03, 0.51)], trim)
    }
  }
}

function light(f, o) {
  const { box, face } = f, { x, l, r, b, t, w, spring, round, shape, floor, twin, wing, door } = o
  const z = door ? -0.3 : -0.19, color = floor || door ? sash : trim
  fill(f, shape, z, glass, [], 9.375)
  shape.forEach(([a, y], i) => {
    const [c, h] = shape[(i + 1) % shape.length]
    face([[a, y, 0], [c, h, 0], [c, h, z], [a, y, z]], shade)
    if (round && i && i < shape.length - 2) {
      const offset = (u, v, k, d) => [x + (u - x) * k, spring + (v - spring) * k, d]
      for (const [k, d, tint] of [[1 - 0.067 / w, z + 0.06, color], [1 + 0.15 / w, 0.018, floor ? 0x944f3e : trim]]) {
        face([offset(a, y, 1, d), offset(c, h, 1, d), offset(c, h, k, d), offset(a, y, k, d)], tint)
      }
    }
  })
  for (const a of [l, r - 0.065]) box(a, b, z, a + 0.065, spring, z + 0.093, color)
  box(l - 0.13, b - 0.106, z, r + 0.13, b, 0.099, door ? trim : sill)
  if (door) return entrance(f, o)
  const n = twin ? 4 : wing ? 3 : 2
  for (let i = 1; i < n; i++) {
    const a = l + (r - l) * i / n, bar = twin && i === 2 ? 0.051 : 0.014
    const top = round ? spring + Math.sqrt(w * w - (x - a) ** 2) : t
    panel(f, a - bar, b, a + bar, top, z + 0.057, color)
  }
  for (let i = 0; i <= 6; i++) {
    const y = b + (spring - b - 0.05) * i / 6
    panel(f, l, y, r, y + (i % 3 ? 0.027 : 0.071), z + 0.069, color)
  }
  if (wing) {
    box(x - 0.13, t + 0.1, -0.017, x + 0.13, t + 0.46, 0.069, sill)
    return
  }
  for (const u of [l - 0.14, r]) box(u, b, -0.026, u + 0.14, t, 0.078, stone)
  box(l - 0.19, t, z, r + 0.19, t + 0.22, 0.12, sill)
  box(l - 0.26, t + 0.19, -0.01, r + 0.26, t + 0.31, 0.216, trim)
  if (twin) {
    box(l - 0.28, t + 0.3, -0.05, r + 0.28, t + 0.4, 0.252, stone)
    return
  }
  const curve = (width, rise) => arc(x, t + 0.31, width, rise, floor === 1 ? 8 : 2)
  fill(f, curve(w + 0.23, 0.43), 0.084, stone)
  fill(f, curve(w + 0.06, 0.27), 0.11, shade)
}

function front(f, fit) {
  const { box, face, length: w } = f
  for (const floor of [0, 1, 2]) {
    const openings = fit.axes.map((x, i) => opening(x, i, floor, fit))
    const b = [-0.64, 4.94, 9.6][floor], t = [4.94, 9.6, 15.8][floor]
    fill(f, [[0, b], [w, b], [w, t], [0, t]], 0, floor ? brick : stone, openings.map((o) => o.shape))
    for (const o of openings) light(f, o)
    if (!floor) {
      for (let y = 0.37; y < 4.3; y += 0.49) {
        let start = 0
        for (const o of openings) {
          if (y > o.t + 0.16) continue
          panel(f, start, y, o.l - 0.162, y + 0.027, 0.013, shade)
          start = o.r + 0.162
        }
        panel(f, start, y, w, y + 0.027, 0.013, shade)
      }
      for (const x of [10, 20.6]) {
        box(x - 0.59, 1.2, 0, x + 0.59, 2.93, 0.087, trim)
        panel(f, x - 0.49, 1.3, x + 0.49, 2.83, 0.1, 0x424952)
        box(x - 0.63, 2.91, 0, x + 0.63, 3, 0.138, stone)
      }
    }
  }
  for (const [b, t, projection, color] of [[4.43, 4.63, 0.068, trim], [4.63, 4.72, 0.16, shade],
    [4.72, 4.96, 0.245, sill], [14.86, 15.27, 0.2, sill], [15.27, 15.44, 0.28, trim],
    [15.72, 15.84, 0.45, trim], [15.84, 15.98, 0.54, stone]]) {
    box(0, b, -0.18, w, t, projection, color)
  }
  box(7.7, 15.27, -0.21, w - 7.7, 15.78, -0.016, brick)
  for (let x = 0.19; x < w; x += 0.61) box(x - 0.071, 15.44, -0.02, x + 0.071, 15.72, 0.412, stone)
  for (const [l, x, r] of [[0, 4.29, 8.15], [22.8, 26.85, w]]) {
    face([[l, 15.8, 0], [x, 17.55, 0], [r, 15.8, 0]], 0x764537)
    for (const end of [l, r]) {
      const course = (z, h) => [[end, 15.8 + h, z], [x, 17.55 + h, z]]
      face([...course(0.43, 0), ...course(0.43, 0.18).reverse()], sill)
      face([...course(0.43, 0.18), ...course(-0.36, 0.18).reverse()], trim, 5)
      face([...course(0.43, 0), ...course(0, 0).reverse()], shade)
      face([...course(-0.36, 0.18), ...course(-0.36, -0.52).reverse()], stone)
      for (let i = 1; i <= 6; i++) {
        const u = end + (x - end) * i / 7, h = 15.8 + 1.75 * i / 7
        box(u - 0.066, h - 0.21, -0.02, u + 0.066, h, 0.343, stone)
      }
    }
  }
}

export function draw(m, { ring, fit }) {
  const f = rowFrame(m, ring[0], ring[1], -0.68)
  roofs(f, ring)
  front(f, fit)
}
