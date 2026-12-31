import earcut from 'earcut'
import { TILE } from '../../geo.js'
import { brickFace, rowFrame } from '../../row-frame.js'
import { panel } from '../../kit/panel.js'
import { roundel } from '../../kit/roundels.js'
import { bars } from '../../kit/bars.js'
import { trimBands } from '../../kit/trim.js'

const brick = 0x89594b, shade = 0x67443c, stone = 0x986c56, slate = 0x57525a,
  border = 0x493430, oak = 0x784736, cream = 0xe5d5af, iron = 0x312728
const rect = (l, y, r, h) => [[l, y], [r, y], [r, h], [l, h]]
function fill(points, holes, put) {
  const ids = earcut(points.flat(), holes)
  for (let i = 0; i < ids.length; i += 3) put(ids.slice(i, i + 3).map(j => points[j]))
}

function roofs(f, ring) {
  const { box, face, length: w } = f
  const [a, b] = ring[0], unit = TILE / 4096
  const p = ring.map(([x, z]) => [(x - a) * unit, (b - z) * unit])
  function volume(plan, level, skip = 0, bottom = 1.75, color = shade, light = 0.43) {
    const top = ([x, d]) => [x, level(x, d), -d]
    fill(plan, [], tri => face(tri.map(top), slate, 5, light))
    for (let i = skip; i < plan.length; i++) {
      const u = top(plan[i]), v = top(plan[(i + 1) % plan.length])
      face([u, v, [v[0], bottom, v[2]], [u[0], bottom, u[2]]], color)
    }
  }
  // The low rear roof follows every jog of the city outline. Set the plinth
  // back at the tower door so its passage stays open below the roof datum.
  volume([p[0], [11.96, 0], [11.96, 0.65], [w, 0.65], ...p.slice(2)], () => 1.75, 0, -0.65, shade, 1)
  face([[w, -0.65, 0], [w, -0.65, -0.65], [w, 1.75, -0.65], [w, 1.75, 0]], shade)
  const back = x => p[11][1] - Math.max(0, x - p[11][0]) / 47
  for (const [l, r] of [[0, 5.69], [5.69, 11.96]]) {
    volume([[l, 0], [r, 0], [r, back(r)], [l, back(l)]], x => 12.75 - 1.22 * Math.abs(x - 5.69), 1)
    const point = (x, dy, z) => [x, 12.75 - 1.22 * Math.abs(x - 5.69) + dy, z]
    face([point(l, 0, -0.04), point(r, 0, -0.04), point(r, 0, 0.24), point(l, 0, 0.24)], slate, 5, 0.43)
    face([point(l, 0, 0.24), point(r, 0, 0.24), point(r, -0.33, 0.24), point(l, -0.33, 0.24)], border)
    face([point(l, -0.33, 0.24), point(r, -0.33, 0.24), point(r, -0.33, 0), point(l, -0.33, 0)], stone)
  }
  box(11.95, 1.75, -10.1, p[3][0], 5.08, -5.39, shade)
  const transept = (x, d) => 10.92 - 1.18 * Math.abs(d - 14.57)
  // Equal pitches meet the eastern hip on the two clipped corners.
  const tip = [14.32, 14.57], near = [18.416834, 10.473166], far = [18.431387, 18.681387]
  volume([[-2.71, 10.22], [11.95, 10.22], p[4], p[5], near, tip, [-2.71, 14.57]], transept)
  volume([[-2.71, 14.57], tip, far, p[8], [-2.71, 19.46]], transept)
  volume([tip, near, p[6], p[7], far], x => 10.92 - 1.18 * (x - 14.32))
  // Crosswise west wing and its smaller front gable.
  const west = (x, d) => 10.78 - 0.972 * Math.abs(d + 0.56)
  volume([p[19], p[20], [p[20][0], -0.56], [p[19][0], -0.56]], west)
  volume([[p[19][0], -0.56], [p[20][0], -0.56], [p[20][0], 4.8], [p[19][0], 4.8]], west)
  volume([[p[19][0], 4.8], [0, 4.8], [0, 10.52], [p[19][0], 10.52]], () => 5.61)
  for (const [l, r] of [[-11.35, -8.5], [-8.5, -5.65]]) {
    const edge = x => p[19][1] - (x - p[19][0]) / 25 - 0.021
    volume([[l, edge(l)], [r, edge(r)], [r, -2.7], [l, -2.7]], x => 8.86 - Math.abs(x + 8.5), 0, 5.69, brick)
  }
  box(-2.28, 1.75, -10.28, -0.01, 4.93, -p[22][1], brick)
  for (const y of [4.19, 4.91]) box(-2.3, y, -0.1, 0, y + 0.081, 3.7, stone)
  box(-1.83, 2.01, 3.58, -1.14, 3.92, 3.656, border)
  box(-1.73, 2.1, 3.643, -1.24, 3.8, 3.678, iron)
  box(-1.55, 4.9, -4.87, -0.33, 13.46, -3.41, shade)
  box(-1.64, 13.34, -4.96, -0.24, 13.51, -3.32, border)
  box(-1.5, 13.51, -4.84, -0.39, 13.69, -3.51, stone)
  box(-4.06, 1.88, 5.77, -3.4, 4.17, 5.868, border)
  box(-4.14, 1.94, 5.83, -3.33, 2.3, 6.19, 0xc6b9a6)
  // Tower returns, leaving the front for the arched portal.
  volume([[11.96, 0], [w, 0], p[2], [11.96, p[2][1]]], () => 13.19, 1, 1.75, brick)
}

function pierced(f, outline, openings) {
  const holes = []
  for (const [rim, depth, color] of openings) {
    holes.push(outline.length)
    outline.push(...rim)
    for (let i = 0; i < rim.length; i++) {
      const a = rim[i], b = rim[(i + 1) % rim.length]
      f.face([[...a, 0], [...b, 0], [...b, -depth], [...a, -depth]], shade)
    }
    fill(rim, [], tri => f.face(tri.map(p => [...p, -depth]), color))
  }
  fill(outline, holes, tri => f.face(tri.map(p => [...p, 0]), brick, brickFace))
}

const curve = (n, at) => Array.from({ length: n + 1 }, (_, i) => at(i / n))
const arc = (x, h, r, rise = r) => curve(16, t => [x + r * Math.cos(t * Math.PI), h + rise * Math.sin(t * Math.PI)])
function strip(f, path, z, thickness, color) {
  for (let i = 0; i + 1 < path.length; i++) {
    const [x, y] = path[i], [u, v] = path[i + 1]
    const k = thickness / Math.hypot(u - x, v - y), a = (v - y) * k, b = (x - u) * k
    f.face([[x, y, z], [u, v, z], [u + a, v + b, z], [x + a, y + b, z]], color)
  }
}

// The arched heads return all the way to the glass. The dark inner bead
// stands proud of its face, but behind the bar guards.
function lightHead(f, x) {
  roundel(f, { x, y: 7.34, segments: 32 }, (section, i) => {
    if (i >= 16) return
    section.disc(0.89, -0.231, 0x667282)
    section.band(0.89, -0.231, 0.85, -0.098, iron)
    section.band(0.85, -0.098, 0.94, -0.073, border)
    section.band(0.94, -0.073, 0.973, -0.29, shade)
  })
}

// Broad colour masses, not a reconstruction of the painted subjects.
// The pale ovals sit at different heights in each of the three fields.
function paintedGlass(f) {
  const indigo = 0x38496a, leaf = 0x527064, wine = 0x815363, pewter = 0x818694
  const shard = (color, ...points) => f.face(points.map(p => [...p, -0.197]), color)
  shard(wine, [3, 3.87], [3.3, 4.07], [3.73, 5.21], [3.1, 5.67])
  shard(leaf, [3.4, 4.26], [4.54, 4.04], [4.48, 5.8], [3.94, 5.55])
  shard(pewter, [3.39, 3.67], [4.47, 3.67], [4.23, 4.03], [3.71, 3.92])
  shard(indigo, [3.07, 6.34], [4.48, 6.5], [4.48, 6.83], [3.07, 6.83])
  shard(leaf, [4.95, 3.67], [5.68, 3.67], [5.87, 5.39], [5.34, 5.13])
  shard(pewter, [5.81, 3.92], [6.15, 3.86], [6.28, 5.57], [5.94, 5.53])
  shard(indigo, [6.22, 3.89], [6.46, 4.4], [6.46, 5.55], [6.33, 5.33])
  shard(0xa3a3a5, [5.34, 6.32], [5.99, 6.32], [6.3, 6.59], [5.68, 6.53])
  shard(indigo, [6.88, 4.03], [7.24, 3.89], [7.35, 5.45], [6.91, 5.31])
  shard(wine, [7.41, 3.92], [7.67, 3.92], [7.57, 5.4], [7.38, 5.23])
  shard(leaf, [7.98, 4.35], [8.39, 4.61], [8.37, 5.09], [7.84, 5.27])
  shard(indigo, [6.91, 5.88], [8.37, 5.92], [8.37, 6.26], [6.91, 6.22])
  for (const [x, y] of [[3.27, 5.75], [3.58, 5.19], [4.16, 5.85], [6.04, 5.77], [7.46, 5.48], [8.1, 5.29]]) {
    roundel(f, { x, y, scaleX: 0.83, segments: 9 }, section => {
      section.disc(0.128, -0.183, 0xa69470)
      section.band(0.128, -0.183, 0.196, -0.183, 0xc9b896)
    })
  }
}

function lancets(f) {
  const { box } = f
  const arch = curve(32, t => {
    const a = Math.PI * Math.min(t, 1 - t)
    return [5.69 + (t < 0.5 ? 1 : -1) * 2.87 * Math.cos(a), 7.34 + 1.61 * Math.sin(a) + 0.93 * (1 - Math.cos(a))]
  })
  const rim = [[2.82, 2.35], [8.56, 2.35], ...arch]
  pierced(f, [[0, 1.75], [11.96, 1.75], [11.96, 5.1006], [5.69, 12.75], [0, 5.8082]], [[rim, 0.29, cream]])
  strip(f, arch, 0.02, 0.159, shade)
  strip(f, arch, -0.2, -0.084, border)
  box(2.67, 2.19, -0.25, 8.71, 2.35, 0.12, shade)
  for (const x of [2.82, 4.74, 6.64, 8.56]) box(x - 0.084, 2.35, -0.29, x + 0.084, 7.34, -0.046, border)
  for (const center of [3.78, 5.69, 7.6]) {
    const left = center - 0.89, right = center + 0.89
    panel(f, left, 2.35, right, 7.34, -0.231, 0x445064)
    lightHead(f, center)
    // Dark rail and two upright divisions in each short bottom panel.
    for (const side of [-1, 1]) {
      const x = center + side * 0.41
      box(x - 0.025, 2.35, -0.232, x + 0.025, 3.56, -0.119, iron)
      panel(f, x - 0.3, 2.49, x + 0.3, 3.44, -0.21, 0x536385)
      panel(f, x - 0.3, 3.02, x + 0.3, 3.29, -0.19, 0x768085)
    }
    box(left, 6.79, -0.23, right, 6.88, -0.106, border)
    for (let row = 0; row < 8; row++) {
      const y = 2.95 + row * 0.61
      box(left - 0.05, y, -0.084, right + 0.05, y + 0.05, -0.04, 0xbfb9a9)
    }
    box(left, 3.53, -0.16, right, 3.65, -0.08, border)
  }
  paintedGlass(f)
  for (const side of [-1, 1]) {
    const foot = 5.69 + side * 0.95
    strip(f, curve(9, t => [foot - side * (0.46 * t + 1.31 * t * t), 7.38 + 2.38 * t]), -0.17, 0.072, border)
    strip(f, curve(9, t => [foot + side * (0.46 * t + 0.39 * t * t), 7.38 + 1.82 * t]), -0.159, 0.072, border)
  }
}

function entrance(f) {
  const { box, face, length: w } = f, center = 14.35, ring = arc(center, 3.67, 0.97)
  const holes = [[[[13.38, 1.21], [15.32, 1.21], ...ring], 0.56, iron]]
  for (const x of [13.69, 15.01, center]) {
    const y = x === center ? 10.68 : 6.95, h = x === center ? 11.49 : 7.75
    holes.push([[[x - 0.16, y], [x + 0.16, y], ...arc(x, h, 0.16)], 0.24, border])
    box(x - 0.285, y - 0.105, -0.21, x + 0.285, y, 0.12, stone)
  }
  pierced(f, rect(11.96, -0.65, w, 13.19), holes)
  for (let i = 0; i < 16; i++) {
    const at = (t, r, z) => [center + r * Math.cos(t * Math.PI / 16), 3.67 + r * Math.sin(t * Math.PI / 16), z]
    const j = i + 0.944
    face([at(i, 0.97, 0.1), at(j, 0.97, 0.1), at(j, 1.37, 0.1), at(i, 1.37, 0.1)], i % 2 ? stone : 0x82533c)
    face([at(i, 0.97, 0.1), at(j, 0.97, 0.1), at(j, 0.97, 0), at(i, 0.97, 0)], border)
  }
  for (const l of [12.98, 15.32]) for (let i = 0; i < 8; i++) {
    const y = 1.21 + i * 0.3075
    box(l, y, -0.02, l + 0.4, y + 0.292, 0.093, i % 2 ? 0x89583f : stone)
  }
  for (const l of [13.46, 14.37]) {
    box(l, 1.21, -0.56, l + 0.89, 3.49, -0.475, 0x8d2830)
    for (const [y, h] of [[1.42, 2.89], [3, 3.34]]) {
      panel(f, l + 0.09, y, l + 0.8, h, -0.449, 0x671f24)
      panel(f, l + 0.125, y + 0.042, l + 0.765, h - 0.042, -0.432, 0x952d35)
    }
  }
  box(13.37, 3.49, -0.56, 15.33, 3.61, -0.3, border)
  bars(f, { x: center, first: -3, count: 7, pitch: 0.212 }, (_, x) => [
    [0.023, 3.6, 3.67 + Math.sqrt(0.94 - (x - center) ** 2), -0.55, -0.46, border],
  ])
  box(14.21, 5.26, -0.014, 14.49, 5.73, 0.3, iron)
  panel(f, 14.26, 5.32, 14.44, 5.65, 0.318, cream)
  box(12.56, -0.24, -0.56, 16.14, 1.21, 0.83, stone)
  for (let i = 1; i <= 6; i++) {
    const z = 0.83 + 0.302 * i
    box(12.56, -0.18, z - 0.302, 16.14, 1.21 * (1 - i / 7), z, 0x886960)
    box(12.54, 1.144 - i * 1.21 / 7, z - 0.305, 16.16, 1.211 - i * 1.21 / 7, z + 0.022, stone)
  }
  for (const x of [12.61, 16.09]) {
    for (let i = 0; i <= 6; i += 2) box(x, 1.15 - i * 1.21 / 7, 0.78 + i * 0.302,
      x + 0.047, 2.04 - i * 1.21 / 7, 0.828 + i * 0.302, iron)
    box(x, 2.01, 0, x + 0.055, 2.075, 0.83, iron)
    for (const u of [x, x + 0.055]) face([[u, 2.075, 0.83], [u, 1.036, 2.642], [u, 0.971, 2.642], [u, 2.01, 0.83]], iron)
  }
}

function louvers(f) {
  const { box, length: w, face } = f
  trimBands(f, 0, w, [
    [13.1, 13.25, 0.064, -0.22, 0.23, border],
    [13.25, 15.98, 0, -0.215, -0.006, oak],
  ])
  panel(f, 0.06, 14.93, w - 0.06, 15.92, 0.012, cream)
  bars(f, { x: 0, first: 0.5, count: 10, span: w }, [
    [0.083, 12.65, 13.12, -0.03, 0.155, stone],
    [0.059, 12.48, 12.66, -0.03, 0.113, oak],
  ])
  for (const x of [0.13, w - 0.74]) panel(f, x, 13.39, x + 0.61, 14.79, 0.025, cream)
  for (const x of [w / 2 - 1, w / 2, w / 2 + 1]) {
    const curve = arc(x, 14.9, 0.501, 0.492)
    for (let j = 0; j < 16; j++) face([[x, 14.9, 0.03], [...curve[j], 0.03], [...curve[j + 1], 0.03]], 0x8e776d)
    strip(f, curve, 0.043, 0.036, border)
    panel(f, x - 0.316, 13.25, x + 0.316, 14.91, 0.018, iron)
    for (let j = 0; j < 13; j++) {
      const h = 13.29 + j * 0.126
      face([[x - 0.316, h, 0.089], [x + 0.316, h, 0.089], [x + 0.316, h + 0.06, 0.02], [x - 0.316, h + 0.06, 0.02]], 0xb0876f)
    }
  }
  box(-0.029, 14.875, -0.03, w + 0.029, 14.964, 0.11, border)
}

function steeple(batch, ring, f) {
  const [a, b] = ring[0], [c, d] = ring[2], left = a + 11.96 * 4096 / TILE
  const plan = [[left, b], [c, b], [c, d], [left, d]]
  plan.forEach((p, i) => louvers(rowFrame(batch, p, plan[(i + 1) % 4], -0.68)))
  f.box(11.26, 15.86, -5.7, 17.01, 15.94, 0.39, border)
  const corners = [[-1, 1], [1, 1], [1, -1], [-1, -1]]
  const rim = i => [14.135 + 2.875 * corners[i][0], 15.94, -2.655 + 3.045 * corners[i][1]]
  for (let i = 0; i < 4; i++) {
    const j = (i + 1) % 4, top = k => [13.95 + corners[k][0] * 2.326, 16.415, -2.42 + corners[k][1] * 2.326]
    f.face([rim(i), rim(j), top(j), top(i)], slate, 5, 0.43)
    f.face([top(i), top(j), [13.95, 21.79, -2.42]], slate, 5, 0.4)
  }
  f.box(13.85, 21.51, -2.52, 14.05, 21.89, -2.32, stone)
}

export function draw(batch, { ring }) {
  const frame = rowFrame(batch, ring[0], ring[1], -0.68)
  roofs(frame, ring)
  lancets(frame)
  entrance(frame)
  steeple(batch, ring, frame)
}
