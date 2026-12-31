import { rowFrame } from '../../row-frame.js'
import { panel } from '../../kit/panel.js'
import { rectReveal, sashFrame } from '../../kit/sash.js'
import { dividedLight } from '../../kit/windows.js'

// Gardiner-Tyler House. The street elevation is the narrow end, not the portico.
const white = 0xf0ede3, joint = 0xbfc6bd, band = 0x234737, dark = 0x162c24
const cloth = 0x13604b, slate = 0x616a66, stone = 0xa99e88

function awning({ face }, l, r, h, drop) {
  // Shorter, more bowed lower canopies; the side cloth returns to the jamb.
  const reach = h > 4 ? 0.6 : 0.52, bow = h > 4 ? 0.16 : 0.45
  const point = (x, t) => [x, h - drop * t, 0.125 + reach * t * (1 - bow + bow * t)]
  for (let i = 0; i < 5; i++) {
    const a = i / 5, b = (i + 1) / 5
    face([point(l, a), point(r, a), point(r, b), point(l, b)], cloth, 0, 1 + 0.04 * i)
    for (const x of [l, r]) {
      face([point(x, a), point(x, b), [x, h - drop * b, 0.06], [x, h - drop * a, 0.06]], 0x134a39)
    }
  }
  const n = Math.round((r - l) / 0.16), hem = h - drop - 0.073
  for (let i = 0; i < n; i++) {
    const x = l + i * (r - l) / n, w = (r - l) / n
    face([point(x, 1), point(x + w, 1), [x + 0.8 * w, hem, 0.125 + reach],
      [x + 0.2 * w, hem, 0.125 + reach]], 0x124736)
  }
}

function windowHead(f, l, r, h, shade) {
  const y = h + 0.06, peak = [(l + r) / 2, y + 0.055, 0.125]
  f.box(l, h, -0.01, r, y, 0.125, dark)
  f.face([[l, y, 0.125], [r, y, 0.125], peak], dark)
  for (const x of [l, r]) {
    f.face([[x, y, 0.125], peak, [peak[0], peak[1], 0], [x, y, 0]], band)
  }
  if (shade) awning(f, l + 0.01, r - 0.01, y, shade)
}

function light(f, l, y, r, h, shade, rail = (y + h) / 2, plain = false) {
  const { box } = f, depth = shade === -1 ? -0.29 : -0.04
  rectReveal(f, l, y, r, h, { from: depth, to: 0.06, color: dark })
  for (const x of [l - 0.076, r]) box(x, y, -0.01, x + 0.076, h, 0.06, band)
  box(l - 0.09, y - 0.07, -0.01, r + 0.09, y, 0.095, dark)
  if (shade === -1) {
    box(l - 0.08, h, -0.01, r + 0.08, h + 0.08, 0.079, dark)
    panel(f, l, y, r, h, depth, 0x293330)
    panel(f, l + 0.11, y + 0.07, r - 0.11, h - 0.24, depth + 0.02, 0xadaf9f)
    return
  }
  windowHead(f, l - 0.076, r + 0.076, h, shade)
  const rim = 0.05, a = l + rim, b = r - rim
  sashFrame(f, l, y, r, h, {
    stiles: [rim, depth, white], rails: [rim, depth, white], inset: rim,
    at: [y, rail - rim / 2, h - rim],
  })
  for (const [bottom, top] of [[y + rim, rail - rim / 2], [rail + rim / 2, h - rim]]) {
    rectReveal(f, a, bottom, b, top, { from: -0.098, to: depth, color: joint })
    dividedLight(f, a, bottom, b, top, -0.098, 0x485758, {
      trim: joint, edges: false, bars: plain ? [] : [
        { columns: 3, half: 0.009, z: -0.08 }, { rows: 2, half: 0.01, z: -0.078 },
      ],
    })
  }
}

// Openings specified at centers along the wall. Clip each board to the reveal.
function wall(f, height, openings) {
  const holes = openings.map(([x, w, y, h, ...trim]) => [x - w / 2, y, x + w / 2, h, ...trim])
  const rows = new Set([height, ...holes.flatMap(([, y, , h]) => [y, h])])
  for (let y = 0.59; y < height; y += 0.128) rows.add(y)
  const levels = [...rows].sort((a, b) => a - b)
  panel(f, 0, -0.48, f.length, 0.59, 0, stone)
  for (let i = 1; i < levels.length; i++) {
    const y = levels[i - 1], h = levels[i]
    if (h - y < 0.0001) continue
    const cuts = [0, f.length]
    for (const [l, a, r, b] of holes) if (a < h && b > y) cuts.push(l, r)
    cuts.sort((a, b) => a - b)
    for (let j = 1; j < cuts.length; j += 2) {
      panel(f, cuts[j - 1], y, cuts[j], h, 0, white)
      if (h - y > 0.045) panel(f, cuts[j - 1], y, cuts[j], y + 0.019, 0.022, joint)
    }
  }
  for (const hole of holes) light(f, ...hole)
  for (const y of [0.84, 4.05]) f.box(0, y, -0.01, f.length, y + 0.18, 0.04, band)
}

function cornice({ box, length }, y) {
  box(-0.03, y - 0.42, -0.12, length + 0.03, y - 0.18, 0.068, white)
  for (let x = 0.06; x < length - 0.1; x += 0.205) {
    box(x, y - 0.32, 0.056, x + 0.079, y - 0.17, 0.187, white)
  }
  box(-0.025, y - 0.18, -0.11, length + 0.025, y - 0.104, 0.27, white)
  box(-0.028, y - 0.105, -0.115, length + 0.028, y - 0.008, 0.303, band)
}

function porch(f, side) {
  const { box, face } = f
  box(-4.24, -0.48, -15.88, -0.85, 0.83, -6.73, 0x6f6958)
  box(-4.28, 0.83, -15.92, -0.85, 1.03, -6.69, band)
  box(-4.34, 6.78, -15.99, -0.85, 7.61, -6.64, white)
  box(-4.23, 6.62, -15.83, -0.85, 6.79, -6.8, 0xd9d6cf)
  const front = [-4.5, 7.72, -6.55], back = [-4.5, 7.57, -16.12]
  const peak = [-4.5, 8.4, -11.43]
  face([front, back, peak], white)
  for (const p of [front, back]) {
    const q = [-0.85, p[1], p[2]]
    face([p, peak, [-0.85, 8.4, -11.43], q], slate, 5)
    face([p, q, [-0.85, 7.42, p[2]], [-4.5, 7.42, p[2]]], band)
  }
  box(-4.5, 7.43, -16.12, -4.29, 7.61, -6.55, band)
  cornice(side(-4.45, -6.84, -0.85, -6.84), 7.72)
  const x = -3.86
  for (const z of [-7.08, -9.89, -12.7, -15.51]) {
    for (const [w, y, h, c] of [[0.386, 1.03, 1.24, white], [0.368, 6.39, 6.51, band],
      [0.448, 6.51, 6.63, dark]]) box(x - w, y, z - w, x + w, h, z + w, c)
    const edge = (i, y, r) => [x + Math.cos(i * Math.PI / 16) * r, y, z + Math.sin(i * Math.PI / 16) * r]
    for (let i = 0; i < 32; i++) {
      const j = i + 1, u = i % 2 ? 0.035 : 0, v = 0.035 - u
      face([edge(i, 1.24, 0.346 - u), edge(j, 1.24, 0.346 - v), edge(j, 6.39, 0.31 - v),
        edge(i, 6.39, 0.31 - u)], white, 0, i % 2 ? 0.86 : 1)
    }
  }
  for (const y of [1.09, 1.78]) box(-3.84, y, -7.07, -0.85, y + 0.092, -6.87, dark)
  for (let i = 0; i < 3; i++) {
    const l = -3.58 + 0.9 * i, r = l + 0.89
    box(l, 1.03, -7.05, l + 0.095, 1.89, -6.9, band)
    for (const [a, b] of [[l + 0.07, r], [r, l + 0.07]]) {
      face([[a, 1.18, -6.92], [a, 1.24, -6.92], [b, 1.78, -6.92], [b, 1.72, -6.92]], white)
    }
  }
  // White diamond lattice in the shaded apron between the end posts.
  for (let i = 0; i < 14; i++) {
    const x = -4.17 + 0.188 * i
    for (const [a, b] of [[x, x + 0.72], [x + 0.72, x]]) {
      face([[a, 0.1, -6.712], [a + 0.052, 0.1, -6.712], [b + 0.052, 0.83, -6.712],
        [b, 0.83, -6.712]], white)
    }
  }
}

// The clipped foundation shrubs and taller conifer obscure the lower return.
function planting({ face }) {
  function crown(x, z, base, radius, h, color) {
    const point = (i, r, y) => {
      const t = (i * Math.PI) / 6, d = r * radius * (1 + 0.05 * Math.cos(7 * t + x))
      return [x + d * Math.sin(t), base + y * h, z + d * Math.cos(t)]
    }
    for (let i = 0; i < 12; i++) {
      const a = point(i, 1, 0.38), b = point(i + 1, 1, 0.38)
      const p = point(i, 0.64, 0.83), q = point(i + 1, 0.64, 0.83)
      face([a, b, point(i + 1, 0.43, 0), point(i, 0.43, 0)], color, 0, 0.68)
      face([a, b, q, p], color, 0, 0.85 + 0.16 * Math.sin(i + x))
      face([p, q, point(0, 0, 1)], color, 0, 1.08)
    }
  }
  for (const [x, h, r] of [[0.8, 0.75, 0.51], [1.57, 0.66, 0.36], [2.36, 0.89, 0.49],
    [3.34, 1, 0.49], [4.31, 0.91, 0.57], [5.14, 0.83, 0.5]]) {
    crown(x, 0.59, -0.31, r, h + 0.3, x < 2 ? 0x829049 : 0x647638)
  }
  for (let i = 0; i < 6; i++) crown(-1.06, -1.27, i * 0.63 - 0.41, 1.03 - i * 0.125, 1.68, 0x426552)
}

function wing({ face }) {
  const outline = [[10.25, -0.11], [12.45, -0.11], [12.88, -12.3], [14.31, -12.29],
    [15.76, -13.7], [15.79, -16.56], [14.38, -18.01], [12.97, -18.01], [10.25, -18.01]]
  const rim = outline.map(([x, z]) => [x, 4.54 - 0.03 * (x - 10.25) - 0.14 * Math.max(0, x - 12.7), z])
  for (let i = 1; i < rim.length; i++) {
    const a = rim[i - 1], b = rim[i]
    const edge = (p, y) => [p[0], y, p[2]]
    face([edge(a, -0.48), edge(b, -0.48), edge(b, b[1] - 0.15), edge(a, a[1] - 0.15)], white)
    face([a, b, edge(b, b[1] - 0.15), edge(a, a[1] - 0.15)], band)
  }
  for (const ids of [[0, 1, 2, 8], [2, 7, 8], [2, 3, 4, 7], [7, 4, 5, 6]]) {
    face(ids.map(i => rim[i]), slate, 5)
  }
}

export function draw(batch, { ring: [a, b] }) {
  const f = rowFrame(batch, a, b, -0.68)
  const { face, box } = f
  const u = (b[0] - a[0]) / f.length, v = (b[1] - a[1]) / f.length
  const at = (x, z) => [a[0] + u * x - v * z, a[1] + v * x + u * z]
  const side = (x, z, X, Z) => rowFrame(batch, at(x, z), at(X, Z), -0.68)
  const street = side(0.08, -0.11, 10.25, -0.11)
  const lights = []
  // Lower meeting rails read well below halfway; the narrow center light lacks the outer grid.
  for (const [x, w, drop] of [[1.26, 0.95, 1.16], [4.83, 0.68, 0.97], [8.64, 1.07, 1.32]]) {
    const center = x === 4.83
    lights.push([x - 0.08, w, 5.07, 6.23, 0.94],
      [x - 0.08, w, center ? 1.78 : 1.25, 3.55, drop, center ? 2.33 : 2.08, center])
  }
  wall(street, 6.94, lights)
  cornice(street, 7.05)
  const end = side(0.08, -4.44, 0.08, -0.11)
  wall(end, 6.94, [[0.95, 0.83, 5.07, 6.29, 0.94], [2.79, 0.83, 5.07, 6.29, 0.94]])
  cornice(end, 7.05)
  box(0.024, 0.53, -0.22, 0.139, 6.8, -0.055, band)
  const west = side(-0.85, -17.93, -0.85, -4.44)
  const entries = []
  for (const z of [-5.16, -7.04, -9.63, -12.13, -14.72]) {
    entries.push([17.93 + z, 0.87, 4.96, 6.28, z > -6 ? 0.94 : 0])
    entries.push(z === -9.63 ? [8.3, 1.26, 1.03, 3.94, -1] : [17.93 + z, 0.87, 1.2, 3.53, z > -6 ? 1.26 : 0])
  }
  wall(west, 7.59, entries)
  wall(side(-0.85, -4.44, 0.08, -4.44), 7.59, [])
  box(-0.92, 0.49, -4.54, -0.78, 7.48, -4.37, dark)
  panel(side(10.25, -0.11, 10.25, -17.93), 0, -0.48, 17.82, 7.6, 0, white)
  panel(side(10.25, -17.93, -0.85, -17.93), 0, -0.48, 11.1, 7.63, 0, white)
  panel(side(0.08, -4.44, 10.25, -4.44), 0, 6.9, 10.17, 7.59, 0, white)

  const front = [-1.02, 7.62, -4.3], back = [-1.02, 7.63, -18.15]
  const right = [10.54, 7.61, -4.3], far = [10.54, 7.63, -18.15]
  const start = [-1.02, 8.4, -11.4], hip = [4.9, 8.31, -11.4]
  face([front, right, hip, start], slate, 5)
  face([back, far, hip, start], 0x535e5b, 5)
  face([right, far, hip], 0x676e67, 5)
  face([front, start, back], white)
  box(-1.02, 7.49, -4.46, 10.54, 7.61, -4.3, band)
  box(10.21, 7.48, -18.15, 10.54, 7.61, -4.33, band)
  box(-1.02, 7.43, -18.15, 10.54, 7.62, -17.9, band)
  box(-1.02, 7.48, -18.13, -0.84, 7.61, -4.34, band)
  box(-0.46, 6.9, -4.42, 10.7, 6.98, 0.21, band)
  face([[-0.46, 7.05, 0.21], [10.7, 7.05, 0.21], [10.7, 7.14, -4.44], [-0.46, 7.14, -4.44]], slate, 5)
  box(-0.46, 6.96, -4.44, -0.19, 7.055, 0.21, band)
  box(10.21, 6.92, -4.44, 10.7, 7.055, 0.21, band)
  box(-0.45, 6.95, 0.16, 10.7, 7.048, 0.21, band)
  for (const [x, z, h] of [[0.48, -1.65, 8.13], [5.18, -0.98, 7.96], [7.52, -17.2, 9.34]]) {
    box(x - 0.22, 7, z - 0.22, x + 0.22, h - 0.19, z + 0.22, white)
    box(x - 0.096, h - 0.19, z - 0.096, x + 0.096, h, z + 0.096, 0x8c8380)
    box(x - 0.149, h - 0.025, z - 0.149, x + 0.149, h + 0.019, z + 0.149, slate)
  }
  face([[-0.46, 7.05, 0.21], [-0.46, 7.14, -4.44], [-0.46, 7.02, -4.44], [-0.46, 7.02, 0.21]], band)
  face([[10.7, 7.05, 0.21], [10.7, 7.14, -4.44], [10.7, 7.02, -4.44], [10.7, 7.02, 0.21]], band)
  wing(f)
  porch(f, side)
  planting(f)
}
