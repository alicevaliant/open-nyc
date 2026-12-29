import earcut from 'earcut'
import { rowFrame } from './row-frame.js'
import { wallPlan } from './facades.js'
import { TILE } from './geo.js'

// 51 East 90th. Local x right, z toward the viewer from the south front.
const buff = 0xc4a77f, brick = 0xdbc095, trim = 0xd1b790, reveal = 0x594838
const coping = 0xb29a7e, lime = 0xead8b8, light = 0xffefcd, metal = 0x2b2d31
const slate = 0x57616c, charcoal = 0x424346, iron = 0x232326
const bond = wallPlan(23.3, 28, 1, 23, 9, 1926, 'blank').code

function panel(f, l, b, r, h, z, color, kind = 0) {
  f.face([[l, b, z], [r, b, z], [r, h, z], [l, h, z]], color, kind)
}

function masonry(m, a, b) {
  const f = rowFrame(m, a, b, -0.68)
  function vertex(x, y) {
    const u = x / f.length, s = TILE / 4096
    return m.vertex((a[0] + (b[0] - a[0]) * u) * s, y - 0.68,
      (a[1] + (b[1] - a[1]) * u) * s, brick, 3, bond, x / 2.38)
  }
  f.band = (l, b, r, h) => m.quad(vertex(l, b), vertex(r, b), vertex(r, h), vertex(l, h))
  return f
}

function windowBay(f, l, b, r, h, pair, grade = false) {
  const { face, box } = f, n = pair ? 2 : 1
  const corners = [[l, b], [r, b], [r, h], [l, h]]
  for (let i = 0; i < 4; i++) {
    const a = corners[i], c = corners[(i + 1) % 4]
    face([[...a, 0], [...c, 0], [...c, -0.236], [...a, -0.236]], reveal, 0, [1.1, 0.78, 0.46, 0.63][i])
  }
  panel(f, l, b, r, h, -0.231, iron)
  for (let i = 0; i < n; i++) {
    const x = l + (r - l) * i / n, a = x + 0.067, c = x + (r - l) / n - 0.067
    const mid = grade ? h - 0.5 : (h + b) / 2
    panel(f, a, b + 0.08, c, mid - 0.039, -0.135, grade ? 0x394146 : 0x53616d, 9.375)
    panel(f, a, mid + 0.039, c, h - 0.085, -0.168, slate, 9.375)
    for (const [y, z] of [[b + 0.04, -0.119], [mid, -0.093], [h - 0.045, -0.117]])
      panel(f, a - 0.027, y - 0.043, c + 0.027, y + 0.043, z, metal)
    if (!grade) {
      for (const w of [a + (c - a) / 3, c - (c - a) / 3])
        panel(f, w - 0.012, mid, w + 0.012, h - 0.075, -0.146, metal)
      panel(f, a, mid + 0.46, c, mid + 0.482, -0.137, metal)
    }
  }
  for (let i = 0; i <= n; i++) {
    const x = l + (r - l) * i / n
    box(Math.max(l, x - 0.065), b, -0.231, Math.min(r, x + 0.065), h, -0.077, metal)
  }
  box(l - 0.048, b - 0.09, -0.185, r + 0.048, b, 0.096, coping)
  if (grade) {
    box(l - 0.08, h, -0.088, r + 0.08, h + 0.13, 0.134, light)
    for (const x of [l - 0.127, r + 0.033]) box(x, h - 0.164, -0.045, x + 0.094, h, 0.16, coping)
  }
}

function upper(f, fit, side = false) {
  const w = f.length, { axes, levels } = fit
  let last = 4.35
  for (const y of levels) {
    const b = y - 0.99, h = y + 0.99
    f.band(0, last, w, b)
    let x0 = 0
    for (const [i, x] of (side ? [w - 1.33] : axes).entries()) {
      const pair = !side && (i === 0 || i === 5), half = pair ? 1.035 : 0.46
      for (const t of side || pair ? [x] : [x - 0.69, x + 0.69]) {
        f.band(x0, b, t - half, h)
        windowBay(f, t - half, b, t + half, h, pair)
        x0 = t + half
      }
    }
    f.band(x0, b, w, h)
    last = h
  }
  f.band(0, last, w, 29.4)
}

function parapet(f) {
  const { face, box, length: w } = f
  // Four quoin strips, each framing a pair of taller-looking dark openings.
  for (const x of [0.39, 4.36, w - 4.36, w - 0.39]) {
    for (let i = 0; i < 51; i++) {
      const y = 4.35 + i * 0.47, a = i % 2 ? 0.35 : 0.383
      panel(f, x - a, y, x + a, y + 0.47, 0.008, reveal)
      const l = x - a, r = x + a, h = y + 0.422
      face([[l, y, 0.073], [r, y, 0.073], [r, h, 0.073], [l, h, 0.073]], trim)
      for (const v of [l, r]) face([[v, y, 0], [v, y, 0.073], [v, h, 0.073], [v, h, 0]], coping)
      face([[l, y, 0], [r, y, 0], [r, y, 0.073], [l, y, 0.073]], reveal)
    }
    box(x - 0.37, 28.32, 0, x + 0.37, 29.16, 0.092, lime)
    const p = (u, v) => [x + u, 28.74 + v, 0.103]
    face([p(-0.25, 0), p(0, -0.32), p(0.25, 0), p(0, 0.32)], coping)
  }
  box(4.7, 28.56, 0, w - 4.7, 28.78, 0.23, buff)
  box(4.7, 28.78, 0, w - 4.7, 28.86, 0.32, lime)
  box(0, 29.38, -0.32, w, 29.49, 0.088, lime)
  for (let i = 0; i < 6; i++) box(2.97 + 3 * i, 29.46, -0.26, 5.2 + 3 * i, 29.68, 0, buff)
  box(10.95, 29.47, -0.3, 12.35, 29.84, 0.087, buff)
  panel(f, 11.37, 29.04, 11.93, 29.78, 0.108, lime)
  for (const x of [2.44, w - 2.44]) {
    const tri = z => [[x - 1.29, 29.49, z], [x + 1.29, 29.49, z], [x, 30.94, z]]
    const outer = tri(0.08), inner = tri(-0.33)
    face(outer, buff)
    face(inner, coping)
    for (let i = 0; i < 2; i++) face([outer[i], outer[2], inner[2], inner[i]], lime)
    for (let i = 0; i < 12; i++) {
      const p = t => [x + 0.232 * Math.cos(t * Math.PI / 6), 29.99 + 0.296 * Math.sin(t * Math.PI / 6), 0.094]
      face([[x, 29.99, 0.094], p(i), p(i + 1)], light)
    }
  }
}

function lobby(f) {
  const { box, face, length: w } = f, x = w / 2
  box(0, -0.52, -0.65, w, 4.35, -0.31, lime)
  let left = 0
  for (const [c, half, b] of [[2.435, 1.035, 0.88], [5.3, 0.46, 0], [6.7, 0.46, 0.93],
    [9.03, 0.46, 0.93], [x, 1.06, 0], [14.27, 0.46, 0.93], [16.6, 0.46, 0.93], [18, 0.46, 0.93], [20.86, 1.035, 0.88]]) {
    const l = c - half, r = c + half
    box(left, -0.52, -0.302, l, 4.35, 0, lime)
    box(l, -0.52, -0.292, r, b, 0, lime)
    box(l, 3.42, -0.284, r, 4.35, 0, lime)
    if (b > 0) windowBay(f, l, b, r, 3.42, half > 1, true)
    else {
      panel(f, l, 0, r, 3.42, -0.295, iron)
      if (c === x) {
        for (const u of [l + 0.14, c + 0.04]) {
          box(u, 0, -0.294, u + 0.87, 2.41, -0.245, metal)
          panel(f, u + 0.077, 0.24, u + 0.8, 2.31, -0.22, 0x393f42, 9.375)
          const v = u < x ? u + 0.69 : u + 0.13
          box(v, 0.89, -0.229, v + 0.038, 1.34, -0.14, 0xc6a778)
        }
        // Two rising segments form the shallow point over the canopy.
        for (const sign of [-1, 1]) {
          const at = (i, pad, z) => {
            const t = i / 10
            return [x + sign * 1.06 * t, 3.55 - 0.34 * t - 0.55 * (1 - Math.sqrt(1 - t * t)) + pad, z]
          }
          for (let i = 0; i < 10; i++) {
            const p = at(i, 0, 0.023), q = at(i + 1, 0, 0.023)
            face([p, q, at(i + 1, 0.13, 0.065), at(i, 0.13, 0.065)], coping)
            face([p, q, [q[0], 2.46, 0.011], [p[0], 2.46, 0.011]], metal)
            face([at(i, 0.13, 0.065), at(i + 1, 0.13, 0.065), [q[0], 3.8, 0.003], [p[0], 3.8, 0.003]], lime)
          }
        }
      } else box(l + 0.05, 0, -0.29, r - 0.05, 3.15, -0.24, 0x907865)
    }
    left = r
  }
  box(left, -0.52, -0.302, w, 4.35, 0, lime)
  box(0, 4.03, -0.1, w, 4.13, 0.18, buff)
  box(0, 4.13, -0.1, w, 4.295, 0.234, lime)
  box(-0.035, 4.295, -0.16, w + 0.035, 4.35, 0.31, iron)
  const hood = (i, z, pad = 0) => {
    const a = i * Math.PI / 16
    return [x + 1.085 * Math.cos(a), 2.44 + 0.532 * Math.sin(a) + pad, z]
  }
  for (let i = 0; i < 16; i++) {
    face([hood(i, -0.1), hood(i + 1, -0.1), hood(i + 1, 3.42), hood(i, 3.42)], charcoal, 0, 0.79 + 0.29 * Math.sin(i * Math.PI / 16))
    face([hood(i, 3.42), hood(i + 1, 3.42), hood(i + 1, 3.42, -0.16), hood(i, 3.42, -0.16)], iron)
  }
  for (const sign of [-1, 1]) {
    const t = x + sign * 1.05, u = x + sign * 1.48
    box(t - 0.04, -0.13, 3.26, t + 0.04, 2.49, 3.34, iron)
    box(t - 0.04, 2.29, 0, t + 0.04, 2.45, 3.42, metal)
    box(u - 0.036, 2.78, 0, u + 0.036, 3.22, 0.275, iron)
    box(u - 0.084, 2.73, 0.162, u + 0.084, 3.026, 0.33, 0xfce1b2, 9.25)
    for (const y of [2.68, 3.026]) box(u - 0.118, y, 0.1, u + 0.118, y + 0.057, 0.38, metal)
  }
}

function roofs(f, plan) {
  const { face, box } = f
  function plate(loop, y, h) {
    const cap = earcut(loop.flat())
    for (let i = 0; i < cap.length; i += 3)
      face(cap.slice(i, i + 3).map(j => [loop[j][0], h, -loop[j][1]]), coping, 5)
    for (let j = 0; j < loop.length; j++) {
      const [a, b] = loop[j], [c, d] = loop[(j + 1) % loop.length]
      face([[a, y, -b], [c, y, -d], [c, h, -d], [a, h, -b]], buff, 0, 0.83)
    }
  }
  // Start the terrace behind the top sash reveals, not through the panes.
  plan[0][1] = plan[1][1] = 0.27
  box(0, 27.96, -0.295, f.length, 29.39, -0.246, buff)
  const terrace = earcut(plan.flat())
  for (let i = 0; i < terrace.length; i += 3)
    face(terrace.slice(i, i + 3).map(j => [plan[j][0], 28.02, -plan[j][1]]), coping, 5)
  plate([[1, 2.9], [20.9, 2.9], [20.9, 6.42], [16.95, 6.42], [16.95, 23.15],
    [3.06, 23.15], [3.06, 16.27], [5.48, 16.27], [5.48, 12.8], [8, 12.8], [8, 6.72],
    [4.26, 6.72], [4.26, 6.06], [1, 6.06]], 28.02, 31.14)
  for (const t of [9.1, 12.57]) box(t, 31.08, -15.59, t + 2.13, 34.39, -13.12, buff)
  box(18.91, 28, -24.86, 22.65, 35.78, -21.03, coping)
  // Rounded cluster at the back right, not a uniform 40 m tower.
  function edge(i, h) {
    const t = i * Math.PI / 12
    return [21.13 + 1.67 * Math.cos(t), h, -23.2 + 1.67 * Math.sin(t)]
  }
  for (let i = 0; i < 24; i++) {
    for (const [y, h, color] of [[35.78, 36.37, reveal], [36.37, 36.47, iron], [36.47, 38.74, reveal], [38.74, 38.84, iron], [38.84, 39.23, reveal]])
      face([edge(i, y), edge(i + 1, y), edge(i + 1, h), edge(i, h)], color, 0, 0.82 + 0.17 * Math.cos(i * Math.PI / 12))
    face([edge(i, 39.23), edge(i + 1, 39.23), [21.13, 40.03, -23.2]], slate)
  }
}

export function draw(m, { ring, fit }) {
  const [a, b] = ring, f = masonry(m, a, b)
  const dx = b[0] - a[0], dz = b[1] - a[1], k = f.length / (dx * dx + dz * dz)
  const plan = ring.map(([x, z]) => [((x - a[0]) * dx + (z - a[1]) * dz) * k,
    ((x - a[0]) * dz - (z - a[1]) * dx) * k])
  for (let j = 1; j < ring.length; j++) {
    const side = masonry(m, ring[j], ring[(j + 1) % ring.length])
    if (j === ring.length - 1) {
      panel(side, 0, -0.52, side.length - 0.61, 4.35, 0, lime)
      upper(side, fit, true)
    } else side.band(0, -0.52, side.length, 28.02)
  }
  upper(f, fit)
  lobby(f)
  parapet(f)
  roofs(f, plan)
}
