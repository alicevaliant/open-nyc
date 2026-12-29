import { TILE } from './geo.js'
import { rowFrame } from './row-frame.js'
import { lettering } from './lettering.js'

const brick = 0x995445, dark = 0x723c32, trim = 0xe1dbce, seam = 0x716e68
const stone = 0xc6bcb0, steel = 0xabb2b4, glass = 0x586775

function mass(f, ring, { crown, deck, eave, ridge, rake }) {
  const [[a, b], [c, d]] = ring, w = f.length, p = (TILE / 4096) ** 2 / w
  const local = ([x, z]) => [((x - a) * (c - a) + (z - b) * (d - b)) * p,
    ((x - a) * (b - d) + (z - b) * (c - a)) * p]
  const left = local(ring[3]), right = local(ring[2])
  const side = (x, [r, z], dist) => [x - (r - x) * dist / z, -dist]
  const level = ([x, z], h) => [x, h, z]
  const wall = (l, r, y, h, color) => f.face([level(l, y), level(r, y), level(r, h), level(l, h)], color)
  const A = side(0, left, 15.5), B = side(w, right, 15.5)
  wall([0, 0], A, -1.48, deck, brick)
  wall([w, 0], B, -1.48, deck, brick)
  wall(A, B, deck, eave, dark)
  wall(A, left, -1.48, eave, brick)
  wall(B, right, -1.48, eave, brick)
  wall(left, right, -1.48, eave, dark)
  f.face([[0, deck, 0], [w, deck, 0], level(B, deck), level(A, deck)], 0x817f73, 5)

  // Four planes, not a barrel or the map's single 22 m extrusion.
  const ends = [level(A, eave), level(B, eave), level(right, eave), level(left, eave)]
  const L = [5.5, ridge, -21.85], R = [29, ridge, -21.85]
  f.face([ends[0], ends[1], R, L], 0x847e77, 5)
  f.face([ends[1], ends[2], R], 0x736e68, 5)
  f.face([ends[2], ends[3], L, R], 0x8c8680, 5)
  f.face([ends[3], ends[0], L], 0x827870, 5)
  for (const [l, r, h] of [[5.8, 11.3, 16.8], [11.3, 20.5, 15.56]]) {
    f.box(l, deck, -15.5, r, h - 0.1, -10.7, 0x937e70)
    f.box(l, h - 0.1, -15.5, r, h, -10.7, 0x87827c, 5)
  }

  // The shallow block at the west end rises across the width of the lot.
  f.box(0, deck, -0.29, rake, crown, -0.02, brick)
  f.box(0, crown - 0.065, -0.31, rake, crown, 0.045, stone)
  const top = crown + 0.2 * (w - rake)
  const slant = z => [[rake, crown, z], [w, top, z]]
  const [l, r] = slant(-3.3), [u, v] = slant(0)
  f.face([u, v, r, l], 0x968478, 5)
  f.face([[rake, deck, -3.3], [w, deck, -3.3], r, l], dark)
  f.face([[w, deck, -3.3], [w, deck, 0], v, r], brick)
  f.face([[rake, deck, -3.3], [rake, deck, 0], u, l], dark)
  f.face([[rake, crown, 0], [w, crown, 0], v], brick)
  f.face([[rake, crown - 0.06, 0.02], [w, top - 0.06, 0.02], [w, top, 0.02], [rake, crown, 0.02]], stone)
  // Tall posts and wire along the exposed roof, visible against the sky.
  for (let i = 0; i < 7; i++) {
    const x = 1.1 + i * 2.36
    f.box(x, deck, -0.445, x + 0.056, 15.92, -0.389, 0x3d424a)
  }
  for (const h of [12.98, 15.86]) f.box(1.1, h, -0.44, 15.32, h + 0.036, -0.4, 0x434651)
}

function panel(f, l, y, r, h, z, color, kind = 0) {
  f.face([[l, y, z], [r, y, z], [r, h, z], [l, h, z]], color, kind)
}

// Each aperture includes its horizontal louver bank, not just its glass.
// The photograph ends before the west corner; leave that stretch plain.
const bays = [
  [0.57, 1.14, 3.4, 3.64, 3], [7.13, 1.14, 9.8, 3.64, 3], [10.22, 1.14, 12.92, 3.64, 3],
  [0.63, 4.71, 3.4, 7.23, 3], [7.13, 4.71, 9.8, 7.23, 3], [10.22, 4.71, 12.92, 7.23, 3],
  [15.09, 4.51, 20.83, 7.08, 4], [21.22, 4.64, 22.23, 7.23, 1], [24.86, 4.64, 26.88, 7.23, 2],
  [7.13, 8.09, 9.8, 10.65, 3], [10.22, 8.09, 12.92, 10.65, 3],
  [15.22, 8.09, 20.82, 10.65, 4], [21.32, 8.09, 24.05, 10.65, 2],
]
const entry = [15.09, 0, 20.83, 4.51]
const notch = [24.88, 8.78, 26.82, 12.76]

function reveals(f, [l, y, r, h], z, color) {
  const corners = [[l, y], [r, y], [r, h], [l, h]]
  for (let i = 0; i < 4; i++) {
    const a = corners[i], b = corners[(i + 1) % 4]
    f.face([[...a, 0], [...b, 0], [...b, z], [...a, z]], color, 0, [1, 0.74, 0.65, 0.85][i])
  }
}

function classroom(f, bay) {
  const [l, y, r, h, count] = bay, z = -0.236, bottom = y + 0.82
  reveals(f, bay, z, stone)
  panel(f, l, bottom, r, h, z, glass, 9.375)
  panel(f, l, y, r, bottom, -0.071, 0xb1ada5)
  for (let i = 0; i < 13; i++) {
    const b = y + i * 0.062
    f.face([[l, b, -0.015], [r, b, -0.015], [r, b + 0.052, -0.047], [l, b + 0.052, -0.047]], 0xccc8bb)
  }
  for (let i = 0; i <= count; i++) {
    const x = l + (r - l) * i / count
    f.box(x - 0.032, bottom, z, x + 0.032, h, z + 0.11, trim)
  }
  for (const b of [y, bottom, h]) f.box(l - 0.03, b - 0.028, z, r + 0.03, b + 0.027, 0.028, trim)
}

function lobby(f) {
  const [l, , r, h] = entry, z = -0.395, edge = 18.84
  reveals(f, entry, z, stone)
  panel(f, l, 0, edge, 3.56, z, 0x27343f, 9.375)
  for (const x of [l, 15.78, 16.48, 17.2, 18.13, edge]) {
    f.box(x - 0.026, x > 15.8 && x < 18.1 ? 2.38 : 0, z, x + 0.026, 3.56, z + 0.056, steel)
  }
  for (const b of [0.05, 0.62, 1.22, 1.8, 2.38, 2.95, 3.5]) {
    f.box(l, b, z, b < 2.38 ? 15.78 : edge, b + 0.045, z + 0.066, steel)
    if (b < 2.38) f.box(18.13, b, z, edge, b + 0.045, z + 0.066, steel)
  }
  for (const x of [15.78, 16.955]) {
    for (const a of [x, x + 1.075]) f.box(a, 0, z, a + 0.1, 2.4, -0.262, steel)
    for (const b of [0, 0.43, 0.96, 2.24]) f.box(x, b, z, x + 1.175, b + (b ? 0.15 : 0.43), -0.266, steel)
    const a = x < 16 ? x + 1.03 : x + 0.12
    f.box(a, 0.82, -0.29, a + 0.03, 1.38, -0.201, seam)
  }
  f.face([[edge, 0, z], [edge, 0, -0.106], [edge, 3.56, -0.106], [edge, 3.56, z]], seam)
  panel(f, edge, 0, r, 3.56, -0.106, stone)
  f.box(edge, -0.06, -0.15, r, 0.68, -0.082, 0x837d79)
  for (let b = 0.68; b < 3.52; b += 0.58) panel(f, edge, b, r, b + 0.012, -0.092, seam)
  panel(f, 19.83, 0.68, 19.85, 3.52, -0.092, seam)
  f.box(l - 0.16, 3.52, z, r + 0.16, h, 0.104, stone)
  for (const x of [l - 0.14, r]) f.box(x, -0.1, -0.12, x + 0.14, 7.31, 0.13, stone)
  f.box(l - 0.19, 7.08, -0.09, r + 0.19, 7.29, 0.23, stone)
  lettering(f, 'THE TOWN SCHOOL', 17.96, 3.92, 0.123, 5.31, 0.369, 0x6b625b, 0.78, 0)
}

function masonry(f, top) {
  const holes = [...bays, entry, notch]
  const levels = new Set([-1.48, top])
  for (const [, y, , h] of holes) { levels.add(y); levels.add(h) }
  const sorted = [...levels].sort((a, b) => a - b)
  for (let i = 1; i < sorted.length; i++) {
    const y = sorted[i - 1], h = sorted[i], cuts = [0, f.length]
    for (const [left, b, right, t] of holes) if (b <= y && t >= h) cuts.push(left, right)
    cuts.sort((a, b) => a - b)
    for (let j = 0; j < cuts.length; j += 2) {
      const l = cuts[j], r = cuts[j + 1]
      panel(f, l, y, r, h, 0, brick)
      for (let k = Math.ceil(y / 0.088); k * 0.088 < h - 0.01; k++) {
        const b = k * 0.088
        panel(f, l, b, r, b + 0.009, 0.005, 0x9e6150)
        for (let x = l + 0.32 + (k % 3) * 0.111; x < r - 0.22; x += 1.79) {
          const t = Math.min(h, b + 0.088)
          if ((k + j) % 4 === 0) panel(f, x, b + 0.01, x + 0.21, t, 0.005, 0x8e4d3f)
          else panel(f, x, b + 0.01, x + 0.011, t, 0.005, 0xa05f4d)
        }
      }
    }
  }
  reveals(f, notch, -0.86, dark)
  panel(f, notch[0], notch[1], notch[2], notch[3], -0.86, 0x65362f)
  f.box(25.27, 10.42, -0.86, 25.92, 10.75, -0.77, stone)
  for (const h of [10.52, 10.63]) panel(f, 25.32, h, 25.87, h + 0.065, -0.76, 0x302929)
  // The dark hanging banner sits between, not over, the two banks of windows.
  for (const y of [5.92, 12.57]) f.box(13.45, y, -0.03, 13.51, y + 0.05, 1.14, 0x484045)
  f.box(13.46, 5.97, 0.12, 13.5, 12.57, 1.01, 0x222747)
}

export function draw(batch, { ring, fit }) {
  const f = rowFrame(batch, ring[0], ring[1], -0.68)
  mass(f, ring, fit)
  masonry(f, fit.crown)
  for (const bay of bays) classroom(f, bay)
  lobby(f)
}
