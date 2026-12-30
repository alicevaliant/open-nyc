import { TILE } from '../../geo.js'
import { rowFrame } from '../../row-frame.js'
import { panel } from '../../kit/panel.js'
import { archHead } from '../../kit/arches.js'
import { corniceBands } from '../../kit/cornice.js'
import { roofCap } from '../../kit/roofs.js'

const buff = 0xc9a780, terra = 0xae8563, stone = 0xcac5bf, light = 0xe3d9c9
const shade = 0x79675b, frame = 0x352f2f, copper = 0x506060, roof = 0x756f68
const glass = 0x46626b, door = 0x263437

function lightGroup(f, x, width, sill, top, count, color = glass) {
  const l = x - width / 2, r = x + width / 2
  panel(f, l - 0.09, sill - 0.04, r + 0.09, top + 0.13, 0.032, frame)
  panel(f, l, sill, r, top, 0.052, color, 9.375)
  panel(f, l - 0.12, sill - 0.13, r + 0.12, sill, 0.097, shade)
  for (let i = 1; i < count; i++) {
    const a = l + width * i / count
    panel(f, a - 0.074, sill, a + 0.074, top, 0.094, frame)
  }
  for (const a of [l, r]) {
    const b = a + (a === l ? -0.1 : 0.1)
    f.face([[a, sill, 0.052], [a, top, 0.052], [b, top, 0.157], [b, sill, 0.157]], shade)
  }
}

function head(f, x, spring, radius, rise, trim, fanlight = false) {
  archHead(f, { x, spring, radius, rise, segments: radius > 2 ? 14 : 9 }, ({ fan, band }) => {
    fan(0.057, fanlight ? door : glass, 9.375)
    band(0, 0.057, 0.103, 0.158, frame)
    band(0.103, 0.158, 0.251, 0.176, trim)
    band(0.251, 0.176, 0.277, 0.021, shade)
  })
  if (!fanlight) return
  for (let i = 1; i <= 5; i++) {
    const a = i * Math.PI / 6, b = x + radius * Math.cos(a), h = spring + rise * Math.sin(a)
    f.face([[x - 0.062, spring, 0.109], [x + 0.062, spring, 0.109],
      [b + 0.062, h, 0.109], [b - 0.062, h, 0.109]], frame)
  }
}

function portal(f, x) {
  lightGroup(f, x, 2.12, 0, 6.15, 2, door)
  panel(f, x - 1.08, 3.87, x + 1.08, 4.16, 0.111, stone)
  for (const a of [x - 1.33, x + 1.33]) {
    f.box(a - 0.17, 0, -0.03, a + 0.17, 6.77, 0.25, stone)
  }
  corniceBands(f, x - 1.75, x + 1.75, 6.15, [
    [6.44, -0.03, 0.32, light], [7.03, -0.01, 0.25, stone], [7.3, -0.02, 0.48, light],
  ])
  f.face([[x - 1.7, 7.31, 0.37], [x + 1.7, 7.31, 0.37], [x, 8, 0.37]], light)
  for (const [radius, depth, color] of [[1.01, 0.083, shade], [0.88, 0.16, light], [0.55, 0.192, door]]) {
    const p = i => [x + radius * Math.cos(i * Math.PI / 9),
      9.6 + (radius + 0.25) * Math.sin(i * Math.PI / 9), depth]
    for (let i = 0; i < 18; i++) f.face([[x, 9.6, depth], p(i), p(i + 1)], color)
  }
}

function elevation(f, fifth, crown) {
  const w = f.length
  const bays = fifth ? [7.6, 19.9] : [7, 16.75, 26.45]
  const piers = fifth ? [2.85, 14.15, 25.4] : [1.53, 32.95]
  const attic = fifth ? [3, 5.35, 7.64, 10, 13.38, 16.45, 18.72, 21, 23.45]
    : [2.68, 6.28, 8.9, 11.5, 15.77, 18.36, 20.92, 24.94, 27.56, 30.12, 33.44]
  const l = bays[0] - 3.34, r = bays.at(-1) + 3.34
  for (let y = 0.64; y < 11; y += 0.7) panel(f, 0, y, w, y + 0.022, 0.012, 0xaba197)
  if (fifth) for (const x of [2.86, 14.4, 25.5]) portal(f, x)
  for (const x of piers) {
    if (!fifth) {
      lightGroup(f, x, 1.17, 1.2, 4.36, 1)
      lightGroup(f, x, 1.17, 7.28, 10, 1)
    }
    lightGroup(f, x, 1.14, 11.58, 13.55, 1)
    head(f, x, 13.55, 0.57, 0.68, terra)
    for (const [y, top] of [[16.01, 18.58], [20.38, 22.57], [23.74, 26.03],
      [27.52, 29.85], [31.22, 33.29], [35.08, 37.04]]) {
      lightGroup(f, x, fifth && x === piers[1] ? 1.39 : 1.09, y, top, 1)
    }
  }
  for (const x of bays) {
    const radius = fifth ? 2.73 : 2.84
    lightGroup(f, x, radius * 2, 0.13, 4.93, 4, door)
    head(f, x, 4.93, radius, 0.94, light)
    lightGroup(f, x, radius * 2, 7.45, 10.13, 3)
    lightGroup(f, x, radius * 2, 10.38, 11.43, 3, door)
    head(f, x, 11.43, radius, fifth ? 2.98 : 2.77, terra, true)
    for (const t of [-2.25, 0, 2.25]) {
      lightGroup(f, x + t, t === 0 ? 1.66 : 1.18, 15.99, 18.64, 1)
      lightGroup(f, x + t, t === 0 ? 1.66 : 1.18, 35.03, 37.14, 1)
    }
    panel(f, x - 2.86, 20, x + 2.86, 33.7, 0.021, 0x68524a)
    for (const y of [20.36, 23.78, 27.53, 31.12]) lightGroup(f, x, 5.42, y, y + 2.31, 4)
    corniceBands(f, x - 3, x + 3, 26.25, [[26.55, 0, 0.26, terra], [26.82, 0, 0.35, shade]])
  }
  for (const x of attic) {
    lightGroup(f, x, 1.41, 38.59, 42.4, 1)
    panel(f, x - 0.73, 39.68, x + 0.73, 40.3, 0.123, terra)
    panel(f, x - 0.74, 40.24, x + 0.74, 40.39, 0.128, frame)
    head(f, x, 42.4, 0.705, 0.83, terra)
  }
  // Horizontal rustication returns around the avenue corner.
  for (let i = 0; i < 96; i++) {
    const a = fifth ? 0 : w - 1.61, y = 11.49 + i * 0.34
    panel(f, a, y, a + 1.61, y + 0.094, 0.044, terra)
    panel(f, a, y + 0.094, a + 1.61, y + 0.137, 0.046, 0xdfbf98)
  }
  const start = fifth ? -0.34 : 0, end = fifth ? w : w + 0.34
  for (const [y, color] of [[11.08, stone], [15.46, buff], [37.36, terra]]) {
    corniceBands(f, start, end, y, [[y + 0.12, -0.02, 0.23, shade], [y + 0.33, 0, 0.34, color]])
  }
  for (const y of [18.84, 33.92]) {
    corniceBands(f, l, r, y, [[y + 0.25, 0, 0.29, shade], [y + 0.51, 0, 0.48, buff],
      [y + 0.7, 0, 0.59, terra]])
  }
  const cap = [[44.6, -0.31, 0.24, terra], [45.18, -0.35, 0.38, shade],
    [45.62, -0.44, 0.81, copper], [46.09, -0.44, 0.52, frame],
    [46.44, -0.44, 0.92, light], [47.4, -0.44, 0.79, copper], [crown, -0.44, 1.04, copper]]
  corniceBands(f, 0, w, 44.1, cap)
  if (fifth) {
    let bottom = 44.1
    for (const [top, , overhang, color] of cap) {
      f.box(-overhang, bottom, 0, 0, top, overhang, color)
      bottom = top
    }
  }
  for (let x = 0.2; x < w - 0.29; x += 0.61) {
    f.box(x, 45.66, 0.5, x + 0.27, 46.1, 0.84, light)
    panel(f, x, 44.36, x + 0.27, 45.18, 0.4, buff)
  }
}

export function draw(batch, { ring, fit }) {
  const walls = ring.map((a, i) => rowFrame(batch, a, ring[(i + 1) % ring.length], -0.68))
  const front = walls[0], side = walls.at(-1)
  for (const f of walls) {
    panel(f, 0, -0.45, f.length, 11.39, 0, stone)
    panel(f, 0, 11.39, f.length, fit.deck, 0, buff)
  }
  const [a, b] = ring, scale = TILE / 4096
  const u = (b[0] - a[0]) * scale / front.length, v = (b[1] - a[1]) * scale / front.length
  const outline = ring.map(([x, z]) => {
    const dx = (x - a[0]) * scale, dz = (z - a[1]) * scale
    return [dx * u + dz * v, dz * u - dx * v]
  })
  roofCap(front, outline, fit.deck, roof)
  for (const [x, d, right, back, top] of fit.boxes) front.box(x, fit.deck, -back, right, top, -d, roof, 5)
  elevation(front, true, fit.crown)
  elevation(side, false, fit.crown)
}
