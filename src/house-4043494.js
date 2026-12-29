import earcut from 'earcut'
import { TILE } from './geo.js'
import { rowFrame } from './row-frame.js'

const brick = 0x9e5043,
  returnBrick = 0x844539,
  iron = 0x251f23,
  stone = 0xe6e4da,
  shade = 0xb6b7b4,
  brass = 0xb98948

function panel(f, l, y, r, h, z, color, kind = 0) {
  f.face([[l, y, z], [r, y, z], [r, h, z], [l, h, z]], color, kind)
}

function stroke(f, path, z, width, color) {
  for (let i = 1; i < path.length; i++) {
    const [x, y] = path[i - 1], [a, b] = path[i]
    const k = width / (2 * Math.hypot(a - x, b - y))
    const u = (y - b) * k, v = (a - x) * k
    f.face([[x + u, y + v, z], [a + u, b + v, z], [a - u, b - v, z], [x - u, y - v, z]], color)
  }
}

// Both the brick skin and its bed joints stop at the rough openings.
function wall(f, outline, bays, color = brick, joint = 0xb6705e) {
  const loops = [outline, ...bays.map(([l, y, r, h]) => [[l, y], [r, y], [r, h], [l, h]])]
  const points = loops.flat()
  const tris = earcut(points.flat(), bays.map((_, i) => outline.length + 4 * i))
  for (let i = 0; i < tris.length; i += 3) {
    f.face(tris.slice(i, i + 3).map((j) => [...points[j], 0]), color)
  }
  if (joint) {
    for (let i = 1; i < 135; i++) {
      const y = i * 0.076, cuts = []
      for (const loop of loops) {
        let [a, b] = loop.at(-1)
        for (const [x, h] of loop) {
          if ((h > y) !== (b > y)) cuts.push(a + (x - a) * (y - b) / (h - b))
          a = x
          b = h
        }
      }
      cuts.sort((a, b) => a - b)
      for (let k = 0; k < cuts.length; k += 2) {
        const l = cuts[k], r = cuts[k + 1]
        if (r - l < 0.025) continue
        panel(f, l, y - 0.005, r, y + 0.005, 0.008, joint)
        if (color === brick) {
          for (let x = 0.106 * ((i * 5) % 8); x < r - 0.05; x += 0.848) {
            if (x <= l + 0.03) continue
            if (bays.some(([a, , b, h]) => x < b && x > a && y > h && y - 0.071 < h)) continue
            panel(f, x, y - 0.071, x + 0.011, y - 0.005, 0.008, joint)
          }
        }
      }
    }
  }
  for (const [l, y, r, h, count, lit] of bays) {
    const z = count === 'wing' ? -0.77 : count === 'entry' ? -0.32 : -0.155
    const ring = [[l, y], [r, y], [r, h], [l, h]]
    for (let i = 0; i < 4; i++) {
      const a = ring[i], b = ring[(i + 1) % 4]
      f.face([[...a, 0], [...a, z], [...b, z], [...b, 0]], count === 'wing' || !i ? shade : returnBrick, 0, i ? 0.73 : 1)
    }
    if (typeof count !== 'number') continue
    const span = (r - l) / count
    f.box(l - 0.055, y - 0.082, -0.03, r + 0.055, y, 0.105, stone)
    f.box(l - 0.035, h, -0.03, r + 0.035, h + 0.062, 0.04, stone)
    for (let i = 0; i < count; i++) {
      const a = l + span * i, b = a + span, x = (a + b) / 2
      const mid = (y + h) / 2, warm = i === lit
      panel(f, a, y, b, h, z, warm ? 0xb99e74 : 0x566977, warm ? 9.25 : 9.375)
      for (const u of [a, b - 0.045]) panel(f, u, y, u + 0.045, h, z + 0.032, iron)
      for (const v of [y, mid, h - 0.05]) f.box(a, v, z, b, v + 0.05, z + 0.046, iron)
      f.face([[x - 0.085, h + 0.062, 0.037], [x + 0.085, h + 0.062, 0.037],
        [x + 0.119, h + 0.37, 0.037], [x - 0.119, h + 0.37, 0.037]], stone)
    }
    for (let i = 0; i <= count; i++) {
      const x = l + span * i
      f.box(x - 0.028, y, -0.13, x + 0.028, h, 0.024, stone)
    }
  }
}

function lantern(f, x, y, z) {
  f.box(x - 0.048, y - 0.08, -0.012, x + 0.048, y, z, iron)
  f.box(x - 0.068, y - 0.074, z, x + 0.068, y + 0.107, z + 0.128, 0xffd193, 9)
  for (const edge of [x - 0.075, x + 0.056]) f.box(edge, y - 0.08, z - 0.01, edge + 0.019, y + 0.11, z + 0.14, iron)
  f.box(x - 0.092, y + 0.107, z - 0.023, x + 0.092, y + 0.14, z + 0.15, iron)
  f.box(x - 0.058, y + 0.14, z, x + 0.058, y + 0.192, z + 0.128, iron)
  f.box(x - 0.055, y - 0.122, z, x + 0.055, y - 0.074, z + 0.128, iron)
}

function grille(f, l, y, r, h, z) {
  const x = (l + r) / 2, mid = (y + h) / 2
  panel(f, l, y, r, h, z, 0x473b34, 9.375)
  for (const a of [l, r - 0.066]) f.box(a, y, z, a + 0.066, h, z + 0.079, iron)
  for (const b of [y, mid - 0.04, h - 0.08]) f.box(l, b, z + 0.008, r, b + 0.08, z + 0.084, iron)
  for (let i = 1; i < 6; i++) {
    const a = l + (r - l) * i / 6
    panel(f, a - 0.012, y, a + 0.012, h, z + 0.048, iron)
  }
  for (const b of [mid - 0.53, mid + 0.53]) {
    for (const s of [-1, 1]) {
      stroke(f, [[x, b], [x + s * 0.09, b + 0.08], [x, b + 0.19], [x - s * 0.17, b + 0.08],
        [x - s * 0.19, b - 0.08], [x, b - 0.22], [x + s * 0.3, b - 0.08]], z + 0.064, 0.029, iron)
    }
  }
  f.box(l + 0.05, mid - 0.137, z + 0.067, l + 0.09, mid + 0.075, z + 0.13, brass)
}

// Short strokes trace the wrought street number above the 2011 opening.
// Glyph coordinates use a 5 by 8 grid; y and f extend below the line.
function address(f) {
  const strokes = {
    T: ['0,6 1,8 5,8', '3,8 2,1 1,0 0,1'],
    h: ['0,0 1,7 2,8 2,6 0,2 2,4 3,4 3,0 5,2'],
    i: ['0,2 2,4 2,0 5,2', '2,5.4 2,6.3'],
    r: ['0,2 1,4 2,4 1,0 2,3 4,4 5,3'],
    t: ['0,2 2,4 3,7 2,0 3,0 5,2', '0,4 5,4'],
    y: ['0,4 0,1 1,0 3,2 4,4 3,-3 2,-4 1,-3 5,2'],
    f: ['0,2 3,8 4,8 4,6 2,-3 1,-4 0,-3 4,1 1,2 5,3'],
    o: ['4,3 3,4 1,4 0,2 1,0 3,0 4,3 5,2'],
    u: ['0,4 0,1 1,0 3,2 4,4 4,0 5,2'],
    F: ['0,6 1,8 5,8', '3,8 1,0 0,1', '0,4 5,4'],
    s: ['0,2 3,4 4,4 3,3 4,1 3,0 1,0 0,1 5,2'],
    x: ['0,4 4,0 5,2', '0,0 4,4'],
  }
  function word(text, x, pitch) {
    for (const c of text) {
      for (const line of strokes[c]) {
        const pts = line.split(' ').map(pair => {
          const [u, v] = pair.split(',').map(Number)
          return [x + (u + 0.27 * v) * pitch / 5, 2.411 + v * 0.022]
        })
        stroke(f, pts, 0.043, 0.0165, iron)
      }
      x += pitch
    }
  }
  word('Thirty', 1.31, 0.103)
  word('four', 2.045, 0.11)
  word('Fifty', 2.813, 0.099)
  word('six', 3.38, 0.099)
}

function shop(f) {
  wall(f, [[0, -0.58], [f.length, -0.58], [f.length, 3.37], [0, 3.37]], [[0.75, 0.015, 4.36, 2.16, 'wing']])
  f.box(-0.02, 3.37, -0.17, f.length, 3.43, 0.047, stone)
  f.box(0.706, 2.16, -0.036, 4.405, 2.21, 0.035, 0x734732)
  for (const x of [0.704, 4.36]) f.box(x, 0, -0.035, x + 0.045, 2.16, 0.036, 0x704533)
  for (const x of [0.75, 1.68, 2.61]) {
    panel(f, x, 0.015, x + 0.93, 2.16, -0.77, x === 1.68 ? 0x615343 : 0x3a4850, 9.375)
    for (const a of [x, x + 0.855]) f.box(a, 0.015, -0.77, a + 0.075, 2.16, -0.70, iron)
    for (const y of [0.015, 2.013]) f.box(x, y, -0.77, x + 0.93, y + 0.147, -0.686, iron)
  }
  f.box(1.735, 0.87, -0.70, 1.777, 1.22, -0.61, brass)
  panel(f, 3.54, 0.015, 4.36, 2.16, -0.77, shade)
  f.box(4.275, 0.015, -0.28, 4.36, 2.16, -0.06, brass)
  for (const dx of [-0.202, 0, 0.202]) lantern(f, 2.65 + dx, dx ? 2.825 : 2.92, 0.135)
  address(f)
}

function bracket(f, x, large) {
  const w = large ? 0.065 : 0.049
  const curve = [[0.037, large ? 8.86 : 9.37], [0.094, large ? 9.07 : 9.41], [0.143, 9.405], [0.218, 9.477], [0.313, 9.52], [0.313, 9.625]]
  for (let i = 1; i < curve.length; i++) {
    const [a, b] = curve[i - 1], [c, d] = curve[i]
    f.face([[x - w, b, a], [x + w, b, a], [x + w, d, c], [x - w, d, c]], stone, 0, 0.87)
    for (const q of [x - w, x + w]) {
      const side = [[q, b, a], [q, d, c], [q, d, 0.037]]
      if (i > 1) side.push([q, b, 0.037])
      f.face(side, shade)
    }
  }
}

function cornice(f, section, front) {
  // Carry the fascia around all three planes of the cant. The miter at
  // each corner follows the intersection of adjacent offset lines.
  const normals = front.slice(1).map(([x, d], i) => {
    const [a, b] = front[i], n = Math.hypot(x - a, d - b)
    return [(d - b) / n, (a - x) / n]
  })
  const profile = [[0, 8.77], [0.097, 8.77], [0.097, 8.84], [0.04, 8.86], [0.04, 9.265],
    [0.094, 9.295], [0.094, 9.36], [0.045, 9.36], [0.045, 9.625], [0.33, 9.625],
    [0.33, 9.697], [0.38, 9.73], [0.38, 9.816], [0, 9.816]]
  const cuts = front.map(([x, d], i) => {
    const [a, b] = normals[i - 1] ?? normals[0]
    const [u, v] = normals[i] ?? normals.at(-1)
    const k = 1 + a * u + b * v
    return profile.map(([t, y]) => [x + t * (a + u) / k, y, -(d + t * (b + v) / k)])
  })
  for (let i = 1; i < cuts.length; i++) {
    const a = cuts[i - 1], b = cuts[i]
    for (let j = 1; j < a.length; j++) {
      f.face([a[j - 1], b[j - 1], b[j], a[j]], [1, 7, 9].includes(j) ? shade : stone)
    }
    const side = section(front[i - 1], front[i]), w = side.length
    const n = Math.round(w / 0.41)
    for (let j = 0; j <= n; j++) bracket(side, 0.135 + (w - 0.27) * j / n, !j || j === n)
    const swag = []
    for (let j = 0; j <= 10; j++) {
      swag.push([0.29 + (w - 0.58) * j / 10, 9.149 - 0.164 * Math.sin(Math.PI * j / 10)])
    }
    stroke(side, swag, 0.052, 0.03, 0xbec0bf)
    for (const x of [0.295, w - 0.295]) {
      stroke(side, [[x - 0.084, 9.046], [x, 9.166], [x + 0.075, 9.091]], 0.055, 0.035, shade)
    }
  }
  const ids = earcut(profile.flat())
  for (const cut of [cuts[0], cuts.at(-1)]) {
    for (let j = 0; j < ids.length; j += 3) f.face(ids.slice(j, j + 3).map((i) => cut[i]), stone)
  }
}

function stoop(f, entry, section) {
  wall(entry, [[0, -0.58], [2.44, -0.58], [2.44, 9.816], [0, 9.816]], [
    [0.66, 2.22, 1.70, 4.61, 'entry'], [0.75, 6.30, 1.57, 7.83, 1, 0],
  ])
  grille(entry, 0.66, 2.22, 1.70, 4.61, -0.32)
  for (const x of [0.515, 1.70]) entry.box(x, 2.22, -0.022, x + 0.145, 4.62, 0.075, stone)
  entry.box(0.515, 4.61, -0.018, 1.845, 4.78, 0.08, stone)
  const gable = [[0.515, 4.78], [1.845, 4.78], [1.18, 5.045]]
  entry.face(gable.map((p) => [...p, 0.08]), stone)
  for (const i of [0, 1]) {
    const a = gable[i], b = gable[2]
    entry.face([[...a, 0], [...b, 0], [...b, 0.08], [...a, 0.08]], shade)
  }
  lantern(entry, 2.01, 4.22, 0.11)
  panel(f, 3.92, -0.58, 5.95, 0, 0, returnBrick)
  for (let i = 0; i < 12; i++) {
    const d = i * 0.196, h = (i + 1) * 0.185
    const next = i === 11 ? 2.60 : d + 0.196
    f.face([[3.92, h - 0.185, -d], [5.95, h - 0.185, -d], [5.95, h, -d], [3.92, h, -d]], returnBrick)
    f.face([[3.92, h, -d], [5.95, h, -d], [5.95, h, -next], [3.92, h, -next]], 0xb56955)
    panel(f, 3.92, h - 0.014, 5.95, h, 0.007 - d, 0xd19d82)
    for (let j = 0; j < 18; j++) {
      const x = 3.952 + j * 0.111
      panel(f, x, h - 0.178, x + 0.012, h - 0.014, 0.007 - d, 0xc29080)
    }
  }
  f.box(5.95, -0.58, -2.60, 6.36, 2.25, 0, brick)
  f.box(5.92, 2.25, -2.60, 6.39, 2.32, 0.015, shade)
  for (let j = 1; j < 30; j++) panel(f, 5.95, j * 0.076, 6.36, j * 0.076 + 0.009, 0.008, 0xc98973)
  f.box(5.948, 2.32, -0.465, 6.365, 2.4, 0.01, stone)
  // Small pale figure on the higher pier, reduced to its silhouette.
  f.box(5.98, 2.32, -2.45, 6.33, 2.57, -2.10, brick)
  f.box(5.95, 2.57, -2.48, 6.36, 2.635, -2.07, stone)
  f.box(6.07, 2.635, -2.36, 6.24, 2.85, -2.16, stone)
  f.box(6.065, 2.85, -2.31, 6.245, 3.0, -2.12, stone)
  for (const x of [6.065, 6.17]) f.face([[x, 3, -2.17], [x + 0.038, 3.093, -2.23], [x + 0.075, 3, -2.17]], stone)
  for (const [a, b] of [[[3.96, 0.045], [4.36, 0.49]], [[5.68, 0.49], [5.91, 0.045]]]) {
    const gate = section(a, b)
    const hinge = a[0] < 4 ? 0 : gate.length
    gate.box(hinge - 0.026, 0.168, -0.036, hinge + 0.026, 1.515, 0.036, iron)
    for (let j = 0; j <= 5; j++) {
      const x = j * gate.length / 5
      gate.box(x - 0.012, 0.58, -0.015, x + 0.012, 1.49, 0.015, iron)
    }
    for (const h of [0.58, 1.33, 1.46]) gate.box(0, h, -0.021, gate.length, h + 0.032, 0.021, iron)
  }
  const rail = section([3.995, 0], [3.995, 2.6])
  for (const d of [0.48, 1.39, 2.25]) {
    const y = 0.942 * d
    rail.box(d - 0.018, y, -0.018, d + 0.018, y + 0.96, 0.018, iron)
  }
  const handrail = [[0.45, 1.352], [2.25, 3.045], [2.59, 3.045]]
  for (let i = 1; i < handrail.length; i++) {
    const [a, y] = handrail[i - 1], [b, h] = handrail[i]
    for (const z of [-0.022, 0.022]) {
      rail.face([[a, y, z], [b, h, z], [b, h + 0.05, z], [a, y + 0.05, z]], iron)
    }
    for (const v of [0, 0.05]) {
      rail.face([[a, y + v, -0.022], [b, h + v, -0.022], [b, h + v, 0.022], [a, y + v, 0.022]], iron)
    }
  }
}

const rectangle = (w, y, h) => [[0, y], [w, y], [w, h], [0, h]]

function terraceBox(f, section, deck) {
  const front = section([0, 0], [3.92, 0])
  const left = section([0, 2.6], [0, 0])
  const right = section([3.92, 0], [3.92, 2.6])
  wall(front, rectangle(3.92, -0.58, 6.25), [[0.59, 3.09, 3.33, 4.73, 3, 1]])
  wall(left, [[0, 3.11], [1.06, 3.11], [1.06, -0.58], [2.6, -0.58], [2.6, 6.25], [0, 6.25]], [
    [1.15, 0.105, 1.94, 2.31, 'side'], [1.16, 3.09, 1.96, 4.73, 1],
  ], returnBrick, 0xb07a64)
  grille(left, 1.15, 0.105, 1.94, 2.31, -0.155)
  wall(right, rectangle(2.6, -0.58, 6.25), [[0.61, 3.09, 2.055, 4.73, 2]], returnBrick, 0xb07a64)
  front.box(1.691, 1.91, -0.025, 2.229, 2.24, 0.018, 0x6c6057)
  panel(front, 1.725, 1.945, 2.195, 2.21, 0.026, 0x887c6e)
  for (const side of [left, front, right]) {
    panel(side, 0, 6.035, side.length, 6.25, 0.014, 0x92483d)
    for (let x = 0.04; x < side.length - 0.01; x += 0.074) {
      panel(side, x, 6.035, x + 0.009, 6.25, 0.023, 0xd0a18c)
    }
  }
  // Thin inner parapet: the deck is nearly a metre below the visible rim.
  f.box(-0.027, 6.25, -0.17, 3.947, 6.33, 0.037, stone)
  panel(f, 0.14, deck, 3.78, 6.25, -0.14, returnBrick)
  for (const [x, s] of [[0.14, -1], [3.78, 1]]) {
    const end = 2.6 - 0.14 / 1.12
    f.box(x + (s < 0 ? -0.167 : -0.026), 6.25, -2.602, x + (s > 0 ? 0.167 : 0.026), 6.33, -0.17, stone)
    f.face([[x, deck, -0.14], [x, deck, -end], [x, 6.25, -end], [x, 6.25, -0.14]], returnBrick)
  }
}

export function draw(m, { ring, fit }) {
  // Survey coordinates: x along 107th toward street right; d west into the lot.
  // Use the long party-line direction, not the short quantised bay edge.
  const dx = ring[4][0] - ring[3][0], dz = ring[4][1] - ring[3][1]
  const unit = TILE * Math.hypot(dx, dz) / 4096
  const grid = ([x, d]) => [ring[0][0] + (dx * d - dz * x) / unit, ring[0][1] + (dz * d + dx * x) / unit]
  const section = (a, b) => rowFrame(m, grid(a), grid(b), -0.68)
  const f = section([0, 0], [1, 0])
  const flat = (plan, h) => {
    const tris = earcut(plan.flat())
    for (let i = 0; i < tris.length; i += 3) {
      f.face(tris.slice(i, i + 3).map((j) => [plan[j][0], h, -plan[j][1]]), 0x716e6b, 5)
    }
  }
  const deck = fit.terrace.height, low = fit.wing.height
  const fronts = [[0, 2.6], [1.12, 1.6], [2.8, 1.6], [3.92, 2.6], [6.36, 2.6]]
  terraceBox(f, section, deck)
  flat([[0, 0], [3.92, 0], ...fronts.slice(0, 4).reverse()], deck)
  for (let i = 1; i <= 3; i++) {
    const bay = section(fronts[i - 1], fronts[i]), x = bay.length / 2
    wall(bay, rectangle(bay.length, deck, 9.816), [[x - 0.40, 6.30, x + 0.40, 7.83, 1, i === 2 ? 0 : -1]])
  }
  cornice(f, section, fronts)
  stoop(f, section(fronts[3], fronts[4]), section)

  const wing = [[-4.78, 1.54], [0, 1.54], [0, 8.8], [-4.6, 8.94]]
  shop(section(wing[0], wing[1]))
  flat(wing, low)
  for (const [a, b] of [[wing[2], wing[3]], [wing[3], wing[0]]]) {
    const side = section(a, b)
    panel(side, 0, -0.58, side.length, 3.37, 0, returnBrick)
    side.box(0, 3.37, -0.16, side.length, 3.425, 0.02, shade)
    panel(side, 0, low, side.length, 3.37, -0.14, returnBrick)
  }
  panel(section(wing[0], wing[1]), 0, low, 4.78, 3.37, -0.14, returnBrick)

  // The south side walks up and back down in steps, independent of the
  // shallow roof falls behind it. No opening pattern inferred on the north.
  const profile = fit.main.profile
  const height = (d) => {
    const i = profile.findIndex(([depth]) => depth >= d)
    if (!i) return profile[0][1]
    const [a, y] = profile[i - 1], [b, h] = profile[i]
    return y + (h - y) * (d - a) / (b - a)
  }
  const left = (d) => Math.max(0, d - 8.8) * 0.4 / 9
  const roof = (x, d) => [x, height(d), -d]
  const breaks = [2.6, profile[1][0], 8.8, profile[2][0], 17.8]
  f.face(fronts.slice(0, 4).map(([x, d]) => roof(x, d)), 0x757574, 5)
  for (let i = 1; i < breaks.length; i++) {
    const a = breaks[i - 1], b = breaks[i]
    f.face([roof(left(a), a), roof(6.36, a), roof(6.36, b), roof(left(b), b)], 0x757574, 5)
  }
  const levels = [[2.6, 9.816], [6.1, 10.025], [9.4, 10.48], [11.8, 10.25],
    [14.38, 10.03], [15.52, 9.8], [17.8, 9.8]]
  for (let i = 1; i < levels.length; i++) {
    const [a, h] = levels[i - 1], [b] = levels[i]
    for (const [d, e] of a < 8.8 && b > 8.8 ? [[a, 8.8], [8.8, b]] : [[a, b]]) {
      const north = section([6.36, d], [6.36, e])
      const south = section([left(e), e], [left(d), d])
      const slots = [[7.6, 6.21, 7.86], [7.6, 3.15, 4.78], [11.04, 6.21, 7.86],
        [11.04, 8.54, 9.51], [13.9, 6.21, 7.86]]
      const bays = slots.filter(([v]) => d < v && v < e).map(([v, y, top]) => {
        const x = (e - v) * south.length / (e - d)
        return [x - 0.34, y, x + 0.34, top, 1]
      })
      wall(south, rectangle(south.length, e <= 8.8 ? low : -0.58, h), bays, returnBrick, 0xad7362)
      panel(north, 0, -0.58, north.length, h, 0, returnBrick)
      for (const side of [north, south]) {
        side.box(0, h, -0.182, side.length, h + 0.047, 0.026, 0x686467)
        panel(side, 0, h > 10.4 ? 9.95 : 9, side.length, h, -0.173, returnBrick)
        for (const x of [0, side.length]) {
          side.face([[x, 9, 0], [x, h, 0], [x, h, -0.155], [x, 9, -0.155]], returnBrick)
        }
      }
    }
  }
  const rear = section([6.36, 17.8], [0.4, 17.8])
  panel(rear, 0, -0.58, rear.length, height(17.8), 0, returnBrick)
  const pipe = section([0, 6], [0, 2.6])
  pipe.box(2.36, low, 0, 2.451, 9.82, 0.09, 0x756b63)
  pipe.box(2.042, 4.08, -0.03, 2.71, 4.52, 0.305, shade)
  for (let j = 0; j < 7; j++) panel(pipe, 2.102, 4.127 + j * 0.049, 2.64, 4.157 + j * 0.049, 0.317, 0x625e5b)
}
