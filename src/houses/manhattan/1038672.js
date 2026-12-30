import { lettering } from '../../lettering.js'
import { TILE } from '../../geo.js'
import { rowFrame } from '../../row-frame.js'

const roof = 0x857f76, common = 0x936854, zinc = 0x6d7070

// Heights above the flattened 44th Street sidewalk. Depth is positive into the lot.
function massing({ box, face, length: w }, ring) {
  const [a, b] = ring
  const dx = b[0] - a[0], dz = b[1] - a[1], k = (TILE / 4096) ** 2 / w
  const [, , c, e, f, g] = ring.map(([x, z]) => [
    ((x - a[0]) * dx + (z - a[1]) * dz) * k,
    ((x - a[0]) * dz - (z - a[1]) * dx) * k,
  ])
  const left = (d) => [d * g[0] / g[1], d]
  const right = (d) => [e[0] + (f[0] - e[0]) * (d - e[1]) / (f[1] - e[1]), d]
  function wing(points, height, skipFront = false, floor = -0.68) {
    const layer = (y) => points.map(([x, d]) => [x, y, -d])
    const cap = layer(height), base = layer(floor)
    face(cap, roof, 5)
    for (let i = +skipFront; i < 4; i++) {
      const j = (i + 1) % 4
      face([base[i], base[j], cap[j], cap[i]], common)
    }
  }
  const join = left(e[1])
  wing([[0, 0], [w, 0], c, join], 24.67, true)
  wing([join, e, right(17), left(17)], 24.58)
  wing([left(17), right(17), right(27.4), left(27.4)], 21.3)
  wing([left(27.4), right(27.4), f, g], 4.71)
  wing([left(17), [3.92, 17], [3.92, 27.4], left(27.4)], 22.24, false, 21.3)
  wing([[9.8, 22.8], right(22.8), right(27.4), [9.8, 27.4]], 24.02, false, 21.3)
  wing([[12.75, 17], right(17), right(22.8), [12.75, 22.8]], 24.06, false, 21.3)
  for (const [l, r, near, far, h] of [
    [15.03, 20.23, 3.06, 6.15, 30.12], [12.35, 15.03, 4.02, 5.98, 27.64],
    [6.03, 13.15, 10.92, 14.19, 28.09], [13.15, 15.26, 10.92, 14.19, 29.36],
  ]) box(l, 24.55, -far, r, h, -near, zinc, 5)

  // The isolated high cluster falls away radially, unlike the level penthouses.
  const edge = (i, y) => [2.07 + 1.91 * Math.cos(i * Math.PI / 10), y, -13.87 + 1.91 * Math.sin(i * Math.PI / 10)]
  for (let i = 0; i < 20; i++) {
    const p = edge(i, 34.32), q = edge(i + 1, 34.32)
    face([p, q, [2.07, 35.43, -13.87]], zinc, 5)
    face([edge(i, 24.63), edge(i + 1, 24.63), q, p], 0x826858, 0, 0.9 + Math.sin(i * Math.PI / 10) * 0.12)
  }
}

const brick = 0xccb79d, upper = 0xd3c4b6, shade = 0x9c897a, stone = 0xd6cbb3
const bronze = 0xae804c, dark = 0x282528, iron = 0x242329, nickel = 0xafa899

function panel({ face }, l, r, y, h, z, tone, kind = 0) {
  face([[l, y, z], [r, y, z], [r, h, z], [l, h, z]], tone, kind)
}

function reveal(f, l, r, y, h, z, tone) {
  for (const x of [l, r]) f.face([[x, y, z], [x, y, 0], [x, h, 0], [x, h, z]], tone)
  f.face([[l, h, z], [r, h, z], [r, h, 0], [l, h, 0]], shade, 0, 0.73)
  f.box(l, y - 0.065, z, r, y, 0.03, shade)
}

function portal(f) {
  const { face, box } = f
  reveal(f, 6, 10.13, 0.11, 6, -0.88, dark)
  box(6, -0.07, -0.86, 10.13, 0.107, 0.27, nickel)
  panel(f, 6, 10.13, 0.11, 6, -0.88, 0x282c30, 9.375)
  for (const x of [6.69, 8.06, 9.43]) box(x - 0.055, 0.11, -0.87, x + 0.055, 6, -0.8, iron)
  for (const y of [0.19, 2.55, 2.73, 3.93, 5.21, 5.76]) box(6.5, y, -0.873, 9.6, y + 0.09, -0.78, dark)
  for (const x of [7.91, 8.22]) box(x - 0.02, 0.93, -0.82, x + 0.02, 1.53, -0.7, bronze)

  // Faceted dark jambs return into the shadow of the entrance.
  for (const [x, side] of [[6, 1], [10.13, -1]]) {
    const point = (a, y, r = 0.4) => [x + side * (0.3 + r * Math.sin(a)), y, -0.41 + r * Math.cos(a)]
    for (let i = 0; i < 9; i++) {
      const a = -0.83 + i * 0.413, b = a + 0.413
      function strip(y, h, tone, r) {
        face([point(a, y, r), point(b, y, r), point(b, h, r), point(a, h, r)], tone, 0, 0.78 + Math.cos(a) * 0.2)
      }
      strip(0.11, 0.66, nickel)
      strip(0.66, 5.37, i % 2 ? 0x282937 : 0x303240)
      for (let j = 1; j <= 40; j++) strip(0.66 + j * 0.115, 0.67 + j * 0.115, 0x52505a, 0.404)
      strip(5.37, 6, 0x59392b)
      for (const t of [0, 0.5, 1]) {
        face([point(a + 0.18, 5.38, 0.408), point(a + 0.23, 5.38, 0.408), point(a + t * 0.41, 5.96, 0.415)], bronze)
      }
      strip(5.35, 5.39, bronze, 0.41)
    }
  }
}

function lower(f) {
  const { length: w, box } = f
  panel(f, 0, w, -0.68, 0, 0, shade)
  for (const [l, r, y, h] of [
    [0, 3, 0, 6], [3, 4.42, 0, 1.7], [3, 4.42, 3.95, 6], [4.42, 6, 0, 6],
    [10.13, 11.76, 0, 6], [11.76, 13.22, 0, 1.7], [11.76, 13.22, 3.81, 6],
    [13.22, 13.92, 0, 6], [13.92, 15.11, 2.29, 6], [15.11, w, 0, 6], [0, w, 6, 8.32],
  ]) {
    panel(f, l, r, y, h, 0, brick)
    if (!y) box(l, -0.01, -0.01, r, 0.59, 0.027, nickel)
    for (let i = 5; i < 69; i++) {
      const t = i * 0.123
      if (t < y || t + 0.011 > h) continue
      panel(f, l, r, t, t + 0.011, 0.009, 0xc0a991)
    }
  }
  for (const [l, r, h] of [[3, 4.42, 3.95], [11.76, 13.22, 3.81]]) {
    reveal(f, l, r, 1.7, h, -0.13, shade)
    panel(f, l, r, 1.7, h, -0.13, 0x353336, 9.375)
    box(l - 0.03, 1.61, -0.05, r + 0.03, 1.7, 0.13, 0x958771)
    for (let i = 0; i <= 6; i++) {
      const x = l + i * (r - l) / 6
      box(x - 0.024, 1.7, 0.064, x + 0.024, h, 0.113, iron)
    }
    for (let i = 0; i <= 9; i++) {
      const y = 1.72 + i * (h - 1.77) / 9
      box(l - 0.032, y, 0.02, r + 0.032, y + 0.045, 0.14, iron)
    }
  }
  portal(f)
  reveal(f, 13.92, 15.11, 0, 2.29, -0.12, shade)
  panel(f, 13.92, 15.11, 0, 2.29, -0.12, 0x64574c)
  box(10.77, 1.86, 0, 11.51, 2.4, 0.044, stone)
  panel(f, 10.82, 11.46, 1.91, 2.35, 0.057, 0x766451)
  for (const x of [3.3, 16.41, 20.1]) panel(f, x, x + 0.36, 0.24, 0.48, 0.044, dark)
  panel(f, 16.37, 16.84, 3.97, 4.23, 0.02, dark)
  box(0, 6.93, -0.02, 15.35, 8.15, 0.07, stone)
  box(0, 8.09, 0.064, 15.35, 8.18, 0.125, 0xaaa489)
  lettering(f, 'BEAUX ARTS INSTITUTE OF DESIGN', 7.64, 7.11, 0.09, 14.7, 0.76, 0x736855, 0.78, 0)
}

function windowBay(f, l, r, y, h, z) {
  const { box } = f
  reveal(f, l, r, y, h, z, shade)
  panel(f, l, r, y, h, z, 0x42464a, 9.375)
  for (let i = 0; i <= 5; i++) {
    const x = l + (r - l) * i / 5
    box(x - 0.027, y, z, x + 0.027, h, z + 0.07, nickel)
  }
  for (let j = 0; j <= 3; j++) {
    const t = y + (h - y - 0.055) * j / 3
    box(l, t, z, r, t + 0.055, z + 0.078, nickel)
  }
}

// Street-left in the photograph is east. The hanging flag is a dated detail,
// not a claim about present use; the small central device is reduced to a gold mark.
function colors({ box, face }) {
  box(8.01, 9.43, -0.38, 8.075, 9.5, 2.75, nickel)
  const cloth = (i, j) => [8.05 + j * 0.71 + Math.sin(i * 1.3) * j * 0.16, 9.44 - j * 2.55, 0.81 + i * 0.2 + j * 0.26]
  for (let i = 0; i < 9; i++) {
    face([cloth(i, 0), cloth(i + 1, 0), cloth(i + 1, 1), cloth(i, 1)],
      [0x22212a, 0xe8e5df, 0xb6323c][Math.floor(i / 3)], 0, 0.88 + 0.1 * Math.sin(i * 1.3))
  }
  face([cloth(4, 0.41), cloth(5, 0.41), cloth(4.5, 0.57)], bronze)
}

function facade(f) {
  const { length: w, box } = f
  lower(f)
  const bays = [[1.79, 4.92], [6, 9.12], [10.17, 13.3], [16.38, 19.08]]
  let edge = 0
  for (const [l, r] of bays) {
    const wing = l > 15
    panel(f, edge, l, 8.32, 24.67, 0, upper)
    edge = r
    let bottom = 8.32
    const tiers = wing ? [[16.34, 18.8], [21.2, 22.63]] : [[8.42, 10.5], [11.62, 14.43], [15.66, 18.62]]
    for (const [y, h] of tiers) {
      panel(f, l, r, bottom, y, 0, upper)
      windowBay(f, l, r, y, h, wing ? -0.18 : -0.39)
      bottom = h
    }
    panel(f, l, r, bottom, 24.67, 0, upper)
    if (wing) continue
    for (const x of [l - 0.19, r]) box(x, 8.23, -0.01, x + 0.19, 19.24, 0.145, upper)
    for (const y of [10.5, 14.43]) {
      box(l, y, -0.01, r, y + 1.06, 0.034, stone)
      for (let i = 0; i < 4; i++) {
        const x = l + (i + 0.5) * (r - l) / 4
        panel(f, x - 0.31, x + 0.31, y + 0.14, y + 0.92, 0.051, y > 12 ? 0x806f59 : 0x626978)
        panel(f, x - 0.23, x + 0.23, y + 0.17, y + 0.78, 0.07, y > 12 ? stone : 0x828691)
      }
    }
    box(l - 0.12, 18.6, -0.02, r + 0.12, 18.88, 0.18, bronze)
    box((l + r) / 2 - 0.42, 8.16, -0.04, (l + r) / 2 + 0.42, 9.03, 0.175, 0xb7b19a)
  }
  panel(f, edge, w, 8.32, 24.67, 0, upper)
  box(0, 20.89, -0.05, 15.38, 21.32, 0.28, stone)
  for (let i = 0; i < 45; i++) {
    const x = i * 0.337 + 0.14
    box(x, 20.7, 0, x + 0.21, 20.93, 0.192, shade)
  }
  box(0, 24.61, -0.55, 15.38, 25.3, 0, upper)
  box(15.38, 24.61, -0.55, w, 25.64, 0, upper)
}

export function draw(batch, { ring }) {
  const f = rowFrame(batch, ring[0], ring[1], -0.68)
  massing(f, ring)
  facade(f)
  colors(f)
}
