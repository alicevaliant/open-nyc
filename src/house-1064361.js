import earcut from 'earcut'
import { TILE } from './geo.js'
import { rowFrame } from './row-frame.js'

const stone = 0xd7cdbb, ash = 0xb6aa99, trim = 0xe7ddca, shade = 0x887e70
const glass = 0x3f5059, grille = 0x504d4a, roof = 0x89857d

// West 185th Street: one pierced panel per bay. The reveal around each
// dark almond is faceted, not a texture copied across the elevation.
function screen({ face, box }, x) {
  box(x - 0.79, 6.48, 0.17, x + 0.79, 9.73, 0.24, ash)
  for (const c of [x - 0.39, x + 0.39]) {
    for (let i = 0; i < 5; i++) {
      const y = 6.82 + i * 0.625
      for (const sign of [-1, 1]) {
        function leaf(w, z) {
          return [[0, -1], [0.86, -0.4], [1, 0.32], [0, 1], [-1, 0.32], [-0.86, -0.4]].map(
            ([a, b]) => [c + sign * (0.16 + b * 0.095) + w * a, y + b * (w + 0.115), z],
          )
        }
        const inner = leaf(0.081, 0.255), outer = leaf(0.136, 0.342)
        for (let j = 0; j < 6; j++) {
          const k = (j + 1) % 6
          face([inner[j], inner[k], outer[k], outer[j]], j < 3 ? trim : stone)
          if (j > 0 && j < 5) face([inner[0], inner[j], inner[k]], grille)
        }
      }
    }
    box(c - 0.31, 9.65, 0.17, c + 0.31, 9.81, 0.34, trim)
  }
}

function portal(f, x) {
  const { box, face } = f
  screen(f, x)
  box(x - 0.81, 0.05, 0.15, x + 0.81, 3.76, 0.21, grille)
  for (const c of [x - 0.39, x + 0.39]) {
    box(c - 0.36, 0.12, 0.2, c + 0.36, 2.93, 0.238, 0x654e40)
    face([[c - 0.27, 0.8, 0.25], [c + 0.27, 0.8, 0.25], [c + 0.27, 2.78, 0.25], [c - 0.27, 2.78, 0.25]], glass, 9.375)
    const h = c + Math.sign(x - c) * 0.31
    box(h - 0.023, 1.14, 0.21, h + 0.023, 1.58, 0.33, 0xb99461)
  }
  box(x - 0.86, 3.75, 0.14, x + 0.86, 3.94, 0.35, trim)
  box(x - 0.87, 4.92, 0.16, x + 0.87, 5.08, 0.37, stone)
  for (let i = -4; i <= 4; i++) {
    const c = x + 0.18 * i
    face([[c, 5.13, 0.26], [c + 0.085, 5.24, 0.26], [c, 5.35, 0.26], [c - 0.085, 5.24, 0.26]], shade)
  }
  // Shallow pointed field over the tracery.
  for (const s of [-1, 1]) {
    const c = x + s * 0.51
    box(c - 0.047, 9.81, 0.16, c + 0.047, 11.37, 0.24, ash)
    face([[c - s * 0.05, 11.35, 0.24], [c + s * 0.05, 11.35, 0.24], [x, 11.77, 0.24], [x, 11.66, 0.24]], ash)
  }
}

function cap({ face }) {
  const p = (i, r, y) => [12.7 + r * Math.cos(i * Math.PI / 16), y, -15.05 + r * Math.sin(i * Math.PI / 16)]
  for (let i = 0; i < 32; i++) {
    face([p(i, 6.1, 15.69), p(i + 1, 6.1, 15.69), p(i + 1, 5.7, 17.37), p(i, 5.7, 17.37)], roof)
    face([p(i, 5.7, 17.37), p(i + 1, 5.7, 17.37), p(i, 0, 18.05)], ash)
  }
}

export function draw(batch, { ring }) {
  const f = rowFrame(batch, ring[0], ring[1], -0.68)
  const { length: w, face, box } = f
  const [a, b] = ring, unit = TILE / 4096, u = (b[0] - a[0]) * unit / w, v = (b[1] - a[1]) * unit / w
  const xy = ring.map(([x, z]) => [unit * (u * (x - a[0]) + v * (z - a[1])), unit * (u * (z - a[1]) - v * (x - a[0]))])
  for (let i = 0; i < xy.length; i++) {
    const [x, z] = xy[i], [X, Z] = xy[(i + 1) % xy.length]
    face([[x, -1.32, z], [X, -1.32, Z], [X, 4.95, Z], [x, 4.95, z]], ash)
  }
  const triangles = earcut(xy.flat())
  for (let i = 0; i < triangles.length; i += 3) {
    face(triangles.slice(i, i + 3).map((j) => [xy[j][0], 4.95, xy[j][1]]), roof)
  }

  box(0, 4.94, -28.7, 25.98, 7.18, -22, ash)
  box(4.8, 7.15, -28.68, 20.3, 12.37, -23, stone)
  box(0, 4.94, -22.34, 26.02, 11.39, -6.64, stone)
  box(3.8, 11.36, -23.88, 21.65, 15.7, -5.92, stone)
  box(3.8, 15.66, -6.16, 21.65, 16.97, -5.92, stone)
  box(21.43, 15.66, -23.88, 21.65, 16.97, -6.16, stone)
  for (const x of [7.5, 10.1, 12.7, 15.3, 17.9, 20.9]) {
    box(x - 0.13, 11.34, -5.96, x + 0.13, 17.14, -5.79, ash)
  }
  cap(f)

  // Proud stone skin clears the existing western tile buffer. The low
  // flanks and central deck have different parapet heights.
  box(0, -0.5, -0.16, w, 6.27, 0.17, stone)
  box(5.1, 4.93, -6.68, 20.28, 11.37, 0.14, stone)
  box(5.1, -0.52, -0.12, 20.28, 12, 0.19, stone)
  box(20.04, 11.35, -6.69, 20.28, 12, 0.14, stone)
  box(5.07, 11.93, -0.1, 20.31, 12.08, 0.255, ash)
  for (const [l, r] of [[5.15, 9.2], [16.91, 20.2]]) {
    for (let y = 0.28; y < 11.22; y += 0.15) {
      face([[l, y, 0.197], [r, y, 0.197], [r, y + 0.012, 0.197], [l, y + 0.012, 0.197]], 0xc9bfad)
    }
    for (let x = l + 0.22; x < r; x += 0.33) box(x - 0.048, 11.33, 0.18, x + 0.048, 11.83, 0.24, ash)
  }
  const ribs = [9.58, 11.91, 14.23, 16.56]
  for (const [i, x] of ribs.entries()) {
    box(x - 0.31, -0.3, 0.16, x + 0.31, 12.45, 0.35, ash)
    for (let k = -1; k <= 1; k++) {
      box(x + 0.18 * k - 0.062, 0, 0.34, x + 0.18 * k + 0.062, k ? 12.53 : 12.65, 0.47, trim)
    }
    if (i > 0) portal(f, (x + ribs[i - 1]) / 2)
  }
  box(8.96, -0.34, 0.12, 16.76, 0.14, 0.74, ash)
  box(8.96, -0.34, 0.72, 16.76, 0.06, 1.02, stone)

  // Barred opening on the low wing and divided light on the setback.
  box(22.6, 0, 0.15, 23.88, 6.19, 0.202, ash)
  box(22.72, 2.24, 0.19, 23.76, 4.18, 0.24, glass, 9.375)
  for (let i = 0; i < 8; i++) box(22.76 + 0.135 * i, 2.23, 0.23, 22.79 + 0.135 * i, 4.18, 0.31, grille)
  for (const y of [2.21, 2.98, 3.86, 4.17]) box(22.69, y, 0.22, 23.78, y + 0.047, 0.32, grille)
  box(21.55, 11.37, -6.84, 26.05, 12.02, -6.62, stone)
  box(22.85, 7.46, -6.66, 24.25, 9.37, -6.55, glass, 9.375)
  box(20.25, 6.5, -3.74, 20.34, 9.3, -2.47, glass, 9.375)
  box(20.32, 6.5, -3.13, 20.39, 9.3, -3.07, ash)
  box(20.32, 8.17, -3.74, 20.39, 8.24, -2.47, ash)
  for (const [x, y, z] of [[23.24, 5.72, 0.215], [23.55, 11.4, -6.53]]) {
    for (const t of [-1, 1]) {
      const c = x + t * 0.41
      box(c - 0.038, y - 1.55, z - 0.08, c + 0.038, y, z + 0.04, stone)
      face([[c + 0.039, y, z], [c - 0.039, y, z], [x - 0.039, y + 0.29, z], [x + 0.039, y + 0.29, z]], shade)
    }
  }
  for (const x of [22.84, 23.18, 23.92, 24.25]) box(x - 0.035, 7.4, -6.63, x + 0.035, 9.46, -6.5, trim)
  for (const y of [7.41, 8.35, 9.37]) box(22.82, y, -6.63, 24.29, y + 0.059, -6.48, trim)
  for (let i = 0; i < 5; i++) {
    const z = -0.34 - i * 1.45
    box(25.91, 0, z - 0.23, 26.24, 6.18, z, ash)
  }
}
