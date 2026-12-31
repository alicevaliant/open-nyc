import { lettering } from '../../lettering.js'
import { rowFrame } from '../../row-frame.js'
import { panel } from '../../kit/panel.js'
import { roundel } from '../../kit/roundels.js'
import { sashFrame } from '../../kit/sash.js'

const brick = 0x9e6250, clay = 0x865346, stone = 0xd5ccbb, joint = 0xb4ab9d,
  dark = 0x3a3737, bronze = 0xc69955, gold = 0xe7c074, glass = 0x64788c,
  gray = 0x8a8380, iron = 0x4c4241

function mass(f, fit) {
  const { face, box, length: w } = f
  // Keep the low strip between the tall rear block and the skewed lot line.
  const [front, back] = fit.roof
  const slab = (l, s, r, t, low, h, color) => {
    box(l, low, -t, r, h - 0.07, -s, color, -1)
    box(l, h - 0.07, -t, r, h, -s, gray, 5)
  }
  slab(0, 1.03, w, 28.3, -0.67, front, clay)
  slab(0, 0.22, w, 1.03, 6.86, front, brick)
  for (const [l, r, h] of [[0, 14, 6.25], [14, w, 7.56]]) {
    const pts = [[l, h, -28.3], [r, h, -28.3],
      [r - 0.1 + 0.038 * r / w, h, -32.16 + 0.9 * r / w],
      [l - 0.1 + 0.038 * l / w, h, -32.16 + 0.9 * l / w]]
    face(pts, gray, 5)
    for (let i = 1; i < 4; i++) {
      const a = pts[i], b = pts[(i + 1) % 4]
      face([a, b, [b[0], -0.67, b[2]], [a[0], -0.67, a[2]]], clay)
    }
  }
  slab(0.66, 15.55, 29.39, 27.96, front, back, brick)
  slab(3.46, 10.52, 27, 15.55, front, 32.7, clay)
  slab(12.9, 8.7, 19.3, 15.6, front, 38.12, clay)
  slab(15.4, 10.28, 17.24, 13.7, 38.12, 43.39, gray)
  for (const x of [8.5, 22.5]) slab(x - 1.2, 19.9, x + 1.2, 23.96, back, 39.4, gray)

  // Scan shows the raised central parapet, falling in steps to both sides.
  const edges = [0, 6.1, 10.2, 12.7, 14.9, 16.8, 19.3, 21, 25, w]
  for (const [i, h] of [29.7, 30.66, 30.83, 31.04, 31.15, 31.02, 30.81, 30.66, 29.7].entries()) {
    box(edges[i], front, -0.81, edges[i + 1], h - 0.1, 0.01, brick, -1)
    box(edges[i], h - 0.1, -0.84, edges[i + 1], h, 0.04, joint)
  }
}

function upper(f, fit) {
  const { box, length: w } = f
  let start = 0
  // The close photograph establishes one band of divided lights. Above and
  // beyond the crop continue that module rather than assigning room layouts.
  for (let i = -7; i <= 7; i++) {
    const x = fit.center + i * fit.bay
    const l = x - 0.49, r = x + 0.49
    box(start, 7.22, -0.22, l, fit.roof[0], 0, brick, -1)
    box(start, 6.92, -0.22, l, 7.67, 0.035, stone, -1)
    panel(f, start, 7.67, l, 7.83, 0.008, clay)
    start = r
    for (let j = 0; j < 6; j++) {
      const y = 7.28 + j * 3.58
      panel(f, l, y, r, y + 2.26, -0.16, glass, 9.375)
      // Narrow side lights flank the wide central casement. Only the
      // five visible bays get projecting stiles; elsewhere the bars are flat.
      sashFrame(f, l, y, r, y + 2.26, {
        stiles: [0.045, -0.126, iron],
        rails: [0.06, -0.101, iron],
        at: [y, y + 0.27, y + 1.03, y + 1.82, y + 2.2],
      })
      sashFrame(f, x - 0.29, y + 0.02, x + 0.29, y + 2.24, {
        stiles: j === 0 && Math.abs(i) <= 2 ? [0.06, -0.16, -0.065, iron] : [0.06, -0.085, iron],
      })
      panel(f, l, y + 2.26, r, y + 3.58, -0.116, iron)
      panel(f, l + 0.06, y + 2.34, r - 0.06, y + 3.49, -0.1, 0x60524a)
      if (!j) {
        box(l - 0.02, y - 0.13, -0.23, r + 0.02, y, 0.045, joint)
        // Only the lower fan is visible; continue the curve above the crop.
        roundel(f, { x, y: 10.2, segments: 12 }, ({ disc, band }, sector) => {
          disc(0.34, -0.044, iron, 0, sector % 2 ? 1.12 : 0.88)
          band(0.34, -0.044, 0.43, -0.1, dark)
        })
      }
    }
  }
  box(start, 7.22, -0.22, w, fit.roof[0], 0, brick, -1)
  box(start, 6.92, -0.22, w, 7.67, 0.035, stone, -1)
}

function base(f, { center: x, bay }) {
  const { box, length: w } = f
  let start = 0
  for (let i = -7; i <= 7; i++) {
    const u = x + i * bay
    if (Math.abs(i) <= 1) {
      if (!i) {
        box(start, -0.67, -1.03, x - 2.22, 5.48, 0, stone, -1)
        start = x + 2.22
      }
      continue
    }
    const l = u - 0.56, r = u + 0.56
    box(start, -0.67, -1.03, l, 5.48, 0, stone, -1)
    box(l, -0.67, -1.03, r, 1.17, 0, stone, -1)
    box(l, 1.17, -1.03, r, 5.48, -0.21, glass, 9.375)
    box(l - 0.04, 1.08, -0.24, r + 0.04, 1.21, 0.09, joint)
    for (let n = 0; n <= 6; n++) panel(f, l + 0.18 * n, 1.21, l + 0.18 * n + 0.031, 5.48, -0.112, dark)
    for (let n = 0; n < 15; n++) panel(f, l, 1.26 + 0.29 * n, r, 1.29 + 0.29 * n, -0.104, dark)
    start = r
  }
  box(start, -0.67, -1.03, w, 5.48, 0, stone, -1)
  box(0, 5.48, -1.03, w, 7.22, 0, stone, -1)
  for (const v of [5.78, 6.37, 6.93]) panel(f, 0, v, w, v + 0.018, 0.006, joint)
  for (const s of [-1, 1]) for (let i = 1; i < 10; i++) {
    const u = x + s * 2.73
    panel(f, u - 0.507, 0.54 * i, u + 0.507, 0.54 * i + 0.017, 0.005, joint)
  }
}

function medallion(f, x, y) {
  for (const [r, d, color] of [[0.36, 0.017, joint], [0.32, 0.024, stone], [0.29, 0.03, gray]]) {
    const edge = (i) => [x + r * Math.cos(i * Math.PI / 10), y + r * Math.sin(i * Math.PI / 10), d]
    for (let i = 0; i < 20; i++) f.face([[x, y, d], edge(i), edge(i + 1)], color)
  }
  f.face([[x - 0.16, y + 0.14, 0.045], [x + 0.16, y + 0.14, 0.045], [x, y - 0.19, 0.045]], joint)
}

// The surrounds follow the splay. Recess the field behind each border
// without drawing through the pocket or guessing the sculpted figures.
function coffer({ face }, edge, opening, [dx, dy], light) {
  const back = opening.map(([x, y, z]) => [x + dx, y + dy, z])
  for (let i = 0; i < 4; i++) {
    const j = (i + 1) % 4
    face([edge[i], edge[j], opening[j], opening[i]], stone, 0, light)
    face([opening[i], opening[j], back[j], back[i]], joint, 0, light * 0.65)
  }
  face(back, joint, 0, light)
}

function entrance(f, x) {
  const { face, box } = f
  // Splayed masonry and three risers entirely inside the mapped plane.
  for (let i = 0; i < 3; i++) {
    const r = 2.22 - 0.61 * 0.28 * i / 0.92
    box(x - r, -0.67, -0.98, x + r, (i + 1) * 0.145, -0.28 * i, gray, -10)
  }
  const lintel = (s, v) => [x + s * (2.22 - v * 0.61), 5.48 - v * 0.69, -v * 0.92]
  for (let i = 0; i < 3; i++) {
    const a = (2 * i - 3) / 3, b = a + 2 / 3
    coffer(f, [lintel(a, 0), lintel(b, 0), lintel(b, 1), lintel(a, 1)],
      [lintel(a + 0.03, 0.16), lintel(b - 0.03, 0.16), lintel(b - 0.03, 0.85), lintel(a + 0.03, 0.85)],
      [0, 0.07], 0.72)
  }
  for (const s of [-1, 1]) {
    const jamb = (y, v, n = 0) => [x + s * (2.22 - v * 0.61 - n), y, -v * 0.92]
    // Four relief fields per side. The last head drops toward the doors.
    let low = 0
    for (const [bottom, top] of [[0.72, 1.67], [1.8, 2.72], [2.85, 3.8], [3.93, 4.91]]) {
      const last = top > 4
      const high = last ? lintel(s, 0) : jamb(top + 0.065, 0)
      const inner = last ? lintel(s, 1) : jamb(top + 0.065, 1)
      coffer(f, [jamb(low, 0), jamb(low, 1), inner, high],
        [jamb(bottom, 0.15), jamb(bottom, 0.84), jamb(last ? 4.8 : top, 0.84), jamb(top, 0.15)],
        [s * 0.05, 0], 0.88)
      low = top + 0.065
    }
    const rail = (v, t) => jamb(1.11 + v * 0.25 + t, v, 0.135)
    face([rail(0.08, 0), rail(0.91, 0), rail(0.91, 0.052), rail(0.08, 0.052)], bronze)
    for (const v of [0.11, 0.87]) {
      const [a, y, z] = rail(v, 0)
      box(Math.min(a, a + 0.17 * s), y, z - 0.023, Math.max(a, a + 0.17 * s), y + 0.05, z + 0.023, bronze)
    }
    const u = x + s * 2.72
    medallion(f, x + s * 2.8, 6.06)
    box(u - 0.29, 1.7, 0, u + 0.29, 2.25, 0.066, 0x633438)
    panel(f, u - 0.25, 1.75, u + 0.25, 2.2, 0.08, joint)
    if (s > 0) lettering(f, '375', u, 1.83, 0.09, 0.23, 0.09, dark, 0.8, 0)
    box(u - 0.08, 3.11, 0, u + 0.08, 3.89, 0.17, 0xffe6ae)
    for (const h of [3.08, 3.3, 3.66, 3.88]) box(u - 0.109, h, 0.04, u + 0.109, h + 0.04, 0.22, gold)
    for (const t of [-0.084, 0.084]) box(u + t - 0.014, 3.03, 0.09, u + t + 0.014, 3.96, 0.192, bronze)
  }
  lettering(f, 'BROOKLYN LAW SCHOOL', x, 5.97, 0.017, 4.16, 0.2, 0x665b53, 0.64, 0)
  // Green metal socket and two small bosses at the brick transition.
  const patina = 0x577166
  roundel(f, { x, y: 6.66, segments: 12 }, ({ disc, band }) => {
    band(0.2, 0, 0.17, 0.13, iron)
    band(0.17, 0.13, 0.11, 0.21, patina)
    disc(0.11, 0.21, dark)
  })
  for (const side of [-1, 1]) {
    roundel(f, { x: x + side * 0.925, y: 7.68, segments: 8 }, ({ disc, band }) => {
      band(0.092, 0, 0.06, 0.085, patina)
      disc(0.06, 0.085, dark)
    })
  }
  box(x - 0.035, 6.71, 0.17, x + 0.035, 10.58, 0.24, gray)
  box(x - 1.72, 5.29, -0.16, x + 1.72, 5.39, -0.04, bronze)
  box(x - 1.62, 0.43, -1.03, x + 1.62, 4.8, -0.92, bronze)
  for (const c of [x - 1.04, x, x + 1.04]) {
    panel(f, c - 0.44, 0.68, c + 0.44, 2.58, -0.906, 0x695245, 9.375)
    panel(f, c - 0.44, 2.79, c + 0.44, 4.65, -0.906, dark)
    for (let i = 0; i < 11; i++) panel(f, c - 0.44, 3.74 + 0.083 * i, c + 0.44, 3.763 + 0.083 * i, -0.89, gold)
    for (const u of [c - 0.23, c + 0.23]) box(u - 0.019, 0.64, -0.92, u + 0.019, 4.67, -0.848, gold)
    for (const y of [1.38, 1.6, 1.94, 3.06, 3.7]) panel(f, c - 0.44, y, c + 0.44, y + 0.043, -0.874, gold)
    box(c - 0.43, 1.32, -0.89, c + 0.43, 1.37, -0.79, bronze)
    for (const u of [c - 0.39, c + 0.39]) box(u - 0.016, 1.26, -0.92, u + 0.016, 1.46, -0.78, gold)
  }
}

export function draw(batch, { ring, fit }) {
  const f = rowFrame(batch, ring[0], ring[1], -0.68)
  mass(f, fit)
  base(f, fit)
  upper(f, fit)
  entrance(f, fit.center)
}
