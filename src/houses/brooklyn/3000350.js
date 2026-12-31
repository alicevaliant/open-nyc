import { rowFrame } from '../../row-frame.js'
import { panel } from '../../kit/panel.js'
import { bars } from '../../kit/bars.js'
import { roundel } from '../../kit/roundels.js'
import { TILE } from '../../geo.js'

// The hipped west wing extends past a much lower court. Depth is positive inward.
function shell({ face, box, length: w }, ring, levels) {
  const [[x, z], [a, b]] = ring, k = (TILE / 4096) ** 2 / w
  const [sw, se, ne, nw, west, bevel] = ring.map(([u, v]) => [
    ((u - x) * (a - x) + (v - z) * (b - z)) * k,
    ((u - x) * (b - z) - (v - z) * (a - x)) * k,
  ])
  const point = ([x, d], y) => [x, y, -d]
  function block(plan, y, h) {
    const top = plan.map(p => point(p, h))
    for (let i = 0; i < plan.length; i++) {
      const j = (i + 1) % plan.length
      face([point(plan[i], y), point(plan[j], y), top[j], top[i]], wall)
      if (i > 0 && j) face([top[0], top[i], top[j]], 0x756f67, 5)
    }
  }
  const [, , , terrace, head, upper, peak, court, eave, spur] = levels.map(row => row[1])
  const divide = [15.28, nw[1] + (ne[1] - nw[1]) * (15.28 - nw[0]) / (ne[0] - nw[0])]
  const edge = [w + (ne[0] - w) * 16.4 / ne[1], 16.4]
  block([sw, se, ne, nw, west, bevel], -0.46, court)
  block([sw, [15.28, 0], divide, nw, west, bevel], court, eave)
  block([[15.28, 0], se, edge, [15.28, 16.4]], court, terrace)
  box(21.7, court, -22.45, 26.95, spur, -16.4, wall)
  box(17.7, terrace, -6.65, 25.66, head, -2.45, ash)
  box(17.85, spur - 0.22, -17.16, 27.4, upper, -10.43, ash)
  box(22.55, spur, -20.51, 25.63, peak, -17.65, ash)

  const [left, right, front] = levels
  const rx = (right[1] - left[1]) / (left[2] - right[2]), ridge = left[1] + rx * left[2]
  const p = [rx, ridge, -(ridge - front[1]) / front[2]], q = [rx, ridge, -30.12]
  const l = [-2.56, 34.99, -1.64], r = [14.44, 34.99, -1.64]
  const back = [r[0], r[1], q[2]], far = [l[0], l[1], q[2]]
  face([l, r, p], metal)
  face([r, back, q, p], metal, 0, 0.84)
  face([far, l, p, q], metal, 0, 1.05)
  face([back, far, q], ash)
  box(l[0], eave, q[2], r[0], l[1], l[2], ash)
}

const wall = 0xb0846b, ash = 0xbfa38e, metal = 0x697568
const trim = 0xe5c9a2, light = 0xf6dfba, shade = 0x8d644f, recess = 0x392c2a
const wood = 0x51413a, glass = 0x526374

function sash(f, x, y, h, w, d = 0.06) {
  const l = x - w / 2, r = x + w / 2, t = (y + h) / 2
  panel(f, l - 0.095, y, r + 0.095, h + 0.1, d, recess)
  panel(f, l, y + 0.08, r, h - 0.09, d + 0.012, glass, 9.375)
  panel(f, l, t, r, t + 0.065, d + 0.033, wood)
  if (w > 1) panel(f, x - 0.035, y, x + 0.035, h, d + 0.033, wood)
  f.face([[r, y, d], [r + 0.15, y, d + 0.14], [r + 0.15, h, d + 0.14], [r, h, d]], shade)
  f.face([[l, y, d], [l - 0.15, y, d + 0.14], [l - 0.15, h, d + 0.14], [l, h, d]], trim)
  f.face([[l, h, d], [r, h, d], [r + 0.15, h, d + 0.14], [l - 0.15, h, d + 0.14]], shade)
}

function shaft(f, x, y, h) {
  const p = (i, v, r) => [x + r * Math.cos(i * Math.PI / 6), v, 0.22 + r * Math.sin(i * Math.PI / 6)]
  for (let i = 0; i < 6; i++)
    f.face([p(i, y, 0.36), p(i + 1, y, 0.36), p(i + 1, h, 0.31), p(i, h, 0.31)], trim, 0, 0.73 + i * 0.078)
  f.box(x - 0.42, y - 0.27, 0, x + 0.42, y + 0.09, 0.66, trim)
  f.box(x - 0.45, h - 0.06, 0, x + 0.45, h + 0.24, 0.68, light)
  for (const u of [-0.24, 0, 0.24])
    f.face([[x + u - 0.13, h + 0.18, 0.72], [x + u, h - 0.21, 0.56], [x + u + 0.13, h + 0.18, 0.72]], ash)
}

function wreath(f, x, y, r, z) {
  const p = (i, radius, d) => [x + r * radius * Math.cos(i * Math.PI / 10), y + r * radius * Math.sin(i * Math.PI / 10), d]
  for (let i = 0; i < 20; i++) {
    f.face([p(i, 0.65, z), p(i + 1, 0.65, z), [x, y, z]], ash)
    f.face([p(i, 0.65, z), p(i, 0.76, z + 0.21), p(i + 1, 0.76, z + 0.21), p(i + 1, 0.65, z)], shade)
    f.face([p(i, 0.76, z + 0.21), p(i, 1, z + 0.17), p(i + 1, 1, z + 0.17), p(i + 1, 0.76, z + 0.21)], light)
    f.face([p(i, 0.95, z + 0.18), p(i + 0.5, i % 2 ? 1.42 : 1.21, z), p(i + 1, 0.95, z + 0.18)], i % 2 ? trim : light)
  }
}

function arch(f, x) {
  const p = (i, r, d) => [x + 3.41 * r * Math.cos(i * Math.PI / 16), 25.55 + 3.13 * r * Math.sin(i * Math.PI / 16), d]
  for (let i = 0; i < 16; i++) {
    f.face([[x, 25.55, 0.05], p(i, 1, 0.05), p(i + 1, 1, 0.05)], glass, 9.375, 0.78)
    f.face([p(i, 1, 0.05), p(i, 1, 0.47), p(i + 1, 1, 0.47), p(i + 1, 1, 0.05)], shade, 0, 0.56 + i / 28)
    f.face([p(i, 1, 0.47), p(i, 1.1, 0.31), p(i + 1, 1.1, 0.31), p(i + 1, 1, 0.47)], light)
  }
  for (const u of [-1.12, 1.12]) f.box(x + u - 0.16, 25.45, 0, x + u + 0.16, 28.55, 0.31, trim)
  panel(f, x - 3.22, 26.47, x + 3.22, 26.58, 0.08, wood)
  panel(f, x - 0.05, 25.55, x + 0.05, 28.68, 0.08, wood)
  wreath(f, x, 29.05, 0.53, 0.48)
}

function hood(f, x) {
  const p = (u, i) => [x + u, 4.25 + 0.57 * Math.sin(i * Math.PI / 8), 0.8 * Math.cos(i * Math.PI / 8)]
  for (let i = 0; i < 4; i++) {
    f.face([p(-0.8, i), p(0.8, i), p(0.8, i + 1), p(-0.8, i + 1)], 0xc55434, 0, 0.82 + 0.09 * i)
    for (const u of [-0.8, 0.8]) f.face([[x + u, 4.25, 0], p(u, i), p(u, i + 1)], 0xaf4128)
  }
  panel(f, x - 0.8, 3.09, x + 0.8, 4.25, 0.8, 0xc34a29)
  for (const u of [-0.8, 0.8]) f.face([[x + u, 3.09, 0], [x + u, 3.09, 0.8], p(u, 0), [x + u, 4.25, 0]], 0xae432b)
}

// The adjacent sash reveals finish at z = 0.20. Join them with brick piers
// that flare out into stone where they meet the common sill and lintel.
function middle(f, x, y) {
  const h = y + 2.37
  for (const u of [x - 2.21, x, x + 2.21]) sash(f, u, y, h, 1.19)
  f.box(x - 3.16, y - 0.14, 0, x + 3.16, y, 0.26, trim)
  const keyed = y < 14, head = keyed ? h + 0.59 : 16.75
  const lower = (u) => [u, h, 0.2], upper = (u) => [u, head, 0.18]
  let left = lower(x - 2.955), top = upper(x - 3.15)
  for (const u of [x - 1.105, x + 1.105]) {
    panel(f, u - 0.36, y + 0.25, u + 0.36, h - 0.21, 0.2, 0xc09069)
    for (const [base, inner, d] of [[y, y + 0.25, 0.25], [h, h - 0.21, 0.2]]) {
      const a = [u - 0.445, base, d], b = [u + 0.445, base, d]
      const l = [u - 0.36, inner, 0.2], r = [u + 0.36, inner, 0.2]
      f.face([a, b, r, l], trim)
      f.face([l, [a[0], base, 0.1], a], ash)
      f.face([r, b, [b[0], base, 0.1]], shade)
    }
    if (keyed) {
      f.face([left, lower(u - 0.36), upper(u - 0.16), top], ash)
      left = lower(u + 0.36)
      top = upper(u + 0.16)
      f.face([lower(u - 0.36), left, top, upper(u - 0.16)], trim)
    }
  }
  f.face([left, lower(x + 2.955), upper(x + 3.15), top], ash)
  if (keyed) f.face([upper(x - 3.15), upper(x + 3.15), [x + 3.15, head, 0], [x - 3.15, head, 0]], wall)
  for (const s of [-1, 1]) {
    const a = lower(x + 2.955 * s), b = upper(x + 3.15 * s)
    f.face([a, b, [b[0], head, 0], [a[0], h, 0]], shade)
  }
}

function elevation(f, centers, bottom, south) {
  const { box } = f
  for (const x of bottom) {
    for (const u of [x - 2.21, x, x + 2.21]) {
      sash(f, u, 2.07, 4.92, 1.16)
      if (south ? x < 20 : x > 19) hood(f, u)
      f.face([[u - 0.62, 4.91, 0.16], [u + 0.62, 4.91, 0.16], [u + 0.93, 5.84, 0.18], [u - 0.93, 5.84, 0.18]], ash)
    }
    for (const y of [6.32, 10.12, 14.09]) middle(f, x, y)
  }
  for (const x of centers) {
    for (const u of [x - 2.16, x, x + 2.16]) {
      sash(f, u, 18.1, 20.25, 1.34)
      sash(f, u, 21.34, 23.58, 1.34)
      sash(f, u, 30.39, 31.67, 1.33)
    }
    for (const u of [x - 3.45, x + 3.45]) shaft(f, u, 18.67, 23.98)
    for (const u of [-1, 1]) {
      box(x + u * 1.09 - 0.12, 18.1, 0, x + u * 1.09 + 0.12, 20.48, 0.34, trim)
      f.face([[x + 1.71 * u, 20.72, 0.48], [x, 21.51, 0.48], [x, 21.72, 0.38], [x + 1.71 * u, 20.93, 0.38]], light)
    }
    box(x - 3.02, 20.47, 0, x + 3.02, 20.8, 0.34, trim)
    wreath(f, x, 20.72, 0.53, 0.43)
    arch(f, x)
  }
  for (const x of [centers[0] - 3.43, (centers[0] + centers[1]) / 2, (centers[1] + centers[2]) / 2, centers[2] + 3.43]) {
    wreath(f, x, 17.21, 0.76, 0.59)
    box(x - 0.82, 24.3, 0, x + 0.82, 25.72, 0.67, trim)
  }
}

// Continue each belt around the bend, keeping both ends tangent to the straight walls.
function bend(f) {
  function map([x, y, d]) {
    const t = x * Math.PI / 13
    return [-(4.139 + d) * Math.cos(t), y, -4.007 + (4.007 + d) * Math.sin(t)]
  }
  function face(points, ...args) {
    f.face(points.map(map), ...args)
  }
  function box(l, y, z, r, h, d, c) {
    const p = t => [[l, y, t], [r, y, t], [r, h, t], [l, h, t]]
    const a = p(z), b = p(d)
    face(b, c)
    for (let i = 0; i < 4; i++) {
      const j = (i + 1) % 4
      face([a[i], a[j], b[j], b[i]], c, 0, [0.6, 0.77, 1.05, 0.83][i])
    }
  }
  return { face, box, length: 6.5 }
}

// Unlike the small medallions on the straight walls the corner eye has
// a real aperture. The lower leaves spread past the moulded rim.
function eye(f) {
  const x = 3.25, y = 27.17
  roundel(f, { x, y, segments: 20 }, ({ disc, radial }) => {
    disc(0.56, 0.08, glass, 9.375, 0.74)
    radial(0.56, 0.08, 0.63, 0.15, recess)
    radial(0.63, 0.15, 0.65, 0.49, shade)
    radial(0.65, 0.49, 0.76, 0.55, light)
    radial(0.76, 0.55, 0.85, 0.34, ash)
    radial(0.85, 0.34, 1.03, 0.43, trim)
    radial(1.03, 0.43, 1.13, 0, ash)
  })
  for (const s of [-1, 1]) {
    const p = (u, v, d) => [x + s * u, y + v, d]
    for (const [u, v] of [[1.53, -1.19], [1.46, -0.58], [1.39, 0.11], [1.45, 0.81]]) {
      const a = p(u - 0.61, v - 0.34, 0), b = p(u - 0.35, v, 0.44)
      f.face([a, p(u, v, 0.07), b], trim)
      f.face([b, p(u, v, 0.07), p(u - 0.43, v + 0.32, 0)], light)
    }
    f.face([p(0, 1.44, 0.54), p(1.38, 0.79, 0.18), p(0, 0.87, 0.49)], trim)
    f.face([p(0, -1.4, 0.48), p(1.32, -0.99, 0.2), p(0, -0.89, 0.51)], light)
  }
  f.box(x - 0.23, y + 0.97, 0, x + 0.23, y + 1.49, 0.59, ash)
}

function doorway(f) {
  for (let i = 0; i < 10; i++) {
    const a = 0.65 * i, b = a + 0.65
    panel(f, a, -0.42, b, 34.07, 0, wall)
    f.face([[a, 34.07, 0], [b, 34.07, 0], [b, 34.07, -0.67], [a, 34.07, -0.67]], metal)
  }
  for (const x of [0.94, 3.47, 5.57]) {
    for (const y of [6.32, 10.12, 14.09, 18.1, 21.34]) {
      sash(f, x, y, y + 2.39, x === 3.47 ? 1.56 : 0.78, 0.19)
      f.box(x - 0.78, y - 0.16, 0, x + 0.78, y, 0.36, trim)
    }
  }
  for (const x of [1.84, 4.66]) shaft(f, x, 18.4, 24.43)
  eye(f)
  // Paired consoles between the corner lights and at their shoulders.
  for (const x of [1.96, 4.71, 6.23]) {
    bars(f, { x, count: 2, first: -0.5, pitch: 0.29 }, [
      [0.1, 15.67, 16.49, 0, 0.22, trim],
      [0.12, 16.39, 16.95, 0.08, 0.39, light],
    ])
  }
  for (const x of [2.69, 3.81]) sash(f, x, 1.05, 4.42, 0.93, 0.18)
  for (let i = 0; i < 6; i++) {
    const y = 1.05 - 0.175 * i, d = 0.44 + 0.29 * i
    f.box(2.02, 0, 0, 4.48, y, d, ash)
    panel(f, 2.02, y - 0.08, 4.48, y, d + 0.02, shade)
  }
  // The deep, unlettered fabric hood follows the curve over the doors.
  for (let i = 0; i < 10; i++) {
    const a = i * 0.65, b = a + 0.65
    const p = (x, j) => [x, 4.53 + 1.59 * Math.sin(j * Math.PI / 10), 1.62 * Math.cos(j * Math.PI / 10)]
    for (let j = 0; j < 5; j++)
      f.face([p(a, j), p(b, j), p(b, j + 1), p(a, j + 1)], 0xb7472c, 0, 0.8 + j * 0.08)
    panel(f, a, 4.03, b, 4.53, 1.62, 0xac3e28)
  }
}

function belts(f, curved) {
  const { length: w, face } = f, n = curved ? 10 : 1
  for (let i = 0; i < n; i++) {
    const l = w * i / n, r = w * (i + 1) / n
    for (let y = 0.62; y < 17; y += 0.63) panel(f, l, y, r, y + 0.048, 0.033, shade)
    for (const [y, h, d, c] of [
      [1.47, 1.78, 0.19, ash], [5.81, 6.08, 0.29, trim], [6.08, 6.26, 0.42, ash],
      [16.75, 16.94, 0.25, trim], [16.94, 17.81, 0.44, ash], [17.81, 18.07, 0.55, light],
      [23.92, 24.31, 0.24, trim], [24.31, 25.02, 0.38, ash], [25.02, 25.48, 0.56, trim],
      [29.9, 30.18, 0.26, trim], [31.82, 32.09, 0.28, trim], [32.09, 32.41, 0.48, metal],
      [33.15, 33.59, 1.02, metal], [33.59, 33.74, 1.18, ash], [33.74, 34.07, 1.11, metal],
    ]) {
      panel(f, l, y, r, h, d, c)
      face([[l, y, 0], [r, y, 0], [r, y, d], [l, y, d]], c, 0, 0.61)
      face([[l, h, 0], [r, h, 0], [r, h, d], [l, h, d]], c)
    }
  }
  const count = Math.round(w / 1.13)
  for (let i = 0; i < count; i++) {
    const x = w * (i + 0.5) / count
    f.box(x - 0.19, 32.55, 0, x + 0.19, 33.2, 0.84, metal)
    f.box(x - 0.24, 32.95, 0, x + 0.24, 33.14, 0.99, ash)
  }
}

export function draw(batch, { ring, fit }) {
  const south = rowFrame(batch, ring[0], ring[1], -0.68)
  const west = rowFrame(batch, ring[3], ring[4], -0.68)
  const corner = bend(south)
  shell(south, ring, fit.levels)
  elevation(south, fit.south, [6.64, 14.25, 21.86], true)
  elevation(west, fit.west, [5.61, 12.98, 20.35], false)
  doorway(corner)
  for (const f of [south, west, corner]) belts(f, f === corner)
}
