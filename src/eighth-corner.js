import { TILE } from './geo.js'
import { rowFrame } from './row-frame.js'

// 76 Eighth Avenue, see surveys/eighth-corner.json. From 252 W 14th's
// street corner [318,-6274] to the return of 122 Greenwich [303,-6247].
const unit = TILE / 4096,
  span = Math.hypot(15, 27),
  width = 80 * 0.3048,
  depth = span * unit,
  terrace = 60 * 0.3048,
  setback = 12 * 0.3048,
  iron = 0x1e242c,
  rim = 0x505860

// x west along 14th, z south along Eighth. rowFrame takes grid coordinates.
function plan(x, z) {
  return [318 - (27 * x + 15 * z) / (span * unit), -6274 + (27 * z - 15 * x) / (span * unit)]
}

function pane({ face }, x, y, w, h, d, color, kind = 0) {
  face(
    [
      [x, y, d],
      [x + w, y, d],
      [x + w, y + h, d],
      [x, y + h, d],
    ],
    color,
    kind,
  )
}

function brace({ face }, x, y, end, top, d, half, color) {
  face(
    [
      [x - half, y, d],
      [x + half, y, d],
      [end + half, top, d],
      [end - half, top, d],
    ],
    color,
  )
}

// The double-height lobby replaces two bays at the east end of the long wall.
function lobby(f, w) {
  const c = w / 2
  pane(f, 0.18, 0, w - 0.36, 6.96, 0.026, 0x433d37, 9.375)
  for (let i = 1; i < 6; i++) pane(f, (w * i) / 6, 0, 0.04, 6.96, 0.05, iron)
  for (const s of [-1, 1]) {
    const x = c + s * (c - 0.39)
    brace(f, x, 0, c, 3.68, 0.1, 0.16, 0x393c40)
    brace(f, c, 3.68, x, 6.95, 0.1, 0.16, 0x393c40)
    pane(f, c + s * 0.11, 0.49, 0.046, 1.19, 0.08, 0xb59873)
  }
  for (const y of [0, 2.47]) pane(f, c - 1.13, y, 2.26, 0.1, 0.075, 0xc1b8af)
  f.box(0.19, 3.52, 0, w - 0.19, 3.9, 0.16, iron)
  // Projecting glass canopy on a dark spine with three transverse ribs.
  f.box(c - 0.17, 3.55, 0.15, c + 0.17, 3.82, 2.8, iron)
  for (const d of [0.95, 1.85, 2.74]) f.box(c - 1.86, 3.7, d, c + 1.86, 3.85, d + 0.08, iron)
  f.box(c - 1.84, 3.85, 0.15, c + 1.84, 3.89, 2.75, 0x778c9e)
}

function wall(f, bays, upper, north) {
  const step = f.length / bays,
    base = upper ? terrace : 0,
    top = base + terrace
  const entry = !upper && north
  if (entry) lobby(f, 2 * step)
  for (let i = 0; i <= bays; i++) {
    const x = i * step,
      y = entry && i === 1 ? 7.14 : base,
      l = Math.max(0, x - 0.19),
      r = Math.min(f.length, x + 0.19)
    f.box(l, y, 0, r, top, 0.17, iron)
    pane(f, l, y, 0.033, top - y, 0.182, rim)
    if (i === bays) break
    for (let j = entry && i < 2 ? 2 : 0; j < 5; j++) {
      const floor = base + (terrace * j) / 5,
        ground = !upper && !j,
        sill = ground ? 0.65 : 0.22,
        glass = ground ? 0x354549 : upper ? 0x658198 : 0x516878
      pane(f, x + 0.19, floor + sill, step - 0.38, 3.31 - sill, 0.025, glass, 9.375)
      f.box(x + 0.19, floor + 3.34, 0, x + step - 0.19, floor + 3.56, 0.115, 0x3e454e)
      pane(f, x + 0.19, floor + 3.56, step - 0.38, 0.034, 0.123, 0x7a8288)
      if (ground) {
        f.box(x + 0.19, 0, 0, x + step - 0.19, 0.59, 0.08, 0x2a2b2a)
        if (north && i >= 5) {
          const left = i === 5
          const a = x + (left ? 0.75 : 2.7),
            b = x + (left ? 2.91 : 0.54)
          brace(f, a, 0.65, b, 3.3, 0.04, 0.15, 0x848c86)
        }
      }
    }
    // An open steel frame above the roof, not an eleventh floor.
    if (upper) {
      const end = x + step,
        height = top + 3.15
      f.box(x, top, -0.1, x + 0.15, height, 0.12, iron)
      if (i === bays - 1) f.box(end - 0.15, top, -0.1, end, height, 0.12, iron)
      f.box(x, height - 0.2, -0.09, end, height, 0.1, iron)
      const a = x + 0.09,
        b = end - 0.09
      brace(f, i % 2 ? a : b, top, i % 2 ? b : a, height - 0.15, 0, 0.06, iron)
    }
  }
  if (!upper) {
    // Louver over the smaller door on 14th; only the grille is visible on Eighth.
    const middle = north ? 3 * step : 3.5 * step
    f.box(middle - 0.78, north ? 0 : 2.46, 0, middle + 0.78, 3.36, 0.19, iron)
    for (let i = 0; i < 10; i++) pane(f, middle - 0.7, 2.52 + i * 0.08, 1.4, 0.03, 0.2, rim)
    if (north) {
      pane(f, middle - 0.69, 0.08, 1.38, 2.31, 0.21, 0x696e70, 9.375)
      pane(f, middle, 0.08, 0.05, 2.31, 0.22, iron)
    }
    pane(f, 0.43, top, f.length - 0.86, 0.9, -0.44, 0x91a5b3, 9.375)
    pane(f, 0.43, top + 0.9, f.length - 0.86, 0.04, -0.44, 0xd3dae0)
  }
}

export function eighthCorner(m) {
  for (const upper of [false, true]) {
    const inset = upper ? setback : 0,
      corner = plan(width - inset, inset),
      north = rowFrame(m, plan(0, inset), corner, -0.68),
      west = rowFrame(m, corner, plan(width - inset, depth), -0.68),
      top = upper ? 2 * terrace : terrace
    north.box(0, upper ? terrace : -1.32, inset - depth + 0.02, north.length, top, 0, iron)
    wall(north, upper ? 6 : 7, upper, true)
    wall(west, upper ? 3 : 4, upper, false)
    if (upper) {
      north.box(0.2, top, -6.2, 3.8, top + 4.2, -0.42, 0x4a4b4d)
      // Diagonals read through the easternmost stack of windows.
      for (let i = 0; i < 5; i++) {
        const y = terrace + (i * terrace) / 5,
          start = i % 2 ? 3.23 : 0.23,
          end = i % 2 ? 0.23 : 3.23
        brace(north, start, y + 0.22, end, y + 3.31, 0.04, 0.1, 0x364757)
      }
    }
  }
}
