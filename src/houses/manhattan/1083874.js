import { rowFrame } from '../../row-frame.js'

const limestone = 0xeae8dd, coping = 0xf6f5e9, edge = 0xb8b7b1
const steel = 0x585d61, shadow = 0x283942, bright = 0xacb6b8
const clear = 0x456975, curtain = 0x88b2b8, dark = 0x304752

// Three continuous lights. The narrow light strips below the spandrels
// pass *behind* projecting metal fins. The bottom glazing sits further in.
function curtainWall({ box, face, length }, front) {
  const l = 0.64, r = length - l, pitch = (r - l) / 52
  const plane = (a, b, c, h, d, color, kind = 0) =>
    face([[a,b,d], [c,b,d], [c,h,d], [a,h,d]], color, kind)
  const pier = l + 5 * pitch
  box(0, -1.35, -0.84, pier, 2.81, -0.19, limestone)
  box(r, -1.35, -0.84, length, 2.81, -0.19, limestone)
  box(0, 2.81, -0.84, length, 3.31, 0.035, coping)
  for (const x of [0, r]) box(x, 3.31, -0.49, x + l, 13.91, 0.04, limestone)
  box(0, 13.91, -0.49, length, 14.43, 0.04, limestone)
  box(0, 14.43, -0.49, length, 14.52, 0.06, edge)
  box(0, 14.52, -0.49, length, 15.07, 0.09, coping)
  for (const [y,h] of [[6.87,7.72], [10.42,11.41]]) {
    box(l, y, -0.23, r, y + 0.27, -0.08, limestone)
    box(l, y + 0.27, -0.23, r, h, -0.12, shadow)
    box(l, h - 0.045, -0.13, r, h, -0.04, bright)
  }
  for (let i = 0; i < 52; i++) {
    const a = l + pitch * i, c = a + pitch
    if (i >= 5) {
      plane(a, -1.35, c, 2.81, -0.73, i % 6 < 2 ? clear : dark, 9.375)
      box(a - 0.04, -1.35, -0.74, a + 0.04, 2.81, -0.61, steel)
    }
    for (const [y,h,draped] of [[3.31,6.87,i !== 1 && i !== 10 && i !== 11],
      [7.72,10.42,i === 0], [11.41,13.91,(i >= 6 && i <= 12) || (i >= 16 && i < 22)]]) {
      const closed = front && draped
      plane(a, y, c, h, -0.19, closed ? curtain : clear, 9.375)
      if (closed) {
        for (const t of [0.19, 0.45, 0.76]) {
          const x = a + pitch * t
          plane(x, y, x + 0.055, h, -0.171, 0x689398)
        }
      }
    }
    if (front && i === 4) {
      plane(a, 12.26, c, 12.34, -0.15, bright)
      plane(a, 12.34, c, 13.84, -0.16, dark, 9.375)
    }
  }
  for (let i = 0; i <= 52; i++) {
    const x = l + pitch * i
    box(x - 0.045, 3.31, -0.20, x + 0.045, 13.91, 0.085, steel)
    plane(x - 0.033, 3.31, x + 0.033, 13.91, 0.093, bright)
  }
}

function pavilion({ box, face }) {
  // The cap dips by 0.59 m along its 44.4 m span. Sample the same
  // quadratic on the soffit to carry the overhang around both ends.
  const top = x => 19.536 + 0.001195 * (x - 33.6) ** 2
  const strip = (a, b, z, d, color, kind = 0) =>
    face([[a,14.73,z], [b,14.73,d], [b,top(b)-0.32,d], [a,top(a)-0.32,z]], color, kind)
  for (let j = 0; j < 20; j++) {
    const a = 11.5 + j * 2.22, b = a + 2.22
    const panel = t => [[a,top(a)+t,-4.4], [b,top(b)+t,-4.4],
      [b,top(b)+t,-19.8], [a,top(a)+t,-19.8]]
    const upper = panel(0), lower = panel(-0.34)
    face(upper, 0x989994)
    face(lower, steel)
    for (const i of [0,1,2,3]) {
      if ((i === 1 && j !== 19) || (i === 3 && j !== 0)) continue
      const k = (i + 1) % 4
      face([lower[i],lower[k],upper[k],upper[i]], bright)
    }
  }
  for (const z of [-6.1, -18.1]) {
    for (let i = 0; i <= 30; i++) {
      const x = 14.1 + 1.3 * i
      if (i < 30) strip(x, x + 1.3, z, z, i > 12 && i < 27 ? curtain : clear, 9.375)
      box(x - 0.048, 14.73, z - 0.116, x + 0.048, top(x) - 0.32, z + 0.116, shadow)
    }
  }
  for (const x of [14.1, 53.1]) {
    strip(x, x, -18.1, -6.1, dark, 9.375)
    for (let i = 1; i < 9; i++) {
      const z = -6.1 - i * 12 / 9
      box(x - 0.09, 14.73, z - 0.05, x + 0.09, top(x) - 0.32, z + 0.05, shadow)
    }
  }
}

export function draw(batch, spec) {
  const [a,b,c,d] = spec.ring
  const wall = (p,q) => rowFrame(batch, p, q, -0.68)
  const street = wall(a,b), west = wall(d,a), { length: w, face } = street
  curtainWall(street, true)
  curtainWall(wall(c,d), false)
  for (const side of [west, wall(b,c)]) {
    side.box(0.02, -1.35, -0.36, side.length - 0.02, 14.52, 0, edge)
    side.box(0, 14.52, -0.31, side.length, 15.07, 0.05, limestone)
  }
  // Vertical stone panels on the blind wall facing 1st Avenue.
  for (let j = 0; j < 9; j++) {
    for (let i = 0; i < 16; i++) {
      const x = west.length * i / 16, l = x + 0.016, r = x + west.length / 16 - 0.016
      const y = j * 1.61, h = y + 1.57
      west.face([[l,y,0.012], [r,y,0.012], [r,h,0.012], [l,h,0.012]],
        [0xd2d0c8,0xcacac4,0xd7d6cf,0xc7c6c1,0xd2d1ca][(j*j + i*3 + j*i) % 5])
    }
  }
  face([[0,14.73,0],[w,14.73,0],[w-0.138,14.73,-25.321],[-0.138,14.73,-25.321]], 0x989691)
  pavilion(street)
}
