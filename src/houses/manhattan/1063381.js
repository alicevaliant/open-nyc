import { TILE } from '../../geo.js'
import { wallPlan } from '../../facades.js'
import { rowFrame } from '../../row-frame.js'

const red = 0xaa5645, dark = 0x70382f, roof = 0x827b72, shadow = 0x443636
const stone = 0xd3c6ae, light = 0xefe2cb, joint = 0x8e8071, metal = 0x413b37

// Hall axes run obliquely to the entrance. q crosses the nave, t follows the ridge.
function hall({ face }, { hip, deck }) {
  const [height, centre, pitch, endPitch, start, finish] = hip
  const norm = Math.hypot(1, 0.2189)
  const p = (q, t, y) => [(q + 0.2189 * t) / norm, y, (0.2189 * q - t) / norm]
  const radius = 20.52, run = pitch * radius / endPitch, eave = height - pitch * radius
  const a = centre - radius, b = centre + radius, f = start - run, r = finish + run
  const ridgeA = p(centre, start, height), ridgeB = p(centre, finish, height)
  face([p(a, f, eave), p(b, f, eave), ridgeA], roof, 5)
  face([p(a, r, eave), p(b, r, eave), ridgeB], roof, 5)
  for (const q of [a, b]) {
    face([p(q, f, eave), p(q, r, eave), ridgeB, ridgeA], roof, 5, q === a ? 1 : 0.84)
    face([p(q, f, deck), p(q, r, deck), p(q, r, eave), p(q, f, eave)], red, 0, 0.73)
  }
  for (const t of [f, r]) {
    face([p(a, t, deck), p(b, t, deck), p(b, t, eave), p(a, t, eave)], red, 0, 0.83)
  }
  // Cross-section at the back includes both low lean-tos.
  const profile = [[0, 15.18], [7.1, deck], [48.7, deck], [54.92, 15.25]]
  for (let i = 1; i < profile.length; i++) {
    const [q, y] = profile[i - 1], [Q, Y] = profile[i]
    face([p(q, 22, y), p(Q, 22, Y), p(Q, 142.06, Y), p(q, 142.06, y)], roof, 5)
    for (const t of [22, 142.06]) {
      face([p(q, t, -1), p(Q, t, -1), p(Q, t, Y), p(q, t, y)], red, 0, 0.75)
    }
  }
  for (const [q, y] of [profile[0], profile[3]]) {
    face([p(q, 22, -1), p(q, 142.06, -1), p(q, 142.06, y), p(q, 22, y)], red, 0, 0.73)
  }
  // A separate low entrance block reaches the hall along the mapped turret folds.
  const plan = [[0, 0], [15.737, 0.44], [17.692, 2.213], [21.42, 2.031], [22.024, 0.903],
    [34.336, 0.961], [35.596, 1.999], [39.021, 2.381], [40.23, 0.124], [56.269, 0]]
  const front = (i, h) => [plan[i][0], h, plan[i][1]]
  const rear = (i, h) => p((plan[i][0] + 0.2189 * plan[i][1]) / norm, 22, h)
  for (let i = 0; i < 9; i++) {
    const h = i === 0 || i === 8 ? 15.46 : 16.9
    face([front(i, h), front(i + 1, h), rear(i + 1, h), rear(i, h)], roof, 5)
  }
  for (const i of [0, 1, 8, 9]) {
    const y = i === 1 || i === 8 ? 15.46 : -1, h = y > 0 ? 16.9 : 15.46
    face([front(i, y), rear(i, y), rear(i, h), front(i, h)], red, 0, 0.82)
  }
}

// Use the ordinary blank masonry bond only; openings and voussoirs are geometry.
function wall(batch, a, b) {
  const frame = rowFrame(batch, a, b, -0.68), w = frame.length
  // Use the entrance width throughout: short turret facets would otherwise get side windows.
  const kind = wallPlan(12.31, 17.7, 1, 12.31, 5, 0, 'blank').code
  function brick(points) {
    const ids = points.map(([x, y]) => {
      const at = (i) => (a[i] + (b[i] - a[i]) * x / w) * TILE / 4096
      return batch.vertex(at(0), y - 0.68, at(1), red, 3, kind, x / 2.39)
    })
    batch.quad(...ids)
  }
  return { ...frame, brick }
}

function entrance({ face, box, brick, length: w }, { spring: h, opening: r }) {
  const c = w / 2, outer = 4.58, n = 21
  const arc = (a, radius, z) => [c + radius * Math.cos(a), h + radius * Math.sin(a), z]
  for (let i = 0; i < n; i++) {
    const a = i * Math.PI / n, b = (i + 1) * Math.PI / n
    const start = arc(a, r, 0), end = arc(b, r, 0)
    brick([start, end, [end[0], 16.9], [start[0], 16.9]])
    // Each ring returns to the inside, not just a drawn outline over solid brick.
    function band(lo, hi, z, t, color, gap = 0) {
      face([arc(a + gap, lo, z), arc(b - gap, lo, z), arc(b - gap, hi, t), arc(a + gap, hi, t)], color)
    }
    band(r, r, -2.17, 0.2, joint)
    band(r, 2.65, 0.2, 0.41, stone)
    band(2.65, 4.31, 0.41, 0.41, joint)
    band(2.69, 4.27, 0.53, 0.53, i % 3 === 1 ? stone : light, 0.009)
    band(2.69, 2.69, 0.41, 0.53, joint, 0.009)
    band(4.27, 4.27, 0.41, 0.53, stone, 0.009)
    for (const t of [a + 0.009, b - 0.009]) {
      face([arc(t, 2.69, 0.41), arc(t, 4.27, 0.41), arc(t, 4.27, 0.53), arc(t, 2.69, 0.53)], joint)
    }
    band(4.31, 4.38, 0.41, 0.56, light)
    band(4.38, outer, 0.56, 0.31, stone)
    band(outer, outer, 0.31, 0, joint)
    face([[c, h, -2.08], arc(a, 1.93, -2.08), arc(b, 1.93, -2.08)], 0x243143, 9.5)
    band(1.93, 2.04, -2.02, -2.02, metal)
  }
  for (const s of [-1, 1]) {
    const point = (x) => c + s * x
    const slab = (a, b, y, Y, z, Z, color) =>
      box(point(s === 1 ? a : b), y, z, point(s === 1 ? b : a), Y, Z, color)
    brick([[point(r), -1], [point(c), -1], [point(c), 16.9], [point(r), 16.9]])
    slab(r, r + 0.31, -0.6, h, -2.17, 0.2, stone)
    slab(2.65, outer, -0.64, h, -0.03, 0.4, joint)
    for (let j = 0; j < 9; j++) {
      const y = h - (j + 1) * 0.57
      slab(2.68, 4.27, y, y + 0.514, 0.4, 0.53, j % 3 === 0 ? stone : light)
      slab(4.27, j % 2 ? outer : 4.8, y, y + 0.57, 0.34, 0.44, stone)
    }
    slab(4.52, 5.73, h, h + 0.44, -0.04, 0.28, stone)
    slab(4.56, 5.72, h + 0.42, h + 0.52, -0.04, 0.34, light)
    slab(4.7, c, -0.33, 1.81, -0.04, 0.1, stone)
  }
  box(c - r, -0.7, -2.36, c + r, h + r, -2.17, shadow)
  box(c - r, 3.55, -2.17, c + r, 4.22, -1.93, joint)
  box(c - r, 5.71, -2.17, c + r, h, -1.89, metal)
  for (let j = 0; j < 4; j++) {
    const x = c - 2 + j
    box(x, 0.6, -2.17, x + 1, 3.38, -2.02, joint)
    box(x + 0.056, 0.78, -2.02, x + 0.945, 3.27, -1.98, 0x34414b, 9.5)
    const handle = x + (j % 2 ? 0.16 : 0.84)
    box(handle, 1.45, -1.98, handle + 0.044, 2.05, -1.88, stone)
  }
  box(c - 4.52, -0.35, -2.17, c + 4.52, 0.66, 1.64, joint)
  for (let i = 0; i < 3; i++) box(c - 4.52, -0.35, 1.64 + i * 0.3, c + 4.52, 0.495 - i * 0.165, 1.94 + i * 0.3, stone)
  for (const x of [c - 3.15, c, c + 3.15]) {
    for (const z of [0.75, 1.65, 2.47]) box(x, 0.14, z, x + 0.044, z === 2.47 ? 1.02 : 1.54, z + 0.045, metal)
    box(x, 1.51, 0.75, x + 0.044, 1.56, 1.68, metal)
    for (const dx of [0, 0.044]) {
      face([[x + dx, 1.51, 1.68], [x + dx, 0.96, 2.52], [x + dx, 1.02, 2.52], [x + dx, 1.56, 1.68]], metal)
    }
  }
}

function windows({ box, length: w }) {
  const centre = w / 2
  for (const x of [1.28, w - 1.28]) {
    box(x - 0.6, 8.57, 0, x + 0.6, 10.29, 0.09, shadow)
    box(x - 0.47, 8.74, 0.09, x + 0.47, 10.11, 0.11, 0x667d8a, 9.5)
    for (const d of [-0.16, 0.16]) box(x + d, 8.74, 0.11, x + d + 0.03, 10.11, 0.16, metal)
    for (const h of [8.92, 9.37, 9.77]) box(x - 0.47, h, 0.11, x + 0.47, h + 0.04, 0.16, metal)
    box(x - 0.7, 8.51, 0.02, x + 0.7, 8.69, 0.22, stone)
    box(x - 0.68, 10.26, 0, x + 0.68, 10.72, 0.19, light)
  }
  for (const y of [12.08, 13.76]) box(centre - 4, y, 0, centre + 4, y + 0.38, 0.135, light)
  for (let i = -2; i <= 2; i++) {
    const x = centre + 1.535 * i
    box(x - 0.54, 11.81, 0.01, x + 0.54, 14.46, 0.16, light)
    box(x - 0.25, 12.45, 0.16, x + 0.25, 14.08, 0.19, joint)
    box(x - 0.18, 12.49, 0.19, x + 0.18, 13.9, 0.21, 0x39333a, 9.5)
  }
}

function turret({ box, length: w }, flat) {
  for (const x of flat ? [w * 0.26, w * 0.48, w * 0.7] : [w * 0.5]) {
    box(x - 0.19, 5.85, 0, x + 0.19, 14.15, 0.036, dark)
    box(x - 0.19, 5.85, 0.035, x + 0.19, 6.38, 0.09, stone)
    if (flat) {
      box(x - 0.19, 2.91, 0, x + 0.19, 3.36, 0.1, stone)
      box(x - 0.18, 3.36, 0, x + 0.18, 5.03, 0.05, 0x302b2c, 9.5)
    }
    for (const [y, h] of [[7.72, 8.94], [11.05, 14.15]]) {
      box(x - 0.17, y, 0.036, x + 0.17, h, 0.051, 0x3e3940, 9.5)
      box(x - 0.17, (y + h) / 2, 0.05, x + 0.17, (y + h) / 2 + 0.05, 0.09, metal)
    }
    for (const t of [x - 0.23, x + 0.19]) box(t, 5.85, 0, t + 0.04, 14.15, 0.08, red)
  }
}

function parapet({ box, length: w }) {
  for (const [y, h, z, color] of [[14.54, 14.74, 0.11, dark], [14.74, 14.86, 0.19, red],
    [14.86, 14.99, 0.24, dark], [14.99, 15.09, 0.29, red], [16.88, 17.18, 0.06, light],
    [17.18, 17.57, 0, red], [17.57, 17.69, 0.08, stone]]) box(0, y, -0.32, w, h, z, color)
  const count = Math.max(1, Math.round(w / 1.49))
  for (let i = 0; i < count; i++) {
    const x = w * (i + 0.5) / count
    box(x - 0.156, 15.04, 0, x + 0.156, 15.23, 0.31, light)
    if (i % 2 === 0) {
      box(x - 0.12, 16.76, -0.35, x + 0.12, 17.75, 0.13, light)
      box(x - 0.23, 16.75, 0, x + 0.23, 16.91, 0.21, joint)
    }
  }
}

export function draw(batch, { ring, fit }) {
  hall(rowFrame(batch, ring[0], ring[9], -0.68), fit)
  for (let i = 0; i < 9; i++) {
    const f = wall(batch, ring[i], ring[i + 1])
    const turretZone = i > 0 && i < 8
    if (i === 4) {
      entrance(f, fit)
      windows(f)
    } else {
      const height = turretZone ? 16.9 : 15.46
      f.brick([[0, -1], [f.length, -1], [f.length, height], [0, height]])
      f.box(0, -0.5, 0, f.length, 1.81, 0.1, stone)
      if (turretZone) turret(f, i === 2 || i === 6)
      else f.box(0, 15.44, -0.31, f.length, 15.69, 0.14, stone)
    }
    if (turretZone) parapet(f)
  }
}
