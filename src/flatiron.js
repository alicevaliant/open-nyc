import earcut from 'earcut'
import { Batch } from './tiles.js'

// Flatiron Building (BIN 1016278). Clockwise from East 22nd Street; dimensions
// in metres from tile 4824/6158, features 2647688962 and 7642375152.
// © OpenStreetMap contributors, ODbL. The five short spans bow out between
// mapped corners. Window counts, oriels and floor order follow the description
// at https://en.wikipedia.org/wiki/Flatiron_Building#Facade. Relief and
// finishes are interpretations. See https://s-media.nyc.gov/agencies/lpc/lp/0219.pdf
const plan = [
  [1206.618, -2983.957],
  [1185.346, -2995.725],
  [1183.988, -2998.893],
  [1208.428, -3042.795],
  [1211.596, -3044.153],
  [1214.312, -3043.247],
  [1215.217, -3040.532],
  [1209.333, -2985.768],
]
const attic = [
  [1210.691, -3036.006],
  [1205.713, -2990.294],
  [1188.061, -2999.798],
  [1208.428, -3036.458],
]
const bays = [8, 1, 18, 1, 1, 1, 18, 1]
const grade = -0.68
const floor = (n) => 5.6 + (n - 2) * 4.1
const stone = 0xdac9ac,
  ivory = 0xf2dfbe,
  clay = 0xd1b798,
  shade = 0x89735c
const bronze = 0x443933,
  gold = 0xc19965,
  iron = 0x33393e
const panes = [0x56707b, 0x395064, 0x496173, 0x68808c, 0x455564]

function normal([x, z], [u, v]) {
  const d = Math.hypot(u - x, v - z)
  return [(v - z) / d, (x - u) / d]
}

// Split the curve through the middle of each sash. Both the solid shell and
// its glazing use the same facets; straight chords can't sink into the prow.
const ring = plan.flatMap((a, i) => {
  if (bays[i] > 1) return [a]
  const b = plan[(i + 1) % plan.length],
    n = normal(a, b)
  return [a, a.map((x, j) => (x + b[j]) / 2 + n[j] * (i === 1 ? 0.36 : 0.25))]
})

function facade(batch, path, first, count = 1) {
  const point = (i) => path[(first + i + path.length) % path.length]
  const length = Math.hypot(point(count)[0] - point(0)[0], point(count)[1] - point(0)[1])
  const step = length / count
  const joints = []
  for (let i = 0; i <= count; i++) {
    const a = normal(point(i - 1), point(i)),
      b = normal(point(i), point(i + 1))
    const scale = 1 + a[0] * b[0] + a[1] * b[1]
    joints.push([(a[0] + b[0]) / scale, (a[1] + b[1]) / scale])
  }
  const [nx, nz] = normal(point(0), point(count))
  const sun = 0.91 + 0.1 * nx + 0.05 * nz
  // u follows the street. Positive d is ALWAYS outside. Mitering the joints
  // keeps even the 1.6 m cornice continuous around the narrow end.
  function xyz(u, y, d) {
    const i = Math.min(count - 1, Math.floor(u / step)),
      t = u / step - i
    const coord = (j) =>
      (1 - t) * (point(i)[j] + d * joints[i][j]) + t * (point(i + 1)[j] + d * joints[i + 1][j])
    return [coord(0), grade + y, coord(1)]
  }
  function quad(a, b, c, e, color, light = 1, kind = 0, lower = 1) {
    const vertex = (p, value) => batch.vertex(...xyz(...p), color, sun * light * value, kind)
    batch.quad(vertex(a, lower), vertex(b, lower), vertex(c, 1), vertex(e, 1))
  }
  // Extrude a profile segment along part or all of this elevation.
  function strip(l, r, y, h, d, out, ...style) {
    if (count === 2 && l < step && r > step) {
      strip(l, step, y, h, d, out, ...style)
      strip(step, r, y, h, d, out, ...style)
    } else quad([l, y, d], [r, y, d], [r, h, out], [l, h, out], ...style)
  }
  const panel = (l, r, y, h, d, ...style) => strip(l, r, y, h, d, d, ...style)
  return { length, panel, strip, quad }
}

function courses({ length, strip, panel }) {
  panel(0, length, -0.4, floor(4), 0, stone)
  panel(0, length, floor(4), 86, 0, clay)
  for (const n of [2, 4, 5, 7, 17, 18, 20]) {
    const h = floor(n),
      depth = n === 18 || n === 4 ? 0.86 : 0.57
    panel(0, length, h - 0.48, h - 0.2, 0.29, shade)
    strip(0, length, h - 0.2, h, 0, depth, stone, 0.7)
    panel(0, length, h, h + 0.22, depth, ivory)
    strip(0, length, h + 0.22, h + 0.32, depth, 0, stone, 1.12)
  }
  // Bracket shadow, stepped soffit, fascia, flashing, coping and its return.
  panel(0, length, 82.6, 84.15, 0.14, shade)
  strip(0, length, 84.15, 84.63, 0, 1.28, shade, 0.72)
  panel(0, length, 84.63, 84.91, 1.28, clay)
  strip(0, length, 84.91, 85.24, 1.28, 1.63, stone, 0.77)
  panel(0, length, 85.24, 85.69, 1.63, ivory)
  strip(0, length, 85.69, 85.74, 1.63, 0.22, stone, 1.12)
  panel(0, length, 85.74, 86.4, 0.22, clay)
  strip(0, length, 86.4, 86.4, 0.22, 0, ivory)
  panel(0, length, 86, 86.4, 0, stone, 0.76)
}

// A bronze inset behind each pane, with the sill and meeting rail farther
// forward still. A few upper lights catch the sky or stay lit after sunset.
function sash({ panel, strip }, x, width, n, seed) {
  const y = floor(n) + 0.67,
    h = y + (n === 20 ? 1.55 : n === 16 ? 1.97 : 2.67)
  const a = x - width / 2,
    b = x + width / 2
  const light = (seed * 37 + n * 13 + seed * n * 3) % 31
  panel(a - 0.09, b + 0.09, y - 0.08, h + 0.13, 0.055, bronze)
  panel(a, b, y, h, 0.1, panes[light % 5], 1.15, light < 6 ? 9 : 0, 0.58)
  if (n !== 20) panel(a, b, y + 1.25, y + 1.34, 0.14, iron)
  if (light % 3 === 0) panel(a, b, h - 0.27, h - 0.13, 0.15, 0x95acb3)
  strip(a - 0.16, b + 0.16, y - 0.29, y - 0.2, 0, 0.23, shade)
  panel(a - 0.16, b + 0.16, y - 0.2, y - 0.04, 0.23, ivory)
}

// The sixteenth floor has individual arched heads. The tall arcade above
// groups each pair into one opening with a metal spandrel and a fanlight.
function arch({ quad }, x, y, radius, rise, segments) {
  const point = (i, scale, d) => {
    const t = Math.PI * (i / segments - 0.5)
    return [x + radius * scale * Math.sin(t), y + rise * scale * Math.cos(t), d]
  }
  for (let i = 0; i < segments; i++) {
    const a = point(i, 1, 0.13),
      b = point(i + 1, 1, 0.13)
    quad([a[0], y - 0.1, 0.13], [b[0], y - 0.1, 0.13], b, a, panes[i % 3])
    quad(
      point(i, 1, 0.2),
      point(i + 1, 1, 0.2),
      point(i + 1, 1.22, 0.2),
      point(i, 1.22, 0.2),
      i % 2 ? stone : ivory,
    )
  }
}

function arcade(f, x, w) {
  const radius = w * 0.36,
    a = x - radius,
    b = x + radius
  const low = floor(18) + 0.65,
    high = floor(20) - 2.22
  f.panel(a, b, low, high, 0.1, 0x425260, 1.22, 0, 0.64)
  f.panel(a, b, floor(19) - 0.4, floor(19) + 0.51, 0.18, iron)
  for (const offset of [-0.5, 0, 0.5]) {
    const u = x + radius * offset
    f.panel(u - 0.06, u + 0.06, low, high, 0.21, bronze)
  }
  for (const y of [low + 1.9, high - 0.56]) f.panel(a, b, y, y + 0.11, 0.16, bronze)
  arch(f, x, high, radius, 1.34, 8)
}

function oriel({ panel, quad }, x, w) {
  const a = x - 0.39 * w,
    b = x - 0.17 * w,
    c = x + 0.17 * w,
    d = x + 0.39 * w
  const low = floor(7) + 0.36,
    high = floor(15) - 0.11
  const spans = [
    [a, b, 0, 0.94],
    [b, c, 0.94, 0.94],
    [c, d, 0.94, 0],
  ]
  for (const [l, r, p, q] of spans) {
    function face(y, h, inset, offset, color, light, kind) {
      const du = (r - l) * inset,
        dd = (q - p) * inset
      const u = l + du,
        v = r - du,
        m = p + dd + offset,
        n = q - dd + offset
      quad([u, y, m], [v, y, n], [v, h, n], [u, h, m], color, light, kind, inset ? 0.68 : 1)
    }
    face(low, high, 0, 0, l === a ? shade : stone)
    for (let n = 7; n <= 14; n++) {
      const y = floor(n)
      face(y + 0.64, y + 3.35, 0.1, 0.06, panes[(n + (l === b ? 1 : 3)) % 5], 1.1, n === 9 ? 9 : 0)
      face(y + 1.95, y + 2.04, 0.1, 0.1, bronze)
      face(y + 0.38, y + 0.56, 0, 0.12, ivory)
      face(y + 3.41, y + 3.73, 0, 0.04, shade)
    }
  }
  // Close the roofs and undersides back to the shell.
  for (const h of [low, high]) quad([a, h, 0], [d, h, 0], [c, h, 0.94], [b, h, 0.94], shade)
  panel(b, c, high - 0.22, high, 1.04, ivory)
}

function rib({ panel, quad }, x, wide) {
  const w = wide ? 0.31 : 0.16
  const low = floor(2) + 0.22,
    high = 82.6
  panel(x - w, x + w, low, high, 0.26, stone)
  for (const s of [-1, 1]) {
    const a = x + w * s,
      b = a + s * 0.12
    quad([a, low, 0.26], [b, low, 0], [b, high, 0], [a, high, 0.26], s < 0 ? shade : ivory)
  }
  if (wide) {
    panel(x - 0.08, x + 0.08, low, high, 0.28, clay)
    for (const n of [4, 17, 18]) {
      const y = floor(n)
      panel(x - w, x + w, y + 0.58, y + 3.53, 0.34, shade)
      quad([x, y + 0.78, 0.38], [x - w, y + 2, 0.38], [x, y + 3.32, 0.38], [x + w, y + 2, 0.38], ivory)
    }
    panel(x - 0.52, x + 0.52, floor(20) - 0.92, floor(20) - 0.43, 0.48, ivory)
  }
}

function bracket({ panel, strip, quad }, x) {
  const a = x - 0.19,
    b = x + 0.19
  strip(a, b, 82.92, 84.49, 0.24, 1.21, stone)
  for (const u of [a, b])
    quad([u, 82.92, 0.14], [u, 82.92, 0.24], [u, 84.49, 1.21], [u, 84.14, 0.14], clay, 0.77)
  panel(a - 0.09, b + 0.09, 84.37, 84.59, 1.24, ivory)
}

function storefront({ panel, strip }, x, width, entrance) {
  const w = width * 0.4,
    a = x - w,
    b = x + w
  panel(a, b, 0, 5.04, 0.06, bronze)
  panel(a + 0.14, b - 0.14, 0.31, 4.19, 0.11, 0x56727f, 1.27, 0, 0.55)
  panel(a + 0.14, b - 0.14, 3.38, 4.19, 0.14, 0xcaaa7e, 1, 9)
  for (const y of [0.21, 3.22, 4.19]) panel(a, b, y, y + 0.14, 0.17, bronze)
  panel(a, b, 4.81, 4.89, 0.2, gold)
  for (const u of [a, b]) {
    panel(u - 0.09, u + 0.09, 0, 5.12, 0.22, shade)
    for (let j = 0; j < 8; j++) panel(u - 0.08, u + 0.08, j * 0.64, j * 0.64 + 0.56, 0.23, stone)
  }
  for (const offset of [-0.5, 0, 0.5]) {
    const u = x + offset * w
    panel(u - 0.05, u + 0.05, 0, 4.33, 0.21, bronze)
  }
  if (entrance) {
    strip(a, b, 4.25, 4.12, 0.23, 1.28, bronze)
    panel(a, b, 3.87, 4.12, 1.28, gold)
    for (const s of [-1, 1]) {
      panel(x + s * 0.14 - 0.04, x + s * 0.14 + 0.04, 0.88, 1.82, 0.24, gold)
      const u = x + s * (w + 0.21)
      panel(u - 0.21, u + 0.21, 0, 5.15, 0.26, ivory)
      for (let j = 0; j < 8; j++) panel(u - 0.24, u + 0.24, j * 0.6, j * 0.6 + 0.22, 0.31, clay)
    }
  }
}

function elevation(f, side) {
  const count = bays[side],
    w = f.length / count,
    curved = count === 1
  const group = curved ? 1 : 2
  courses(f)
  for (let i = 0; i < count; i++) {
    const x = w * (i + 0.5),
      left = i % 2 === 0
    const projecting = count === 18 && [1, 4, 7].includes(Math.floor(i / 2))
    const center = curved ? x : x + (left ? 0.12 : -0.12)
    const width = w * (side === 4 ? 0.69 : curved ? 0.49 : 0.56)
    if (left) {
      const mid = (i + group / 2) * w
      storefront(f, mid, w * group, count === 18 ? i === 8 : side === 0 && (i === 0 || i === 6))
      if (projecting) oriel(f, mid, 2 * w)
      if (!curved) arcade(f, mid, 2 * w)
    }
    for (let n = 2; n <= 20; n++) {
      if (projecting && n >= 7 && n <= 14) continue
      if (!curved && (n === 18 || n === 19)) continue
      sash(f, center, width, n, side * 23 + i)
      if (!curved && n === 16) arch(f, center, floor(n) + 2.64, width / 2, 0.77, 4)
    }
    if (i) rib(f, i * w, left)
    if (curved) {
      for (const u of [0.14, f.length - 0.14]) {
        f.panel(u - 0.14, u + 0.14, 0, 82.6, 0.2, shade)
        f.panel(u - 0.12, u + 0.12, 0, 82.6, 0.26, stone)
        f.panel(u - 0.055, u + 0.055, 0, 82.6, 0.31, ivory)
        for (const n of [2, 18]) {
          f.panel(u - 0.13, u + 0.13, floor(n), floor(n + 2) - 0.58, 0.39, ivory)
          f.panel(u - 0.14, u + 0.14, floor(n + 2) - 0.9, floor(n + 2) - 0.52, 0.46, stone)
        }
      }
    }
    for (const u of [x - w / 4, x + w / 4]) {
      bracket(f, u)
      // Dentils interrupt the deep shadows below the third-floor frieze
      // and the main cornice. Leave the gap between brackets dark.
      for (const edge of [u - w / 8, u + w / 8]) {
        f.panel(edge - 0.17, edge + 0.17, 13.26, 13.66, 0.42, stone)
        f.panel(edge - 0.15, edge + 0.15, 83.88, 84.24, 0.49, ivory)
      }
    }
  }
}

export function flatiron() {
  const batch = new Batch()
  function cap(path, h, color) {
    const ids = path.map(([x, z]) => batch.vertex(x, grade + h, z, color))
    for (const i of earcut(path.flat())) batch.indices.push(ids[i])
  }
  cap(ring, -0.4, shade)
  cap(ring, 86, 0x867d70)
  let first = 0
  for (let i = 0; i < plan.length; i++) {
    const count = bays[i] === 1 ? 2 : 1
    elevation(facade(batch, ring, first, count), i)
    first += count
  }
  cap(attic, 89.4, 0x9f9c91)
  for (let i = 0; i < attic.length; i++) {
    const { length, panel } = facade(batch, attic, i)
    panel(0, length, 86, 89.4, 0, stone)
    panel(0, length, 89.1, 89.42, 0.12, bronze)
    const count = Math.ceil(length / 2.8),
      w = length / count
    for (let j = 0; j < count; j++) panel((j + 0.17) * w, (j + 0.83) * w, 87, 88.98, 0.08, panes[j % 5])
  }
  return batch.pack()
}
