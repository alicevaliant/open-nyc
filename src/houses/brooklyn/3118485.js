import earcut from 'earcut'
import { TILE } from '../../geo.js'
import { rowFrame } from '../../row-frame.js'
import { panel } from '../../kit/panel.js'
import { traceryBar } from '../../kit/rake.js'

const wall = 0xb19a7e, roof = 0x62544d, metal = 0x545156, stone = 0xe3cdab
const red = 0xb03827, glass = 0x363641
const ashlar = [0xb28e68, 0xbfa281, 0xc8a176, 0xccb090, 0xc19663, 0xba9977, 0xb69980]

// Thin facing over mortar; use one surface per block, not six.
function facing(f, l, b, r, t, z, step = 0.34) {
  for (let j = 0; b < t - 0.05; j++, b += step) {
    for (let x = l, i = 0; x < r - 0.06; i++) {
      const k = (3 * i + j * j + 5 * j) % ashlar.length
      const w = !i && j % 2 ? 0.41 : 0.62 + k * 0.055
      panel(f, x, b, Math.min(r, x + w) - 0.02, Math.min(t, b + step) - 0.018, z, ashlar[k])
      x += w
    }
  }
}

function arch(x, spring, w, rise, z) {
  const path = []
  for (let i = -8; i <= 8; i++) {
    const t = 1 - Math.abs(i / 8)
    path.push([x + Math.sign(i) * w * (1 - t * t), spring + rise * (1.46 * t - 0.46 * t * t), z])
  }
  return path
}

function strip(f, a, b, color) {
  for (let i = 1; i < a.length; i++) f.face([a[i - 1], a[i], b[i], b[i - 1]], color)
}

function opening(f, x, low, spring, w, rise, z, color, kind = 0) {
  panel(f, x - w, low, x + w, spring, z, color, kind)
  const edge = arch(x, spring, w, rise, z)
  for (let i = 1; i < edge.length; i++) f.face([[x, spring, z], edge[i - 1], edge[i]], color, kind)
}

function frame(f, x, low, spring, w, rise, z, width, depth, color) {
  const outline = (r, h, p) => [[x - r, low, p], ...arch(x, spring, r, h, p), [x + r, low, p]]
  const a = outline(w, rise, z), b = outline(w + width, rise + width, z)
  strip(f, a, b, color)
  if (depth) {
    strip(f, a, outline(w, rise, z - depth), 0x987653)
    strip(f, b, outline(w + width, rise + width, z - depth), wall)
  }
}

function lancets(f, x, low, spring, w, rise, z) {
  opening(f, x, low, spring, w, rise, z, glass, 9.25)
  frame(f, x, low, spring, w, rise, z + 0.18, 0.16, 0.21, stone)
  frame(f, x, low, spring, w * 0.94, rise - 0.06, z + 0.033, w * 0.06, 0, red)
  for (const k of [-1, 0, 1]) {
    const u = x + k * 0.63 * w, h = spring - 0.1 * w, r = 0.258 * w
    frame(f, u, low, h, r, 0.32 * w, z + 0.047, 0.084 * w, 0, red)
  }
  for (const [dx, dy, radius] of [[0, 0.74, 0.28], [-0.38, 0.43, 0.16], [0.38, 0.43, 0.16]]) {
    const circle = (r) => Array.from({ length: 21 }, (_, i) => {
      const a = Math.PI * i / 10, t = r + 0.02 * Math.cos(4 * a)
      return [x + w * (dx + t * Math.cos(a)), spring + rise * (dy + 0.77 * t * Math.sin(a)), z + 0.065]
    })
    strip(f, circle(radius), circle(radius - 0.085), red)
  }
}

// The two thick red mullions continue above the three cusped heads.
// The upper cutwork is simplified to its large central foil and narrow lights.
function westLight(f) {
  const x = 11, low = 6.33, spring = 10.61, w = 2.37, rise = 3.14
  const l = x - w, r = x + w
  const rim = arch(x, spring, w, rise, 0.77)
  // Replace the overlapping west end walls with one wall around the opening.
  const top = (u) => 15.65 - Math.abs(u - x) * 2.37 / 6
  strip(f, rim, rim.map(([u]) => [u, top(u), 0.77]), wall)
  panel(f, l, 4.91, r, low, 0.77, wall)
  for (const [a, b] of [[5, l], [r, 17]]) {
    f.face([[a, 4.91, 0.77], [b, 4.91, 0.77], [b, top(b), 0.77], [a, top(a), 0.77]], wall)
    facing(f, a, 0, b, 13.27, 0.781)
  }
  facing(f, l, 0, r, low, 0.781)
  // Stop each course short of the arch and the two sloping rakes.
  for (let y = 11.23; y < 15.3; y += 0.34) {
    const half = y < 13.26 ? w : (15.65 - y - 0.34) * 6 / 2.37
    const gap = rim.find(([, h]) => h >= y)
    if (!gap) facing(f, x - half, y, x + half, y + 0.34, 0.781)
    else {
      const margin = Math.min(half, x - gap[0] + 0.53)
      facing(f, x - half, y, x - margin, y + 0.34, 0.781)
      facing(f, x + margin, y, x + half, y + 0.34, 0.781)
    }
  }

  opening(f, x, low, spring, w, rise, 0.38, glass, 9.25)
  frame(f, x, low, spring, w, rise, 0.86, 0.3, 0.12, stone)
  const edge = (z) => [[l, low, z], ...arch(x, spring, w, rise, z), [r, low, z]]
  strip(f, edge(0.74), edge(0.38), 0xc6a783)
  frame(f, x, low, spring, w - 0.1, rise - 0.1, 0.62, 0.11, 0.09, stone)
  frame(f, x, low, spring, w - 0.22, rise - 0.22, 0.45, 0.22, 0, red)
  const shade = 0x73271f
  const head = arch(x, spring, w - 0.17, rise - 0.17, 0.47)
  for (let i = 1; i < head.length; i++) f.face([[x, spring, 0.47], head[i - 1], head[i]], shade)
  for (let i = 0; i < 6; i++) {
    const y = i === 5 ? spring - 0.055 : 7.18 + i * 0.77
    panel(f, l + 0.19, y, r - 0.19, y + 0.055, 0.415, 0x914535)
  }
  for (const s of [-1, 1]) {
    const u = x + s * 0.96
    f.box(u - 0.25, low, 0.37, u + 0.25, spring, 0.49, shade)
    for (const offset of [-0.14, 0.14]) {
      const b = u + offset
      f.box(b - 0.095, low, 0.46, b + 0.095, 12.45, 0.57, red)
    }
    for (const k of [1.41, 1.89]) {
      const b = x + s * k, y = k === 1.41 ? 12.15 : 11.56
      traceryBar(f, [b, 10.92], [b, y], 0.12, 0.51, red)
    }
  }
  for (const s of [-1, 0, 1]) {
    const u = x + s * 1.68, r = s ? 0.37 : 0.71
    opening(f, u, spring - 0.05, spring, r, 0.43, 0.5, glass, 9.25)
    frame(f, u, spring - 0.08, spring, r, 0.43, 0.55, 0.14, 0, red)
  }
  const foil = (r) => Array.from({ length: 33 }, (_, i) => {
    const a = i * Math.PI / 16, t = r + 0.14 * Math.cos(4 * a)
    return [x + t * Math.cos(a), 12.53 + t * Math.sin(a), 0.52]
  })
  const inner = foil(0.58)
  strip(f, inner, foil(0.75), red)
  for (let i = 1; i < inner.length; i++) f.face([[x, 12.53, 0.52], inner[i - 1], inner[i]], glass, 9.25)
  for (const s of [-1, 1]) {
    traceryBar(f, [x + s * 0.74, 11], [x, 11.82], 0.16, 0.54, red)
    traceryBar(f, [x + s * 0.9, 12.48], [x, 13.55], 0.14, 0.54, red)
  }
}

// Keep the low wings on their full twelve-corner outline. Above them the
// orthogonal roof frame follows the scan, not the 23 m map extrusion.
function base(batch, ring) {
  const u = TILE / 4096
  const vertices = ring.map(([x, z]) => batch.vertex(u * x, 4.92 - 0.68, u * z, metal, 1, 5))
  for (const i of earcut(ring.flat())) batch.indices.push(vertices[i])
  for (let i = 0; i < ring.length; i++) {
    const f = rowFrame(batch, ring[i], ring[(i + 1) % ring.length], -0.68)
    f.face([[0, -1.45, 0], [f.length, -1.45, 0], [f.length, 4.92, 0], [0, 4.92, 0]], wall)
  }
}

// Sections are [offset along gable, height]. Rotate at the transept.
function span({ face }, section, near, far, { across = false, openWest = false } = {}) {
  function point([s, y], t) {
    return across ? [t, y, -s] : [s, y, -t]
  }
  const foot = ([s]) => [s, 4.87]
  for (let i = 1; i < section.length; i++) {
    const a = section[i - 1], b = section[i]
    for (const t of openWest ? [far] : [near, far]) face([foot(a), foot(b), b, a].map(p => point(p, t)), wall)
    face([point(a, near), point(b, near), point(b, far), point(a, far)], roof, 5, i === 1 ? 0.91 : 1)
  }
  for (const p of [section[0], section.at(-1)]) {
    face([point(foot(p), near), point(p, near), point(p, far), point(foot(p), far)], wall)
  }
}

function roofs(f) {
  span(f, [[5, 12.814], [11, 15.25], [17, 12.814]], -0.56, 47.25, { openWest: true })
  span(f, [[30.2, 12.93], [35.66, 15.26], [41.12, 12.93]], -3.48, 25.78, { across: true })
  span(f, [[-0.04, 5.915], [5.04, 7.12]], -0.12, 30.4)
  span(f, [[16.96, 7.13], [22.36, 5.70]], -0.12, 23.36)
  // Lower building joined on the south by a short link.
  span(f, [[25.62, 10.78], [30.43, 12.41], [34.53, 10.94]], 9.14, 33.73)
  span(f, [[9.25, 10.85], [13.15, 12.28], [17.06, 10.85]], 22.16, 28.45, { across: true })
  f.box(22.15, 4.89, -30.4, 25.75, 8.27, -23.38, wall)
}

function tower(f) {
  f.box(16.2, 4.8, -30.65, 22.2, 21.73, -23.35, wall)
  for (const z of [-30.65, -23.65]) f.box(16.2, 21.7, z, 22.2, 23.14, z + 0.3, wall)
  for (const x of [16.2, 21.9]) f.box(x, 21.69, -30.63, x + 0.3, 23.14, -23.37, wall)
  const end = { face: (points, ...args) => f.face(points.map(([d, y, z]) => [16.2 - z, y, -d]), ...args) }
  for (const [side, a, b, z] of [[f, 16.2, 22.2, -23.35], [end, 23.35, 30.65, 0]]) {
    facing(side, a, 14, b, 23.14, z + 0.012, 0.42)
    for (const y of [17.25, 21.28, 23.06]) panel(side, a, y, b, y + 0.08, z + 0.032, stone)
    for (const s of [-1, 1]) {
      const x = (a + b) / 2 + 0.94 * s
      opening(side, x, 17.72, 20.02, 0.37, 0.43, z + 0.038, 0x2f2724)
      frame(side, x, 17.72, 20.02, 0.37, 0.43, z + 0.1, 0.11, 0.1, stone)
    }
  }
}

function cross({ box }, x, y, z, s) {
  box(x - 0.25 * s, y, z - 0.18, x + 0.25 * s, y + 0.36 * s, z + 0.18, stone)
  box(x - 0.08 * s, y, z - 0.06, x + 0.08 * s, y + 1.62 * s, z + 0.06, metal)
  box(x - 0.37 * s, y + 1.1 * s, z - 0.07, x + 0.37 * s, y + 1.24 * s, z + 0.07, metal)
}

function portal(f, x, main) {
  const z = main ? 1.06 : 0.58, w = main ? 1.41 : 0.84, spring = main ? 3.5 : 3.05
  const rise = main ? 0.88 : 0.57
  f.box(x - w - 0.66, -1.4, -0.04, x + w + 0.66, 0.18, z + 1.04, wall)
  f.box(x - w - 0.5, 0.16, 0.12, x + w + 0.5, 0.36, z + 0.83, stone)
  opening(f, x, 0.34, spring, w, rise, z, 0x522b19)
  for (const k of [-1, 1]) {
    const u = x + k * w / 2
    for (const h of [0.57, 1.79]) {
      panel(f, u - w * 0.4, h, u + w * 0.4, h + 1, z + 0.025, 0x69351c)
    }
    f.box(x + k * 0.1 - 0.02, 1.34, z, x + k * 0.1 + 0.02, 1.78, z + 0.075, 0xd7b570)
  }
  panel(f, x - 0.017, 0.36, x + 0.017, spring, z + 0.028, 0x27140d)
  const n = main ? 5 : 3
  for (let i = 0; i < n; i++) {
    const dr = i * (main ? 0.16 : 0.09), dz = main ? 0.192 : 0.084
    frame(f, x, 0.36, spring, w + dr, rise + dr, z + (i + 1) * dz, main ? 0.17 : 0.1, dz + 0.012, i % 2 ? wall : stone)
  }
}

function entrance(f) {
  // Between the two stepped buttresses the main porch projects a further metre.
  f.box(8.01, -1.42, 0.56, 13.99, 5.17, 1.035, wall)
  for (const x of [6.25, 14.19]) {
    f.box(x, -1.45, 0.55, x + 1.56, 7.67, 1.28, wall)
    facing(f, x, 0, x + 1.56, 7.66, 1.295)
    f.box(x, 7.57, 0.54, x + 1.58, 7.84, 1.35, stone)
    f.box(x + 0.14, 7.68, 0.6, x + 1.41, 10.97, 1, wall)
    facing(f, x + 0.14, 7.84, x + 1.41, 10.92, 1.015)
    f.box(x + 0.12, 10.92, 0.54, x + 1.43, 11.05, 1.06, stone)
  }
  for (const s of [-1, 1]) {
    const a = 11 + s * 2.2, b = 11 + s * 3.15
    f.box(a, -1.43, 0.58, b, 5.28, 2.025, wall)
    facing(f, Math.min(a, b), 0, Math.max(a, b), 5.2, 2.04)
    f.box(a, 4.22, 1.85, b, 4.37, 2.12, stone)
  }
  f.face([[7.85, 5.1, 2.02], [14.15, 5.1, 2.02], [11, 6.26, 2.02]], wall)
  f.box(8.8, 4.99, 0.81, 13.2, 5.12, 2.02, wall)
  for (const x of [7.85, 14.15]) {
    f.face([[x, 5.1, 2.06], [11, 6.26, 2.06], [11, 6.26, 0.69], [x, 5.1, 0.69]], stone)
  }
  cross(f, 11, 6.22, 1.82, 0.56)
  portal(f, 11, true)
  for (const x of [2.67, 18.86]) portal(f, x, false)
}

// Short faceted projection under the first clerestory light. The low
// enclosure is obscured by planting; the fan of metal roof is visible.
function northBay(f) {
  const plan = [[0, 0.16], [-2, 0.53], [-3.59, 1.93], [-3.59, 3.95], [-2.02, 5.4], [0, 5.96]]
  for (let i = 1; i < plan.length; i++) {
    const [a, b] = plan[i - 1], [x, d] = plan[i]
    f.face([[a, -1.4, -b], [a, 4.43, -b], [x, 4.43, -d], [x, -1.4, -d]], wall)
    if (i <= 3) {
      const span = Math.hypot(x - a, d - b), u = (x - a) / span, v = (d - b) / span
      const facet = { face: (points, color) => f.face(points.map(([s, y, z]) =>
        [a + u * s - v * z, y, -b - v * s - u * z]), color) }
      facing(facet, 0, 0, span, 4.43, 0.016, 0.4)
    }
    f.face([[a, 4.43, -b], [x, 4.43, -d], [0, 5.63, -3]], roof, 5, 0.77 + 0.05 * i)
    f.face([[a, 4.43, -b], [x, 4.43, -d], [x, 4.55, -d], [a, 4.55, -b]], metal)
  }
}

export function draw(batch, { ring }) {
  const f = rowFrame(batch, ring[0], ring[1], -0.68)
  base(batch, ring)
  roofs(f)
  tower(f)
  northBay(f)
  // Bridge the modeled depression between the doors and the existing curb.
  f.box(0.03, -1.43, -0.02, 22.34, -0.022, 10.2, 0xb6aca0)
  const north = rowFrame(batch, ring[11], ring[0], -0.68)
  facing(north, 0, 0, north.length, 5.94, 0.02, 0.42)
  const side = { face: (points, ...args) => f.face(points.map(([d, y, z]) => [5 - z, y, -d]), ...args) }
  facing(side, -0.46, 7.14, 24, 12.79, 0.012)
  for (const d of [7.83, 13.6]) lancets(side, d, 7.79, 10.15, 1.03, 1.07, 0.028)
  f.box(4.9, 12.65, -30.3, 5.25, 12.87, 0.56, metal)
  for (const [a, b] of [[0, 5.04], [16.96, f.length]]) {
    f.box(a, -1.43, -0.11, b, 6.36, 0.51, wall)
    facing(f, a, -0.15, b, 6.36, 0.525)
    f.box(a, 6.3, -0.14, b, 6.42, 0.56, stone)
  }
  span(f, [[5, 13.28], [11, 15.65], [17, 13.28]], -0.77, -0.35, { openWest: true })
  f.box(5, -1.42, 0.11, 17, 4.91, 0.77, wall)
  westLight(f)
  cross(f, 11, 15.6, 0.63, 1)
  f.box(8.24, 6.17, 0.35, 13.76, 6.34, 1, stone)
  entrance(f)
}
