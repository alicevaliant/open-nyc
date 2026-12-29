import { rowFrame } from './row-frame.js'
import { TILE } from './geo.js'

// The two ridges are transverse; the high service roofs are on the longer leg.
function mass({ face, box, length: w }, ring, { section, roof }) {
  const [a, b] = ring
  const u = (b[0] - a[0]) * TILE / (4096 * w)
  const v = (b[1] - a[1]) * TILE / (4096 * w)
  const [, , c, d, e, f] = ring.map(([x, z]) => {
    x = (x - a[0]) * TILE / 4096
    z = (z - a[1]) * TILE / 4096
    return [u * x + v * z, v * x - u * z]
  })
  const edge = (end, t) => [end[0] * t / end[1] + (end === c ? w * (1 - t / end[1]) : 0), t]
  const point = ([x, t], y) => [x, y, -t]
  const wall = (p, q, h, k = h) => face([
    point(p, -0.5), point(q, -0.5), point(q, k), point(p, h),
  ], 0xb39784)
  const deck = (p, q, r, s, h, k = h) => face([
    point(p, h), point(q, h), point(r, k), point(s, k),
  ], 0x8a8179, 5)
  let p = [0, 0], q = [w, 0], y = section[0][1]
  for (const [t, h] of section.slice(1)) {
    const r = edge(c, t), s = edge(f, t)
    wall(s, p, h, y)
    wall(q, r, y, h)
    deck(p, q, r, s, y, h)
    p = s
    q = r
    y = h
  }
  const j = edge(c, e[1])
  deck(p, q, j, e, y)
  face([point(p, y), point(e, y), point(f, y)], 0x8a8179, 5)
  wall(f, p, y)
  wall(q, j, y)
  wall(e, f, y)
  wall(d, e, y)
  wall(c, d, y)
  wall(j, c, y)
  deck(e, j, c, d, y)
  const cap = (l, r, start, end, i) => box(l, y - 0.1, -end, r, roof[i][2], -start, 0x998e82, 5)
  cap(1.42, 3.25, 13.72, 16.39, 11)
  cap(14.78, 19.48, 11.7, 17.91, 9)
  cap(16.24, 22.54, 17.91, 22.48, 10)
  cap(11.04, 16.24, 22.48, 28.33, 7)
  cap(16.24, 22.54, 22.48, 28.33, 8)
}

const stone = 0xb3a092, lime = 0xdfd0be, bronze = 0x576356, edge = 0xa1a889
const shade = 0x353537, pane = 0x647484

function panel({ face }, x, y, r, h, z, color, kind = 0) {
  face([[x, y, z], [r, y, z], [r, h, z], [x, h, z]], color, kind)
}

function rosette({ face }, x, y, z, r) {
  const p = (i, k, d) => [x + r * k * Math.cos(i * Math.PI / 6),
    y + r * k * 1.19 * Math.sin(i * Math.PI / 6), z + d]
  for (let i = 0; i < 12; i++) {
    face([p(i, 1, 0), p(i + 1, 1, 0), p(i + 1, 0.79, 0.031), p(i, 0.79, 0.031)], edge)
    face([p(i, 0.79, 0.031), p(i + 1, 0.79, 0.031), [x, y, z + 0.05]], bronze)
    if (i % 2 === 0) face([p(i, 0.68, 0.06), p(i + 1, 0.68, 0.06), [x, y, z + 0.1]], edge)
  }
}

// Four sash planes meet at the mullions. The first tier springs from a flat sill.
function bow(f, x, y, h, first) {
  const { face } = f
  const w = 1.315, belt = h - 0.88
  const depth = [0.08, 0.43, 0.57, 0.43, 0.08]
  for (let j = 0; j < 4; j++) {
    const point = (u, v, d) => {
      const bend = depth[j] * (1 - u) + depth[j + 1] * u
      return [x + (u + j - 2) * w, v, d + (first ? bend * Math.min(1, (v - y) / (belt - y)) : bend)]
    }
    const sheet = (a, b, l, r, d, c, k) => face([
      point(l, a, d), point(r, a, d), point(r, b, d), point(l, b, d),
    ], c, k)
    sheet(y, belt, 0, 1, 0.04, j % 2 ? pane : 0x536276, 9.375)
    for (const u of [0, 0.93]) sheet(y, belt, u, u + 0.07, 0.10, bronze)
    sheet(y, belt, 0.066, 0.085, 0.117, edge)
    const mid = (y + belt) / 2
    sheet(mid, mid + 0.083, 0.05, 0.95, 0.082, shade)
    sheet(belt, h, 0, 1, 0.13, bronze)
    for (const v of [belt, belt + 0.12, h - 0.13]) {
      sheet(v, v + 0.076, 0, 1, 0.19, edge)
      face([point(0, v, 0.02), point(1, v, 0.02), point(1, v, 0.19), point(0, v, 0.19)], shade)
    }
    sheet(h - 0.054, h, 0, 1, 0.135, shade)
    face([point(0, h, 0.14), point(1, h, 0.14), point(1, h, -depth[j + 1]), point(0, h, -depth[j])], bronze)
    for (let i = 0; i < 3; i++) {
      const loop = (k, r) => point((i + 0.5 + 0.48 * r * Math.cos(k * Math.PI / 3)) / 3,
        h - 0.41 + 0.25 * r * Math.sin(k * Math.PI / 3), 0.17)
      for (let k = 0; k < 6; k++) face([loop(k, 1), loop(k + 1, 1), loop(k + 1, 0.66), loop(k, 0.66)], edge)
    }
    if (j === 0 || j === 3) {
      const side = j === 0 ? 0 : 1
      for (const [a, b, d] of [[y, belt, 0.1], [belt, h, 0.14]]) {
        const p = point(side, a, d), q = point(side, b, d)
        face([p, q, [q[0], b, 0], [p[0], a, 0]], bronze)
      }
    }
  }
  f.box(x - 0.32, h - 0.86, 0.61, x + 0.32, h + 0.034, 0.816, bronze)
  rosette(f, x, h - 0.41, 0.832, 0.33)
}

function arch(f, x, y, h, n, z) {
  const { box, face } = f
  const l = x - 2.63, r = x + 2.63
  panel(f, l, y, r, h - 0.6, z, pane, 9.375)
  const v = (i) => [l + i * 5.26 / 12, h - 0.6 * ((i - 6) / 6) ** 2]
  const p = (i, lift, d) => [v(i)[0], v(i)[1] + lift, z + d]
  for (let i = 0; i < 12; i++) {
    const a = [v(i)[0], h - 0.6, z], b = [v(i + 1)[0], h - 0.6, z]
    if (!i) face([a, b, p(i + 1, 0, 0)], shade)
    else if (i === 11) face([a, b, p(i, 0, 0)], shade)
    else face([a, b, p(i + 1, 0, 0), p(i, 0, 0)], shade)
    face([p(i, 0, 0), p(i + 1, 0, 0), p(i + 1, 0, 0.39), p(i, 0, 0.39)], shade)
    face([p(i, 0, 0.39), p(i + 1, 0, 0.39), p(i + 1, 0.24, 0.39), p(i, 0.24, 0.39)], n === 3 ? lime : edge)
    face([p(i, 0.24, 0.39), p(i + 1, 0.24, 0.39), p(i + 1, 0.24, -0.06), p(i, 0.24, -0.06)], bronze)
  }
  for (const t of [y + 0.95, h - 1.94]) panel(f, l, t, r, t + 0.11, z + 0.04, shade)
  const belt = n === 3 ? 32.82 : 45.35
  box(l, belt - 0.08, 0, r, belt + 0.21, z + 0.19, bronze)
  box(l, belt + 0.19, 0, r, belt + 0.28, z + 0.23, edge)
  for (let j = 1; j < n; j++) {
    const u = l + 5.26 * j / n
    box(u - 0.098, y, 0, u + 0.098, v(j * 12 / n)[1], z + 0.25, bronze)
    panel(f, u - 0.055, y, u + 0.055, v(j * 12 / n)[1], z + 0.27, edge)
  }
}

function crown(f, x) {
  const { box } = f, l = x - 2.63, r = x + 2.63
  arch(f, x, 30.15, 36.49, 3, 0.055)
  for (const u of [x - 1.76, x, x + 1.76]) {
    panel(f, u - 0.69, 37.45, u + 0.69, 40.51, 0.026, shade)
    panel(f, u - 0.62, 37.58, u + 0.62, 40.26, 0.043, pane, 9.375)
    panel(f, u - 0.64, 38.91, u + 0.64, 39.06, 0.074, bronze)
    box(u - 0.77, 40.31, 0, u + 0.77, 40.65, 0.27, lime)
  }
  for (const u of [x - 2.6, x - 0.88, x + 0.88, x + 2.6]) {
    box(u - 0.14, 40.5, 0, u + 0.14, 41.49, 0.49, bronze)
    box(u - 0.16, 41.08, 0, u + 0.16, 41.49, 1.02, edge)
  }
  box(l - 0.13, 41.48, -0.04, r + 0.13, 41.75, 1.09, bronze)
  arch(f, x, 41.75, 47.75, 4, 0.086)
  for (const t of [41.78, 42.89]) box(l, t, 0.98, r, t + 0.15, 1.12, edge)
  for (let i = 0; i <= 30; i++) {
    const u = l + i * 5.26 / 30
    panel(f, u - 0.033, 41.92, u + 0.033, 42.9, 1.064, bronze)
  }
  for (const u of [l, x - 1.32, x, x + 1.32, r]) box(u - 0.071, 41.71, 0.99, u + 0.071, 43.09, 1.16, edge)
  for (const u of [l, r]) box(u - 0.11, 41.75, 0, u + 0.11, 47.42, 0.32, bronze)
  box(x - 1.86, 48.21, -0.12, x + 1.86, 49.17, 0.47, bronze)
  box(x - 1.91, 49.12, -0.09, x + 1.91, 49.49, 0.67, edge)
}

// Relief blocks stand in for the figures set between the top windows.
function pier({ face, box }, x) {
  box(x - 0.94, 37.18, 0, x + 0.94, 43.32, 0.24, bronze)
  box(x - 0.64, 35.74, 0.04, x + 0.64, 37.35, 0.38, stone)
  box(x - 1.04, 37.12, 0.08, x + 1.04, 37.6, 0.65, lime)
  for (const dx of [-0.75, 0.75]) {
    box(x + dx - 0.19, 37.6, 0.08, x + dx + 0.19, 43.82, 0.73, edge)
    box(x + dx - 0.28, 43.22, 0.36, x + dx + 0.28, 44.05, 0.94, bronze)
  }
  for (const s of [-1, 1]) face([
    [x, 37.7, 0.95], [x + 0.34 * s, 37.7, 0.58],
    [x + 0.52 * s, 42.47, 0.83], [x, 42.87, 1.01],
  ], s < 0 ? lime : stone)
  rosette({ face }, x, 43.26, 0.91, 0.42)
  box(x - 0.52, 43.78, 0, x + 0.52, 44.26, 1.12, edge)
}

export function draw(batch, { ring, fit }) {
  const f = rowFrame(batch, ring[0], ring[1], -0.68)
  mass(f, ring, fit)
  panel(f, 0, -0.5, f.length, 48.34, 0, stone)
  f.box(0, 48.32, -0.27, f.length, 49.29, 0.18, bronze)
  const { box } = f
  for (const x of fit.axes) {
    // Only the top of the opening below the bow is in frame.
    panel(f, x - 2.63, 9.22, x + 2.63, 10.44, 0.03, shade)
    for (const dx of [-0.85, 0.85]) box(x + dx - 0.09, 9.22, 0, x + dx + 0.09, 10.44, 0.16, bronze)
    for (const dx of [-2.21, -0.74, 0.74, 2.21]) {
      box(x + dx - 0.17, 11.38, 0, x + dx + 0.17, 11.91, 0.32, stone)
      box(x + dx - 0.23, 11.63, 0, x + dx + 0.23, 11.91, 0.45, lime)
    }
    box(x - 2.73, 11.82, 0, x + 2.73, 12, 0.51, bronze)
    for (let i = 0; i < 5; i++) bow(f, x, fit.levels[i], fit.levels[i + 1], i === 0)
    crown(f, x)
  }
  for (const x of [1.05, 7.775, 15.205, 21.93]) pier(f, x)
}
