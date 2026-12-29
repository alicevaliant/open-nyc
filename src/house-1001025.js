import { rowFrame } from './row-frame.js'
import { TILE } from './geo.js'

const stone = 0xd1ccbf, light = 0xe8e3d7, gray = 0xada99f, shade = 0x706c66
const bronze = 0x363536, glass = 9.375

function panel({ face }, l, y, r, h, z, color, kind = 0) {
  face([[l, y, z], [r, y, z], [r, h, z], [l, h, z]], color, kind)
}

// One recessed vertical strip per axis. Projecting masonry spandrels interrupt
// the glass; the Nassau side has a wider rusticated pier between *pairs*.
function strip(f, l, r, base, high, sill, n, pitch, width, color) {
  const x = (l + r) / 2, a = x - width / 2, b = x + width / 2
  panel(f, l, base, a, high, 0, color)
  panel(f, b, base, r, high, 0, color)
  panel(f, a, base, b, high, -0.33, 0x3c4553, glass)
  for (const u of [a, b]) f.face([[u, base, 0], [u, high, 0], [u, high, -0.33], [u, base, -0.33]], shade)
  for (let i = 0; i < n; i++) {
    const y = sill + i * pitch, h = y + (i === n - 1 ? 2.1 : 2.58)
    panel(f, a, i ? y - pitch + 2.58 : base, b, y, 0, color)
    f.face([[a, y, 0], [b, y, 0], [b, y, -0.33], [a, y, -0.33]], light)
    f.face([[a, h, 0], [b, h, 0], [b, h, -0.33], [a, h, -0.33]], shade)
    panel(f, a - 0.07, y - 0.13, b + 0.07, y, 0.07, light)
    panel(f, a, h - 0.87, b, h - 0.78, -0.26, bronze)
  }
  panel(f, a, sill + (n - 1) * pitch + 2.1, b, high, 0, color)
}

function lowerOrder(f, l, r, x, entry) {
  const radius = (r - l) * 0.36, a = x - radius, b = x + radius
  panel(f, l, -0.45, a, 26.55, 0, stone)
  panel(f, b, -0.45, r, 26.55, 0, stone)
  panel(f, a, -0.45, b, 26.55, -0.49, 0x3e403e, glass)
  for (const p of [a, b]) f.face([[p, -0.45, 0], [p, 26.55, 0], [p, 26.55, -0.49], [p, -0.45, -0.49]], shade)
  panel(f, a, -0.45, b, entry ? 0.12 : 1.22, 0, gray)
  for (const [y, h] of [[4.96, 7.43], [19.93, 21.86], [25.21, 26.55]]) {
    f.box(a, y, -0.5, b, h, 0.06, stone)
  }
  for (const y of [3.53, 10.38, 15.82, 18.35, 23.49]) {
    panel(f, a, y, b, y + 0.18, -0.4, bronze)
  }
  for (const dx of [-0.72, 0.72]) panel(f, x + dx - 0.065, 0.05, x + dx + 0.065, 25.3, -0.36, bronze)
}

function shaft(f, l, r, nassau, fit) {
  const span = r - l, pitch = (span - 4) / 5
  panel(f, l, -0.45, l + 2, fit.roof, 0, stone)
  panel(f, r - 2, -0.45, r, fit.roof, 0, stone)
  for (let i = 0; i < 5; i++) {
    const a = l + 2 + pitch * i
    lowerOrder(f, a, a + pitch, a + pitch / 2, i === 2)
    if (i) {
      const point = (j, y, radius) => [a + radius * Math.cos(Math.PI * j / 6), y, 0.51 + radius * Math.sin(Math.PI * j / 6)]
      f.box(a - 1.02, 6.82, -0.1, a + 1.02, 7.64, 1.59, gray)
      f.box(a - 0.92, 7.64, -0.1, a + 0.92, 8.05, 1.48, light)
      for (let j = 0; j < 12; j++) {
        f.face([point(j, 8.05, 0.81), point(j + 1, 8.05, 0.81),
          point(j + 1, 19.55, 0.7), point(j, 19.55, 0.7)], stone)
      }
      f.box(a - 0.88, 19.55, -0.08, a + 0.88, 19.86, 1.35, gray)
      f.box(a - 1.16, 19.86, -0.08, a + 1.16, 20.28, 1.66, light)
      if (nassau) {
        f.box(a - 0.58, 30.64, -0.05, a + 0.58, 103.73, 0.29, stone)
        f.box(a - 0.78, 103.73, -0.05, a + 0.78, 105.07, 0.54, light)
        f.box(a - 0.5, 104, 0.54, a + 0.5, 104.75, 0.68, gray)
      }
    }
  }
  const n = nassau ? 10 : 14, step = (span - 4) / n
  for (let i = 0; i < n; i++) {
    const a = l + 2 + i * step
    // Pull the facing axes closer on either side of each narrow mullion.
    const left = nassau && i % 2 === 0 ? 0.67 : 0
    const right = nassau && i % 2 === 1 ? 0.67 : 0
    if (left) panel(f, a, 26.55, a + left, fit.roof, 0, stone)
    if (right) panel(f, a + step - right, 26.55, a + step, fit.roof, 0, stone)
    strip(f, a + left, a + step - right, 26.55, fit.roof, 26.97, 21, fit.pitch, nassau ? 1.34 : 1.17, stone)
  }
  for (const [y, h, d, color] of [
    [5.05, 6.72, 0.12, gray], [6.72, 7.13, 1.42, light], [20.28, 21.05, 1.41, gray],
    [21.05, 21.79, 1.73, light], [25.21, 26.12, 1.22, gray], [26.12, 26.59, 1.71, light],
    [30.12, 30.52, 0.43, light], [105.07, 105.61, 0.41, light], [109.28, 109.98, 1.17, gray],
    [109.98, fit.roof, 1.44, light],
  ]) f.box(l, y, -0.05, nassau ? r : r + d, h, d, color)
}

export function draw(batch, { ring, fit }) {
  const [a, b, c] = ring, wall = rowFrame(batch, a, b, -0.68), nassau = rowFrame(batch, b, c, -0.68)
  const cut = 18, { roof, low, middle } = fit
  shaft(wall, cut, wall.length, false, fit)
  shaft(nassau, 0, nassau.length, true, fit)

  // Return bands on the western annex are laser-guided, not a second
  // photographic elevation. Keep the two setbacks off the Wall Street edge.
  for (let i = 0; i < 9; i++) strip(wall, 2 * i, 2 * i + 2, -0.45, low, 6, 16, 3.99, 1.12, gray)
  wall.box(0, 5.17, -0.02, cut, 5.54, 0.38, light)
  wall.box(0, 69.28, -0.02, cut, low, 0.35, stone)
  const u = TILE / 4096, cos = (b[0] - a[0]) * u / wall.length, sin = (b[1] - a[1]) * u / wall.length
  const points = ring.map(([x, z]) => [((x - a[0]) * cos + (z - a[1]) * sin) * u,
    ((z - a[1]) * cos - (x - a[0]) * sin) * u])
  const at = ([x, z], h) => [x, h, z]
  const side = (p, q, y, h) => wall.face([at(p, y), at(q, y), at(q, h), at(p, h)], gray)
  const west = z => [points[5][0] * z / points[5][1], z]
  for (const [z0, z1, h, next] of [[0, -5.4, low, middle], [-5.4, -8.35, middle, roof]]) {
    const p = west(z0), q = west(z1), v = [cut, z1], w = [cut, z0]
    side(p, q, -0.45, h)
    side(v, w, h, roof)
    side(q, v, h, next)
    wall.face([p, q, v, w].map(p => at(p, h)), 0x95938d)
  }
  const cap = [[cut, 0], ...points.slice(1), west(-8.35), [cut, -8.35]]
  for (let i = 2; i <= 5; i++) side(cap[i], cap[i + 1], -0.45, roof)
  for (let i = 0; i < cap.length; i++) {
    wall.face([[24, roof, -34], at(cap[i], roof), at(cap[(i + 1) % cap.length], roof)], 0x96928d)
  }
}
