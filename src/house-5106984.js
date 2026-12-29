import { rowFrame } from './row-frame.js'
import { lettering } from './lettering.js'

// Temple Emanu-El, Post Avenue. The captioned view looks across the
// street-left corner, almost down the front wall. +z points to the street.
const green = 0x37655e, lap = 0x284644, white = 0xeeeae1, shadow = 0xaeb6bd,
  lining = 0xd3d7d9, metal = 0x443e36, roof = 0x554f49, glass = 0x4b5961

function panel({ face }, l, y, r, h, z, color, kind = 0, light = 1) {
  face([[l, y, z], [r, y, z], [r, h, z], [l, h, z]], color, kind, light)
}

// Keep the arch clear, including the return to the glass. The wide side
// opening continues below the neighboring roof in the photograph.
function arch(f, x, sill, spring, radius, side = false) {
  const { face, box } = f
  const circle = sill === null, z = -0.12, rim = radius + 0.087
  const at = (a, r, d) => [x + r * Math.cos(a), spring + r * Math.sin(a), d]
  const pane = side ? 0xb3ab94 : glass
  for (let i = 0; i < (circle ? 32 : 16); i++) {
    const a = (i * Math.PI) / 16, b = ((i + 1) * Math.PI) / 16
    const far = spring + (i < 16 ? 1 : -1) * (rim + 0.03)
    const edge = (angle) => [x + rim * Math.cos(angle), far, 0]
    face([edge(a), edge(b), at(b, rim, 0), at(a, rim, 0)], green)
    face([at(a, rim, 0), at(b, rim, 0), at(b, rim, 0.047), at(a, rim, 0.047)], lining)
    face([at(a, rim, 0.047), at(b, rim, 0.047), at(b, radius, 0.047), at(a, radius, 0.047)], white)
    face([at(a, radius, 0.047), at(b, radius, 0.047), at(b, radius, z), at(a, radius, z)], shadow)
    face([[x, spring, z], at(a, radius, z), at(b, radius, z)], pane, 9.375)
  }
  if (circle) return
  const l = x - radius, r = x + radius
  panel(f, l, sill, r, spring, z, pane, 9.375)
  box(l - 0.087, sill, z, l, spring, 0.047, white)
  box(r, sill, z, r + 0.087, spring, 0.047, white)
  box(l - 0.12, sill - 0.07, z, r + 0.12, sill, 0.092, white)
  for (const y of side ? [5.17, spring] : [3.54, 5.83]) {
    box(l, y, z, r, y + 0.052, -0.042, lining)
  }
  if (!side) panel(f, x - 0.018, sill, x + 0.018, 5.84, z + 0.018, 0x71644e)
}

function cladding(f, width, holes) {
  const low = 0.98, high = 7.1
  panel(f, 0, -0.54, width, low, 0, lap)
  const levels = [low, high, ...holes.flatMap(([, b, , t]) => [b, t])].sort((a, b) => a - b)
  for (let i = 1; i < levels.length; i++) {
    const y = levels[i - 1], h = levels[i]
    if (y === h) continue
    const edges = [0, width]
    for (const [a, b, c, t] of holes) if (y < t && h > b) edges.push(a, c)
    edges.sort((a, b) => a - b)
    for (let j = 1; j < edges.length; j += 2) {
      const a = edges[j - 1], b = edges[j]
      panel(f, a, y, b, h, 0, green)
      for (let k = 1; k < 43; k++) {
        const v = low + k * 0.144
        if (v >= y && v < h) panel(f, a, v, b, v + 0.022, 0.013, lap)
      }
    }
  }
}

function entry(f) {
  const { face, box } = f
  // The post masks most of the entry. Only the recessed grey plane,
  // layered white head and small flanking plaque are read here.
  panel(f, 4.98, 1.18, 7.18, 4.13, -0.31, 0x666d74)
  for (const x of [4.98, 7.18]) {
    face([[x, 1.18, -0.31], [x, 4.13, -0.31], [x, 4.13, 0], [x, 1.18, 0]], shadow)
    box(x - 0.058, 1.18, -0.02, x + 0.058, 4.13, 0.069, white)
  }
  box(4.88, 3.92, -0.32, 7.28, 4.13, 0.11, lining)
  box(4.79, 4.1, -0.03, 7.37, 4.19, 0.19, white)
  box(4.21, 2.21, 0, 4.82, 3.28, 0.071, 0xb3a68e)
  panel(f, 4.26, 2.27, 4.77, 3.22, 0.08, 0x71604c)
  face([[4.21, 3.28, 0.072], [4.82, 3.28, 0.072], [4.515, 3.46, 0.072]], lining)
}

function exterior(f, side, opposite) {
  const { box } = f
  const arched = (x) => [x - 0.537, 2.1, x + 0.537, 6.5]
  cladding(f, f.length, [arched(1.2), arched(10.91), [4.98, 1.18, 7.18, 4.13], [5.183, 4.823, 6.977, 6.677]])
  for (const x of [1.2, 10.91]) arch(f, x, 2.1, 5.933, 0.45)
  arch(f, 6.08, null, 5.75, 0.81)
  entry(f)
  const x = side.length - 2.4
  cladding(side, side.length, [[x - 0.817, 2.1, x + 0.817, 6.47]])
  arch(side, x, 2.1, 5.623, 0.73, true)
  panel(opposite, 0, -0.54, opposite.length, 7.1, 0, green)
  for (const wall of [f, side, opposite]) {
    const w = wall.length
    panel(wall, 0, 7.1, w, 9.15, 0, lining)
    for (let a = 0.055; a < w - 0.04; a += 0.137) {
      panel(wall, a, 7.1, a + 0.031, 8.68, 0.014, shadow)
    }
    wall.box(0, 8.58, 0, w, 8.68, 0.081, white)
    wall.box(0, 8.73, 0, w, 9.03, 0.144, lining)
    wall.box(0, 9.03, 0, w, 9.16, 0.187, white)
  }
  box(-0.058, 0.04, -0.12, 0.061, 7.1, 0.079, lap)
  box(-0.058, 7.1, -0.12, 0.061, 8.76, 0.079, white)
}

function column({ face, box }, x) {
  box(x - 0.49, 1.18, 1.32, x + 0.49, 1.39, 2.31, shadow)
  const turns = [[0.46, 1.39], [0.44, 1.51], [0.424, 1.55], [0.378, 6.72],
    [0.403, 6.76], [0.402, 6.83], [0.437, 7.1]]
  for (let i = 0; i < 20; i++) {
    const point = (j, k) => {
      const [r, y] = turns[k], a = j * Math.PI / 10
      return [x + r * Math.sin(a), y, 1.815 + r * Math.cos(a)]
    }
    for (let k = 1; k < turns.length; k++) {
      face([point(i, k - 1), point(i + 1, k - 1), point(i + 1, k), point(i, k)],
        k === 4 ? shadow : white, 0, 0.87 - 0.108 * Math.sin(i * Math.PI / 10))
    }
  }
}

function portico(f) {
  const { box, face } = f
  box(2.23, -0.53, -0.02, 10.05, 1.18, 2.34, shadow)
  for (let i = 0; i < 7; i++) {
    const y = 1.18 - (i + 1) * 0.152, z = 2.34 + i * 0.248
    box(2.23, -0.53, z, 10.05, y, z + 0.248, 0x98938b)
    box(2.23, y - 0.048, z, 10.05, y, z + 0.273, lining)
  }
  for (const x of [2.31, 9.97]) {
    for (let i = 0; i <= 13; i++) {
      const z = 0.14 + i * 0.158
      box(x - 0.023, 1.18, z, x + 0.023, 2.14, z + 0.041, metal)
    }
    box(x - 0.038, 2.14, 0.1, x + 0.038, 2.19, 2.27, metal)
  }
  column(f, 2.99)
  column(f, 9.29)
  box(2.26, 7.1, 0, 10, 8.44, 2.22, lining)
  for (let x = 2.32; x < 9.96; x += 0.125) panel(f, x, 7.1, x + 0.02, 8.44, 2.229, shadow)
  lettering(f, 'TEMPLE EMANU-EL', 6.14, 7.49, 2.263, 7.19, 0.437, 0x332c29, 1.08, 0)
  box(2.2, 8.4, 0, 10.08, 8.55, 2.28, white)
  box(2.16, 8.55, 0, 10.12, 8.81, 2.34, lining)
  box(2.05, 8.81, 0, 10.23, 8.94, 2.46, white)
  box(2.16, 8.94, 0, 10.12, 9.18, 2.26, shadow)
  face([[1.96, 9.02, 2.36], [10.32, 9.02, 2.36], [6.14, 10.78, 2.36]], lining)
  for (let i = 1; i <= 10; i++) {
    const y = 9.02 + i * 0.149, w = (10.78 - y) / 0.421
    panel(f, 6.14 - w, y, 6.14 + w, y + 0.018, 2.37, shadow)
  }
  box(2.04, 8.94, 0.04, 10.24, 9.03, 2.405, white)
  for (const x of [1.96, 10.32]) {
    const a = [x, 9.12, 2.52], b = [6.14, 10.88, 2.52]
    face([a, b, [6.14, 10.88, -3.83], [x, 9.12, -3.83]], roof)
    face([a, b, [6.14, 10.72, 2.52], [x, 8.96, 2.52]], white)
    face([[x, 8.96, 2.52], [6.14, 10.72, 2.52], [6.14, 10.72, 2.36], [x, 8.96, 2.36]], shadow)
  }
  // Two small round-headed tablets; the marks are not legible enough
  // to transcribe an inscription.
  for (const x of [5.886, 6.394]) {
    box(x - 0.235, 9.33, 2.37, x + 0.235, 9.94, 2.417, 0xb4ad9a)
    for (let i = 0; i < 8; i++) {
      const p = (j) => [x + 0.235 * Math.cos(j * Math.PI / 8), 9.94 + 0.235 * Math.sin(j * Math.PI / 8), 2.417]
      face([[x, 9.94, 2.417], p(i), p(i + 1)], 0xb4ad9a)
    }
    for (let i = 0; i < 5; i++) {
      const y = 9.43 + i * 0.112
      panel(f, x - 0.084, y, x + 0.084, y + 0.048, 2.431, 0x837b6f)
    }
  }
}

function crossing({ face }) {
  // A short transverse ridge under the drum meets the long roof. The
  // latter continues to the slightly skewed rear gable, not to the porch.
  const peak = [6.04, 11.75, -3.84], end = [6.04, 11.75, -23.86]
  const backL = [-0.466, 9.15, -23.725], backR = [12.212, 9.28, -23.992]
  face([[-0.466, -0.54, -23.725], [12.212, -0.54, -23.992], backR, backL], green)
  face([backL, backR, end], lining)
  face([[6.04, 11.75, -3.84], [-0.18, 9.26, -3.84], [12.42, 9.2, -3.84]], shadow)
  // Fascia returns close the skew between the eave lines and side walls.
  for (const [x, h, q] of [[-0.18, 9.26, backL], [12.42, 9.2, backR]]) {
    face([[x, h, -3.84], q, [q[0], 9.11, q[2]], [x, 9.11, -3.84]], white)
  }
  for (const x of [-0.31, 12.49]) {
    const inner = x < 0 ? 0.05 : 12.24
    face([[x, 9.22, 0.15], [x, 9.22, -7.83], [inner, 9.14, -7.83], [inner, 9.14, 0.15]], shadow)
  }
  face([[-0.31, 9.22, 0.15], [12.49, 9.22, 0.15], [12.49, 9.12, 0.15], [-0.31, 9.12, 0.15]], white)
  face([[-0.18, 9.26, -3.84], peak, end, backL], roof, 0, 1.11)
  face([[12.42, 9.2, -3.84], peak, end, backR], roof, 0, 0.86)
  for (const z of [0.15, -7.83]) {
    face([[-0.31, 9.22, z], [12.49, 9.22, z], [12.49, 10.9, -3.84], [-0.31, 10.9, -3.84]], roof)
  }
  for (const x of [-0.31, 12.49]) {
    face([[x, 9.22, 0.15], [x, 10.9, -3.84], [x, 9.22, -7.83]], lining)
    for (const z of [0.15, -7.83]) {
      const t = x < 0 ? x - 0.03 : x + 0.03
      face([[t, 9.22, z], [t, 10.9, -3.84], [t, 10.79, -3.84], [t, 9.11, z]], white)
    }
  }
}

function drum({ face }) {
  // Each bevel ends on the same eight plan bends. Only the cap is
  // curved in section. Narrow return strips break up the upright panels.
  const profile = [
    [3.22, 9.5, lining], [3.22, 14.06, lining], [3.34, 14.15, shadow],
    [3.36, 14.24, metal], [3.45, 14.29, 0x857756], [3.46, 14.42, metal],
    [3.56, 14.5, 0xbda67c], [3.57, 14.65, metal], [3.12, 14.73, 0x908567],
  ]
  for (let i = 1; i <= 10; i++) {
    const a = i * 0.141
    profile.push([3.01 * Math.cos(a), 14.73 + 2.51 * Math.sin(a), 0xd1bc87])
  }
  profile.push([0.54, 17.27, metal], [0.45, 17.38, 0xc6a868], [0.4, 17.41, metal],
    [0.31, 17.52, 0xdbbf79], [0.23, 17.58, metal], [0.112, 17.77, 0xd6c598])
  for (let i = 0; i < 8; i++) {
    const point = (turn, j) => {
      const a = (turn - 0.5) * Math.PI / 4, [r, y] = profile[j]
      return [6.1 + r * Math.sin(a), y, -3.76 + r * Math.cos(a)]
    }
    const light = 0.93 - 0.12 * Math.sin(i * Math.PI / 4)
    for (let j = 1; j < profile.length; j++) {
      const a = point(i, j - 1), b = point(i + 1, j - 1), c = point(i + 1, j), d = point(i, j)
      face([a, b, c, d], profile[j][2], 0, light)
      if (j !== 1) continue
      const rib = (p, q, t) => [p[0] + t * (q[0] - p[0]) + 0.019 * Math.sin(i * Math.PI / 4),
        p[1], p[2] + t * (q[2] - p[2]) + 0.019 * Math.cos(i * Math.PI / 4)]
      for (let k = 1; k < 19; k++) {
        const t = k / 19, v = t + 0.016
        face([rib(a, b, t), rib(a, b, v), rib(d, c, v), rib(d, c, t)], shadow, 0, light)
      }
    }
    const top = profile.length - 1
    face([point(i, top), point(i + 1, top), [6.1, 17.84, -3.76]], metal)
  }
}

export function draw(batch, spec) {
  const { ring } = spec
  const f = rowFrame(batch, ring[0], ring[5], -0.68)
  exterior(f, rowFrame(batch, ring[7], ring[0], -0.68), rowFrame(batch, ring[5], ring[6], -0.68))
  portico(f)
  crossing(f)
  drum(f)
}
