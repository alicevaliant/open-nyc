import { rowFrame } from '../../row-frame.js'
import { bars } from '../../kit/bars.js'
import { sashFrame } from '../../kit/sash.js'
import { traceryBar } from '../../kit/rake.js'
import { panel } from '../../kit/panel.js'
import { lettering } from '../../lettering.js'

const stone = 0xd7d1c5, reveal = 0xaaa396, metal = 0x554e4a, seam = 0x383435
const rail = 0x4c4541, silver = 0xbab7af, pane = 0x273134

// d is positive into the building, normal to the long left street wall.
// The lower central strip starts behind the open entrance court.
function roofs({ face, box }) {
  function span(rows, skirt = true) {
    for (let i = 1; i < rows.length; i++) {
      const [a, b] = rows[i - 1], [c, d] = rows[i]
      const point = ([x, depth, y]) => [x, y, -depth]
      face([a, b, d, c].map(point), 0x908c82, 5)
      if (!skirt) continue
      for (const [p, q] of [[a, c], [d, b]]) {
        const [x, y, z] = point(p), [X, Y, Z] = point(q)
        face([[x, 3, z], [X, 3, Z], [X, Y, Z], [x, y, z]], reveal)
      }
    }
  }
  span([
    [[0, 0, 3.563], [20.641, 0, 3.563]],
    [[-0.068, 4.168, 3.917], [20.443, 4.168, 3.917]],
    [[-0.219, 13.381, 4.7], [20.443, 13.381, 4.7]],
    [[-0.437, 26.715, 3.572], [20.443, 27.001, 3.548]],
  ])
  span([
    [[20.443, 4.168, 3.414], [25.246, 4.446, 3.438]],
    [[20.443, 11.849, 4.094], [25.468, 11.849, 4.094]],
    [[20.443, 19.014, 3.786], [25.683, 19.014, 3.786]],
    [[20.443, 27.001, 3.443], [25.643, 27.072, 3.44]],
  ], false)
  span([
    [[25.445, 0.278, 3.769], [35.13, 0.198, 3.763]],
    [[25.246, 4.446, 4.053], [35.103, 4.446, 4.053]],
    [[25.404, 9.713, 4.411], [35.07, 9.713, 4.411]],
    [[25.683, 19.014, 3.785], [35.011, 19.212, 3.772]],
  ])
  // Only the three separate clusters are represented, not individual machinery.
  for (const [l, d, w, depth, h] of [[3.72, 16.44, 1.2, 1.43, 5.43], [14.57, 16.49, 1.18, 1.3, 5.49], [26.83, 12.076, 1.814, 3.02, 6.14]]) {
    box(l, 3.88, -d - depth, l + w, h - 0.092, -d, 0x857e72)
    box(l - 0.04, h - 0.092, -d - depth - 0.041, l + w + 0.04, h, -d + 0.041, 0xbab7b0)
  }
}

// The front and return have different rib pitches. Unseen walls retain the
// split between stone and dark coping, not an invented series of openings.
function wall(f, h, count = 0) {
  const { box, length: w } = f
  box(0, -1.4, -0.29, w, 3.18, 0, stone)
  box(0, 3.18, -0.289, w, h, 0.009, metal)
  if (!count) return
  box(0, 3.146, -0.094, w, 3.208, 0.046, seam)
  for (let j = 0; j <= count; j++) {
    const x = j === count ? w : j * w / count + (count === 20 ? j * 0.006 : 0)
    box(Math.max(x - 0.029, 0), 3.099, -0.011, Math.min(x + 0.029, w), h + 0.014, 0.068, seam)
  }
  panel(f, 0, 2.717, w, 2.734, 0.007, reveal)
  for (let x = 1.85; x < w; x += 1.85) panel(f, x, 0.12, x + 0.012, 3.14, 0.008, 0xbfb8ad)
}

function screenedLight(f, left) {
  const width = 0.843, bottom = 1.07, top = 2.67, right = left + width
  panel(f, left, bottom, right, top, -0.127, 0x8e9088, 9.365)
  sashFrame(f, left, bottom, right, top, {
    stiles: [0.033, -0.13, -0.032, rail],
    rails: [0.033, -0.128, -0.029, metal], at: [bottom, 1.428, top - 0.033], inset: 0.033,
  })
  // Clip the two directions of mesh just inside the frame, ahead of the glass.
  const height = top - bottom, inset = 0.03, pitch = 0.066
  for (let t = 2 * pitch; t < height + width - pitch; t += pitch) {
    const a = Math.max(inset, t - height + inset), b = Math.min(t - inset, width - inset)
    for (const dir of [-1, 1]) {
      const x = dir === 1 ? left : right
      traceryBar(f, [x + dir * a, bottom + t - a], [x + dir * b, bottom + t - b], 0.007, -0.046 + dir * 0.002, 0x85847e)
    }
  }
}

function courtWindow(f) {
  const { box, length: w } = f
  // The nearer light is seen through the closely spaced part of the gate.
  box(0, -1.4, -0.36, w, 1.07, 0, stone)
  box(0, 1.07, -0.36, 0.446, 2.67, 0, stone)
  box(1.289, 1.07, -0.36, 2.296, 2.67, 0, stone)
  box(3.139, 1.07, -0.36, w, 2.67, 0, stone)
  box(0, 2.67, -0.36, w, 3.18, 0, stone)
  for (const x of [0.446, 2.296]) {
    screenedLight(f, x)
    const vent = x + 1.196
    box(vent, 2.25, -0.015, vent + 0.31, 2.576, 0.126, silver)
    panel(f, vent + 0.031, 2.317, vent + 0.279, 2.548, 0.13, seam)
    bars(f, { x: vent + 0.062, count: 4, pitch: 0.062 }, [[0.009, 2.317, 2.548, 0.121, 0.146, silver]])
  }
  box(0, 3.18, -0.29, w, 4.79, 0.014, metal)
  for (let j = 0; j < 9; j++) {
    const x = j === 0 ? 0 : j * w / 9 - 0.151
    box(x, 3.098, -0.024, x + 0.053, 4.802, 0.069, seam)
  }
}

function doorway(f) {
  const { box, length: w } = f
  box(0, 2.649, -0.36, w, 3.18, 0, stone)
  box(0, 3.18, -0.376, w, 4.115, 0.011, metal)
  box(0, 4.115, -0.386, w, 4.203, 0.024, silver)
  // Only the upper part of the left bay can be seen through the gate.
  // Continue the dark framing across the obscured door pair.
  box(0, -1.4, -0.32, w, 0.344, 0, reveal)
  for (const x of [0, w - 0.75]) box(x, 0.344, -0.32, x + 0.75, 2.649, 0, stone)
  panel(f, 0.75, 0.344, w - 0.75, 2.649, -0.188, pane, 9.265)
  for (const x of [0.782, 1.491, w / 2, w - 1.491, w - 0.782]) box(x - 0.038, 0.344, -0.201, x + 0.038, 2.649, -0.084, rail)
  for (const y of [0.38, 1.335, 2.566]) box(0.75, y, -0.202, w - 0.75, y + 0.072, -0.073, rail)
  for (const x of [w / 2 - 0.11, w / 2 + 0.11]) box(x - 0.012, 1.214, -0.132, x + 0.012, 1.531, -0.022, silver)
}

function gates(f) {
  // Wider gaps at the two walls. Read the closer groups as one screen
  // each; the photograph doesn't resolve the individual folding leaves.
  const { box, length: w } = f
  for (const [l, mid, r, n, m] of [[0.035, 0.575, 1.564, 4, 14], [3.406, 3.81, w - 0.04, 7, 8]]) {
    for (const x of [l, mid, r]) box(x - 0.03, 0.152, -0.072, x + 0.03, 3.14, -0.018, rail)
    for (const [a, b, gaps] of [[l, mid, n], [mid, r, m]]) {
      bars(f, { x: a, span: b - a, divisions: gaps, first: 1, count: gaps - 1 },
        [[0.011, 0.163, 3.14, -0.039, -0.017, rail]])
    }
    for (const y of [0.417, 1.123, 1.509, 2.62]) box(l, y, -0.026, r, y + 0.044, 0.021, rail)
  }
}

function court(f) {
  const { face, box } = f
  const point = (u, v, extra = 0) => [20.641 + 4.804 * u - 0.199 * v, 0.154 + 0.19 * v + extra, -0.278 * u - 4.17 * v]
  for (let i = 0; i < 12; i++) {
    const a = i / 12, b = (i + 1) / 12
    face([point(0, a), point(1, a), point(1, b), point(0, b)], i % 2 ? 0xb96750 : 0xb36149)
  }
  face([point(0, 0), point(1, 0), [25.445, 0, 0.62], [20.641, 0, 0.62]], 0xc4b6a2)
  // Low bed, inside the left wall. Vary the top, not the position of the bed.
  face([point(0.237, 0.09), point(0.237, 0.98), point(0.237, 0.98, 0.113), point(0.237, 0.09, 0.113)], reveal)
  for (let i = 0; i < 9; i++) {
    const z = -0.456 - 0.396 * i, x = 20.697 - 0.018 * i, top = 0.949 + i * 0.033 + (i % 3) * 0.08
    box(x, 0.213, z - 0.428, x + 0.918, top, z, [0x4c633d, 0x576b41, 0x52693d][i % 3])
    box(x + 0.122, top, z - 0.365, x + 0.795, top + 0.111, z - 0.042, 0x647b4a)
  }
}

function bookDrop(f) {
  const { box, face } = f
  box(0.27, -0.044, 0.118, 1.255, 1.482, 1.163, silver)
  box(0.317, 0.008, 1.147, 1.21, 1.042, 1.192, 0x7f7872)
  box(0.32, 1.068, 1.142, 1.205, 1.387, 1.249, rail)
  box(0.39, 1.168, 1.229, 1.139, 1.253, 1.28, 0x29272c)
  box(0.417, 1.146, 1.252, 1.112, 1.18, 1.325, silver)
  panel(f, 0.636, 0.751, 0.872, 1.032, 1.207, 0xeee9db)
  const label = { face: (p, c) => face(p.map(([x, y, z]) => [1.255 + z, y, 0.645 - x]), c) }
  lettering(label, 'BOOK DROP', 0, 1.225, 0.012, 0.604, 0.083, seam, 1, 0)
}

function banner({ box, face }) {
  const x = 2.246
  for (const y of [3.06, 4.331]) box(x - 0.146, y, 0, x + 0.146, y + 0.085, 0.268, seam)
  box(x - 0.045, 2.76, 0.18, x + 0.045, 5.361, 0.27, silver)
  box(x - 0.04, 5.193, 0.244, x + 0.04, 5.268, 2.005, silver)
  // Sections of the folded orange and red cloth, without the printed logo.
  const rows = [
    [[x, 5.194, 0.37], [x, 5.194, 1.807]],
    [[x - 0.178, 4.68, 0.627], [x - 0.121, 4.557, 1.94]],
    [[x - 0.038, 3.934, 0.757], [x - 0.19, 4.003, 2.027]],
    [[x + 0.132, 3.778, 0.953], [x - 0.084, 3.836, 1.927]],
    [[x + 0.081, 2.902, 0.936], [x - 0.013, 3.445, 1.692]],
  ]
  for (let i = 1; i < rows.length; i++) {
    const [a, b] = rows[i - 1], [c, d] = rows[i]
    face([a, b, d, c], [0, 0xce5e2d, 0xdc752d, 0x9c3030, 0xb6272c][i])
  }
}

export function draw(m, { ring }) {
  const edge = (i, j = (i + 1) % ring.length) => rowFrame(m, ring[i], ring[j], -0.68)
  const left = edge(0), right = edge(4)
  wall(left, 4.79, 46)
  wall(right, 4.49, 20)
  courtWindow(edge(1))
  doorway(edge(2))
  wall(edge(3), 4.49, 9)
  wall(edge(5), 4.49)
  wall(edge(6), 4.49)
  wall(edge(7), 4.2)
  wall(edge(8), 4.73)
  wall(edge(9), 4.79)
  roofs(left)
  court(left)
  gates(edge(1, 4))
  const end = left.length
  left.box(end - 1.22, 1.349, -0.03, end - 0.774, 1.994, 0.041, rail)
  for (let i = 0; i < 6; i++) panel(left, end - 1.155, 1.426 + i * 0.083, end - 0.842, 1.438 + i * 0.083, 0.05, reveal)
  lettering(left, '1971', end - 1.059, 0.467, 0.023, 0.72, 0.21, 0x79604a, 0.7, 0)
  for (const [name, start, step] of [['SOUNDVIEW', 1.142, 0.499], ['BRANCH', 6.5, 0.485]]) {
    for (const [i, ch] of [...name].entries()) {
      lettering(right, ch, start + i * step, 2.208, 0.034, ch === 'I' ? 0.055 : 0.24, 0.328, 0x73513a, 0.64, 0)
    }
  }
  banner(right)
  bookDrop(right)
}
