import earcut from 'earcut'
import { TILE } from '../../geo.js'
import { rowFrame } from '../../row-frame.js'
import { wallPlan } from '../../facades.js'

const brick = 0xae6451, dark = 0x683833, terra = 0xa33e2e, lip = 0xc06349
const glass = 0x4e565d, metal = 0x393435, stone = 0xb7b2ab, slate = 0x586575
const center = 10.947

function arc(x, y, r, n, a = Math.PI) {
  return Array.from({ length: n + 1 }, (_, i) => [x + r * Math.cos(i * a / n), y + r * Math.sin(i * a / n)])
}
function opening(x, base, spring, r, n = 12) {
  return [[x + r, base], ...arc(x, spring, r, n), [x - r, base]]
}
function ribbon({ face }, path, other, z, front, tint, light = 1) {
  for (let i = 1; i < path.length; i++) {
    face([[...path[i - 1], z], [...path[i], z], [...other[i], front], [...other[i - 1], front]], tint, 0, light)
  }
}
function surround(f, x, y, r, width, z, front, tint) {
  const edge = arc(x, y, r, 16)
  ribbon(f, edge, edge, z, front, dark)
  ribbon(f, edge, arc(x, y, r + width, 16), front, front, tint)
  const rim = arc(x, y, r + width, 16)
  ribbon(f, rim, rim, z, front, tint, 0.8)
}

// Keep one brick phase across all the reveals and gable slopes.
function facade(m, ring, boundary, holes, z) {
  const [a, b] = ring
  const angle = Math.atan2(b[1] - a[1], b[0] - a[0])
  const u = Math.cos(angle), v = Math.sin(angle)
  const bond = wallPlan(21.894, 22, 1, 21.894, 5, 0, 'blank')
  const path = [...boundary], cuts = []
  for (const hole of holes) {
    cuts.push(path.length)
    path.push(...hole)
  }
  const ids = path.map(([x, y]) => m.vertex(
    a[0] * TILE / 4096 + u * x - v * z, y - 0.68, a[1] * TILE / 4096 + v * x + u * z,
    brick, 3, bond.code, x / 2.4,
  ))
  for (const i of earcut(path.flat(), cuts)) m.indices.push(ids[i])
}

function pane(f, hole, z, tint) {
  const path = [...hole, hole[0]]
  ribbon(f, path, path, z, 0, dark, 0.7)
  for (let i = 2; i < hole.length; i++) {
    f.face([[...hole[0], z], [...hole[i - 1], z], [...hole[i], z]], tint, 9.375)
  }
}

function rose(f, x, y, hole) {
  pane(f, hole, -0.31, 0x8492a2)
  for (const [r, R, z, d, tint] of [
    [2.02, 2.14, 0, 0.084, dark], [2.14, 2.56, 0.084, 0.152, terra],
    [2.56, 2.64, 0.152, 0.26, lip], [2.64, 2.73, 0.26, 0.22, terra], [2.73, 2.73, 0.22, 0, dark],
  ]) ribbon(f, arc(x, y, r, 48, 2 * Math.PI), arc(x, y, R, 48, 2 * Math.PI), z, d, tint)
  for (let i = 0; i < 12; i++) {
    const a = i * Math.PI / 6, u = x + 1.55 * Math.cos(a), v = y + 1.55 * Math.sin(a)
    ribbon(f, arc(u, v, 0.365, 16, 2 * Math.PI), arc(u, v, 0.414, 16, 2 * Math.PI), -0.27, -0.27, 0x566070)
  }
  for (const t of [-1.2, 0, 1.2]) {
    const dy = Math.sqrt(2.02 ** 2 - t * t)
    f.box(x + t - 0.024, y - dy, -0.26, x + t + 0.024, y + dy, -0.19, stone)
  }
  f.box(x - 2.02, y - 0.025, -0.25, x + 2.02, y + 0.025, -0.18, stone)
  for (const s of [-1, 1]) {
    f.box(x - 0.151, y + s * 2.45 - 0.35, 0.04, x + 0.151, y + s * 2.45 + 0.35, 0.325, terra)
    f.box(x + s * 2.45 - 0.35, y - 0.139, 0.04, x + s * 2.45 + 0.35, y + 0.139, 0.325, terra)
  }
}

function windows(m, f, ring, boundary, fit) {
  const { box } = f, { roseHeight, slit, pairs } = fit
  const eye = arc(center, roseHeight, 2.02, 48, 2 * Math.PI).slice(1)
  const holes = [eye]
  rose(f, center, roseHeight, eye)
  for (const s of [-1, 1]) {
    const x = center + s * slit
    const hole = opening(x, 3.26, 8.07, 0.245)
    holes.push(hole)
    pane(f, hole, -0.293, glass)
    surround(f, x, 8.07, 0.245, 0.232, 0, 0.144, terra)
    box(x - 0.515, 3.052, -0.31, x + 0.515, 3.26, 0.185, lip)
    for (const t of [-1, 1]) {
      const edge = x + t * 0.351
      box(edge - 0.106, 3.26, -0.015, edge + 0.106, 8.08, 0.102, terra)
      const u = center + s * pairs + 0.302 * t
      const pair = opening(u, 8.586, 9.596, 0.221)
      holes.push(pair)
      pane(f, pair, -0.342, metal)
      surround(f, u, 9.596, 0.221, 0.074, 0, 0.06, dark)
    }
    box(x - 0.55, 8.003, -0.021, x + 0.55, 8.134, 0.21, terra)
    box(x - 0.245, 6.504, -0.266, x + 0.245, 6.619, -0.183, metal)
    box(center + s * pairs - 0.067, 8.381, -0.039, center + s * pairs + 0.067, 9.6, 0.17, terra)
    for (const dx of [1.01, -1.12]) {
      const u = x + s * dx
      box(u - 0.721, 6.461, -0.028, u + 0.721, 6.814, 0.086, terra)
    }
  }
  // Narrow slots in the upper arcature. The descending wing arches are blind.
  for (let i = -5; i <= 5; i++) {
    const x = center + i * 0.818, y = 19.197 - Math.abs(i) * 0.532
    const slot = opening(x, y - 0.81, y - 0.084, 0.05, 6)
    holes.push(slot)
    pane(f, slot, -0.119, metal)
    surround(f, x, y, 0.235, 0.082, 0, 0.11, dark)
    if (i) {
      const u = x - Math.sign(i) * 0.402
      box(u - 0.105, y - 0.35, 0, u + 0.105, y + 0.473, 0.191, dark)
      box(u - 0.154, y + 0.33, 0.045, u + 0.154, y + 0.493, 0.257, brick)
    }
  }
  for (const s of [-1, 1]) for (let i = 0; i < 5; i++) {
    const x = center + s * (6.794 + i * 0.589), y = 11.014 - 0.382 * i
    surround(f, x, y, 0.218, 0.074, 0, 0.094, dark)
    if (i) box(x - s * 0.294 - 0.089, y - 0.117, -0.01, x - s * 0.294 + 0.089, y + 0.163, 0.187, terra)
  }
  facade(m, ring, boundary, holes, 0)
}

function entrance(m, f, ring, fit) {
  const { box, face } = f, spring = 4.646, z = 1.285, step = 1.536
  const holes = []
  for (const s of [-1, 0, 1]) {
    const x = center + s * fit.doorPitch, r = s ? 1.18 : 1.416
    const hole = opening(x, 1.13, spring, r, 16)
    holes.push(hole)
    ribbon(f, hole, hole, 0.025, z, dark, 0.76)
    surround(f, x, spring, r, 0.177, z, z + 0.113, terra)
    surround(f, x, spring, r + 0.186, 0.104, z, z + 0.073, lip)
    const fan = arc(x, spring, r, 16)
    for (let i = 1; i < fan.length; i++) {
      face([[x, spring, 0.036], [...fan[i - 1], 0.036], [...fan[i], 0.036]], glass, 9.375)
    }
    for (let i = -4; i <= 4; i++) {
      const dx = i * r / 5
      box(x + dx - 0.021, spring, 0.045, x + dx + 0.021, spring + Math.sqrt(r * r - dx * dx), 0.091, metal)
    }
    box(x - r, step, 0.01, x + r, spring, 0.109, 0x64372d)
    box(x - r, spring - 0.224, 0.027, x + r, spring, 0.182, dark)
    for (let j = 0; j < 4; j++) for (let i = 0; i < 6; i++) {
      const u = x + r * (j / 2 - 0.75), y = step + 0.25 + 0.451 * i
      face([[u - 0.143, y, 0.126], [u + 0.143, y, 0.126], [u + 0.143, y + 0.272, 0.126], [u - 0.143, y + 0.272, 0.126]], metal)
    }
    box(x - 0.035, step, 0.084, x + 0.035, spring - 0.211, 0.173, dark)
    box(x - r, step - 0.141, 0.11, x + r, step, z + 0.15, stone)
  }
  const l = center - 5.15, r = center + 5.15
  facade(m, ring, [[l, 0], [r, 0], [r, 7.086], [center + 1.84, 7.086], [center, 8.607],
    [center - 1.84, 7.086], [l, 7.086]], holes, z)
  box(l, -0.34, -0.08, r, step - 0.144, z + 0.145, dark)
  box(l, 7.937, -0.01, r, 8.587, 0.256, terra)
  for (const s of [-1, 1]) {
    const edge = center + s * 5.526, p = center + s * fit.doorPitch * 0.52
    for (const [x, w] of [[edge, 0.563], [p, 0.463]]) {
      box(x - w, -0.18, -0.042, x + w, x === edge ? 7.91 : spring, z + 0.03, terra)
      box(x - w - 0.091, spring - 0.071, 0.01, x + w + 0.091, spring + 0.095, z + 0.19, lip)
      box(x - w - 0.093, 1.193, -0.031, x + w + 0.093, step, z + 0.167, dark)
    }
    box(p - 0.063, 2.153, z, p + 0.063, 4.347, z + 0.072, brick)
    box(p - 0.242, 3.641, z, p + 0.242, 3.792, z + 0.072, brick)
    box(p - 0.22, 5.988, z - 0.06, p + 0.22, 7.57, z + 0.396, terra)
    for (const [y, w] of [[6.436, 0.315], [7.52, 0.37], [7.76, 0.279], [7.979, 0.135]]) {
      box(p - w, y, z - 0.16, p + w, y + 0.193, z + w + 0.147, lip)
    }
    const path = [[center, 8.624], [center + s * 1.95, 7.014]]
    ribbon(f, path, path, 0.122, 1.58, terra)
    ribbon(f, path, path.map(([x, y]) => [x, y + 0.205]), 1.58, 1.58, lip)
    for (const t of [-1, 1]) {
      const cap = [[edge, 8.5], [edge + t * 0.68, 7.897]]
      ribbon(f, cap, cap, -0.12, 1.606, lip)
      face([[edge - t * 0.003, 7.878, 1.61], [edge, 8.501, 1.61], [edge + t * 0.646, 7.878, 1.61]], terra)
    }
    const a = center + s * 1.756, b = center + s * 5.134
    face([[a, 7.075, z], [b, 7.075, z], [b, 8.091, 0.16], [a, 8.091, 0.16]], slate, 5)
    for (let i = 0; i < 14; i++) {
      const x = a + (b - a) * i / 14
      face([[x, 7.101, z], [x + 0.05, 7.101, z], [x + 0.05, 8.117, 0.16], [x, 8.117, 0.16]], 0x768492)
    }
    for (const u of [p, center + s * 4.926]) {
      for (const t of [1.529, 4.06]) {
        const y = t === 1.529 ? 1.491 : 0.124
        box(u - 0.031, y - 0.08, t - 0.031, u + 0.031, y + 0.906, t + 0.031, metal)
      }
      const line = [[u, 2.382, 1.519], [u, 1.019, 4.076]]
      face([...line, ...line.map(([x, y, z]) => [x, y + 0.046, z]).reverse()], metal)
      face([...line, ...line.map(([x, y, z]) => [x + 0.049, y, z]).reverse()], metal)
    }
  }
  for (let i = 0; i < 9; i++) {
    box(l, -0.197, 1.427 + i * 0.315, r, step * (1 - i / 9), 1.742 + i * 0.315, stone)
  }
}

function roofs(f, plan) {
  const { face, box } = f
  // Follow the two notches of the western annex and the rear taper.
  const point = (i, h) => [plan[i][0], h, -plan[i][1]]
  for (let i = 1; i < plan.length; i++) {
    const j = (i + 1) % plan.length
    const h = i >= 2 && i <= 7 ? 15.55 : i === 1 || i === 15 ? 9.76 : 6.95
    face([point(i, -0.53), point(j, -0.53), point(j, h), point(i, h)], brick, 0, i % 2 ? 0.88 : 0.75)
  }
  for (const [path, h] of [[[2, 3, 4, 5, 6, 7, 8, 9], 15.55], [[9, 10, 11, 12, 13, 14, 15, 2], 6.95]]) {
    const ids = earcut(path.flatMap(i => plan[i]))
    for (let i = 0; i < ids.length; i += 3) face(ids.slice(i, i + 3).map(j => point(path[j], h)), slate, 5)
  }
  // Cross two pairs of roof planes, leaving the lower aisles under the clerestory.
  const ridge = [11.078, 21.267], rear = 32.503
  for (const s of [-1, 1]) {
    const x = ridge[0] + s * 6.39, y = ridge[1] - 0.743 * 6.39
    const e = s < 0 ? -0.226 : 21.617
    const aisle = u => s < 0 ? 9.782 + 0.633 * u : 25.403 - 0.715 * u
    face([[...ridge, -0.019], [x, y, -0.019], [x, y, -rear], [...ridge, -rear]], slate, 5, s < 0 ? 0.84 : 1)
    face([[x, y, -0.019], [x, y, -rear], [x, 7, -rear], [x, 7, -0.019]], brick)
    face([[...ridge, -rear], [x, y, -rear], [x, 6.89, -rear], [ridge[0], 6.89, -rear]], brick)
    // Close the parapet down to the roof without blocking the recessed glazing.
    face([[center, 21.91, -0.021], [center + s * 5.548, 18.421, -0.021],
      [x, y - 0.046, -0.021], [ridge[0], ridge[1] - 0.03, -0.021]], brick)
    face([[x, aisle(x), -0.015], [e, aisle(e), -0.015], [e, aisle(e), -rear], [x, aisle(x), -rear]], slate, 5)
    face([[x, aisle(x), -rear], [e, aisle(e), -rear], [e, 6.88, -rear], [x, 6.88, -rear]], brick)
    face([[x, 14.05, -0.017], [e, 11.03, -0.017], [e, aisle(e) - 0.01, -0.017], [x, aisle(x) - 0.01, -0.017]], brick)
    face([[e, aisle(e), -0.015], [e, 6.81, -0.015], [e, 6.81, -rear], [e, aisle(e), -rear]], brick)
    const d = 22.75 + s * 6.44
    face([[-3.67, 21.31, -22.75], [25.131, 21.31, -22.75], [25.131, 16.48, -d], [-3.67, 16.48, -d]], slate, 5)
    face([[-3.67, 16.48, -d], [25.131, 16.48, -d], [25.131, 6.89, -d], [-3.67, 6.89, -d]], brick)
    for (const t of [-3.67, 25.131]) {
      face([[t, 21.31, -22.75], [t, 16.48, -d], [t, 6.88, -d], [t, 6.88, -22.75]], brick)
    }
  }
  // Sparse high returns constrain a small crown over the crossing, not its ornament.
  const pt = (i, r, y) => [10.924 + Math.cos(i * Math.PI / 4) * r, y, -22.61 + Math.sin(i * Math.PI / 4) * r]
  for (let i = 0; i < 8; i++) {
    for (const [r, y, R, h] of [[1.61, 19.46, 1.61, 23.84], [1.61, 23.84, 0.62, 25.47], [0.62, 25.47, 0.06, 27.52]]) {
      face([pt(i, r, y), pt(i + 1, r, y), pt(i + 1, R, h), pt(i, R, h)], y < 21 ? brick : slate, 5, i % 2 ? 0.9 : 1)
    }
  }
  box(10.849, 27.39, -22.685, 10.999, 27.523, -22.535, metal)
}

function gable(f) {
  const { box } = f
  for (const s of [-1, 1]) {
    const x = center + s * 5.515, e = center + s * 10.46
    box(x - 0.671, -0.331, -0.797, x + 0.671, 18.488, 0.172, brick)
    box(e - 0.43, -0.256, -0.728, e + 0.43, 11.097, 0.136, brick)
    for (const [u, width, h] of [[x, 0.703, 18.48], [e, 0.449, 11.08]]) {
      box(u - width, h - 0.308, -1.076, u + width, h, 0.232, dark)
      box(u - width - 0.119, h, -1.136, u + width + 0.119, h + 0.212, 0.34, terra)
      box(u - width - 0.189, h + 0.212, -1.222, u + width + 0.189, h + 0.344, 0.414, lip)
    }
    for (const [y, w, h] of [[18.824, 0.466, 20.802], [20.802, 0.568, 21.074], [21.074, 0.399, 21.601]]) {
      box(x - w, y, -0.77 - w, x + w, h, w - 0.77, y < 20 ? brick : dark)
    }
    box(e - 0.216, 11.424, -0.583, e + 0.216, 11.811, -0.151, terra)
    box(e - 0.112, 11.811, -0.482, e + 0.112, 12.08, -0.258, terra)
    for (const [path, tint] of [
      [[[center, 21.849], [x, 18.342]], dark],
      [[[e, 11.047], [x, 14.152]], terra],
    ]) {
      const rim = path.map(([u, v]) => [u, v + 0.312])
      ribbon(f, path, rim, 0.269, 0.37, tint)
      ribbon(f, rim, rim, -0.676, 0.37, lip)
      ribbon(f, path, path, -0.492, 0.269, dark)
    }
    for (let i = 0; i < 10; i++) {
      const u = center + s * (0.211 + 0.503 * i), y = 21.829 - Math.abs(u - center) * 0.636
      box(u - 0.106, y - 0.327, -0.051, u + 0.106, y, 0.27, dark)
    }
    const a = center + s * 8.461
    box(a - 2.423, 1.916, -0.018, a + 2.423, 2.232, 0.221, terra)
    box(a - 2.426, 2.232, -0.021, a + 2.426, 2.315, 0.251, lip)
  }
  box(center - 0.361, 21.818, -0.802, center + 0.361, 22.685, 0.253, dark)
  box(center - 0.075, 22.676, -0.358, center + 0.075, 24.159, -0.185, 0x61959b)
  box(center - 0.483, 23.568, -0.359, center + 0.483, 23.718, -0.186, 0x61959b)
}

export function draw(m, { ring, fit }) {
  const f = rowFrame(m, ring[0], ring[1], -0.68)
  roofs(f, fit.plan)
  windows(m, f, ring, [[0, -0.53], [f.length, -0.53], [f.length, 10.93], [20.984, 11.141],
    [16.495, 14.024], [16.495, 18.441], [center, 21.931], [5.399, 18.441], [5.399, 14.024],
    [0.91, 11.141], [0, 10.93]], fit)
  gable(f)
  entrance(m, f, ring, fit)
}
