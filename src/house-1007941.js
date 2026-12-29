import { rowFrame } from './row-frame.js'
import { TILE } from './geo.js'
import { wallPlan } from './facades.js'

const brick = 0xb35f4a, terra = 0xd28468, shade = 0x773f37, iron = 0x293338
const glass = 0x344953, lintel = 0x527079, stone = 0xc6b7a1, slate = 0x565558
const step = 29.4

// The two main decks meet at an oblique seam. Continue the city's generated
// window treatment around the unphotographed Jersey and Mulberry walls.
function shell(batch, { ring, fit }, f) {
  const [[ax, az], [bx, bz]] = ring
  const u = (bx - ax) * TILE / 4096 / f.length, v = (bz - az) * TILE / 4096 / f.length
  const plan = ring.map(([x, z]) => [
    ((x - ax) * u + (z - az) * v) * TILE / 4096,
    ((x - ax) * v - (z - az) * u) * TILE / 4096,
  ])
  const [a, b, c, d, e] = plan, left = [step, 0]
  const frac = (34 - d[0]) / (c[0] - d[0])
  const right = [34, d[1] + frac * (c[1] - d[1])]
  function roof(points, h) {
    for (let i = 2; i < points.length; i++)
      f.face([points[0], points[i - 1], points[i]].map(([x, t]) => [x, h, -t]), slate)
  }
  function wall(p, q, h, generated = false, base = -1.38) {
    const len = Math.hypot(q[0] - p[0], q[1] - p[1])
    const { left, code, bays } = wallPlan(len, h + fit.grade, 1, 10, h > 35 ? 9 : 7, 1886)
    function point([x, t], y, side) {
      return batch.vertex(ax * TILE / 4096 + u * x + v * t, y + fit.grade, az * TILE / 4096 + v * x - u * t,
        brick, generated ? 0.85 : 0.96, generated ? code : 0, generated ? left + side * bays : 0)
    }
    batch.quad(point(q, base, 0), point(p, base, 1), point(p, h, 1), point(q, h, 0))
  }
  roof([a, left, right, d, e], 30.86)
  roof([left, b, c, right], 37.95)
  wall(a, left, 30.86)
  wall(left, b, 37.95)
  wall(b, c, 37.95, true)
  wall(c, right, 37.95, true)
  wall(right, d, 30.86, true)
  wall(d, e, 30.86)
  wall(e, a, 30.86)
  wall(right, left, 37.95, false, 30.86)
  for (const [l, r, front, rear, base, top] of fit.tiers) {
    f.box(l, base - 0.08, -rear, r, top - 0.15, -front, 0x928884)
    f.box(l - 0.05, top - 0.15, -rear - 0.05, r + 0.05, top, -front + 0.05, slate)
  }
}

function panel({ face }, l, y, r, top, z, color, kind = 0) {
  face([[l, y, z], [r, y, z], [r, top, z], [l, top, z]], color, kind)
}

// Recess in a projecting archivolt; the same spring line runs into the jambs.
function arch(f, x, y, h, radius, width, rise) {
  const spring = h - radius, n = radius > 1.5 ? 14 : 8
  const point = (j, r, z) => [x + r * Math.cos(j * Math.PI / n), spring + r * Math.sin(j * Math.PI / n), z]
  panel(f, x - radius, y, x + radius, spring, 0.04, glass, 9.25)
  for (let j = 0; j < n; j++) {
    const bottom = point(j, radius, 0.04), next = point(j + 1, radius, 0.04)
    const a = point(j, radius, rise), b = point(j + 1, radius, rise)
    f.face([bottom, next, [x, spring, 0.04]], glass, 9.25)
    f.face([bottom, next, b, a], shade)
    f.face([a, b, point(j + 1, radius + width, rise), point(j, radius + width, rise)], terra)
  }
  for (const s of [-1, 1]) {
    const k = x + s * radius
    f.face([[k, y, 0.04], [k, spring, 0.04], [k, spring, rise], [k, y, rise]], shade)
    panel(f, k, y, k + s * width, spring, rise, brick)
  }
  panel(f, x - 0.05, y, x + 0.05, h - 0.01, 0.071, iron)
  panel(f, x - radius, spring - 0.052, x + radius, spring + 0.052, 0.082, iron)
}

function bay(f, x, w, tall, door) {
  const r = w * 0.32
  arch(f, x, 0, 9.02, r, 0.32, 0.28)
  for (const j of [-1, 1]) {
    const s = x + j * r * 0.43
    panel(f, s - 0.1, 0, s + 0.1, 8.77, 0.11, iron)
    const k = x + j * (r + 0.24)
    for (const y of [1.55, 3.09, 5.67, 7.02, 8.24]) panel(f, k - 0.34, y, k + 0.34, y + 0.09, 0.295, shade)
  }
  f.box(x - r, 4.29, 0.05, x + r, 5.23, 0.24, lintel)
  for (const y of [3.04, 4.27, 5.11]) panel(f, x - r, y, x + r, y + 0.15, 0.26, iron)
  if (door) {
    panel(f, x - r, 0, x + r, 4.25, 0.14, iron)
    for (const s of [-1, 1]) panel(f, x + 0.09 * s, 0.45, x + s, 2.8, 0.16, glass, 9.25)
  } else {
    for (const s of [-1, 1]) {
      panel(f, x + s * r * 0.51, 0.18, x + s * r * 0.94, 2.88, 0.15, 0xbec3ba)
      panel(f, x + s * r * 0.69, 0.18, x + s * r * 0.75, 2.88, 0.16, 0x939fa0)
    }
  }
  for (const j of [-2, -1, 0, 1, 2]) {
    const k = x + j * r * 0.38
    f.face([[k - 0.11, 4.74, 0.27], [k, 4.58, 0.27], [k + 0.11, 4.74, 0.27], [k, 4.91, 0.27]], iron)
  }
  for (const [count, bottom, rows] of [[2, 11.03, 2], [3, 18.54, 3], [3, 29.91, tall ? 2 : 0]]) {
    const spacing = w * 0.83 / count, a = spacing * (count === 2 ? 0.33 : 0.305)
    for (let i = 0; i < count; i++) {
      const k = x + (i - (count - 1) / 2) * spacing
      for (let row = 0; row < rows; row++) {
        const y = bottom + row * 3.61, top = y + (count === 2 ? 2.56 : 2.93)
        if (row === rows - 1) arch(f, k, y, top, a, 0.17, 0.17)
        else {
          panel(f, k - a, y, k + a, top, 0.043, glass, 9.25)
          panel(f, k - 0.045, y, k + 0.045, top, 0.071, iron)
          panel(f, k - a, y + 1.27, k + a, y + 1.35, 0.081, iron)
          panel(f, k - a - 0.08, top, k + a + 0.08, top + 0.28, 0.105, lintel)
        }
        panel(f, k - a - 0.08, y - 0.116, k + a + 0.08, y, 0.2, terra)
      }
    }
  }
}

function arcade(f, start, end, count, tall) {
  const w = (end - start) / count, h = tall ? 39.4 : 31.9
  for (let i = 0; i < count; i++) {
    const x = start + (i + 0.5) * w
    // Broader masonry at the two exposed ends of the Houston run and the
    // clipped Lafayette corner narrows the first and last openings.
    const offset = tall ? 0 : count === 3 ? 0.55 * (1 - i) : 0.46 * (1 - i / 3)
    bay(f, x + offset, w - Math.abs(offset) * 0.81, tall, tall && i === 0)
    for (const [y, height, n] of [[10.01, 0.38, 10], [17.74, 0.3, 14], [h - 2.37, 0.84, 10]]) {
      panel(f, x - w * 0.42, y, x + w * 0.42, y + height, 0.052, shade)
      for (let j = 0; j < n; j++) {
        const k = x + ((j + 0.5) / n - 0.5) * w * 0.84
        panel(f, k - 0.12, y, k + 0.12, y + height, 0.18, y < 20 ? brick : terra)
      }
    }
  }
  for (let i = 0; i <= count; i++) {
    const mid = start + i * w, l = Math.max(start, mid - 0.58), r = Math.min(end, mid + 0.58)
    f.box(l, -0.2, -0.06, r, h - 0.66, 0.26, brick)
    const k = (l + r) / 2
    for (const y of [17.5, h - 1.92]) {
      const dy = y < 20 ? 0.81 : 0.31
      f.face([[k - 0.25, y, 0.29], [k, y - dy, 0.29], [k + 0.25, y, 0.29], [k, y + dy, 0.29]], iron)
    }
    if (tall) f.box(l + 0.07, h - 0.1, -0.32, r - 0.07, h + 0.97, 0.2, terra)
  }
  f.box(start, h - 1.51, -0.38, end, h - 0.2, 0.15, brick)
  for (const y of [10.56, 18.2, h - 1.52, h - 0.2, ...(tall ? [29.58] : [])]) {
    f.box(start, y, -0.06, end, y + 0.21, 0.36, terra)
    panel(f, start, y, end, y + 0.078, 0.37, shade)
  }
}

function portico(f, x) {
  for (const s of [-1, 1]) {
    const k = x + 3.25 * s
    f.box(k - 0.94, -0.15, -0.05, k + 0.94, 1.47, 1.55, stone)
    for (const center of [k - 0.46, k + 0.46]) {
      const point = (i, y) => [center + 0.42 * Math.cos(i * Math.PI / 5), y, 0.99 + 0.42 * Math.sin(i * Math.PI / 5)]
      for (let i = 0; i < 10; i++)
        f.face([point(i, 1.47), point(i + 1, 1.47), point(i + 1, 9.3), point(i, 9.3)], stone, 0, 0.92 + 0.22 * Math.cos(i * Math.PI / 5))
    }
    f.box(k - 1, 9.3, -0.05, k + 1, 9.78, 1.58, 0x9e8b76)
  }
  for (const [y, h, z, color] of [[9.78, 10.8, 1.52, stone], [10.8, 11.1, 1.79, 0x8f7a65], [11.1, 12.2, 1.49, stone]])
    f.box(x - 4.32, y, -0.08, x + 4.32, h, z, color)
  for (let i = -8; i <= 8; i++) panel(f, x + i * 0.35 - 0.08, 11.37, x + i * 0.35 + 0.08, 11.95, 1.5, shade)
  // Small gilt accent on the dark transom, not a sculptural reconstruction.
  f.face([[x, 5.27, 0.32], [x - 0.46, 6.58, 0.32], [x, 7.31, 0.32], [x + 0.49, 6.58, 0.32]], 0xd3a44b)
}

export function draw(batch, spec) {
  const { ring, fit } = spec
  const f = rowFrame(batch, ring[0], ring[1], fit.grade)
  shell(batch, spec, f)
  arcade(f, 0, step, 4, false)
  arcade(f, step, f.length, 6, true)
  portico(f, step + (f.length - step) / 12)
  const houston = rowFrame(batch, ring[4], ring[0], fit.grade)
  arcade(houston, 0, houston.length, 3, false)
}
