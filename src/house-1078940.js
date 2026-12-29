import earcut from 'earcut'
import { rowFrame } from './row-frame.js'

const brick = 0xa15c42, red = 0x924b35, terra = 0xc38361, band = 0x763e30
const iron = 0x272328, reveal = 0x322e29, glass = 0x47616a
const deck = -0.68

function panel({ face }, x, y, r, h, z, color, kind = 0) {
  face([[x, y, z], [r, y, z], [r, h, z], [x, h, z]], color, kind)
}

function shell(batch, spec) {
  const ring = spec.ring, first = rowFrame(batch, ring[0], ring[1], deck)
  const dx = ring[1][0] - ring[0][0], dz = ring[1][1] - ring[0][1]
  const scale = first.length / (dx * dx + dz * dz)
  const plan = ring.map(([x, z]) => {
    const a = x - ring[0][0], b = z - ring[0][1]
    return [(a * dx + b * dz) * scale, (b * dx - a * dz) * scale]
  })
  const triangles = earcut(plan.flat())
  for (let i = 0; i < triangles.length; i += 3)
    first.face(triangles.slice(i, i + 3).map(j => [plan[j][0], 23.58, plan[j][1]]), 0x817a70)
  const frames = ring.map((point, i) => {
    const f = rowFrame(batch, point, ring[(i + 1) % ring.length], deck)
    const l = f.length
    panel(f, 0, -1, l, 24.78, 0, brick)
    f.box(0, 23.57, -0.28, l, 24.8, 0.015, red)
    f.box(-0.04, 24.8, -0.33, l + 0.04, 24.89, 0.085, terra)
    for (const [h, width, color] of [[2.76, 0.19, terra], [6.55, 0.14, band], [19.56, 0.32, band], [23.48, 0.14, terra]])
      f.box(0, h, -0.04, l, h + width, 0.115, color)
    return f
  })
  // Only the thin seat up to world y=24. The map supplies the top three metres.
  const base = [[30.38, -23.021], [30.252, -12.122], [23, -12.358], [22.635, -22.85]]
  for (let i = 0; i < base.length; i++) {
    const [x, z] = base[i], [u, v] = base[(i + 1) % base.length]
    first.face([[x, 23.58, z], [u, 23.58, v], [u, 24 - deck, v], [x, 24 - deck, z]], brick)
  }
  return frames
}

function sash(f, x, y, h, w, light, trim) {
  const a = x - w / 2, b = x + w / 2
  panel(f, a - 0.075, y - 0.06, b + 0.075, h + 0.06, 0.025, reveal)
  panel(f, a, y, b, h, 0.043, light, 9.375)
  panel(f, a, (y + h) / 2, b, (y + h) / 2 + 0.072, 0.066, iron)
  panel(f, a - 0.13, y - 0.09, b + 0.13, y + 0.012, 0.105, band)
  if (!trim) return
  for (let i = -2; i <= 2; i++) {
    const p = j => [x + j * w * 0.3, h + 0.33, 0.088]
    f.face([[x + (i - 0.45) * w * 0.218, h + 0.06, 0.072], [x + (i + 0.45) * w * 0.218, h + 0.06, 0.072],
      p(i + 0.45), p(i - 0.45)], i % 2 ? red : terra)
  }
  for (const u of [a - 0.13, b + 0.13])
    for (let t = y + 0.36; t < h; t += 0.58)
      panel(f, u - 0.065, t, u + 0.065, t + 0.103, 0.074, terra)
}

function arch(f, x, w) {
  const r = w / 2, y = 5.94 - r
  panel(f, x - r, 3.03, x + r, y, 0.04, glass, 9.25)
  const p = (i, radius, z) => [x + radius * Math.cos(i * Math.PI / 12), y + radius * Math.sin(i * Math.PI / 12), z]
  for (let i = 0; i < 12; i++) {
    f.face([[x, y, 0.04], p(i, r, 0.04), p(i + 1, r, 0.04)], glass, 9.25)
    f.face([p(i, r, 0.09), p(i, r + 0.19, 0.11), p(i + 1, r + 0.19, 0.11), p(i + 1, r, 0.09)], terra)
  }
  for (const u of [x - r, x + r]) {
    panel(f, u - 0.034, 3.03, u + 0.034, y, 0.08, iron)
    panel(f, u - 0.14, y - 0.06, u + 0.14, y + 0.03, 0.115, band)
  }
  panel(f, x - 0.11, 5.93, x + 0.11, 6.28, 0.14, terra)
  panel(f, x - r, 4.31, x + r, 4.4, 0.073, iron)
  for (let i = -2; i <= 2; i++) {
    const u = x + i * r / 3
    panel(f, u - 0.015, 3.04, u + 0.015, y + r * Math.sqrt(1 - i * i / 16), 0.08, iron)
  }
}

// The two round gallery fronts project beyond the faceted masonry.
// Turn the short inside returns back before the separate service towers.
function gallery({ face, box }, center, radius) {
  const count = 18
  function at(i, r, y) {
    if (i < 0) return [center < -20 ? 4.45 : 3.14, y, center - r]
    if (i > count) return [center < -20 ? 3.14 : 4.45, y, center + r]
    const a = Math.PI * i / count
    return [-r * Math.sin(a), y, center - r * Math.cos(a)]
  }
  for (let i = -1; i <= count; i++) {
    const p = (t, y, r = radius) => {
      const a = at(i, r, y), b = at(i + 1, r, y)
      return [a[0] + t * (b[0] - a[0]), y, a[2] + t * (b[2] - a[2])]
    }
    function strip(lo, hi, t0 = 0, t1 = 1, r = radius) {
      face([p(t0, lo, r), p(t1, lo, r), p(t1, hi, r), p(t0, hi, r)], iron)
    }
    for (const y of [6.48, 10.5, 14.46, 18.22]) {
      for (const t of [y - 0.14, y])
        face([p(0, t, 2.55), p(1, t, 2.55), p(1, t), p(0, t)], t === y ? 0x483d37 : iron)
      strip(y - 0.14, y)
      if (y > 18) continue
      strip(y + 1.03, y + 1.11)
      strip(y + 0.92, y + 0.95)
      const n = i < 0 || i === count ? 15 : 5
      for (let j = 0; j < n; j++) strip(y, y + 1.03, j / n, (j + 0.19) / n)
    }
    if (i === -1 || i === count) {
      const t = i === -1 ? 0 : 1
      const [x, , z] = p(t, 0)
      box(x - 0.04, 6.48, z - 0.04, x + 0.04, 18.22, z + 0.04, iron)
      for (const y of [6.48, 10.5, 14.46]) {
        const r = 3.78
        face([p(t, y + 1.03, r), p(t, y + 1.03), p(t, y + 1.11), p(t, y + 1.11, r)], iron)
        for (let u = r + 0.15; u < radius; u += 0.21)
          face([p(t, y, u), p(t, y, u + 0.04), p(t, y + 1.03, u + 0.04), p(t, y + 1.03, u)], iron)
      }
    }
    if (i % 2 === 0) {
      const [x, , z] = p(0, 0)
      box(x - 0.04, 6.48, z - 0.04, x + 0.04, 18.22, z + 0.04, iron)
      for (const y of [6.48, 10.5, 14.46])
        face([p(0, y - 0.96, 2.9), p(0, y - 0.85, 2.9), p(0, y - 0.12), p(0, y - 0.22)], iron)
    }
  }
}

function drum(f, xs) {
  const { length: w } = f
  f.box(w / 2 - 0.085, 23.62, 0, w / 2 + 0.085, 24.89, 0.195, terra)
  for (const x of xs) {
    arch(f, x, 1.03)
    sash(f, x, 0.39, 2.23, 1.02, 0x3a4041, false)
    for (const [y, h] of [[6.83, 9.89], [10.88, 14], [14.85, 17.58], [19.82, 22.32]]) {
      sash(f, x, y, h, 1.02, x > 1.4 ? 0x83908c : 0x5b7276, false)
      if (y < 18) for (let j = -1; j <= 1; j++) {
        const a = x + j * 0.24
        panel(f, a - 0.014, y, a + 0.014, h, 0.081, iron)
      }
    }
  }
}

export function draw(batch, spec) {
  const frames = shell(batch, spec), east = frames[0]
  // The uppermost row has two additional lights near the center.
  const bays = [2.76, 7, 10.62, 14.37, 17.86, 21.92, 25.52, 27.36, 31.2, 33.76, 36.31]
  for (const x of bays) {
    for (const [y, h] of [[7.34, 10.02], [11.41, 14.04], [15.41, 17.94]])
      sash(east, x, y, h, 1.18, glass, true)
    if (x < 24) sash(east, x, 0.48, 2.19, 1.08, 0x2e3536, false)
  }
  for (const x of [...bays, 15.81, 19.26]) sash(east, x, 19.97, 22.49, 1.15, 0x63818a, false)
  for (const x of [7.04, 11, 12.91, 18.64, 20.49, 26.55, 28.42, 33.24, 35.04]) arch(east, x, 1.24)
  for (const x of [3.12, 23.78]) sash(east, x, 3.04, 5.23, 0.69, glass, false)
  for (let x = 0.12; x < east.length; x += 0.27)
    panel(east, x, 19.56, x + 0.13, 19.88, 0.137, terra)
  for (const [i, xs] of [[10, [1.13]], [11, [0.72]], [12, [1.51]], [13, [1.55]], [14, [1.42]],
    [3, [1.3]], [4, [1.52]], [5, [1.24]], [6, [0.82, 2.35]]]) drum(frames[i], xs)
  gallery(east, -4.12, 6.24)
  gallery(east, -31.39, 6.22)
}
