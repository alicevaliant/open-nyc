import earcut from 'earcut'
import { ORIGIN, TILE, rad } from './geo.js'
import { rowFrame } from './row-frame.js'
import { panel } from './kit/panel.js'
import { lettering } from './lettering.js'
import { farley, gallery, vault } from './farley.js'
import plaza from '../surveys/penn-plaza.json' with { type: 'json' }

const unit = TILE / 4096,
  grade = -0.68
const steel = 0x243645,
  pale = 0xe5dfd3,
  stone = 0xcfc1aa
const rotation = 29.1 * rad
function grid(u, v) {
  return [
    (881.104 + u * Math.cos(rotation) - v * Math.sin(rotation)) / unit,
    (-4070.524 + u * Math.sin(rotation) + v * Math.cos(rotation)) / unit,
  ]
}

function slab(m, plan, y, color) {
  const first = m.pos.length / 3
  for (const [x, z] of plan) m.vertex(x, y, z, color)
  for (const i of earcut(plan.flat())) m.indices.push(first + i)
}

function curtain(f, bottom, top, rows, bay, dark) {
  const w = f.length,
    n = Math.ceil(w / bay),
    h = (top - bottom) / rows
  const frame = dark ? 0x151f2a : steel
  for (let j = 0; j < rows; j++) {
    const y = bottom + h * j
    panel(f, 0, y, w, y + h, 0, dark ? 0x293d49 : 0x51718b, 9.375)
    for (let i = 0; i < n; i += 3) {
      const lit = (7 * i + 17 * j + i * j) % 13 < (bottom < 20 ? 9 : 4)
      const l = (w * i) / n,
        r = (w * Math.min(n, i + 3)) / n
      const tint = dark ? 0x263844 : (i + j) % 2 ? 0x46657e : 0x58768a
      panel(f, l, y + h * 0.14, r, y + h * 0.86, 0.03, tint, 9.375)
      if (lit) panel(f, l, y + h * 0.68, r, y + h * 0.78, 0.05, 0xb69d71, 9.25)
    }
    panel(f, 0, y, w, y + 0.18, 0.07, frame)
    panel(f, 0, y + h - 0.22, w, y + h, 0.07, frame)
  }
  for (let i = 0; i <= n; i++) {
    const x = (w * i) / n
    panel(f, x - 0.048, bottom, x + 0.048, top, 0.1, frame)
  }
}

function slant(f, a, b, h, z, r, rake = 0) {
  for (const side of [-1, 1]) {
    const d = z + r * side
    f.face(
      [
        [a - r, 0, d],
        [a + r, 0, d],
        [b + r, h, d + rake],
        [b - r, h, d + rake],
      ],
      pale,
      0.25,
    )
    const l = a + r * side,
      u = b + r * side
    f.face(
      [
        [l, 0, z - r],
        [l, 0, z + r],
        [u, h, z + r + rake],
        [u, h, z - r + rake],
      ],
      0xada798,
    )
  }
}

function bustle(f) {
  const w = f.length
  for (let i = 0; i < 6; i++) {
    const x = (w * (i + 0.5)) / 6
    for (const sign of [-1, 1]) slant(f, x + sign * 8, x + sign * 1.2, 15.3, -5, 0.51)
    f.box(x - 3.6, 15.22, -7, x + 3.6, 15.7, -3, steel)
  }
  for (let d = -22; d <= -1; d += 3) {
    f.face(
      [
        [0, 15.62, d],
        [w, 15.62, d],
        [w, 15.62, d + 0.12],
        [0, 15.62, d + 0.12],
      ],
      0xffd093,
      9,
    )
  }
  f.box(0, 15.29, -0.55, w, 15.73, 0.24, pale, 0.25)
}

function concourse(f) {
  const x = f.length / 2
  for (let i = -4; i <= 4; i++) {
    const a = x + i * 3.3
    panel(f, a - 1.6, 0, a + 1.6, 4.8, 0.23, steel, 9.375)
    panel(f, a - 1.49, 3.9, a + 1.49, 4.55, 0.26, 0xffce86, 9.25)
    f.box(a - 0.055, 0, 0.2, a + 0.055, 3.9, 0.33, pale)
  }
  f.box(x - 16, 4.75, 0.12, x + 16, 7.2, 0.5, 0x142333)
  lettering(f, 'PENNSYLVANIA STATION', x, 5.3, 0.55, 26, 1.26, 0xffedcf)
}

function building(m, { ring, role, height, base }) {
  const plan = ring.map(([x, z]) => [x * unit, z * unit])
  // Continue the pedestrian apron to the street curb under the open arcade.
  if (role === 'bustle') {
    const f = rowFrame(m, grid(0, 0), grid(1, 0), grade)
    f.face(
      [
        [127, 0, -65.6],
        [174, 0, -65.6],
        [174, 0, 70],
        [127, 0, 70],
      ],
      0xc9c4bb,
      -10,
    )
  }
  if (role === 'vault') vault(m, plan)
  else slab(m, plan, height, role === 'farley' ? 0xbaac99 : 0x778490)
  if (base) slab(m, plan, base, role === 'bustle' ? 0x9b736b : 0x9c9992)
  for (let i = 0; i < ring.length; i++) {
    const f = rowFrame(m, ring[(i + 1) % ring.length], ring[i], grade)
    const w = f.length,
      y = height - grade
    if (role === 'farley' || role === 'vault') {
      panel(f, 0, -1.4, w, y, 0, role === 'farley' ? stone : 0x606d72)
      if (role === 'farley') {
        if (i === 18) farley(f)
        else if (w > 23) gallery(f)
      }
    } else if (role === 'low') {
      panel(f, 0, -1.4, w, y, 0, 0x3c454a)
      if (i >= 4 && i <= 8) {
        curtain(f, -0.5, 4.8, 1, 1.7, true)
        f.box(0, 4.65, 0, w, 4.96, 0.87, pale, 0.25)
      }
      panel(f, 0, y - 0.3, w, y, 0.1, steel)
    } else if (role === 'bustle') {
      curtain(f, base - grade, y, 2, 2.4, false)
      if (i === 1) bustle(f)
    } else if (role === 'tower' || role === 'podium') {
      const podium = role === 'podium'
      curtain(f, -1.4, 10, 2, 1.8, true)
      curtain(f, 10, y, podium ? 5 : 29, 2, podium)
      if (!podium && i === 2) concourse(f)
      if (podium && i === 7) {
        for (let x = 0; x < w; x += 6) f.box(x, 0, -0.15, x + 0.75, 10, 0.87, pale)
        f.box(0, 9.4, 0, w, 10, 1, pale)
      }
    } else {
      curtain(f, base - grade, y, 2, 1.8, false)
      for (let x = 1.2; x < w; x += 6) f.box(x - 0.24, -0.6, -0.6, x + 0.24, base - grade, -0.12, pale)
    }
  }
}

// The canopy flares from a low oval curb to an open, steeply raked mouth.
// Use the same surface for the steel lattice so seams follow both curvatures.
function canopy(f, m) {
  function point(t, a, lift) {
    const r = Math.sin(a),
      width = 0.65 + 5.27 * Math.sin(t * 2.32)
    const lip = t ** 4
    const span = width * (1 - lip) + lip * ((5.45 * Math.abs(Math.cos(a))) / (1 + r) + 0.22)
    return [124 + t * (20 + r * 9), 0.67 + r * (0.45 + 11.4 * t * t) + lift, -71.65 + Math.cos(a) * span]
  }
  function patch(t, a, dt, da, lift, color, kind) {
    f.face(
      [point(t, a, lift), point(t + dt, a, lift), point(t + dt, a + da, lift), point(t, a + da, lift)],
      color,
      kind,
    )
  }
  const da = Math.PI / 14
  for (let j = 0; j < 14; j++) {
    const a = j * da
    for (let i = 0; i < 12; i++) {
      const t = i / 12
      patch(t, a, 1 / 12, da, 0, (i + j) % 3 ? 0x80adc6 : 0x9cbed2, 9.375)
      patch(t, a, 0.004, da, 0.045, steel, 0)
      patch(t, a, 1 / 12, 0.016, 0.052, steel, 0)
      patch(t, a, 0.007, da, -0.075, steel, 0)
      patch(t, a, 1 / 12, 0.022, -0.08, steel, 0)
    }
    patch(0.968, a, 0.032, da, 0.12, pale, 0.25)
    f.face(
      [point(1, a, 0.12), point(1, a + da, 0.12), point(1, a + da, -0.56), point(1, a, -0.56)],
      pale,
      0.25,
    )
  }
  const entrance = rowFrame(m, grid(144, -66), grid(144, -77.3), grade)
  entrance.box(1.5, 3.5, 2, 9.8, 5.1, 3.83, steel)
  lettering(entrance, 'PENN STATION', 5.65, 3.9, 3.89, 7.52, 0.72, 0xffe8b4)
  for (const side of [-1, 1]) {
    slant(entrance, 5.65 + 5.7 * side, 5.65 + 0.12 * side, 12.52, 0, 0.28, 9)
  }
  f.box(124, -0.32, -72.32, 124.3, 0.98, -70.98, steel)
  f.face(
    [
      [125, 0.025, -73.65],
      [144, 0.025, -75.9],
      [144, 0.025, -67.4],
      [125, 0.025, -69.65],
    ],
    steel,
  )
  for (let i = 0; i < 12; i++) {
    const x = 144 - i * 0.8
    f.face(
      [
        [x, 0.04, -75.5],
        [x, 0.04, -67.8],
        [x - 0.12, 0.04, -67.8],
        [x - 0.12, 0.04, -75.5],
      ],
      0x828a8c,
    )
  }
  for (const z of [-75.6, -73, -70.3, -67.7]) {
    f.box(134, 0, z - 0.1, 144, 0.89, z + 0.1, 0x43596b)
    f.box(134, 0.89, z - 0.1, 144, 0.98, z + 0.1, 0xffd797, 9)
  }
  for (const a of [0, Math.PI])
    for (let i = 0; i < 12; i++) {
      const p = point(i / 12, a, 0.1),
        q = point((i + 1) / 12, a, 0.1)
      f.face([p, q, [q[0], -0.4, q[2]], [p[0], -0.4, p[2]]], pale)
    }
}

function planter(f, x, z, height) {
  // A wider ledge on the seating side of each round planter.
  function ring(y, r, top, radius, color, offset = 0) {
    const point = (i, h, s) => [
      x + offset + s * Math.cos((i * Math.PI) / 10),
      h,
      z + s * Math.sin((i * Math.PI) / 10),
    ]
    for (let i = 0; i < 20; i++) {
      const a = point(i, y, r),
        b = point(i + 1, y, r),
        c = point(i + 1, top, radius)
      const light = 0.86 + 0.17 * Math.sin((i * Math.PI) / 10)
      f.face(radius ? [a, b, c, point(i, top, radius)] : [a, b, c], color, 0, light)
    }
  }
  ring(-0.4, 1.58, 0.44, 1.66, pale)
  ring(0.44, 1.66, 0.5, 0, pale)
  ring(0.5, 1.21, 0.71, 1.21, steel, 0.24)
  ring(0.71, 1.21, 0.93, 0, 0x709341, 0.24)
  ring(0.8, 0.16, 3.9, 0.09, 0x66503e)
  ring(2.8, 0.14, 3.55, 1.44, 0x425d37)
  ring(3.55, 1.44, 4.45, 1.77, 0x587839)
  ring(4.45, 1.77, height - 1.35, 1.41, 0x719640)
  ring(height - 1.35, 1.41, height - 0.38, 0.87, 0x839f49)
  ring(height - 0.38, 0.87, height, 0, 0x99ab55)
}

function gateway(m) {
  const f = rowFrame(m, grid(0, 0), grid(1, 0), grade)
  f.face(
    [
      [82, 0, -87],
      [173, 0, -87],
      [173, 0, -65.6],
      [82, 0, -65.6],
    ],
    0xc9c4bb,
    -10,
  )
  canopy(f, m)
  for (const [x, z, h] of [
    [103.6, -75.7, 7.2],
    [107.6, -79.7, 7.6],
    [112, -75.7, 6.9],
    [115.5, -79.7, 7.5],
    [119.8, -75.7, 7.1],
  ]) {
    planter(f, x, z, h)
  }
  for (const x of [98, 105, 111, 117, 124]) {
    const z = -71 + (x % 3) * 0.5
    f.box(x - 0.42, 0.73, z - 0.42, x + 0.42, 0.78, z + 0.42, pale)
    f.box(x - 0.04, 0, z - 0.04, x + 0.04, 0.74, z + 0.04, steel)
    for (const side of [-1, 1]) {
      const a = x + side * 0.88
      f.box(a - 0.24, 0.42, z - 0.23, a + 0.24, 0.46, z + 0.23, 0xffb821)
      for (const d of [-0.21, 0.21]) f.box(a - 0.03, 0, z + d - 0.02, a + 0.03, 0.44, z + d + 0.02, steel)
      f.box(a + side * 0.23, 0.46, z - 0.23, a + side * 0.23 + 0.04, 0.87, z + 0.23, 0xe9a215)
    }
  }
}

// A shared ID may include both wings or all four vaults. Reject changed
// bases and BINs too: in particular the Gateway has no assigned city record.
export function pennStudy(feature, rings, bin) {
  if (feature.extent !== 4096 || rings.length !== 1) return
  const points = rings[0],
    props = feature.properties
  const part = plaza.parts.find(
    (p) =>
      p.id === feature.id &&
      p.bin === (bin ?? null) &&
      p.height === props.render_height &&
      p.base === props.render_min_height &&
      points.length === p.ring.length + 1 &&
      points.every(({ x, y }, i) => {
        const [u, v] = p.ring[i % p.ring.length]
        return x === u && y + (plaza.tile[1] - ORIGIN[1]) * 4096 === v
      }),
  )
  if (part) return part.role === 'gateway' ? gateway : (m) => building(m, part)
}
