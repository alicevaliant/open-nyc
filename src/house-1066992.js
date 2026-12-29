import earcut from 'earcut'
import { TILE } from './geo.js'
import { rowFrame } from './row-frame.js'

const brick = 0xaa8875, cream = 0xe5d5bb, stone = 0xc4ac91, bronze = 0x85684e
const pane = 0x45515a, mortar = 0x8d786d

function panel({ face }, l, b, r, t, z, tint, kind = 0) {
  face([[l, b, z], [r, b, z], [r, t, z], [l, t, z]], tint, kind)
}

// The pale double-hung lights widen in the middle, with fluted dividers.
function sash(f, l, b, r, t, z, count) {
  const { face, box } = f
  const width = r - l, back = z - 0.18
  for (const x of [l, r]) face([[x, b, back], [x, b, z], [x, t, z], [x, t, back]], mortar)
  box(l - 0.055, b - 0.084, back, r + 0.055, b, z + 0.115, cream)
  box(l - 0.035, t, back, r + 0.035, t + 0.096, z + 0.05, bronze)
  const edges = count === 3 ? [0, 0.28, 0.72, 1] : count === 2 ? [0, 0.5, 1] : [0, 1]
  for (let i = 0; i < count; i++) {
    const a = l + edges[i] * width, c = l + edges[i + 1] * width
    panel(f, a, b, c, t, back, pane, 9.375)
    const mid = b + (t - b) * 0.54
    panel(f, a, mid - 0.022, c, mid + 0.022, back + 0.035, cream)
    for (const x of [a, c - 0.048]) panel(f, x, b, x + 0.048, t, back + 0.052, cream)
    if (i) {
      box(a - 0.096, b, back, a + 0.096, t, z + 0.025, cream)
      panel(f, a - 0.026, b, a + 0.026, t, z + 0.045, stone)
    }
  }
}

// Perforate a single wall plane, including the setbacks, before placing the reveals.
function screen(f, l, b, r, t, z, openings, color = brick) {
  const outline = [[l, b], [r, b], [r, t], [l, t]], holes = []
  for (const [x, y, n, w = n === 3 ? 3.03 : 0.86, h = 1.92] of openings) {
    const a = x - w / 2, c = x + w / 2, low = y - h / 2, high = y + h / 2
    holes.push(outline.length)
    outline.push([a, low], [a, high], [c, high], [c, low])
    sash(f, a, low, c, high, z, n)
  }
  const ids = earcut(outline.flat(), holes)
  for (let i = 0; i < ids.length; i += 3) f.face(ids.slice(i, i + 3).map(k => [...outline[k], z]), color)
}

function frieze(f) {
  const { box, length: w } = f
  box(0, 3.18, -0.03, w, 4.18, 0.104, stone)
  for (const y of [3.3, 3.58, 3.86]) box(0, y, 0.08, w, y + 0.052, 0.15, mortar)
  box(0, 4.18, -0.05, w, 4.35, 0.26, cream)
  for (let i = 0; i < 14; i++) {
    const x = (i + 0.5) * w / 14, s = i % 2 ? 0.35 : 0.51
    box(x - s, 3.15, 0.04, x + s, 4.2, 0.17, stone)
    panel(f, x - s * 0.85, 3.28, x + s * 0.85, 4.09, 0.183, mortar)
    panel(f, x - s * 0.7, 3.36, x + s * 0.7, 4.01, 0.2, cream)
    panel(f, x - 0.1, 3.38, x + 0.1, 4, 0.216, stone)
    panel(f, x - s * 0.65, 3.58, x + s * 0.65, 3.81, 0.22, stone)
  }
}

export function draw(batch, { ring, fit }) {
  const f = rowFrame(batch, ring[0], ring[1], -0.68)
  const { face, box, length: w } = f
  const dx = ring[1][0] - ring[0][0], dz = ring[1][1] - ring[0][1]
  const scale = TILE / (4096 * Math.hypot(dx, dz))
  const plan = ring.map(([x, z]) => {
    const a = x - ring[0][0], b = z - ring[0][1]
    return [(a * dx + b * dz) * scale, (b * dx - a * dz) * scale]
  })
  const { low, belt, shoulder, crown, paired, west, east, rear } = fit.roofs
  const base = 26.8
  function wall([x, z], [u, v], b, t) {
    face([[x, b, z], [u, b, v], [u, t, v], [x, t, z]], brick, 0, 0.84)
  }
  for (let i = 1; i < plan.length; i++) wall(plan[i], plan[(i + 1) % plan.length], -0.6, base)
  const ids = earcut(plan.flat())
  for (let i = 0; i < ids.length; i += 3) face(ids.slice(i, i + 3).map(k => [plan[k][0], base, plan[k][1]]), mortar, 5)

  const bays = fit.bays.map(x => [x, x === 12.35 ? 1 : 3])
  const lights = y => bays.map(([x, n]) => [x, y, n])
  screen(f, 0, -0.6, w, 3.18, 0, bays.map(([x, n]) => [x, 2, n === 3 ? 2 : 1, n === 3 ? 2.49 : 0.9, 2.07]), stone)
  screen(f, 0, 3.18, w, base, 0, Array.from({length: 7}, (_, i) => lights(5.5 + i * 3.22)).flat())
  frieze(f)
  // Slightly heavier horizontal joints on the projecting end bay.
  for (let i = 0; i < 7; i++) {
    const b = 5.5 + i * 3.22
    for (const y of [b + 1.23, b + 1.46, b + 1.69]) panel(f, 28.65, y, w, y + 0.035, 0.022, mortar)
  }
  for (const x of [20.58, 25.45]) {
    box(x - 0.6, 10.35, 0, x + 0.6, 10.84, 0.078, mortar)
    for (let i = -5; i <= 5; i++) panel(f, x + i * 0.1, 10.38, x + i * 0.1 + 0.035, 10.81, 0.092, bronze)
  }

  function rise(l, r, near, far, b, t, openings = []) {
    const z = -near
    wall([r, z], [r, -far], b, t)
    wall([r, -far], [l, -far], b, t)
    wall([l, -far], [l, z], b, t)
    face([[l, t, z], [r, t, z], [r, t, -far], [l, t, -far]], mortar, 5)
    screen(f, l, b, r, t, z, openings)
    box(l, t - 0.19, z - 0.04, r, t, z + 0.16, stone)
  }
  const small = [16.1, 18.95, 21.95].map(x => [x, 31.26, 1])
  rise(0.15, 13.64, 0, 9.54, base, low)
  rise(2.8, 13.64, 1.48, 9.54, low, belt, [[8.45, 29.1, 3], [12.35, 29.1, 1]])
  rise(13.64, 32.73, 0, 9.54, base, belt, [...lights(28.04).slice(3),
    ...small, [25.45, 31.26, 3], [30.36, 31.26, 1]])
  rise(6.64, 28.69, 9.54, 22.93, base, belt)
  box(13.64, 29.66, -0.1, w, 29.93, 0.24, cream)
  box(13.64, 29.51, -0.1, w, 29.66, 0.16, stone)
  for (const x of [14.6, 17.55, 20.46, 23.42]) box(x - 0.16, 29.93, -0.02, x + 0.16, belt, 0.095, stone)
  rise(3.44, 15.34, 2.46, 9.44, belt, west, [[8.45, 35.1, 3], [12.35, 35.1, 1]])
  rise(6.7, 15.34, 9.44, 20.65, belt, west)
  rise(15.34, 28.68, 1.37, 22.7, belt, shoulder,
    [34.95, 38.05].flatMap(y => [[17.03, y, 2, 2.05], [20.6, y, 2, 2.26], [25.35, y, 3]]))
  rise(28.68, 32.38, 3.7, 9.7, belt, east, [35, 38.1, 41.3, 44.5].map(y => [30.45, y, 2, 2.14]))
  rise(15.75, 28.58, 3.94, 21.74, shoulder, rear,
    [41.65, 44.85, 48.05].flatMap(y => [[19.72, y, 2, 2.16], [25.52, y, 2, 2.16]]))
  rise(15.76, 23.87, 3.94, 14.14, rear, crown, [[19.35, 51.8, 2, 2.1], [19.35, 55.04, 1, 1.52, 1.18]])
  rise(23.87, 28.58, 3.94, 9.23, rear, paired, [[25.5, 51.81, 2, 2.08]])
  for (const x of [16.34, 17.59, 21.14, 23.22]) box(x - 0.14, 50.4, -3.95, x + 0.14, crown, -3.75, stone)
  for (const x of [18.52, 20.14]) box(x - 0.65, 57, -3.95, x + 0.65, 58.88, -3.84, cream)
}
