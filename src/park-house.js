import { Batch } from './tiles.js'
import { rad } from './geo.js'

// Washington Square Park House, OSM BIN tag 1088398. Arcs fitted to way 248166302
// © OpenStreetMap contributors, ODbL. Bay and material studies from BKSK's
// site diagram and photographs: https://bkskarch.com/work/washington-square-park-house/
// u follows the arcade from the west end to the office. d runs from the
// colonnade to the dog run; the two arcs taper together at both ends.
const c = Math.cos(41.5 * rad),
  s = Math.sin(41.5 * rad),
  grade = -0.845
const black = 0x292d31,
  steel = 0x44464a,
  ash = 0xa69988,
  wood = 0xc58c57,
  cedar = 0xdeb57c

function plan(u, d) {
  const t = (u - 14) / 14,
    k = d / 8.5
  const x = -0.4 + 14.2 * t - k * (0.36 + 2.34 * t),
    z = -8.55 + 5.16 * t * t + k * (8.55 - 3.93 * t * t)
  return [469.38 + x * c - z * s, -1867.63 + x * s + z * c]
}

function ring(a, b, front, back) {
  return [plan(a, front), plan(b, front), plan(b, back), plan(a, back)]
}

// Double piers in the middle frame the restroom doors.
const piers = []
for (let u = 0; u <= 28; u += 2) {
  if (u >= 10 && u <= 18) {
    for (const shift of [-0.24, 0.24]) piers.push([u + shift, 0.38])
  } else piers.push([u, 0.78])
}

function contains(points, x, z) {
  for (let i = 0; i < 4; i++) {
    const [a, b] = points[i],
      [p, q] = points[(i + 1) % 4]
    if ((p - a) * (z - b) < (q - b) * (x - a)) return false
  }
  return true
}

const arcade = Array.from({ length: 14 }, (_, i) => ring(2 * i, 2 * i + 2, -1.8, 2.1))
for (let i = 0; i < 28; i += 2) arcade.push(ring(i, i + 2, 8.9, 10.4))
arcade.push(ring(-1.9, -0.48, -1.8, 10.4), ring(28.48, 29.9, -1.8, 10.4))
const columns = piers.map(([u, w]) => ring(u - w / 2 - 0.1, u + w / 2 + 0.1, -0.38, 0.45))

// The tile sampler returns the trellis height. Let walkers pass below it.
export function parkHouseContains(x, z) {
  if (Math.abs(x - 472) > 17 || Math.abs(z + 1870) > 17) return false
  return arcade.some((r) => contains(r, x, z)) && !columns.some((r) => contains(r, x, z))
}

export function parkHouse() {
  const m = new Batch()
  function face(r, h, color, light) {
    m.quad(...r.map(([x, z]) => m.vertex(x, h + grade, z, color, light)))
  }
  function panel([x, z], [p, q], lo, hi, color, light = 1) {
    m.quad(
      m.vertex(x, lo + grade, z, color, light * 0.91),
      m.vertex(p, lo + grade, q, color, light * 0.91),
      m.vertex(p, hi + grade, q, color, light),
      m.vertex(x, hi + grade, z, color, light),
    )
  }
  function box(a, b, front, back, lo, hi, color) {
    const r = ring(a, b, front, back)
    face(r, hi, color, 1.07)
    face(r, lo, color, 0.62)
    for (let i = 0; i < 4; i++) panel(r[i], r[(i + 1) % 4], lo, hi, color, [0.95, 0.8, 1.03, 0.74][i])
  }

  // Striated Champlain Valley granite on large plain plinths. Draw just
  // the four vertical faces of each course, not independent solid boxes.
  const stone = [0xc1b6a7, 0xbcb6a4, 0xd0c3b0, 0xb5b0a5, 0xc7bab1, 0xafac9d, 0xd1cabc]
  function pier(u, w, front, back) {
    const r = ring(u - w / 2, u + w / 2, front, back)
    for (let i = 0; i < 4; i++) {
      const a = r[i],
        b = r[(i + 1) % 4],
        light = [0.97, 0.81, 1, 0.73][i]
      panel(a, b, -0.3, 0.52, ash, light)
      for (let j = 0; j < 26; j++) {
        const tint = stone[(j * 5 + i + Math.round(u * 2) + (j % 4)) % stone.length]
        panel(a, b, 0.52 + 0.12 * j, 0.64 + 0.12 * j, tint, light)
      }
    }
  }
  for (const [u, w] of piers) pier(u, w, -0.25, 0.32)

  // Floor-to-ceiling steel sash. The office at the east end is clear;
  // the restroom bays have opal glass and dark lower kick panels.
  function sash(point, office, door = false) {
    const top = office ? 0x91b9c8 : 0x99bbb1,
      middle = office ? 0x567987 : 0x79a399,
      base = office ? 0x405c64 : 0x688c83
    const rows = [
      [-0.3, ash],
      [0.08, black],
      [0.14, steel],
      [0.98, black],
      [1.04, base],
      [1.88, black],
      [1.93, middle],
      [2.76, black],
      [2.82, top],
      [3.55, black],
    ]
    for (let i = 0; i < rows.length; i++) {
      const [lo, color] = rows[i]
      panel(point(0), point(1), lo, rows[i + 1]?.[0] ?? 3.65, color)
    }
    if (!door) return
    // Lever and brushed metal threshold, louvres in the foot of the door.
    panel(point(0, 0.02), point(1, 0.02), 0, 0.05, 0xb6b5aa)
    for (let k = 0; k < 5; k++)
      panel(point(0.1, 0.025), point(0.9, 0.025), 0.18 + k * 0.04, 0.2 + k * 0.04, black)
    panel(point(0.81, 0.04), point(0.89, 0.04), 0.92, 1.17, 0xb9b6a7)
    panel(point(0.66, 0.06), point(0.9, 0.06), 1, 1.045, 0xedeade)
  }

  for (let u = 0; u < 28; u++) {
    const office = u >= 20,
      door = [9, 11, 14, 16, 21].includes(u)
    sash((t, offset = 0) => plan(u + t, 2.2 - offset), office, door)
    sash((t) => plan(u + t, 8.16), office)
    const w = door ? 0.07 : 0.03
    box(u - w, u + w, 2.11, 2.25, -0.1, 3.64, black)
    box(u - 0.028, u + 0.028, 8.13, 8.22, 0, 3.64, black)
    if (door) box(u + 0.95, u + 1.05, 2.09, 2.25, 0, 2.82, black)
  }
  // Vertical brass lettering on the mullions, read from the park side.
  const letters = {
    W: [17, 17, 21, 21, 10],
    O: [14, 17, 17, 17, 14],
    M: [17, 27, 21, 17, 17],
    E: [31, 16, 30, 16, 31],
    N: [17, 25, 21, 19, 17],
  }
  for (const [u, label] of [
    [10, 'WOMEN'],
    [15, 'MEN'],
  ]) {
    box(u - 0.11, u + 0.11, 2, 2.18, 0.99, 2.35, black)
    for (let i = 0; i < label.length; i++) {
      letters[label[i]].forEach((row, j) => {
        const h = 2.13 - 0.16 * i - 0.021 * j
        for (let k = 0; k < 5; k++) {
          if (!(row & (1 << k))) continue
          const a = u + 0.022 * (k - 2.5)
          panel(plan(a, 1.99), plan(a + 0.022, 1.99), h, h + 0.021, 0xf8d58f)
        }
      })
    }
  }
  for (const end of [0, 28]) {
    for (let i = 0; i < 6; i++) {
      const d = 2.2 + (5.96 * i) / 6
      sash((t) => plan(end, d + (5.96 * t) / 6), end === 28)
      box(end - 0.045, end + 0.045, d - 0.04, d + 0.04, 0, 3.64, black)
    }
  }
  for (let u = 0; u <= 28; u += 2) {
    pier(u, 0.76, 7.94, 8.72)
    if (u < 4 || u > 18) continue
    // Dog-run seats cantilever between the piers.
    box(u + 0.34, u + 1.66, 8.17, 8.77, 0.4, 0.47, cedar)
    box(u + 0.4, u + 1.6, 8.24, 8.61, 0.35, 0.4, black)
  }

  for (let u = 0; u < 28; u += 2) {
    const b = u + 2
    // Pavers and inset lights along the sheltered walk.
    face(ring(u, b, -0.25, 2.2), 0, 0xbfb4a4, 0.94)
    face(ring(u + 0.02, b - 0.02, -0.22, 2.18), 0.009, 0xcfc5b3, 0.98)
    face(ring(u + 0.89, u + 1.11, 0.41, 0.62), 0.015, 0x7e7972, 1)
    face(ring(u + 0.94, u + 1.06, 0.45, 0.57), 0.02, 0xffedc0, 1)

    // The glazed porch is distinct from the solid roof over the rooms.
    box(u, b, 2.04, 8.73, 3.64, 4.02, wood)
    box(u, b, -0.31, 0.38, 3.64, 3.97, cedar)
    box(u, b, -0.34, 0.4, 3.97, 4.03, steel)
    box(u, b, 0.38, 2.08, 3.91, 3.96, 0xa4c7c8)
    box(u - 0.065, u + 0.065, 0.32, 2.1, 3.7, 3.9, wood)
    box(u, b, 2.01, 8.78, 4.02, 4.08, 0xa6aaa8)
    // Fascia and rafter tails on both sides of the projecting redwood lattice.
    if (u > 0) {
      box(u - 0.072, u + 0.072, -1.57, 0.35, 4.03, 4.26, wood)
      box(u - 0.072, u + 0.072, 7.9, 9.82, 4.08, 4.26, wood)
    }
    for (let i = 0; i < 6; i++) {
      const d = -1.45 + i * 0.285
      box(u, b, d, d + 0.062, 4.26, 4.46, i % 2 ? cedar : 0xd8a771)
    }
    // Photovoltaic modules inset from the trellises.
    for (let i = 0; i < 3; i++) {
      const d = 2.54 + i * 1.73
      box(u + 0.06, b - 0.06, d, d + 1.66, 4.08, 4.21, 0x62727a)
      for (let j = 0; j < 4; j++) {
        const a = u + 0.09 + j * 0.46
        face(ring(a, a + 0.435, d + 0.04, d + 1.62), 4.22, 0x344961, 1)
      }
    }
  }
  for (const end of [0, 28]) {
    const sign = end === 0 ? -1 : 1
    box(end - 0.38, end + 0.38, 0.32, 8.74, 3.63, 4.01, cedar)
    for (let i = 0; i < 2; i++) {
      const u = end + 1.42 * sign * i
      box(u - 0.074, u + 0.074, -1.57, 9.82, 4.08, 4.26, wood)
    }
    for (let i = 0; i < 26; i++) {
      const d = -1.45 + i * 0.44
      box(end - (sign < 0 ? 1.68 : 0), end + (sign > 0 ? 1.68 : 0), d, d + 0.07, 4.26, 4.46, cedar)
    }
  }
  return m.pack()
}
