import { lettering } from '../../lettering.js'
import earcut from 'earcut'
import { TILE } from '../../geo.js'
import { rowFrame } from '../../row-frame.js'

const stone = 0xd8cdb9, shade = 0x928777, light = 0xf3e8cf, roof = 0x646769

function massing({ face, length }, ring) {
  // x right along the east portico, z outward toward Morningside Drive.
  const [[a, b], [c, d]] = ring, k = (TILE / 4096) ** 2 / length
  const plan = ring.map(([x, z]) => [
    k * ((x - a) * (c - a) + (z - b) * (d - b)),
    k * ((z - b) * (c - a) - (x - a) * (d - b)),
  ])
  const pt = ([x, z], y) => [x, y, z]
  function slab(points, y) {
    const idx = earcut(points.flat())
    for (let i = 0; i < idx.length; i += 3)
      face(idx.slice(i, i + 3).map(n => pt(points[n], y)), roof, 5)
  }
  function wall(a, b, top, bottom = -1.4) {
    face([pt(a, bottom), pt(b, bottom), pt(b, top), pt(a, top)], stone)
  }
  slab([...plan.slice(0, 7), ...plan.slice(12)], 15.2)
  slab(plan.slice(6, 13), 7.5)
  // Stop the cheeks at the recessed entrance wall, not the column line.
  plan[0] = [-0.2, -1.25]
  plan[1] = [15.54, -1.25]
  for (let i = 1; i < plan.length; i++)
    wall(plan[i], plan[(i + 1) % plan.length], i >= 6 && i < 12 ? 7.5 : 15.2)
  wall(plan[0], plan[1], 15.2)
  wall(plan[6], plan[12], 15.2, 7.5)

  // Clipped corners of the high crossing still have a diagonal hip.
  const center = [7.59, -19.3], apex = pt(center, 25.96)
  const outline = [[-6.7, 11.2], [6.7, 11.2], [8.95, 8.95]]
  for (let i = 0; i < 9; i++) {
    const [x, z] = outline[i]
    outline.push([z, -x])
  }
  const drum = outline.map(([x, z]) => pt([center[0] + x, center[1] + z], 25.96 - 0.47 * Math.max(Math.abs(x), Math.abs(z))))
  for (let i = 0; i < drum.length; i++) {
    const p = drum[i], q = drum[(i + 1) % drum.length]
    face([p, q, apex], roof, 5)
    face([[p[0], 15.16, p[2]], [q[0], 15.16, q[2]], q, p], stone)
  }
  function arm(project, width, ridge) {
    const point = (x, t, y) => pt(project(x, t), y)
    for (const sign of [-1, 1]) {
      const w = width * sign
      face([point(0, 0, ridge), point(w, 0, 15.2), point(w, 1, 15.2), point(0, 1, ridge)], roof, 5)
    }
    face([point(-width, 0, 15.2), point(width, 0, 15.2), point(0, 0, ridge)], stone)
  }
  arm((x, t) => [7.7 + x, -10 * t], 7.36, 18.51)
  arm((x, t) => [-8.16 + x * 0.014 + 6 * t, x - 19.13], 7.4, 18.44)
  arm((x, t) => [22.52 - 6 * t, x - 19.13], 7.4, 18.44)
  arm((x, t) => [7.6 + x, -37.17 + 8 * t], 5.3, 18.2)
  for (let i = 15; i < 23; i++)
    face([pt(plan[i], 15.2), pt(plan[i + 1], 15.2), [7.6, 18.2, -37.17]], roof, 5)
}

const shadow = 0x71685c, joint = 0xb4a48e, metal = 0x39383a, door = 0x49372e

function column({ box, face }, x) {
  const z = -0.15
  for (const [r, y, h, color] of [
    [0.8, 0.93, 1.34, stone], [0.86, 1.34, 1.46, light], [0.76, 1.46, 1.58, shade],
    [0.89, 12.07, 12.2, stone], [0.95, 12.2, 12.3, light],
  ]) box(x - r, y, z - r, x + r, h, z + r, color)
  const point = (i, n, r, y) => [x + r * Math.cos(i * 2 * Math.PI / n), y, z + r * Math.sin(i * 2 * Math.PI / n)]
  function drum(y, h, a, b, color) {
    for (let i = 0; i < 24; i++)
      face([point(i, 24, a, y), point(i+1, 24, a, y), point(i+1, 24, b, h), point(i, 24, b, h)], color)
  }
  drum(1.58, 1.7, 0.76, 0.76, light)
  drum(1.7, 1.82, 0.76, 0.63, stone)
  for (let i = 0; i < 48; i++) {
    const p = (j, y) => point(j, 48, (y === 11 ? 0.56 : 0.64) - (j % 2) * 0.048, y)
    face([p(i, 1.82), p(i+1, 1.82), p(i+1, 11), p(i, 11)], i % 2 ? joint : light)
  }
  drum(11, 11.1, 0.62, 0.66, light)
  drum(11.1, 12.07, 0.56, 0.82, shade)
  // Two overlapping rows of folded leaves, turning outward below the abacus.
  for (const [y, offset, r] of [[11.1, 0, 0.65], [11.51, 0.5, 0.76]]) {
    for (let i = 0; i < 12; i++) {
      const leaf = (dx, dy, dr) => point(i + offset + dx, 12, r + dr, y + dy)
      const base = leaf(0, 0, -0.04), tip = leaf(0, 0.43, 0.22)
      for (const sign of [-1, 1]) {
        const edge = leaf(0.46 * sign, 0.32, 0.08)
        face([base, edge, tip], sign < 0 ? light : stone)
        face([tip, edge, leaf(0, 0.52, 0.02)], light)
      }
    }
  }
}

function pediment(f) {
  const { face, box } = f
  for (const [y, h, w, z, color] of [
    [12.3, 12.58, 0, 0.58, stone], [12.58, 12.68, 0.14, 0.68, light],
    [12.68, 13.11, 0, 0.52, stone], [13.11, 13.22, 0.13, 0.68, light],
    [13.22, 14.17, 0, 0.5, stone], [14.17, 14.32, 0.27, 0.73, light],
    [14.32, 14.68, 0.33, 0.48, shade], [14.68, 15.19, 0.47, 0.39, shadow],
    [15.19, 15.4, 0.93, 0.84, light],
  ]) box(-w, y, -1.97, 15.61 + w, h, z, color)
  lettering(f, 'EGLISE DE NOTRE DAME', 7.8, 13.38, 0.53, 12.7, 0.63, shade, 0.87, 0)
  for (let i = 0; i < 53; i++) {
    const x = -0.18 + 0.307 * i
    box(x - 0.082, 14.35, 0.45, x + 0.082, 14.64, 0.66, light)
    if (i % 3 === 0) box(x - 0.16, 14.81, 0.36, x + 0.16, 15.19, 0.8, stone)
  }
  const peak = 7.8
  face([[-0.93, 15.4, 0.12], [16.53, 15.4, 0.12], [peak, 18.8, 0.12]], stone)
  for (const sign of [-1, 1]) {
    const p = (t, dy, z) => [peak + sign * 8.73 * t, 18.8 - 3.4 * t + dy, z]
    for (const [y, h, depth, color] of [[-0.69, -0.42, 0.22, shade], [-0.42, -0.31, 0.55, light],
      [-0.31, -0.15, 0.41, stone], [-0.15, 0, 0.58, light]]) {
      face([p(0, y, depth), p(1, y, depth), p(1, h, depth), p(0, h, depth)], color)
      for (const off of [y, h]) face([p(0, off, depth), p(1, off, depth), p(1, off, 0.12), p(0, off, 0.12)], color)
    }
    face([p(0, 0, 0.12), p(1, 0, 0.12), p(1, -0.45, -0.52), p(0, -0.4, -0.52)], roof, 5)
    for (let i = 1; i <= 10; i++) {
      const [x, y] = p(i / 13, -0.68, 0)
      box(x - 0.14, y, 0.15, x + 0.14, y + 0.23, 0.46, light)
    }
  }
  box(7.51, 18.53, -0.28, 8.09, 18.98, 0.32, stone)
  box(7.68, 18.98, -0.15, 7.92, 20.35, 0.16, light)
  box(7.3, 19.75, -0.13, 8.3, 19.97, 0.14, light)
}

function garland({ face }, x, y, z, r) {
  const p = (i, t) => [x + (r + t) * Math.cos(i * Math.PI / 10), y - (0.6 * r + t) * Math.sin(i * Math.PI / 10), z]
  for (let i = 0; i < 10; i++)
    face([p(i, 0), p(i + 1, 0), p(i + 1, 0.11), p(i, 0.11)], i % 2 ? shade : light)
}

function entrance(f, x, width, h, central = false) {
  const { face, box } = f, r = width / 2
  const head = central ? 4.15 : h
  box(x - r, 0.95, -1.24, x + r, h, -1.19, metal)
  for (const s of [-1, 1]) {
    const l = s < 0 ? x - r : x
    box(l + 0.04, 1, -1.19, l + r - 0.04, head - 0.05, -1.13, door)
    for (const [a, b] of [[1.16, 1.94], [2.08, head - 0.21]]) {
      box(l + 0.14, a, -1.14, l + r - 0.14, b, -1.1, metal)
      box(l + 0.2, a + 0.07, -1.11, l + r - 0.2, b - 0.07, -1.07, door)
    }
    const pull = x + s * 0.14, post = x + s * (r + 0.2)
    box(pull - 0.03, 1.98, -1.14, pull + 0.03, 2.35, -1.01, 0xcfb47a)
    box(post - 0.2, 0.96, -1.26, post + 0.2, h + 1.15, -1.07, stone)
    box(post - 0.12, 1, -1.1, post + 0.12, h + 1.12, -0.98, light)
  }
  box(x - r, h, -1.26, x + r, h + 1.08, -1.12, joint)
  for (const y of [h, h + 1.02]) box(x - r - 0.48, y, -1.22, x + r + 0.48, y + 0.14, -0.93, light)
  for (let i = -1; i <= 1; i++) garland(f, x + i * width / 3, h + 0.78, -1.08, width / 6 - 0.08)
  if (central) {
    box(x - 1.8, 6.8, -1.28, x + 1.8, 6.96, -0.8, light)
    box(x - r, head, -1.18, x + r, h, -1.16, 0x242531, 9.375)
    box(x - 0.03, 5.16, -0.84, x + 0.03, h, -0.77, metal)
    box(x - 0.16, 4.82, -0.94, x + 0.16, 5.18, -0.62, 0xffdfa6, 9.25)
    box(x - 0.22, 5.18, -1, x + 0.22, 5.26, -0.56, metal)
    return
  }
  // Blind arched niches, not glazed openings.
  const spring = 7.88
  box(x - r, h + 1.17, -1.26, x + r, spring, -1.2, joint)
  box(x - r - 0.13, spring - 0.14, -1.27, x + r + 0.13, spring, -1.02, light)
  for (const s of [-1, 1]) {
    const jamb = x + s * (r + 0.1)
    box(jamb - 0.1, h + 1.16, -1.26, jamb + 0.1, spring, -1.06, light)
  }
  const p = (i, radius, z) => [x + radius * Math.cos(i * Math.PI / 18), spring + radius * Math.sin(i * Math.PI / 18), z]
  for (let i = 0; i < 18; i++) {
    face([p(0, 0, -1.22), p(i, r, -1.2), p(i + 1, r, -1.2)], shade)
    face([p(i, r, -1.2), p(i + 1, r, -1.2), p(i + 1, r, -1.06), p(i, r, -1.06)], shadow)
    face([p(i, r, -1.06), p(i + 1, r, -1.06), p(i + 1, r+0.2, -1.06), p(i, r+0.2, -1.06)], light)
  }
}

function flank(frame) {
  const { box, length: w } = frame
  box(0, 0, -0.04, w, 1.2, 0.13, joint)
  for (const x of [0, w - 0.57]) box(x, 1.2, -0.08, x + 0.57, 12.64, 0.14, light)
  for (const y of [10.1, 11.24, 12.5, 13.81, 14.86])
    box(-0.18, y, -0.08, w + 0.18, y + 0.19, 0.28, light)
  for (let i = 0; i < 5; i++) garland(frame, (i + 0.5) * w / 5, 11, 0.08, 0.52)
  box(-0.08, 13.98, -0.1, w + 0.08, 14.86, 0.12, shade)
  for (let i = 0; i < 8; i++) {
    const x = (i + 0.5) * w / 8
    box(x - 0.14, 14.35, 0.1, x + 0.14, 14.86, 0.41, light)
  }
  box(-0.2, 15.05, -0.1, w + 0.2, 15.36, 0.49, stone)
}

export function draw(batch, { ring }) {
  const f = rowFrame(batch, ring[0], ring[1], -0.68)
  const { box } = f
  massing(f, ring)
  for (const i of [4, 31]) flank(rowFrame(batch, ring[i], ring[i+1], -0.68))
  box(-0.25, -1.4, -1.28, 15.91, 0.96, 0.94, joint)
  for (let i = 0; i < 6; i++)
    box(1.59, -0.1, 0.92, 14.04, (6 - i) * 0.16, 1.2 + i * 0.27, i % 2 ? stone : joint)
  for (const x of [0.72, 5.18, 10.61, 14.91]) column(f, x)
  for (const x of [3.19, 12.95]) entrance(f, x, 2.02, 4.02)
  entrance(f, 8.13, 2.54, 5.63, true)
  for (let i = 0; i < 12; i++) garland(f, 0.66 + i * 1.29, 11.47, -1.18, 0.53)
  for (const y of [9.42, 9.6, 10.52, 11.79]) box(0, y, -1.29, 15.5, y + 0.11, -1.04, light)
  pediment(f)
}
