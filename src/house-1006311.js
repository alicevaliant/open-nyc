import { TILE } from './geo.js'
import { rowFrame } from './row-frame.js'
import { wallPlan } from './facades.js'

const brick = 0x974c40, stone = 0xc3bcab, cap = 0xe4d8be, reveal = 0x887969
const roof = 0x746d64, iron = 0x252329, dark = 0x342527, glass = 0x627684

function panel(f, l, y, r, h, z, color, kind = 0) {
  f.face([[l, y, z], [r, y, z], [r, h, z], [l, h, z]], color, kind)
}

function shell(f, ring, fit) {
  const [a, b] = ring, u = b[0] - a[0], v = b[1] - a[1]
  const k = TILE / (4096 * Math.hypot(u, v))
  const P = ring.map(([x, z]) => [k * ((x - a[0]) * u + (z - a[1]) * v), k * ((x - a[0]) * v - (z - a[1]) * u)])
  const at = ([x, d], y) => [x, y, -d]
  const left = d => [P[5][0] * d / P[5][1], d]
  const right = d => [f.length + (P[2][0] - f.length) * d / P[2][1], d]
  function wall(p, q, y, h) {
    f.face([at(p, -0.48), at(q, -0.48), at(q, h), at(p, y)], brick)
  }
  const end = right(P[4][1]), levels = [[P[0], P[1], fit.forward], [left(27), right(27), fit.valley], [P[5], end, fit.back]]
  for (let i = 1; i < levels.length; i++) {
    const [l, r, y] = levels[i - 1], [L, R, h] = levels[i]
    wall(l, L, y, h)
    wall(r, R, y, h)
    f.face([at(l, y), at(r, y), at(R, h), at(L, h)], roof, 5)
  }
  f.face([at(end, fit.back), at(P[5], fit.back), at(P[5], -0.48), at(end, -0.48)], brick)
  const tail = [end, P[2], P[3], P[4]]
  for (let i = 0; i < 3; i++) wall(tail[i], tail[i + 1], fit.tail, fit.tail)
  f.face(tail.map(p => at(p, fit.tail)), roof, 5)
  for (const [l, r, start, stop, h] of fit.strips) f.box(l, 10, -stop, r, h, -start, roof)
}

function arcade(batch, f, [a, b]) {
  const code = wallPlan(f.length, 11, 1, f.length, 3, 0, 'blank').code
  function bond(coords) {
    batch.quad(...coords.map(([x, y]) => {
      const at = i => (a[i] + (b[i] - a[i]) * x / f.length) * TILE / 4096
      return batch.vertex(at(0), y - 0.68, at(1), brick, 3, code, x / 2.4)
    }))
  }
  const wall = (l, y, r, h) => bond([[l, y], [r, y], [r, h], [l, h]])
  const spring = 8.34, base = 5.21, r = 0.89
  let edge = 0
  for (const x of [1.88, 4.02, 6.16]) {
    const l = x - r, right = x + r
    wall(edge, base, l, 10.22)
    edge = right
    panel(f, l, base, right, spring, -0.39, dark)
    panel(f, l + 0.09, base + 0.1, right - 0.09, spring - 0.09, -0.35, glass, 9.375)
    f.box(l, 6.76, -0.37, right, 6.84, -0.29, iron)
    f.box(l, spring - 0.11, -0.39, right, spring, -0.29, iron)
    f.box(l - 0.05, base - 0.09, -0.385, right + 0.05, base, 0.13, stone)
    for (const u of [l, right]) f.face([[u, base, 0], [u, base, -0.39], [u, spring, -0.39], [u, spring, 0]], reveal)
    const pt = (i, radius, z) => [x + radius * Math.cos(i * Math.PI / 18), spring + radius * Math.sin(i * Math.PI / 18), z]
    for (let i = 0; i < 18; i++) {
      const a = pt(i, r, 0), b = pt(i + 1, r, 0)
      bond([a, b, [b[0], 10.22], [a[0], 10.22]])
      f.face([a, b, pt(i + 1, r, -0.39), pt(i, r, -0.39)], reveal)
      f.face([[x, spring, -0.39], pt(i, r, -0.39), pt(i + 1, r, -0.39)], dark)
      for (const [inner, outer, z, color] of [[r, 1.015, 0.094, stone], [1.015, 1.045, 0.123, cap]]) {
        f.face([pt(i, inner, z), pt(i + 1, inner, z), pt(i + 1, outer, z), pt(i, outer, z)], color)
      }
      f.face([a, b, pt(i + 1, r, 0.094), pt(i, r, 0.094)], stone)
    }
    f.face([[x - 0.1, 9.18, 0.16], [x + 0.1, 9.18, 0.16], [x + 0.18, 9.55, 0.22], [x - 0.18, 9.55, 0.22]], reveal)
    f.box(x - 0.2, 9.51, -0.02, x + 0.2, 9.62, 0.23, cap)
  }
  wall(edge, base, f.length, 10.22)
  for (const x of [0.81, 2.95, 5.09, 7.23]) {
    f.box(x - 0.165, base, -0.015, x + 0.165, spring, 0.08, stone)
    f.box(x - 0.12, base, 0.07, x + 0.12, spring - 0.21, 0.127, cap)
    for (const y of [spring - 0.28, spring - 0.17, spring - 0.06]) {
      const w = 0.19 + 0.62 * (y - spring + 0.28)
      f.box(x - w, y, -0.06, x + w, y + 0.105, w, y === spring - 0.17 ? reveal : cap)
    }
  }
  wall(0, 10.22, f.length, 11.5)
  f.box(0.01, 10.89, -0.38, f.length - 0.01, 11.54, -0.012, brick)
  for (const [y, h, z, color] of [[9.64, 9.85, 0.14, stone], [9.85, 9.91, 0.21, cap], [10.27, 10.33, 0.22, stone],
    [10.35, 10.45, 0.53, cap], [10.45, 10.65, 0.36, reveal], [10.65, 10.76, 0.44, stone], [11.47, 11.57, 0.13, cap]]) {
    f.box(0.006, y, -0.06, f.length - 0.006, h, z, color)
  }
  for (let i = 0; i < 16; i++) f.box(0.16 + 0.52 * i, 10.17, -0.035, 0.34 + 0.52 * i, 10.36, 0.42, stone)
  for (const x of [0.48, 7.83]) {
    f.box(x - 0.44, 4.83, -0.11, x + 0.44, 6.08, 0.19, stone)
    panel(f, x - 0.32, 5.08, x + 0.32, 5.95, 0.21, reveal)
    f.box(x - 0.46, 5.98, -0.11, x + 0.46, 6.11, 0.31, cap)
    f.box(x - 0.45, 4.71, -0.11, x + 0.44, 4.89, 0.39, stone)
    f.box(x - 0.27, 4.14, -0.03, x + 0.27, 4.72, 0.26, reveal)
  }
}

function entrance(f) {
  const l = 0.83, r = 7.31, depth = -0.84
  panel(f, 0, -0.48, l, 5.21, 0, dark)
  panel(f, r, -0.48, f.length, 5.21, 0, brick)
  panel(f, l, 3.01, r, 5.21, 0, brick)
  for (const x of [l, r]) f.face([[x, -0.48, 0], [x, 3.01, 0], [x, 3.01, depth], [x, -0.48, depth]], dark)
  f.face([[l, 3.01, 0], [l, 3.01, depth], [r, 3.01, depth], [r, 3.01, 0]], dark)
  panel(f, l, -0.48, r, 3.01, depth, iron)
  for (let i = 0; i < 6; i++) {
    const x = 0.95 + i * 1.04
    panel(f, x, 0.16, x + 0.95, 2.15, -0.82, glass, 9.375)
    panel(f, x, 2.29, x + 0.95, 2.84, -0.82, glass, 9.375)
    f.box(x - 0.076, -0.06, -0.81, x, 2.87, -0.765, iron)
    f.box(x, 1.03, -0.82, x + 0.95, 1.09, -0.734, stone)
    f.box(x, 0.02, -0.795, x + 0.95, 0.16, -0.76, iron)
  }
  f.box(l, -0.18, -0.86, r, 0.042, 0.05, reveal)
  f.box(l, 2.15, -0.83, r, 2.29, -0.71, iron)
  for (const x of [0.04, 7.43]) {
    f.box(x, -0.36, -0.08, x + 0.74, 0.57, 0.16, reveal)
    f.box(x + 0.07, 0.57, -0.07, x + 0.67, 3.31, 0.093, dark)
  }
}

// Only the canopy structure and fluted surround. Poster boards and lettering omitted.
function canopy(f) {
  const pale = 0xd4d1c3, metal = 0x45434a
  f.box(0.91, 3.09, -0.04, 7.38, 4.26, 5.06, iron)
  for (let i = 0; i < 10; i++) {
    const z = 0.15 + i * 0.49
    f.box(0.97, 3.04, z, 7.32, 3.15, z + 0.052, metal)
  }
  for (const x of [1.04, 7.22]) {
    f.box(x - 0.065, -0.29, 4.56, x + 0.065, 3.26, 4.69, iron)
    f.box(x - 0.094, -0.28, 4.535, x + 0.094, 0.32, 4.719, metal)
    f.box(x - 0.1, 2.84, 4.53, x + 0.1, 3.29, 4.73, iron)
    for (const z of [0.43, 2.14, 3.89]) f.box(x - 0.04, 4.24, z, x + 0.04, 5.6, z + 0.066, metal)
    f.box(x - 0.058, 4.21, 0.06, x + 0.058, 5.58, 4.99, pale)
    f.box(x - 0.15, 5.54, 0.01, x + 0.15, 5.65, 5.06, stone)
    for (const z of [0.13, 4.48]) {
      f.box(x - 0.109, 4.56, z, x + 0.109, 5.51, z + 0.45, reveal)
      for (let i = 0; i < 4; i++) f.box(x - 0.13, 4.62, z + i * 0.117, x + 0.13, 5.49, z + i * 0.117 + 0.055, stone)
    }
    for (const h of [3.04, 4.21]) f.box(x - 0.17, h, -0.03, x + 0.17, h + 0.09, 5.1, metal)
  }
  f.box(1.03, 4.24, 4.9, 7.24, 5.57, 5.02, pale)
  f.box(0.89, 5.54, 4.89, 7.37, 5.65, 5.1, stone)
  for (const y of [3.03, 4.2]) f.box(0.88, y, 5.04, 7.4, y + 0.09, 5.14, metal)
}

export function draw(batch, spec) {
  const f = rowFrame(batch, spec.ring[0], spec.ring[1], -0.68)
  shell(f, spec.ring, spec.fit)
  arcade(batch, f, spec.ring)
  entrance(f)
  canopy(f)
}
