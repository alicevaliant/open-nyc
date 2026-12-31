import earcut from 'earcut'
import { bars } from '../../kit/bars.js'
import { archHead } from '../../kit/arches.js'
import { brickFace, rowFrame } from '../../row-frame.js'
import { panel } from '../../kit/panel.js'
import { lettering } from '../../lettering.js'
import { depthPlan } from '../../kit/plan.js'

const brick = 0x9e5141, fired = 0x79392b, mortar = 0xb7775e
const stone = 0xe8cfa8, shade = 0xbca380, trim = 0xf2dcb6
const iron = 0x24433b, bronze = 0x526654, brass = 0xa88d61
const bays = [2.35, 7.05, 10.43, 13.84, 17.39, 20.86]

// 2D flat bars in a vertical plane, including diagonals of the open grilles.
function bar({ face }, x, y, u, v, w, z, c) {
  const k = w / (2 * Math.hypot(x - u, y - v)), dx = (v - y) * k, dy = (x - u) * k
  face([[x - dx, y - dy, z], [x + dx, y + dy, z], [u + dx, v + dy, z], [u - dx, v - dy, z]], c)
}

function crown(x, r) {
  return Array.from({ length: 21 }, (_, i) => {
    const a = (i - 10) * Math.PI / 20
    return [x + r * Math.sin(a), 3.89 + r * Math.cos(a)]
  })
}

// Cut the brick to the same reveal contours. The first bay is
// set back slightly from the long wall, as is its stepped cornice.
function wall(f, l, r, centers, z) {
  const loops = [[[l, -0.64], [r, -0.64], [r, 12.35], [l, 12.35]]]
  for (const x of centers) {
    const door = x === bays[3], base = door ? 0.04 : 1.81
    const arch = [[x - 0.86, base], ...crown(x, 0.86), [x + 0.86, base]]
    const upper = [[x - 0.8, 5.63], [x - 0.8, 9.71], [x + 0.8, 9.71], [x + 0.8, 5.63]]
    for (const pts of [arch, upper]) {
      loops.push(pts)
      const back = z - (pts === upper ? 0.21 : door ? 0.54 : 0.25)
      let a = pts.at(-1)
      for (const b of pts) {
        f.face([[...a, z], [...b, z], [...b, back], [...a, back]], shade, 0, 0.68)
        a = b
      }
    }
    archway(f, x, z, door, base)
    upperLight(f, x, z)
  }
  const pts = loops.flat(), starts = []
  let offset = 0
  for (const loop of loops.slice(0, -1)) starts.push(offset += loop.length)
  const tri = earcut(pts.flat(), starts)
  for (let i = 0; i < tri.length; i += 3) {
    f.face(tri.slice(i, i + 3).map((j) => [...pts[j], z]), brick, brickFace)
  }
  const gap = centers.includes(bays[3]) ? [[l, 12.98], [14.7, r]] : [[l, r]]
  for (const [a, b] of gap) f.box(a, -0.63, z - 0.045, b, 1.14, z + 0.075, shade)
  for (const [y, h, depth, c] of [
    [5.18, 5.35, 0.09, shade], [5.35, 5.53, 0.21, stone], [5.53, 5.63, 0.24, trim],
    [9.77, 9.96, 0.07, stone], [10.64, 10.75, 0.105, stone], [10.75, 10.9, 0.12, fired],
    [10.9, 11.03, 0.24, shade], [11.03, 11.17, 0.39, 0x796857], [11.17, 11.29, 0.51, shade],
    [11.29, 11.4, 0.57, stone], [11.4, 11.62, 0.13, shade], [12.35, 12.42, 0.08, stone],
  ]) f.box(l, y, z - (y === 12.35 ? 0.36 : 0.04), r, h, z + depth, c)
  // Dentils stop over each opening. Plain stone spans the lintels;
  // the short left return and the wider pier beyond it have separate runs.
  let start = l
  for (const end of [...centers.map(x => x - 1.13), r]) {
    const span = end - start
    // The low stone blocks below these piers extend to the window jambs.
    f.box(start === l ? l : start - 0.105, 5.63, z - 0.02,
      end === r ? r : end + 0.105, 5.94, z + 0.072, stone)
    bars(f, { x: start, count: Math.round(span / 0.124), span, first: 0.5 },
      [[0.038, 10.735, 10.9, z + 0.1, z + 0.21, stone]])
    start = end + 2.26
    if (end < r) f.box(end, 10.735, z + 0.1, start, 10.9, z + 0.18, stone)
  }
}

function upperLight(f, x, z) {
  const { box } = f, l = x - 0.8, r = x + 0.8
  // The light fields end just above the guards at left, much higher
  // over the entrance. Keep both tones in the same recessed glass plane.
  const edge = [6.76, 6.58, 6.8, 8.68, 5.63, 5.63][bays.indexOf(x)]
  if (edge > 5.63) {
    const warm = x === bays[3]
    panel(f, l, 5.63, r, edge, z - 0.21, warm ? 0x735746 : 0x485551, warm ? 9.25 : 9.375)
  }
  panel(f, l, edge, r, 9.71, z - 0.21, x === bays[4] ? 0xaeb7b3 : 0xbebfb0, 9.375)
  for (const a of [l - 0.225, r]) {
    box(a, 5.57, z - 0.09, a + 0.225, 9.72, z + 0.09, stone)
    for (let b = 6.12; b < 9.68; b += 0.515) panel(f, a, b, a + 0.225, b + 0.012, z + 0.1, shade)
  }
  for (const a of [l, r - 0.059]) box(a, 5.63, z - 0.22, a + 0.059, 9.71, z - 0.12, iron)
  for (const a of [x - 0.25, x + 0.25]) panel(f, a - 0.03, 5.63, a + 0.03, 9.71, z - 0.17, bronze)
  for (const h of [5.64, 6.04, 6.56, 7.12, 7.73, 8.32, 8.91]) {
    const rail = h === 7.73
    box(l, h, z - 0.195, r, h + (rail ? 0.077 : 0.057), z - 0.135, rail ? iron : bronze)
  }
  box(l, 9.53, z - 0.21, r, 9.71, z - 0.12, iron)
  // Splayed stone lintel and recessed vertical joints.
  for (let i = -3; i < 3; i++) {
    const a = x + i * 0.34, b = x + i * 0.32
    f.face([[b, 9.71, z + 0.1], [b + 0.31, 9.71, z + 0.1],
      [a + 0.33, 10.11, z + 0.1], [a, 10.11, z + 0.1]], i % 2 ? stone : trim)
  }
  box(l - 0.23, 10.11, z - 0.02, r + 0.23, 10.54, z + 0.091, stone)
  for (const h of [5.66, 5.84, 6.32]) box(l - 0.05, h, z + 0.09, r + 0.05, h + 0.038, z + 0.19, iron)
  for (let i = 0; i < 8; i++) {
    const a = l + i * 0.2
    for (const s of [a, a + 0.2]) {
      bar(f, s, 5.7, a + 0.1, 5.83, 0.022, z + 0.16, brass)
      bar(f, s, 6.13, a + 0.1, 6.32, 0.024, z + 0.16, iron)
    }
    panel(f, a - 0.013, 5.69, a + 0.013, 6.33, z + 0.165, iron)
  }
  panel(f, r - 0.013, 5.69, r + 0.013, 6.33, z + 0.165, iron)
}

function archway(f, x, z, door, base) {
  const { face, box } = f, back = z - (door ? 0.54 : 0.25), l = x - 0.86, r = x + 0.86
  const inner = crown(x, 0.86), ring = crown(x, 1.032), outer = crown(x, 1.27)
  const fill = door ? 0x232a24 : 0x949d89
  if (!door) {
    // Carry the green stiles around the head, with a return to the glass.
    archHead(f, { x, spring: 3.89, radius: 0.86, segments: 20 }, ({ band }) => {
      band(0, back + 0.11, -0.07, back + 0.11, iron)
      band(-0.07, back + 0.11, -0.07, back, bronze)
    })
  }
  for (let i = 1; i < inner.length; i++) {
    const a = inner[i - 1], b = inner[i], c = ring[i], e = ring[i - 1]
    face([[x, 3.89, back], [...a, back], [...b, back]], fill, door ? 0 : 9.375)
    face([a, b, c, e].map((p) => [...p, z + 0.075]), i % 4 ? stone : shade)
    face([[...a, z], [...b, z], [...b, z + 0.075], [...a, z + 0.075]], shade)
    face([e, c, outer[i], outer[i - 1]].map((p) => [...p, z + 0.02]), i % 2 ? fired : brick)
    bar(f, ...c, ...outer[i], 0.013, z + 0.036, mortar)
  }
  for (let i = -1; i <= 1; i++) {
    const a = x + i * 0.151, b = x + i * 0.199
    const d = z + (i ? 0.14 : 0.18)
    const key = [[a - 0.062, 4.91, d], [a + 0.062, 4.91, d],
      [b + 0.084, 5.35, d + 0.03], [b - 0.084, 5.35, d + 0.03]]
    face(key, i ? stone : trim)
    // Soffit and flanks run back to the wall; the belt caps the keys.
    for (const j of [3, 0, 1]) {
      const p = key[j], q = key[(j + 1) % 4]
      face([p, q, [q[0], q[1], z], [p[0], p[1], z]], shade, 0, j === 0 ? 0.57 : 0.78)
    }
  }
  for (const a of [l - 0.172, r]) box(a, base, z - 0.03, a + 0.172, 3.89, z + 0.075, stone)
  if (door) {
    panel(f, l, base, r, 3.89, back, fill)
    return entrance(f, x, back)
  }
  panel(f, l, base, r, 3.24, back, 0x45544b, 9.375)
  panel(f, l, 3.24, r, 3.89, back, fill, 9.375)
  for (const a of [l, r - 0.07]) box(a, base, back - 0.02, a + 0.07, 3.89, back + 0.11, iron)
  for (const u of [-0.275, 0.275]) panel(f, x + u - 0.028, base, x + u + 0.028, 4.694, back + 0.04, bronze)
  for (const y of [base, 2.53, 3.2, 3.84]) box(l, y, back, r, y + (y === 3.2 ? 0.084 : 0.048), back + 0.09, iron)
  box(l - 0.19, 1.12, z - 0.03, r + 0.19, 1.67, z + 0.096, stone)
  box(l - 0.23, 1.67, z - 0.03, r + 0.23, 1.81, z + 0.18, trim)
  if (x === bays[0] || x === bays[2] || x === bays[4]) {
    panel(f, x - 0.62, 0.26, x + 0.62, 0.78, z + 0.089, 0x231e1b)
    for (let i = -5; i <= 5; i++) panel(f, x + i * 0.11, 0.26, x + i * 0.11 + 0.024, 0.78, z + 0.101, iron)
  }
}

function entrance(f, x, back) {
  const { box } = f
  for (const s of [-1, 1]) {
    const a = x + s * 1.84
    box(a - 0.08, 3.2, 0, a + 0.08, 3.36, 0.4, iron)
    box(a - 0.063, 3.28, 0.28, a + 0.063, 3.55, 0.41, iron)
    box(a - 0.115, 3.5, 0.23, a + 0.115, 3.82, 0.46, 0xf8c889, 9)
    box(a - 0.164, 3.82, 0.17, a + 0.164, 3.879, 0.52, iron)
    box(a - 0.062, 3.87, 0.29, a + 0.062, 3.976, 0.4, iron)
    for (const d of [-0.12, 0.12]) panel(f, a + d - 0.019, 3.5, a + d + 0.019, 3.82, 0.47, iron)
  }
  box(x - 2.03, 2.32, 0, x - 1.66, 2.91, 0.066, bronze)
  box(x - 0.86, -0.22, back, x + 0.86, 0.065, 0.1, shade)
  box(x - 0.85, 0.06, back, x + 0.85, 2.75, back + 0.04, iron)
  box(x - 0.56, 0.08, back, x + 0.56, 2.59, back + 0.088, bronze)
  panel(f, x - 0.416, 0.69, x + 0.416, 2.416, back + 0.104, 0x324343, 9.375)
  box(x + 0.33, 0.89, back + 0.09, x + 0.378, 1.3, back + 0.187, brass)
  box(x - 0.86, 2.75, back, x + 0.86, 3.23, -0.19, bronze)
  lettering(f, 'TREMONT BRANCH', x, 2.976, -0.166, 1.45, 0.132, 0xf5dfb0, 1, 0)
  for (const y of [3.23, 3.362]) box(x - 0.86, y, back, x + 0.86, y + 0.073, -0.14, iron)
  // Cross the fanlight with a diamond lattice clipped to the round head.
  for (const s of [-1, 1]) {
    for (let i = -8; i <= 8; i++) {
      const t = 0.139 * i, root = Math.sqrt(2 * 0.86 ** 2 - t * t)
      const h = Math.max(-0.45, (-s * t - root) / 2), k = (-s * t + root) / 2
      if (k > h) bar(f, x + t + s * h, 3.89 + h, x + t + s * k, 3.89 + k, 0.024, -0.235, bronze)
    }
  }
}

function roof(f, ring) {
  const outline = depthPlan(ring)
  const [A, B, C, D, E, F] = outline
  const lerp = (a, b, i, value) => a.map((v, k) => v + (b[k] - v) * (value - a[i]) / (b[i] - a[i]))
  const plane = (x, d) => 11.86327 - 0.00261 * x - 0.01802 * d
  const high = (x, d) => 13.32462 - 0.00053 * x + 0.08051 * d
  const at = ([x, d], h) => [x, typeof h === 'number' ? h : h(x, d), -d]
  function top(pts, height, tint) {
    const triangles = earcut(pts.flat())
    for (let i = 0; i < triangles.length; i += 3) {
      f.face(triangles.slice(i, i + 3).map((j) => at(pts[j], height)), tint, 5)
    }
  }
  function sides(pts, h, base = -0.64) {
    for (let i = 1; i < pts.length; i++) {
      const a = pts[i - 1], b = pts[i]
      f.face([at(a, base), at(b, base), at(b, h), at(a, h)], brick, 0, 0.78)
    }
  }
  // Deep cut behind the narrow bay, a small intermediate roof beyond,
  // and the much higher rear volume that follows the mapped dogleg.
  const g = lerp(A, F, 1, 8.55), j = lerp(A, F, 1, 14.12), k = lerp(F, E, 0, 4.38)
  const p = [4.38, 8.55], q = [4.38, 14.12], low = 6.4, mid = 10.37
  const l = lerp(F, E, 0, 6.35), r = lerp(D, C, 0, 22.08), s = [6.35, 15], t = [22.08, 15]
  top([A, B, C, r, t, s, l, k, p, g], plane, 0x817b71)
  top([g, p, q, j], low, 0x766b60)
  top([j, q, k, F], mid, 0x867767)
  top([s, t, r, D, E, l], high, 0x92887c)
  sides([B, C, r], plane)
  sides([r, D, E, l], high)
  sides([l, k], plane)
  sides([k, F, j], mid)
  sides([j, g], low)
  sides([g, A], plane)
  sides([g, p, q], plane, low)
  sides([j, q], mid, low)
  sides([q, k], plane, mid)
  sides([l, s, t, r], high, plane)
  for (const [x, d, w, h, y] of [[8.64, 8.1, 1.33, 3, 13.5], [11.78, 8.24, 1.2, 1.68, 13.26],
    [15.18, 7.44, 1.58, 3.38, 13.5], [21.12, 19.77, 0.82, 0.94, 17.21]]) {
    f.box(x, y > 16 ? 14.57 : 11.55, -d - h, x + w, y - 0.11, -d, 0x806356)
    f.box(x - 0.04, y - 0.11, -d - h - 0.04, x + w + 0.04, y, -d + 0.04, shade)
  }
  f.box(0, 11.74, -0.36, 4.36, 12.35, -0.147, fired)
  f.box(4.36, 11.74, -0.36, f.length, 12.35, -0.002, fired)
}

export function draw(batch, { ring }) {
  const f = rowFrame(batch, ring[0], ring[1], -0.68)
  roof(f, ring)
  wall(f, 0, 4.36, bays.slice(0, 1), -0.145)
  wall(f, 4.36, f.length, bays.slice(1), 0)
  for (const [x, h] of [[0, 11.87], [4.36, 12.35]]) {
    f.face([[x, -0.64, 0], [x, h, 0], [x, h, -0.145], [x, -0.64, -0.145]], fired)
  }
  f.box(9.38, 10.11, 0.078, 18.455, 10.55, 0.13, stone)
  lettering(f, 'NEW YORK PUBLIC LIBRARY', 13.86, 10.217, 0.145, 5.91, 0.22, 0x583f32, 0.87, 0)
  for (const [x, w] of [[0.77, 0.91], [3.88, 0.72], [5.04, 1.32], [8.77, 0.76],
    [12.19, 0.87], [15.72, 0.89], [19.24, 0.87], [22.99, 1.18]]) {
    const z = x < 4.36 ? -0.145 : 0
    f.box(x - w / 2, 11.55, z - 0.07, x + w / 2, 12.39, z + 0.144, stone)
    f.box(x - w / 2 - 0.023, 12.39, z - 0.14, x + w / 2 + 0.023, 12.45, z + 0.181, shade)
  }
  // Narrow folded banner at the right of the reading-room window.
  f.face([[14.61, 6.15, 0.13], [14.66, 6.15, 0.13], [14.66, 7.67, 1.38], [14.61, 7.67, 1.38]], iron)
  f.face([[14.63, 6.93, 0.77], [14.63, 7.59, 1.31], [14.53, 5.53, 1.32], [14.68, 5.27, 0.9]], 0x872933)
  f.face([[14.63, 6.93, 0.77], [14.68, 5.27, 0.9], [14.83, 5.4, 0.6], [14.63, 6.58, 0.49]], 0xad3c42)
  for (const x of [12.48, 19.51]) {
    f.box(x, 12.4, -0.23, x + 0.05, 12.69, -0.17, iron)
    f.box(x - 0.126, 12.64, -0.31, x + 0.202, 12.9, -0.058, iron)
  }
}
