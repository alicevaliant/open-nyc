import earcut from 'earcut'
import { rowFrame } from '../../row-frame.js'
import { panel } from '../../kit/panel.js'
import { rakeBands } from '../../kit/rake.js'
import { frontPlan } from '../../kit/plan.js'

const stone = 0xead7b4, pale = 0xffecc8, relief = 0xd1b891, shade = 0x9c8263
const bronze = 0x473626, gold = 0xbc9256, dark = 0x2f2622, pane = 0x364049

function mass(f, ring, fit) {
  const local = frontPlan(ring)
  const at = (i, j, d) => {
    const [x, z] = local[i], [X, Z] = local[j]
    return [x + (X - x) * (-d - z) / (Z - z), -d]
  }
  const [front, rear] = fit.depths
  const l = at(0, 6, front), r = at(1, 2, front), L = at(0, 6, rear), R = at(3, 4, rear)
  const [low, mid, high, crown] = fit.heights
  function plate(points, h, base) {
    const top = points.map(([x, z]) => [x, h, z])
    const tris = earcut(points.flat())
    for (let i = 0; i < tris.length; i += 3) {
      f.face(tris.slice(i, i + 3).map(j => top[j]), 0x887f77, 5)
    }
    for (let i = 0; i < points.length; i++) {
      // Vertical steps belong to the front of each successive plate.
      if (i === 0 && base == null) continue
      if (i === points.length - 2 && h !== high) continue
      const [x, z] = points[i], j = (i + 1) % points.length, [X, Z] = points[j]
      const bottom = i === 0 ? base : -0.5
      f.face([[x, bottom, z], [X, bottom, Z], top[j], top[i]], i === 0 ? 0xa38f7e : 0xab9181)
    }
  }
  plate([local[0], local[1], r, l], low, null)
  plate([l, r, local[2], local[3], R, L], mid, low)
  plate([L, R, ...local.slice(4)], high, mid)
  f.box(6.6, high, -28.5, 15.4, crown, -23.7, 0x90867d)
}

// Narrow alternating facets describe flutes; the same profile helper turns the lamp glass.
function turned(f, x, z, bands, sides, tint, { flutes = false, kind = 0 } = {}) {
  function point(i, [y, r]) {
    const t = 2 * Math.PI * i / sides, radius = flutes && i % 2 ? r - 0.045 : r
    return [x + radius * Math.cos(t), y, z + radius * Math.sin(t)]
  }
  if (kind === 9) {
    const base = [x, bands[0][0], z]
    for (let i = 0; i < sides; i++) {
      f.face([base, point(i, bands[0]), point(i + 1, bands[0])], tint, kind)
    }
  }
  for (let j = 1; j < bands.length; j++) {
    for (let i = 0; i < sides; i++) {
      f.face([point(i, bands[j - 1]), point(i + 1, bands[j - 1]), point(i + 1, bands[j]), point(i, bands[j])], tint, kind, flutes && i % 2 ? 0.78 : 1)
    }
  }
}

function leaf(f, x, y, z, size, lean) {
  const bottom = [x, y, z], tip = [x + lean, y + size, z + 0.055]
  const center = [x + lean * 0.47, y + size * 0.6, z + 0.15]
  for (const sign of [-1, 1]) {
    const edge = [center[0] + sign * size * 0.38, center[1], z + 0.025]
    f.face([bottom, edge, center], sign < 0 ? shade : relief)
    f.face([center, edge, tip], sign < 0 ? stone : pale)
  }
}

function column(f, x, flat) {
  const { box } = f
  box(x - 0.51, 0, 0, x + 0.51, 1.05, 0.74, relief)
  box(x - 0.55, 0.93, 0, x + 0.55, 1.07, 0.81, pale)
  if (flat) box(x - 0.39, 1.07, 0, x + 0.39, 8.01, 0.33, stone)
  else {
    turned(f, x, 0.41, [[1.07, 0.44], [1.14, 0.5], [1.23, 0.4]], 16, pale)
    turned(f, x, 0.41, [[1.23, 0.405], [7.89, 0.355]], 48, pale, { flutes: true })
  }
  const z = flat ? 0.39 : 0.86
  box(x - 0.41, 7.84, 0, x + 0.41, 7.96, z + 0.02, pale)
  box(x - 0.45, 7.96, 0, x + 0.45, 8.82, z - 0.07, shade)
  for (const row of [0, 1]) {
    for (let i = -2; i <= 2; i++) {
      leaf(f, x + i * 0.17, 7.98 + 0.39 * row, z - 0.06, 0.44, i * 0.089)
    }
  }
  box(x - 0.57, 8.8, 0, x + 0.57, 8.92, z + 0.11, pale)
}

function fan(f, x) {
  const point = (t, r, z) => [x + Math.cos(t) * r, 4.94 + Math.sin(t) * r, z]
  for (let i = 0; i < 16; i++) {
    const a = i * Math.PI / 16, b = (i + 1) * Math.PI / 16
    f.face([point(a, 0, 0.043), point(a, 0.71, 0.043), point(b, 0.71, 0.043)], i % 2 ? stone : relief)
    f.face([point(a, 0.71, 0.07), point(a, 0.79, 0.07), point(b, 0.79, 0.07), point(b, 0.71, 0.07)], shade)
    if (i > 1 && i < 14) {
      const [u, y, z] = point(a, 0.91, 0.05)
      leaf(f, u, y, z, 0.21, (7.5 - i) * 0.023)
    }
  }
  f.face([[x - 0.11, 5.6, 0.25], [x + 0.11, 5.6, 0.25], [x + 0.2, 6.28, 0.25], [x - 0.2, 6.28, 0.25]], pale)
  f.box(x - 0.14, 5.6, 0, x + 0.14, 6.3, 0.23, relief)
  f.box(x - 1.11, 4.77, 0, x + 1.11, 4.95, 0.35, pale)
}

function apertures(f, centers, door) {
  const bottom = door ? 0 : 7.1, top = door ? 4.04 : 8.31
  const depth = door ? -0.39 : -0.17, half = door ? 0.91 : 0.7
  let start = 0
  for (const x of centers) {
    const l = x - half, r = x + half
    panel(f, start, bottom, l, top, 0, stone)
    start = r
    for (const u of [l, r]) {
      f.face([[u, bottom, depth], [u, top, depth], [u, top, 0], [u, bottom, 0]], shade)
      f.box(u - 0.063, bottom, -0.02, u + 0.063, top + 0.11, 0.13, pale)
    }
    for (const h of [bottom, top]) {
      f.face([[l, h, depth], [r, h, depth], [r, h, 0], [l, h, 0]], shade)
      f.box(l - 0.07, h - 0.062, -0.02, r + 0.07, h + 0.061, 0.13, relief)
    }
    panel(f, l, bottom, r, top, depth, door ? bronze : dark)
    for (const sign of [-1, 1]) {
      const c = x + sign * half / 2, w = half * 0.4
      panel(f, c - w, door ? 0.75 : 7.16, c + w, door ? 2.51 : 8.24, depth + 0.023, pane, 9.375)
      if (door) {
        panel(f, c - w, 2.76, c + w, 3.99, depth + 0.024, pane, 9.375)
        f.box(c - sign * 0.29 - 0.033, 1.07, depth, c - sign * 0.29 + 0.033, 1.61, depth + 0.16, gold)
      } else {
        panel(f, c - w, 7.59, c + w, 7.64, depth + 0.05, bronze)
        panel(f, c - 0.02, 7.16, c + 0.02, 8.24, depth + 0.051, bronze)
      }
    }
    f.box(x - 0.063, bottom, depth, x + 0.063, top, -0.05, door ? gold : stone)
    if (door) fan(f, x)
  }
  panel(f, start, bottom, f.length, top, 0, stone)
}

// The three sides of the hanging fringe have a visible inside edge
// when looking back out from the entrance. The head beds into the frame.
function pendant({ face }, a, b, dx, dz) {
  const front = [[a[0], 4.13, a[1]], [(a[0] + b[0]) / 2, 3.79, (a[1] + b[1]) / 2], [b[0], 4.13, b[1]]]
  const back = front.map(([x, h, z]) => [x + dx, h, z + dz])
  face(front, dark)
  face(back, dark, 0, 0.8)
  for (let i = 0; i < 2; i++) face([front[i], back[i], back[i + 1], front[i + 1]], bronze, 0, 0.72)
}

function canopy(f) {
  const { box, face } = f
  const start = 5.16, span = 3.78, end = start + span * 3
  box(start, 4.15, 0, end, 4.42, 4.07, bronze)
  box(start, 4.12, 4.04, end, 4.19, 4.14, gold)
  for (const x of [start, end]) {
    box(x - 0.04, 4.16, 0, x + 0.04, 4.9, 4.07, bronze)
    box(x - 0.06, 4.9, 0, x + 0.06, 4.96, 4.07, gold)
    for (let i = 0; i < 20; i++) {
      const z = i * 0.2
      pendant(f, [x, z], [x, z + 0.2], x === start ? 0.04 : -0.04, 0)
    }
  }
  for (let j = 0; j < 4; j++) {
    const x = start + j * span
    box(x - 0.062, 3.93, 4, x + 0.062, 5.02, 4.22, gold)
    box(x - 0.08, 4.08, 0, x + 0.08, 4.16, 4.1, dark)
    face([[x - 0.03, 4.55, 4.06], [x + 0.03, 4.55, 4.06], [x + 0.03, 6.22, 0], [x - 0.03, 6.22, 0]], bronze)
    turned(f, x, 4.14, [[3.48, 0.01], [3.54, 0.15], [3.7, 0.22], [3.87, 0.15], [3.93, 0.02]], 10, 0xffefcc, { kind: 9 })
    if (j === 3) break
    for (let i = 0; i < 18; i++) {
      const u = x + i * span / 18, v = u + span / 18
      const height = k => 4.91 + 0.31 * Math.sin(Math.PI * k / 18) ** 2
      const a = height(i), b = height(i + 1)
      face([[u, 4.39, 4.06], [v, 4.39, 4.06], [v, b, 4.06], [u, a, 4.06]], bronze)
      face([[u, 4.39, 3.96], [u, a + 0.06, 3.96], [v, b + 0.06, 3.96], [v, 4.39, 3.96]], bronze, 0, 0.78)
      rakeBands(f, [u, a], [v, b], [[0, 0.06, 4.08, gold]], { back: 3.96 })
      face([[u, a, 4.06], [v, b, 4.06], [v, b, 4.08], [u, a, 4.08]], bronze)
      pendant(f, [u, 4.08], [v, 4.08], 0, -0.04)
      panel(f, u + 0.063, a - 0.1, v - 0.063, a - 0.03, 4.071, gold)
    }
  }
}

function parapet(f) {
  const { length, box } = f
  const cuts = [0.85, 5.68, 9.10, 12.54, 15.97, 20.89]
  for (const [bottom, top, depth, color] of [
    [6.47, 6.62, 0.16, shade], [6.62, 6.74, 0.22, pale], [8.91, 9.08, 0.58, pale],
    [9.08, 9.22, 0.4, relief], [10.01, 10.13, 0.42, shade], [10.33, 10.51, 0.83, pale],
    [10.51, 10.65, 0.42, relief], [10.85, 10.96, 0.19, pale], [11.92, 12.06, 0.18, pale],
    [12.91, 13.02, 0.23, relief], [13.02, 13.14, 0.31, pale],
  ]) box(0, bottom, -0.04, length, top, depth, color)
  box(5.15, 9.22, 0, 16.55, 10.01, 0.32, stone)
  for (let x = 0.15; x < length; x += 0.33) box(x - 0.08, 10.09, 0, x + 0.08, 10.33, 0.7, relief)
  for (let i = 1; i < cuts.length; i++) {
    const l = cuts[i - 1] + 0.36, r = cuts[i] - 0.36
    panel(f, l, 10.96, r, 11.92, 0.015, shade)
    const n = i === 1 || i === 5 ? 11 : 7
    for (let j = 0; j < n; j++) {
      const x = l + (j + 0.5) * (r - l) / n
      turned(f, x, 0.16, [[10.96, 0.07], [11.22, 0.153], [11.47, 0.066], [11.78, 0.065], [11.92, 0.13]], 7, pale)
    }
  }
}

export function draw(batch, { ring, fit }) {
  const f = rowFrame(batch, ring[0], ring[1], -0.68)
  mass(f, ring, fit)
  for (const [b, t] of [[-0.5, 0], [4.04, 7.1], [8.31, fit.heights[0]]]) panel(f, 0, b, f.length, t, 0, stone)
  apertures(f, fit.doors, true)
  apertures(f, fit.pairs, false)
  for (const x of fit.columns) column(f, x, false)
  for (const x of [0.75, f.length - 0.75]) column(f, x, true)
  for (const x of [3.16, 18.46]) {
    panel(f, x - 0.84, 7.05, x + 0.84, 8.29, 0.011, relief)
    panel(f, x - 0.78, 7.12, x + 0.78, 8.25, 0.027, stone)
    f.box(x - 0.95, 8.29, 0, x + 0.95, 8.41, 0.16, pale)
    for (let i = -4; i <= 4; i++) leaf(f, x + i * 0.13, 6.92 + 0.011 * i * i, 0.04, 0.13, 0.014 * i)
  }
  batch.overhang(() => canopy(f))
  parapet(f)
}
