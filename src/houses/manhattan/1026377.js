import { TILE } from '../../geo.js'
import { rowFrame } from '../../row-frame.js'
import { cappedSteps } from '../../kit/entrances.js'
import { sweptRail } from '../../kit/profiles.js'
import { sashFrame } from '../../kit/sash.js'
import { dividedLight } from '../../kit/windows.js'
import { roundel } from '../../kit/roundels.js'
import { panel } from '../../kit/panel.js'
import { wallPlan } from '../../facades.js'
import { lettering } from '../../lettering.js'

const unit = TILE / 4096, white = 0xf3f1ea, cream = 0xd3cec0, grey = 0x88857e
const brick = 0xcc6846, stone = 0x977365, lintel = 0xb89785, iron = 0x28252a

function front(m, ring, f, holes) {
  const [a, b] = ring, w = f.length, { face } = f
  const bond = wallPlan(w, 9, 1, w, 1, 1858, 'blank')
  const u = (b[0] - a[0]) * unit / w, v = (b[1] - a[1]) * unit / w
  function masonry(l, y, r, h, z = 0, light = 1) {
    const vertex = (x, t) => m.vertex(
      a[0] * unit + u * x - v * z, t - 0.68, a[1] * unit + v * x + u * z,
      brick, 2 + light, bond.code, x / 2.39,
    )
    m.quad(vertex(l, y), vertex(r, y), vertex(r, h), vertex(l, h))
  }
  const shafts = [0.48, 4.35, 8.18, 12.05]
  const cuts = [...holes, ...shafts.map(x => [x - 0.472, 2.28, x + 0.49, 7.49])]
  const levels = new Set([7.776, ...cuts.flatMap(([, y, , h]) => [y, h])])
  let y = -0.55
  for (const h of [...levels].sort((a, b) => a - b)) {
    const ends = [0, w]
    for (const [l, s, r, t] of cuts) if (s <= y && h <= t) ends.push(l, r)
    ends.sort((a, b) => a - b)
    for (let i = 0; i < ends.length; i += 2) masonry(ends[i], y, ends[i + 1], h)
    y = h
  }
  for (const x of shafts) {
    const l = x - 0.43, r = x + 0.43
    // Narrow shaded arrises where the brickwork turns out from the wall.
    masonry(x - 0.472, 2.28, l, 7.49, 0, 0.73)
    masonry(r, 2.28, x + 0.49, 7.49, 0, 0.6)
    masonry(l, 2.28, r, 7.42, 0.124, 1.08)
    masonry(l, 7.42, r, 7.49, 0.124, 0.63)
    for (const edge of [l, r]) {
      face([[edge, 2.28, 0], [edge, 2.28, 0.124], [edge, 7.49, 0.124], [edge, 7.49, 0]],
        0x9e4736, 0, edge === l ? 0.84 : 0.62)
    }
    capital(f, x)
  }
  // The continuous brick frieze shades the gaps between the four caps.
  masonry(0, 7.776, w, 7.89, 0, 0.52)
  face([[0, 7.89, 0], [w, 7.89, 0], [w, 7.89, 0.093], [0, 7.89, 0.093]], 0x703728)
  masonry(0, 7.89, w, 8.316, 0.093)
  for (const x of [0, w]) {
    face([[x, 7.89, 0], [x, 7.89, 0.093], [x, 8.316, 0.093], [x, 8.316, 0]], stone)
  }
  masonry(0, 8.316, w, 8.94)
  return bond.code
}

// The flat neck flares out on three sides to the dark underside of a pale lip.
function capital({ face, length }, x) {
  const section = (y, half, z) => {
    const l = Math.max(0, x - half), r = Math.min(length, x + half)
    return [[l, y, 0], [l, y, z], [r, y, z], [r, y, 0]]
  }
  let a = section(7.49, 0.43, 0.124)
  for (const [y, half, z, color] of [
    [7.505, 0.448, 0.16, 0x533b32], [7.68, 0.448, 0.16, lintel],
    [7.705, 0.468, 0.188, stone], [7.73, 0.468, 0.188, cream],
    [7.79, 0.514, 0.26, 0x5a4942], [7.835, 0.534, 0.287, stone],
    [7.89, 0.534, 0.287, cream],
  ]) {
    const b = section(y, half, z)
    for (let i = 0; i < 3; i++) face([a[i], a[i + 1], b[i + 1], b[i]], color, 0, [0.78, 1, 0.64][i])
    a = b
  }
  face([[a[0][0], 7.89, 0.093], a[1], a[2], [a[3][0], 7.89, 0.093]], cream)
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
  const color = cream
  for (let i = 1; i <= 4; i++) {
    const x = l + i * (r - l) / 5
    box(x - 0.015, y, -0.04, x + 0.015, h, 0.022, color)
  }
  // Three pale straps cross the grille and end at dark wall fixings.
  for (const t of [3.75, 4.69, 5.64]) {
    box(l - 0.045, t - 0.014, 0.008, r + 0.045, t + 0.014, 0.044, cream)
    for (const a of [l - 0.03, r + 0.03]) box(a - 0.021, t - 0.025, 0, a + 0.021, t + 0.025, 0.063, grey)
  }
}

function basement(f, hole) {
  const [l, y, r, h] = hole, x = (l + r) / 2
  reveal(f, hole, -0.23)
  // Two small lights behind the fence, separated by a broad white stile.
  for (const [a, b] of [[l, x - 0.08], [x + 0.08, r]]) {
    dividedLight(f, a, y, b, h, -0.23, 0x35474d, {
      trim: white, edges: false, bars: [
        { columns: 3, z: -0.16, half: 0.015 },
        { rows: 3, z: -0.138, half: 0.017 },
      ],
    })
  }
  sashFrame(f, ...hole, {
    stiles: [0.081, -0.23, -0.049, white], rails: [0.075, -0.23, -0.043, white], at: [y, h - 0.075],
  })
  f.box(x - 0.08, y, -0.23, x + 0.08, h, -0.03, white)
  f.box(l - 0.1, y - 0.135, 0, r + 0.1, y, 0.115, lintel)
}

function plaque(f, x, text) {
  f.box(x - 0.606, 5.89, -0.03, x + 0.606, 6.42, 0.045, white)
  for (const y of [5.89, 6.355]) f.box(x - 0.63, y, 0.04, x + 0.63, y + 0.065, 0.097, cream)
  panel(f, x - 0.504, 6.07, x + 0.504, 6.24, 0.062, 0x554537)
  lettering(f, text, x, 6.096, 0.073, 0.965, 0.119, white, 1, 0)
}

// A raised lip turns back into each field. Mitre all four sides so the
// broad head shadow and pale lower bevel meet the narrow side returns.
function doorPanel(f, l, y, r, h) {
  const rim = (d, z) => [[l + d, y + d, z], [r - d, y + d, z],
    [r - d, h - d, z], [l + d, h - d, z]]
  let a = rim(0, -0.094)
  for (const [inset, z, light] of [
    [0, -0.073, [0.58, 0.76, 1, 0.84]],
    [0.018, -0.073, [1, 0.96, 0.93, 0.94]],
    [0.048, -0.113, [1.04, 0.86, 0.59, 0.81]],
  ]) {
    const b = rim(inset, z)
    for (let i = 0; i < 4; i++) {
      const j = (i + 1) % 4
      f.face([a[i], a[j], b[j], b[i]], white, 0, light[i])
    }
    a = b
  }
  f.face(a, 0xe5e4df)
}

function doorLeaf(f, l, y, r, h) {
  const flat = (a, s, b, t) => panel(f, a, s, b, t, -0.094, white)
  const mid = (l + r) / 2
  let bottom = y
  for (const [s, t] of [[2.51, 3.115], [3.33, 4.57], [4.83, 5.53]]) {
    flat(l, bottom, r, s)
    flat(l, s, l + 0.118, t)
    doorPanel(f, l + 0.118, s, mid - 0.057, t)
    flat(mid - 0.057, s, mid + 0.057, t)
    doorPanel(f, mid + 0.057, s, r - 0.118, t)
    flat(r - 0.118, s, r, t)
    bottom = t
  }
  flat(l, bottom, r, h)
}

function entrance(f, hole, tablet) {
  const [l, y, r, h] = hole, { box, face } = f, x = (l + r) / 2
  reveal(f, hole, -0.16)
  panel(f, l, y, r, h, -0.16, grey)
  box(l - 0.17, h, 0, r + 0.17, h + 0.415, 0.147, lintel)
  doorLeaf(f, l, y, x - 0.012, h)
  doorLeaf(f, x + 0.012, y, r, h)
  for (const a of [l, r - 0.036]) {
    box(a, y, -0.135, a + 0.036, h, -0.065, cream)
    for (const t of [2.53, 3.46, 4.37]) box(a, t, -0.065, a + 0.036, t + 0.14, -0.037, grey)
  }
  box(l, 4.72, -0.094, r, 4.76, -0.04, white)
  panel(f, l, 4.682, r, 4.72, -0.089, grey)
  for (const a of [x - 0.061, x + 0.024]) box(a, 4.63, -0.094, a + 0.037, 4.72, -0.045, iron)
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

function steps(f) {
  const { box } = f
  // Break the projecting belt at the landing. Each lighter nosing caps,
  // rather than overlaps, the top of its dark riser.
  box(0, 2.05, 0, 4.86, 2.28, 0.192, stone)
  box(7.7, 2.05, 0, f.length, 2.28, 0.192, stone)
  box(4.87, -0.34, 0, 7.69, 2.22, 0.55, 0x423c35)
  box(4.86, 2.22, 0, 7.7, 2.28, 0.594, lintel)
  const foot = cappedSteps(f, {
    start: 0.55, height: 2.28, risers: 12, run: 0.3, bottom: -0.34, thickness: 0.06,
    nosing: 0.044, body: [4.87, 7.69, 0x423c35], tread: [4.86, 7.7, 0x9f9983],
  })
  for (const x of [4.91, 7.65]) {
    const underside = sweptRail(f, x, {
      path: [[0, 3.1], [0.55, 3.1], [foot, 1.01]],
      section: [[-0.032, 0, iron], [0.032, 0, iron], [0.032, 0.068, 0x433e3e], [-0.032, 0.068, iron]],
    })
    function upright(z, y, half) {
      box(x - half, y, z - half, x + half, underside(z) + 0.025, z + half, iron)
    }
    for (const z of [0.06, 0.18, 0.3, 0.42]) upright(z, 2.28, 0.016)
    upright(0.55, 2.28, 0.034)
    for (let i = 1; i <= 11; i++) {
      const z = 0.55 + i * 0.3, y = 2.28 - i * 0.19
      upright(z - 0.15, y, 0.016)
      upright(z, y, i === 11 ? 0.035 : 0.019)
    }
  }
  fence(f)
}

function fence(f) {
  const { box, face } = f
  function point(x, y, half, top) {
    const base = [[x - half, y, 3.505 - half], [x + half, y, 3.505 - half],
      [x + half, y, 3.505 + half], [x - half, y, 3.505 + half]]
    for (let i = 0; i < 4; i++) face([base[i], base[(i + 1) % 4], [x, top, 3.505]], iron)
  }
  for (const h of [0.22, 1.08]) box(0.03, h, 3.48, 4.87, h + 0.04, 3.53, iron)
  for (let i = 0; i < 32; i++) {
    const x = 0.056 + i * 0.154
    box(x - 0.013, -0.33, 3.49, x + 0.013, 1.24, 3.52, iron)
    point(x, 1.24, 0.016, 1.345)
    if (i === 31) break
    // Short points between the long ones; paired bows beneath the rail.
    point(x + 0.077, 1.12, 0.014, 1.2)
    for (const offset of [0.04, 0.114]) {
      roundel(f, { x: x + offset, y: 1.085, segments: 8, scaleX: 0.61 }, ({ band }, j) => {
        if (j < 4) return
        band(0.071, 3.516, 0.054, 3.516, iron)
        band(0.054, 3.516, 0.054, 3.494, iron)
        band(0.054, 3.494, 0.071, 3.494, iron)
        band(0.071, 3.494, 0.071, 3.516, iron)
      })
    }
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
  basement(f, low)
  f.box(1.51, 1.59, 0, 3.28, 1.813, 0.101, stone)
  plaque(f, 2.395, 'WEST 44TH ST')
  plaque(f, 10.135, 'U.P.CHURCH')
  entrance(f, door, tablet)
  steps(f)
  roof(m, f, ring, fit, bond)
}
