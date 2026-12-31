import { TILE } from '../../geo.js'
import { archHead } from '../../kit/arches.js'
import { panel as wallPanel } from '../../kit/panel.js'
import { traceryBar } from '../../kit/rake.js'
import { roundel } from '../../kit/roundels.js'
import { rowFrame } from '../../row-frame.js'

const stone = 0xcebfa6, edge = 0xe2d5be, inset = 0x988976, dark = 0x453831
const brick = 0x8e4638, pane = 0x272437, tile = 0x9e4734
const screenDepth = 0.61

// The flanks and first aisle window have the same round head and projecting hood.
function light(f, x, sill, spring, r) {
  wallPanel(f, x - r, sill, x + r, spring, 0.025, pane)
  archHead(f, { x, spring, radius: r, segments: 10 }, ({ fan, band }) => {
    fan(0.025, pane)
    band(0, 0.025, 0, 0.17, inset)
    band(0, 0.17, 0.2, 0.17, stone)
    band(0.2, 0.17, 0.27, 0.24, edge)
    band(0.27, 0.24, 0.27, 0, inset)
  })
  for (const l of [x - r - 0.2, x + r]) {
    f.box(l, sill, 0, l + 0.2, spring, 0.17, stone)
    f.box(l - 0.045, spring - 0.11, 0, l + 0.245, spring, 0.25, edge)
  }
  f.box(x - r - 0.25, sill - 0.12, 0, x + r + 0.25, sill, 0.22, edge)
}

// The photo only covers the first few metres around the corner.
function aisle(f) {
  const w = f.length, corner = w + screenDepth
  const l = w - 1.62, r = w - 0.1
  f.box(w - 3.15, 0, 0, corner, 1, 0.26, stone)
  f.box(l - 0.37, 1, 0, l, 3.55, 0.21, stone)
  f.box(r, 1, 0, corner, 3.55, 0.21, stone)
  f.box(l - 0.37, 3.55, 0, corner, 4.36, 0.25, stone)
  f.box(l - 0.37, 3.68, 0.24, corner, 4.16, 0.27, inset)
  for (let i = 0; i < 3; i++) {
    f.box(l - 0.36 + 0.42 * i, 4.36 + i * 0.36, 0, corner, 4.72 + i * 0.36, 0.08, stone)
  }
  wallPanel(f, l, 1, r, 3.55, 0.02, dark)
  wallPanel(f, l + 0.08, 1, r - 0.08, 3.45, 0.03, 0xb47637)
  wallPanel(f, w - 0.9, 1, w - 0.83, 3.45, 0.06, dark)
  for (const y of [1.55, 2.15, 2.75]) wallPanel(f, l, y, r, y + 0.07, 0.05, 0x855026)

  const x = w - 4
  light(f, x, 2.56, 4.45, 0.54)
  for (const y of [3.32, 4.09]) wallPanel(f, x - 0.54, y, x + 0.54, y + 0.05, 0.045, inset)
}

function wheel(f, x, y) {
  roundel(f, { x, y, segments: 64, scaleX: 0.97 }, ({ disc, band }) => {
    disc(1.5, 0.14, pane)
    band(2, 0, 2, 0.17, inset)
    band(2, 0.17, 1.9, 0.17, stone)
    band(1.9, 0.17, 1.83, 0.22, edge)
    band(1.83, 0.22, 1.5, 0.17, inset)
    band(1.5, 0.17, 1.5, 0.14, dark)
  })
  roundel(f, { x, y, segments: 32 }, ({ band }) => {
    band(0.49, 0.14, 0.49, 0.24, inset)
    band(0.49, 0.24, 0.34, 0.24, stone)
    band(0.34, 0.24, 0.25, 0.26, edge)
    band(0.25, 0.26, 0.25, 0.14, inset)
  })

  // Each petal bridges two shafts. Its local y runs out along their bisector.
  const step = Math.PI / 8, length = 1.25
  const radius = length * Math.sin(step / 2), spring = length * Math.cos(step / 2)
  function radial(a) {
    const u = Math.cos(a), v = Math.sin(a)
    const point = ([s, t, z]) => [x + 0.97 * (s * v + t * u), y + t * v - s * u, z]
    return { face: (points, color) => f.face(points.map(point), color) }
  }
  for (let i = 0; i < 16; i++) {
    const shaft = radial(i * step), head = radial((i + 0.5) * step)
    traceryBar(shaft, [0, 0.45], [0, length], 0.085, 0.21, stone, { back: 0.14, shade: inset })
    traceryBar(shaft, [-0.09, 1.21], [0.09, 1.21], 0.08, 0.225, edge)
    archHead(head, { x: 0, spring, radius, segments: 6 }, ({ band }) => {
      band(0.044, 0.21, -0.044, 0.21, stone)
      band(-0.044, 0.21, -0.044, 0.14, inset)
    })
  }
}

// Only the street screen rises above the low outer shell. The interior
// rectangle (including its roof) is a separate, retained map feature.
export function draw(m, { ring }) {
  // The broad portal screen steps forward from the aisle walls; estimate
  // its thickness separately from the deeper stepped entry.
  const dx = ring[1][0] - ring[0][0], dz = ring[1][1] - ring[0][1]
  const offset = screenDepth * 4096 / (TILE * Math.hypot(dx, dz))
  const [a, b] = ring.map(([x, z]) => [x - dz * offset, z + dx * offset])
  const front = rowFrame(m, a, b, -0.68)
  const { face, box, length: width } = front
  const c = width / 2
  function panel(x, y, w, h, z, color) {
    wallPanel(front, x, y, x + w, y + h, z, color)
  }
  const top = []
  ring.forEach(([x, z], i) => {
    const wall = rowFrame(m, ring[i], ring[(i + 1) % 4], -0.68)
    const w = wall.length
    wall.face([[0, -1.4, 0], [w, -1.4, 0], [w, 5.75, 0], [0, 5.75, 0]], brick)
    if (i === 3) aisle(wall)
    top.push([x * TILE / 4096, 5.75 - 0.68, z * TILE / 4096])
    if (i === 1 || i === 3) {
      wall.box(0, 0, -0.04, w, 0.85, 0.06, stone)
      wall.box(0, 5.46, -0.08, w, 5.77, 0.1, inset)
      wall.face([[0, 5.78, 0.11], [w, 5.78, 0.11], [w, 6.38, -1.7], [0, 6.38, -1.7]], tile)
    }
  })
  m.quad(...top.map(([x, y, z]) => m.vertex(x, y, z, tile)))

  // Continuous stepped front, narrower over the aisles.
  box(0, -0.66, -0.7, width, 5.77, 0, brick)
  box(1.5, 5.65, -1.6, width - 1.5, 13.29, 0, brick)
  for (const mirror of [false, true]) {
    const strip = (x, y, w, h, d) => panel(mirror ? width - x - w : x, y, w, h, d, stone)
    strip(0, 4.32, 1.5, 1.44, 0.05)
    strip(1.5, 4.32, 0.5, 8.2, 0.055)
    for (let i = 0; i < 9; i++) strip(1.98, 4.37 + i * 0.8, i < 3 ? 1.1 - 0.29 * i : 0.21, 0.39, 0.04)
    for (let i = 0; i < 6; i++) strip(3.78 + i * 0.24, 4.45 + i * 0.4, 0.59, 0.4, 0.042)
    strip(2, 4.33, 1.87, 0.36, 0.07)
    strip(3.45, 6.66, 0.43, 0.32, 0.04)
  }
  // Elliptical half discs and archivolts.
  function arc(x, y, rx, ry, inner, d, color, n = 18) {
    const point = (i, scale) => {
      const a = Math.PI * i / n
      return [x + Math.cos(a) * rx * scale, y + Math.sin(a) * ry * scale, d]
    }
    for (let i = 0; i < n; i++) {
      const p = [point(i, 1), point(i + 1, 1), point(i + 1, inner)]
      if (inner) p.push(point(i, inner))
      face(p, color)
    }
  }
  for (const x of [c - 2.67, c + 2.67]) {
    light(front, x, 8.21, 10.21, 0.19)
    box(x - 0.27, 7.75, 0, x + 0.27, 8.1, 0.14, stone)
  }
  wheel(front, c, 9.08)

  box(0, -0.63, 0.02, width, 0.93, 0.22, stone)
  box(0, 0.94, 0.01, width, 3.72, 0.213, inset)
  box(0, 3.72, -0.1, width, 4.38, 0.29, stone)
  for (const y of [0.86, 3.72, 4.31]) box(0, y, 0.16, width, y + 0.1, 0.35, edge)
  for (let i = 0; i < 43; i++) panel(0.18 + i * 0.3, 3.9, 0.12, 0.32, 0.301, inset)
  for (const sign of [-1, 1]) {
    for (const offset of [3.06, 4.16, 5.26, 6.23]) {
      const x = c + sign * offset, r = offset > 6 ? 0.36 : 0.122
      box(x - r, 0.94, 0.194, x + r, 3.72, 0.33, stone)
      for (const y of [0.94, 3.56]) box(x - r - 0.05, y, 0.12, x + r + 0.05, y + 0.15, 0.39, edge)
    }
  }
  box(c - 2, 0, 0.2, c + 2, 4, 0.37, stone)
  for (let i = 0; i < 5; i++) box(c - 1.58, -0.42, 0.37, c + 1.58, (i + 1) * 0.18, 1.7 - i * 0.26, inset)
  arc(c, 3.95, 1.98, 2.24, 0, 0.39, dark)
  for (const [r, d, color] of [[2, 0.86, edge], [1.83, 0.79, inset], [1.63, 0.69, stone],
    [1.44, 0.57, inset], [1.28, 0.5, stone]]) {
    arc(c, 3.95, r, r * 1.12, 0.9, d, color)
    for (const radius of [r * 0.9, r]) {
      const point = (i, z) => [c + radius * Math.cos(i * Math.PI / 18),
        3.95 + radius * 1.12 * Math.sin(i * Math.PI / 18), z]
      for (let i = 0; i < 18; i++) {
        face([point(i, 0.35), point(i + 1, 0.35), point(i + 1, d), point(i, d)], inset)
      }
    }
    for (const x of [c - r, c + r * 0.9]) box(x, 0.21, 0.36, x + r * 0.1, 3.97, d, color)
  }
  panel(c - 1.16, 0.9, 2.32, 3.09, 0.395, dark)
  for (let i = 0; i < 4; i++) {
    const x = c - 0.96 + i * 0.48
    panel(x, 0.91, 0.47, 2.57, 0.41, 0x94501f)
    for (let j = 0; j < 6; j++) panel(x + 0.07, 1 + j * 0.4, 0.32, 0.29, 0.43, 0x42291c)
  }
  for (const x of [c - 0.11, c + 0.06]) box(x, 1.81, 0.405, x + 0.05, 2.19, 0.49, 0xe1bc61)
  box(c - 0.18, 6.18, 0, c + 0.18, 7.1, 0.29, stone)
  box(1.48, 11.95, 0, width - 1.48, 13.34, 0.11, stone)
  for (let i = 0; i < 24; i++) {
    const x = c + (i - 11.5) * 0.41
    panel(x - 0.164, 12.07, 0.328, 0.87, 0.128, inset)
    arc(x, 12.94, 0.164, 0.205, 0, 0.128, inset, 8)
    box(x - 0.216, 12.09, 0.09, x - 0.158, 12.96, 0.19, edge)
  }
  box(1.4, 13.24, -0.42, width - 1.4, 13.39, 0.24, inset)
  const gable = d => [[1.48, 13.36, d], [width - 1.48, 13.36, d], [c, 16.43, d]]
  const f = gable(0.1), back = gable(-1.53)
  face(f, stone)
  face(back, inset)
  for (const i of [0, 1]) {
    face([f[i], f[2], back[2], back[i]], tile)
    const [x, y] = f[i]
    face([[x, y, 0.16], [c, 16.43, 0.16], [c, 16.23, 0.16], [x, y - 0.2, 0.16]], dark)
  }
  box(c - 0.075, 16.25, -0.4, c + 0.075, 17.7, -0.2, stone)
  box(c - 0.32, 17.25, -0.42, c + 0.32, 17.39, -0.19, stone)
}
