import earcut from 'earcut'
import { TILE } from './geo.js'
import { wallPlan } from './facades.js'
import { rowFrame } from './row-frame.js'

const stone = 0xcfb994, reveal = 0x967d63, dark = 0x292529, iron = 0x473b31
const slab = 0x615346, rail = 0xb09575, glass = 0x648193
const roof = 84.065, pitch = 2.735, first = 9.65 - pitch
const stacks = [4.93, 19.05, 33.17]

// Keep the map contour, including the deep notch at the back. Neither of
// the two higher, separately drawn inner footprints belongs to this shell.
function mass(m, ring) {
  const points = ring.map(p => p.map(v => v * TILE / 4096))
  const base = points.map(([x, z]) => m.vertex(x, roof - 0.68, z, 0xaaa196, 1, 5))
  for (const i of earcut(points.flat())) m.indices.push(base[i])
  for (let i = 0; i < points.length; i++) {
    const [x, z] = points[i], [X, Z] = points[(i + 1) % points.length]
    const len = Math.hypot(x - X, z - Z)
    const front = i === 0, side = i === points.length - 1
    const { left, bays, code } = wallPlan(len, roof - 0.68, 1, 0, 29, 1985)
    const kind = front || side ? 0 : code
    const v = (a, h, b, t) => m.vertex(a, h, b, front ? dark : stone, 1, kind, t)
    m.quad(v(x, -1.3, z, left), v(X, -1.3, Z, left + bays),
      v(X, roof - 0.68, Z, left + bays), v(x, roof - 0.68, z, left))
  }
}

function panel({ face }, l, y, r, h, z, color, kind = 0) {
  face([[l, y, z], [r, y, z], [r, h, z], [l, h, z]], color, kind)
}

// Open guards, with the outer posts returned to the wall on each side.
function balcony(f, x, y) {
  const { face, box } = f, l = x - 1.4, r = x + 1.4
  box(l, y - 0.17, 0, r, y, 1.41, slab)
  box(l, y + 0.96, 1.3, r, y + 1.02, 1.39, rail)
  for (const a of [l + 0.04, x - 0.46, x + 0.46, r - 0.04]) {
    panel(f, a - 0.031, y, a + 0.031, y + 0.97, 1.37, iron)
  }
  panel(f, l, y + 0.09, r, y + 0.16, 1.38, iron)
  for (const a of [l + 0.04, r - 0.04]) {
    const side = (b, u, d, v, color) => face([[a, u, b], [a, u, d], [a, v, d], [a, v, b]], color)
    side(0.11, y + 0.96, 1.37, y + 1.02, rail)
    side(0.11, y + 0.09, 1.37, y + 0.16, iron)
    for (const z of [0.21, 0.74, 1.31]) side(z, y, z + 0.06, y + 0.96, iron)
  }
}

function pier(f, l, r) {
  f.box(l, -0.6, -0.02, r, roof, 0.31, stone)
  for (let i = 0; i < 28; i++) {
    const y = first + i * pitch
    panel(f, l, y, r, y + 0.055, 0.321, reveal)
  }
  for (let i = 0; i < 5; i++) {
    const y = 4.28 + i * 0.47
    panel(f, l, y, r, y + 0.09, 0.322, reveal)
  }
}

function north(f) {
  let end = 0
  for (const stack of stacks) {
    for (let bay = 0; bay < 4; bay++) {
      const x = stack + bay * 3.53, w = bay ? 2.46 : 2.72
      const l = x - w / 2, r = x + w / 2
      pier(f, end, l)
      end = r
      // A deep glazed base and narrow clerestory, without tenant details.
      panel(f, l, 0.2, r, 3.71, 0.026, 0x28363c, 9.375)
      panel(f, l, 4.39, r, 5.42, 0.026, 0x3b4649, 9.375)
      for (const y of [3.76, 5.47]) f.box(l, y, 0, r, y + (y < 4 ? 0.58 : 1.38), 0.16, reveal)
      for (const a of [x - 0.45, x + 0.45]) f.box(a, 0, 0, a + 0.065, 3.75, 0.1, iron)
      panel(f, l, 2.88, r, 2.98, 0.109, iron)
      for (let i = 0; i < 28; i++) {
        const y = first + i * pitch, door = !bay && i > 0
        const sill = y + (door ? 0.03 : 0.85), h = y + pitch - 0.09
        panel(f, l + 0.06, sill, r - 0.06, h, 0.04, door ? 0x40535c : glass, 9.375)
        for (const a of [x - w / 6, x + w / 6]) {
          panel(f, a - 0.034, sill, a + 0.034, h, 0.085, dark)
        }
        if (door) balcony(f, x, y)
      }
    }
  }
  pier(f, end, f.length)
  f.box(0, roof - 0.53, -0.11, f.length, roof, 0.38, stone)
  for (const x of stacks) f.box(x - 1.51, roof - 0.41, 0, x + 1.51, roof + 0.13, 1.54, slab)
}

function east(f) {
  // The narrow light strips stop short of the back of the return.
  for (let i = 0; i < 28; i++) {
    const y = first + pitch * i
    panel(f, 0, y, f.length, y + 0.066, 0.014, reveal)
  }
  for (const x of [2.4, 5.25, 8.1, 10.95]) {
    const l = f.length - x, w = x === 2.4 ? 1.8 : 0.83
    panel(f, l, first, l + w, roof - 0.6, 0.042, dark)
    for (let i = 0; i < 28; i++) {
      const y = first + i * pitch
      panel(f, l + 0.05, y + 0.85, l + w - 0.05, y + pitch - 0.09, 0.071, glass, 9.375)
      if (x === 2.4) panel(f, l + 0.86, y + 0.85, l + 0.94, y + pitch, 0.092, dark)
    }
  }
}

export function draw(batch, spec) {
  const { ring } = spec
  mass(batch, ring)
  north(rowFrame(batch, ring[0], ring[1], -0.68))
  east(rowFrame(batch, ring.at(-1), ring[0], -0.68))
}
