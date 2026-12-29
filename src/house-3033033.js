import earcut from 'earcut'
import { rowFrame } from './row-frame.js'
import { wallPlan } from './facades.js'

// 770 Eastern Parkway, from the service road. Distances run west (right)
// from the map seam. The two stone-trimmed wings project beyond that seam.
const brick = 0xbd6853, deep = 0x723b36, joint = 0x553634
const stone = 0xe8c8a5, buff = 0xbd9577, iron = 0x34343a, slate = 0x687380
const pane = 0x506172, roof = 0x82746d
const bond = wallPlan(15, 10.8, 1, 15, 3, 0, 'blank').code

// The blank-wall shader takes distance in fitted bays. Use the local
// plane rather than a projected city coordinate to retain vertical joints.
function facade(m, ring) {
  const frame = rowFrame(m, ring[0], ring[1], -0.68)
  const { face } = frame
  frame.face = (loop, color, kind, light) => {
    const first = m.detail.length
    face(loop, color, kind, light)
    if (kind === bond) loop.forEach(([x, , z], i) => { m.detail[first + 3 * i] = (x + z) / 2.4 })
  }
  return frame
}

function panel(f, l, y, r, h, z, color, kind = 0) {
  f.face([[l, y, z], [r, y, z], [r, h, z], [l, h, z]], color, kind)
}

function mass(f, plan, height, color, base = -0.52) {
  const cap = earcut(plan.flat())
  for (let i = 0; i < cap.length; i += 3) {
    f.face(cap.slice(i, i + 3).map(j => [plan[j][0], height, -plan[j][1]]), roof, 5)
  }
  for (let i = 0; i < plan.length; i++) {
    const [a, b] = plan[i], [c, d] = plan[(i + 1) % plan.length]
    f.face([[a, base, -b], [c, base, -d], [c, height, -d], [a, height, -b]], color, bond, 3)
  }
}

// Leaded lights between deep stone jambs. Keep the glazing on the inner
// plane and use the crossbar only on the tall ground-floor casements.
function lights(f, x, y, h, w, n, z, cross = false) {
  const l = x - w / 2, r = x + w / 2
  panel(f, l, y, r, h, z + 0.014, joint)
  for (let i = 0; i < n; i++) {
    const a = l + w * i / n + 0.074, b = l + w * (i + 1) / n - 0.074
    panel(f, a, y + 0.05, b, h - 0.055, z + 0.031, iron)
    panel(f, a + 0.048, y + 0.11, b - 0.048, h - 0.11, z + 0.048, pane, 9.375)
    for (let j = 1; j <= 2; j++) {
      const p = a + j * (b - a) / 3
      panel(f, p - 0.009, y + 0.08, p + 0.009, h - 0.08, z + 0.06, iron)
    }
    for (let t = y + 0.34; t < h - 0.18; t += 0.265)
      panel(f, a, t, b, t + 0.018, z + 0.067, iron)
  }
  for (let i = 0; i <= n; i++) {
    const a = l + w * i / n
    f.box(a - 0.072, y, z, a + 0.072, h, z + 0.175, stone)
    if (i === 0 || i === n) for (const t of [y + 0.31, h - 0.48])
      f.box(a - 0.117, t, z, a + 0.117, t + 0.19, z + 0.182, stone)
  }
  if (cross) f.box(l, h - 0.94, z, r, h - 0.84, z + 0.163, stone)
  f.box(l - 0.08, y - 0.14, z, r + 0.08, y, z + 0.215, stone)
  f.box(l - 0.08, h, z, r + 0.08, h + 0.19, z + 0.194, stone)
  f.box(l - 0.125, h + 0.19, z, r + 0.125, h + 0.24, z + 0.235, buff)
}

function crest(f, x, h, z, s) {
  const y = h - 1.68 * s
  f.box(x - 0.44 * s, y - 0.39 * s, z, x + 0.44 * s, y + 0.39 * s, z + 0.09, stone)
  for (const [r, off, color] of [[0.36, 0.1, buff], [0.24, 0.13, stone]]) {
    const t = r * s, d = z + off
    f.face([[x - t, y, d], [x, y - t, d], [x + t, y, d], [x, y + t, d]], color)
  }
  for (const [dy, w, rise] of [[-0.05, 0.13, 0.2], [0.15, 0.075, 0.26], [0.41, 0.12, 0.09], [0.5, 0.053, 0.2]])
    f.box(x - w, h + dy, z - 0.22, x + w, h + dy + rise, z + 0.04, stone)
}

function gable(f, l, r, x, y, h, z, small = false) {
  const tip = [x, h, z]
  f.face([[l, y, z], [r, y, z], tip], brick, bond, 3)
  for (const a of [l, r]) {
    f.face([[a, y, z], tip, [x, 13.08, -1.6], [a, 13.08, -1.6]], slate)
    const b = a + Math.sign(x - a) * 0.085
    f.face([[a, y, z + 0.028], [x, h, z + 0.028], [x, h - 0.14, z + 0.028], [b, y, z + 0.028]], buff)
  }
  crest(f, x, h, z, small ? 0.72 : 1)
}

function entrance(f) {
  const { box, face } = f, x = 12.62
  for (let i = 0; i < 5; i++) box(11.36, -0.25, -0.28, 13.88, 0.16 * (5 - i), 1.11 + i * 0.31, buff)
  box(x - 1.04, 0.8, -0.32, x + 1.04, 4.51, -0.18, stone)
  panel(f, x - 0.72, 0.8, x + 0.72, 3.2, -0.165, joint)
  box(x - 0.56, 0.8, -0.18, x + 0.56, 3.06, -0.122, 0x80412c)
  for (const u of [x - 0.45, x + 0.042]) for (const [y, h] of [[0.94, 1.56], [1.71, 2.91]]) {
    panel(f, u, y, u + 0.41, h, -0.105, joint)
    panel(f, u + 0.04, y + 0.05, u + 0.37, h - 0.05, -0.083, 0x925037)
  }
  box(x + 0.38, 1.76, -0.093, x + 0.44, 2.05, -0.024, 0xd6aa60)
  for (const u of [x - 0.78, x + 0.63]) box(u, 0.76, -0.2, u + 0.15, 3.23, 0.025, buff)
  face([[x - 0.82, 3.18, 0], [x + 0.82, 3.18, 0], [x, 3.62, 0]], buff)
  for (let i = 0; i < 5; i++) {
    const w = 0.27 + 0.19 * i
    box(x - w, 3.75 + 0.17 * i, -0.23, x + w, 3.92 + 0.17 * i, 0.09 + i * 0.15, i % 2 ? buff : stone)
  }
  // Faceted oriel with a separate sloping hood.
  const rim = [[x - 1.18, -0.26], [x - 0.81, 0.73], [x + 0.81, 0.73], [x + 1.18, -0.26]]
  for (let i = 1; i < rim.length; i++) {
    const [a, b] = rim[i - 1], [c, d] = rim[i]
    const p = (t, y) => [a + t * (c - a), y, b + t * (d - b)]
    const strip = (l, y, r, h, color, kind = 0) => face([p(l, y), p(r, y), p(r, h), p(l, h)], color, kind)
    for (const [y, h] of [[4.59, 4.81], [6.64, 6.76], [7.43, 7.73]]) strip(0, y, 1, h, iron)
    for (const [y, h] of [[4.81, 6.64], [6.76, 7.43]]) {
      for (const t of [0, 0.47, 0.94]) strip(t, y, t + 0.06, h, iron)
      for (const t of [0.06, 0.53]) strip(t, y, t + 0.41, h, 0x8696a1, 9.375)
    }
    face([p(0, 7.73), p(1, 7.73), [x, 8.54, -0.25]], slate)
  }
  lights(f, 12.35, 8.61, 10.18, 1.78, 2, -0.28)
}

function returnWall(m, ring) {
  const side = rowFrame(m, ring[1], ring[2], -0.68)
  for (const [y, h] of [[1.25, 3.47], [5.24, 6.95], [8.52, 10.11]])
    lights(side, 1.14, y, h, y > 8 ? 1.15 : 0.84, 1, 0)
  side.box(1.98, 8.48, -0.74, 3.18, 14.69, 0.205, brick)
  for (const h of [9.17, 9.31, 9.68, 14.61])
    side.box(1.9, h, -0.81, 3.26, h + 0.13, 0.27, stone)
  side.box(2.22, 8.55, 0.191, 2.94, 9.17, 0.241, buff)
  side.box(2.48, 8.63, 0.23, 2.68, 9.1, 0.263, stone)
  side.box(2.32, 8.77, 0.23, 2.84, 8.95, 0.274, stone)
  const f = rowFrame(m, ring[3], ring[4], -0.68), { box } = f
  for (const [y, h] of [[1.21, 3.4], [5.14, 6.86], [8.54, 10.16]])
    lights(f, 0.81, y, h, y > 8 ? 1.12 : 0.85, 1, 0)
  for (let i = 0; i < 10; i++) box(i + 0.06, 11.08, -0.28, i + 0.65, 11.53, 0.054, brick)
  box(4.57, 4.14, -0.08, 7.48, 10.64, 0.64, 0xe4d8c7)
  for (const y of [4.32, 8.22]) lights(f, 6.03, y, y + 1.69, 2.55, 4, 0.64)
  for (const [x, y] of [[5.6, 0.74], [2.64, 4.16]]) {
    panel(f, x, y, x + 1.05, y + 2.46, 0.025, iron)
    box(x - 0.09, y + 2.46, 0, x + 1.14, y + 2.63, 0.18, stone)
  }
  box(1.93, 3.94, 0, 7.68, 4.17, 2.21, deep)
  for (const x of [2.12, 7.39]) box(x, -0.28, 1.95, x + 0.094, 4.11, 2.044, iron)
  for (let i = 0; i < 28; i++) box(2 + i * 0.205, 4.17, 2.13, 2.04 + i * 0.205, 5.21, 2.17, iron)
  box(1.97, 5.21, 2.12, 7.64, 5.26, 2.19, iron)
  for (const x of [2, 7.54]) {
    box(x, 5.21, 0, x + 0.06, 5.26, 2.16, iron)
    for (let j = 1; j < 10; j++) box(x, 4.17, 0.21 * j, x + 0.05, 5.21, 0.21 * j + 0.044, iron)
  }
}

export function draw(m, { ring }) {
  const f = facade(m, ring), { face, box, length: w } = f
  const plan = ring.map(([x, z]) => {
    const a = x - ring[0][0], b = z - ring[0][1], k = w / (47 ** 2 + 3 ** 2)
    return [(-47 * a - 3 * b) * k, (47 * b - 3 * a) * k]
  })
  const east = [4.52, 7.707], elbow = [9, 7.707], rear = [9, 17.702]
  mass(f, [plan[0], [4.52, 0], east, plan[13]], 8.08, deep)
  mass(f, [plan[13], elbow, plan[9], ...plan.slice(10, 13)], 4.5, deep)
  mass(f, [rear, ...plan.slice(6, 10)], 7.53, brick)
  mass(f, [[4.52, -1], [10.59, -1], [10.59, 0.28], [15.12, 0.28], [15.12, -1], [w, -1], ...plan.slice(1, 7), rear, elbow, east], 10.83, brick)
  // A shallow reverse slope to the nearly level main roof.
  mass(f, [[4.52, 3.76], [20.638, 3.76], ...plan.slice(4, 7), rear, elbow, east], 11.1, brick, 10.83)
  face([[4.52, 13.08, -1.6], [w, 13.08, -1.6], [20.638, 11.1, -3.76], [4.52, 11.1, -3.76]], slate)
  for (const [x, a] of [[4.52, 4.52], [w, 20.638]]) {
    face([[x, 10.83, 1], [x, 13.08, -1.6], [a, 11.1, -3.76], [a, 10.83, -3.76]], brick, bond, 3)
  }
  box(10.35, 11, -9.78, 12.99, 13.94, -5.83, deep)
  box(10.85, 11, -6.23, 13.4, 14.85, -4.2, brick)
  box(15.57, 11, -13.23, 16.41, 15.18, -11.95, deep)
  for (const x of [10.59, 15.12])
    face([[x, 10.83, 1], [x, 10.83, -0.28], [x, 13.08, -1.6]], slate)
  gable(f, 10.59, 15.12, 12.72, 10.83, 13.07, -0.28, true)
  for (const [l, r, x, apex, h] of [[4.52, 10.59, 7.7, 8.35, 13.84], [15.12, w, 18.05, 18.38, 14.07]]) {
    gable(f, l, r, apex, 10.83, h, 1)
    box(l, 8.4, 0.984, r, 8.5, 1.229, stone)
    lights(f, x, 8.61, x < 10 ? 10.04 : 10.18, 2.62, 3, 1)
    lights(f, x - 0.07, 5.21, 7.12, 2.68, 3, 1)
    lights(f, x - 0.08, 1.55, 3.66, 3.76, 4, 1, true)
    box(l, -0.44, 0.96, r, 0.75, 1.63, deep)
  }
  entrance(f)
  returnWall(m, ring)
}
