import { wallPlan } from '../../facades.js'
import { TILE } from '../../geo.js'
import { rowFrame } from '../../row-frame.js'

const ashlar = 0xd2cabb, bright = 0xe9dfcc, gray = 0xa29b90, reveal = 0x645c55
const sash = 0x343436, glass = 0x36434f, top = 77.68
const tiers = [26.55, 30.8, 35, 39.35, 43.64, 47.94, 52.35, 56.85, 61.35, 65.75, 70.1, 74.5]

function elevation({ length: w, face, box }, side, bays, arches) {
  const turn = side === 'corner', rector = side === 'rector'
  const start = rector ? 1.8 : 0
  function panel(l, y, r, h, d, color, kind = 0) {
    face([[l, y, d], [r, y, d], [r, h, d], [l, h, d]], color, kind)
  }
  function band(y, h, d) {
    box(start, y, -0.05, w, y + h, d, bright)
    panel(start, y - 0.12, w, y, 0.055, reveal)
  }
  function light(x, y, width, h, arched = false) {
    const l = x - width / 2, r = x + width / 2
    const head = y + h - (arched ? width / 2 : 0)
    panel(l - 0.1, y - 0.1, r + 0.1, head, 0.075, reveal)
    panel(l, y, r, head, 0.088, glass, 9.375)
    panel(l, y + h * 0.48, r, y + h * 0.48 + 0.078, 0.113, sash)
    panel(l - 0.16, y - 0.16, r + 0.16, y, 0.133, bright)
    if (!arched && y < 20) {
      for (const a of [l - 0.2, r + 0.08]) box(a, y - 0.09, 0.01, a + 0.12, head, 0.23, bright)
      box(l - 0.23, head, 0, r + 0.23, head + 0.16, 0.29, bright)
    }
    if (!arched) return
    const p = (i, extra, d) => {
      const a = Math.PI * i / 10, radius = width / 2 + extra
      return [x + radius * Math.cos(a), head + radius * Math.sin(a), d]
    }
    for (let i = 0; i < 10; i++) {
      face([[x, head, 0.088], p(i, 0, 0.088), p(i + 1, 0, 0.088)], glass, 9.375)
      face([p(i, 0, 0.14), p(i, 0.21, 0.14), p(i + 1, 0.21, 0.14), p(i + 1, 0, 0.14)],
        i === 4 || i === 5 ? bright : gray)
    }
    for (const a of [l - 0.2, r]) box(a, y, 0, a + 0.2, head, 0.16, bright)
  }
  function rail(x, y, span) {
    const l = x - span / 2, r = x + span / 2
    box(l - 0.1, y - 0.34, 0, r + 0.1, y, 0.63, bright)
    box(l, y + 0.62, 0.39, r, y + 0.75, 0.58, gray)
    for (let i = 0; i < 8; i++) {
      const a = l + (span - 0.096) * i / 7
      panel(a, y, a + 0.095, y + 0.62, 0.5, bright)
    }
    for (const a of [l, r - 0.28]) box(a, y - 0.76, 0, a + 0.28, y - 0.34, 0.45, gray)
  }

  panel(start, 5.9, w, top, 0, ashlar)
  for (let y = 6.56; y < 19.2; y += 0.67) panel(start, y, w, y + 0.056, 0.02, 0xb8b0a3)
  for (const y of [5.9, 10.2, 19.57, 20, 24.31, 41.16, 45.51, 58.81, 63.41, 76.7]) {
    const broad = y === 20 || y === 45.51 || y === 76.7
    band(y, broad ? 0.42 : 0.18, broad ? 0.5 : 0.27)
  }
  for (const [x, width] of bays) {
    const arch = arches.includes(x)
    light(x, 6.45, width, 3.36)
    light(x, 10.98, width, 3.12)
    light(x, 15.07, arch ? 1.86 : width, 3.7, arch)
    light(x, 20.83, width * 0.88, 3.11, true)
    for (let i = 0; i < tiers.length; i++) {
      const belt = i === 4 || i === 8
      if (belt) {
        panel(x - width * 0.5 - 0.25, tiers[i] - 1.82, x + width * 0.5 + 0.25,
          tiers[i] + 1.71, 0.04, gray)
      }
      light(x, tiers[i] - 1.35, width * (belt ? 0.87 : 1), 2.66)
    }
    if (arch || turn || x === 4.8) rail(x, 10.73, Math.min(width + 0.8, 2.42))
  }
  if (rector) {
    // Gabled hood followed by a slit and paired, balcony-fronted lights.
    face([[3.57, 14.36, 0.25], [6.03, 14.36, 0.25], [4.8, 14.94, 0.25]], bright)
    face([[3.98, 14.43, 0.26], [5.62, 14.43, 0.26], [4.8, 14.79, 0.26]], gray)
    box(3.52, 14.18, 0, 6.08, 14.38, 0.32, bright)
    for (const y of [10.78, 14.94, 29.41, 33.58, 51.04, 55.5, 68.82]) rail(9.86, y, 3.64)
  }
}

export function draw(m, { ring }) {
  const unit = TILE / 4096, grade = -0.68
  const [a, b, c, d] = ring
  const frame = (p, q) => rowFrame(m, p, q, grade)
  // Preserve the full flush ground plane for the existing shop geometry
  // at both short ends. The narrower corner lights begin above it.
  ring.forEach((p, i) => {
    const wall = frame(p, ring[(i + 1) % ring.length]), w = wall.length
    wall.face([[0, -1.4, 0], [w, -1.4, 0], [w, 5.9, 0], [0, 5.9, 0]], ashlar)
    for (let y = 0.63; y < 5.8; y += 0.66) {
      wall.face([[0, y, 0.009], [w, y, 0.009], [w, y + 0.036, 0.009], [0, y + 0.036, 0.009]], gray)
    }
    if (i === 1) {
      for (let x = 3; x < w - 1; x += 3.12) {
        wall.face([[x - 0.94, 0.94, 0.04], [x + 0.94, 0.94, 0.04],
          [x + 0.94, 4.18, 0.04], [x - 0.94, 4.18, 0.04]], glass, 9.375)
      }
    }
  })
  const cut = p => b.map((v, i) => v + (p[i] - v) * 1.8 / frame(b, p).length)
  const left = cut(a), right = cut(c)
  const corner = frame(left, right), end = frame(c, d)
  elevation(frame(a, left), 'broadway', [[1.4, 1.4], [4, 1.42], [7.6, 1.52], [10.53, 1.38],
    [12.47, 1.38], [15.8, 1.52], [18.03, 0.67], [20, 1.39]], [])
  elevation(corner, 'corner', [[corner.length / 2, 1.43]], [])
  const rector = frame(b, c)
  const arches = [13.9, 16.9, 19.9, 22.9]
  const bays = [[2.9, 0.82], [4.8, 1.36], [6.5, 0.64], [9, 1.33], [10.72, 1.33]]
  for (let x = 13.9; x < rector.length - 1.25; x += 3) bays.push([Number(x.toFixed(1)), 1.34])
  // Distances on Rector are measured from the original, not cut, corner.
  elevation(rector, 'rector', bays, arches)
  // West wall is unseen. Continue with a shared side-wall shader, not
  // another copy of the photographed arches.
  const plan = wallPlan(end.length, 77, 1, 0, 23, 1898)
  const vertex = ([x, z], y, u) => m.vertex(x * unit, y + grade, z * unit, ashlar, 1, plan.code, u)
  m.quad(vertex(c, 5.9, plan.left), vertex(d, 5.9, plan.left + plan.bays),
    vertex(d, top, plan.left + plan.bays), vertex(c, top, plan.left))
  const party = frame(d, a)
  party.face([[0, 5.9, 0], [party.length, 5.9, 0], [party.length, top, 0], [0, top, 0]], gray)
  const node = ([x, z], y) => m.vertex(x * unit, y + grade, z * unit, gray, 1, 5)
  m.indices.push(...[left, b, right].map(p => node(p, 5.9)))
  // A full-width cornice shelf carries the uncut corner of the next map part.
  m.indices.push(...[left, b, right].map(p => node(p, top - 0.32)))
  for (const wall of [frame(left, b), frame(b, right)]) {
    const w = wall.length
    wall.face([[0, top - 0.32, 0], [w, top - 0.32, 0], [w, top, 0], [0, top, 0]], bright)
  }
  for (const triangle of [[a, b, c], [a, c, d]]) {
    m.indices.push(...triangle.map(p => node(p, top)))
  }
}
