import { rowFrame } from '../../row-frame.js'

const marble = 0xd5c6ad, cap = 0xeee1c9, buff = 0xc3b397, recess = 0x9b8d77
const slate = 0x675f58, lead = 0x8d806a

// Coordinates along Fifth Avenue. The two shoulders terminate at the generated tower.
function light({ face, box }, x) {
  const sill = 2.68, spring = 11.1, r = 1.43
  const pane = 0x344849
  const panel = (l, b, right, h, z, color, kind = 0) => face([
    [x + l, b, z], [x + right, b, z], [x + right, h, z], [x + l, h, z],
  ], color, kind)
  const arc = (i, a, z) => {
    const theta = i * Math.PI / 24
    return [x + a * Math.cos(theta), spring + a * Math.sin(theta), z]
  }
  panel(-r, sill, r, spring, 0.038, pane, 9.375)
  for (let i = 0; i < 24; i++) {
    face([[x, spring, 0.038], arc(i, r, 0.038), arc(i + 1, r, 0.038)], pane, 9.375)
    for (const [a, b, z, tint] of [[r, 1.54, 0.19, buff], [1.54, 1.68, 0.12, recess], [1.68, 1.86, 0.24, cap]]) {
      face([arc(i, a, z), arc(i + 1, a, z), arc(i + 1, b, z), arc(i, b, z)], tint)
      for (const u of [a, b])
        face([arc(i, u, z), arc(i + 1, u, z), arc(i + 1, u, 0.016), arc(i, u, 0.016)], buff)
    }
  }
  for (const sign of [-1, 1]) {
    const pier = (a, b, t, color) => {
      const [l, h] = sign > 0 ? [a, b] : [-b, -a]
      box(x + l, sill, 0, x + h, spring, t, color)
    }
    pier(r, 1.54, 0.19, buff)
    pier(1.54, 1.68, 0.12, recess)
    pier(1.68, 1.86, 0.24, cap)
    const u = x + sign * 1.67
    box(u - 0.32, spring - 0.1, 0, u + 0.32, spring + 0.06, 0.33, cap)
  }
  box(x - 1.93, sill - 0.33, 0, x + 1.93, sill - 0.12, 0.26, recess)
  box(x - 2.08, sill - 0.12, 0, x + 2.08, sill + 0.08, 0.41, cap)
  // Diamond leading between the stiles; the precise pattern is lost behind the tree.
  for (let j = 0; j < 22; j++) {
    const y = sill + j * 0.38
    for (let i = 0; i < 12; i++) {
      const u = x - r + i * 2 * r / 12, v = u + 2 * r / 12
      const z = (i + j) % 2 ? 0.062 : 0.076
      const p = (i + j) % 2 ? u : v, q = (i + j) % 2 ? v : u
      face([[p, y, z], [p + 0.024, y, z], [q + 0.024, y + 0.38, z], [q, y + 0.38, z]], lead)
    }
  }
  for (const d of [-0.71, 0, 0.71]) panel(d - 0.038, sill, d + 0.038, spring + Math.sqrt(r * r - d * d), 0.1, buff)
  for (const y of [5.3, 8, 10.84]) panel(-r, y, r, y + 0.07, 0.1, lead)
}

function shoulder(f, north) {
  const { face, box, length } = f
  const at = (x) => north ? length - x : x
  const y = (x) => 14.16 + 0.56 * x
  const end = north ? 6.84 : 7.08
  if (!north) light(f, at(3.94))
  else box(at(1.84), 0, 0, at(1.39), 13.35, 0.18, marble)
  function strip(l, r, b, h, back, front, tint) {
    const wall = (z) => [[at(l), y(l) + b, z], [at(r), y(r) + b, z], [at(r), y(r) + h, z], [at(l), y(l) + h, z]]
    const a = wall(back), p = wall(front)
    face(a, tint, 0, 0.8)
    face(p, tint)
    for (let i = 0; i < 4; i++) {
      const j = (i + 1) % 4
      face([a[i], a[j], p[j], p[i]], buff)
    }
  }
  strip(0, end, -0.71, 0, -0.4, 0.03, marble)
  strip(0, end, -0.32, -0.17, 0.03, 0.23, buff)
  strip(0, end, -0.17, 0, 0.03, 0.32, cap)
  strip(0, end, -1.57, -1.37, 0, 0.18, buff)
  for (let x = 1.23; x < end - 0.15; x += 0.4) {
    box(at(x) - 0.078, y(x) - 2.04, 0, at(x) + 0.078, y(x) - 1.53, 0.21, buff)
    box(at(x) - 0.114, y(x) - 1.79, 0.17, at(x) + 0.114, y(x) - 1.64, 0.27, cap)
  }
  // A perforated railing rather than painted marks: a diamond opening in each bay.
  const step = (end - 1) / 11
  for (let i = 0; i < 11; i++) {
    const l = 1 + i * step
    const p = (u, v, z) => [at(l + u * step), y(l + u * step) + v, z]
    const outline = [[0, 0], [1, 0], [1, 0.56], [0, 0.56]]
    const hole = [[0.13, 0.28], [0.5, 0.05], [0.87, 0.28], [0.5, 0.51]]
    for (let j = 0; j < 4; j++) {
      const k = (j + 1) % 4
      for (const z of [-0.28, 0.1])
        face([p(...outline[j], z), p(...outline[k], z), p(...hole[k], z), p(...hole[j], z)], marble)
      face([p(...hole[j], 0.1), p(...hole[k], 0.1), p(...hole[k], -0.28), p(...hole[j], -0.28)], recess)
    }
  }
  strip(0, end, 0.56, 0.72, -0.4, 0.2, cap)
}

function pinnacle({ face, box, length }, d) {
  const center = length - 0.74
  const pt = (i, r, y) => [center + r * Math.cos(i * Math.PI / 4), y, -d + r * Math.sin(i * Math.PI / 4)]
  box(center - 0.94, -1.36, -d - 0.94, center + 0.94, 5.1, -d + 0.94, buff)
  box(center - 1.01, 5.1, -d - 1.01, center + 1.01, 5.31, -d + 1.01, cap)
  box(center - 0.81, 5.31, -d - 0.81, center + 0.81, 13.92, -d + 0.81, marble)
  const profile = [
    [13.92, 1.17], [14.09, 1.18], [14.24, 0.97], [16.8, 0.97], [17.32, 1.05],
    [17.54, 1.12], [17.63, 1.29], [17.82, 1.29], [18.06, 0.99], [22.31, 0.17],
    [22.47, 0.28], [22.57, 0.28], [22.66, 0.13], [22.99, 0.34], [23.31, 0.1], [23.76, 0.026],
  ]
  for (let i = 0; i < 8; i++) {
    for (const [h, r] of [profile[0], profile.at(-1)])
      face([[center, h, -d], pt(i, r, h), pt(i + 1, r, h)], buff)
    for (let j = 1; j < profile.length; j++) {
      const [b, r] = profile[j - 1], [h, s] = profile[j]
      const shade = 0.92 + 0.09 * Math.cos((i - 1) * Math.PI / 4)
      face([pt(i, r, b), pt(i + 1, r, b), pt(i + 1, s, h), pt(i, s, h)], j === 9 ? buff : marble, 0, shade)
    }
    for (const f of [0.25, 0.75]) {
      const [x, , z] = pt(i + f, 1.02, 0)
      box(x - 0.105, 17, z - 0.105, x + 0.105, 17.57, z + 0.105, cap)
    }
  }
}

export function draw(batch, spec) {
  const [a, b, c] = spec.ring
  const nave = rowFrame(batch, a, b, -0.68), { box, face, length } = nave
  const east = rowFrame(batch, b, c, -0.68)
  // Both sloping planes terminate on the skew lot ends; the tower passes through the ridge.
  const depth = 21.672, ridge = 10.664
  const point = (x, d, h) => [x - d * 0.162 / depth, h, -d]
  const cut = (x) => [point(x, 0, -1.4), point(x, 0, 14.09), point(x, ridge, 20.106), point(x, depth, 13.92), point(x, depth, -1.4)]
  const l = cut(0), r = cut(length)
  for (let i = 0; i < 4; i++)
    face([l[i], r[i], r[i + 1], l[i + 1]], [marble, slate, slate, buff][i])
  for (const q of [l, r]) {
    face([q[0], q[1], q[3], q[4]], marble)
    face([q[1], q[2], q[3]], marble)
  }
  box(-0.06, 20.02, -ridge - 0.18, length - 0.12, 20.2, -ridge + 0.18, 0x766d63)
  for (const north of [true, false]) shoulder(east, north)
  for (const d of [0.17, 21.29]) pinnacle(nave, d)

  // West 29th: tree cover leaves fragments of the repeated piers and cornice.
  box(0, 13.86, -0.44, length - 0.8, 14.58, 0.13, marble)
  box(0, 14.54, -0.45, length - 0.8, 14.78, 0.33, cap)
  box(0, 13.56, 0, length - 0.8, 13.84, 0.31, buff)
  box(0, 13.83, 0, length - 0.8, 13.92, 0.39, cap)
  box(0, 0.43, 0, length - 0.8, 0.68, 0.27, buff)
  for (let x = 0.26; x < length - 1; x += 0.39)
    box(x, 14.04, 0.12, x + 0.17, 14.55, 0.31, buff)
  for (let x = 1.4; x < length - 2; x += 5.05) {
    box(x - 0.52, -1.39, 0, x + 0.52, 3.93, 0.9, buff)
    box(x - 0.58, 3.91, 0, x + 0.58, 4.13, 0.97, cap)
    box(x - 0.41, 4.13, 0, x + 0.41, 12.42, 0.65, marble)
    box(x - 0.47, 12.42, 0, x + 0.47, 12.64, 0.74, cap)
    box(x - 0.32, 12.64, 0, x + 0.32, 13.57, 0.36, buff)
    const edge = Math.min(x + 4.63, length - 1.5)
    box(x + 0.4, 12.13, 0, edge, 12.29, 0.22, buff)
    for (let u = x + 0.52; u < edge - 0.1; u += 0.41)
      box(u, 11.88, 0, u + 0.14, 12.14, 0.14, buff)
  }
}
