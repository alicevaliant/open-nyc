import earcut from 'earcut'
import { brickFace, rowFrame } from '../../row-frame.js'
import { sashFrame } from '../../kit/sash.js'
import { bars } from '../../kit/bars.js'
import { frontPlan } from '../../kit/plan.js'

const brick = 0x978c80, stone = 0xdbcdb5, pale = 0xefe2ce, shadow = 0x887967
const iron = 0x292d31, bronze = 0x55514a, deck = 27.5

// Preserve both light courts, including the slight skew between the wings.
function shell({ face, box, length }, ring) {
  const plan = frontPlan(ring)
  const at = (i, y) => [plan[i][0], y, plan[i][1]]
  for (let i = 1; i < plan.length; i++) {
    const j = (i + 1) % plan.length
    face([at(i, -0.7), at(j, -0.7), at(j, deck), at(i, deck)], brick, 0, i % 3 ? 0.79 : 0.9)
  }
  const tri = earcut(plan.flat())
  for (let i = 0; i < tri.length; i += 3) {
    face(tri.slice(i, i + 3).map((n) => at(n, deck)), 0x817d78, 5)
  }
  for (const x of [0, length]) {
    face([[x, deck, 0], [x, deck, -0.25], [x, 27.84, -0.25], [x, 27.84, 0]], brick)
  }
  box(0, deck, -0.45, length, 28.78, -0.25, brick)
  box(0, 27.84, -0.25, length, 28.78, 0, brick)
  box(9.19, deck, -6.65, 11.98, 30.3, -0.44, 0x837366)
  box(12.3, deck, -12.9, 13.2, 30.76, -9.05, 0x826f5d)
  box(5.5, deck, -14.95, 5.97, 31.68, -13.25, 0x766050)
  // Two near-radial groups of high returns. The cap slopes differ.
  for (const [x, d, r, base, peak] of [[10.98, 8, 1.45, 33.9, 34.61], [14.08, 13.91, 1.91, 35.1, 36.45]]) {
    const point = (i, y) => [x + r * Math.cos(i * Math.PI / 10), y, -d + r * Math.sin(i * Math.PI / 10)]
    for (let i = 0; i < 20; i++) {
      const light = 0.82 + 0.17 * Math.sin(i * Math.PI / 10)
      face([point(i, deck), point(i + 1, deck), point(i + 1, base), point(i, base)], 0x776253, 0, light)
      face([point(i, base), point(i + 1, base), [x, peak, -d]], bronze, 5, light)
    }
  }
}

const rect = (l, r, b, t) => [[l, b], [r, b], [r, t], [l, t]]

// The pale lintel flares beyond both jambs; its taller central key stands proud.
function lintel({ face }, l, r, y) {
  function wedge(a, b, flare, h, z, color, heel = 0) {
    const front = [[a, y, z], [b, y, z], [b + flare, y + h, z], [a - flare, y + h, z]]
    face(front, color)
    for (let i = 0; i < 4; i++) {
      const p = front[i], q = front[(i + 1) % 4]
      const back = i === 0 ? heel : 0
      face([p, q, [q[0], q[1], back], [p[0], p[1], back]], color, 0, [0.54, 0.82, 1, 0.74][i])
    }
  }
  const c = (l + r) / 2
  wedge(l, r, 0.21, 0.4, 0.085, stone)
  wedge(c - 0.135, c + 0.135, 0.095, 0.69, 0.146, pale, 0.085)
}

function front(frame) {
  const { face, box, length } = frame
  const divisions = (l, r) => r - l > 2 ? [0, 0.22, 0.78, 1] : [0, 1]
  // The broad middle field under the left grille follows the light above it.
  function spandrel(l, r, b, t) {
    box(l, b, -0.01, r, t, 0.04, shadow)
    const edges = divisions(l, r).map(f => l + f * (r - l))
    for (let i = 1; i < edges.length; i++) {
      box(edges[i - 1] + 0.05, b + 0.075, 0.03, edges[i] - 0.05, t - 0.075, 0.115, stone)
    }
  }
  const plate = (l, r, b, t, z, color, kind) => face(rect(l, r, b, t).map((p) => [...p, z]), color, kind)
  const holes = []
  function opening(l, r, b, t, door = false) {
    const p = rect(l, r, b, t), z = door ? -0.43 : -0.2
    holes.push(p)
    let prev = p.at(-1)
    for (const next of p) {
      face([[...prev, 0], [...next, 0], [...next, z], [...prev, z]], shadow, 0, 0.8)
      prev = next
    }
    plate(l, r, b, t, z, iron)
    const guarded = b === 4.6 || b === 25.52
    const splits = door ? [0, 0.5, 1] : divisions(l, r)
    const mid = door ? 2.32 : guarded ? t - 0.59 : (b + t) / 2
    for (let i = 1; i < splits.length; i++) {
      const a = l + (r - l) * splits[i - 1] + 0.065, c = l + (r - l) * splits[i] - 0.065
      plate(a, c, b + 0.09, mid - 0.045, z + 0.02, door ? 0x35444b : 0x51616b, 9.375)
      plate(a, c, mid + 0.045, t - 0.09, z + 0.02, 0x697b87, 9.375)
    }
    if (door) {
      for (const x of [10.58, 10.84]) box(x, 0.91, -0.42, x + 0.04, 1.47, -0.29, pale)
      return
    }
    // Substantial paired mullions stand between the centre light and sidelights.
    if (splits.length === 4) {
      const inset = splits[1] * (r - l) - 0.105
      sashFrame(frame, l + inset, b, r - inset, t, { stiles: [0.21, -0.19, -0.06, 0x414044] })
    }
    box(l - 0.055, b - 0.094, -0.03, r + 0.055, b, 0.14, stone)
    if (guarded) {
      const head = b + (b === 4.6 ? 0.8 : 0.64)
      plate(l, r, b, head, -0.035, iron)
      for (let x = l + 0.06; x < r - 0.04; x += 0.13) plate(x, x + 0.03, b, head, -0.02, bronze)
      box(l, head, -0.05, r, head + 0.064, 0.044, iron)
    }
  }
  function band(b, t, color, kind = 0) {
    const points = rect(0, length, b, t), offsets = []
    for (const p of holes) {
      offsets.push(points.length)
      points.push(...p)
    }
    const tris = earcut(points.flat(), offsets)
    for (let i = 0; i < tris.length; i += 3) face(tris.slice(i, i + 3).map((j) => [...points[j], 0]), color, kind)
    holes.length = 0
  }
  for (const [l, r] of [[1.73, 4.12], [6.48, 7.8], [13.76, 15], [17.12, 19.58]]) {
    opening(l, r, 1.03, 3.49)
    opening(l, r, 4.6, 7.07)
    box(l, 3.55, -0.01, r, 3.8, 0.09, stone)
    spandrel(l, r, 3.82, 4.47)
  }
  opening(9.49, 11.94, 0.045, 3.69, true)
  opening(10.08, 11.35, 4.86, 7.07)
  band(-0.7, 8.2, stone)
  for (const [l, r] of [[0, 8.23], [13.2, length]]) box(l, 0.8, 0, r, 0.96, 0.17, pale)
  for (const [l, r] of [[1.84, 4.24], [6.57, 7.87], [10.08, 11.35], [13.78, 15.03], [17.2, 19.55]]) {
    for (const y of [10.45, 13.88, 17.29, 20.73]) {
      opening(l, r, y - 2.13, y)
      box(l, y - 0.17, -0.19, r, y, -0.035, iron)
      lintel(frame, l, r, y)
    }
    opening(l, r, 21.92, 24.09)
    opening(l, r, 25.52, 27.56)
    for (const x of [l - 0.21, r]) {
      box(x, 21.67, 0, x + 0.21, 27.78, 0.105, stone)
      box(x - 0.08, 27.52, 0.1, x + 0.29, 27.83, 0.29, pale)
    }
    spandrel(l, r, 24.32, 25.18)
    for (const y of [24.09, 25.18, 27.8]) box(l - 0.21, y, 0, r + 0.21, y + 0.23, 0.22, stone)
  }
  band(8.2, 27.84, brick, brickFace)
  for (const [y, h, z, color] of [[7.17, 7.27, 0.14, shadow], [7.27, 7.42, 0.2, pale],
    [7.82, 8.06, 0.38, bronze], [8.06, 8.22, 0.51, stone], [21.35, 21.51, 0.24, shadow],
    [21.51, 21.8, 0.42, pale], [28.08, 28.27, 0.32, pale], [28.7, 28.8, 0.1, stone]]) {
    box(0, y, 0, length, h, z, color)
  }
}

function portico(frame) {
  const { box, face } = frame
  for (const x of [8.54, 9.13, 12.3, 12.89]) {
    const point = (i, y) => [x + 0.207 * Math.cos(i * Math.PI / 6), y, 1.19 + 0.207 * Math.sin(i * Math.PI / 6)]
    for (let i = 0; i < 12; i++) {
      face([point(i, 0.29), point(i + 1, 0.29), point(i + 1, 3.43), point(i, 3.43)], stone, 0,
        0.88 + 0.12 * Math.cos(i * Math.PI / 6))
    }
    for (const [y, h, w] of [[-0.2, 0.29, 0.26], [3.4, 3.54, 0.24], [3.54, 3.72, 0.28]]) {
      box(x - w, y, 1.19 - w, x + w, h, 1.19 + w, pale)
    }
  }
  box(8.17, 3.83, 0, 13.26, 4.47, 1.5, stone)
  box(8.12, 3.72, 0, 13.31, 3.83, 1.6, pale)
  bars(frame, { x: 8.17, span: 5.09, first: 0.5, count: 7 }, [
    [0.22, 3.86, 4.45, 1.5, 1.57, shadow],
    [0.159, 3.94, 4.39, 1.57, 1.6, stone],
  ])
  box(8, 4.47, 0, 13.43, 4.7, 1.69, shadow)
  box(7.92, 4.7, 0, 13.51, 4.82, 1.8, stone)
  for (let i = 0; i <= 16; i++) {
    const x = 8.21 + 0.313 * i, w = i % 8 === 0 ? 0.15 : 0.057
    box(x - w, 4.82, 1.17, x + w, 5.39, 1.36, pale)
  }
  box(8.02, 5.39, 1.1, 13.42, 5.5, 1.45, bronze)
  for (const x of [8.02, 13.12]) box(x, 5.39, 0, x + 0.3, 5.5, 1.11, bronze)
}

export function draw(batch, { ring }) {
  const frame = rowFrame(batch, ring[0], ring[1], -0.68)
  shell(frame, ring)
  front(frame)
  portico(frame)
}
