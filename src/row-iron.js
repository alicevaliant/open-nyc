import { lettering } from './lettering.js'

const walk = -0.68
const iron = 0x28282a
const lip = 0x434347
const opal = 0xf5e3b9

// Turn a stepped profile about the upright (or the hydrant outlet).
// Each entry paints the strip up to its height, not the next strip.
function turn(f, x, z, sides, profile, outlet = false) {
  let prev
  for (const [h, r, color = iron] of profile) {
    const ring = []
    for (let i = 0; i < sides; i++) {
      const a = (i * 2 * Math.PI) / sides
      const u = x + r * Math.cos(a), v = r * Math.sin(a)
      ring.push(outlet ? [u, walk + 0.46 - v, z + h] : [u, walk + h, z + v])
    }
    if (prev) {
      for (let i = 0; i < sides; i++) {
        const j = (i + 1) % sides
        const light = 0.91 - 0.2 * Math.cos(((i + 0.5) * 2 * Math.PI) / sides)
        f.face([prev[i], ring[i], ring[j], prev[j]], color, color === opal ? 9 : 0, light)
      }
    }
    prev = ring
  }
  const color = profile.at(-1)[2] ?? iron
  for (let i = 2; i < sides; i++) f.face([prev[0], prev[i], prev[i - 1]], color)
}

function lamp(f, x, z) {
  const glass = [[2.63, 0.106], [2.76, 0.158, opal], [2.91, 0.172, opal]]
  turn(f, x, z, 12, [
    [0, 0.206], [0.094, 0.206], [0.102, 0.162, lip], [0.18, 0.133],
    [0.203, 0.133, lip], [0.226, 0.089], [0.84, 0.089], [0.88, 0.116],
    [0.92, 0.116, lip], [0.97, 0.065], [1.14, 0.052], [1.16, 0.062, lip],
    [1.18, 0.046], [2.32, 0.04], [2.35, 0.056, lip], [2.49, 0.064],
    [2.52, 0.082, lip], [2.58, 0.12], [2.62, 0.12], ...glass,
    [2.92, 0.19], [2.976, 0.19], [2.99, 0.148, lip], [3.05, 0.114],
    [3.064, 0.093, lip], [3.108, 0.019], [3.15, 0.026], [3.19, 0.009],
  ])
  // Four dark straps follow the convex glass between the iron collars.
  const strap = [[2.614, 0.101], ...glass, [2.932, 0.166]]
  for (let i = 0; i < 4; i++) {
    const a = (i * Math.PI) / 2
    const edge = ([h, r], offset) => [
      x + (r + 0.004) * Math.cos(a) - offset * Math.sin(a),
      walk + h,
      z + (r + 0.004) * Math.sin(a) + offset * Math.cos(a),
    ]
    for (let j = 1; j < strap.length; j++) {
      const l = strap[j - 1], u = strap[j]
      f.face([edge(l, -0.018), edge(u, -0.018), edge(u, 0.018), edge(l, 0.018)], iron)
    }
  }
}

function placard(f, x, z) {
  // The two white signs face west from the south curb.
  const red = 0xa5392c
  const sign = {
    face(points, color) {
      f.face(points.map(([u, y]) => [x - 0.069, 1.41 + y, z + u]), color)
    },
  }
  f.box(x - 0.064, 1.41, z - 0.19, x - 0.036, 1.71, z + 0.19, 0xf4efe3)
  lettering(sign, 'NO PARKING', 0, 0.185, 0, 0.334, 0.064, red, 1, 0)
  lettering(sign, 'ANYTIME', 0, 0.118, 0, 0.202, 0.046, red, 1, 0)
  sign.face([[-0.084, 0.058], [-0.084, 0.074], [0.084, 0.074], [0.084, 0.058]], red)
  for (const a of [-0.084, 0.084]) sign.face([[a, 0.04], [a, 0.092], [a * 1.6, 0.066]], red)
}

function hydrant(f, x, z) {
  const silver = 0xc3c7c6
  turn(f, x, z, 12, [
    [0, 0.135], [0.055, 0.135], [0.055, 0.115], [0.665, 0.115], [0.68, 0.135],
    [0.735, 0.135, silver], [0.735, 0.105, silver], [0.785, 0.093, silver],
    [0.822, 0.062, silver], [0.842, 0.028, silver],
  ])
  f.box(x - 0.02, 0.162, z - 0.02, x + 0.02, 0.18, z + 0.02, 0xb38a42)
  turn(f, x, z, 8, [
    [0.06, 0.058], [0.212, 0.058], [0.23, 0.082, silver], [0.256, 0.082, silver],
    [0.256, 0.07, silver], [0.305, 0.07, silver],
  ], true)
  for (const dx of [-0.43, 0.43]) {
    turn(f, x + dx, z, 8, [
      [0, 0.062], [0.57, 0.062, silver], [0.596, 0.078, silver],
      [0.64, 0.078, silver], [0.64, 0.052, 0x85898b],
    ])
  }
}

function planter(f, x, z) {
  turn(f, x, z, 10, [
    [0, 0.156], [0.067, 0.156, 0xb4573c], [0.312, 0.195, 0xcb7554],
    [0.32, 0.217, 0x9d462e], [0.37, 0.217, 0xdf8761], [0.37, 0.187, 0x583d2a],
  ])
  // Staggered sprays, lower on the outside of the pot.
  for (let i = 0; i < 18; i++) {
    const a = i * 2.4, r = 0.13 + (i % 3) * 0.08
    const leaf = (angle, d, h) => [x + d * Math.cos(angle), walk + h, z + d * Math.sin(angle)]
    const root = leaf(a, 0.055, 0.36), tip = leaf(a, r, 0.86 - r + 0.045 * Math.sin(i))
    const hi = leaf(a, r * 0.7, 0.76 - r * 0.65)
    for (const s of [-1, 1]) {
      const side = leaf(a + s * 0.46, r * 0.79, 0.65 - r * 0.53)
      f.face([root, side, hi], 0x44652c)
      f.face([hi, side, tip], s < 0 ? 0x6a8c3b : 0x87a449)
    }
  }
}

export function rowIron(f) {
  // Approximate stations in metres, read from the alternating lamp silhouettes
  // and the odd-side stair feet. Keep the lane between the curbs unobstructed.
  for (const x of [13.4, 41.1]) lamp(f, x, -2.39)
  for (const x of [26.1, 54.8]) {
    lamp(f, x, 2.39)
    placard(f, x, 2.39)
  }
  hydrant(f, 19.4, -2.45)
  planter(f, 13.1, -3.52)
  planter(f, 16.15, 3.43)
}
