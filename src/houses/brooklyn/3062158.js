import earcut from 'earcut'
import { rowFrame } from '../../row-frame.js'
import { panel } from '../../kit/panel.js'
import { bars } from '../../kit/bars.js'
import { rectReveal, sashFrame } from '../../kit/sash.js'

// 66 North 6th Street, looking southwest. The 2013 view shows the
// opening shuttered. No performance billing or business signs.
const brick = 0xb4a887, sill = 0x90826a, stone = 0xc6b797, tile = 0x48423d
const dark = 0x252421, metal = 0x56544e, trim = 0xa09d90, silver = 0xc6c4bc

const transom = [2.81, 3.245, 9.536, 5.215]

function rectangle(l, y, r, h) {
  return [[l, y], [r, y], [r, h], [l, h]]
}

function surround(f, openings) {
  const poly = rectangle(0, -0.84, f.length, 10.82)
  const holes = openings.map(([l, y, r, h]) => {
    const pts = rectangle(l, y, r, h)
    rectReveal(f, l, y, r, h, { to: -0.206, color: sill, light: [1, 0.82, 0.82, 0.82] })
    return poly.push(...pts) - 4
  })
  const indices = earcut(poly.flat(), holes)
  for (let i = 0; i < indices.length; i += 3)
    f.face(indices.slice(i, i + 3).map(j => [...poly[j], 0]), brick)
}

function blocks(f, l, y, r, h, cols, rows, z, tones) {
  panel(f, l, y, r, h, z - 0.012, 0xb0afa1)
  const w = (r - l) / cols, height = (h - y) / rows
  for (let i = 0; i < cols; i++) {
    for (let j = 0; j < rows; j++) {
      const x = l + i * w, b = y + j * height
      panel(f, x + 0.016, b + 0.016, x + w - 0.016, b + height - 0.016, z,
        tones[(i * i + j * 3 + i) % tones.length], 9.375)
    }
  }
}

function barred(f, l, y, r, h) {
  const { box } = f
  panel(f, l, y, r, h, -0.195, 0x778083, 9.375)
  for (const x of [l, r - 0.09]) box(x, y, -0.2, x + 0.09, h, -0.068, dark)
  for (const t of [y, (y + h) / 2 - 0.029, h - 0.068])
    box(l, t, -0.201, r, t + 0.068, -0.114, dark)
  // The guard sits ahead of the two sashes. The finer crossbars are
  // roughly halfway between each end of the guard and the meeting rail.
  bars(f, { x: l, count: 8, first: 1, span: r - l, divisions: 9 }, [
    [0.013, y + 0.04, h - 0.04, -0.071, -0.043, dark],
  ])
  for (const t of [0.04, (h - y) / 4, (h - y) * 3 / 4, h - y - 0.04])
    box(l + 0.06, y + t - 0.012, -0.086, r - 0.06, y + t + 0.012, -0.062, dark)
  box(l - 0.037, y - 0.111, -0.08, r + 0.037, y, 0.054, sill)
}

function shutter(f, l, r, h, z) {
  const { box } = f
  box(l - 0.039, -0.605, 0.005, r + 0.039, h + 0.032, z, 0x373531)
  for (let i = 0; i * 0.083 < h - 0.04; i++) {
    const y = i * 0.083
    panel(f, l, y, r, y + 0.044, z + 0.018, metal)
  }
  for (const x of [l, r]) box(x - 0.048, -0.345, z - 0.05, x + 0.048, h, z + 0.055, dark)
}

function transomLights(f, l, y, r, h) {
  // Sixteen blocks either side of the thick central mullion. The left
  // bank reads distinctly darker along both exposed edges of the grid.
  const mid = (l + r) / 2
  sashFrame(f, l, y, r, h, {
    stiles: [0.18, -0.2, -0.035, dark],
    rails: [0.06, -0.2, -0.035, dark], at: [y, h - 0.06], inset: 0.18,
  })
  f.box(mid - 0.06, y + 0.06, -0.2, mid + 0.06, h - 0.06, -0.035, dark)
  blocks(f, l + 0.18, y + 0.06, mid - 0.06, h - 0.06, 16, 10, -0.18, [0x303437, 0x282c2f, 0x373b40, 0x32383b, 0x2c3033])
  blocks(f, mid + 0.06, y + 0.06, r - 0.18, h - 0.06, 16, 10, -0.18, [0x3e414b, 0x414754, 0x393c46, 0x464852, 0x383c43])
}

function lobby(f) {
  const { box } = f
  box(0.409, -0.659, -0.074, 2.81, 5.337, 0.131, tile)
  box(9.536, -0.659, -0.079, 9.971, 5.334, 0.154, tile)
  box(9.97, -0.664, -0.042, 15.34, 3.199, 0.116, tile)
  for (let i = 1; i < 12; i++) {
    const y = 0.455 * i
    panel(f, 0.414, y, 2.802, y + 0.015, 0.141, metal)
    if (i < 8) panel(f, 9.983, y, 15.315, y + 0.015, 0.133, metal)
  }
  for (let i = 1; i < 7; i++) {
    const x = 9.97 + i * 0.776
    panel(f, x, 0, x + 0.016, 3.19, 0.14, metal)
  }
  shutter(f, 0.789, 2.178, 2.456, 0.184)
  shutter(f, 13.753, 14.912, 2.368, 0.157)
  shutter(f, 2.826, 9.512, 2.97, 0.089)
  box(2.772, 2.941, 0.062, 9.572, 3.245, 0.217, dark)
  transomLights(f, ...transom)
  box(2.758, 5.215, -0.01, 9.863, 5.336, 0.151, tile)
  box(9.956, 3.198, 0.049, 15.328, 3.228, 0.147, trim)
  // Framed notice case. Shapes only, not individual flyers.
  box(11.014, 0.817, 0.108, 13.593, 2.613, 0.228, dark)
  for (const [l, r] of [[11.06, 11.604], [11.693, 12.528], [12.621, 13.531]]) {
    panel(f, l, 0.897, r, 2.557, 0.245, trim, 9.375)
    for (const y of [1.071, 1.727]) panel(f, l + 0.076, y, r - 0.079, y + 0.533, 0.256, 0xc9c4b2)
  }
  for (let i = 0; i < 16; i++) {
    const point = j => [12.042 + 0.187 * Math.cos(j * Math.PI / 8), 3.478 + 0.187 * Math.sin(j * Math.PI / 8), 0.077]
    f.face([point(i), point(i + 1), [12.042, 3.478, 0.239]], 0x9c342b, 0, i < 8 ? 1 : 0.63)
  }
}

// Elliptical bow in plan; the lights ride above the top rail.
function marquee({ face, box }) {
  // The lowest row of glass blocks is visible under the bow. Return the
  // fascia at each end and leave the centre open below the canopy top.
  for (const x of [3.119, 9.011]) box(x, 3.33, -0.19, x + 0.25, 4.171, 0.063, tile)
  box(3.369, 4.12, -0.19, 9.011, 4.171, 0.063, metal)
  const n = 28
  const point = (i, y, out = 0) => {
    const a = (i / n - 0.5) * Math.PI
    return [6.19 + (3.071 + out) * Math.sin(a), y, 0.063 + (2.616 + out) * Math.cos(a)]
  }
  for (let i = 0; i < n; i++) {
    const strip = (y, h, t, color) => face([
      point(i, y, t), point(i + 1, y, t), point(i + 1, h, t), point(i, h, t),
    ], color, 0, 0.85 + 0.14 * Math.sin((i + 4) * Math.PI / n))
    strip(3.36, 4.171, 0, trim)
    strip(3.384, 3.49, 0.041, silver)
    strip(4.043, 4.138, 0.027, silver)
    strip(3.613, 3.653, 0.019, silver)
    strip(3.944, 3.967, 0.019, silver)
    strip(3.323, 3.372, 0.015, metal)
    strip(3.33, 4.171, -0.25, dark)
    face([point(i, 3.33), point(i + 1, 3.33), point(i + 1, 3.33, -0.25), point(i, 3.33, -0.25)], tile)
    face([point(i, 4.171), point(i + 1, 4.171), [6.19, 4.171, 0.063]], metal)
  }
  for (const i of [3, 10, 18, 25]) {
    const [x, , z] = point(i, 0)
    box(x - 0.019, 4.152, z - 0.133, x + 0.019, 4.341, z - 0.091, dark)
    box(x - 0.016, 4.312, z - 0.098, x + 0.016, 4.344, z + 0.108, dark)
    box(x - 0.084, 4.186, z + 0.057, x + 0.084, 4.332, z + 0.179, dark)
  }
}

function roof({ box, face, length: w }) {
  // Two shallow pitches draining to a transverse low point at 16 m.
  const section = d => {
    const x = -0.451 * d / 29.26
    const h = d <= 16 ? 9.843 - 0.02258 * d : 9.482 + 0.01951 * (d - 16)
    return [x, x + w].map(t => [t, h + t * 0.0184, -d])
  }
  for (const [a, b] of [[0, 16], [16, 29.26]]) {
    const [l, r] = section(a), [L, R] = section(b)
    face([l, r, R, L], 0x88837c)
  }
  // Only the envelopes of the local high clusters are resolved by the scan.
  for (const [x, d, r, b, h] of [
    [1.09, 1.04, 4.62, 3.42, 12.1], [1.41, 3.42, 2.96, 6.71, 11.66],
    [0.31, 6.94, 2.98, 10.39, 13.42], [11.96, 7.31, 14.41, 9.1, 11.51],
    [12.75, 10.37, 14.53, 12.97, 11.65], [0.44, 22.34, 2.5, 24.9, 11.54],
    [1.69, 25.38, 3.94, 27.95, 11.57], [12.09, 22.64, 13.88, 24.69, 11.66],
    [11.63, 25.26, 14.28, 28.62, 11.56],
  ]) {
    box(x, 9.44, -b, r, h - 0.091, -d, metal)
    box(x - 0.035, h - 0.091, -b - 0.038, r + 0.035, h, -d + 0.031, trim)
  }
}

export function draw(m, { ring }) {
  const front = rowFrame(m, ring[0], ring[1], -0.68)
  const { box, length: w } = front
  const lights = [[0.992, 6.637, 3.984, 8.978], [6.138, 6.604, 9.138, 8.924], [11.382, 6.576, 14.423, 8.899]]
  const windows = [[10.965, 3.733, 12.237, 5.585], [13.716, 3.701, 14.965, 5.558]]
  surround(front, [...lights, ...windows, transom])
  for (const [l, y, r, h] of lights) {
    blocks(front, l, y, r, h, 15, 12, -0.134, [0x48546e, 0x4e5b76, 0x4b596f, 0x414e70, 0x535b71])
    box(l - 0.167, h, -0.187, r + 0.166, h + 0.152, 0.065, sill)
    box(l - 0.037, y - 0.077, -0.178, r + 0.04, y, 0.068, stone)
  }
  for (const opening of windows) barred(front, ...opening)
  box(0.02, 6.343, 0.042, 15.18, 6.39, 0.099, dark)
  box(15.13, 3.932, 0.046, 15.189, 6.367, 0.093, dark)
  box(0.038, 9.712, -0.279, w - 0.03, 10.815, -0.009, brick)
  box(0, 10.812, -0.307, w, 10.9, 0.031, sill)
  lobby(front)
  marquee(front)
  roof(front)
  for (const i of [1, 2, 3]) {
    const f = rowFrame(m, ring[i], ring[(i + 1) % 4], -0.68)
    f.box(0, -0.82, -0.216, f.length, 10.12, 0, sill)
    f.box(0, 10.119, -0.235, f.length, 10.218, 0, stone)
  }
}
