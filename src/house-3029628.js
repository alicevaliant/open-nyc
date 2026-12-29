import earcut from 'earcut'
import { TILE } from './geo.js'
import { rowFrame } from './row-frame.js'

const brick = 0xb49878, pale = 0xd7c4a5, edge = 0xeadabe, stone = 0xc3af94
const shadow = 0x897258, sash = 0x272729, coping = 0x716961

function mass({ face, box }, ring) {
  // Project the complete H plan into the west frontage frame. d increases inland.
  const [a, b] = ring
  const u = b[0] - a[0], v = b[1] - a[1], k = TILE / (4096 * Math.hypot(u, v))
  const outline = ring.map(([x, z]) => [
    ((x - a[0]) * u + (z - a[1]) * v) * k,
    ((x - a[0]) * v - (z - a[1]) * u) * k,
  ])
  function shell(path, low, y) {
    const cap = path.map(([x, d]) => [x, y, -d])
    const ids = earcut(path.flat())
    for (let i = 0; i < ids.length; i += 3) face(ids.slice(i, i + 3).map((j) => cap[j]), coping)
    for (let i = 0; i < path.length; i++) {
      const [x, d] = path[i], [r, t] = path[(i + 1) % path.length]
      const light = 0.8 + 0.2 * (r - x) / Math.hypot(r - x, d - t)
      face([[x, low, -d], [r, low, -t], [r, y, -t], [x, y, -d]], brick, 0, light)
    }
  }
  shell(outline, -1.4, 46.36)
  // Keep the front and back decks exposed, joining the higher roofs behind the court.
  shell([[0.75, 4.5], [2.1, 4.5], [2.5, 1.2], [7.7, 1.2], [7.35, 4.5], [24.5, 4.5],
    [23.95, 9.28], [18.5, 8.59], [16.9, 19.62], [40.32, 22.36], [41.95, 10.84],
    [36.54, 10.25], [37.24, 4.31], [58.45, 5.56], [57.81, 10.31], [54, 10.1],
    [49.9, 37.58], [37.5, 36.1], [38.14, 31.7], [15.86, 28.76], [14.94, 34.81],
    [10.15, 34.27], [10.63, 31.02], [2.4, 30.21], [5.2, 10.85], [0.12, 10.15]], 46.36, 49.56)
  for (const [x, d, r, t, y] of [[8, 18.63, 10.14, 23.75, 52.97], [7.6, 25.1, 9.53, 29.8, 52.95],
    [10.67, 30.42, 12.54, 33.53, 53.06], [44.25, 24.92, 46.81, 35.57, 52.94], [25.48, 23.4, 29.49, 27.81, 54.52]]) {
    box(x, 49.56, -t, r, y - 0.12, -d, 0xa3896e)
    box(x - 0.06, y - 0.12, -t - 0.06, r + 0.06, y, 0.06 - d, coping)
  }
}

function elevation({ face, box, length: width }, courtyard = false) {
  function panel(a, y, b, h, depth, color, kind = 0) {
    face([[a, y, depth], [b, y, depth], [b, h, depth], [a, h, depth]], color, kind)
  }
  function light(x, y, w, h, row) {
    const a = x - w / 2, b = x + w / 2
    panel(a, y, b, y + h, 0.052, sash)
    for (const i of [0, 1]) {
      const color = (Math.floor(x * 3) + row + i) % 4 === 0 ? 0x8b989d : 0x50616a
      panel(a + 0.075, y + i * h / 2 + 0.056, b - 0.075, y + (i + 1) * h / 2 - 0.04, 0.066, color, 9.25)
    }
    for (const t of [a, b]) {
      const at = t === a ? t - 0.045 : t + 0.045
      face([[t, y, 0.052], [at, y, 0.12], [at, y + h, 0.12], [t, y + h, 0.052]], shadow)
    }
    panel(a - 0.062, y - 0.092, b + 0.062, y, 0.135, pale)
    face([[a - 0.062, y - 0.092, 0.135], [b + 0.062, y - 0.092, 0.135], [b + 0.062, y - 0.092, 0], [a - 0.062, y - 0.092, 0]], shadow)
    face([[a, y + h, 0.052], [b, y + h, 0.052], [b + 0.045, y + h + 0.04, 0.12], [a - 0.045, y + h + 0.04, 0.12]], shadow)
    face([[a - 0.062, y, 0.135], [b + 0.062, y, 0.135], [b + 0.062, y, 0], [a - 0.062, y, 0]], edge)
  }
  function hood(x, y, r) {
    face([[x - r, y, 0.13], [x + r, y, 0.13], [x, y + 0.54, 0.13]], pale)
    face([[x - r * 0.7, y + 0.07, 0.16], [x + r * 0.7, y + 0.07, 0.16], [x, y + 0.41, 0.16]], shadow)
    box(x - 0.09, y + 0.08, 0, x + 0.09, y + 0.42, 0.2, edge)
  }
  // Ground-floor courses and frieze above the rustication.
  panel(0, -0.45, width, 3.95, 0.012, stone)
  for (let i = 0; i < 6; i++) panel(0, 0.34 + i * 0.45, width, 0.37 + i * 0.45, 0.026, shadow)
  box(0, 2.91, 0, width, 3.02, 0.17, pale)
  box(0, 3.89, 0, width, 4.06, 0.25, shadow)
  box(0, 4.06, 0, width, 4.16, 0.28, edge)
  box(0, 39.91, 0, width, 40.05, 0.18, shadow)
  for (let i = 0; i < 10; i++) {
    const y = 10.04 + i * 3.025
    panel(0, y, width, y + 0.045, 0.024, 0xa48b70)
  }
  box(0, 46.33, -0.24, width, 47.03, 0.012, brick)
  box(0, 47.03, -0.27, width, 47.15, 0.13, edge)

  // Seven singles between two paired shafts on each front, three singles on the return.
  const bays = courtyard ? [1.73, 5.24, 8.63] : [3.04, 6.48, 8.62, 10.75, 12.88, 15.01, 17.14, 19.28, 22.72]
  for (const [i, center] of bays.entries()) {
    const x = center * width / (courtyard ? 10.76 : 25.76)
    const paired = !courtyard && (i === 0 || i === 8)
    const radius = paired ? 1.15 : 0.73
    for (let j = 0; j < 15; j++) {
      const y = j === 0 ? 0.68 : 4.1 + (j - 1) * 3.025
      for (const dx of paired ? [-0.515, 0.515] : [0]) light(x + dx, y + (j ? 0.13 : 0), paired ? 0.93 : 1.05, j === 0 ? 2.14 : 1.91, j)
    }
    for (const side of [-1, 1]) {
      const t = x + side * radius
      box(t - 0.069, 4.1, 0, t + 0.069, 9.42, 0.153, pale)
      box(t - 0.056, 40.28, 0, t + 0.056, 45.69, 0.145, pale)
    }
    for (const y of [6.22, 42.51]) panel(x - radius + 0.16, y, x + radius - 0.16, y + 0.61, 0.06, stone)
    for (const y of [9.41, 40.15]) box(x - radius - 0.13, y, 0, x + radius + 0.13, y + 0.16, 0.23, edge)
    panel(x - radius, 3.15, x + radius, 3.77, 0.052, pale)
    face([[x - 0.22, 3.46, 0.077], [x, 3.26, 0.077], [x + 0.22, 3.46, 0.077], [x, 3.66, 0.077]], shadow)
    if (paired || i % 2 === 0) hood(x, 45.64, radius + 0.17)
    else {
      panel(x - radius, 46.09, x + radius, 46.88, 0.067, pale)
      for (const dx of [-0.32, 0, 0.32]) panel(x + dx - 0.09, 46.42, x + dx + 0.09, 46.75, 0.087, shadow)
    }
    if (!courtyard && !paired && i % 2 === 0) {
      hood(x, 12.21, radius + 0.15)
      for (const side of [-1, 1]) box(x + side * 0.62 - 0.05, 10.14, 0, x + side * 0.62 + 0.05, 12.2, 0.16, pale)
    }
  }
}

function canopy({ face, box }) {
  // A fabric vault extends from the shaded court toward the service road.
  function point(i, t) {
    const a = i * Math.PI / 12
    return [30.92 - 3 * t + 1.38 * Math.cos(a), 2.58 + 0.63 * Math.sin(a), 2.85 - 22.46 * t]
  }
  for (let i = 0; i < 12; i++) {
    face([point(i, 0), point(i + 1, 0), point(i + 1, 1), point(i, 1)], 0x704450, 0, 1 - 0.05 * Math.abs(i - 5))
    face([[30.92, 2.58, 2.85], point(i, 0), point(i + 1, 0)], 0x573641)
  }
  box(29.54, 2.37, 2.78, 32.3, 2.59, 2.87, 0x573641)
  for (const side of [-1, 1]) for (const t of [0.018, 0.33, 0.65, 0.95]) {
    const [x, y, z] = point(side > 0 ? 0 : 12, t)
    box(x - 0.035, 0, z - 0.035, x + 0.035, y, z + 0.035, sash)
  }
}

export function draw(batch, spec) {
  const frame = (i) => rowFrame(batch, spec.ring[i], spec.ring[i + 1], -0.68)
  const left = frame(0)
  mass(left, spec.ring)
  elevation(left)
  elevation(frame(8))
  elevation(frame(1), true)
  canopy(left)
}
