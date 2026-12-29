import { TILE } from './geo.js'
import { rowFrame } from './row-frame.js'

// East 34th Street. Depth runs into the lot, opposite the frame's outward z.
function mass({ face, box }, { ring, fit }) {
  const [[a, b], [c, e]] = ring
  const scale = TILE / 4096 / Math.hypot(c - a, e - b)
  const [l, r, rr, rc, lc, ll] = ring.map(([x, y]) => [
    scale * ((c - a) * (x - a) + (e - b) * (y - b)),
    scale * ((e - b) * (x - a) - (c - a) * (y - b)),
  ])
  const pt = ([x, d], h) => [x, h, -d]
  const edge = ([x], [u, v], d) => [x + d * (u - x) / v, d]
  const wall = (a, b, h, k, bottom = -1.2) =>
    face([pt(a, bottom), pt(b, bottom), pt(b, k), pt(a, h)], side)
  const { eave, crest, step, main, rear } = fit
  const top = main[0] + step * main[1]
  const low = ([, d]) => rear[0] + d * rear[1]
  const left = edge(l, ll, step), right = edge(r, rr, step)
  let prevL = l, prevR = r, prevY = eave
  for (const [d, h, color] of [[1.87, crest, slate], [2.33, main[0] + 2.33 * main[1], slate], [step, top, roof]]) {
    const nextL = edge(l, ll, d), nextR = edge(r, rr, d)
    face([pt(prevL, prevY), pt(prevR, prevY), pt(nextR, h), pt(nextL, h)], color, 5)
    wall(prevL, nextL, prevY, h)
    wall(nextR, prevR, h, prevY)
    prevL = nextL
    prevR = nextR
    prevY = h
  }
  wall(right, left, top, top, low(left))
  const wing = [right, rr, rc, lc, ll, left]
  for (let i = 1; i < wing.length; i++) {
    const a = wing[i - 1], b = wing[i]
    wall(b, a, low(b), low(a))
    if (i > 1) face([pt(right, low(right)), pt(a, low(a)), pt(b, low(b))], roof, 5)
  }
  box(1.82, 15.5, -9.96, 5.53, 18, -7.15, side)
  box(1.74, 17.94, -10.05, 5.61, 18.04, -7.08, roof, 5)
  box(0.9, 8.8, -22.18, 3.96, 9.91, -20.18, roof, 5)
}

const stone = 0xded6c8, white = 0xede6d9, ash = 0xb4a999, side = 0xa29284
const bronze = 0x4d4a47, iron = 0x2c3031, glass = 0x46535b
const roof = 0x787473, slate = 0x81afab

function panel({ face }, l, b, r, t, z, color, kind = 0) {
  face([[l, b, z], [r, b, z], [r, t, z], [l, t, z]], color, kind)
}

// Cut each row into the wall rather than placing opaque panes over a solid block.
function row(f, openings, low, high, arched = false) {
  const { face, box, length } = f
  let prev = 0
  const piers = []
  for (const [x, b, a, t] of openings) {
    const door = b < 1, l = x - a, r = x + a, z = door ? -0.33 : -0.17
    piers.push([prev, l])
    prev = r
    panel(f, l, low, r, b, 0, stone)
    if (arched) {
      const arc = (i, rad, d) => [x - rad * Math.cos(i * Math.PI / 16), t + rad * Math.sin(i * Math.PI / 16), d]
      for (let i = 0; i < 16; i++) {
        const p = arc(i, a, 0), q = arc(i + 1, a, 0)
        face([p, q, [q[0], high, 0], [p[0], high, 0]], stone)
        face([p, q, arc(i + 1, a, z), arc(i, a, z)], ash)
        face([arc(i, a, z), arc(i + 1, a, z), [x, t, z]], iron, 9.375)
        face([arc(i, a, 0.065), arc(i + 1, a, 0.065), arc(i + 1, a + 0.095, 0.065), arc(i, a + 0.095, 0.065)], white)
        if (i % 2 === 1 && i < 15) {
          face([arc(i, a + 0.1, 0.014), arc(i + 0.1, a + 0.1, 0.014), arc(i + 0.1, a + 0.42, 0.014), arc(i, a + 0.42, 0.014)], side)
        }
      }
      face([[x - 0.09, t + a + 0.06, 0.16], [x + 0.09, t + a + 0.06, 0.16],
        [x + 0.17, 4.02, 0.16], [x - 0.17, 4.02, 0.16]], ash)
      box(x - 0.15, 3.91, 0, x + 0.15, 4.02, 0.19, white)
    } else panel(f, l, t, r, high, 0, stone)
    for (const j of [l, r]) {
      face([[j, b, z], [j, t, z], [j, t, 0], [j, b, 0]], ash, 0, 0.77)
      box(j - 0.054, b, -0.04, j + 0.054, t, 0.069, white)
    }
    if (!arched) face([[l, t, z], [r, t, z], [r, t, 0], [l, t, 0]], side)
    box(l - 0.09, b - 0.1, z, r + 0.09, b, 0.135, ash)
    box(l, t - 0.088, z, r, t, 0.009, ash)
    if (door) {
      panel(f, l, b, r, t, z, 0x817e73)
      for (const y of [0.95, 1.82]) for (const j of [x - 0.46, x + 0.07]) {
        box(j, y, z, j + 0.39, y + 0.71, z + 0.042, 0xaba699)
        panel(f, j + 0.05, y + 0.06, j + 0.34, y + 0.65, z + 0.052, 0x8c8a80)
      }
      box(x + 0.41, 1.58, z, x + 0.46, 1.85, z + 0.14, bronze)
    } else {
      panel(f, l, b, r, t, z, glass, 9.375)
      const mid = b + 0.49 * (t - b)
      box(l, mid, z, r, mid + 0.065, z + 0.061, bronze)
      if (a > 0.5) box(x - 0.043, b, z, x + 0.043, t, z + 0.086, ash)
      if (arched) for (let i = 0; i < 5; i++) {
        box(l, b + 0.06 + i * 0.138, -0.06, r, b + 0.084 + i * 0.138, -0.03, bronze)
      }
    }
  }
  piers.push([prev, length])
  for (const [l, r] of piers) {
    panel(f, l, low, r, high, 0, stone)
    if (arched) for (let y = 0.34; y < 3.1; y += 0.34) panel(f, l, y, r, y + 0.023, 0.01, side)
  }
}

function stairs(f) {
  const { box, face } = f
  for (let i = 0; i < 5; i++) box(0.5, -0.4, -0.28, 2.14, 0.8 - i * 0.16, 0.22 + i * 0.27, i % 2 ? ash : side)
  for (const x of [0.52, 2.12]) {
    for (let i = 0; i < 5; i++) {
      const z = 0.12 + i * 0.27, y = 0.8 - i * 0.16
      box(x - 0.017, y, z, x + 0.017, y + 0.81, z + 0.035, iron)
    }
    face([[x, 1.67, 0], [x, 0.90, 1.3], [x, 0.96, 1.3], [x, 1.73, 0]], iron)
  }
  panel(f, 2.67, -0.1, 4.54, 0.42, 0.022, iron)
  for (let i = 0; i <= 22; i++) {
    const x = 2.2 + 0.151 * i
    box(x, -0.1, 1.03, x + 0.028, 0.85, 1.058, iron)
  }
  for (const y of [0.07, 0.84]) box(2.2, y, 1.01, 5.56, y + 0.052, 1.08, iron)
  box(5.5, 0.84, 0, 5.56, 0.89, 1.06, iron)
}

function balustrade({ box, length }, base, top) {
  const z = top ? 0.06 : 0.43
  const piers = [0.24, 1.91, 2.78, 4.16, 5.07, length - 0.23]
  box(0, base, z - 0.54, length, base + 0.088, z, ash)
  box(0, base + 0.494, z - 0.19, length, base + 0.572, z + 0.04, white)
  for (let i = 0; i < piers.length; i++) {
    const x = piers[i]
    box(x - 0.19, base, z - 0.29, x + 0.19, base + 0.536, z + 0.028, stone)
    if (i === piers.length - 1) break
    const span = piers[i + 1] - x - 0.38, n = Math.round(span / 0.178)
    for (let j = 0; j < n; j++) {
      const p = x + 0.19 + (j + 0.5) * span / n
      box(p - 0.041, base + 0.088, z - 0.132, p + 0.041, base + 0.494, z - 0.027, ash)
      box(p - 0.069, base + 0.155, z - 0.156, p + 0.069, base + 0.29, z, white)
      box(p - 0.062, base + 0.405, z - 0.146, p + 0.062, base + 0.48, z - 0.011, stone)
    }
  }
}

function principal(f) {
  const { box, length: w } = f
  box(0, 4.07, -0.08, w, 4.22, 0.28, ash)
  box(0, 4.22, -0.08, w, 4.3, 0.33, white)
  for (const x of [0.26, 2.07, 2.42, 4.54, 4.89, 6.68]) {
    box(x - 0.14, 4.31, -0.01, x + 0.14, 7.22, 0.18, stone)
    box(x - 0.18, 4.31, 0, x + 0.18, 4.49, 0.24, ash)
    box(x - 0.186, 7.16, 0, x + 0.186, 7.39, 0.25, white)
    for (const s of [-0.11, 0.11]) box(x + s - 0.044, 7.12, 0.25, x + s + 0.044, 7.31, 0.31, ash)
  }
  for (const x of [1.22, 5.67]) {
    box(x - 0.57, 4.73, 0, x + 0.57, 4.84, 0.24, white)
    box(x - 0.57, 7, 0, x + 0.57, 7.1, 0.165, ash)
    box(x - 0.68, 7.12, 0, x + 0.68, 7.19, 0.24, white)
    box(x - 0.18, 4.4, 0, x + 0.18, 4.71, 0.077, ash)
  }
  box(2.49, 6.78, -0.07, 4.47, 7.4, 0.13, ash)
  box(2.56, 7.03, 0.13, 4.4, 7.35, 0.177, stone)
  box(2.49, 6.84, 0, 4.47, 6.97, 0.23, white)
  // Projecting ironwork over corbels; the stone panel is left unlettered.
  for (const x of [2.8, 3.17, 3.79, 4.16]) {
    box(x - 0.111, 3.87, 0, x + 0.111, 4.22, 0.43, side)
    box(x - 0.14, 4.03, 0, x + 0.14, 4.22, 0.65, ash)
  }
  box(2.37, 4.16, 0, 4.59, 4.29, 0.88, white)
  for (let i = 0; i <= 14; i++) {
    const x = 2.61 + i * 0.125
    box(x - 0.017, 4.29, 0.77, x + 0.017, 5.14, 0.81, iron)
  }
  for (const y of [4.4, 4.94, 5.14]) {
    box(2.59, y, 0.762, 4.38, y + 0.046, 0.82, iron)
    for (const x of [2.59, 4.34]) box(x, y, 0, x + 0.04, y + 0.046, 0.8, iron)
  }
  box(0, 7.4, 0, w, 7.56, 0.28, white)
  box(0, 7.56, 0, w, 8.06, 0.11, stone)
  box(0, 8.05, -0.05, w, 8.18, 0.46, ash)
  balustrade(f, 8.18, false)
  for (const x of [1.3, 3.5, 5.78]) {
    box(x - 0.56, 10.33, 0, x + 0.56, 10.56, 0.1, ash)
    box(x - 0.091, 10.28, 0, x + 0.091, 10.62, 0.159, white)
  }
  box(0, 10.78, -0.15, w, 10.89, 0.19, ash)
  for (let i = 0; i < 22; i++) {
    const x = 0.17 + 0.313 * i
    box(x - 0.081, 10.89, -0.066, x + 0.081, 11.29, 0.22, ash)
    box(x - 0.102, 11.04, -0.066, x + 0.102, 11.28, 0.39, stone)
  }
  box(0, 11.26, -0.09, w, 11.45, 0.5, ash)
  box(-0.03, 11.45, -0.3, w + 0.03, 11.56, 0.53, white)
  balustrade(f, 11.72, true)
}

function attic(f) {
  const { box, face, length: w } = f
  for (const x of [1.47, 5.69]) {
    const ring = (i, r, z) => {
      const h = 12.98 + r * Math.sin(i * Math.PI / 12)
      return [x + r * Math.cos(i * Math.PI / 12), h, z - (h - 12.3) * 1.87 / 4.51]
    }
    for (let i = 0; i < 24; i++) {
      face([ring(i, 0.33, 0.082), ring(i + 1, 0.33, 0.082), ring(i, 0, 0.082)], glass, 9.375)
      for (const [a, b, c, z] of [[0.33, 0.38, bronze, 0.082], [0.38, 0.46, white, 0.145], [0.46, 0.52, side, 0.064]]) {
        face([ring(i, a, z), ring(i, b, z), ring(i + 1, b, z), ring(i + 1, a, z)], c)
      }
    }
  }
  for (const x of [0.045, w - 0.15]) box(x, 12, -1.97, x + 0.1, 16.76, -1.68, side)
  box(2.68, 12.05, -1.64, 4.29, 14.38, 0.008, ash)
  panel(f, 3.02, 12.31, 3.95, 14.02, 0.032, 0x323e45, 9.375)
  box(3, 13.19, 0.031, 3.98, 13.26, 0.09, bronze)
  for (const x of [2.82, 4.15]) {
    box(x - 0.135, 12.31, 0, x + 0.135, 14.11, 0.19, stone)
    for (const y of [12.37, 13.87, 14.11]) box(x - 0.17, y, 0, x + 0.17, y + 0.11, 0.26, white)
  }
  box(2.53, 14.19, -1.56, 4.44, 14.33, 0.33, white)
  const curve = (j, y, z) => [3.485 + 1.015 * j, y + 0.73 * (1 - j * j), z]
  for (let i = -10; i < 10; i++) {
    const a = i / 10, b = (i + 1) / 10
    face([curve(a, 14.34, 0.23), curve(b, 14.34, 0.23), [3.485, 14.25, 0.23]], ash)
    face([curve(a, 14.34, 0.27), curve(b, 14.34, 0.27), curve(b, 14.47, 0.27), curve(a, 14.47, 0.27)], white)
    face([curve(a, 14.47, 0.27), curve(b, 14.47, 0.27), curve(b, 14.47, -1.57), curve(a, 14.47, -1.57)], slate, 5)
  }
  box(3.36, 14.44, 0.23, 3.61, 15.31, 0.36, stone)
}

export function draw(batch, spec) {
  const f = rowFrame(batch, spec.ring[0], spec.ring[1], -0.68)
  mass(f, spec)
  const { ground, principal: middle, upper, eave } = spec.fit
  row(f, ground, -1.2, 4.22, true)
  row(f, middle, 4.22, 8.1)
  row(f, upper, 8.1, eave)
  stairs(f)
  principal(f)
  attic(f)
}
