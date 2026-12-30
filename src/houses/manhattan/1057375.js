import { TILE } from '../../geo.js'
import { rowFrame } from '../../row-frame.js'
import { wallPlan } from '../../facades.js'
import { archHead } from '../../kit/arches.js'
import { panel } from '../../kit/panel.js'
import { cappedSteps } from '../../kit/entrances.js'
import { roofCap } from '../../kit/roofs.js'

const brick = 0xd2b392, marble = 0xe8dfd3, pale = 0xfff7eb, joint = 0xb3a49a
const mint = 0x74b4a3, green = 0x478577, light = 0x9dcec0, shade = 0x33564b
const iron = 0x352d2b, glass = 0x3e353a, brass = 0xd5aa67
const axis = 1.49, spring = 3.05, landing = 0.39

function shell(m, f, ring) {
  const [a, b, , rear] = ring, unit = TILE / 4096, w = f.length
  const u = (b[0] - a[0]) * unit / w, v = (b[1] - a[1]) * unit / w
  const dx = (rear[0] - a[0]) * unit, dz = (rear[1] - a[1]) * unit
  const length = v * dx - u * dz, drift = (u * dx + v * dz) / length
  const cut = 12.7, top = 14.7725
  // Keep the roof break inside the single mapped part. Follow both party walls.
  for (const [start, end, level, fall] of [[0, cut, top, 0.04538], [cut, length, 5.2844, 0.03274]]) {
    const p = start * drift, q = end * drift
    const rim = roofCap(f, [[p, -start], [p + w, -start], [q + w, -end], [q, -end]],
      (_, z) => level + z * fall, 0x817773)
    for (const i of [1, 2, 3]) {
      const l = rim[i], r = rim[(i + 1) % 4]
      const base = i === 2 && end === cut ? 5.2844 - cut * 0.03274 : -0.75
      f.face([[l[0], base, l[2]], [r[0], base, r[2]], r, l], 0xb39883)
    }
  }
  // Keep procedural masonry and bays beyond the photographic crop. No shop role.
  const plan = wallPlan(w, top - 0.68, 1, 0, 3, 1920)
  const blank = wallPlan(1, top - 0.68, 1, 0, 3, 1920).code
  function masonry(points, code = blank) {
    m.quad(...points.map(([x, height]) =>
      m.vertex(a[0] * unit + u * x, height - 0.68, a[1] * unit + v * x,
        brick, 1, code, plan.left + x * plan.bays / w)))
  }
  function wall(l, y, r, h, code) {
    masonry([[l,y],[r,y],[r,h],[l,h]], code)
  }
  wall(0, 4.65, w, top, plan.code)
  wall(2.8, -0.75, w, 4.65, plan.code)
  const l = axis - 1.01, r = axis + 1.01
  wall(0, -0.75, l, 4.65)
  wall(r, -0.75, 2.8, 4.65)
  wall(l, -0.75, r, landing)
  archHead({ face: points => masonry(points) },
    { x: axis, spring, radius: 1.01, segments: 40 }, ({ spandrel }) => spandrel(4.65, brick))
}

// Three sizes of gilt lights, following the flattened arc of the inset fan.
function fanlight(f) {
  const rx = 0.895, ry = 0.775
  archHead(f, { x: axis, spring, radius: rx, segments: 40 }, ({ fan }) => fan(-0.37, green))
  archHead(f, { x: axis, spring, radius: rx, rise: ry, segments: 40 }, ({ fan, band }) => {
    fan(-0.365, glass, 9.375)
    for (const inset of [0.05, 0.16, 0.35, 0.43, 0.71])
      band(-inset, -0.34, -inset - 0.018, -0.34, iron)
    band(0, -0.356, 0.045, -0.32, shade)
  })
  for (const [n, start, end] of [[11, 0.43, 0.70], [17, 0.18, 0.34], [21, 0.065, 0.128]]) {
    for (let i = 0; i < n; i++) {
      const theta = (i + 0.5) * Math.PI / n, c = Math.cos(theta), s = Math.sin(theta)
      const p = (d, t) => [axis + (rx - d) * c - t * s, spring + (ry - d) * s + t * c, -0.326]
      f.face([p(start, -0.013), p(start, 0.013), p(end, 0.009), p(end, -0.009)], brass)
    }
  }
}

function portal(f) {
  const { box, face } = f
  const slab = (half, bottom, top, z, tint) => panel(f, axis-half, bottom, axis+half, top, z, tint)
  // The pale masonry ring is proud of the brick; the fan sits well behind it.
  archHead(f, { x: axis, spring, radius: 1.01, segments: 40 }, ({ band }) => {
    band(-0.115, -0.36, 0, -0.31, green)
    band(0, -0.31, 0, 0.06, joint)
    band(0, 0.06, 0.042, 0.1, pale)
    band(0.042, 0.1, 0.06, 0.055, joint)
    band(0.06, 0.055, 0.195, 0.105, marble)
    band(0.195, 0.105, 0.22, 0.144, pale)
    band(0.22, 0.144, 0.25, 0.12, marble)
    band(0.25, 0.12, 0.25, 0, joint)
  })
  for (const t of [-1, 1]) {
    const x = axis + t * 1.135
    box(x-0.125, landing, -0.38, x+0.125, spring, 0.063, marble)
    for (const y of [0.75, 1.28, 1.79, 2.295, 2.74])
      panel(f, x-0.125, y, x+0.125, y+0.009, 0.067, joint)
  }
  box(axis-0.08, 4.04, 0.03, axis+0.08, 4.36, 0.18, joint)
  for (let i = -2; i <= 2; i++) {
    const x = axis + 0.034 * i
    box(x-0.011, 4.06, 0.17, x+0.011, 4.36, 0.21, pale)
  }
  box(axis-0.123, 4.36, 0, axis+0.123, 4.43, 0.23, marble)
  fanlight(f)
  slab(1.01, landing, spring, -0.38, green)
  slab(0.505, landing, 2.64, -0.345, mint)
  slab(0.48, 0.42, 0.77, -0.32, green)
  slab(0.456, 0.44, 0.74, -0.309, mint)
  slab(0.49, 2.72, 2.965, -0.34, iron)
  for (const y of [2.66, 2.98]) box(axis-1.01, y, -0.37, axis+1.01, y+0.062, -0.235, green)
  slab(0.405, 1.46, 2.385, -0.31, green)
  slab(0.387, 1.48, 2.36, -0.298, light)
  slab(0.36, 1.51, 2.33, -0.286, mint)
  for (const t of [-1,1]) {
    const x = axis + 0.6 * t, side = axis + 0.797 * t
    panel(f, side-0.1, 1.415, side+0.1, 2.58, -0.36, glass, 9.375)
    box(x-0.093, landing, -0.38, x+0.093, 2.68, -0.27, mint)
    box(x-0.112, landing, -0.37, x+0.112, 0.595, -0.22, light)
    box(x-0.118, 2.64, -0.37, x+0.118, 2.945, -0.205, mint)
    for (const y of [2.65, 2.71, 2.95, 3.02])
      box(x-0.16, y, -0.365, x+0.16, y+0.032, -0.17, light)
    for (let i = -3; i <= 3; i++) {
      const dx = x + 0.037 * i
      box(dx-0.01, 2.91, -0.23, dx+0.01, 2.95, -0.18, shade)
    }
    const p = (i, dy) => [axis + t*(0.025 + 0.045*i), 2.49 - 0.11*Math.sin(i*Math.PI/16)**2 + dy, -0.28]
    for (let i = 0; i < 8; i++) face([p(i,0), p(i+1,0), p(i+1,0.019), p(i,0.019)], green)
  }
  box(axis+0.434, 1.14, -0.34, axis+0.486, 1.45, -0.286, iron)
  box(axis+0.444, 1.2, -0.29, axis+0.476, 1.36, -0.22, brass)
}

function stoop(f) {
  const { box, face } = f, l = axis - 1.265, r = axis + 1.265
  box(l, -0.48, -0.39, r, landing, 0.86, 0x968779)
  const end = cappedSteps(f, { start: 0.86, height: landing, risers: 3, run: 0.31,
    bottom: -0.48, thickness: 0.045, nosing: 0.022,
    body: [l,r,0x98897d], tread: [l,r,0xc5b6a7] })
  for (const x of [l+0.04, r-0.04]) {
    for (const z of [0.2,0.86,end]) box(x-0.025, 0.06, z-0.025, x+0.025, 1.43 - (z === end ? 0.26 : 0), z+0.025, iron)
    for (let i = 1; i <= 9; i++) {
      const z = 0.2 + i*0.128
      box(x-0.012, 0.1, z-0.012, x+0.012, 1.24 - Math.max(0,z-0.86)*0.42, z+0.012, iron)
    }
    box(x-0.03, 1.23, 0.18, x+0.03, 1.29, 0.86, iron)
    for (const dx of [-0.03,0.03]) face([[x+dx,1.23,0.86],[x+dx,0.97,end],[x+dx,1.03,end],[x+dx,1.29,0.86]], iron)
    face([[x-0.03,1.29,0.86],[x+0.03,1.29,0.86],[x+0.03,1.03,end],[x-0.03,1.03,end]], iron)
  }
}

export function draw(batch, { ring }) {
  const f = rowFrame(batch, ring[0], ring[1], -0.68)
  shell(batch, f, ring)
  portal(f)
  stoop(f)
}
