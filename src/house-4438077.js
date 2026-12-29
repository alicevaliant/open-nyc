import { rowFrame } from './row-frame.js'

const wall = 0xd5cfc0, rim = 0xede7d7, shade = 0xaaa69c, roof = 0xa5a7a7
const blue = 0x2773a8, metal = 0x575861, glass = 0x211f30, wood = 0x562c24

// Each strip runs along the roof; the nave and transept have different radii.
function vault(f, center, spring, radius, begin, end, transverse = false) {
  const p = (x, y, d) => transverse ? [d, y, -x] : [x, y, -d]
  const at = (i, d, r = radius) => {
    const a = Math.PI * i / 32
    return p(center - r * Math.cos(a), spring + r * Math.sin(a), d)
  }
  for (let i = 0; i < 32; i++) {
    f.face([at(i, begin), at(i + 1, begin), at(i + 1, end), at(i, end)], roof, 5)
    for (const d of [begin, end]) {
      f.face([p(center, spring, d), at(i, d, radius - 0.19), at(i + 1, d, radius - 0.19)], wall)
      f.face([at(i, d, radius - 0.19), at(i, d), at(i + 1, d), at(i + 1, d, radius - 0.19)], rim)
    }
  }
}

// A surface of revolution sampled from the scan. Positive local z faces the street.
function turned(f, x, z, rings, count = 32) {
  const at = (i, [r, y]) => [x + r * Math.cos(i * 2 * Math.PI / count), y, z + r * Math.sin(i * 2 * Math.PI / count)]
  for (let j = 1; j < rings.length; j++) {
    const a = rings[j - 1], b = rings[j]
    for (let i = 0; i < count; i++) {
      f.face([at(i, a), at(i + 1, a), at(i + 1, b), at(i, b)], b[2], b[3] || 0, 0.92 + 0.15 * Math.cos(i * 2 * Math.PI / count))
    }
  }
}

function panel(f, l, y, r, h, z, color, kind = 0) {
  f.face([[l, y, z], [r, y, z], [r, h, z], [l, h, z]], color, kind)
}

function arch(f, x, spring, inner, outer, back, front, color, n = 20) {
  function point(i, r, z) {
    const a = Math.PI * i / n
    return [x - r * Math.cos(a), spring + r * Math.sin(a), z]
  }
  for (let i = 0; i < n; i++) {
    const a = point(i, inner, front), b = point(i + 1, inner, front)
    const c = point(i + 1, outer, front), d = point(i, outer, front)
    f.face([a, b, c, d], color)
    f.face([a, b, point(i + 1, inner, back), point(i, inner, back)], shade)
    f.face([d, c, point(i + 1, outer, back), point(i, outer, back)], color)
  }
}

function roundHead(f, x, base, spring, r, z, color, kind = 0) {
  const p = (i) => [x - r * Math.cos(i * Math.PI / 16), spring + r * Math.sin(i * Math.PI / 16), z]
  panel(f, x - r, base, x + r, spring, z, color, kind)
  for (let i = 0; i < 16; i++) f.face([[x, spring, z], p(i), p(i + 1)], color, kind)
}

function crown(f) {
  const x = 6.875, z = -15.183
  turned(f, x, z, [
    [3.02, 10], [3.02, 14.62, roof, 5], [3.14, 14.8, rim], [2.89, 14.96, shade],
    [2.89, 17.37, wall], [3.01, 17.46, rim], [3.01, 17.56, blue],
    [3.44, 18.07, blue], [3.75, 18.76, blue], [3.86, 19.53, blue],
    [3.75, 20.66, blue], [3.15, 21.37, blue], [2.55, 21.92, blue],
    [1.65, 22.69, blue], [1.05, 23.35, blue], [0.45, 24.26, blue],
    [0.15, 24.85, blue], [0.28, 24.99, blue], [0.31, 25.17, blue],
    [0.23, 25.32, blue], [0.06, 25.4, blue],
  ])
  for (let i = 0; i < 8; i++) {
    const a = i * Math.PI / 4, c = Math.cos(a), s = Math.sin(a)
    const vent = { face(points, color) {
      f.face(points.map(([u, y, v]) => [x + c * u + s * v, y, z + c * v - s * u]), color)
    } }
    roundHead(vent, 0, 15.14, 16.62, 0.48, 2.91, shade)
    for (let j = 0; j < 10; j++) panel(vent, -0.46, 15.2 + 0.141 * j, 0.46, 15.29 + 0.141 * j, 2.94, rim)
    arch(vent, 0, 16.62, 0.44, 0.53, 2.86, 2.95, rim, 10)
  }
  f.box(x - 0.07, 25.35, z - 0.07, x + 0.07, 28.83, z + 0.07, metal)
  for (const [y, r] of [[28.47, 0.41], [28.17, 0.86], [26.79, 0.52]]) {
    f.box(x - r, y - 0.066, z - 0.06, x + r, y + 0.066, z + 0.06, metal)
  }
}

// Dark glazing with rounded ends and staggered divisions across three strips.
function light(f, x, low, high, r) {
  for (const sign of [-1, 1]) {
    const y = sign > 0 ? high : low
    const p = (i, radius, z) => [x + radius * Math.cos(i * Math.PI / 16), y + sign * radius * Math.sin(i * Math.PI / 16), z]
    for (let i = 0; i < 16; i++) {
      f.face([[x, y, 0.04], p(i, r, 0.04), p(i + 1, r, 0.04)], glass, 9.375)
      f.face([p(i, r, 0.04), p(i + 1, r, 0.04), p(i + 1, r, 0.14), p(i, r, 0.14)], shade)
      f.face([p(i, r, 0.14), p(i + 1, r, 0.14), p(i + 1, r + 0.09, 0.14), p(i, r + 0.09, 0.14)], rim)
    }
  }
  panel(f, x - r, low, x + r, high, 0.04, glass, 9.375)
  for (const sign of [-1, 1]) {
    const u = x + sign * r / 3
    panel(f, u - 0.023, low - 0.92 * r, u + 0.023, high + 0.92 * r, 0.065, roof)
    const t = x + sign * (r + 0.045)
    f.box(t - 0.045, low, 0, t + 0.045, high, 0.14, rim)
    for (const off of [0.48, 1.58]) panel(f, Math.min(x + sign * r, u), low + off, Math.max(x + sign * r, u), low + off + 0.026, 0.073, roof)
  }
  for (const y of [low, (low + high) / 2, high]) panel(f, x - r / 3, y - 0.02, x + r / 3, y + 0.02, 0.073, roof)
}

function entrance(f, x, cover, wide) {
  const { box } = f
  roundHead(f, x, 1.02, 4.86, 1.04, 0.03, shade)
  arch(f, x, 4.86, 1.04, 1.14, -0.01, cover, rim)
  for (const s of [-1, 1]) {
    const jamb = x + s * 1.09
    box(jamb - 0.05, 1.05, -0.01, jamb + 0.05, 4.86, cover * 0.48, rim)
    const leaf = x + s * 0.35
    box(leaf - 0.35, 1.05, 0.04, leaf + 0.35, 3.68, 0.105, wood)
    for (const y of [1.23, 2.55]) {
      panel(f, leaf - 0.26, y, leaf + 0.26, y + 0.96, 0.124, 0x39201c)
      panel(f, leaf - 0.22, y + 0.04, leaf + 0.22, y + 0.92, 0.135, wood)
    }
    box(x + s * 0.076 - 0.014, 2, 0.1, x + s * 0.076 + 0.014, 2.33, 0.19, 0xb8996e)
  }
  const w = wide ? 2.17 : 1.46, d = wide ? 3.46 : 0.9
  box(x - w, -0.72, -0.01, x + w, 1, d, wall)
  box(x - w - 0.03, 1, -0.04, x + w + 0.03, 1.08, d + 0.04, rim)
  for (let i = 0; i < 6; i++) {
    const half = w + 0.08 * i
    box(x - half, -0.7, d + 0.32 * i, x + half, 1.08 - 0.154 * (i + 1), d + 0.32 * (i + 1), 0xbab6ae)
  }
  for (const s of [-1, 1]) {
    const t = x + s * (w - 0.15)
    for (const v of [0.33, d]) box(t - 0.019, 1.08, v - 0.019, t + 0.019, 2.03, v + 0.019, metal)
    for (const h of [1.46, 2.02]) box(t - 0.025, h, 0.28, t + 0.025, h + 0.038, d + 0.02, roof)
    box(t - 0.019, 0.3, d + 1.53, t + 0.019, 1.29, d + 1.57, metal)
    f.face([[t, 2.01, d], [t, 2.07, d], [t, 1.22, d + 1.8], [t, 1.16, d + 1.8]], metal)
  }
}

function endWall(f, x) {
  arch(f, x, 9.16, 4.72, 5.26, -0.04, 0.22, rim, 32)
  for (const s of [-1, 1]) {
    const pier = x + s * 4.99
    f.box(pier - 0.27, -0.5, -0.05, pier + 0.27, 9.16, 0.22, rim)
    const u = x + s * 2.33
    roundHead(f, u, 0.22, 5.01, 1.01, 0.037, 0xc3beb2)
    arch(f, u, 5.01, 1.01, 1.12, 0, 0.12, rim)
    for (const t of [u - 1.066, u + 1.066]) f.box(t - 0.056, 0, -0.01, t + 0.056, 5.01, 0.12, rim)
    const lantern = u + 0.22
    f.box(lantern - 0.17, 2.94, 0, lantern + 0.17, 3.64, 0.26, metal)
    panel(f, lantern - 0.11, 3.01, lantern + 0.11, 3.56, 0.27, 0xefe2be)
  }
  light(f, x - 0.92, 7.05, 10.14, 0.91)
  light(f, x + 1.4, 7.03, 10.07, 0.88)
  for (const offset of [-2.05, 0.23, 2.51]) {
    const top = 9.16 + Math.sqrt(4.8 ** 2 - offset ** 2)
    f.box(x + offset - 0.12, 11.15, 0, x + offset + 0.12, top, 0.12, rim)
  }
}

// Along the southern elevation, the coordinate to the right is lot depth.
function south(f, x) {
  return {
    face: (points, ...args) => f.face(points.map(([d, y, z]) => [x + z, y, -d]), ...args),
    box: (l, y, z, r, h, front, ...args) => f.box(x + z, y, -r, x + front, h, -l, ...args),
  }
}

export function draw(batch, spec) {
  const f = rowFrame(batch, spec.ring[0], spec.ring[1], -0.68)
  const { box } = f
  box(1.346, -0.8, -25.06, 11.98, 9.123, 0, wall)
  box(-1, -0.8, -20.508, 13.76, 9.163, -9.978, wall)
  vault(f, 6.663, 9.123, 5.317, 0, 25.06)
  vault(f, 15.243, 9.163, 5.265, -1, 13.76, true)
  for (const side of [-1, 1]) {
    const edge = side < 0 ? 0 : 13.31
    const l = side < 0 ? 0 : 11.32, r = side < 0 ? 2.02 : 13.31
    box(l, -0.82, -3.18, r, 10.05, -0.08, wall)
    vault(f, 1.63, 10.05, 1.55, l, r, true)
    // Shallow repeated folds in the standing-seam side between the door and crossing.
    const x = side < 0 ? 1.346 : 11.98
    box(Math.min(x, edge), -0.8, -9.98, Math.max(x, edge), 2.96, -3.18, wall)
    box(Math.min(x, edge) - 0.08, 2.93, -9.98, Math.max(x, edge) + 0.08, 3.12, -3.18, metal)
    box(x - 0.014, 3.09, -9.98, x + 0.014, 9.123, -3.18, roof)
    for (let i = 0; i < 8; i++) {
      const d = 3.45 + i * 0.82
      const point = (j, offset) => [6.663 + side * 5.338 * Math.cos(j * Math.PI / 24), 9.123 + 5.338 * Math.sin(j * Math.PI / 24), offset - d]
      for (let j = 0; j < 12; j++) f.face([point(j, 0), point(j + 1, 0), point(j + 1, 0.042), point(j, 0.042)], rim)
    }
  }
  turned(f, 7.04, -25.48, [[2.82, -0.8], [2.82, 7.04, wall], [1.7, 8.12, roof, 5], [0.65, 8.79, roof, 5], [0.05, 8.9, roof, 5]], 16)
  crown(f)
  const transept = south(f, 13.76)
  endWall(transept, 15.24)
  entrance(transept, 15.46, 1.08, false)
  entrance(south(f, 13.31), 1.63, 0.45, false)
  // Continue the south treatment on the similar west vault; this end is behind the tree.
  endWall(f, 6.663)
  entrance(f, 6.77, 1.96, true)
}
