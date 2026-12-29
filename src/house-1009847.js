import { TILE } from './geo.js'
import { rowFrame } from './row-frame.js'

const brick = 0xb86850,
  red = 0x944d3c,
  stone = 0xbb8873,
  shade = 0x79534a,
  iron = 0x1d2026,
  blue = 0x424959,
  lead = 0x6b788a

function panel({ face }, l, y, r, h, z, color, kind = 0) {
  face([[l, y, z], [r, y, z], [r, h, z], [l, h, z]], color, kind)
}

// Keep the bed joints and occasional darker headers out of the openings.
function masonry(f, holes, eave, garden) {
  function spans(low, high, draw) {
    let a = 0
    for (const [l, y, r, h] of holes) {
      if (y >= high || h <= low) continue
      draw(a, l)
      a = r
    }
    draw(a, f.length)
  }
  const rows = new Set([1.05, eave, ...holes.flatMap(([, y, , h]) => [y, h])])
  let start = -0.6
  for (const top of [...rows].sort((a, b) => a - b)) {
    spans(start, top, (l, r) => panel(f, l, start, r, top, 0, top <= 1.05 ? red : brick))
    start = top
  }
  for (let i = 0; i < 97; i++) {
    const y = 0.044 + i * 0.076
    spans(y - 0.056, y + 0.008, (l, r) => {
      panel(f, l, y, r, y + 0.008, 0.007, y < 1 ? 0xab705a : 0xc98468)
      for (let x = ((7 * i) % 13) * 0.112; x < r - 0.13; x += 1.456) {
        if (x > l + 0.02)
          panel(f, x, y - 0.056, x + 0.1, y - 0.003, 0.007, i % 3 ? 0xac5f4a : 0xc47257)
      }
    })
  }
  if (!garden) {
    f.box(-0.045, 0.82, -0.02, f.length, 1.055, 0.045, stone)
    for (let i = 1; i < 6; i++) {
      const x = (i * f.length) / 6
      panel(f, x, 0.82, x + 0.01, 1.055, 0.052, shade)
    }
  }
}

// Small bevels around the three inset panels. The centre breaks the top line.
function head(f, x, y) {
  for (const i of [-1, 0, 1]) {
    const l = x + 0.4 * i - 0.2,
      h = y + (i ? 0.214 : 0.278)
    f.box(l, y, 0, l + 0.4, h, 0.081, stone)
    const rim = (s, z) => [
      [l + s, y + s, z], [l + 0.4 - s, y + s, z],
      [l + 0.4 - s, h - s, z], [l + s, h - s, z],
    ]
    const outer = rim(0.015, 0.081), a = rim(0.032, 0.105), b = rim(0.054, 0.081)
    for (let j = 0; j < 4; j++) {
      const k = (j + 1) % 4
      f.face([outer[j], outer[k], a[k], a[j]], stone)
      f.face([a[j], a[k], b[k], b[j]], j === 0 ? 0xdba68a : shade)
    }
  }
}

function sash(f, l, y, r, h, z, lit) {
  const { box } = f
  const mid = (y + h) / 2, x = (l + r) / 2
  for (const [a, b, d] of [[y, mid, z], [mid, h, z + 0.039]]) {
    panel(f, l, a, r, b, d, lit ? 0x8a8074 : 0x405262, lit ? 9.25 : 9.375)
    box(x - 0.015, a, d - 0.006, x + 0.015, b, d + 0.034, iron)
  }
  for (const a of [l, r - 0.068]) box(a, y, z - 0.01, a + 0.068, h, z + 0.098, iron)
  for (const a of [y, mid - 0.034, h - 0.068])
    box(l + 0.066, a, z - 0.012, r - 0.066, a + 0.068, z + 0.091, iron)
}

function opening(f, [l, y, r, h, type]) {
  const { box, face } = f
  const x = (l + r) / 2
  const z = type === 'garden' ? -0.32 : -0.18
  const rim = (d) => [[l, y, d], [r, y, d], [r, h, d], [l, h, d]]
  const a = rim(0), b = rim(z)
  for (let j = 0; j < 4; j++) {
    const k = (j + 1) % 4
    face([a[j], b[j], b[k], a[k]], j === 0 ? stone : red, 0, j === 0 ? 1 : 0.64)
  }
  if (type === 'garden') {
    // Behind the tree and boundary wall: no reliable door or stair detail.
    panel(f, l, y, r, h, z, 0x392e2d)
    for (const s of [l, r - 0.086]) box(s, y, z - 0.02, s + 0.086, h, -0.19, iron)
    box(l, h - 0.095, z - 0.01, r, h, -0.18, iron)
    return
  }
  if (type === 'low') {
    panel(f, l, y, r, h, z, 0x334243, 9.375)
    for (const s of [l, x - 0.026, r - 0.052]) box(s, y, z - 0.01, s + 0.052, h, -0.11, iron)
    for (let i = 1; i < 7; i++) {
      const s = l + ((r - l) * i) / 7
      box(s - 0.011, y, -0.061, s + 0.011, h, -0.032, iron)
    }
    return
  }
  sash(f, l, y, r, h, z, type === 'warm')
  box(l - 0.074, y - 0.147, 0, r + 0.074, y, 0.115, stone)
  box(l - 0.032, y - 0.171, -0.01, r + 0.032, y - 0.147, 0.067, shade)
  head(f, x, h)
}

function elevation(f, centers, eave, garden = false) {
  const holes = []
  for (const x of centers) {
    if (garden) holes.push([x - 0.6, -0.03, x + 0.6, 3.3, 'garden'])
    else {
      holes.push([x - 0.5, -0.13, x + 0.5, 0.78, 'low'])
      holes.push([x - 0.48, 1.8, x + 0.48, 3.6, x === 3.37 ? 'warm' : 'dark'])
    }
    holes.push([x - 0.48, garden ? 4.46 : 5, x + 0.48, garden ? 5.95 : 6.75, 'dark'])
  }
  masonry(f, holes, eave, garden)
  for (const hole of holes) opening(f, hole)
}

function cornice(f, eave) {
  const count = Math.round(f.length / 0.85)
  for (let i = 0; i < count; i++) {
    const x = ((i + 0.5) * f.length) / count
    const profile = [[0.07, -0.414], [0.155, -0.414], [0.155, -0.36],
      [0.23, -0.309], [0.23, -0.27], [0.29, -0.27], [0.29, -0.155], [0.07, -0.155]]
    const side = (s) => profile.map(([z, y]) => [x + s, eave + y, z])
    const a = side(-0.074), b = side(0.074)
    for (let j = 0; j < 6; j++) {
      f.face([a[j], b[j], b[j + 1], a[j + 1]], j === 5 ? blue : iron)
      for (const p of [a, b]) f.face([p[7], p[j], p[j + 1]], blue, 0, 0.76)
    }
  }
}

// Offset both long sides and the Commerce front, but never project the
// fascia through the adjoining building at the back. Each offset corner
// is shared by the two faces that meet there, including the hip seams.
function roof(f, ring, { deck, eave }) {
  const [a, b] = ring
  const u = (b[0] - a[0]) / Math.hypot(b[0] - a[0], b[1] - a[1]),
    v = (b[1] - a[1]) / Math.hypot(b[0] - a[0], b[1] - a[1])
  const plan = ring.map(([i, j]) => {
    const x = ((i - a[0]) * TILE) / 4096, z = ((j - a[1]) * TILE) / 4096
    return [x * u + z * v, z * u - x * v]
  })
  const normals = plan.map(([x, z], i) => {
    const [X, Z] = plan[(i + 1) % 4], w = Math.hypot(X - x, Z - z)
    return [(z - Z) / w, (X - x) / w]
  })
  const corners = plan.map(([x, z], i) => {
    const [p, q] = normals[(i + 3) % 4], [r, s] = normals[i]
    const det = p * s - q * r
    return (offset, y) => {
      const left = i === 3 ? 0 : offset, right = i === 2 ? 0 : offset
      return [x + (left * s - right * q) / det, y, z + (right * p - left * r) / det]
    }
  })
  const section = (z, y) => corners.map((at) => at(z, y))
  const cap = section(-0.34, 0).map(([x, , z]) =>
    [x, deck.intercept + deck.xSlope * x - deck.depthSlope * z, z])
  f.face(cap, 0x787b80, 5)
  const back = (h) => [corners[2](0, h), corners[3](0, h)]
  f.face([...back(-0.6), ...back(eave - 0.59).reverse()], red)
  const lerp = (a, b, t) => a.map((x, i) => x + (b[i] - x) * t)
  let base = section(0, eave - 0.59)
  for (const [z, y, color] of [
    [0.105, -0.59, iron], [0.105, -0.542, blue], [0.145, -0.516, iron],
    [0.145, -0.46, blue], [0.092, -0.46, iron], [0.092, -0.18, 0x292e3b],
    [0.31, -0.18, iron], [0.31, -0.122, blue], [0.35, -0.095, iron],
    [0.35, -0.048, blue], [0.367, -0.048, iron], [0.367, 0, 0x272a30], [0.055, 0, lead],
  ]) {
    const next = section(z, eave + y)
    for (const i of [0, 1, 3]) {
      const j = (i + 1) % 4
      f.face([base[i], base[j], next[j], next[i]], color, 0, i === 0 ? 1 : 0.85)
    }
    if (next[2][1] > base[2][1]) f.face([base[2], base[3], next[3], next[2]], iron)
    base = next
  }
  f.face([base[2], base[3], cap[3], cap[2]], lead)
  for (const i of [0, 1, 3]) {
    const j = (i + 1) % 4
    const pt = (t, s) => lerp(lerp(base[i], cap[i], s), lerp(base[j], cap[j], s), t)
    const quad = (l, r, y, h, color) =>
      f.face([pt(l, y), pt(r, y), pt(r, h), pt(l, h)], color, 0, i === 0 ? 1 : 0.89)
    const n = i === 0 ? 20 : 23
    for (let k = 0; k < 16; k++) {
      const y = k / 17, h = (k + 0.92) / 17
      for (let t = 0; t < n; t++) {
        const l = Math.max(0, t - (k % 2) / 2), r = t + 1 - (k % 2) / 2
        const color = [0xa0a9b7, 0x929eae, 0xa6afbd, 0x98a2b1][(3 * k + t) % 4]
        quad(l / n, r / n, y, h, color)
      }
      if (k % 2) quad(1 - 0.5 / n, 1, y, h, 0x929ba7)
      quad(0, 1, h, (k + 1) / 17, lead)
    }
    quad(0, 1, 16 / 17, 1, blue)
    for (const t of [0, 1]) {
      const flash = (s, h) => {
        const [x, y, z] = pt(s, h)
        return [x + normals[i][0] * 0.008, y, z + normals[i][1] * 0.008]
      }
      const r = t ? 0.991 : 0.009
      f.face([flash(t, 0), flash(r, 0), flash(r, 16 / 17), flash(t, 16 / 17)], lead)
    }
  }
}

function dormer(f, x, eave, garden = false) {
  const { face, box } = f
  const half = garden ? 1.19 : 0.572
  const l = x - half, r = x + half
  const y = eave + 0.055, h = eave + 1.88
  // Cheeks disappear into the pitched slate. The panes sit in front of
  // the slope but well behind the narrow projecting pilasters.
  for (const s of [l, r]) {
    face([[s, eave, 0.061], [s, eave, 0.026], [s, h, -0.317], [s, h, 0.061]], lead, 0, 0.72)
    const a = s === l ? l : r - 0.166
    box(a, y, 0.061, a + 0.166, h, 0.188, blue)
    box(a + 0.025, y + 0.28, 0.179, a + 0.141, h - 0.28, 0.213, lead)
    panel(f, a + 0.041, y + 0.31, a + 0.125, h - 0.31, 0.22, blue)
    box(a - 0.012, eave, 0.044, a + 0.178, y + 0.24, 0.209, lead)
    const b = a + 0.083
    face([[b, h - 0.03, 0.2], [b - 0.08, h - 0.12, 0.2],
      [b, h - 0.21, 0.2], [b + 0.08, h - 0.12, 0.2]], iron)
  }
  box(l - 0.035, eave, 0.019, r + 0.035, y, 0.243, blue)
  const top = h - 0.195
  if (garden) {
    const w = (r - l - 0.332) / 3
    for (let i = 0; i < 3; i++) {
      const a = l + 0.166 + i * w
      sash(f, a, y, a + w, top, 0.064, i === 1)
    }
  } else sash(f, l + 0.166, y, r - 0.166, top, 0.064, false)
  box(l + 0.166, top, 0.01, r - 0.166, h, 0.202, lead)
  panel(f, l + 0.21, top + 0.04, r - 0.21, h - 0.04, 0.213, blue)
  box(l - 0.032, h, -0.29, r + 0.032, h + 0.071, 0.23, blue)
  box(l - 0.101, h + 0.071, -0.3, r + 0.101, h + 0.148, 0.291, iron)
  box(l - 0.154, h + 0.148, -0.32, r + 0.154, h + 0.205, 0.32, blue)
  if (garden) {
    const a = [l - 0.11, h + 0.205, 0.3], b = [r + 0.11, h + 0.205, 0.3]
    const peak = [x, h + 0.405, 0.3]
    const back = ([s, t]) => [s, t, -0.34]
    face([a, b, peak], lead)
    for (const p of [a, b]) face([p, peak, back(peak), back(p)], blue)
  }
}

function area({ box, face, length }) {
  const l = 0.1, r = length - 0.09
  box(l, -0.13, 0.01, r, 0.06, 0.49, 0xb4a191)
  for (const y of [0.13, 0.929]) {
    box(l, y, 0.414, r, y + 0.041, 0.454, iron)
    for (const s of [l, r - 0.034]) box(s, y, 0, s + 0.034, y + 0.034, 0.421, iron)
  }
  for (let i = 0; i <= 48; i++) {
    const s = l + 0.02 + ((r - l - 0.04) * i) / 48
    const w = i % 12 ? 0.011 : 0.022
    box(s - w, 0.055, 0.434 - w, s + w, 0.946, 0.434 + w, iron)
  }
  for (const s of [l, r - 0.022]) {
    for (const d of [0.124, 0.254, 0.386]) box(s, 0.05, d, s + 0.022, 0.94, d + 0.021, iron)
  }
  const point = (i, radius, y) => [
    2.51 + radius * Math.cos(i * Math.PI / 5), y, 0.215 + radius * Math.sin(i * Math.PI / 5),
  ]
  for (let i = 0; i < 10; i++) {
    const row = (r, y) => [point(i, r, y), point(i + 1, r, y)]
    face([...row(0.128, 0.06), ...row(0.19, 0.435).reverse()], 0xa95439, 0, 0.8 + i * 0.03)
    face([...row(0.19, 0.435), ...row(0.202, 0.49).reverse()], 0xd08c63)
    face([...row(0.202, 0.49), point(i, 0, 0.455)], 0x674131)
    face([point(i, 0, 0.45), point(i, 0.18, 0.78), point(i + 1, 0.14, i % 2 ? 0.84 : 1.09)],
      i % 2 ? 0x45552b : 0x60743a)
  }
}

export function draw(m, { ring, fit }) {
  const [a, b, c, d] = ring
  const front = rowFrame(m, a, b, -0.68)
  const right = rowFrame(m, b, c, -0.68)
  const garden = rowFrame(m, d, a, -0.68)
  const { eave } = fit
  const wallTop = eave - 0.59
  elevation(front, [1.28, 3.37, 5.46], wallTop)
  elevation(right, [5.61], wallTop)
  elevation(garden, [garden.length - 6.8], wallTop, true)
  area(front)
  roof(front, ring, fit)
  for (const side of [front, right, garden]) cornice(side, eave)
  for (const x of [2.07, 4.66]) dormer(front, x, eave)
  dormer(right, 5.72, eave)
  dormer(garden, garden.length - 1.92, eave, true)
}
