import { rowFrame } from '../../row-frame.js'
import { panel } from '../../kit/panel.js'
import { roofCap } from '../../kit/roofs.js'
import { archHead } from '../../kit/arches.js'

const brick = 0x75483f, pier = 0x825047, dark = 0x462f2d, reveal = 0x503532
const limestone = 0xe5d6bc, buff = 0xc2a889, base = 0x726a61, slate = 0x49444a
const glass = 0x7a9798, iron = 0x373235, bronze = 0x64413a

// Two arcs meet in a point. The ruled soffit and jambs run back to the glazing
// (or, at street level, to the inner wall of the arcade).
function pointed(f, x, bottom, spring, radius, rise, z, back, fill, trim, kind = 0) {
  const l = x - radius, r = x + radius
  panel(f, l, bottom, r, spring, back, fill, kind)
  for (const side of [-1, 1]) {
    const a = x + side * radius
    f.face([[a, bottom, z], [a, spring, z], [a, spring, back], [a, bottom, back]], reveal)
    const station = (i, offset) => {
      const t = i / 8
      return [x + side * (radius + offset) * (Math.sqrt(4 - 3 * t * t) - 1), spring + (rise + offset) * t]
    }
    for (let i = 0; i < 8; ++i) {
      const a = station(i, 0), b = station(i + 1, 0)
      f.face([[x, spring, back], [...a, back], [...b, back]], fill, kind)
      f.face([[...a, z], [...a, back], [...b, back], [...b, z]], reveal)
      f.face([[...a, z], [...b, z], [...station(i + 1, trim), z], [...station(i, trim), z]], buff)
    }
  }
}

function tracery(f, x, radius, spring, rise, sill, depth) {
  const z = depth + 0.38
  pointed(f, x, sill, spring, radius, rise, z, depth, dark, 0.22)
  for (const sign of [-1, 1]) {
    const c = x + sign * radius * 0.47, w = radius * 0.416
    pointed(f, c, sill, spring - 0.4, w, radius * 0.59, depth + 0.235, depth + 0.055, glass, 0.115, 9.375)
    for (let y = sill + 0.7; y < spring - 0.4; y += 0.7) panel(f, c - w, y, c + w, y + 0.055, depth + 0.083, iron)
    for (const a of [c - w, c + w]) f.box(a - 0.071, sill, depth, a + 0.071, spring - 0.38, depth + 0.24, limestone)
  }
  pointed(f, x, spring + radius * 0.41, spring + radius * 0.55, radius * 0.21, rise * 0.4, depth + 0.23, depth + 0.05, glass, 0.14, 9.375)
  f.box(x - 0.11, sill, depth, x + 0.11, spring + radius * 0.41, depth + 0.27, limestone)
  f.box(x - radius, sill - 0.24, depth, x + radius, sill, z, buff)
}

function lights(f, center, n, step, y, z) {
  const w = step * 0.335
  f.box(center - n * step / 2, y - 0.2, z - 0.05, center + n * step / 2, y + 1.85, z + 0.09, limestone)
  for (let i = 0; i < n; i++) {
    const x = center + (i - (n - 1) / 2) * step
    panel(f, x - w, y, x + w, y + 1.2, z + 0.12, slate, 9.375)
    archHead(f, { x, spring: y + 1.2, radius: w, segments: 8 }, ({ fan, band }) => {
      fan(z + 0.12, slate, 9.375)
      band(0, z + 0.125, 0.075, z + 0.165, buff)
    })
    panel(f, x - w, y + 0.89, x + w, y + 0.96, z + 0.14, iron)
  }
}

function shop(f, x, w) {
  pointed(f, x, 3.5, 3.93, w / 2, 1.86, 0.21, 0.025, buff, 0.09)
  for (const c of [x - 0.3, x + 0.3]) pointed(f, c, 3.5, 5, 0.16, 0.31, 0.133, 0.078, iron, 0.07)
  panel(f, x - w / 2, 0, x + w / 2, 3.4, 0.074, iron, 9.375)
  for (let i = -2; i <= 2; ++i) {
    const a = x + w * i / 4
    f.box(a - 0.07, 0, 0.055, a + 0.07, 3.4, 0.15, bronze)
  }
  f.box(x - w / 2 - 0.2, 3.12, -0.03, x + w / 2 + 0.2, 3.84, 0.63, bronze)
}

function sideBay(f, x, half, n, door) {
  // The backing wall is behind the actual arch. Fill the square spandrels
  // with brick, using the same two-centred profile as the stone border.
  const r = half - 0.93, spring = 4.02, rise = 1.86
  pointed(f, x, -0.08, spring, r, rise, 0.018, -1.71, door ? limestone : dark, 0.15)
  for (const s of [-1, 1]) {
    const edge = x + half * s, a = x + r * s
    panel(f, a, -1, edge, spring + rise, 0, brick)
    const p = (t) => [x + s * r * (Math.sqrt(4 - 3 * t * t) - 1), spring + rise * t, 0]
    for (let i = 0; i < 8; ++i) {
      const b = p(i / 8), c = p((i + 1) / 8)
      f.face([b, c, [c[0], spring + rise, 0], [b[0], spring + rise, 0]], brick)
    }
  }
  f.face([[x-r, 0, 0], [x+r, 0, 0], [x+r, 0, -1.72], [x-r, 0, -1.72]], base)
  if (door) panel(f, x - 0.95, 0, x + 0.95, 3.42, -1.67, 0x742525)
  else for (let a = x - r + 0.15; a < x + r; a += 0.33) f.box(a, 0, -0.66, a + 0.04, 2.1, -0.6, iron)
  panel(f, x - half, spring + rise, x + half, 11.35, 0, brick)
  lights(f, x, n, 1.02, 8.17, 0)
  for (const y of [6.94, 7.25, 7.55, 10.85]) f.box(x - half, y, -0.03, x + half, y + 0.21, 0.13, limestone)
}

function buttress({ box }, x, z, bottom, h, reach) {
  box(x - 0.57, bottom, z - 0.04, x + 0.57, h, z + reach, pier)
  for (const y of [bottom + 1.22, h - 2.84, h - 0.62]) box(x - 0.59, y, z - 0.06, x + 0.59, y + 0.26, z + reach + 0.04, limestone)
  box(x - 0.61, h, z - 0.06, x + 0.61, h + 0.24, z + reach + 0.09, buff)
}

export function draw(batch, { ring }) {
  const wall = i => rowFrame(batch, ring[i], ring[(i + 1) % ring.length], -0.68)
  const front = wall(0), { face, box } = front
  // Coordinates in the plane of Hanson Place. The east arcade follows the
  // jog in the Saint Felix wall; depths behind Hanson are negative z.
  const [a, b] = ring, ux = (b[0] - a[0]) / front.length, uz = (b[1] - a[1]) / front.length
  const at = (x, d) => [a[0] + ux * x + uz * d, a[1] + uz * x - ux * d]
  const side = rowFrame(batch, at(22.7, 0), at(22.7, 49), -0.68)
  const plan = ring.map(([x, z]) => [((x-a[0])*ux + (z-a[1])*uz)/(ux*ux+uz*uz), ((z-a[1])*ux - (x-a[0])*uz)/(ux*ux+uz*uz)])
  roofCap(front, plan, 10.95, slate)
  for (const i of [0, 2, 4, 5, 6, 7]) {
    const f = wall(i)
    panel(f, 0, -1, f.length, 11.36, 0, brick)
    f.box(0, 11.16, -0.22, f.length, 11.4, 0.09, buff)
  }
  for (const i of [1, 3]) {
    const f = wall(i), count = i === 1 ? 2 : 4, step = f.length / count
    for (let j = 0; j < count; ++j) {
      const x = (j + 0.5) * step
      if (i === 1 && j === 0) {
        panel(f, 0, -1, step, 11.35, 0, brick)
        lights(f, x, 4, 1.11, 8.17, 0)
        shop(f, x, 4.94)
      } else sideBay(f, x, step / 2, 3, i === 1)
      buttress(f, x - step / 2, 0, -0.24, 11.5, 0.54)
    }
    f.box(0, 11.22, -0.18, f.length, 11.45, 0.22, slate)
  }
  // Pitched nave, with taller blank projecting bays just inside the ends.
  const eave = 21.265
  for (const x of [7.3, 22.7]) {
    face([[x, 10.95, -0.55], [x, eave, -0.55], [x, eave, -48.5], [x, 10.95, -48.5]], brick)
    face([[x, eave, -0.55], [15, 25.7, -0.55], [15, 25.7, -48.5], [x, eave, -48.5]], slate, 5)
  }
  for (const z of [-0.55, -48.5]) {
    panel(front, 7.3, 10.95, 22.7, eave, z, brick)
    face([[7.3, eave, z], [15, 25.7, z], [22.7, eave, z]], brick)
  }
  for (const [l, r, d, h] of [[7.7, 13.15, 2.08, 21.92], [38.65, 48.2, 3.02, 21.45]]) {
    side.box(l, 10.89, -1, r, h, d, pier)
    pointed(side, (l + r) / 2, 12.42, 18.26, 1.83, 1.93, d + 0.25, d + 0.03, brick, 0.12)
    for (const x of [l, r]) buttress(side, x, d, 11.34, h, 0.48)
    side.box(l, h, -0.83, r, h + 0.18, d + 0.18, limestone)
  }
  for (let i = 0; i < 4; i++) {
    const x = 13.15 + (i + 0.5) * 6.375
    tracery(side, x, 2.37, 17.08, 2.96, 11.73, 0.035)
    if (i < 3) buttress(side, x + 3.1875, 0, 10.91, 21.66, 0.64)
  }
  pointed(side, 4.12, 15.49, 19.1, 1.17, 1.29, 0.24, 0.033, iron, 0.13)
  for (let y = 15.68; y < 19.22; y += 0.2) panel(side, 3, y, 5.24, y + 0.044, 0.063, base)
  side.box(0.55, 20.97, -0.12, 48.5, 21.29, 0.21, limestone)
  // Rear shoulder above the low aisle, and south gable over the corner bays.
  side.box(40.45, 10.87, 2.54, 49.13, 13.5, 6.96, brick)
  side.box(40.37, 13.5, 2.52, 49.19, 13.8, 7.02, limestone)
  for (const x of [42.66, 46.27]) lights(side, x, 2, 1.12, 11.49, 6.98)
  tracery(front, 15, 3.88, 16.98, 5.05, 11.05, -0.485)
  for (const x of [8.08, 10.15, 19.85, 21.92]) buttress(front, x, -0.55, 9.02, 22.08, 0.79)
  // Only the upper part of the south portal is legible over the sidewalk shed.
  // Carry the shadow of the central opening down to grade, without door detail.
  panel(front, 12.46, 0, 17.54, 5.46, 0.08, dark)
  pointed(front, 15, 5.46, 5.52, 2.54, 2.32, 0.44, 0.245, dark, 0.31)
  for (let i = -4; i <= 4; ++i) {
    const x = 15 + 0.63 * i, h = 11.85 - 0.39 * Math.abs(i)
    box(x - 0.29, 8.21, -0.27, x + 0.29, h, 0.44, buff)
    panel(front, x - 0.18, 8.34, x + 0.18, h - 0.17, 0.461, bronze)
    box(x - 0.08, 8.36, 0.45, x + 0.08, h + 0.46, 0.55, limestone)
  }
  for (const x of [11.49, 18.51]) buttress(front, x, 0, -0.18, 11.62, 0.59)
  for (const x of [24.19, 27.62]) shop(front, x, 2.98)
  lights(front, 26.17, 4, 1.19, 8.17, 0)
  for (const y of [6.98, 7.34, 7.65]) {
    box(0, y, -0.26, 11.49, y + 0.21, 0.2, limestone)
    box(18.51, y, -0.26, 29.69, y + 0.21, 0.2, limestone)
  }
}
