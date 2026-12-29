import earcut from 'earcut'
import { TILE } from './geo.js'
import { rowFrame } from './row-frame.js'

const buff = 0xc6ad90, ochre = 0xb08b63, stone = 0xe1cfad, rim = 0xf1dbb3
const shadow = 0x392f32, sash = 0x5b5450, green = 0x517878, blue = 0x405169, red = 0x944c38

function plate({ face }, l, b, r, t, z, color, kind = 0) {
  face([[l, b, z], [r, b, z], [r, t, z], [l, t, z]], color, kind)
}

function stack(f, x, end) {
  const { face, box } = f
  const r = end ? 0.585 : 0.492
  if (!end) plate(f, x - r - 0.06, 65.68, x + r + 0.06, 89.55, 0.168, ochre)
  for (let j = 0; j < 7; j++) {
    const y = 89.31 - j * 3.66, low = y - (j === 6 ? 1.52 : 2.14)
    plate(f, x - r, low, x + r, y, 0.195, shadow)
    plate(f, x - r + 0.055, low + 0.08, x + r - 0.055, y - 0.17, 0.207, 0x657c88, 9.375)
    plate(f, x - r, y - 1.11, x + r, y - 1.01, 0.229, sash)
    plate(f, x - r, y - 0.57, x + r, y - 0.516, 0.226, blue)
    // Projecting lintel, underside and narrow sill.
    face([[x - r, y, 0.186], [x + r, y, 0.186], [x + r, y, 0.391], [x - r, y, 0.391]], shadow)
    plate(f, x - r, y, x + r, y + 0.105, 0.391, stone)
    plate(f, x - r, low - 0.088, x + r, low, 0.35, stone)
    if (end || j === 6) continue
    const t = low - 0.21
    plate(f, x - 0.44, t - 0.98, x + 0.44, t, 0.219, j ? 0xb49d7d : stone)
    face([[x - 0.37, t - 0.31, 0.255], [x, t - 0.64, 0.255], [x + 0.37, t - 0.31, 0.255], [x, t, 0.255]], j ? green : blue)
    if (!j) box(x - 0.14, t - 0.82, 0.18, x + 0.14, t - 0.54, 0.27, shadow)
  }
}

function shoulder(f, l, r, x1, x2) {
  stack(f, x1, true)
  stack(f, x2, true)
  for (let i = 0; i < 19; i++) {
    const y = 89.9 - i * 0.49
    if (i > 10 && i < 15) continue
    const cross = [89.31, 85.65, 81.99].some((t) => y < t + 0.14 && y > t - 2.38)
    for (const [a, b] of cross ? [[l, x1 - 0.64], [x1 + 0.64, x2 - 0.64], [x2 + 0.64, r]] : [[l, r]]) {
      f.box(a, y, 0.128, b, y + 0.165, 0.388, i % 3 ? stone : rim)
      plate(f, a, y - 0.105, b, y, 0.211, ochre)
    }
  }
  f.box(l, 90.28, 0.1, r, 91.44, 0.243, blue)
  const pitch = (r - l) / 10
  for (let i = 0; i < 10; i++) {
    const a = l + i * pitch
    plate(f, a, 90.33, a + pitch - 0.04, 90.78, 0.279, i % 2 ? red : stone)
    plate(f, a + 0.07, 90.82, a + pitch - 0.07, 91.38, 0.291, i % 2 ? stone : green)
  }
}

// Only the intermediate step. Preserve the tiling and default façade finish
// on the blind returns and keep the original selection footprint to grade.
function shell(batch, f, ring) {
  const unit = TILE / 4096, w = f.length, [a, b] = ring
  const u = (b[0] - a[0]) * unit / w, v = (b[1] - a[1]) * unit / w
  const plan = ring.map(([x, z]) => [unit * ((x - a[0]) * u + (z - a[1]) * v), unit * ((z - a[1]) * u - (x - a[0]) * v)])
  const triangles = earcut(plan.flat())
  for (let i = 0; i < triangles.length; i += 3) {
    f.face(triangles.slice(i, i + 3).map((k) => [plan[k][0], 91.34, plan[k][1]]), 0x91877a)
  }
  for (let i = 0; i < ring.length; i++) {
    const [x, z] = ring[i], [X, Z] = ring[(i + 1) % ring.length]
    const end = Math.hypot(X - x, Z - z) * unit, kind = i ? 1 : 0
    batch.quad(
      batch.vertex(x * unit, -2, z * unit, buff, 0.65, kind, 0),
      batch.vertex(X * unit, -2, Z * unit, buff, 0.65, kind, end),
      batch.vertex(X * unit, 90.66, Z * unit, buff, 0.87, kind, end),
      batch.vertex(x * unit, 90.66, z * unit, buff, 0.87, kind, 0),
    )
  }
  f.box(1.49, 91.3, -38.5, w - 1.46, 94.94, -1.58, 0xb1a692)
  f.box(1.49, 94.9, -1.86, w - 1.46, 95.64, -1.58, buff)
}

export function draw(batch, { ring }) {
  const f = rowFrame(batch, ring[0], ring[1], -0.68), { length: w, box } = f
  shell(batch, f, ring)
  box(0, 65.6, -0.31, w, 91.8, 0.138, buff)
  shoulder(f, 0, 7.52, 3.2, 5.45)
  shoulder(f, w - 7.52, w, w - 5.45, w - 3.2)
  for (let i = -2; i <= 2; i++) {
    const c = w / 2 + i * 6.66
    for (const j of [-1.5, -0.5, 0.5, 1.5]) stack(f, c + 1.52 * j, false)
    for (const j of [-1, 0, 1]) {
      const x = c + 1.52 * j
      box(x - 0.19, 65.68, 0.11, x + 0.19, 90.42, 0.354, stone)
      plate(f, x - 0.056, 65.73, x + 0.056, 90.48, 0.363, rim)
    }
    for (let k = -4; k <= 4; k++) {
      const x = c + k * 0.65, y = 91.32 - Math.abs(k) * 0.12
      box(x - 0.168, 89.92, 0.13, x + 0.168, y, 0.43, stone)
      plate(f, x - 0.093, 90.12, x + 0.093, y - 0.09, 0.447, ochre)
    }
  }
  for (let i = -2.5; i <= 2.5; i++) {
    const x = w / 2 + i * 6.66
    box(x - 0.43, 65.68, 0.12, x + 0.43, 91.74, 0.53, stone)
    box(x - 0.22, 65.68, 0.52, x + 0.22, 91.96, 0.69, rim)
  }
  box(-0.08, 91.48, -0.08, w + 0.08, 91.83, 0.51, stone)
}
