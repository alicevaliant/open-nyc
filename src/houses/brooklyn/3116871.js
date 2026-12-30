import { rowFrame } from '../../row-frame.js'
import { lettering } from '../../lettering.js'

// Church Avenue. Positive depth runs north from the 24.96 m street edge.
function shell({ face, box, length: w }) {
  const right = (d) => w + (25.09 - w) * d / 51.72
  const left = (d) => 0.76 + 0.76 * (d - 10.38) / 41.7
  const floor = -1.6
  function wall(x, d, y, x1, d1, y1) {
    face([[x, floor, -d], [x1, floor, -d1], [x1, y1, -d1], [x, y, -d]], brick)
  }
  const ridge = 4.71, eave = 9.7
  const gable = [[0, 7.72], [ridge, 11.61], [eave, 7.54]]
  for (let i = 1; i < gable.length; i++) {
    const [d, y] = gable[i - 1], [d1, y1] = gable[i]
    const x = 0.3 * d / 10.42, x1 = 0.3 * d1 / 10.42
    const edge = (t) => {
      const z = d + (d1 - d) * t, h = y + (y1 - y) * t
      return [[x + (x1 - x) * t, h, -z], [right(z), h, -z]]
    }
    for (let j = 0; j < 40; j++) {
      const [a, b] = edge(j / 40), [c, e] = edge((j + 1) / 40)
      face([a, b, e, c], [slate, 0x60594e, 0x6b6257, 0x5f594f][j % 4], 5)
    }
    wall(x1, d1, y1, x, d, y)
    wall(right(d), d, y, right(d1), d1, y1)
  }
  const shoulder = eave * 0.3 / 10.42
  wall(right(eave), eave, 7.54, shoulder, eave, 7.54)
  wall(0.3, 10.42, 5.62, shoulder, eave, 5.62)
  wall(0.76, 10.38, 5.62, 0.3, 10.42, 5.62)
  const step = 44.5
  wall(left(step), step, 5.62, 0.76, 10.38, 5.62)
  wall(right(eave), eave, 5.62, right(step), step, 5.62)
  wall(right(step), step, 5.62, left(step), step, 5.62)
  const deck = (x, d) => [x, 5.62, -d]
  face([deck(shoulder, eave), deck(right(eave), eave), deck(0.76, 10.38), deck(0.3, 10.42)], felt, 5)
  face([deck(0.76, 10.38), deck(right(eave), eave), deck(right(step), step), deck(left(step), step)], felt, 5)
  box(4.4, 5.6, -step, 25.04, 8.7, -37, brick, 5)
  wall(left(52.08), 52.08, 3.99, left(step), step, 3.99)
  wall(right(step), step, 3.99, 25.09, 51.72, 3.99)
  wall(25.09, 51.72, 3.99, 1.52, 52.08, 3.99)
  face([[left(step), 3.99, -step], [right(step), 3.99, -step],
    [25.09, 3.99, -51.72], [1.52, 3.99, -52.08]], felt, 5)
}

const brick = 0x9f523b, slate = 0x675f54, felt = 0x817b73
const iron = 0x312a26, wood = 0x815638, stone = 0xd3bc98, brass = 0xba8b57
const shadow = 0x482c25
const bays = [2.71, 5.97, 9.24, 12.55, 15.84, 19.1, 22.31]

function sash({ box }, x, upper, louver) {
  const sill = upper ? 5.43 : 1.31, head = upper ? 7.17 : 3.96
  const r = upper ? 0.65 : 0.715
  const w = r - 0.075, y0 = sill + 0.1, y1 = head - 0.085
  const middle = (y0 + y1) / 2
  box(x - r, sill, -0.27, x + r, head, -0.165, shadow)
  box(x - w, y0, -0.17, x + w, y1, -0.137, x > 18 ? 0x6b6151 : 0x383631, 9.375)
  for (const u of [x - r, x + w]) box(u, sill, -0.17, u + 0.075, head, -0.035, wood)
  box(x - r, sill, -0.17, x + r, y0, -0.033, wood)
  box(x - r, y1, -0.17, x + r, head, -0.035, wood)
  box(x - w, middle - 0.035, -0.14, x + w, middle + 0.035, -0.048, wood)
  for (let i = 1; i < 5; i++) {
    const u = x - w + i * 2 * w / 5
    box(u - 0.015, y0, -0.14, u + 0.015, y1, -0.089, brass)
  }
  const count = upper ? 4 : 6
  for (let i = 1; i < count; i++) {
    if (i === count / 2) continue
    const y = y0 + i * (y1 - y0) / count
    box(x - w, y - 0.015, -0.137, x + w, y + 0.015, -0.099, brass)
  }
  if (upper) return
  box(x - 0.86, 1.11, -0.21, x + 0.86, 1.27, 0.13, stone)
  box(x - 0.885, head, -0.11, x + 0.885, 4.4, 0.054, stone)
  if (louver) {
    box(x - w, middle, -0.084, x + w, y1, -0.024, iron)
    box(x - w, middle, -0.04, x + w, 3.05, -0.01, wood)
    for (let i = 0; i < 10; i++) {
      const y = 3.07 + i * 0.08
      box(x - w, y, -0.032, x + w, y + 0.026, 0.016, 0xb59370)
    }
  }
}

function lantern({ box, face }, x) {
  const z = 0.69
  for (const dx of [-0.1, 0.1]) for (const dz of [-0.1, 0.1])
    box(x + dx - 0.02, -0.06, z + dz - 0.02, x + dx + 0.02, 2.45, z + dz + 0.02, iron)
  for (const y of [0.07, 1.05, 2.37]) box(x - 0.15, y, z - 0.15, x + 0.15, y + 0.05, z + 0.15, iron)
  box(x - 0.045, 2.4, z - 0.045, x + 0.045, 3.22, z + 0.045, iron)
  const p = (i, y, r) => [x + (i % 4 < 2 ? -r : r), y, z + (i % 2 === Math.floor(i / 2) % 2 ? -r : r)]
  for (let i = 0; i < 4; i++) {
    for (const [y, r, h, t, color] of [[2.47, 0.047, 2.56, 0.126, iron],
      [2.56, 0.126, 2.95, 0.202, 0xc99e66], [2.95, 0.22, 3.12, 0.05, iron]]) {
      face([p(i, y, r), p(i + 1, y, r), p(i + 1, h, t), p(i, h, t)], color)
    }
    const a = p(i, 2.56, 0.13), b = p(i, 2.95, 0.206)
    face([a, b, [b[0] + 0.032, b[1], b[2]], [a[0] + 0.032, a[1], a[2]]], iron)
  }
  box(x - 0.22, 2.93, z - 0.22, x + 0.22, 2.98, z + 0.22, iron)
}

function entrance(f) {
  const { box, face } = f
  box(11.1, -0.24, -0.33, 14.03, 3.96, -0.25, 0x211f1e)
  for (const x of [11.1, 13.93]) box(x, 0, -0.28, x + 0.1, 3.87, 0.055, wood)
  box(11.06, -0.13, -0.31, 14.08, 0.055, 0.41, stone)
  box(11.04, 3.79, -0.22, 14.1, 4.21, 0.32, 0x705041)
  box(11.05, 3.8, 0.31, 14.09, 3.91, 0.33, shadow)
  box(11.1, 4.21, -0.05, 14.03, 5.26, 0.155, stone)
  lettering(f, 'FLATBUSH STATION', 12.56, 4.61, 0.161, 2.18, 0.18, 0xa48c70, 0.8, 0)
  box(14.08, 3.49, 0, 14.57, 4.36, 0.29, iron)
  box(14.12, 3.54, 0.28, 14.53, 4.32, 0.307, 0xe6d7b9)
  for (const x of [10.65, 14.96]) lantern(f, x)
  // Rolled grille with solid metal courses at the rail and head.
  for (let i = 0; i < 48; i++) {
    const y = 0.06 + i * 0.078
    const closed = i < 7 || i >= 42
    box(11.2, y, -0.133, 13.93, y + (closed ? 0.072 : 0.014), -0.091, closed ? 0x968f7e : 0x645d55)
    if (!closed) for (let j = 0; j < 10; j++) {
      const x = 11.26 + j * 0.273 + (i % 2) * 0.136
      face([[x, y, -0.1], [x + 0.014, y, -0.1], [x + 0.014, y + 0.078, -0.1], [x, y + 0.078, -0.1]], 0x645d55)
    }
  }
}

export function draw(batch, { ring }) {
  const f = rowFrame(batch, ring[0], ring[1], -0.68)
  const { face, box, length: w } = f
  shell(f)
  function masonry(l, y0, r, y1) {
    box(l, y0, -0.29, r, y1, 0, brick)
    for (let y = Math.max(0, Math.ceil(12 * y0)) / 12; y + 0.009 < y1; y += 1 / 12) {
      face([[l, y, 0.004], [r, y, 0.004], [r, y + 0.009, 0.004], [l, y + 0.009, 0.004]], 0xa76146)
      for (let x = l + 0.04 + (Math.round(12 * y) % 4) * 0.21; x < r - 0.012; x += 1.26) {
        face([[x, y, 0.005], [x + 0.009, y, 0.005], [x + 0.009, y + 0.077, 0.005],
          [x, y + 0.077, 0.005]], 0xb6795a)
      }
    }
  }
  let lower = 0, upper = 0
  for (const x of bays) {
    masonry(upper, 5.43, x - 0.65, 7.17)
    upper = x + 0.65
    sash(f, x, true, false)
    if (x === bays[3]) {
      masonry(lower, -1.6, 11.1, 3.96)
      entrance(f)
      lower = 14.03
    } else {
      masonry(lower, -1.6, x - 0.715, 3.96)
      masonry(x - 0.715, -1.6, x + 0.715, 1.31)
      lower = x + 0.715
      sash(f, x, false, x === bays[0])
    }
  }
  masonry(lower, -1.6, w, 3.96)
  masonry(upper, 5.43, w, 7.17)
  masonry(0, 3.96, w, 5.43)
  masonry(0, 7.17, w, 7.72)
  box(0, 5.285, -0.07, w, 5.385, 0.09, stone)
  box(0, 7.24, -0.06, w, 7.35, 0.13, wood)
  box(-0.05, 7.34, -0.04, w + 0.05, 7.56, 0.32, 0x594735)
  box(-0.07, 7.51, -0.04, w + 0.07, 7.58, 0.41, 0x98805b)
  box(20.58, -0.05, 0, 20.685, 7.42, 0.147, 0x554131)
  for (let i = 0; i < 15; i++) {
    const x = 0.48 + i * 1.71
    box(x - 0.135, 7.75, -0.12, x + 0.135, 7.81, 0, iron)
    box(x - 0.023, 7.74, -0.117, x + 0.023, 7.94, -0.066, iron)
  }
  for (const [l, r] of [[0.2, 10.48], [18.25, w - 0.1]]) {
    for (const y of [0.08, 1.03]) box(l, y, 0.72, r, y + 0.037, 0.76, iron)
    for (let x = l; x < r; x += 0.134) box(x, -0.05, 0.724, x + 0.021, 1.16, 0.75, iron)
    for (const x of [l, r]) box(x, 1.025, 0, x + 0.025, 1.063, 0.76, iron)
  }
}
