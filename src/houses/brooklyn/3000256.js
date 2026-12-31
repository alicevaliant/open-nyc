import { rowFrame } from '../../row-frame.js'
import { rectReveal, sashFrame } from '../../kit/sash.js'
import { panel } from '../../kit/panel.js'

const stone = 0xd3cec2, light = 0xece6d8, shade = 0xb0aca3, shadow = 0x938e83
const lead = 0x686e77, iron = 0x383838, sash = 0x837d6e, glass = 0x4c5a62

// x increases west; z positive out across the plaza. Wing tips flank a
// shallower back wall. The front edge on the map is the portico, not the hall.
function mass({ box, face }, { eave, ridge }) {
  const left = -15.4, right = 33.95
  box(left, -0.58, -33.2, right, eave, -5.86, stone, -1)
  for (const [a, b] of [[left, 1.6], [16.5, right]]) box(a, -0.58, -35.9, b, eave, -33.2, stone, -1)
  for (const [y, h, out, color] of [[0, 0.88, 0.06, shade], [3.04, 3.24, 0.15, light],
    [7.23, 7.38, 0.1, shadow], [7.38, 7.67, 0.23, light], [15.26, 15.48, 0.16, light],
    [16.63, 16.78, 0.23, shadow], [16.78, 17.15, 0.38, light], [17.27, 17.42, 0.54, light]]) {
    if (y === 3.04) {
      // End the plinth at the landing instead of crossing the door thresholds.
      box(left - out, y, -33.25, 0, h, -5.6 + out, color)
      box(18, y, -33.25, right + out, h, -5.6 + out, color)
    } else box(left - out, y, -33.25, right + out, h, -5.6 + out, color)
  }
  box(left, 17.42, -33.2, right, eave, -5.59, lead, 5)
  for (const d of [5.6, 33.2]) {
    face([[left, eave, -d], [right, eave, -d], [right, ridge, -21.2], [left, ridge, -21.2]], lead, 5)
    for (const x of [left, right])
      face([[x, eave, -d], [x, eave, -21.2], [x, ridge, -21.2]], shade)
  }
  // Rear transverse ridges. Let the planes die into the main pitch.
  for (const [a, peak, b, h] of [[left, -7.4, 1.6, 20.22], [16.5, 24.9, right, 19.54]]) {
    for (const x of [a, b]) {
      face([[x, eave, -21.2], [x, eave, -35.9], [peak, h, -35.9], [peak, h, -21.2]], lead, 5)
      for (const z of [-35.9, -21.2])
        face([[x, eave, z], [peak, eave, z], [peak, h, z]], shade)
    }
  }
}

// The two outer doors each have four long lights between short panels.
// The middle bay reads as a wider, unbroken blue-grey plane in this view.
function entrance(f, x, half, middle) {
  const l = x - half, r = x + half
  panel(f, l, 3, r, 7, -5.84, iron)
  if (middle) {
    panel(f, l + 0.06, 3.06, r - 0.06, 6.94, -5.79, 0x596773)
    return
  }
  const paint = 0x837f75
  for (let j = 0; j < 4; j++) {
    const a = l + j * half / 2, b = a + half / 2
    for (const [y, h, color, kind] of [[3.48, 3.8, 0x625f57, 0], [3.98, 6.27, glass, 9.375],
      [6.45, 6.74, 0x625f57, 0]]) {
      rectReveal(f, a + 0.1, y, b - 0.1, h, { from: -5.72, to: -5.8, color: paint, light: [1, 0.8, 0.6, 0.7] })
      panel(f, a + 0.1, y, b - 0.1, h, -5.8, color, kind)
    }
    sashFrame(f, a, 3.3, b, 6.92, {
      stiles: [0.1, -5.72, paint], rails: [0.18, -5.72, paint], at: [3.3, 3.8, 6.27, 6.74], inset: 0.1,
    })
  }
  panel(f, x - 0.025, 3.3, x + 0.025, 6.92, -5.7, iron)
}

function elevation(f, { bays, entrances, columns }) {
  const { box } = f
  let start = -15.4
  for (const [i, x] of bays.entries()) {
    const a = x - 0.69, b = x + 0.69
    const door = i >= 6 && i <= 8
    const half = door ? entrances[i - 6] / 2 : 0.69
    const wall = i >= 5 && i <= 9 ? shade : stone
    // Align the change in stone tone with the outer columns rather than a window jamb.
    if (i === 5 || i === 10) {
      const split = i === 5 ? columns[0] : columns[5]
      box(start, -0.5, -5.86, split, 17.42, -5.6, i === 5 ? stone : shade, -1)
      start = split
    }
    box(start, -0.5, -5.86, x - half, 17.42, -5.6, wall, -1)
    start = x + half
    if (door) {
      box(x - half, 7, -5.86, a, 17.42, -5.6, wall, -1)
      box(b, 7, -5.86, x + half, 17.42, -5.6, wall, -1)
    }
    if (!door) box(a, -0.5, -5.86, b, 0.96, -5.6, shade)
    // Two divided sash tiers, attic lights and lower plinth grilles.
    for (const [y, top, next, rows] of [[0.96, 2, 4, 1], [4, 7, 8.91, 6],
      [8.91, 12.19, 13.7, 6], [13.7, 14.78, 17.42, 2]]) {
      if (y < 3 && door) continue
      box(a, top, -5.86, b, next, -5.6, wall, -1)
      if (y < 3 && i >= 4 && i <= 10) continue
      if (y === 4 && door) {
        entrance(f, x, half, i === 7)
        continue
      }
      panel(f, a, y, b, top, -5.83, iron)
      panel(f, a + 0.058, y + 0.06, b - 0.058, top - 0.065, -5.81, y < 3 ? iron : glass, 9.375)
      const bars = y < 3 ? 8 : 4
      for (let j = 1; j < bars; j++) {
        const u = a + (j * 1.38) / bars
        panel(f, u - 0.018, y, u + 0.018, top, -5.775, sash)
      }
      for (let j = 1; j < rows; j++) {
        const v = y + ((top - y) * j) / rows
        panel(f, a, v - 0.02, b, v + (j === 3 ? 0.052 : 0.02), -5.76, sash)
      }
      if (y >= 4 && rows === 6) {
        box(a - 0.13, y - 0.12, -5.77, b + 0.13, y, -5.44, light)
      }
      if (y === 8.91) {
        for (const l of [a - 0.115, b]) box(l, y, -5.68, l + 0.115, top + 0.19, -5.52, light)
        box(a - 0.17, top, -5.69, b + 0.17, top + 0.36, -5.49, shade)
        box(a - 0.3, top + 0.36, -5.75, b + 0.3, top + 0.53, -5.32, light)
      }
    }
  }
  box(start, -0.5, -5.86, 33.95, 17.42, -5.6, stone, -1)
}

// Successive rings, in increasing height. Alternating radii describe the
// light-and-shadow rhythm of the shafts without painting on vertical lines.
function turned({ face }, x, z, rings, segments, flute = 0) {
  const circle = (i, h, r) => {
    const t = i * 2 * Math.PI / segments, radius = r - (i % 2) * flute
    return [x + radius * Math.cos(t), h, z + radius * Math.sin(t)]
  }
  for (let k = 1; k < rings.length; k++) {
    const [y, a] = rings[k - 1], [h, b, color] = rings[k]
    for (let i = 0; i < segments; i++) {
      const low = circle(i, y, a), next = circle(i + 1, y, a), high = circle(i, h, b)
      const pts = b ? [low, next, circle(i + 1, h, b), high] : [low, next, high]
      face(pts, color, 0, 0.89 + 0.1 * Math.cos((i + 2) * 2 * Math.PI / segments) - (i % 2) * flute * 2.7)
    }
  }
}

function disk({ face }, x, y, z, r, color) {
  const p = i => [x + r * Math.cos(i * Math.PI / 9), y + r * Math.sin(i * Math.PI / 9), z]
  for (let i = 0; i < 18; i++) face([[x, y, z], p(i), p(i + 1)], color)
}

function portico(f, { columns }) {
  const { box, face } = f
  box(-0.42, -0.57, -5.7, 18.42, 3, -1.64, shade)
  for (let i = 0; i < 18; i++) {
    const w = 12.42 - i * 0.17, z = 3.4 - i * 0.28, h = (i + 1) / 6
    box(9 - w, -0.58, z - 0.28, 9 + w, h, z, stone)
    panel(f, 9 - w, h - 0.061, 9 + w, h, z + 0.012, shade)
    for (const side of [-1, 1]) {
      const x = 9 + side * (w - 0.3)
      if (i % 2 === 0) box(x - 0.023, h, z - 0.08, x + 0.023, h + 0.94, z - 0.034, iron)
      const t = x - side * 0.17
      face([[x, h + 0.89, z], [t, h + 1.057, z - 0.28],
        [t, h + 1.118, z - 0.28], [x, h + 0.951, z]], iron)
    }
  }
  for (const x of columns) {
    box(x - 0.77, 3, -2.86, x + 0.77, 3.26, -1.32, light)
    turned(f, x, -2.09, [[3.26, 0.75], [3.39, 0.77, light], [3.52, 0.62, shade],
      [3.64, 0.69, light], [3.73, 0.6, light]], 16)
    turned(f, x, -2.09, [[3.72, 0.6], [14.43, 0.535, light]], 40, 0.048)
    // Two narrow collars cross the fluting a little above the plinth.
    turned(f, x, -2.09, [[4.39, 0.53], [4.42, 0.64, shade], [4.5, 0.64, shadow],
      [4.58, 0.63, light], [4.66, 0.64, shadow], [4.69, 0.53, shade]], 12)
    turned(f, x, -2.09, [[14.42, 0.54], [14.58, 0.67, light], [14.69, 0.63, shade],
      [15.12, 0.77, light]], 16)
    box(x - 0.81, 15.07, -2.88, x + 0.81, 15.43, -1.3, light)
    for (const u of [x - 0.6, x + 0.6]) {
      disk(f, u, 14.99, -1.28, 0.27, shade)
      disk(f, u, 14.99, -1.26, 0.207, light)
      disk(f, u, 14.99, -1.24, 0.104, shadow)
    }
  }
  for (const [y, h, edge, color] of [[15.42, 15.6, 0.12, light], [15.6, 16.15, 0.04, stone],
    [16.15, 16.26, 0.19, light], [16.26, 16.87, 0.09, stone], [16.87, 17.12, 0.21, shadow],
    [17.12, 17.37, 0.39, light]]) box(-edge, y, -5.8, 18 + edge, h, -1.23 + edge, color)
  face([[-0.44, 17.37, -1.06], [18.44, 17.37, -1.06], [9, 19.7, -1.06]], stone)
  for (let i = 0; i < 54; i++) {
    const x = 0.17 + i / 3
    box(x - 0.093, 16.91, -1.03, x + 0.093, 17.12, -0.87, light)
  }
  for (const x of [-0.44, 18.44]) {
    face([[x, 17.37, -0.76], [9, 19.7, -0.76], [9, 19.7, -17], [x, 17.37, -17]], lead, 5)
    face([[x, 17.37, -1.06], [x, 17.37, -0.76], [9, 19.7, -0.76], [9, 19.7, -1.06]], shade)
    for (const [y, h, z, color] of [[-0.43, -0.26, -0.86, shadow], [-0.26, 0.06, -0.74, light]])
      face([[x, 17.37 + y, z], [9, 19.7 + y, z], [9, 19.7 + h, z], [x, 17.37 + h, z]], color)
  }
}

function belfry(f) {
  const { face, box } = f, x = 8.8, z = -21.25
  for (const [y, h, r, c] of [[18.7, 23.65, 4.45, stone], [23.65, 23.94, 4.75, light],
    [23.94, 24.8, 4.5, stone], [24.8, 25.08, 4.67, light]]) box(x - r, y, z - r, x + r, h, z + r, c)
  turned(f, x, z, [[25, 4.12], [26.62, 3.9, light], [27.03, 4.1, shade], [27.1, 0, stone]], 8)
  turned(f, x, z, [[28.34, 1.26], [28.48, 1.18, iron], [29.16, 0.72, iron],
    [30.02, 0.55, lead], [30.34, 0.12, iron], [33.34, 0.12, iron]], 12)
  for (let j = 0; j < 8; j++) {
    const t = (j + 0.5) * Math.PI / 4
    const u = x + 3.03 * Math.sin(t), v = z + 3.03 * Math.cos(t)
    turned(f, u, v, [[27, 0.58], [27.4, 0.54, light], [27.62, 0.41, shade],
      [32.26, 0.4, light], [32.53, 0.65, shade], [33.35, 0.65, light]], 10)
    const arch = (i, h) => {
      const a = i * Math.PI / 8, dx = Math.cos(a), angle = t + Math.PI / 8
      return [x + dx * Math.cos(angle) + 2.75 * Math.sin(angle), h,
        z - dx * Math.sin(angle) + 2.75 * Math.cos(angle)]
    }
    const point = i => arch(i, 30.42 + Math.sin(i * Math.PI / 8))
    for (let i = 0; i < 8; i++) face([point(i), point(i + 1), arch(i + 1, 33.3), arch(i, 33.3)], shade)
  }
  const copper = 0x57817d, gold = 0xe0ae51
  turned(f, x, z, [[33.18, 3.51], [33.56, 3.91, shade], [33.89, 3.8, light],
    [34.07, 3.02, shade], [36.2, 3.02, stone], [36.5, 3.3, light], [36.66, 3.05, shade]], 16)
  disk(f, x, 35.13, z + 3.04, 1.02, shadow)
  disk(f, x, 35.13, z + 3.06, 0.88, light)
  for (let i = 0; i < 12; i++) {
    const a = Math.PI * i / 6, u = x + 0.72 * Math.cos(a), h = 35.13 + 0.72 * Math.sin(a)
    panel(f, u - 0.036, h - 0.08, u + 0.036, h + 0.08, z + 3.08, iron)
  }
  turned(f, x, z, [[36.65, 3.05], [37.8, 2.86, copper], [38.82, 2.36, copper],
    [39.68, 1.73, copper], [40.25, 0.75, copper]], 32, 0.1)
  // Abstract the small gilded figure at the summit rather than infer its pose.
  turned(f, x, z, [[40.18, 0.76], [40.75, 0.71, iron], [41, 0.46, gold],
    [42.92, 0.29, gold], [43.6, 0.64, gold], [44.07, 0.24, gold], [44.5, 0.32, gold],
    [44.88, 0, gold]], 10)
}

export function draw(batch, { ring, fit }) {
  const f = rowFrame(batch, ring[0], ring[1], -0.9)
  mass(f, fit)
  elevation(f, fit)
  portico(f, fit)
  belfry(f)
}
