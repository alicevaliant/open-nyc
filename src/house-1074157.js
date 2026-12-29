import { rowFrame } from './row-frame.js'
import { lettering } from './lettering.js'

const brick = 0x994f43, dark = 0x743e38, roof = 0x676569, iron = 0x352f2a
const stone = 0xd6c7ac, light = 0xeee5d3, shadow = 0x928372, frame = 0xc3bba7

// Coordinates run along the west frontage. On each inner return, x is depth into the court.
function wall(f, base, side = 0) {
  const p = (x, y, z) => side ? [base + side * z, y, -x] : [x, y, base + z]
  return {
    face: (points, ...args) => f.face(points.map((v) => p(...v)), ...args),
    box: (l, y, back, r, h, front, ...args) => side ?
      f.box(...p(r, y, side > 0 ? back : front), ...p(l, h, side > 0 ? front : back), ...args) :
      f.box(l, y, base + back, r, h, base + front, ...args),
  }
}

function panel(f, l, y, r, h, z, color, kind = 0) {
  f.face([[l, y, z], [r, y, z], [r, h, z], [l, h, z]], color, kind)
}

function sash(f, x, lo, hi, width, lintel = true) {
  const l = x - width / 2, r = x + width / 2, rows = hi - lo > 2.9 ? 6 : 4
  panel(f, l, lo, r, hi, 0.025, lo > 12 ? 0x72838a : 0x37424c, 9.375)
  for (const u of [l, r]) f.box(u - 0.05, lo, 0, u + 0.05, hi, 0.105, frame)
  for (let i = 1; i < 4; i++) {
    const u = l + width * i / 4
    panel(f, u - 0.018, lo, u + 0.018, hi, 0.05, frame)
  }
  for (let j = 0; j <= rows; j++) {
    const y = lo + (hi - lo) * j / rows, t = j === rows / 2 ? 0.052 : 0.017
    panel(f, l, y - t, r, y + t, 0.07, frame)
  }
  f.box(l - 0.11, lo - 0.09, 0, r + 0.11, lo, 0.16, stone)
  if (!lintel) return
  f.face([[l - 0.08, hi, 0.09], [r + 0.08, hi, 0.09], [r + 0.22, hi + 0.25, 0.09], [l - 0.22, hi + 0.25, 0.09]], stone)
  f.box(x - 0.12, hi, 0, x + 0.12, hi + 0.36, 0.13, light)
}

function shell(f) {
  const { box, face } = f
  // At the rear, laser returns drop to the terraces rather than continuing the main roof.
  box(1.25, -0.42, -46.45, 60.45, 2.12, -26.8, shadow)
  box(1.25, 2.10, -32.1, 21.1, 7.4, -26.8, dark)
  box(10, 2.10, -44.2, 38.5, 9.69, -31.99, dark)
  box(45, 2.10, -46.38, 60.4, 8.67, -40.8, dark)
  box(21, 2.10, -32.05, 40, 25.68, -25.84, brick)
  for (const x of [21.36, 36]) box(x, 25.64, -29.41, x + 3.51, 28.41, -24.85, roof)
  // Long ridge across the court, chimney stacks at the gable ends.
  box(12.5, -0.42, -29.88, 48.4, 21.5, -15.8, brick)
  for (const [z, y] of [[-15.62, 21.5], [-29.88, 21.5]])
    face([[12.5, y, z], [48.4, y, z], [48.4, 28.56, -22.69], [12.5, 28.56, -22.69]], roof, 5)
  for (const x of [12.5, 48.4])
    face([[x, 21.46, -15.8], [x, 21.46, -29.88], [x, 28.56, -22.69]], dark)
  for (const [x, y] of [[13.64, 31.76], [47.76, 31.59]]) {
    box(x - 0.86, 21.42, -23.96, x + 0.86, y - 0.13, -21.47, brick)
    box(x - 0.94, y - 0.13, -24.04, x + 0.94, y, -21.39, shadow)
  }
  box(13.5, -0.42, -16.2, 47.5, 1.69, -0.17, stone)
}

function arcade(f, x, side) {
  const a = wall(f, x + side * 3.35, side)
  const b = wall(f, -0.19)
  function arch({ face, box }, c, r) {
    const spring = 4.34
    function point(i, radius, z) {
      const t = i * Math.PI / 10
      return [c + radius * Math.cos(t), spring + radius * Math.sin(t), z]
    }
    for (let i = 0; i < 10; i++) {
      const p = point(i, r, 0), q = point(i + 1, r, 0)
      face([p, q, [q[0], 6.05, 0], [p[0], 6.05, 0]], brick)
      face([p, q, point(i + 1, r, -0.45), point(i, r, -0.45)], dark)
      face([point(i, r, 0.018), point(i + 1, r, 0.018), point(i + 1, r + 0.15, 0.018), point(i, r + 0.15, 0.018)], dark)
    }
    box(c - 0.11, spring + r - 0.03, -0.1, c + 0.11, spring + r + 0.21, 0.09, stone)
  }
  for (let i = 0; i < 5; i++) {
    const c = 1.73 + 3.12 * i
    arch(a, c, 1.18)
    for (const u of [c - 1.56, ...(i === 4 ? [c + 1.56] : [])]) {
      a.box(u - 0.38, 1.65, -0.45, u + 0.38, 6.05, 0, brick)
      a.box(u - 0.41, 4.26, -0.48, u + 0.41, 4.42, 0.04, stone)
    }
  }
  const center = x + side * 1.67
  arch(b, center, 1.18)
  for (const u of [center - 1.43, center + 1.43]) {
    b.box(u - 0.25, 1.65, -0.44, u + 0.25, 6.05, 0, brick)
    b.box(u - 0.28, 4.26, -0.48, u + 0.28, 4.42, 0.06, stone)
  }
  a.box(0.09, 6.04, -3.39, 15.8, 6.22, 0.19, stone)
  a.box(0.13, 6.22, -3.35, 15.8, 6.63, 0.12, roof)
}

function wing(f, left) {
  const x = left ? 13.9 : 46.94, side = left ? 1 : -1
  const l = left ? 0.16 : x, r = left ? x : 60.77, mid = (l + r) / 2
  const { face, box } = f
  box(l, -0.42, -27.15, r, 17.84, -0.17, brick)
  for (const a of [l, r])
    face([[a, 17.84, -0.17], [mid, 21.52, -0.17], [mid, 21.52, -27.15], [a, 17.84, -27.15]], roof, 5)
  for (const z of [-0.17, -27.15])
    face([[l, 17.84, z], [r, 17.84, z], [mid, 21.52, z]], brick)
  const a = wall(f, x, side)
  for (const d of [2.05, 5.71, 9.44, 13.09]) {
    sash(a, d, 7.87, 10.88, 1.42)
    sash(a, d, 13.31, 15.59, 1.34)
  }
  for (const [y, h, off] of [[6.5, 6.75, 0.14], [7.4, 7.51, 0.09], [16.71, 17.39, 0.23], [17.46, 17.81, 0.41]]) {
    box(l - off, y, -27.17, r + off, h, -0.17 + off, stone)
  }
  // Return the alternating quoins around the photographed corners only.
  for (let i = 0; i < 29; i++) {
    const y = 6.7 + 0.342 * i, w = i % 2 ? 0.46 : 0.79
    a.box(0.08, y, -w, i % 2 ? 0.94 : 0.65, y + 0.315, 0.084, stone)
    a.box(15.69 - w, y, -0.2, 15.8, y + 0.315, 0.06, stone)
  }
  for (const u of [l, r]) {
    const bar = (y, t, z, color) => face([[u, y, z], [mid, y + 3.68, z], [mid, y + 3.68 + t, z], [u, y + t, z]], color)
    bar(17.16, 0.3, -0.046, stone)
    bar(17.63, 0.25, 0.015, light)
  }
  arcade(f, x, side)
}

function mainWall(f) {
  const a = wall(f, -15.8)
  for (const [y, top, off] of [[7.24, 7.55, 0.16], [8.36, 8.47, 0.13], [16.57, 16.89, 0.19],
    [16.9, 17.7, 0.22], [17.75, 18.01, 0.41], [21.17, 21.47, 0.28]])
    a.box(13.52, y, 0, 47.6, top, off, stone)
  for (const x of [16.02, 19.38, 22.73, 38.63, 42.04, 45.46]) {
    if (x > 17 && x < 44) sash(a, x, 2.72, 5.91, 1.47)
    sash(a, x, 8.64, 11.97, 1.38)
    sash(a, x, 13.73, 16.2, 1.31)
    sash(a, x, 18.31, 20.48, 1.25, false)
  }
}

function portico(f) {
  const { box, face } = f
  const x = 30.61
  box(24.43, 1.68, -15.8, 36.79, 7.45, -13.02, light)
  box(24.39, 7.37, -15.8, 36.83, 7.67, -12.76, stone)
  box(24.43, 7.6, -15.8, 36.79, 16.33, -14.68, stone)
  const base = wall(f, -13.02), upper = wall(f, -14.68)
  for (const u of [x - 3.53, x, x + 3.53]) {
    if (u !== x) sash(base, u, 2.71, 5.83, 1.23, false)
    sash(upper, u, 7.8, 11.7, 1.46, false)
    sash(upper, u, 13.32, 15.61, 1.44, false)
    upper.box(u - 1.04, 11.99, 0, u + 1.04, 12.17, 0.26, light)
    for (let i = -6; i <= 6; i++) {
      const v = u + i * 0.15
      upper.box(v - 0.014, 7.66, 0.42, v + 0.014, 8.49, 0.45, iron)
    }
    upper.box(u - 0.95, 7.66, 0, u + 0.95, 7.74, 0.48, stone)
    upper.box(u - 0.95, 8.49, 0.42, u + 0.95, 8.55, 0.48, iron)
  }
  for (const c of [25.5, 28.93, 32.31, 35.72]) {
    const at = (i, r, y) => [c + Math.sin(i * Math.PI / 6) * r, y, -13.39 + r * Math.cos(i * Math.PI / 6)]
    for (const [a, b, r, s, color] of [[7.66, 7.92, 0.54, 0.54, shadow], [7.92, 8.08, 0.54, 0.44, light],
      [8.08, 15.77, 0.44, 0.36, light], [15.77, 16.11, 0.38, 0.6, light]]) {
      for (let i = 0; i < 12; i++)
        face([at(i, r, a), at(i + 1, r, a), at(i + 1, s, b), at(i, s, b)], color, 0, 0.92 + 0.14 * Math.sin(i * Math.PI / 6))
    }
    box(c - 0.63, 16.1, -14, c + 0.63, 16.27, -12.78, light)
    for (const s of [-1, 1]) {
      const p = (r, i) => [c + s * 0.44 + r * Math.cos(i * Math.PI / 4), 16.03 + r * Math.sin(i * Math.PI / 4), -12.77]
      for (let i = 0; i < 8; i++) face([p(0.18, i), p(0.18, i + 1), p(0.08, i + 1), p(0.08, i)], shadow)
    }
  }
  box(24.43, 16.26, -15.8, 36.79, 17.97, -12.84, light)
  for (const y of [16.35, 16.65, 17.66, 17.94]) box(24.18, y, -15.8, 37.04, y + 0.12, -12.67, stone)
  lettering(f, 'MUSEUM OF THE CITY OF NEW YORK', x, 16.93, -12.814, 11.41, 0.401, 0x756552, 0.69, 0)
  for (const u of [24.23, 36.99]) {
    face([[u, 18, -12.85], [x, 21.25, -12.85], [x, 21.25, -15.8], [u, 18, -15.8]], roof, 5)
    face([[u, 18, -12.56], [x, 21.25, -12.56], [x, 21.52, -12.56], [u, 18.27, -12.56]], light)
    face([[u, 18, -12.85], [x, 21.25, -12.85], [x, 21.25, -12.56], [u, 18, -12.56]], shadow)
    for (let i = 1; i <= 16; i++) {
      const a = u + (x - u) * i / 17, y = 17.82 + 3.25 * i / 17
      box(a - 0.09, y, -12.85, a + 0.09, y + 0.18, -12.62, light)
    }
  }
  face([[24.22, 17.96, -12.84], [36.99, 17.96, -12.84], [x, 21.27, -12.84]], stone)
  panel(f, x - 0.51, 18.91, x + 0.51, 19.98, -12.68, light)
  face([[x - 0.51, 18.91, -12.68], [x + 0.51, 18.91, -12.68], [x, 18.51, -12.68]], light)
  // Entrance set into a pilastered surround, separate from the order above.
  box(x - 1, 1.69, -13.02, x + 1, 5.94, -12.94, iron)
  for (const s of [-1, 1]) {
    const u = x + s * 0.47, p = x + s * 1.29
    panel(f, u - 0.42, 1.81, u + 0.42, 4.78, -12.89, 0x302d29, 9.25)
    box(p - 0.21, 1.69, -13.02, p + 0.21, 6.16, -12.72, stone)
    box(p - 0.28, 5.89, -13.02, p + 0.28, 6.18, -12.6, light)
    const v = x + s * 2.31
    box(v - 0.03, 1.69, -12.46, v + 0.03, 5.19, -12.39, iron)
    box(v - 0.14, 5.16, -12.56, v + 0.14, 5.54, -12.29, iron)
  }
  panel(f, x - 0.89, 5.04, x + 0.89, 5.68, -12.89, 0x6b5b45, 9.25)
  box(x - 1.72, 6.15, -13.02, x + 1.72, 6.55, -12.58, stone)
  box(x - 1.86, 6.54, -13.02, x + 1.86, 6.69, -12.52, light)
  face([[x - 1.68, 6.69, -12.76], [x + 1.68, 6.69, -12.76], [x, 7.52, -12.76]], stone)
}

function court(f) {
  const { box, face } = f
  for (const [l, r] of [[13.88, 27.24], [33.81, 46.95]]) {
    box(l, -0.41, -0.21, r, 1.69, 0.44, stone)
    for (const y of [0.58, 1.12, 1.61, 2.72]) box(l, y, -0.22, r, y + 0.108, 0.53, light)
    for (let j = 0; j <= 5; j++) {
      const x = l + j * (r - l) / 5
      box(x - 0.214, 1.69, -0.23, x + 0.214, 2.78, 0.48, stone)
      if (j === 5) continue
      // Turned stone balusters between square posts.
      for (let k = 1; k <= 5; k++) {
        const c = x + k * (r - l) / 30
        for (const [y, h, a, b] of [[1.71, 1.99, 0.11, 0.06], [1.99, 2.26, 0.06, 0.14],
          [2.26, 2.57, 0.14, 0.05], [2.57, 2.76, 0.05, 0.11]])
          face([[c - a, y, 0.33], [c + a, y, 0.33], [c + b, h, 0.33], [c - b, h, 0.33]], stone)
      }
    }
  }
  box(27.24, -0.41, -0.18, 33.81, 1.69, 0.23, stone)
  for (let i = 0; i < 10; i++) {
    const z = 0.23 + 0.286 * i
    box(27.24 - 0.039 * i, -0.41, z, 33.81 + 0.039 * i, 1.69 - i * 0.169, z + 0.286, 0xb6a793)
  }
  for (const x of [29.66, 31.36]) {
    for (const i of [0, 4, 9]) {
      const y = 1.69 - i * 0.169, z = 0.33 + 0.286 * i
      box(x - 0.029, y, z - 0.029, x + 0.029, y + 0.91, z + 0.029, iron)
    }
    face([[x, 2.54, 0.33], [x, 1.02, 2.91], [x, 1.08, 2.91], [x, 2.60, 0.33]], iron)
  }
}

export function draw(batch, { ring }) {
  const f = rowFrame(batch, ring[0], ring[10], -0.68)
  shell(f)
  wing(f, true)
  wing(f, false)
  mainWall(f)
  portico(f)
  court(f)
}
