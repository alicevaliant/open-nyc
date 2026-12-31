import { rowFrame } from '../../row-frame.js'
import { archHead } from '../../kit/arches.js'
import { panel } from '../../kit/panel.js'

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

function arch(f, x, spring, inner, outer, back, front, color, n = 20) {
  const mirrored = { face: (points, ...args) => f.face(points.map(([u, y, z]) => [-u, y, z]), ...args) }
  const bandWidth = outer - inner
  archHead(mirrored, { x: -x, spring, radius: inner, segments: n }, ({ band }) => {
    band(0, front, bandWidth, front, color)
    band(0, front, 0, back, shade)
    band(bandWidth, front, bandWidth, back, color)
  })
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
  box(x - 0.7, 1.05, 0.04, x + 0.7, 3.68, 0.105, wood)
  panel(f, x - 0.018, 1.08, x + 0.018, 3.68, 0.124, 0x39201c)
  for (const s of [-1, 1]) {
    const jamb = x + s * 1.09
    box(jamb - 0.05, 1.05, -0.01, jamb + 0.05, 4.86, cover * 0.48, rim)
    const leaf = x + s * 0.35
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

// The south wall is relieved in three registers. The two outer heads
// below are cut in half by the broad rim; the upper scallops hang from it.
function arcade(f, x) {
  const recessed = 0xbdb9af
  const inverted = { face: (points, ...args) => f.face(points.map(([u, y, z]) => [u, -y, z]), ...args) }
  function blindHead(frame, center, spring, radius) {
    archHead(frame, { x: center, spring, radius, segments: 12 }, ({ band, fan }) => {
      fan(0.03, recessed)
      band(0, 0.03, 0, 0.12, shade)
      band(0, 0.12, 0.09, 0.12, rim)
      band(0.09, 0.12, 0.09, 0, wall)
    })
  }
  for (const s of [-1, 1]) {
    const edge = x + s * 4.72
    const outside = x + s * 3.62
    panel(f, Math.min(edge, outside), 0.22, Math.max(edge, outside), 4.95, 0.03, recessed)
    for (let i = 0; i < 8; i++) {
      const p = (j, r, z) => [edge - s * r * Math.cos(j * Math.PI / 16), 4.95 + r * Math.sin(j * Math.PI / 16), z]
      f.face([[edge, 4.95, 0.03], p(i, 1.1, 0.03), p(i + 1, 1.1, 0.03)], recessed)
      f.face([p(i, 1.1, 0.03), p(i + 1, 1.1, 0.03), p(i + 1, 1.1, 0.12), p(i, 1.1, 0.12)], shade)
      f.face([p(i, 1.1, 0.12), p(i + 1, 1.1, 0.12), p(i + 1, 1.2, 0.12), p(i, 1.2, 0.12)], rim)
      f.face([p(i, 1.2, 0.12), p(i + 1, 1.2, 0.12), p(i + 1, 1.2, 0), p(i, 1.2, 0)], wall)
    }
    f.box(Math.min(outside, outside - s * 0.1), 0, 0, Math.max(outside, outside - s * 0.1), 4.95, 0.12, rim)
  }
  // The blind panels flanking the glass have the same round-ended form.
  for (const [offset, low, high] of [[-3.26, 7.22, 10.13], [3.68, 7.04, 9.77]]) {
    const center = x + offset
    panel(f, center - 0.98, low, center + 0.98, high, 0.03, recessed)
    blindHead(f, center, high, 0.98)
    blindHead(inverted, center, -low, 0.98)
    for (const side of [-1, 1]) {
      const t = center + side * 1.025
      f.box(t - 0.045, low, 0, t + 0.045, high, 0.12, rim)
    }
  }
  for (const [offset, spring] of [[-2.07, 12.23], [0.19, 12.09], [2.45, 11.93]]) {
    const center = x + offset
    blindHead(inverted, center, -spring, 1)
    // Follow the vault into the projecting arch, rather than squaring off.
    const top = (u) => 9.16 + Math.sqrt(4.79 ** 2 - u ** 2)
    for (let i = 0; i < 4; i++) {
      const l = offset - 1 + 0.5 * i, r = l + 0.5
      f.face([[x + l, spring, 0.03], [x + r, spring, 0.03], [x + r, top(r), 0.03], [x + l, top(l), 0.03]], recessed)
    }
    for (const side of [-1, 1]) {
      const t = offset + side * 1.045
      f.box(x + t - 0.045, spring, 0, x + t + 0.045, top(t), 0.12, rim)
    }
  }
}

function endWall(f, x, southEnd = false) {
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
  if (southEnd) return arcade(f, x)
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

// South side: folded silver sheets between the low drip and the nave spring.
// The scan constrains the two edges, not the slope or the sheet joints.
const ribs = Array.from({ length: 8 }, (_, i) => 3.45 + i * 0.82)
function cladding(f) {
  const seams = [3.18, ...ribs, 9.978]
  const panelPoint = (d, t, fold = 0) => [13.26 - 1.28 * t + fold, 3.12 + 6.003 * t, -d]
  for (let i = 1; i < seams.length; i++) {
    const a = seams[i - 1], b = seams[i]
    // Half-sheet stagger. The lower edge of each sheet laps over the next.
    let low = 0
    for (let j = 1; low < 1; j++) {
      const high = Math.min(1, (j - (i % 2) / 2) / 5)
      const lap = low === 0 ? 0 : 0.038
      f.face([panelPoint(a, low, lap), panelPoint(b, low, lap), panelPoint(b, high), panelPoint(a, high)],
        0xbabcb9, 0, 0.94 + 0.05 * (i % 2) + 0.04 * (j % 2))
      if (lap) f.face([panelPoint(a, low), panelPoint(b, low), panelPoint(b, low, lap), panelPoint(a, low, lap)], shade)
      low = high
    }
    if (i === seams.length - 1) break
    // A raised fold meets the rib turning over the barrel.
    for (const sign of [-1, 1]) {
      const d = b + sign * 0.066
      f.face([panelPoint(d, 0), panelPoint(b, 0, 0.072), panelPoint(b, 1, 0.072), panelPoint(d, 1)],
        sign < 0 ? 0xd5d6d1 : 0xa9aca9)
    }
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
    if (side < 0) box(x - 0.014, 3.09, -9.98, x + 0.014, 9.123, -3.18, roof)
    for (const d of ribs) {
      const point = (j, offset) => [6.663 + side * 5.338 * Math.cos(j * Math.PI / 32), 9.123 + 5.338 * Math.sin(j * Math.PI / 32), offset - d]
      for (let j = 0; j < 16; j++) f.face([point(j, -0.05), point(j + 1, -0.05), point(j + 1, 0.05), point(j, 0.05)], 0xd9d7cd)
    }
  }
  turned(f, 7.04, -25.48, [[2.82, -0.8], [2.82, 7.04, wall], [1.7, 8.12, roof, 5], [0.65, 8.79, roof, 5], [0.05, 8.9, roof, 5]], 16)
  cladding(f)
  crown(f)
  const transept = south(f, 13.76)
  endWall(transept, 15.24, true)
  entrance(transept, 15.46, 1.08, false)
  entrance(south(f, 13.31), 1.63, 0.45, false)
  // Continue the south treatment on the similar west vault; this end is behind the tree.
  endWall(f, 6.663)
  entrance(f, 6.77, 1.96, true)
}
