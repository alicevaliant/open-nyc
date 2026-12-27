import { Batch } from './tiles.js'
import { rad, clamp } from './geo.js'
import { indexSurface } from './surfaces.js'
import plan from './little.json' with { type: 'json' }

// Pier 55. Grid metres east and downtown of Harbor 14-4823-6158 POI 8333355292.
// Pier ring 8333355292, bridges 11692347962/72, walks 2778857620 and 9754595880.
// Approximate the three hills; keep the approaches single-level for stride.
const c = Math.cos(29 * rad),
  s = Math.sin(29 * rad)
const east = (u, v) => -566 + c * u - s * v
const south = (u, v) => -3123 + s * u + c * v
export function littleClearing(x, z) {
  if (x < -640 || x > -445 || z < -3200 || z > -3045) return false
  const u = c * (x + 566) + s * (z + 3123),
    v = c * (z + 3123) - s * (x + 566)
  return (
    (Math.abs(u) < 51 && Math.abs(v) < 51) ||
    (u > 48 && u < 113 && Math.abs(v - 17.3) < 5) ||
    (u > 3 && u < 89 && Math.abs(v + 72.8) < 5) ||
    (v > -73 && v < -48 && Math.abs(u - 8.2) < 5)
  )
}
const cream = 0xfff8e8,
  steel = 0x354643,
  wood = 0xb2683d,
  paving = 0xe2ceae
const unit = (t) => clamp(t, 0, 1)
const mix = (a, b, t) => a + (b - a) * t
const lift = ([x, z, y], h) => [x, z, y + h]
const base = 4.8
function grade(x, z) {
  const hill = (u, v, r) => unit(1 - (Math.hypot(x - u, z - v) - 4) / r)
  const d = Math.hypot(x + 41, z + 17)
  const amph = Math.min(unit((d - 10) / 13), unit((35 - d) / 12)) * unit((1 - z) / 7)
  return (
    base +
    Math.max(
      13.2 * hill(-46, 46, 55),
      8 * hill(-46, -46, 25),
      3.95 * amph,
      4 * hill(46, 1, 13) * unit((12 - z) / 7),
      4.8 * hill(46, 33, 19) * unit((z - 23) / 9),
      1.3 * hill(3, 6, 12),
    )
  )
}

export function little() {
  const m = new Batch()
  let seed = 55
  const rand = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
  const pick = (a) => a[Math.floor(rand() * a.length)]
  function face(points, color, light = 1, kind = 0) {
    const ids = points.map(([x, z, y]) => m.vertex(east(x, z), y, south(x, z), color, light, kind))
    for (let i = 2; i < ids.length; i++) m.indices.push(ids[0], ids[i - 1], ids[i])
  }
  function sides(lo, hi, color, kind = 0) {
    for (let i = 0; i < lo.length; i++) {
      const j = (i + 1) % lo.length
      face(
        [lo[i], lo[j], hi[j], hi[i]],
        color,
        0.82 + 0.15 * Math.sin((2 * Math.PI * i) / lo.length),
        kind,
      )
    }
  }
  function box([x, z, h], w, d, height, color, kind = 0) {
    const ring = (y) => [
      [x - w / 2, z - d / 2, y],
      [x + w / 2, z - d / 2, y],
      [x + w / 2, z + d / 2, y],
      [x - w / 2, z + d / 2, y],
    ]
    const top = ring(h + height)
    sides(ring(h), top, color, kind)
    face(top, color, 1.03, kind)
  }
  // Shared wavy lip vertices make the concrete petals interlock without
  // openings in the earth above. A short flare breaks into a broad bowl.
  const edge = (i, j) => {
    const x = ((i - 12) * 49) / 12 + (j % 2 ? 0.8 * Math.cos(i * 0.91 + j * 2.1) : 0)
    const z = ((j - 11) * 49) / 11 + (i % 2 ? 0.96 * Math.sin(i * 1.7 + j * 0.83) : 0)
    return [x, z, grade(x, z)]
  }
  const border = []
  for (let i = 0; i < 24; i += 2)
    for (let j = 0; j < 22; j += 2) {
      const [x, z, h] = edge(i + 1, j + 1)
      const rim = [
        [0, 0],
        [1, 0],
        [2, 0],
        [2, 1],
        [2, 2],
        [1, 2],
        [0, 2],
        [0, 1],
      ].map(([a, b]) => edge(i + a, j + b))
      const stem = (r, y) =>
        rim.map(([u, v]) => {
          const k = r / Math.hypot(u - x, v - z)
          return [mix(x, u, k), mix(z, v, k), y]
        })
      const foot = stem(0.58, Math.max(0.35, h - 5.3))
      const neck = stem(1.35, h - 3.05)
      const lip = rim.map((p) => lift(p, -0.58))
      sides(stem(0.58, -1.5), foot, 0xc8c5bd)
      sides(foot, neck, 0xe4ded2)
      sides(neck, lip, cream)
      for (let k = 0; k < 8; k++) {
        const a = rim[k],
          b = rim[(k + 1) % 8]
        face([a, b, [x, z, h]], 0x91b653, 0.96 + 0.07 * rand(), 8)
        if (k < 2 ? j === 0 : k < 4 ? i === 22 : k < 6 ? j === 20 : i === 0) {
          face([a, b, lift(b, -0.58), lift(a, -0.58)], cream)
          if (
            !(i === 22 && k >= 2 && k < 4 && Math.abs((a[1] + b[1]) / 2 - 17.3) < 5) &&
            !(j === 0 && k < 2 && Math.abs((a[0] + b[0]) / 2 - 8.2) < 5)
          )
            border.push([a, b])
        }
      }
    }
  const surface = indexSurface(m.pos, m.indices.slice())
  const at = (x, z, h = 0) => [x, z, surface(east(x, z), south(x, z), grade(x, z) - 0.9) + h]

  function picket(a, b) {
    box(a, 0.09, 0.09, 1.17, steel)
    for (const h of [0.26, 0.57, 0.86, 1.11]) {
      const top = h + (h > 1 ? 0.085 : 0.034)
      face([lift(a, h), lift(b, h), lift(b, top), lift(a, top)], h > 1 ? wood : steel)
    }
    const [x, z, y] = a,
      [u, v, t] = b,
      r = 0.055 / Math.hypot(u - x, v - z)
    const dx = (v - z) * r,
      dz = (x - u) * r
    face(
      [
        [x + dx, z + dz, y + 1.195],
        [x - dx, z - dz, y + 1.195],
        [u - dx, v - dz, t + 1.195],
        [u + dx, v + dz, t + 1.195],
      ],
      wood,
    )
  }
  for (const [a, b] of border) picket(a, b)
  // Water is at zero here; do not descend below it until the headwalls.
  // North Bridge has a square turning deck. Leave its inside corner open.
  const lamps = []
  function bridge(start, end, axis, level, turn = false) {
    const p = (s, w) => (turn ? [axis + w, s, level(s)] : [s, axis + w, level(s)])
    const steps = Math.ceil((end - start) / 3)
    for (let i = 0; i < steps; i++) {
      const t = mix(start, end, i / steps),
        u = mix(start, end, (i + 1) / steps)
      face([p(t, -4), p(u, -4), p(u, 4), p(t, 4)], i % 2 ? 0xd2c4b5 : 0xd7c9b9, 1, -2)
      face(
        [p(t - 0.04, -4), p(t - 0.04, 4), p(t + 0.04, 4), p(t + 0.04, -4)].map((q) => lift(q, 0.01)),
        0x978b7a,
      )
      for (const side of [-1, 1]) {
        const a = p(t, side * 4),
          b = p(u, side * 4)
        face([a, b, lift(b, -0.65), lift(a, -0.65)], 0x586366)
        picket(a, b)
        if (i % 5 === 2 && t < end - 4) {
          const [x, z, h] = p(t, side * 2.4)
          if (h > 1) box([x, z, -1.2], 0.9, 0.9, h + 1.1, 0xb3b1a9)
          lamps.push(p(t, side * 3.68))
        }
      }
    }
  }
  const deck = base + 0.09
  const southRamp = (s) => mix(deck, 2.64, (s - 47) / 32)
  bridge(47, 107.6, 17.3, southRamp)
  bridge(107.6, 114, 17.3, (s) => mix(southRamp(107.6), -0.88, (s - 107.6) / 6.4))
  bridge(12.2, 81.7, -72.8, (s) => mix(deck, 0.56, (s - 12.2) / 69.5))
  bridge(81.7, 88, -72.8, (s) => mix(0.56, -0.88, (s - 81.7) / 6.3))
  bridge(-68.8, -47, 8.2, () => deck, true)
  const corner = [
    [4.2, -68.8, deck],
    [4.2, -76.8, deck],
    [12.2, -76.8, deck],
    [12.2, -68.8, deck],
  ]
  face(corner, 0xd2c4b5, 1, -2)
  for (let i = 0; i < 2; i++) {
    const a = corner[i],
      b = corner[i + 1]
    face([a, b, lift(b, -0.65), lift(a, -0.65)], 0x586366)
    picket(a, b)
  }
  for (const x of [6, 10.4]) box([x, -75, -1.2], 0.9, 0.9, 6, 0xc7c2b7)

  // A few surviving weathered piles beside the south approach.
  for (let i = 0; i < 12; i++)
    for (const z of [25, 31]) {
      const h = 0.41 + 0.22 * Math.cos(i + z),
        x = 55 + 3.3 * i
      box([x, z, -0.18], 0.48, 0.48, h + 0.18, 0x574635)
      box([x, z, h], 0.5, 0.5, 0.08, 0x998773)
    }
  const segments = []
  function path(line, w, h) {
    for (let i = 1; i < line.length; i++) {
      const [x, z] = line[i - 1],
        [u, v] = line[i]
      const len = Math.hypot(u - x, v - z),
        dx = (u - x) / len,
        dz = (v - z) / len
      segments.push([x, z, len, dx, dz, w / 2])
      const n = Math.ceil(len / 1.25)
      let prev
      for (let j = 0; j <= n; j++) {
        const d = mix(-0.48, len + 0.48, j / n)
        const row = [-w / 2, 0, w / 2].map((k) => at(x + dx * d - dz * k, z + dz * d + dx * k, h))
        if (prev)
          for (let a = 0; a < 2; a++) face([prev[a], prev[a + 1], row[a + 1], row[a]], paving, 1, -2)
        prev = row
      }
    }
  }
  path(plan.main, 6.4, 0.086)
  for (const [i, line] of plan.trails.entries()) path(line, 2.45, 0.098 + 0.003 * i)
  const nearWalk = (x, z, r) =>
    segments.some(([u, v, l, dx, dz, w]) => {
      const d = clamp((x - u) * dx + (z - v) * dz, 0, l)
      return (x - u - dx * d) ** 2 + (z - v - dz * d) ** 2 < (w + r) ** 2
    })

  // The Amph: fan of cedar benches and three stone aisles looking west.
  // A broad, level apron around the stage connects to the center stairs.
  const fan = (r, i, h) => [-41 + r * Math.cos(i * 6 * rad), -17 + r * Math.sin(i * 6 * rad), h]
  box([-41, -17, 4.76], 14.2, 13.3, 0.29, 0x96593b)
  for (let i = -12; i <= 12; i++)
    box([-41 + i * 0.55, -17, 5.05], 0.53, 13, 0.04, i % 2 ? 0xcf905f : 0xc68658)
  for (let i = -11; i < 11; i++) {
    const arc = (r, h) => [fan(r, i, h), fan(r, i + 1, h)]
    const band = (a, b, h, k, color) => face([...arc(a, h), ...arc(b, k).reverse()], color)
    band(0.4, 7, 5.02, 5.02, 0xb67850)
    for (let row = 0; row < 14; row++) {
      const r = 7 + row,
        h = 5.22 + row * 0.275
      band(r, r, h - 0.3, h, 0x907664)
      band(r, r + 1, h, h, 0xc8ae91)
      if (i === -1 || i === 0 || i === 7 || i === -8) continue
      band(r + 0.56, r + 0.56, h, h + 0.425, 0x925134)
      band(r + 0.56, r + 0.96, h + 0.425, h + 0.425, row % 2 ? 0xcd854d : 0xd99559)
      band(r + 0.96, r + 0.96, h + 0.425, h, 0x824531)
      for (const k of [i, i + 1])
        if ([-11, -8, -7, -1, 1, 7, 8, 11].includes(k))
          face(
            [
              fan(r + 0.56, k, h),
              fan(r + 0.96, k, h),
              fan(r + 0.96, k, h + 0.425),
              fan(r + 0.56, k, h + 0.425),
            ],
            0x8f5537,
          )
      if (i === -11 || i === 10) {
        const k = i === -11 ? -11 : 11
        face([fan(r, k, 4.78), fan(r + 1, k, 4.78), fan(r + 1, k, h), fan(r, k, h)], 0x94755e)
      }
    }
    // Blend the top landing down to the hill path behind the last row.
    const end = [i, i + 1].map((k) => {
      const [x, z] = fan(23.5, k, 0)
      return at(x, z, 0.08)
    })
    face([...arc(21, 8.795), ...end.reverse()], 0xc8ae91)
  }
  // The Glade's smaller stage and grass banks face north.
  box([12.8, 45, 4.73], 9.2, 5.2, 0.43, wood)
  for (let i = -7; i < 7; i++)
    for (let row = 0; row < 5; row++) {
      const arc = (r, h) =>
        [i, i + 1].map((k) => [12.8 + r * Math.sin(k * 8 * rad), 45 - r * Math.cos(k * 8 * rad), h])
      const h = 5.04 + row * 0.23,
        r = 3 + row * 1.2
      face([...arc(r, h), ...arc(r + 1.2, h).reverse()], 0x93b655, 1, 8)
      face([...arc(r, h), ...arc(r, h - 0.24).reverse()], wood)
      if (row === 4) face([...arc(r + 1.2, h), ...arc(r + 1.2, 4.72).reverse()], 0x596942)
    }

  // Play Ground: clay paving, food kiosks, folding chairs and sunshades.
  const plaza = (x, z) => ((x - 21) / 17) ** 2 + ((z + 25) / 15) ** 2
  const circle = (i, r) => [
    21 + 17 * r * Math.cos(i * 15 * rad),
    -25 + 15 * r * Math.sin(i * 15 * rad),
    4.86,
  ]
  for (let i = 0; i < 24; i++) face([circle(i, 0), circle(i, 1), circle(i + 1, 1)], 0xd59a73, 1, -2)
  for (const [x, z] of [
    [25, -42],
    [35.8, -36.8],
    [40.7, -29.7],
    [-14.1, -21],
  ]) {
    const h = at(x, z)[2]
    const side = x > 30 ? -1 : 1
    box([x, z, h - 0.35], 4.5, 2.6, 3.35, 0x6d5142)
    box([x, z + side * 1.3, h + 1.14], 3.95, 0.1, 1.38, 0x293a40)
    box([x, z + side * 1.52, h + 1.03], 4.15, 0.79, 0.13, wood)
    box([x, z + side * 1.79, h + 2.64], 4.48, 1.27, 0.19, 0xe0aa61)
    box([x, z, h + 3], 4.9, 3.05, 0.22, steel)
    box([x, z + side * 1.51, h + 2.49], 3.8, 0.1, 0.07, 0xffc969, 9)
  }
  const tables = [
    [17, -30],
    [24, -31],
    [29, -27],
    [22, -22],
    [30, -20],
    [26, -17],
  ]
  for (const [x, z] of tables) {
    box([x, z, 4.83], 0.15, 0.15, 0.75, steel)
    box([x, z, 5.58], 1.36, 1.24, 0.1, cream)
    for (const u of [-1, 1])
      for (const v of [-0.45, 0.45]) {
        const color = u > 0 ? 0xfc844d : 0xffc74b
        box([x + u, z + v, 4.83], 0.18, 0.21, 0.45, steel)
        box([x + u, z + v, 5.28], 0.47, 0.45, 0.1, color)
        box([x + u * 1.19, z + v, 5.38], 0.09, 0.45, 0.42, color)
      }
  }
  function lamp([x, z, h]) {
    box([x, z, h - 0.12], 0.14, 0.14, 2.76, steel)
    box([x, z, h + 2.64], 0.24, 0.24, 0.42, 0xffd88c, 9)
    box([x, z, h + 3.06], 0.29, 0.29, 0.085, steel)
  }
  for (const p of lamps) lamp(p)
  for (const [x, z] of [
    [43, 21.3],
    [33, 13.1],
    [25, 11],
    [13, 3],
    [18, -15],
    [7.4, -24],
    [4.5, -41],
    [-3, 18],
    [-24, 12],
    [-35, 22],
    [-16, 41],
    [-39, 42],
    [-39, -39],
    [-13, -24],
    [-24, -4],
    [8, 30],
    [33, 32],
  ])
    lamp(at(x, z))

  // The 114 trees are illustrative, not a species inventory. Protect paths,
  // performance sightlines, the lawn and all three exposed corner views.
  function garden(x, z) {
    return (
      Math.hypot(x + 41, z + 17) > 24 &&
      Math.hypot(x - 13, z - 45) > 12 &&
      Math.hypot(46 - Math.abs(x), 46 - Math.abs(z)) > 6 &&
      Math.hypot(x - 45, z - 23) > 5 &&
      plaza(x, z) > 1.23 &&
      !(x > 20 && z < -20) &&
      !(x > -7 && x < 13 && z > -12 && z < 19)
    )
  }
  const trees = []
  for (let i = 0; i < 3000 && trees.length < 114; i++) {
    const x = rand() * 91 - 45.5,
      z = rand() * 91 - 45.5
    if (
      !garden(x, z) ||
      nearWalk(x, z, 1.75) ||
      trees.some(([a, b]) => (x - a) ** 2 + (z - b) ** 2 < 13)
    )
      continue
    const p = at(x, z)
    trees.push(p)
    box(lift(p, -0.33), 0.32, 0.32, 3.8, 0x654632)
  }
  const end = m.indices.length
  for (const [x, z] of tables) {
    box([x, z, 5.68], 0.065, 0.065, 1.97, steel)
    const rim = (i) => [x + 1.74 * Math.cos(i * 36 * rad), z + 1.74 * Math.sin(i * 36 * rad), 7.23]
    for (let i = 0; i < 10; i++) face([rim(i), rim(i + 1), [x, z, 7.86]], i % 2 ? 0xffce56 : cream)
  }
  function bloom([x, z, h], r, height, color, n = 6) {
    const rim = (i) => [
      x + r * Math.cos((i * 2 * Math.PI) / n),
      z + r * Math.sin((i * 2 * Math.PI) / n),
      h,
    ]
    for (let i = 0; i < n; i++) {
      const a = rim(i),
        b = rim(i + 1)
      face([a, b, [x, z, h + height]], color, 0.88 + rand() * 0.24)
      face([a, b, [x, z, h - height]], color, 0.67 + rand() * 0.17)
    }
  }
  for (const [x, z, h] of trees) {
    const r = 1.55 + 1.11 * rand(),
      y = h + 3.46 + r * 0.83
    const green = pick([0x426b3b, 0x749f47, 0x558644, 0x97ac47, 0x6a903a, 0xe4afae])
    bloom([x, z, y], r, r * 1.34, green, 7)
    for (const u of [-1, 1])
      bloom([x + 0.52 * r * u, z + 0.32 * r * u, y - 0.39 * r], r * 0.75, r * 0.82, green, 5)
  }
  for (let i = 0; i < 298; i++) {
    const x = rand() * 94 - 47,
      z = rand() * 94 - 47
    if (!garden(x, z) || nearWalk(x, z, 0.45)) continue
    const color = pick([0xf8b260, 0xffd752, 0xc68cd9, 0xff8163, cream])
    bloom(at(x, z, 0.19), 0.65 + 0.52 * rand(), 0.57, pick([0x658a4b, 0x46804a, 0x9eb03d]), 5)
    for (const d of [-0.38, 0.38]) bloom(at(x + d, z, 0.61), 0.33, 0.29, color, 4)
  }
  const packed = m.pack()
  packed.walkIndex = packed.index.slice(0, end)
  return packed
}
