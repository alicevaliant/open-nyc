import { rowFrame } from './row-frame.js'
import { TILE } from './geo.js'

const ashlar = 0xd1c1aa, trim = 0xe7d9c4, shade = 0xa4927e, stone = 0xc4ae94
const metal = 0x433c37, glass = 0x37434b, roof = 0x746c61

function panel({ face }, l, y, r, h, z, color, kind = 0) {
  face([[l, y, z], [r, y, z], [r, h, z], [l, h, z]], color, kind)
}

// Paired recessed lights behind a shared sill. Only the uppermost ceremonial
// row has round heads; the attic repeats the rectangular sash.
function light(f, x, y, w, h, arch, blind) {
  const l = x - w / 2, r = x + w / 2
  const t = y + h - (arch ? w / 2 : 0)
  panel(f, l, y, r, t, 0.032, glass, 9.375)
  if (blind) panel(f, l, t - 0.45, r, t, 0.047, 0xb0a490)
  panel(f, l, y + h * 0.51, r, y + h * 0.51 + 0.078, 0.068, metal)
  for (const s of [l, r]) {
    f.face([[s, y, 0], [s, t, 0], [s, t, 0.215], [s, y, 0.215]], shade)
  }
  f.face([[l, t, 0], [r, t, 0], [r, t, 0.215], [l, t, 0.215]], shade)
  if (!arch) return
  const pt = (i, d, z) => [x + d * Math.cos(i * Math.PI / 8), t + d * Math.sin(i * Math.PI / 8), z]
  for (let i = 0; i < 8; i++) {
    const a = w / 2
    f.face([[x, t, 0.032], pt(i, a, 0.032), pt(i + 1, a, 0.032)], glass, 9.375)
    f.face([pt(i, a, 0.02), pt(i + 1, a, 0.02), pt(i + 1, a, 0.26), pt(i, a, 0.26)], shade)
    f.face([pt(i, a, 0.27), pt(i + 1, a, 0.27), pt(i + 1, a + 0.17, 0.27), pt(i, a + 0.17, 0.27)], trim)
  }
}

function elevation(f, vesey) {
  const { box, length: W } = f
  const bays = vesey ? 3 : 5, step = vesey ? 5 : 4.2, w = vesey ? 1.28 : 1.02
  const a = w + 0.16, low = vesey ? -0.21 : 0, high = vesey ? W : W + 0.21
  const axis = i => W / 2 + step * (i - (bays - 1) / 2)
  // Measured against the Vesey walk. Stop the wrapping bands at the party walls.
  function band(y, h, d, color) {
    box(vesey ? -d : 0, y, 0, W, h, d, color)
  }
  for (const [y, h, d, color] of [
    [8.32, 8.63, 0.5, shade], [8.63, 8.88, 0.72, trim], [8.88, 9.1, 0.85, ashlar],
    [12.05, 12.36, 0.44, trim], [12.36, 12.52, 0.58, shade],
    [51.01, 51.31, 0.59, shade], [51.31, 51.66, 0.84, trim],
    [62.2, 62.53, 0.83, shade], [62.53, 62.76, 1.19, ashlar], [62.76, 63, 1.52, trim],
    [65.46, 65.9, 0.31, stone], [65.9, 66.17, 0.47, trim],
  ]) band(y, h, d, color)

  const rows = [[9.39, 2.23], ...Array.from({ length: 11 }, (_, i) => [13.52 + 3.5 * i, 2.13]),
    [51.94, 2.19], [55.53, 2.24], [59.17, 2.65], [63.24, 2.14]]
  for (const [j, [y, h]] of rows.entries()) {
    const crown = j >= 12 && j < 15
    let l = low
    for (let i = 0; i < bays; i++) {
      const x = axis(i), left = x - a, right = x + a
      panel(f, l, y, left, y + h, 0.215, crown ? ashlar : stone)
      panel(f, x - 0.16, y, x + 0.16, y + h, 0.215, ashlar)
      for (const k of [-1, 1]) {
        light(f, x + k * (a - w / 2), y, w, h, j === 14, (i + j * 2 + k) % 7 === 0)
      }
      box(left - 0.07, y - 0.13, 0, right + 0.07, y, 0.34, trim)
      l = right
    }
    panel(f, l, y, high, y + h, 0.215, crown ? ashlar : stone)
    panel(f, low, y + h, high, rows[j + 1]?.[0] ?? 65.9, 0.215, crown ? ashlar : stone)
  }
  panel(f, low, 9.1, high, 9.39, 0.215, ashlar)
  for (let i = 0; i <= bays; i++) {
    const x = axis(i) - step / 2
    for (const [y, z] of [[51, 0.71], [62.18, 1.08]]) {
      box(x - 0.19, y - 0.84, 0.19, x + 0.19, y, z - 0.23, trim)
      box(x - 0.28, y - 0.39, z - 0.25, x + 0.28, y + 0.04, z, ashlar)
    }
  }
  for (let i = 0; i < bays; i++) {
    const x = axis(i)
    for (const y of [54.27, 57.94]) {
      panel(f, x - a, y, x + a, y + 0.94, 0.23, shade)
      for (let j = 0; j < 3; j++) {
        const s = x - a + j * a * 2 / 3
        panel(f, s + 0.08, y + 0.07, s + a * 2 / 3 - 0.08, y + 0.87, 0.25, trim)
      }
    }
  }

  // Leave the foot of the Vesey wall flush behind both existing shops.
  // The centre hood in the historical view would conflict with them.
  const start = vesey ? 4.45 : -0.64
  let left = low
  for (let i = 0; i < bays; i++) {
    const x = axis(i), r = x + a + 0.14, l = x - a - 0.14
    box(left, start, 0, l, 8.32, 0.32, ashlar)
    box(left, 7.94, 0.31, l, 8.32, 0.49, trim)
    panel(f, l, vesey ? 5.22 : 0.18, r, 8.32, 0.04, glass, 9.375)
    if (!vesey) box(l, 0, 0.04, r, 0.25, 0.26, shade)
    box(x - 0.072, vesey ? 5.22 : 0.2, 0.05, x + 0.072, 8.31, 0.13, metal)
    if (!vesey) box(l, 3.62, 0.04, r, 3.75, 0.18, metal)
    box(l, 6.98, 0.04, r, 7.09, 0.16, metal)
    box(l, 4.46, 0.04, r, 5.15, 0.23, shade)
    box(l, 5.05, 0.23, r, 5.22, 0.34, trim)
    left = r
  }
  box(left, start, 0, high, 8.32, 0.32, ashlar)
}

export function draw(batch, { ring }) {
  const [a, b, , d] = ring
  const f = rowFrame(batch, a, b, -0.68)
  const angle = Math.atan2(b[1] - a[1], b[0] - a[0])
  const point = ([u, v], y) => {
    const x = (u - a[0]) * TILE / 4096, z = (v - a[1]) * TILE / 4096
    return [x * Math.cos(angle) + z * Math.sin(angle), y, z * Math.cos(angle) - x * Math.sin(angle)]
  }
  f.face(ring.map(p => point(p, 65.9)), roof, 5)
  for (let i = 0; i < ring.length; i++) {
    const p = ring[i], q = ring[(i + 1) % 4]
    f.face([point(p, -1.32), point(q, -1.32), point(q, 65.9), point(p, 65.9)], shade)
  }
  // Support the unchanged 66–73 m map part above the measured deck.
  f.box(3.22, 65.89, -17.8, 12.86, 66.68, -4.18, shade)
  f.box(-0.34, -0.64, -0.28, 0.23, 8.32, 0.34, ashlar)
  elevation(f, true)
  elevation(rowFrame(batch, d, a, -0.68), false)
}
