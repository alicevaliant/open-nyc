import { TILE } from '../../geo.js'
import { rowFrame } from '../../row-frame.js'

const stone = 0xcebfa6, edge = 0xe2d5be, inset = 0x988976, dark = 0x453831
const brick = 0x8e4638, pane = 0x272437, tile = 0x9e4734

// Only the street screen rises above the low outer shell. The interior
// rectangle (including its roof) is a separate, retained map feature.
export function draw(m, { ring }) {
  // The broad portal screen steps forward from the aisle walls; estimate
  // its thickness separately from the deeper stepped entry.
  const dx = ring[1][0] - ring[0][0], dz = ring[1][1] - ring[0][1]
  const offset = 0.61 * 4096 / (TILE * Math.hypot(dx, dz))
  const [a, b] = ring.map(([x, z]) => [x - dz * offset, z + dx * offset])
  const front = rowFrame(m, a, b, -0.68)
  const { face, box, length: width } = front
  const c = width / 2
  function panel(x, y, w, h, z, color) {
    face([[x, y, z], [x + w, y, z], [x + w, y + h, z], [x, y + h, z]], color)
  }
  const top = []
  ring.forEach(([x, z], i) => {
    const wall = rowFrame(m, ring[i], ring[(i + 1) % 4], -0.68)
    const w = wall.length
    wall.face([[0, -1.4, 0], [w, -1.4, 0], [w, 5.75, 0], [0, 5.75, 0]], brick)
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
  // Circular or elliptical face strips, also used for archivolts.
  function arc(x, y, rx, ry, inner, d, color, full = false, n = 18) {
    const point = (i, scale) => {
      const a = (full ? 2 : 1) * Math.PI * i / n
      return [x + Math.cos(a) * rx * scale, y + Math.sin(a) * ry * scale, d]
    }
    for (let i = 0; i < n; i++) {
      const p = [point(i, 1), point(i + 1, 1), point(i + 1, inner)]
      if (inner) p.push(point(i, inner))
      face(p, color)
    }
  }
  for (const x of [c - 2.67, c + 2.67]) {
    for (const [r, d, color] of [[0.46, 0.07, stone], [0.33, 0.08, inset], [0.21, 0.09, pane]]) {
      panel(x - r, 8.21, 2 * r, 2.04, d, color)
      arc(x, 10.25, r, r, 0, d, color)
    }
    box(x - 0.48, 8.07, 0, x + 0.48, 8.22, 0.19, edge)
  }
  const rose = 9.08
  arc(c, rose, 1.94, 2, 0, 0.14, pane, true, 64)
  for (const [radius, inner, d, color] of [[1.94, 0.91, 0.17, stone], [1.85, 0.97, 0.21, edge],
    [1.75, 0.94, 0.19, inset], [0.48, 0.52, 0.22, edge], [0.37, 0.84, 0.24, inset]]) {
    arc(c, rose, radius, radius * 1.03, inner, d, color, true, 64)
  }
  for (let i = 0; i < 16; i++) {
    const a = i * Math.PI / 8
    const pt = (x, y) => [c + x * Math.cos(a) - y * Math.sin(a),
      rose + (x * Math.sin(a) + y * Math.cos(a)) * 1.03, 0.2]
    face([pt(0.4, -0.07), pt(1.34, -0.04), pt(1.34, 0.04), pt(0.4, 0.07)], stone)
    face([pt(1.34, -0.04), pt(1.68, -0.16), pt(1.68, 0.16), pt(1.34, 0.04)], stone)
  }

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
    arc(x, 12.94, 0.164, 0.205, 0, 0.128, inset, false, 8)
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
