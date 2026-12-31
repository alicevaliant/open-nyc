import { panel } from '../../kit/panel.js'
import { lettering } from '../../lettering.js'
import { rowFrame } from '../../row-frame.js'

// Behind the avenue the lot tapers and shifts left; keep the low back on both mapped corners.
function roof({ face, length: w }, { rear, terrace, penthouse, yard, cone }) {
  const [[lx, ld], [rx, rd]] = rear
  const left = d => lx * d / ld, right = d => w + (rx - w) * d / rd
  const wall = (a, b, y, h, color = 0xb8aba0) => {
    const p = ([x, d], t) => [x, t, -d]
    face([p(a, y), p(b, y), p(b, h), p(a, h)], color)
  }
  const slab = (a, b, c, d, y) => {
    face([a, b, c, d].map(([x, z]) => [x, y, -z]), 0x938e8a, 5)
  }
  const l = [left(20), 20], r = [right(20), 20]
  wall([0, 0], l, -0.65, terrace)
  wall(r, [w, 0], -0.65, terrace)
  wall(l, r, yard, terrace)
  slab([0, 0], [w, 0], r, l, terrace)
  slab(l, r, rear[1], rear[0], yard)
  wall(l, rear[0], -0.65, yard)
  wall(...rear, -0.65, yard)
  wall(rear[1], r, -0.65, yard)

  // s follows the skew of the block. The setback extends only over the north part.
  function rise(x, X, d, D, y, h, color) {
    const p = (s, z) => [Math.min(s - 0.041 * z, right(z)), z]
    const ring = [p(x, d), p(X, d), p(X, D), p(x, D)]
    slab(...ring, h)
    for (let i = 0; i < 4; i++) wall(ring[i], ring[(i + 1) % 4], y, h, color)
  }
  rise(2.88, w, 4.35, 19.85, terrace, penthouse, 0x9a9b9c)
  rise(0.08, 1.14, 4.89, 7.9, terrace, 29.84, 0xaca79d)
  rise(0.08, 1.27, 9.75, 12.35, terrace, 28.57, 0x989590)
  rise(2.88, w, 4.35, 4.72, penthouse, 31.99, 0xb6b7b7)
  rise(2.88, 3.23, 4.72, 19.85, penthouse, 31.97, 0xa9a9a9)
  rise(3.23, 5.75, 19.44, 19.85, penthouse, 32.04, 0xa9a9a9)

  const [s, d, radius, peak, slope] = cone
  const center = s - 0.041 * d, edge = peak - slope * radius
  const at = (i, y) => [center + radius * Math.cos(i * Math.PI / 12), y,
    -d + radius * Math.sin(i * Math.PI / 12)]
  for (let i = 0; i < 24; i++) {
    const high = at(i, edge), next = at(i + 1, edge)
    face([high, [center, peak, -d], next], 0x76787a, 5)
    face([at(i, penthouse), high, next, at(i + 1, penthouse)], 0x8b786a, 0,
      0.88 + 0.14 * Math.sin(i * Math.PI / 12))
  }
}

const slate = 0x647b8b, graphite = 0x273844, aluminum = 0xbabebc, white = 0xf8f5e6

function entrance({ box, face }) {
  // Keep the glazing behind the threshold and the hood clear of the footway.
  box(0, -0.65, -0.6, 5.38, 2.86, -0.35, 0x274247)
  box(0, -0.65, -0.56, 0.17, 2.86, 0.01, slate)
  box(5.2, -0.65, -0.56, 5.38, 2.86, 0.01, slate)
  for (const x of [0.2, 1.41, 2.62, 3.57, 4.52, 5.14])
    box(x - 0.028, 0, -0.37, x + 0.028, 2.86, -0.27, aluminum)
  for (const y of [0.12, 2.34]) box(0.18, y, -0.37, 5.18, y + 0.066, -0.28, aluminum)
  for (const x of [3.42, 3.72]) box(x, 0.87, -0.35, x + 0.035, 1.49, -0.21, aluminum)
  face([[0.23, 0.2, -0.34], [2.59, 0.2, -0.34], [2.59, 2.32, -0.34], [0.23, 2.32, -0.34]], 0x6c8a91, 9.375)
  box(0, 2.83, -0.59, 5.38, 3, 0.02, graphite)
  box(0.05, 2.85, 0.01, 3.91, 2.98, 1.75, aluminum)
  // Small coloured crosses in the frieze, not projecting flags.
  const blue = 0x18497c, red = 0x9f3034
  const crosses = [[blue, 0xe2b945], [red, white, blue], [blue, white, red], [white, blue], [red, white]]
  crosses.forEach(([field, band, line], i) => {
    const x = 0.13 + i * 0.89
    box(x, 3.05, -0.04, x + 0.87, 3.68, 0.024, field)
    box(x + 0.25, 3.05, 0.02, x + 0.4, 3.68, 0.046, band)
    box(x, 3.3, 0.02, x + 0.87, 3.44, 0.05, band)
    if (line) {
      box(x + 0.29, 3.05, 0.042, x + 0.36, 3.68, 0.07, line)
      box(x, 3.34, 0.042, x + 0.87, 3.4, 0.074, line)
    }
  })
}

// The dark band at the left of the glass ends short of the continuous mullion.
// Keep it on the pane: the photograph doesn't establish another vertical joint.
function curtain(f, rows, lip) {
  const { box } = f
  const split = 6.32
  for (let i = 0; i < rows.length - 1; i++) {
    const y = rows[i], h = rows[i + 1]
    const bright = i < 8 ? 0x477983 : i < 10 ? 0x76acb1 : 0xa2d6de
    panel(f, 5.38, y, 6.07, h, -0.15, i < 8 ? 0x304857 : 0x386371, 9.375)
    panel(f, 6.07, y, 7.72, h, -0.15, bright, 9.375)
    // Project the pale rail over a dark seat, returning onto the outer jamb.
    box(5.38, y, -0.17, 7.72, y + 0.095, -0.055, graphite)
    box(5.47, y + 0.02, -0.065, 7.82, y + 0.08, 0.055, 0xd0d6d4)
  }
  box(5.38, 3, -0.3, 5.5, lip, 0.08, graphite)
  box(split - 0.06, 3, -0.18, split + 0.06, lip, -0.035, graphite)
  box(split - 0.035, 3, -0.05, split + 0.035, lip, 0.074, 0xd0d6d4)
}

function avenue(f, { windows, shades, lip }) {
  const { face, box, length: w } = f
  const plate = (a, b, y, h, z, tint) => face([[a, y, z], [b, y, z], [b, h, z], [a, h, z]], tint)
  entrance(f)
  box(0, 3, -0.42, 5.38, lip, -0.3, graphite)
  // Horizontal cladding joints continue as transoms on the tall glazed strip.
  const rows = Array.from({ length: 32 }, (_, i) => i <= 12 ? 3 + i * 0.77 : 12.24 + (i - 12) * 0.745)
  rows.push(lip)
  for (let i = 0; i < rows.length - 1; i++) {
    const y = rows[i], h = rows[i + 1]
    box(0, y, -0.32, 0.65, h - 0.025, 0, slate)
    box(3.34, y, -0.32, 5.38, h - 0.025, 0, slate)
    plate(4.57, 4.59, y, h - 0.025, 0.02, 0x425262)
    plate(0, 0.65, h - 0.057, h, 0.014, graphite)
    plate(3.34, 5.38, h - 0.057, h, 0.014, graphite)
  }
  curtain(f, rows, lip)
  box(5.38, -0.65, -0.36, 7.72, 3, -0.15, 0x254652)
  box(7.72, -0.65, -0.36, w, lip, 0, graphite)
  box(6.04, 0, -0.18, 6.11, 3, -0.018, aluminum)
  box(5.38, 2.77, -0.19, 7.72, 2.83, -0.02, aluminum)
  box(0, 26.12, -0.46, w, lip - 0.05, -0.32, graphite)
  box(0, lip - 0.05, -0.46, w, lip, 0.025, aluminum)
  box(0.65, 3, -0.31, 3.34, 4.25, 0, slate)
  box(0.65, 26.47, -0.31, 3.34, lip, 0, slate)
  for (const [lo, hi, n, tint] of windows) {
    panel(f, 0.65, lo, 3.34, hi, -0.17, tint, 9.375)
    box(1.97, lo, -0.2, 2.02, hi, -0.065, graphite)
    for (let i = 0; i <= n; i++) {
      const y = lo + (hi - lo) * i / n
      box(0.62, y - 0.025, -0.19, 3.36, y + 0.028, 0.1, graphite)
      box(0.62, y + 0.012, 0.09, 3.36, y + 0.032, 0.108, aluminum)
    }
  }
  for (const [lo, hi, n] of shades) {
    box(0.65, lo, -0.3, 3.34, hi, -0.09, 0x576672)
    for (let i = 0; i < n; i++) {
      const y = lo + (hi - lo) * (i + 0.5) / n
      box(0.58, y, -0.12, 3.39, y + 0.083, 0.34, 0x514d4c)
      plate(0.58, 3.39, y, y + 0.036, 0.351, 0x85766e)
    }
  }
  box(5.17, 13.06, -0.01, 5.31, 26.58, 0.24, aluminum)
  box(5.2, 26.52, 0.08, 5.28, 29.7, 0.16, aluminum)
  const blade = { face: (p, ...args) => face(p.map(([x, y, z]) => [5.18 - y, x, z]), ...args) }
  lettering(blade, 'SCANDINAVIA HOUSE', 19.78, 0, 0.175, 13.16, 0.44, white, 1.2, 0)
}

export function draw(batch, spec) {
  const f = rowFrame(batch, spec.ring[0], spec.ring[1], -0.68)
  roof(f, spec.fit)
  avenue(f, spec.fit)
}
