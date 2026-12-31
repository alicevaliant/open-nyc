import { rowFrame } from '../../row-frame.js'
import { bars } from '../../kit/bars.js'
import { rectReveal, sashFrame } from '../../kit/sash.js'
import { panel } from '../../kit/panel.js'

// 5910 Amboy Road. x increases westward; +z runs out to the walk.
const board = 0xd6d9d4, lip = 0xb3bab9, trim = 0xf6f2e5, shade = 0x929492,
  slate = 0x645959, brick = 0x935f4b, dark = 0x443f39

// The lower board laps a little over the one below. Split at head and
// sill levels so the reveals turn back into an actual hole in the wall.
function front(f, l, low, r, high, holes, light = 1) {
  const n = Math.round((high - low) / 0.149)
  const levels = Array.from({ length: n + 1 }, (_, i) => low + (i / n) * (high - low))
  const cuts = [...levels, ...holes.flatMap(([, y, , h]) => [y, h])].sort((a, b) => a - b)
  for (let i = 1; i < cuts.length; i++) {
    const y = cuts[i - 1], h = cuts[i]
    if (h - y < 0.001) continue
    const edges = [l, r]
    for (const [a, b, c, t] of holes) if (y < t && h > b) edges.push(a, c)
    edges.sort((a, b) => a - b)
    for (let j = 1; j < edges.length; j += 2) {
      const a = edges[j - 1], b = edges[j]
      panel(f, a, y, b, h, 0, board, 0, light)
      if (levels.includes(y)) panel(f, a, y, b, y + 0.019, 0.012, lip, 0, light)
    }
  }
  for (const opening of holes) casing(f, ...opening)
}

// The recorded sash edges follow the dark opening. Leave room around
// those edges for the pale stiles and rails inside the wall recess.
const stile = 0.04
function sash(l, y, r, h) {
  return [l - stile, y - stile, r + stile, h + stile, 'sash']
}

function casing(f, l, y, r, h, type) {
  const { box } = f
  const z = type === 'door' ? -0.23 : -0.11
  rectReveal(f, l, y, r, h, { from: z, to: 0.035, color: shade })
  const width = type === 'attic' ? 0.042 : type === 'sash' ? 0.07 : 0.09
  for (const x of [l - width, r]) box(x, y, -0.014, x + width, h, 0.052, trim)
  box(l - width, h, -0.014, r + width, h + width, 0.071, trim)
  box(l - width, y - width, -0.014, r + width, y, 0.091, trim)
  if (type === 'door') return entry(f, l, y, r, h, z)
  if (type === 'obscured') return panel(f, l, y, r, h, z, dark)
  if (type === 'attic') {
    panel(f, l, y, r, h, z, 0x74858a, 9.25)
    bars(f, { x: l, count: 2, pitch: (r - l) / 3, first: 1 }, [[0.023, y, h, z, -0.045, board]])
    return
  }

  const mid = (y + h) / 2, quarter = (h - y - 2 * stile) / 4
  panel(f, l, y, r, h, z, 0x414948, 9.375)
  sashFrame(f, l, y, r, h, {
    stiles: [stile, z, -0.055, board], rails: [stile, z, -0.055, board], at: [y, h - stile], inset: stile,
  })
  bars(f, { x: l + stile, count: 2, pitch: (r - l - 2 * stile) / 3, first: 1 }, [
    [0.017, y + stile, h - stile, z, -0.083, board],
  ])
  for (const b of [mid - quarter, mid + quarter]) {
    box(l + stile, b - 0.015, z, r - stile, b + 0.015, -0.078, board)
  }
  box(l + stile, mid - 0.028, z, r - stile, mid + 0.028, -0.032, trim)
}

function entry(f, l, y, r, h, z) {
  const { box } = f
  const x = (l + r) / 2
  panel(f, l, y, r, h, z, 0xe3ded0, 0, 0.78)
  panel(f, x - 0.28, y + 0.21, x + 0.28, 3.76, z + 0.01, 0x343939, 9.375)
  sashFrame(f, x - 0.39, y, x + 0.39, 3.92, {
    stiles: [0.11, z, -0.14, board], rails: [0.055, z, -0.125, trim], at: [3.07], inset: 0.11,
  })
  box(x - 0.28, y, z, x + 0.28, y + 0.21, -0.14, board)
  box(x - 0.28, 3.76, z, x + 0.28, 3.92, -0.14, board)

  for (const s of [-1, 1]) {
    const post = x + s * 0.495
    box(post - 0.067, y, z, post + 0.067, h, -0.039, board)
    box(post - 0.093, 3.97, z, post + 0.093, 4.035, -0.019, trim)
    // The sidelights end well above the foot of the door.
    const a = x + s * 0.75
    panel(f, a - 0.095, 2.79, a + 0.095, 3.88, -0.18, 0x465151, 9.375)
    sashFrame(f, a - 0.15, y, a + 0.15, 3.935, {
      stiles: [0.055, z, -0.10, board], rails: [0.055, z, -0.10, board], at: [y, 2.735, 3.88], inset: 0.055,
    })
    for (const b of [3.15, 3.51]) box(a - 0.095, b, -0.18, a + 0.095, b + 0.024, -0.145, lip)
  }
  box(l, 4.01, z, r, 4.065, -0.068, trim)
  // A single broad divided light flanked by two squares above the sidelights.
  for (const [a, w] of [[x - 0.75, 0.095], [x, 0.36], [x + 0.75, 0.095]]) {
    panel(f, a - w, 4.14, a + w, 4.3, -0.18, dark, 9.375)
    sashFrame(f, a - w - 0.045, 4.095, a + w + 0.045, 4.345, {
      stiles: [0.045, z, -0.12, board], rails: [0.045, z, -0.12, board], at: [4.095, 4.3], inset: 0.045,
    })
  }
  box(x - 0.017, 4.14, -0.18, x + 0.017, 4.3, -0.125, trim)
}

function section(f, l, r, eave, ridge, back) {
  const { face, box } = f
  const rise = (ridge - eave) / 2.72
  const a = l === 0 ? -0.09 : l === 5 ? 4.9 : l, b = r === 17.74 ? 17.83 : r === 12.75 ? 12.91 : r
  const roof = (z, y, d, h, light) => {
    const rows = Math.round(Math.hypot(z - d, y - h) / 0.154)
    for (let i = 0; i < rows; i++) {
      const t = i / rows, v = (i + 1) / rows
      const course = (x, s) => [x, y + s * (h - y), z + s * (d - z)]
      face([course(a, t), course(b, t), course(b, v), course(a, v)], slate, 0, i % 2 ? light : light * 0.93)
    }
  }
  roof(0.53, eave, -2.19, ridge, 0.92)
  roof(-2.19, ridge, -4.91, back, 1.03)
  box(a, eave - 0.16, 0.005, b, eave - 0.026, 0.53, trim)
  box(l, eave - 0.22, 0, r, eave - 0.16, 0.27, lip)
  panel(f, l, 4.72, r, back, -4.91, lip)
  face([[a, eave, 0.53], [b, eave, 0.53], [b, eave - 0.04, 0.53], [a, eave - 0.04, 0.53]], slate)
  for (const x of [l, r]) {
    if (l !== 5 && x > 0 && x < 17.74) continue
    const color = x === l ? lip : board
    face([[x, -0.4, 0], [x, -0.4, -4.91], [x, back, -4.91], [x, eave + 0.53 * rise, 0]], color)
    face([[x, eave + 0.53 * rise, 0], [x, back, -4.91], [x, ridge, -2.19]], color)
    for (const [z, h, d, y] of [[0.53, eave, -2.19, ridge], [-2.19, ridge, -4.91, back]]) {
      const t = x === l ? a : b
      face([[t, h, z], [t, y, d], [t, y - 0.105, d], [t, h - 0.105, z]], trim)
    }
  }
}

function stack({ box }, x, z, h) {
  box(x - 0.26, h - 1.69, z - 0.32, x + 0.26, h, z + 0.32, brick)
  for (let i = 1; i <= 15; i++) {
    const y = h - i * 0.092
    box(x - 0.264, y, z - 0.324, x + 0.264, y + 0.014, z + 0.324, 0xaf8973)
  }
  box(x - 0.294, h - 0.091, z - 0.352, x + 0.294, h, z + 0.352, 0x704638)
}

function porch({ box, face }) {
  box(4.93, 1.45, 0, 12.79, 1.78, 2.27, 0xb9b6a9)
  for (const x of [5.08, 7.59, 10.12, 12.6]) {
    const pier = (w, y, h, color) => box(x - w, y, 2.08 - w, x + w, h, 2.08 + w, color)
    pier(0.165, 0.1, 1.45, shade)
    pier(0.163, 1.78, 1.91, trim)
    pier(0.146, 1.91, 2.05, board)
    pier(0.133, 2.05, 4.03, trim)
    pier(0.149, 4.03, 4.12, board)
    pier(0.167, 4.12, 4.18, trim)
  }
  for (let i = 0; i < 3; i++) box(5.32, 1.18, 2.27, 7.31, 1.64 - i * 0.14, 2.59 + i * 0.3, shade)
  // Only the beam over the posts and its side returns hang below the
  // soffit. Extending the beam to the wall would blank the transom.
  box(4.89, 4.18, 1.91, 12.86, 4.43, 2.24, lip)
  for (const x of [4.89, 12.56]) box(x, 4.18, 0, x + 0.30, 4.43, 1.91, lip)
  for (const [l, r, y, z] of [[4.92, 12.85, 4.19, 2.27], [5, 12.75, 5.82, 0.14]]) {
    box(l, y, z - 0.12, r, y + 0.03, z + 0.02, trim)
    for (let x = l + 0.06; x < r - 0.06; x += 0.089) {
      box(x, y + 0.03, z - 0.07, x + 0.052, y + 0.125, z + 0.024, trim)
    }
  }
  box(4.85, 4.33, 0.02, 12.93, 4.48, 2.38, trim)
  face([[4.85, 4.48, 2.38], [12.93, 4.48, 2.38], [12.93, 5.01, 0], [4.85, 5.01, 0]], slate)
  for (const x of [4.85, 12.93]) face([[x, 4.48, 2.38], [x, 4.48, 0], [x, 5.01, 0]], lip)
}

function garden({ face, box }) {
  // The class-2 ground drops by over a metre before the walk. Leave
  // the stair cut open on the right rather than running lawn across it.
  for (const [a, b] of [[0, 15.06], [16.68, 17.74]]) {
    box(a, -0.39, 0, b, 0.9, 9.61, 0x756553)
    for (let j = 0; j < 3; j++) {
      let x = a
      for (let i = 0; x < b - 0.04; i++) {
        const f = (i + j * 3) % 5
        const r = Math.min(x + [0.59, 0.36, 0.63, 0.47, 0.5][f], b)
        const y = 0.29 * j
        box(x, y, 9.59, r - 0.02, y + 0.27, 9.64 + f * 0.013,
          [0x99846d, 0x81766a, 0x8f7866, 0xad9071, 0xa29988][f])
        x = r
      }
    }
    box(a, 0.87, 9.29, b, 0.96, 9.71, 0xab987e)
    for (const x of [a, b]) face([[x, 0.9, 9.54], [x, 0.9, 0], [x, 1.31, 0]], 0x77695a)
    face([[a, 0.9, 9.54], [b, 0.9, 9.54], [b, 1.31, 0], [a, 1.31, 0]], 0x71904d)
  }
  box(15.06, -0.45, 0, 16.68, 1.12, 7.8, 0x78904e)
  for (let i = 0; i < 6; i++) box(15.06, -0.14, 7.8, 16.68, 0.96 - 0.16 * i, 8.11 + 0.31 * i, shade)
  for (const [x, z, w, h] of [
    [2.24, 1.38, 0.66, 1.19], [4.07, 1.45, 0.93, 2.41], [8.14, 3.16, 0.77, 1.22],
    [11.53, 3.03, 0.68, 1.14], [12.72, 3.12, 0.81, 1.16], [14.18, 2.79, 0.86, 1.18],
    [16.36, 1.67, 1.34, 3.87],
  ]) {
    const profile = [[0, 0.75], [0.4, 0.97], [0.79, h > 2 ? 0.7 : 1], [1, h > 2 ? 0.24 : 0.86]]
    const pt = (i, j) => {
      const a = i * Math.PI / 5, [y, r] = profile[j]
      return [x + w * r * Math.cos(a), 1.13 + y * h + 0.032 * Math.sin(i * 0.6 * Math.PI + j * 1.84), z + 0.72 * r * Math.sin(a)]
    }
    for (let i = 0; i < 10; i++) {
      for (let j = 0; j < 3; j++) {
        face([pt(i, j), pt(i + 1, j), pt(i + 1, j + 1), pt(i, j + 1)],
          h > 2 ? 0x455d37 : 0x586834, 0, 0.69 + 0.14 * j + 0.08 * Math.sin(i * 7))
      }
      if (h < 1.2 && i < 6) {
        const [a, b, c] = pt(i, 3)
        for (let j = 0; j < 5; j++) {
          const l = a + 0.068 * Math.cos(j * 4), y = b + 0.05 * Math.sin(i * 8 + j * 2)
          face([[l - 0.047, y, c], [l, y + 0.07, c], [l + 0.044, y + 0.02, c],
            [l, y - 0.047, c]], j % 2 ? 0xd8868c : 0xf6b4ad)
        }
      }
      face([pt(i, 3), pt(i + 1, 3), [x, 1.18 + h, z]], 0x637a41)
    }
  }
}

export function draw(batch, spec) {
  const f = rowFrame(batch, spec.ring[0], spec.ring[5], -0.68)
  const { face, box } = f
  box(0, -0.53, -4.91, 17.74, 1.46, 0, shade)
  front(f, 0, 1.46, 5, 5.34, [sash(0.86, 2.73, 1.56, 3.99), [2.82, 2.74, 3.71, 4, 'obscured']])
  front(f, 5, 1.46, 12.75, 5.21, [
    [5.21, 1.78, 7.07, 4.4, 'door'], sash(8.63, 2.72, 9.45, 4.06), sash(10.93, 2.73, 11.75, 4.07),
  ], 0.84)
  front(f, 12.75, 1.46, 17.74, 4.78, [sash(14.06, 2.52, 14.64, 3.58)])
  panel(f, 5, 5.21, 12.75, 5.41, 0, board)
  front(f, 5, 5.41, 12.75, 6.39, [6.6, 8.87, 11.19].map((x) => [x - 0.39, 5.43, x + 0.39, 5.75, 'attic']))
  for (const x of [0, 4.86, 12.75, 17.6]) box(x, 1.45, -0.02, x + 0.14, 4.4, 0.046, trim)
  box(5, 5.19, 0, 12.75, 5.25, 0.125, trim)
  section(f, 0, 5, 4.98, 7.01, 4.81)
  section(f, 5, 12.75, 6.05, 8.05, 5.93)
  section(f, 12.75, 17.74, 4.44, 6.36, 4.81)
  for (const x of [0, 17.74]) {
    face([[x, -0.53, -4.91], [x, -0.53, -9.55], [x, 4.54, -9.55], [x, 4.81, -4.91]], lip)
  }
  panel(f, 0, -0.53, 17.74, 4.54, -9.55, lip)
  face([[0, 4.81, -4.91], [17.74, 4.81, -4.91], [17.74, 4.54, -9.55], [0, 4.54, -9.55]], shade, 5)
  stack(f, 0.6, -1.9, 8.14)
  stack(f, 12.45, -1.95, 9.23)
  stack(f, 17.17, -2.1, 7.46)
  porch(f)
  garden(f)
}
