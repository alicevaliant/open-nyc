import { rowFrame } from '../../row-frame.js'
import { TILE } from '../../geo.js'

const limestone = 0xdac9aa, pale = 0xe8d8b7, shadow = 0x968670, bronze = 0x927343
const glass = 0x476276, coping = 0xbdb6a6, deck = 0x887f75
const left = 14.85, right = 34.15, projection = 1.04

// Width along Riverside Drive. Preserve the two slightly skewed cross-street walls.
function envelope(f, ring) {
  const { face, box, length: w } = f
  const [a, b] = ring, dx = b[0] - a[0], dz = b[1] - a[1]
  const k = TILE / (4096 * Math.hypot(dx, dz))
  const level = (h) => ring.map(([x, z]) => [
    ((x - a[0]) * dx + (z - a[1]) * dz) * k, h,
    ((z - a[1]) * dx - (x - a[0]) * dz) * k,
  ])
  const bottom = level(-1.35), top = level(54.28)
  face(top, deck)
  for (let i = 1; i <= 3; i++) {
    const j = (i + 1) % 4
    face([bottom[i], bottom[j], top[j], top[i]], limestone, 0, i === 2 ? 0.9 : 0.83)
  }
  for (const [l, r] of [[0, left], [right, w]]) {
    face([[l,-1.35,0],[r,-1.35,0],[r,54.28,0],[l,54.28,0]], limestone)
    box(l, 54.28, -0.32, r, 55.04, 0, limestone)
    box(l, 54.99, -0.36, r, 55.08, 0.04, coping)
  }
  // The centre carries through to the opposite avenue across two lower shoulders.
  box(left, 4.64, -58.52, right, 68.76, projection, limestone)
  for (const [l, r] of [[4.35, left], [right, w - 4.35]]) {
    box(l, 54.27, -54.02, r, 68.76, -4.35, limestone)
    box(l, 68.76, -4.63, r, 69.85, -4.35, limestone)
  }
  box(left, 68.76, 0.72, right, 70.01, projection, limestone)
  box(left - 0.02, 69.98, 0.7, right + 0.02, 70.09, projection + 0.04, coping)
  // Mixed high returns on a broad, lower plant floor: envelope only.
  box(8.72, 68.75, -47.42, 40.08, 73.58, -11.15, coping)
  box(17.74, 73.58, -45.1, 31.36, 78.18, -12.12, deck)
  for (const x of [17.78, 30.67]) box(x, 78.18, -43.82, x + 0.66, 83.18, -13.1, coping)
  box(21.23, 78.18, -42.5, 28.2, 81.9, -21.3, coping)
  box(19.47, 78.18, -45.04, 29.8, 83.22, -42.5, coping)
}

function entry({ box, face }) {
  const l = 19.34, r = 29.56, inlay = -2.32
  for (const [a, b] of [[left, 16.94], [32.06, right]]) box(a, -1.35, -2.4, b, 4.64, projection, limestone)
  for (const [a, b] of [[16.94, l], [r, 32.06]]) box(a, -1.35, -2.4, b, 4.64, -0.22, limestone)
  face([[16.94,4.62,inlay],[32.06,4.62,inlay],[32.06,4.62,projection],[16.94,4.62,projection]], 0x483f38)
  for (let i = -2; i <= 2; i++) {
    const x = 24.5 + i * 1.46
    box(x - 0.09, 4.6, -0.89, x + 0.09, 4.63, -0.71, 0xffecc3)
  }
  box(l, -1.35, inlay, r, 0.29, 0.92, coping)
  box(l, -0.04, 0.92, r, 0.145, 1.29, shadow)
  box(l, 0.29, inlay - 0.16, r, 4.63, inlay, 0x213341, 9.375)
  for (const y of [0.32, 2.77, 4.48]) box(l, y, inlay, r, y + 0.095, inlay + 0.15, bronze)
  // Full-height bronze posts separate the doors and the high transom glazing.
  for (const x of [l + 0.09, 22.1, 26.9, r - 0.09]) {
    box(x - 0.085, 0.29, inlay, x + 0.085, 4.63, inlay + 0.2, bronze)
    box(x - 0.022, 0.29, inlay + 0.2, x + 0.022, 4.63, inlay + 0.22, pale)
  }
  for (const [a, b, count] of [[l, 22.1, 3], [22.1, 26.9, 4], [26.9, r, 3]]) {
    const pitch = (b - a) / count
    for (let i = 0; i < count; i++) {
      const x = a + i * pitch
      if (i) box(x - 0.045, 0.29, inlay, x + 0.045, 4.48, inlay + 0.11, bronze)
      box(x, 1.41, inlay, x + pitch, 1.47, inlay + 0.14, bronze)
    }
  }
  box(24.23, 0.29, inlay, 24.77, 2.77, inlay + 0.16, bronze)
}

// Each bay has a recessed dark pane, a pale sill and a shallow reeded spandrel.
function bay({ face }, x, h, z, top, fluted) {
  const l = x - 0.62, r = x + 0.62, y = h - 0.92, t = h + 0.92
  const panel = (a, b, c, d, front, color, kind) =>
    face([[a,b,front],[c,b,front],[c,d,front],[a,d,front]], color, kind)
  panel(l, y, r, t, z + 0.018, glass, 9.375)
  for (const a of [l, r])
    face([[a,y,z],[a,t,z],[a,t,z+0.16],[a,y,z+0.16]], shadow)
  face([[l,y,z],[r,y,z],[r,y,z+0.19],[l,y,z+0.19]], pale)
  face([[l,t,z],[r,t,z],[r,t,z+0.16],[l,t,z+0.16]], shadow)
  panel(l, y - 0.085, r, y, z + 0.19, pale)
  panel(l, t - 0.12, r, t, z + 0.05, shadow)
  if (!top) {
    panel(l, t, r, h + 2.43, z + 0.12, fluted ? 0xc6b38e : limestone)
    if (fluted) for (let i = 1; i <= 4; i++) {
      const a = l + 0.248 * i
      panel(a, t, a + 0.045, h + 2.43, z + 0.14, pale)
    }
  }
}

export function draw(batch, spec) {
  const f = rowFrame(batch, ...spec.ring.slice(0, 2), -0.68)
  const { box, length: w } = f
  envelope(f, spec.ring)
  entry(f)
  const height = (j) => 8.04 + Math.min(j, 6) * 3.46 + Math.max(0, j - 6) * 3.39
  function row(l, r, z, start, count, spacing, low, high) {
    const fluted = count === 7
    const sill = height(low) - 1.01
    box(l, sill - 0.11, z, r, sill, z + 0.23, pale)
    for (let i = 0; i < count; i++) {
      const x = start + i * spacing
      const edge = i === 0 ? l : x - spacing + 0.62
      box(edge, sill, z, x - 0.62, 9.03 + high * 3.44, z + 0.16, limestone)
      for (let j = low; j <= high; j++) bay(f, x, height(j), z, j === high, fluted)
    }
    box(start + (count - 1) * spacing + 0.62, sill, z, r, 9.03 + high * 3.44, z + 0.16, limestone)
  }
  row(0, left, 0, 2.75, 5, 2.72, 0, 13)
  row(right, w, 0, 35.36, 5, 2.72, 0, 13)
  row(left, right, projection, 17.72, 7, 2.29, 0, 17)
  row(4.35, left, -4.35, 7.55, 3, 2.72, 14, 17)
  row(right, w - 4.35, -4.35, 35.62, 3, 2.72, 14, 17)
}
