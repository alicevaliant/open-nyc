import { TILE } from './geo.js'
import { rowFrame } from './row-frame.js'
import { wallPlan } from './facades.js'
import { lettering } from './lettering.js'

const unit = TILE / 4096, white = 0xf3f1ea, cream = 0xd3cec0, grey = 0x88857e
const brick = 0xcc6846, stone = 0x977365, lintel = 0xb89785, iron = 0x28252a

function panel({ face }, l, y, r, h, z, color, kind = 0) {
  face([[l, y, z], [r, y, z], [r, h, z], [l, h, z]], color, kind)
}

function front(m, ring, f, holes) {
  const [a, b] = ring, w = f.length, { box } = f
  const bond = wallPlan(w, 9, 1, w, 1, 1858, 'blank')
  const u = (b[0] - a[0]) * unit / w, v = (b[1] - a[1]) * unit / w
  function masonry(l, y, r, h, z = 0, light = 1) {
    const vertex = (x, t) => m.vertex(
      a[0] * unit + u * x - v * z, t - 0.68, a[1] * unit + v * x + u * z,
      brick, 2 + light, bond.code, x / 2.39,
    )
    m.quad(vertex(l, y), vertex(r, y), vertex(r, h), vertex(l, h))
  }
  const levels = new Set([8.94, ...holes.flatMap(([, y, , h]) => [y, h])])
  let y = -0.55
  for (const h of [...levels].sort((a, b) => a - b)) {
    const ends = [0, w]
    for (const [l, s, r, t] of holes) if (s <= y && h <= t) ends.push(l, r)
    ends.sort((a, b) => a - b)
    for (let i = 0; i < ends.length; i += 2) masonry(ends[i], y, ends[i + 1], h)
    y = h
  }
  box(0, 2.05, 0, w, 2.28, 0.192, stone)
  for (const x of [0.48, 4.35, 8.18, 12.05]) {
    box(x - 0.43, 2.28, 0, x + 0.43, 7.49, 0.115, 0x9e4736)
    masonry(x - 0.431, 2.28, x + 0.431, 7.49, 0.124, 1.04)
    panel(f, x + 0.43, 2.28, Math.min(x + 0.493, w), 7.49, 0.009, 0x904534)
    panel(f, x - 0.43, 7.42, x + 0.43, 7.49, 0.132, 0x743829)
    box(x - 0.44, 7.49, 0, x + 0.44, 7.68, 0.155, stone)
    box(x - 0.477, 7.68, 0, x + 0.477, 7.76, 0.211, grey)
    box(x - 0.514, 7.76, 0, x + 0.514, 7.823, 0.26, lintel)
  }
  box(0, 7.82, 0, w, 8.35, 0.082, 0x843f30)
  masonry(0, 7.865, w, 8.35, 0.093)
  panel(f, 0, 7.776, w, 7.82, 0.086, 0x703728)
  return bond.code
}

function reveal({ face }, [l, y, r, h], z) {
  const points = [[l, y], [r, y], [r, h], [l, h]]
  points.forEach((a, i) => {
    const b = points[(i + 1) % 4]
    face([[...a, 0], [...b, 0], [...b, z], [...a, z]], stone, 0, [1, 0.84, 0.54, 0.72][i])
  })
}

function light(f, hole, columns, rows, shade = false) {
  const [l, y, r, h] = hole, { box } = f
  reveal(f, hole, -0.23)
  panel(f, l, y, r, h, -0.23, shade ? 0xb7bcb3 : 0x35474d, shade ? 0 : 9.375)
  for (const x of [l, r - 0.081]) box(x, y, -0.23, x + 0.081, h, -0.049, white)
  for (const t of [y, h - 0.075]) box(l, t, -0.23, r, t + 0.075, -0.043, white)
  for (let i = 1; i < columns; i++) {
    const x = l + 0.081 + (r - l - 0.162) * i / columns
    box(x - 0.013, y + 0.075, -0.223, x + 0.013, h - 0.075, -0.16, white)
  }
  for (let j = 1; j < rows; j++) {
    const t = y + 0.075 + (h - y - 0.15) * j / rows
    const s = j === rows / 2 ? 0.035 : 0.012
    box(l + 0.08, t - s, -0.226, r - 0.08, t + s, -0.143, white)
  }
  if (rows === 3) {
    box(l - 0.078, h, -0.03, r + 0.078, h + 0.2, 0.078, stone)
    return
  }
  box(l - 0.1, y - 0.135, 0, r + 0.1, y, 0.115, lintel)
  // A second, shallower set of bars stands in front of the glazing grid.
  const color = rows === 8 ? cream : iron
  for (let i = 1; i <= 4; i++) {
    const x = l + i * (r - l) / 5
    box(x - 0.015, y, -0.04, x + 0.015, h, 0.022, color)
  }
  for (const t of [y + 0.31, h - 0.31]) box(l, t, -0.021, r, t + 0.024, 0.037, color)
}

function plaque(f, x, text) {
  f.box(x - 0.606, 5.89, -0.03, x + 0.606, 6.42, 0.045, white)
  for (const y of [5.89, 6.355]) f.box(x - 0.63, y, 0.04, x + 0.63, y + 0.065, 0.097, cream)
  panel(f, x - 0.504, 6.07, x + 0.504, 6.24, 0.062, 0x554537)
  lettering(f, text, x, 6.096, 0.073, 0.965, 0.119, white, 1, 0)
}

function entrance(f, hole, tablet) {
  const [l, y, r, h] = hole, { box, face } = f, x = (l + r) / 2
  reveal(f, hole, -0.16)
  panel(f, l, y, r, h, -0.16, grey)
  box(l - 0.17, h, 0, r + 0.17, h + 0.415, 0.147, lintel)
  for (const a of [l, x]) {
    box(a + 0.012, y, -0.16, a + 1.038, h, -0.12, white)
    for (const b of [a + 0.109, a + 0.563]) {
      for (const [s, t] of [[2.54, 3.17], [3.35, 4.57], [4.83, 5.51]]) {
        panel(f, b, s, b + 0.338, t, -0.113, 0xe6e4df)
        for (const c of [b, b + 0.31]) box(c, s, -0.117, c + 0.028, t, -0.083, cream)
        box(b, t - 0.042, -0.116, b + 0.338, t, -0.073, grey)
        box(b, s, -0.116, b + 0.338, s + 0.041, -0.062, white)
      }
    }
  }
  panel(f, l, 4.72, r, 4.754, -0.09, grey)
  for (const a of [x - 0.069, x + 0.025]) box(a, 4.63, -0.12, a + 0.044, 4.72, -0.045, iron)
  // A circular relief, not a reproduction of the insignia.
  reveal(f, tablet, -0.078)
  panel(f, ...tablet, -0.078, 0x9d5742)
  const point = (i, r, z) => [x + r * Math.cos(i * Math.PI / 16), 6.96 + r * Math.sin(i * Math.PI / 16), z]
  for (let i = 0; i < 32; i++) {
    face([[x, 6.96, -0.031], point(i, 0.342, -0.031), point(i+1, 0.342, -0.031)], white)
    face([point(i, 0.342, -0.031), point(i+1, 0.342, -0.031),
      point(i+1, 0.383, -0.012), point(i, 0.383, -0.012)], grey)
  }
}

function steps({ box, face }) {
  for (let i = 0; i < 12; i++) {
    const z = 0.55 + i * 0.3, y = 2.28 - i * 0.19
    box(4.87, -0.34, i ? z - 0.3 : 0, 7.69, y, z, 0x51453d)
    box(4.86, y - 0.041, z - 0.28, 7.7, y, z + 0.044, grey)
    for (const x of [4.91, 7.65]) {
      box(x - 0.019, y, z - 0.028, x + 0.019, y + 0.85, z + 0.011, iron)
      box(x - 0.014, y, z - 0.174, x + 0.014, y + 0.924, z - 0.14, iron)
    }
  }
  for (const x of [4.91, 7.65]) {
    box(x - 0.031, 3.1, 0, x + 0.031, 3.167, 0.56, iron)
    box(x - 0.035, 0.19, 3.82, x + 0.035, 1.072, 3.89, iron)
    const slope = (y, z) => [[-0.032, 0], [0.032, 0], [0.032, 0.068], [-0.032, 0.068]]
      .map(([s, t]) => [x + s, y + t, z])
    const a = slope(3.1, 0.55), b = slope(1.01, 3.85)
    for (let i = 0; i < 4; i++) {
      const j = (i + 1) % 4
      face([a[i], b[i], b[j], a[j]], iron)
    }
  }
  for (const h of [0.22, 1.08]) box(0.03, h, 3.48, 4.87, h + 0.04, 3.53, iron)
  for (let i = 0; i < 32; i++) {
    const x = 0.056 + i * 0.154
    box(x - 0.013, -0.33, 3.49, x + 0.013, 1.24, 3.52, iron)
    face([[x - 0.032, 1.24, 3.52], [x + 0.032, 1.24, 3.52], [x, 1.345, 3.52]], iron)
  }
}

function pediment({ face, box, length: w }, [l, peak, r]) {
  // Follow the actual roof pitch; mitre the raking profiles on the ridge line.
  for (const [a, b] of [[l, peak], [peak, r]]) {
    const slope = (b[1] - a[1]) / (b[0] - a[0])
    const start = a === peak ? a[0] : -0.5, end = b === peak ? b[0] : w + 0.5
    const line = (offset, z) => [start, end].map((x) => {
      const h = a[1] + slope * (x - a[0]) - offset
      return h < 8.93 ? [x + (8.93 - h) / slope, 8.93, z] : [x, h, z]
    })
    let edge = line(0, 0)
    for (const [h, z, color] of [
      [0, 0.42, grey], [0.065, 0.42, grey], [0.09, 0.4, white], [0.29, 0.4, white],
      [0.32, 0.34, grey], [0.41, 0.26, cream], [0.48, 0.26, white], [0.54, 0.29, white],
      [0.58, 0.16, grey], [0.73, 0.16, cream], [0.9, 0.09, cream], [0.9, 0, grey],
    ]) {
      const next = line(h, z)
      face([edge[0], edge[1], next[1], next[0]], color)
      edge = next
    }
  }
  for (const [y, h, z, lip, color] of [
    [8.316, 8.45, 0.14, 0.06, cream], [8.45, 8.51, 0.18, 0.1, grey],
    [8.51, 8.675, 0.24, 0.18, cream], [8.675, 8.76, 0.38, 0.28, white],
    [8.76, 8.86, 0.31, 0.3, grey], [8.86, 8.96, 0.46, 0.38, white],
  ]) box(-lip, y, 0, w + lip, h, z, color)
}

function roof(m, f, ring, fit, bond) {
  const { face, length: w } = f, [a, b] = ring
  const u = (b[0] - a[0]) * unit / w, v = (b[1] - a[1]) * unit / w
  const [, , [rx, rd], [lx, ld]] = ring.map(([x, z]) => [
    (u * (x - a[0]) + v * (z - a[1])) * unit,
    (v * (x - a[0]) - u * (z - a[1])) * unit,
  ])
  const { ridge, drift, peak, rise, leftSlope, rightSlope, cap } = fit
  const seam = (d) => ridge + drift * d
  const skew = (rd - ld) / (rx - lx)
  const back = (ld + (ridge - lx) * skew) / (1 - drift * skew)
  function section(dl, dm, dr, lift) {
    function point(x, d, slope) {
      return [x, peak + rise * d + (x - seam(d)) * slope + lift, -d]
    }
    return [point(lx * dl / ld, dl, leftSlope), point(seam(dm), dm, 0),
      point(w + (rx - w) * dr / rd, dr, rightSlope)]
  }
  const base = ([x, , z], y = -0.55) => [x, y, z]
  const start = section(0, 0, 0, cap), end = section(ld, back, rd, 0)
  // The first two metres stand slightly proud of the main roof.
  let row = start
  for (const next of [section(2.2, 2.2, 2.2, 0), end]) {
    for (let i = 0; i < 2; i++) face([row[i], row[i+1], next[i+1], next[i]], 0x726965, 5)
    for (const i of [0, 2]) face([base(row[i]), base(next[i]), next[i], row[i]], 0x9f5442)
    row = next
  }
  for (let i = 0; i < 2; i++) {
    face([base(end[i]), base(end[i+1]), end[i+1], end[i]], 0x954937)
    const vertex = ([x, y]) => m.vertex(a[0] * unit + u * x, y - 0.68, a[1] * unit + v * x,
      brick, 3, bond, x / 2.39)
    m.quad(vertex(base(start[i], 8.94)), vertex(base(start[i+1], 8.94)),
      vertex(start[i+1]), vertex(start[i]))
  }
  pediment(f, start)
}

export function draw(m, { ring, fit, front: { openings } }) {
  const f = rowFrame(m, ring[0], ring[1], -0.68)
  const [left, door, right, upperLeft, upperRight, tablet, low] = openings
  const bond = front(m, ring, f, openings)
  light(f, left, 5, 8)
  light(f, right, 5, 8)
  light(f, upperLeft, 4, 3, true)
  light(f, upperRight, 4, 3)
  light(f, low, 4, 4)
  f.box(1.51, 1.59, 0, 3.28, 1.813, 0.101, stone)
  plaque(f, 2.395, 'WEST 44TH ST')
  plaque(f, 10.135, 'U.P.CHURCH')
  entrance(f, door, tablet)
  steps(f)
  roof(m, f, ring, fit, bond)
}
