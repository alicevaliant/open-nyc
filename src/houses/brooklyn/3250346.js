import { TILE } from '../../geo.js'
import { rowFrame } from '../../row-frame.js'
import { panel } from '../../kit/panel.js'
import { archHead } from '../../kit/arches.js'
import { bars } from '../../kit/bars.js'
import { trimBands } from '../../kit/trim.js'
import { rakeBands } from '../../kit/rake.js'

const grade = -0.68
const wall = 0x965846, stone = 0xede0cc, shade = 0x694539, roof = 0x57565a

// Local plan: x south along Jay, d east into the nave. Hips meet the
// transept ridge at each end of the crossing; the two low wings differ.
function shell(ring, frame) {
  const [a, b] = ring
  const angle = Math.atan2(b[1] - a[1], b[0] - a[0])
  const plan = ring.map(([x, z]) => {
    const dx = (x - a[0]) * TILE / 4096, dz = (z - a[1]) * TILE / 4096
    return [dx * Math.cos(angle) + dz * Math.sin(angle), dx * Math.sin(angle) - dz * Math.cos(angle)]
  })
  const v = (i, y = 12.25) => [plan[i][0], y, -plan[i][1]]
  function skirt(a, b, light, color = wall) {
    frame.face([[a[0], -1.35, a[2]], [b[0], -1.35, b[2]], b, a], color, 0, light)
  }
  for (const i of [0, 5, 6, 15, 16, 17]) skirt(v(i), v((i + 1) % ring.length), i === 0 ? 1 : 0.88)
  const ridge = [7.88, 17.05, -5.15], cross = [8.06, 16.85, -30.9]
  frame.face([v(0), v(1), ridge], roof)
  frame.face([v(0), ridge, cross, v(17)], roof, 0, 0.82)
  frame.face([ridge, v(1), v(6), cross], roof)
  // Faceted projection interrupting the south wall.
  for (let i = 1; i < 5; i++) {
    skirt(v(i, 8), v(i + 1, 8), 0.87)
    frame.face([v(i, 8), v(i + 1, 8), [15.42, 9.5, -2.7]], roof)
  }
  skirt(v(1), v(5), 0.89)
  const nPeak = [1.2, 16.96, -30.9], sPeak = [15.2, 16.87, -30.9]
  const n = [2.25, 12.25, -38.8], south = [14.5, 12.25, -38.65], tip = [22.09, 12.25, -38.6]
  frame.face([v(16), v(17), cross, nPeak], roof)
  frame.face([v(16), nPeak, v(15)], roof, 0, 0.83)
  frame.face([v(15), nPeak, n], roof)
  frame.face([sPeak, cross, v(6), v(7)], roof)
  frame.face([v(7), tip, sPeak], roof, 0, 1.06)
  frame.face([tip, south, sPeak], roof, 0, 0.88)
  const back = [8, 16.43, -39.65], end = [8, 12.25, -46.7]
  frame.face([n, nPeak, cross, back], roof, 0, 0.85)
  frame.face([back, cross, sPeak, south], roof)
  const nw = [3.15, 12.25, -43.1], sw = [13.2, 12.25, -44.1]
  frame.face([n, back, nw], roof, 0, 0.84)
  frame.face([nw, back, end], roof, 0, 0.92)
  frame.face([end, back, sw], roof)
  frame.face([sw, back, south], roof, 0, 1.06)
  // Apse over the lower rear bay.
  for (const [a, b] of [[v(15), n], [n, nw], [nw, end], [end, sw], [sw, south], [south, tip]]) skirt(a, b, 0.85)
  const step = [tip[0], 4.7, tip[2]], corner = [n[0], 8, n[2]]
  skirt(v(7), tip, 0.86)
  skirt(step, v(8, 4.7), 0.8)
  for (let i = 8; i < 15; i++) {
    const h = i < 12 ? 4.7 : 8
    skirt(v(i, h), v(i + 1, h), 0.83)
  }
  skirt(corner, v(12, 8), 0.85)
  frame.face([v(15, 8), corner, v(12, 8), v(14, 8)], roof)
  frame.face([v(14, 8), v(12, 8), v(13, 8)], roof)
  frame.face([[n[0], 4.7, n[2]], step, v(8, 4.7), v(12, 4.7)], roof)
  frame.face([v(9, 4.7), v(10, 4.7), v(11, 4.7), v(12, 4.7)], roof)
}

const green = 0x96ae9f, iron = 0x313634, glass = 0x444344, bronze = 0xb58b47
const sill = 0xc2af98, leaf = 0x82431f, metal = 0x453e37

function opening(f, x, y, spring, r, z, trim, t) {
  const { face, box } = f
  panel(f, x - r, y, x + r, spring, z, glass, 9.375)
  const arc = (i, radius, depth) => [x + radius * Math.cos(i * Math.PI / 16), spring + radius * Math.sin(i * Math.PI / 16), depth]
  for (let i = 0; i < 16; i++) {
    face([[x, spring, z], arc(i, r, z), arc(i + 1, r, z)], glass, 9.375)
    face([arc(i, r, z), arc(i + 1, r, z), arc(i + 1, r, z + t), arc(i, r, z + t)], shade)
    face([arc(i, r, z + t), arc(i + 1, r, z + t), arc(i + 1, r + t, z + t), arc(i, r + t, z + t)], trim)
    face([arc(i, r + t, z + t), arc(i + 1, r + t, z + t), arc(i + 1, r + t, z), arc(i, r + t, z)], sill)
  }
  for (const a of [x - r - t, x + r]) box(a, y, z, a + t, spring, z + t, trim)
  for (let i = 1; i <= 4; i++) {
    const h = y + (spring - y) * i / 4
    panel(f, x - r, h - 0.034, x + r, h + 0.025, z + 0.024, iron)
  }
}

function pier({ box }, x, y, top, w, z, tint) {
  box(x - w, y, 0, x + w, top, z, tint)
  for (const h of [y, top - 0.25]) {
    box(x - w - 0.09, h, 0, x + w + 0.09, h + 0.25, z + 0.09, stone)
    box(x - w - 0.14, h + 0.14, 0, x + w + 0.14, h + 0.25, z + 0.14, sill)
  }
}

function pediment(f, x, h, w, rise, z) {
  f.face([[x - w, h, z], [x + w, h, z], [x, h + rise, z]], sill)
  for (const a of [x - w, x + w]) {
    rakeBands(f, [a, h], [x, h + rise], [[0, 0.13, z + 0.05, stone]], { back: 0, plumbFirst: true })
  }
  f.box(x - w, h - 0.12, 0, x + w, h, z + 0.1, stone)
}

function portal(f, x, middle) {
  const { box } = f
  const y = 0.28, h = 3.33, w = middle ? 1.03 : 0.84
  box(x - w - 0.27, 0, 0, x + w + 0.27, h + 0.39, 0.39, stone)
  panel(f, x - w, y, x + w, h, 0.415, iron)
  for (const sign of [-1, 1]) {
    const a = x + sign * w * 0.49
    panel(f, a - 0.46 * w, y + 0.035, a + 0.46 * w, h - 0.045, 0.435, leaf)
    for (const [low, high] of [[0.45, 0.88], [1.04, 1.57], [1.7, 2.22], [2.42, 3.15]]) {
      const r = w * 0.33
      panel(f, a - r, low, a + r, high, 0.452, 0x572e1d)
      panel(f, a - r + 0.048, low + 0.045, a + r - 0.048, high - 0.045, 0.465, low > 2 ? leaf : glass)
    }
    box(x + sign * 0.13 - 0.025, 1.1, 0.45, x + sign * 0.13 + 0.025, 1.52, 0.52, bronze)
    const jamb = x + sign * (w + 0.15)
    box(jamb - 0.135, y, 0.3, jamb + 0.135, h + 0.33, 0.66, stone)
  }
  box(x - w - 0.28, h, 0.3, x + w + 0.28, h + 0.36, 0.67, stone)
  box(x - w - 0.32, h + 0.32, 0.38, x + w + 0.32, h + 0.39, 0.71, sill)
  box(x - w - 0.29, -0.16, 0, x + w + 0.29, y, 1.03, sill)
  box(x - w - 0.35, -0.17, 1.03, x + w + 0.35, y / 2, 1.32, stone)
  if (!middle) return
  pediment(f, x, 3.7, 1.12, 0.46, 0.74)
  f.face([[x - 0.2, 3.52, 0.82], [x + 0.2, 3.52, 0.82], [x + 0.29, 3.91, 0.82], [x - 0.29, 3.91, 0.82]], bronze)
  for (const l of [x - 2.03, x + 2.03]) {
    box(l - 0.22, 1.17, 0.03, l + 0.22, 1.93, 0.13, metal)
    box(l - 0.05, 2.75, 0, l + 0.05, 3.02, 0.69, iron)
    box(l - 0.17, 2.32, 0.45, l + 0.17, 3.09, 0.81, metal)
    panel(f, l - 0.105, 2.43, l + 0.105, 2.96, 0.827, 0xc6ae83)
    box(l - 0.24, 3.09, 0.4, l + 0.24, 3.22, 0.86, iron)
  }
}

// Jay Street: two shafts over each broad plinth, with a deeper cornice
// spanning both pairs. The arch steps back behind their leading edges.
function centerBay(f) {
  const x = 7.63, spring = 9.02, radius = 1.19
  const left = x - radius, right = x + radius
  panel(f, left, 5.39, right, spring, 0.085, glass, 9.375)
  for (const h of [5.85, 6.81, 7.77, 8.73, spring]) panel(f, left, h - 0.035, right, h + 0.035, 0.11, iron)
  archHead(f, { x, spring, radius, segments: 16 }, a => {
    a.fan(0.085, glass, 9.375)
    a.band(0, 0.085, 0, 0.36, shade)
    a.band(0, 0.36, 0.08, 0.36, shade)
    a.band(0.08, 0.36, 0.28, 0.36, wall)
    a.band(0.28, 0.36, 0.34, 0.4, sill)
    a.band(0.34, 0.4, 0.34, 0, shade)
  })
  trimBands(f, x, x, [
    [10.2, 10.54, 0.17, 0.28, 0.52, sill],
    [10.49, 10.61, 0.23, 0.32, 0.57, stone],
  ])
  for (const sign of [-1, 1]) {
    const jamb = x + sign * (radius + 0.14)
    trimBands(f, jamb, jamb, [
      [5.39, 8.92, 0.14, 0, 0.36, wall],
      [8.78, 8.94, 0.16, 0.28, 0.41, sill],
      [8.93, spring, 0.19, 0, 0.46, stone],
    ])
    const axis = x + sign * 2.18
    trimBands(f, axis, axis, [
      [5.24, 5.42, 0.79, 0, 0.69, stone],
      [5.41, 5.62, 0.73, 0, 0.62, sill],
    ])
    bars(f, { x: axis, count: 2, first: -0.5, pitch: 0.72 }, [
      [0.31, 5.6, 5.73, 0, 0.57, stone],
      [0.27, 5.7, 10.86, 0, 0.52, wall],
      [0.29, 10.78, 10.99, 0, 0.56, stone],
      [0.34, 10.97, 11.13, 0, 0.63, sill],
    ])
  }
  trimBands(f, x, x, [
    [11.06, 11.3, 2.96, 0.24, 0.68, stone],
    [11.28, 11.85, 2.91, 0, 0.61, shade],
    [11.82, 12.15, 3.02, 0.31, 0.76, metal],
    [12.12, 12.27, 3.08, 0.48, 0.91, stone],
  ])
}

function front(f) {
  const { box, length: w } = f
  for (let i = 1; i < 9; i++) panel(f, 0, i * 0.46, w, i * 0.46 + 0.038, 0.027, shade)
  trimBands(f, 0, w, [
    [0, 0.24, 0.07, 0, 0.21, sill],
    [4.17, 4.65, 0.07, 0, 0.33, stone],
    [4.62, 4.74, 0.07, 0, 0.39, sill],
    [5.23, 5.39, 0.07, 0, 0.24, stone],
    [11.07, 11.3, 0.07, 0, 0.32, stone],
    [11.35, 11.82, 0.07, 0, 0.36, shade],
    [11.83, 12.13, 0.07, 0, 0.51, metal],
    [12.13, 12.28, 0.07, 0, 0.68, roof],
  ])
  for (const x of [2.8, 7.85, 12.6]) portal(f, x, x === 7.85)
  for (const x of [2.74, 12.49]) {
    panel(f, x - 0.9, 5.39, x + 0.9, 9.43, 0.08, glass, 9.375)
    for (let i = 0; i < 5; i++) panel(f, x - 0.9, 5.8 + i * 0.81, x + 0.9, 5.87 + i * 0.81, 0.105, iron)
    for (const a of [x - 1.14, x + 0.9]) box(a, 5.39, 0, a + 0.24, 9.91, 0.24, stone)
    box(x - 1.14, 9.43, 0, x + 1.14, 10.09, 0.25, stone)
    box(x - 0.21, 9.48, 0.22, x + 0.21, 10.09, 0.34, sill)
    bars(f, { x, count: 2, first: -0.5, pitch: 1.91 }, [
      [0.11, 5.04, 5.25, 0, 0.22, sill],
      [0.16, 5.15, 5.24, 0, 0.29, stone],
      [0.18, 9.73, 10.08, 0.19, 0.38, stone],
    ])
    trimBands(f, x, x, [
      [10.05, 10.22, 1.2, 0, 0.43, sill],
      [10.2, 10.32, 1.36, 0, 0.56, stone],
    ])
  }
  centerBay(f)
  for (const x of [0.46, w - 0.46]) {
    for (const y of [3.79, 10.64]) {
      box(x - 0.23, y - 0.38, 0, x + 0.23, y + 0.4, 0.18, sill)
      for (let i = 0; i < 12; i++) {
        const p = (j) => [x + 0.24 * Math.cos(j * Math.PI / 6), y + 0.24 * Math.sin(j * Math.PI / 6), 0.19]
        f.face([[x, y, 0.29], p(i), p(i + 1)], stone, 0, i % 2 ? 1 : 0.78)
      }
    }
  }
  pediment(f, 7.75, 12.26, 3.09, 1.18, 0.95)
  bars(f, { x: 7.75, first: -9, count: 19, pitch: 0.29 }, i => {
    const y = 13.22 - 0.108 * Math.abs(i - 9)
    return [[0.065, y, y + 0.12, 0.91, 1.03, stone]]
  })
}

function belfry(f) {
  const { box, face } = f
  const x = 7.79, d = 2.68
  const tier = (w, y, h, color) => box(x - w, y, -d - w, x + w, h, w - d, color)
  tier(2.5, 12.22, 17.18, wall)
  tier(2.64, 17.08, 17.34, stone)
  tier(2.28, 17.32, 21.15, green)
  tier(2.55, 21.08, 21.31, stone)
  tier(2.71, 21.3, 21.53, metal)
  tier(2.02, 21.45, 24.71, green)
  tier(2.26, 24.7, 24.86, metal)
  tier(2.18, 24.84, 25.11, stone)
  for (let i = 0; i < 4; i++) {
    const side = (r) => {
      function turn([u, y, v]) {
        const [a, b] = [[u, v + r], [v + r, -u], [-u, -v - r], [-v - r, u]][i]
        return [x + a, y, b - d]
      }
      return {
        face: (pts, ...args) => face(pts.map(turn), ...args),
        box: (a, y, z, b, h, w, ...args) => box(...turn([a, y, z]), ...turn([b, h, w]), ...args),
      }
    }
    const base = side(2.5), bell = side(2.28), cap = side(2.02)
    for (let j = 0; j < 10; j++) panel(base, -2.5, 13 + 0.4 * j, 2.5, 13.03 + 0.4 * j, 0.03, shade)
    if (!i) {
      opening(base, 0, 14.03, 15.83, 0.49, 0.07, stone, 0.13)
      for (const a of [-0.7, 0.7]) pier(base, a, 13.88, 16.69, 0.1, 0.29, stone)
      pediment(base, 0, 16.84, 1, 0.33, 0.44)
      base.box(-0.77, 13.77, 0, 0.77, 14.05, 0.38, stone)
      base.face([[-0.32, 14.05, 0.26], [0.32, 14.05, 0.26], [0.16, 15.51, 0.26], [-0.16, 15.51, 0.26]], bronze)
      base.box(-0.15, 15.48, 0.14, 0.15, 15.81, 0.31, bronze)
    }
    opening(bell, 0, 17.34, 19.56, 0.89, 0.045, stone, 0.21)
    for (const a of [-0.35, 0.35]) panel(bell, a - 0.03, 17.35, a + 0.03, 20.36, 0.09, iron)
    for (const a of [-1.99, -1.37, 1.37, 1.99]) pier(bell, a, 17.33, 21.09, 0.18, 0.3, stone)
    for (const a of [-0.8, 0, 0.8]) {
      opening(cap, a, 21.73, 23.48, 0.29, 0.043, stone, 0.09)
      for (let j = 0; j < 7; j++) panel(cap, a - 0.28, 21.84 + 0.23 * j, a + 0.28, 21.89 + 0.23 * j, 0.093, metal)
    }
    for (const a of [-1.65, 1.65]) pier(cap, a, 21.56, 24.7, 0.2, 0.24, green)
    cap.box(-1.93, 25.05, -0.29, -1.68, 25.69, -0.02, stone)
  }
  const section = [[2.01, 25.1], [1.91, 25.84], [1.67, 26.43], [1.22, 27.08], [0.55, 27.66], [0.43, 27.81]]
  for (let i = 0; i < 24; i++) {
    const pt = (j, [r, h]) => [x + r * Math.cos(j * Math.PI / 12), h, -d + r * Math.sin(j * Math.PI / 12)]
    for (let k = 1; k < section.length; k++) {
      const a = section[k - 1], b = section[k]
      face([pt(i, a), pt(i + 1, a), pt(i + 1, b), pt(i, b)], i % 3 ? 0xb1b093 : 0x9d9b80, 0, 0.91 + 0.18 * Math.sin(i * Math.PI / 12))
    }
  }
  tier(0.47, 27.77, 28.07, green)
  tier(0.26, 28.05, 28.91, metal)
  tier(0.37, 28.87, 29.08, green)
  tier(0.13, 29.05, 30.95, stone)
  box(x - 0.56, 30.15, -d - 0.1, x + 0.56, 30.36, -d + 0.1, stone)
}

function arcade(f, centers) {
  const { box, length: w } = f
  box(0, 11.66, 0, w, 12.18, 0.42, metal)
  box(0, 12.16, 0, w, 12.28, 0.54, roof)
  box(0, 4.23, 0, w, 4.56, 0.14, sill)
  for (const x of centers) {
    opening(f, x, 4.72, 8.86, 0.91, 0.06, sill, 0.12)
    panel(f, x - 0.036, 4.73, x + 0.036, 9.73, 0.115, iron)
    pier(f, x + 1.54, 4.63, 10.88, 0.23, 0.23, wall)
  }
}

export function draw(m, { ring }) {
  const f = rowFrame(m, ring[0], ring[1], grade)
  shell(ring, f)
  front(f)
  belfry(f)
  const side = (i) => rowFrame(m, ring[i], ring[(i + 1) % ring.length], grade)
  const north = side(17)
  arcade(north, [3.2, 6.9, 10.2, 13.35, 16.16, 19.85])
  arcade(side(5), [2, 5.37, 8.74, 12.11, 15.48])
}
