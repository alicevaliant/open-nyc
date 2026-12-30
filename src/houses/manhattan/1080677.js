import { rowFrame } from '../../row-frame.js'
import { TILE } from '../../geo.js'

const brick = 0x74594c, stone = 0xc7b6a1, light = 0xeadbc1, shade = 0x624f45
const bronze = 0x514641, pane = 0x638195, roof = 0x77716a

// The block tapers towards West 23rd. Keep the party walls on the map edges.
function mass({ face, box }, ring) {
  const [a, b] = ring, dx = b[0] - a[0], dz = b[1] - a[1]
  const scale = TILE / (4096 * Math.hypot(dx, dz))
  function level(h) {
    return ring.map(([x, z]) => [
      ((x - a[0]) * dx + (z - a[1]) * dz) * scale, h,
      ((z - a[1]) * dx - (x - a[0]) * dz) * scale,
    ])
  }
  const base = level(-1.35), deck = level(45.86)
  face(deck, roof)
  for (let i = 0; i < 4; i++) {
    const j = (i + 1) % 4
    face([base[i], base[j], deck[j], deck[i]], brick, 0, i ? 0.83 : 1)
  }
  for (const [x, d, r, back, h] of [
    [0.3, 4.3, 3.5, 6.9, 50.17], [12.3, 4.2, 14.88, 9, 50.84],
    [13, 9, 14.85, 14, 49.11], [2.3, 19.9, 12.12, 23.53, 50.5],
    [3.32, 20.46, 5.7, 23, 55.96], [7.5, 19.88, 11.3, 23.4, 55.86],
  ]) {
    box(x, 45.85, -back, r, h - 0.14, -d, 0x89776a)
    box(x - 0.03, h - 0.14, -back - 0.03, r + 0.03, h, -d + 0.03, roof)
  }
}

// A segmented molding with a soffit, raised above the adjoining wall.
function bow({ face }, x, y, half, rise, thickness, z, color) {
  const at = (i, off, depth) => {
    const t = i / 10 - 1
    return [x + t * half, y + rise * (1 - t * t) + off, depth]
  }
  for (let i = 0; i < 20; i++) {
    face([at(i, 0, z), at(i + 1, 0, z), at(i + 1, thickness, z), at(i, thickness, z)], color)
    face([at(i, 0, -0.08), at(i + 1, 0, -0.08), at(i + 1, 0, z), at(i, 0, z)], shade)
    if (thickness > 1) {
      face([at(i, 0, -0.08), at(i + 1, 0, -0.08), at(i + 1, thickness, -0.08), at(i, thickness, -0.08)], brick)
      if (i < 9 || i > 10) {
        const l = at(i + 0.5, 0.9, z + 0.04)
        face([[l[0]-0.17,l[1],l[2]], [l[0],l[1]+0.51,l[2]+0.08],
          [l[0]+0.17,l[1],l[2]], [l[0],l[1]-0.48,l[2]+0.04]], stone)
      }
    }
    face([at(i, thickness, z), at(i + 1, thickness, z), at(i + 1, thickness, -0.08), at(i, thickness, -0.08)], stone)
  }
}

export function draw(batch, spec) {
  const f = rowFrame(batch, ...spec.ring.slice(0, 2), -0.68)
  const { face, box, length: w } = f
  const mid = w / 2
  mass(f, spec.ring)
  const panel = (l, b, r, t, d, c, kind) => face([[l,b,d],[r,b,d],[r,t,d],[l,t,d]], c, kind)
  function glazing(x, y, width, h, side = false) {
    const l = x - width / 2, r = x + width / 2
    panel(l - 0.08, y, r + 0.08, y + h, 0.028, shade)
    panel(l, y + 0.06, r, y + h - 0.08, 0.05, pane, 9.375)
    const sash = side ? stone : light
    for (const edge of [l, r]) box(edge - 0.035, y, 0, edge + 0.035, y + h, 0.13, sash)
    box(l, y + h * 0.43, 0.05, r, y + h * 0.43 + 0.07, 0.12, sash)
    box(l - 0.14, y - 0.09, 0, r + 0.14, y + 0.035, 0.29, side ? stone : bronze)
    if (side) for (const a of [l, r]) box(a - 0.075, y - 0.26, 0, a + 0.075, y - 0.09, 0.19, stone)
  }
  // Alternate pale lozenges and crossed foliate forms against the dark fields.
  function relief(x, y, cross) {
    panel(x - 0.735, y - 0.4, x + 0.735, y + 0.4, 0.12, bronze)
    for (const s of [-1, 1]) {
      box(x + s * 0.7 - 0.035, y - 0.4, 0.12, x + s * 0.7 + 0.035, y + 0.4, 0.2, stone)
      for (const t of [-1, 1]) {
        const end = cross ? t * 0.32 : 0
        face([[x,y,0.16],[x + s*0.34,y + t*0.29,0.2],[x + s*0.59,y + end,0.17],
          [x + s*0.32,y + t*0.12,0.22]], stone)
      }
    }
    face([[x-0.21,y,0.23],[x,y-0.24,0.27],[x+0.21,y,0.23],[x,y+0.24,0.27]], light)
  }
  const sides = [1.74, w - 1.61]
  for (const x of [0.24, 3.37, w - 3.37, w - 0.24]) {
    box(x - 0.12, 14.2, 0, x + 0.12, 47.35, 0.23, brick)
    for (const y of [39.6, 47.2]) box(x - 0.18, y, 0, x + 0.18, y + 0.26, 0.32, stone)
  }
  box(mid - 3.92, 14.46, 0, mid + 3.92, 45.37, 0.016, stone)
  for (const [i, y] of [14.72, 18.31, 22.03, 25.69, 29.27, 32.86, 36.4, 40.06, 43.06].entries()) {
    const h = i === 7 ? 1.8 : i === 6 ? 2.06 : 2.25
    for (const x of sides) glazing(x, y + 0.18, 1.36, h - 0.05, true)
    for (let j = -2; j <= 2; j++) {
      const x = mid + j * 1.55
      glazing(x, y, 1.22, h)
      if (i && i !== 7) relief(x, y - 0.62, Math.abs(j) === 1)
    }
    if (i && i !== 7) box(mid - 3.92, y - 1.12, 0, mid + 3.92, y - 1.01, 0.25, bronze)
  }
  for (const x of sides) {
    relief(x, 42.61, false)
    bow(f, x, 45.35, 1.16, 0.92, 0.42, 0.23, stone)
    bow(f, x, 45.91, 1.27, 0.88, 0.13, 0.35, light)
    box(x - 1.61, 45.86, -0.15, x + 1.61, 47.33, 0, brick)
    box(x - 1.61, 47.19, 0, x + 1.61, 47.4, 0.28, stone)
  }
  box(0, 39.75, 0, w, 39.96, 0.36, stone)
  box(mid - 4, 39.22, 0, mid + 4, 39.47, 0.47, light)
  // Five small lunettes sit beneath the fluted segmental crown.
  box(mid - 4.05, 45.31, -0.18, mid + 4.05, 47.9, 0.024, stone)
  for (let j = -2; j <= 2; j++) bow(f, mid + j * 1.55, 45.36, 0.72, 0.44, 0.08, 0.18, shade)
  for (let j = -10; j <= 10; j++) {
    const x = mid + j * 0.366
    box(x - 0.045, 45.91, 0, x + 0.045, 46.93 - 0.009 * j * j, 0.15, light)
  }
  bow(f, mid, 46.15, 4.13, 0.98, 0.25, 0.38, shade)
  bow(f, mid, 46.4, 4.13, 0.98, 2.16, 0.27, brick)
  bow(f, mid, 47.98, 4.13, 0.98, 0.11, 0.39, stone)
  bow(f, mid, 48.56, 4.31, 0.98, 0.18, 0.66, light)
  face([[mid-0.48,48.65,0.3],[mid,48.07,0.65],[mid+0.48,48.65,0.3],[mid,49.37,0.44]], light)
  // Only the upper transoms of the lower storey survive the photographic crop.
  box(0, 8.9, 0, w, 14.47, 0.02, stone)
  for (const x of sides) glazing(x, 11.02, 1.42, 2.49, true)
  for (let j = -1; j <= 1; j++) {
    const x = mid + j * 2.57
    panel(x - 1.09, 10.88, x + 1.09, 12.52, 0.05, pane, 9.375)
    for (const y of [9.25, 12.89]) panel(x - 1.09, y, x + 1.09, y + 0.5, 0.06, pane, 9.375)
    for (const l of [x - 1.12, x + 1.12]) box(l - 0.06, 9, 0, l + 0.06, 13.55, 0.18, stone)
  }
  for (const y of [9.86, 10.57, 13.65, 14.31]) box(0, y, 0, w, y + 0.16, 0.33, light)
}
