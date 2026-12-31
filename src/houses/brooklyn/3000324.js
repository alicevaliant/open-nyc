import { TILE } from '../../geo.js'
import { rowFrame } from '../../row-frame.js'
import { panel } from '../../kit/panel.js'
import { archHead } from '../../kit/arches.js'
import { rectReveal } from '../../kit/sash.js'

const brick = 0xb57554, terra = 0x9e5543, stone = 0xd9b381, ochre = 0xbe875c
const shadow = 0x502d25, oak = 0x61372b, slate = 0x763c36, copper = 0x41685b
const glass = 0x455969, dark = 0x242329

function roofs(f, ring, { levels, hips }) {
  const { face, box, length: w } = f
  const [[x, z], [a, b]] = ring, k = (TILE / 4096) ** 2 / w
  const roof = levels[0][1]
  const line = ring.map(([u, v]) => [((u - x) * (a - x) + (v - z) * (b - z)) * k,
    roof, ((v - z) * (a - x) - (u - x) * (b - z)) * k])
  // Back the portal and window recesses with a continuous inner wall.
  line[0][2] = line[1][2] = -0.83
  const base = ([x, , z]) => [x, -0.53, z]
  for (let i = 0; i < line.length; i++) {
    const p = line[i], q = line[(i + 1) % line.length]
    face([base(p), base(q), q, p], brick, 0, i === 0 ? 0.8 : 0.9)
  }
  face([line[0], line[1], line[2], line[3]], 0x81756c, 5)
  face([line[0], line[3], line[4], line[5]], 0x81756c, 5)
  box(0, roof - 0.1, -16.17, 5.92, levels[3][1], -7.45, terra)
  box(0, roof - 0.1, -18.54, 3.64, levels[4][1], -16.17, terra)
  box(0, levels[3][1], -12.46, 3.88, levels[2][1], -7.65, brick)
  box(0, roof - 0.1, -8.04, 5.43, 31.7, -0.69, brick)
  box(0, 28.06, -0.72, 5.43, 31.7, -0.4, terra)
  // Independent ridge lines; the tower ridge is well north of its midpoint.
  function hip(l, r, y, depth, [x, h, near, far]) {
    const a = [l, y, 0], b = [r, y, 0], c = [r, y, -depth], d = [l, y, -depth]
    const p = [x, h, -near], q = [x, h, -far]
    face([a, b, p], terra)
    face([b, c, q, p], slate)
    face([c, d, q], terra, 0, 0.77)
    face([d, a, p, q], slate, 0, 1.08)
    box(l, y - 0.13, -0.92, r, y + 0.052, 0.32, copper)
  }
  hip(3.99, w, roof, 8.46, hips[0])
  hip(0, 5.43, 31.7, 8.04, hips[1])
  // Two skylights and the low curved opening between them.
  for (const u of [6.79, 12.07]) {
    const point = (v, t, z) => [u + v, roof + (hips[0][1] - roof) * t / hips[0][2], -t + z]
    face([point(-0.39, 0.11, 0.08), point(0.39, 0.11, 0.08), point(0.39, 0.37, 0.08), point(-0.39, 0.37, 0.08)], oak)
    face([point(-0.34, 0.14, 0.1), point(0.34, 0.14, 0.1), point(0.34, 0.34, 0.1), point(-0.34, 0.34, 0.1)], 0xbad0d6, 9.375)
  }
  const pt = (t, z) => [9.1 + 1.44 * Math.cos(t), roof + 0.46 * Math.sin(t), z]
  for (let i = 0; i < 12; i++) {
    const a = i * Math.PI / 12, b = (i + 1) * Math.PI / 12
    face([[9.1, roof, 0.04], pt(a, 0.04), pt(b, 0.04)], shadow)
    face([pt(a, 0.13), pt(b, 0.13), pt(b, -0.2), pt(a, -0.2)], copper)
  }
}

function drum({ face }, x, z, y, h, r, s, color, n = 14) {
  const point = (i, v, radius) => [x + radius * Math.cos(2 * Math.PI * i / n), v, z + radius * Math.sin(2 * Math.PI * i / n)]
  for (let i = 0; i < n; i++) {
    const strip = [point(i, y, r), point(i + 1, y, r), point(i + 1, h, s)]
    if (s) strip.push(point(i, h, s))
    face(strip, color, 0, 0.84 + 0.21 * Math.cos(2 * Math.PI * (i - 1) / n))
  }
}

function turret(f, x, base, cap) {
  const sleeve = (a, b, r, s, c) => drum(f, x, -0.14, a, b, r, s, c)
  sleeve(base, 18.5, 0.72, 0.67, ochre)
  for (let i = 1; i < 12; i++) {
    const y = base + i * (18.5 - base) / 12, r = 0.731 - i * 0.05 / 12
    sleeve(y, y + 0.082, r, r, brick)
  }
  sleeve(18.5, 18.91, 0.67, 0.77, ochre)
  sleeve(18.91, 19.04, 0.77, 0.64, stone)
  sleeve(19.04, cap, 0.64, 0.56, ochre)
  sleeve(cap, cap + 0.14, 0.56, 0.67, stone)
  sleeve(cap + 0.14, cap + 1.22, 0.67, 0.6, ochre)
  sleeve(cap + 1.22, cap + 1.32, 0.6, 0.64, stone)
  sleeve(cap + 1.32, cap + 2.17, 0.64, 0, slate)
  // Three staggered courses of dark openings on each little lantern.
  for (let j = 0; j < 3; j++) {
    const y = cap + 0.32 + j * 0.344, r = 0.689 - 0.02 * j
    for (let i = 0; i < 12; i++) {
      const a = (i + j % 2 / 2) * Math.PI / 6
      const pt = (offset, v) => [x + r * Math.cos(a + offset), y + v, -0.14 + r * Math.sin(a + offset)]
      f.face([pt(-0.1, -0.078), pt(0.1, -0.078), pt(0.1, 0.068), pt(-0.1, 0.068)], dark)
    }
  }
}

function arc({ face }, x, y, r, s, d, z, color, n = 24, angle = Math.PI) {
  const pt = (i, radius, depth) => [x + radius * Math.cos(i * angle / n), y + radius * Math.sin(i * angle / n), depth]
  for (let i = 0; i < n; i++) {
    const points = [pt(i, r, d), pt(i, s, z), pt(i + 1, s, z)]
    if (r) points.push(pt(i + 1, r, d))
    face(points, color, 0, 0.89 + 0.1 * Math.cos(angle * (i + 0.5) / n))
  }
}

function entrance(f) {
  const { box, length: w } = f
  // Back of the deep portal stays visible between recessed arch and jambs.
  const x = 9.09, spring = 1.15
  panel(f, 4.4, -0.3, 13.7, 5.6, -0.81, terra)
  arc(f, x, spring, 0, 2.36, -0.79, -0.79, shadow)
  panel(f, x - 2.36, 0, x + 2.36, spring, -0.79, shadow)
  for (let i = 0; i < 6; i++) {
    const r = 2.27 + i * 0.26, z = -0.72 + i * 0.176
    arc(f, x, spring, r, r + 0.104, z - 0.07, z + 0.14, i % 2 ? ochre : brick)
    arc(f, x, spring, r + 0.104, r + 0.26, z + 0.14, z + 0.106, i % 2 ? terra : ochre)
  }
  for (let i = 0; i < 31; i++) {
    const t = Math.PI * (i + 0.5) / 31
    const pt = (r, a, z) => [x + r * Math.cos(t + a), spring + r * Math.sin(t + a), z]
    f.face([pt(2.8, -0.027, -0.104), pt(3.34, -0.027, 0.15),
      pt(3.34, 0.027, 0.15), pt(2.8, 0.027, -0.104)], i % 2 ? stone : terra)
  }
  // Return the projecting rim into the spandrels instead of exposing the back wall.
  archHead(f, { x, spring, radius: 3.99, segments: 24 }, ({ band, spandrel }) => {
    band(-0.16, 0.268, 0, 0.33, stone)
    band(0, 0.33, 0, 0, ochre)
    spandrel(5.17, terra)
  })
  for (const side of [-1, 1]) {
    const u = x + side * 3.13
    box(u - 0.88, -0.5, -0.84, u + 0.88, spring, 0.34, stone)
    box(u - 0.96, 0.81, 0.22, u + 0.96, spring, 0.39, ochre)
    const v = x + side * 0.56
    box(v - 0.55, 0.08, -0.8, v + 0.55, 2.24, -0.6, 0x914731)
    panel(f, v - 0.42, 1.28, v + 0.42, 2.09, -0.57, glass, 9.375)
    box(v - 0.36 * side - 0.026, 0.96, -0.61, v - 0.36 * side + 0.026, 1.33, -0.5, 0xc09857)
    const jamb = x + side * 1.29
    box(jamb - 0.17, 0, -0.78, jamb + 0.17, 2.84, -0.51, stone)
    const foot = x + side * 1.83
    box(foot - 0.43, 0.1, -0.8, foot + 0.43, 0.94, -0.42, ochre)
    box(foot - 0.47, 0.94, -0.81, foot + 0.47, spring, -0.35, stone)
  }
  box(x - 1.46, 2.24, -0.8, x + 1.46, 2.84, -0.53, ochre)
  box(x - 1.51, 2.24, -0.54, x + 1.51, 2.39, -0.41, stone)
  box(x - 2.39, -0.32, -0.85, x + 2.39, 0.11, 0.15, stone)
  for (const [a, b] of [[0, 4.93], [13.05, w]]) {
    box(a, -0.52, -0.87, b, 5.74, -0.14, brick)
    box(a, -0.52, -0.49, b, 0.98, 0.16, stone)
  }
  box(4.4, -0.38, -0.83, 5.16, 5.6, 0.14, brick)
  box(13.02, -0.38, -0.83, w, 5.6, 0.14, brick)
  box(1.45, 0, -0.16, 4.07, 3.46, 0.2, oak)
  for (const u of [2.23, 3.29]) {
    box(u - 0.5, 0.13, 0.17, u + 0.5, 2.56, 0.24, stone)
    panel(f, u - 0.46, 2.69, u + 0.46, 3.25, 0.224, glass, 9.375)
    box(u - 0.44, 0.24, 0.22, u + 0.44, 0.7, 0.256, ochre)
  }
  box(1.36, -0.31, -0.2, 4.16, 0.15, 0.46, stone)
  box(1.38, 3.45, -0.21, 4.14, 3.65, 0.29, ochre)
}

function shaft(f, x, y, h, r, color = ochre) {
  drum(f, x, 0.04, y, h - 0.25, r, r, color, 9)
  drum(f, x, 0.04, h - 0.25, h - 0.1, r, r + 0.089, stone, 9)
  drum(f, x, 0.04, h - 0.1, h, r + 0.089, r + 0.089, ochre, 9)
  for (let v = y + 0.62; v < h - 0.24; v += 0.75) drum(f, x, 0.04, v, v + 0.041, r + 0.015, r + 0.015, brick, 9)
}

// On the hall the central roll stands proud of two narrower flanks.
function hallPier(f, x) {
  for (const u of [x - 0.25, x + 0.25]) {
    drum(f, u, 0.02, 6.39, 16.91, 0.127, 0.127, 0xa66d4b, 8)
    drum(f, u, 0.02, 16.91, 17.07, 0.127, 0.17, stone, 8)
  }
  shaft(f, x, 6.39, 16.83, 0.19, 0xcf9e70)
  drum(f, x, 0.04, 16.83, 17.07, 0.279, 0.33, ochre, 9)
  f.box(x - 0.43, 17.07, -0.21, x + 0.43, 17.18, 0.43, stone)
}

function lights(f, x, r, y, h, n, high = false) {
  const { box } = f
  const frame = n === 5 ? ochre : oak
  box(x - r, y, -0.86, x + r, h, -0.39, frame)
  rectReveal(f, x - r + 0.026, y + 0.025, x + r - 0.026, h - 0.025, {
    from: -0.39, to: 0.012, color: ochre, light: [1, 0.74, 0.52, 0.65],
  })
  for (let i = 0; i < n; i++) {
    const a = x - r + i * 2 * r / n, b = a + 2 * r / n
    panel(f, a + 0.064, y + 0.076, b - 0.064, h - 0.09, -0.381, glass, 9.375)
    if (i) box(a - 0.071, y, -0.399, a + 0.071, h, -0.26, frame)
  }
  const mid = high ? h - 0.76 : n === 2 ? h - 0.65 : (y + h) / 2
  box(x - r, mid - 0.047, -0.395, x + r, mid + (high ? 0.12 : 0.047), high ? -0.2 : -0.292, frame)
  box(x - r, y - 0.11, -0.8, x + r, y, 0.09, ochre)
}

function lintel(f, x, y, r, spread) {
  // Splayed masonry heads with a darker projecting key. The wall shows through the joints.
  const back = ([u, v]) => [u, v, -0.02]
  for (let i = -4; i <= 4; i++) {
    const a = (i - 0.45) / 4.5, b = (i + 0.45) / 4.5
    const h = y + (i ? 0.83 : 1.05), z = i ? 0.08 : 0.15
    const color = i ? 0xc6986e : 0x955d43
    const l = [x + a * r, y, z], right = [x + b * r, y, z]
    const p = [x + a * (r + spread), h, z], q = [x + b * (r + spread), h, z]
    f.face([l, right, q, p], color)
    f.face([l, right, back(right), back(l)], color, 0, 0.56)
    f.face([l, p, back(p), back(l)], color, 0, 0.72)
    f.face([right, q, back(q), back(right)], color, 0, 0.8)
    f.face([p, q, back(q), back(p)], color, 0, 1.04)
  }
}

function middle(f, { tower, hall }) {
  const { box, length: w } = f
  for (const [x, r, tiers] of [[2.73, 2.73, tower], [(w + 5.46) / 2, (w - 5.46) / 2, hall]]) {
    const l = x - r, end = x + r
    let low = 5.17
    for (const [sill, head] of tiers) {
      box(l, low, -0.91, end, sill - 0.05, -0.01, brick)
      low = head
    }
  }
  tower.forEach(([y, h], i) => {
    for (const x of [2.015, 3.465]) {
      lights(f, x, 0.62, y, h, 1, i === 1)
      lintel(f, x, h, 0.545, 0.17)
    }
    shaft(f, 2.74, y - 0.1, h, 0.166)
  })
  // Shallow peaked sill under the tower's second exposed pair.
  for (const side of [-1, 1]) {
    const edge = 2.74 + side * 1.55
    f.face([[2.74, 14.38, 0.45], [edge, 14.12, 0.45], [edge, 14.39, 0.37], [2.74, 14.65, 0.37]], stone)
    f.face([[2.74, 14.65, 0.37], [edge, 14.39, 0.37], [edge, 14.39, -0.06], [2.74, 14.65, -0.06]], ochre)
    f.face([[2.74, 14.38, 0.45], [edge, 14.12, 0.45], [edge, 14.12, -0.06], [2.74, 14.38, -0.06]], terra)
  }
  for (const [y, h] of hall.slice(0, 3)) {
    for (const x of [7.62, 10.55]) {
      lights(f, x, 1.19, y, h, 2, h === hall[1][1])
      if (h < hall[2][1]) lintel(f, x, h, 1.19, 0.24)
    }
  }
  for (const x of [6.07, 9.075, 12.155]) hallPier(f, x)
  box(5.4, 17.18, -0.47, 12.82, 17.89, 0.47, terra)
  box(5.4, 17.89, -0.53, 12.82, 18.46, 0.44, shadow)
  box(5.4, 18.46, -0.54, 12.82, 18.6, 0.5, stone)
  for (let j = 0; j < 3; j++) for (let i = 0; i < 18; i++) {
    const x = 5.58 + 0.381 * (i + 0.5 * (j % 2)), y = 17.99 + j * 0.179
    f.face([[x, y - 0.095, 0.473], [x + 0.124, y, 0.473], [x, y + 0.095, 0.473], [x - 0.124, y, 0.473]], stone)
  }
  lights(f, 9.08, 2.39, ...hall[3], 5)
  for (const x of [5.95, 12.22]) drum(f, x, -0.194, 18.55, 21.06, 0.68, 0.67, brick)
  box(5.29, 20.12, -0.89, w, 21.06, -0.24, ochre)
  box(5.29, 21.06, -0.89, w, 23.33, 0.12, brick)
  for (let i = 0; i < 18; i++) {
    const dx = i - 9
    f.face([[9.1 + dx * 0.256, 21.02, 0.143], [9.1 + (dx + 0.92) * 0.256, 21.02, 0.143],
      [9.1 + (dx + 0.92) * 0.35, 22.88, 0.29], [9.1 + dx * 0.35, 22.88, 0.29]], i % 4 ? stone : ochre)
  }
  box(5.29, 22.88, 0, w, 23.1, 0.38, ochre)
}

function galleries(f) {
  const x = 2.69, y = 25.7
  const { box } = f
  box(0, 20.18, -0.86, 5.42, 21.78, -0.018, brick)
  box(0.51, 21.78, -0.83, 4.95, 21.98, 0.82, terra)
  box(0.82, 22.91, -0.31, 4.57, 23.05, 0.75, stone)
  box(0.89, 22.43, 0.36, 4.54, 22.55, 0.68, stone)
  for (let i = 0; i <= 6; i++) {
    const u = x + (i - 3) * 0.58
    box(u - 0.086, 21.96, 0.33, u + 0.086, 22.97, 0.687, stone)
  }
  box(x - 0.078, 20.42, -0.18, x + 0.078, 21.78, 0.58, ochre)
  panel(f, 0.6, 21.98, 4.84, 28.17, -0.63, ochre)
  arc(f, x, 24.39, 0, 0.81, -0.612, -0.612, glass, 28, 2 * Math.PI)
  arc(f, x, 24.39, 0.81, 1.02, -0.61, -0.487, terra, 28, 2 * Math.PI)
  arc(f, x, 24.39, 1.02, 1.16, -0.487, -0.404, stone, 28, 2 * Math.PI)
  box(x - 0.037, 23.58, -0.62, x + 0.037, 25.2, -0.54, oak)
  box(x - 0.81, 24.36, -0.62, x + 0.81, 24.42, -0.54, oak)
  for (let i = 0; i < 7; i++) {
    const r = 1.16 + i * 0.148, d = -0.58 + i * 0.116
    arc(f, x, y, r, r + 0.032, d, d + 0.105, shadow, 18)
    arc(f, x, y, r + 0.032, r + 0.148, d + 0.105, d + 0.116, i < 2 ? stone : ochre, 18)
  }
  box(0, 27.91, -0.77, 5.41, 29.27, 0.035, brick)
  for (const u of [1.31, 2.69, 4.07]) box(u - 0.091, 28.44, -0.078, u + 0.091, 29.28, 0.46, ochre)
  panel(f, 0.51, 29.27, 4.95, 30.85, -0.35, dark)
  for (const u of [2.11, 3.27]) box(u - 0.042, 29.25, -0.373, u + 0.042, 30.88, 0.036, oak)
  box(0, 30.82, -0.81, 5.43, 31.59, 0.198, ochre)
}

export function draw(batch, { ring, fit }) {
  const f = rowFrame(batch, ring[0], ring[1], -0.68)
  roofs(f, ring, fit)
  entrance(f)
  middle(f, fit)
  galleries(f)
  turret(f, 0.64, -0.42, 31.7)
  turret(f, 4.86, 5.12, 31.7)
  turret(f, 13.36, 5.12, 23.43)
}
