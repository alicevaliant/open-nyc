import earcut from 'earcut'
import { TILE } from './geo.js'
import { rowFrame } from './row-frame.js'

const grade = -0.68
const shoulder = 48 - grade // Shared plane with the taller of the two retained setback rings.
const metal = 0xa6a39d, shadow = 0x2b2a30, graphite = 0x47474b, nickel = 0xc9c7bd

function panel({ face }, x, y, r, h, z, color, kind = 0) {
  face([[x, y, z], [r, y, z], [r, h, z], [x, h, z]], color, kind)
}

// Both street walls use the same vertical controls. Count and end margins differ.
function wall(f, { bays, margin }, { pitch, firstSill, crown }) {
  const w = f.length / (bays + 2 * margin)
  const vent = crown - 7.9
  for (let i = 0; i <= bays; i++) {
    const x = (i + margin) * w
    f.box(x - 0.204, shoulder, 0, x + 0.204, crown - 0.29, 0.11, graphite)
    f.box(x - 0.146, shoulder, 0.105, x + 0.146, crown - 0.29, 0.26, metal)
    panel(f, x - 0.146, shoulder, x - 0.084, crown - 0.29, 0.27, nickel)
    if (i === bays) break
    const a = x + 0.19, b = x + w - 0.19
    for (let j = 0; j < 18; j++) {
      const y = firstSill - j * pitch
      const floor = Math.max(shoulder, y)
      panel(f, a, Math.max(shoulder, y - 0.17), b, y + 1.98, 0.023, shadow)
      panel(f, a + 0.055, floor, b - 0.055, y + 1.83, 0.049, 0x82a5b8, 9.375)
      panel(f, a + 0.055, floor, a + 0.10, y + 1.83, 0.068, 0xb4c8ce)
      panel(f, a, y + 2.02, b, y + pitch - 0.24, 0.024, 0x827f7d)
    }
    // Paired horizontal joints in the blind belt; darker ribbed openings above.
    for (const y of [firstSill + 3.42, firstSill + 6.9]) panel(f, a, y, b, y + 0.105, 0.027, graphite)
    panel(f, a, vent, b, crown - 0.73, 0.026, shadow)
    for (let j = 1; j < 9; j++) {
      const y = vent + j * 0.78
      panel(f, a, y, b, y + 0.072, 0.065, graphite)
    }
  }
  for (const a of [0, f.length - 0.18]) f.box(a, shoulder, 0, a + 0.18, crown - 0.3, 0.16, shadow)
  f.box(0, crown - 0.75, 0, f.length, crown - 0.46, 0.285, shadow)
  f.box(0, crown - 0.46, 0, f.length, crown, 0.32, nickel)
}

function roof(f, ring) {
  const [a, b] = ring, unit = TILE / 4096
  const u = (b[0] - a[0]) * unit / f.length, v = (b[1] - a[1]) * unit / f.length
  const plan = ring.map(([x, z]) => [
    ((x - a[0]) * u + (z - a[1]) * v) * unit,
    ((x - a[0]) * v - (z - a[1]) * u) * unit,
  ])
  function deck(outline, y) {
    const ix = earcut(outline.flat())
    const pt = i => [outline[i][0], y, -outline[i][1]]
    for (let j = 0; j < ix.length; j += 3) f.face(ix.slice(j, j + 3).map(pt), 0x737278, 5)
  }
  // Lower laser returns at the southwest corner. Step boundaries are approximate.
  const low = [plan[0], [14, 0], [14, 18], [18 * plan[7][0] / plan[7][1], 18]]
  deck(low, 115.51)
  deck([...low.slice(1).reverse(), ...plan.slice(1)], 118.8)
  for (let j = 1; j <= 2; j++) {
    const [x, d] = low[j], [r, t] = low[j + 1]
    f.face([[x, 115.51, -d], [r, 115.51, -t], [r, 118.8, -t], [x, 118.8, -d]], graphite)
  }
  f.box(17, 118.8, -17.7, 36, 122.21, -8.5, 0x88878a, 5)
  f.box(6.5, 115.51, -13.5, 12, 124.05, -5, 0x76777a, 5)
  f.box(19, 118.8, -8.2, 33, 123.79, -4.2, 0x969495, 5)
}

export function draw(batch, { ring, fit }) {
  const walls = ring.map((p, i) => rowFrame(batch, p, ring[(i + 1) % ring.length], grade))
  for (const [i, f] of walls.entries()) {
    const street = i === 0 || i === 7
    const y = street || i === 1 ? shoulder : -1.32
    panel(f, 0, y, f.length, fit.crown, 0, street ? 0x706d6b : 0x646266)
    if (!street) {
      for (let j = 0; j < 17; j++) {
        const h = fit.firstSill - j * fit.pitch
        panel(f, 0, h, f.length, h + 0.22, 0.04, graphite)
      }
      panel(f, 0, fit.crown - 0.45, f.length, fit.crown, 0.06, metal)
    }
  }
  wall(walls[0], fit.beaver, fit)
  wall(walls[7], fit.broad, fit)
  roof(walls[0], ring)
}
