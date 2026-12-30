import { Batch } from './batch.js'

// Square fits to water features 6977221782 and 6977221812 in OFM 14-4823-6160.
// Coordinates © OpenStreetMap contributors (ODbL). Plaza, terrain and walking
// share the cutouts; the bronze caps overlap their edges on both sides.
export const poolCenters = [
  [-782.08, 202.2],
  [-774.05, 325.64],
]
export const poolHalf = 27.1
const angle = (29.25 * Math.PI) / 180
export const poolCos = Math.cos(angle)
export const poolSin = Math.sin(angle)

export function inPool(x, z, half = poolHalf) {
  for (const [cx, cz] of poolCenters) {
    const dx = x - cx,
      dz = z - cz
    if (Math.abs(dx * poolCos + dz * poolSin) < half && Math.abs(dz * poolCos - dx * poolSin) < half)
      return true
  }
  return false
}

// Nominal 30 and 20 foot falls, 76 bronze panels per pool (9/11 Memorial
// institutional backgrounder). Approximate 173 foot active weir per side
// (Delta Fountains), and ~12 m centre opening from NYC OTI 2024 orthos.
// Profiles, colours, lighting and grouped streams are illustrative.
const grade = -0.715
const basin = -9.144
const bottom = basin - 6.096

// Each side has its own frame: t runs along the rim, r is the distance
// from the pool axis. End each band on the corner mitres (t = ±r).
function side(batch, [x, z], c, s, seed) {
  function vertex(t, r, h, color, kind = 0) {
    return batch.vertex(x + t * c - r * s, grade + h, z + t * s + r * c, color, 1, kind)
  }
  function band(r0, h0, r1, h1, from, to = from) {
    batch.quad(
      vertex(-r0, r0, h0, from),
      vertex(r0, r0, h0, from),
      vertex(r1, r1, h1, to),
      vertex(-r1, r1, h1, to),
    )
  }

  // Granite foot, undercut and folded front edge of the sloped bronze panels.
  band(27.75, -0.08, 27.75, 0.65, 0x202323, 0x444341)
  band(27.75, 0.65, 27.9, 0.76, 0x191b1b)
  band(27.9, 0.76, 27.9, 0.85, 0x413932, 0x67584a)
  band(27.9, 0.85, 27.88, 0.87, 0xa39275)
  band(27.08, 1.07, 27.05, 1.04, 0xa49379)
  band(27.05, 1.04, 27.05, 0.12, 0x453c36, 0x191c1d)
  band(27.05, 0.12, 27, 0, 0x171c1c)

  // Warm, backlit hairline incisions only. No lettering or correspondence
  // to individuals. Use fractional positions across each mitred course.
  function plate(t, d, color, kind = 0, lift = 0) {
    const r = 27.88 - d * 0.8
    return vertex((2 * t - 1) * r, r, 0.87 + d * 0.2 + lift, color, kind)
  }
  const edge = (t, d) => plate(t, d, 0x151619, 0, 0.003)
  const cut = (t, d) => plate(t, d, 0x917755, 9, 0.003)
  for (let i = 0; i < 19; i++) {
    const a = i / 19,
      b = (i + 1) / 19
    const bronze = [0x554e44, 0x585047, 0x504a41][i % 3]
    batch.quad(plate(a, 0, 0x766857), plate(b, 0, 0x766857), plate(b, 1, bronze), plate(a, 1, bronze))
    if (i > 0) batch.quad(edge(a, 0), edge(a + 0.0003, 0), edge(a + 0.0003, 1), edge(a, 1))
    for (let row = 0; row < 5; row++) {
      const d = 0.15 + row * 0.175
      for (let k = 0; k < 4; k++) {
        const t = a + (k + 0.5) / 76 + Math.sin(7 * row + i + seed) * 0.001
        const w = 0.003 + Math.sin(k * 9 + i * 3 + row) * 0.0015
        batch.quad(cut(t - w, d), cut(t + w, d), cut(t + w, d + 0.007), cut(t - w, d + 0.013))
      }
    }
  }

  // Thin shelf of water, steel comb, then the darker wet granite behind
  // the free fall. The ledge projects a little in front of the stone.
  band(27, 0, 26.43, 0, 0x243436, 0x687d7d)
  band(26.43, 0, 26.38, -0.06, 0xb8c3bd, 0x879c9c)
  band(26.38, -0.06, 26.38, basin, 0x405156, 0x506266)
  band(26.38, basin, 25.96, basin, 0x607374, 0xb4c8c4)
  band(25.96, basin, 25.28, basin, 0xabbcb9, 0x627b80)
  band(25.28, basin, 23, basin, 0x627b80, 0x354f56)
  band(23, basin, 10, basin, 0x354f56, 0x22373e)
  band(10, basin, 6.15, basin, 0x22373e, 0x192d32)

  // A bundle per strip rather than modelling thousands of weir fingers.
  // Widen as the strands descend; light the last stretch from below.
  // Jitter the shared cell boundaries to break up distant moiré without
  // crossing adjacent streams. Keep the endpoints just short of the corners.
  function boundary(i) {
    return (i * 51.7) / 184 - 25.85 + Math.sin((i + seed) * (i + 13)) * 0.068
  }
  for (let i = 0; i < 184; i++) {
    const left = boundary(i),
      right = boundary(i + 1)
    const t = (left + right) / 2,
      half = (right - left) / 2
    const wave = Math.sin(i * 4.3 + seed),
      drift = Math.cos(i * 1.77 + seed)
    const w = half * (0.48 + wave * 0.14)
    const h = basin + 2.6 + drift * 0.9
    const streak = [0x97abad, 0xb4c5c2, 0x91a3a7, 0x85999f][i % 4]
    batch.quad(
      vertex(t - w, 26.38, -0.06, streak),
      vertex(t + w, 26.38, -0.06, streak),
      vertex(t + 0.7 * half, 26.1, h, 0x5a7377),
      vertex(t - 0.7 * half, 26.1, h, 0x475c62),
    )
    batch.quad(
      vertex(t - 0.7 * half, 26.1, h, 0x37484d, 9),
      vertex(t + 0.7 * half, 26.1, h, 0x44565c, 9),
      vertex(t + 0.94 * half, 25.96, basin, 0xb5c5c1, 9),
      vertex(t - 0.94 * half, 25.96, basin, 0x9badab, 9),
    )
    const reach = 25.58 + wave * 0.2 + drift * 0.12
    if (Math.abs(t) < reach - half)
      batch.quad(
        vertex(t - 0.94 * half, 25.96, basin, 0xb5c5c1, 9),
        vertex(t + 0.94 * half, 25.96, basin, 0xd1d9cd, 9),
        vertex(t + w, reach, basin + 0.04, 0x758989, 9),
        vertex(t - w, reach, basin + 0.04, 0x738489, 9),
      )
  }

  // Fine glints close to the splash line; leave the centre still.
  const glint = (t, r) => vertex(t, r, basin + 0.025, 0x768d91)
  for (let i = 0; i < 60; i++) {
    const t = (i % 20) * 2 - 19 + 0.32 * Math.sin(i + seed)
    const r = 24.72 - 1.56 * Math.floor(i / 20) + 0.36 * Math.cos(2.1 * i + seed)
    const w = 0.4 + 0.25 * Math.sin(i * 0.7 + seed)
    batch.quad(glint(t - w, r), glint(t, r + 0.046), glint(t + w, r), glint(t, r - 0.04))
  }

  // Dark return: roll over a second square edge and lose the water in shadow.
  band(6.15, basin, 6.06, basin - 0.07, 0x496063, 0x283e45)
  band(6.06, basin - 0.07, 5.94, bottom, 0x243539, 0x04080b)
  for (let i = 0; i < 56; i++) {
    const t = -5.8 + ((i + 0.5) * 11.6) / 56 + 0.035 * Math.sin(i * i + seed)
    const w = 0.044 + 0.02 * Math.sin(i * 2.4 + seed)
    batch.quad(
      vertex(t - w, 6.06, basin - 0.07, 0x4e6569),
      vertex(t + w, 6.06, basin - 0.07, 0x33484b),
      vertex(t + 0.065, 5.82, bottom, 0x04080b),
      vertex(t - 0.065, 5.82, bottom, 0x04080b),
    )
  }
  return vertex(5.94, 5.94, bottom, 0x04080b)
}

export function memorial() {
  const batch = new Batch()
  for (const center of poolCenters) {
    const floor = []
    let c = poolCos,
      s = poolSin
    for (let i = 0; i < 4; i++) {
      floor.push(side(batch, center, c, s, i + center[1]))
      ;[c, s] = [-s, c]
    }
    batch.quad(...floor)
  }
  return batch.pack()
}
