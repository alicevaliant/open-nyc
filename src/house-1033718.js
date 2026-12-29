import { rowFrame } from './row-frame.js'

// West 79th Street. The two high wings frame an open light court; only
// the arched screen and a low roof connect them at the front.
const ashlar = 0xdacdbd, brick = 0xe1daca, trim = 0xf1e7d6, relief = 0xb0a392
const frame = 0x403936, dark = 0x292e35, bronze = 0xa98450, gilding = 0xd9b572
const inside = 0xa79c8c, deck = 0x867b72, grade = -0.68
const left = 12.53, right = 17.49, mid = 15.01

function panel({ face }, l, y, r, h, z, color, kind = 0) {
  face([[l, y, z], [r, y, z], [r, h, z], [l, h, z]], color, kind)
}

function disc({ face }, x, y, z, rad, color) {
  const p = t => [x + rad * Math.cos(t), y + rad * Math.sin(t), z]
  for (let i = 0; i < 8; i++) face([[x, y, z], p(i * Math.PI / 4), p((i + 1) * Math.PI / 4)], color)
}

// Cornice shadows and recessed double-hung windows. The inner openings on
// the fourth level have three planes rather than one flat pair of lights.
function window(f, x, y, h, w, bow, low) {
  const { box, face } = f, l = x - w / 2, r = x + w / 2
  panel(f, l, y, r, h, -0.194, frame)
  const z = bow ? 0.134 : -0.086
  const inset = bow ? 0.486 : 0.096
  panel(f, l + inset, y + 0.07, r - inset, h - 0.07, z, low ? 0x4b5052 : 0x596979, 9.25)
  if (bow) {
    for (const s of [-1, 1]) {
      const a = x + (s * w) / 2, b = a - s * inset
      face([[a, y, -0.14], [b, y, z], [b, h, z], [a, h, -0.14]], frame)
      face([[a - 0.06 * s, y + 0.08, -0.074], [b + 0.04 * s, y + 0.08, 0.13],
        [b + 0.04 * s, h - 0.08, 0.13], [a - 0.06 * s, h - 0.08, -0.074]], 0x60707e, 9.25)
      panel(f, b - 0.038, y, b + 0.038, h, z + 0.014, frame)
    }
  } else box(x - 0.064, y, -0.19, x + 0.064, h, low ? 0.012 : -0.015, low && w > 1.9 ? ashlar : frame)
  const t = (y + h) / 2
  panel(f, l + inset, t - 0.044, r - inset, t + 0.044, z + 0.016, frame)
  box(l - 0.116, y - 0.14, -0.215, r + 0.116, y, bow ? 0.249 : 0.147, relief)
  if (low) return
  if (y < 13) {
    box(l - 0.209, h, -0.017, r + 0.209, h + 0.234, 0.138, ashlar)
    box(l - 0.257, h + 0.215, -0.04, r + 0.257, h + 0.315, 0.26, trim)
    for (const edge of [l, r]) box(edge - 0.1, y, -0.108, edge + 0.1, h + 0.04, 0.079, ashlar)
    for (let i = -2; i <= 2; i++) box(x + i * 0.098 - 0.042, h + 0.11, 0.092, x + i * 0.098 + 0.042, h + 0.441, 0.337, trim)
    if (y < 8) {
      disc(f, x, h + 0.61, 0.081, 0.208, relief)
      disc(f, x, h + 0.61, 0.14, 0.126, trim)
    }
  }
}

function frontWing(f, east) {
  const a = east ? right : 0, b = east ? f.length : left
  const centers = east ? [20.29, 23.8, 27.17] : [2.74, 6.15, 9.65]
  const { box } = f, roof = east ? 32.73 : 32.7
  for (let i = 0; i < 10; i++) {
    const low = i < 2
    const y = i === 0 ? 0.91 : i === 1 ? 4.06 : 7.15 + 3.075 * (i - 2)
    const h = y + (i === 0 ? 1.825 : 1.773)
    const color = low ? ashlar : brick
    let start = a
    for (const [j, x] of centers.entries()) {
      const w = j === 1 ? 1.46 : 2.13
      box(start, y, -0.255, x - w / 2, h, 0, color)
      window(f, x, y, h, w, i >= 3 && j === (east ? 0 : 2), low)
      start = x + w / 2
    }
    box(start, y, -0.255, b, h, 0, color)
    box(a, h, -0.255, b, i === 0 ? 4.06 : i === 1 ? 7.15 : i === 9 ? roof : y + 3.075, 0, color)
  }
  box(a, -1.41, -0.26, b, 0.91, 0, ashlar)
  for (const [h, z] of [[0.73, 0.19], [3.19, 0.085], [6.36, 0.148], [6.57, 0.19], [6.86, 0.287], [7.02, 0.334], [10.033, 0.143], [roof, 0.129]]) {
    box(a, h, -0.25, b, h + 0.113, z, trim)
  }
  for (let h = 1.06; h < 6.35; h += 0.449) {
    if (h > 2.76 && h < 4 || h > 5.84) panel(f, a, h, b, h + 0.031, 0.013, relief)
    else for (const [l, r] of [[a, centers[0] - 1.08], [centers[0] + 1.08, centers[1] - 0.75],
      [centers[1] + 0.75, centers[2] - 1.08], [centers[2] + 1.08, b]]) panel(f, l, h, r, h + 0.031, 0.013, relief)
  }
  // Alternating rosettes along the edge piers and between the lower bays.
  for (const x of [a + 0.44, b - 0.44, centers[1] - 1.45, centers[1] + 1.37]) {
    const edge = x < a + 1 || x > b - 1
    for (let y = 7.6; y < (edge ? 14.6 : 10); y += 0.734) {
      box(x - 0.391, y - 0.232, 0, x + 0.391, y + 0.232, 0.053, relief)
      panel(f, x - 0.363, y - 0.198, x + 0.363, y + 0.198, 0.063, trim)
      for (const dx of [-0.218, 0, 0.218]) disc(f, x + dx, y, 0.086, 0.094, relief)
    }
  }
}

function lamp(f, x) {
  const { box } = f
  box(x - 0.37, -0.24, 0.49, x + 0.37, 1.23, 1.2, ashlar)
  box(x - 0.285, 1.23, 0.58, x + 0.285, 1.34, 1.11, relief)
  box(x - 0.18, 1.34, 0.65, x + 0.18, 1.53, 1.04, frame)
  box(x - 0.035, 1.53, 0.804, x + 0.035, 3.3, 0.884, frame)
  for (const [y, w] of [[1.58, 0.1], [1.89, 0.139], [2.04, 0.196], [2.36, 0.119]]) {
    box(x - w, y, 0.733, x + w, y + 0.224, 0.965, bronze)
  }
  disc(f, x, 3.31, 0.93, 0.166, 0xfff1cb)
}

function entrance(f) {
  const { box, face } = f
  const spring = 3.43, rise = 2.15, width = 2.48
  box(left, -1.41, -0.5, right, 0.085, 0.177, relief)
  box(left, 0.064, -0.44, right, spring, -0.35, dark)
  const p = (t, a, b, z) => [mid + a * Math.cos(t), spring + b * Math.sin(t), z]
  for (let i = 0; i < 24; i++) {
    const t = (i * Math.PI) / 24, u = ((i + 1) * Math.PI) / 24
    const a = p(t, width, rise, 0), b = p(u, width, rise, 0)
    face([b, a, [a[0], 6.86, 0], [b[0], 6.86, 0]], ashlar)
    face([[mid, spring, -0.35], p(t, width, rise, -0.35), p(u, width, rise, -0.35)], dark)
    face([a, b, p(u, width, rise, -0.35), p(t, width, rise, -0.35)], relief)
    for (const [w, h, z] of [[width, rise, -0.152], [1.33, 1.072, -0.106]]) {
      face([p(t, w - 0.115, h - 0.115, z), p(t, w, h, z), p(u, w, h, z), p(u, w - 0.115, h - 0.115, z)], bronze)
    }
    if (i % 3 === 0 && i > 2 && i < 22) {
      face([p(t, width, rise, 0.037), p(t, 3.26, 3.04, 0.037), p(t + 0.019, 3.26, 3.04, 0.037), p(t + 0.019, width, rise, 0.037)], relief)
    }
  }
  for (const s of [-1, 1]) {
    face([[mid + s * 0.73, 4.27, -0.19], [mid + s * 0.85, 4.27, -0.19],
      [mid + s * 1.21, 5.29, -0.19], [mid + s * 1.08, 5.29, -0.19]], bronze)
    lamp(f, mid + s * 3.49)
  }
  for (const h of [0.18, 1.13, 2.19, spring - 0.063]) box(left, h, -0.27, right, h + 0.098, -0.123, bronze)
  for (const dx of [-2.401, -1.25, 0, 1.25, 2.401]) {
    box(mid + dx - 0.06, 0.08, -0.278, mid + dx + 0.06, dx === 0 ? 2.22 : spring, -0.095, bronze)
  }
  for (let i = 0; i < 32; i++) {
    const x = left + 0.154 * i + 0.092
    box(x - 0.016, 0.14, -0.22, x + 0.016, 2.02, -0.143, gilding)
    face([[x, 1.933, -0.125], [x + 0.055, 2.017, -0.125], [x, 2.111, -0.125], [x - 0.055, 2.017, -0.125]], gilding)
  }
  box(left, 6.86, -0.388, right, 7.14, 0.336, trim)
  box(left, 7.14, -0.318, right, 7.315, 0.152, ashlar)
  box(mid - 0.54, 5.865, -0.17, mid + 0.54, 7.34, 0.36, relief)
  for (let i = -2; i <= 2; i++) {
    box(mid + 0.186 * i - 0.08, 5.956, 0.344, mid + 0.186 * i + 0.08, 6.757, 0.552 - 0.056 * Math.abs(i), trim)
  }
  disc(f, mid, 7.54, 0.073, 0.534, ashlar)
  for (let i = 1; i < 8; i++) {
    const a = Math.PI * i / 8
    face([[mid, 7.54, 0.11], [mid + 0.46 * Math.cos(a - 0.057), 7.54 + 0.46 * Math.sin(a - 0.057), 0.11],
      [mid + 0.46 * Math.cos(a + 0.057), 7.54 + 0.46 * Math.sin(a + 0.057), 0.11]], relief)
  }
  for (let i = -1; i <= 1; i++) disc(f, mid + 0.377 * i, 7.379, 0.227, 0.238, trim)
}

function court(f) {
  const { face } = f
  // Far window pairs visible through the slot and shadowed side lights.
  for (let i = 0; i < 9; i++) {
    const y = 4.6 + 3.075 * i
    for (const x of [13.06, 14, 15.49, 16.44]) {
      panel(f, x, y, x + 0.81, y + 1.76, -15.29, dark)
      panel(f, x + 0.073, y + 0.079, x + 0.737, y + 1.68, -15.21, 0x566572, 9.25)
      panel(f, x, y + 0.87, x + 0.81, y + 0.93, -15.15, frame)
    }
    for (const x of [left + 0.02, right - 0.02]) {
      for (const z of [-2.36, -5.2, -8.17, -11.24, -14.25]) {
        face([[x, y, z], [x, y, z + 1.06], [x, y + 1.74, z + 1.06], [x, y + 1.74, z]], dark)
      }
    }
  }
}

export function draw(batch, { ring }) {
  const f = rowFrame(batch, ring[0], ring[1], grade)
  const { box, length } = f
  function mass(a, b, start, end, h) {
    box(a, -1.41, -end, b, h - 0.117, -start, inside)
    box(a, h - 0.117, -end, b, h, -start, deck, 5)
  }
  mass(0, left, 0.255, 11.55, 32.7)
  mass(right, length, 0.255, 11.33, 32.73)
  mass(2.3, left, 11.55, 15.37, 32.7)
  mass(right, 28.03, 11.33, 15.37, 32.73)
  mass(left, right, 0.4, 15.37, 3.84)
  mass(2.3, 28.03, 15.37, 25.92, 32.95)
  mass(4.1, 26.61, 20, 25.33, 35.93)
  mass(13.91, 16.16, 18.3, 20.6, 40.08)
  frontWing(f, false)
  frontWing(f, true)
  court(f)
  entrance(f)
}
