import earcut from 'earcut'
import { brickFace, rowFrame } from '../../row-frame.js'
import { panel } from '../../kit/panel.js'
import { dividedLight } from '../../kit/windows.js'
import { corniceBands } from '../../kit/cornice.js'
import { cappedSteps } from '../../kit/entrances.js'
import { roofCap } from '../../kit/roofs.js'

const brick = 0xb95643, brownstone = 0x927466, edge = 0xb19786, dark = 0x322a2a
const black = 0x25242a, cap = 0x514949, iron = 0x262429, glass = 0x667b83

// Roof breaks measured perpendicular to the frontage. Follow each party
// wall to its own rear corner rather than squaring off the skewed lot.
function shell(f) {
  const { face, length: w } = f
  const section = (d) => [
    [0.452595 * d / 21.272, -d],
    [w + 0.053246 * d / 21.059, -d],
  ]
  const front = section(0), ridge = section(10.033), drop = section(15.3)
  const rear = [[0.452595, -21.272], [7.74736, -21.059]]
  const foot = ([x, , z]) => [x, -0.65, z]
  function slope([a, b], [c, d], height) {
    const [l, r, u, v] = roofCap(f, [a, b, d, c], height, 0x736966)
    for (const [p, q] of [[l, v], [u, r]])
      face([foot(p), foot(q), q, p], 0x926454, 0, 0.83)
    return [l, r, u, v]
  }
  slope(front, ridge, (_, z) => 14.95112 - 0.180609 * z)
  const [, , a, b] = slope(ridge, drop, (_, z) => 17.78945 + 0.102299 * z)
  const [c, d, e, g] = slope(drop, rear, (_, z) => 12.68616 + 0.109669 * z)
  face([a, b, c, d], brick, 0, 0.83)
  face([foot(e), foot(g), g, e], brick, 0, 0.8)
}

function streetWall(f, openings) {
  const rect = ([l, y, r, h]) => [[l, y], [r, y], [r, h], [l, h]]
  const points = rect([0, 1.74, f.length, 14.95112])
  const holes = []
  for (const opening of openings) {
    const loop = rect(opening)
    holes.push(points.length)
    points.push(...loop)
    const back = opening[1] < 2 ? -0.38 : -0.14
    for (let i = 0; i < 4; i++) {
      const a = loop[i], b = loop[(i + 1) % 4]
      f.face([[...a, 0], [...b, 0], [...b, back], [...a, back]], dark)
    }
  }
  const ids = earcut(points.flat(), holes)
  for (let j = 0; j < ids.length; j += 3)
    f.face(ids.slice(j, j + 3).map(i => [...points[i], 0]), brick, brickFace)
  panel(f, 0, -0.65, f.length, 1.74, 0, brownstone)
  f.box(0, 1.74, 0, 4.47, 2, 0.05, brownstone)
}

function sash(f, [l, y, r, h], tier, unit) {
  const bottom = tier ? y : 2.93
  if (!tier) {
    panel(f, l, y, r, bottom, -0.09, black)
    panel(f, l + 0.09, y + 0.08, r - 0.09, bottom - 0.08, -0.07, 0x39353b)
  }
  const heavy = n => i => !i || i === n ? 0.062 : i * 2 === n ? 0.033 : 0.015
  const rows = tier === 2 ? 4 : tier === 1 ? 6 : 5
  dividedLight(f, l, bottom, r, h, -0.14, glass, {
    trim: black,
    bars: [
      { columns: tier ? 3 : 4, half: heavy(tier ? 3 : 4), z: -0.095 },
      { rows, half: heavy(rows), z: -0.08 },
    ],
  })
  f.box(l - 0.11, y - 0.12, -0.04, r + 0.11, y, 0.16, black)
  const top = tier === 1 ? 0.47 : 0.19
  corniceBands(f, l - 0.13, r + 0.13, h, [
    [h + top - 0.12, 0, 0.115, black],
    [h + top - 0.065, 0, 0.17, cap],
    [h + top, 0, 0.215, black],
  ])
  if (!unit) return
  const x = (l + r) / 2, base = tier ? y : h - 0.62
  f.box(x - 0.43, base, -0.06, x + 0.43, base + 0.53, 0.34, 0xb3aca0)
  panel(f, x - 0.34, base + 0.06, x + 0.34, base + 0.47, 0.35, 0x555355)
  for (let i = 1; i <= 5; i++) {
    const t = base + 0.065 * i + 0.04
    panel(f, x - 0.34, t, x + 0.34, t + 0.023, 0.36, 0xaaa69d)
  }
}

function entrance(f) {
  const { box, face } = f
  panel(f, 5, 1.76, 6.99, 5.33, -0.38, 0x382823)
  for (const x of [4.56, 6.99]) {
    box(x, 1.74, 0, x + 0.44, 5.33, 0.23, brownstone)
    box(x + 0.08, 1.74, 0.23, x + 0.36, 5.33, 0.27, edge)
  }
  corniceBands(f, 4.56, 7.43, 5.33, [
    [5.46, 0, 0.29, edge], [5.93, 0, 0.23, brownstone], [6.02, 0, 0.33, dark],
    [6.16, 0, 0.45, brownstone], [6.27, 0, 0.52, edge],
  ])
  box(4.47, -0.25, 0, 7.54, 1.76, 1.03, brownstone)
  const end = cappedSteps(f, {
    start: 1.03, height: 1.76, risers: 10, run: 0.25, bottom: -0.25,
    thickness: 0.06, nosing: 0.026,
    body: [4.59, 7.42, brownstone], tread: [4.53, 7.48, edge],
  })
  for (const x of [4.65, 7.36]) {
    box(x - 0.035, 2.62, 0, x + 0.035, 2.69, 1.03, iron)
    for (let i = 1; i < 5; i++)
      box(x - 0.02, 1.76, i / 5, x + 0.02, 2.62, i / 5 + 0.04, iron)
    for (let i = 0; i <= 9; i++) {
      const y = 1.76 - i * 0.176, z = 1.03 + i * 0.25
      box(x - 0.025, y - 0.1, z - 0.04, x + 0.025, y + 0.9, z, iron)
    }
    for (const side of [x - 0.034, x + 0.034])
      face([[side, 2.62, 1.03], [side, 2.69, 1.03], [side, 1.106, end], [side, 1.036, end]], iron)
    face([[x - 0.034, 2.69, 1.03], [x + 0.034, 2.69, 1.03],
      [x + 0.034, 1.106, end], [x - 0.034, 1.106, end]], iron)
  }
  for (const y of [0.18, 0.91]) box(0, y, 3.18, 4.65, y + 0.06, 3.24, iron)
  for (let i = 0; i < 31; i++) {
    const x = 0.05 + i * 0.15
    box(x, 0, 3.19, x + 0.035, 1.04, 3.23, iron)
  }
}

export function draw(batch, spec) {
  const f = rowFrame(batch, spec.ring[0], spec.ring[1], -0.68)
  shell(f)
  const tiers = [
    [[0.68, 2, 1.9, 5.45], [3.1, 2, 4.36, 5.45]],
    [[0.62, 7.12, 1.9, 9.48], [3.07, 7.12, 4.36, 9.48], [5.66, 7.12, 6.91, 9.48]],
    [[0.62, 11.02, 1.9, 13.1], [3.07, 11.02, 4.36, 13.1], [5.66, 11.02, 6.91, 13.1]],
  ]
  streetWall(f, [...tiers.flat(), [5, 1.76, 6.99, 5.33]])
  tiers.forEach((row, tier) => row.forEach((opening, i) =>
    sash(f, opening, tier, tier === 0 ? i === 1 : tier === 1 ? i < 2 : i === 0)))
  entrance(f)
  corniceBands(f, 0, f.length, 14.04, [
    [14.15, 0, 0.18, cap], [14.7, 0, 0.13, black], [14.79, 0, 0.39, cap],
    [14.88, 0, 0.44, black], [14.95, 0, 0.48, 0x625d59],
  ])
  for (let i = 0; i < 11; i++) {
    const x = 0.31 + i * 0.703
    f.box(x - 0.11, 14.44, 0.13, x + 0.11, 14.7, 0.37, cap)
    f.box(x - 0.12, 14.4, 0.13, x + 0.12, 14.48, 0.39, 0x867970)
  }
}
