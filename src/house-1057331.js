import { rowFrame } from './row-frame.js'

// Distances along West 112th from the east end. The low rear deck, not
// the tall classroom block, reaches the back edge of the footprint.
function envelope({ face, length: w, box }, ring) {
  const [[x, z], [u, v]] = ring
  const scale = w / ((u - x) ** 2 + (v - z) ** 2)
  const [, , c, d, e, f, g, h] = ring.map(([a, b]) => [
    scale * ((a - x) * (u - x) + (b - z) * (v - z)),
    scale * ((a - x) * (v - z) - (b - z) * (u - x)),
  ])
  function mass(plan, height, color, omitFront = false) {
    const at = ([l, depth], y) => [l, y, -depth]
    face(plan.map(p => at(p, height)), 0x797977, 5)
    for (let i = omitFront ? 1 : 0; i < plan.length; i++) {
      const a = plan[i], b = plan[(i + 1) % plan.length]
      face([at(a, -0.82), at(b, -0.82), at(b, height), at(a, height)], color, 0, [1, 0.82, 0.85, 0.92][i])
    }
  }
  mass([[0, 0], [w, 0], c, h], 25.645, wall, true)
  const between = (p, q, i, value) => {
    const t = (value - p[i]) / (q[i] - p[i])
    return p.map((a, j) => a + t * (q[j] - a))
  }
  const l = between(g, f, 1, 20.87), r = between(d, e, 1, 20.87)
  const left = between(f, e, 0, 0.9), right = between(f, e, 0, 44.4)
  mass([g, [1.6, 5.66], [1.6, 20.87], l], 41.085, wall)
  mass([[1.6, 5.66], [42.25, 5.66], [42.25, 20.87], [1.6, 20.87]], 37.245, wall)
  mass([[42.25, 5.66], d, r, [42.25, 20.87]], 41.685, wall)
  mass([l, [0.9, 20.87], left, f], 11.14, wall)
  mass([[0.9, 20.87], [44.4, 20.87], right, left], 4.065, wall)
  mass([[44.4, 20.87], r, e, right], 6.575, wall)
  for (const x of [-4.56, 1.27, 42.25, 48.11]) {
    box(x, 37.22, -20.86, x + 0.31, 42.2, -5.93, wall)
  }
}

const wall = 0x9e6b61, brick = 0x784139, joint = 0x84534a
const frame = 0x3b3535, sill = 0xbcaba1, navy = 0x263562

function panel({ face }, l, b, r, h, z, color, kind = 0) {
  face([[l, b, z], [r, b, z], [r, h, z], [l, h, z]], color, kind)
}

function opening(f, l, r, bottom, head, floor, entry) {
  const { box, face } = f
  const z = entry ? -1.27 : -0.46
  const h = entry ? head : head - (floor ? 0.65 : 0.54)
  for (const x of [l, r]) {
    face([[x, bottom, 0], [x, head, 0], [x, head, z], [x, bottom, z]], joint)
  }
  face([[l, head, z], [r, head, z], [r, head, 0], [l, head, 0]], 0x5c3a32)
  if (entry) {
    box(l, -0.8, z, r, 0.07, 0.08, sill)
    panel(f, l, 0.07, r, h, z, 0x292627)
    const mid = (l + r) / 2
    for (const a of [mid - 1.16, mid]) {
      panel(f, a + 0.05, 0.28, a + 1.11, 2.28, z + 0.03, 0x414040, 9.375)
      box(a, 0.1, z, a + 0.055, 2.36, z + 0.08, frame)
    }
    return
  }
  panel(f, l, h, r, head, z, brick)
  for (let y = h + 0.075; y < head; y += 0.085) panel(f, l, y, r, y + 0.011, z + 0.012, joint)
  box(l, bottom - 0.088, z, r, bottom + 0.03, 0.066, floor ? sill : joint)
  panel(f, l, bottom, r, h, z, floor > 1 ? 0x64809a : 0x405161, 9.375)
  // Narrow lights to either side of a much wider pane.
  for (const t of [0, 1, 2, 3, 5, 6, 7, 8, 9]) {
    const x = l + 0.04 + (r - l - 0.08) * t / 9
    box(x - 0.035, bottom, z, x + 0.035, h, z + 0.08, frame)
  }
  for (const y of [bottom, h - 0.064]) box(l, y, z, r, y + 0.064, z + 0.085, frame)
}

function canopy({ face, box }, l, r) {
  const c = (l + r) / 2, d = 3.67
  for (const x of [l, r]) {
    face([[x, 2.65, 0], [x, 2.65, d], [x, 3.4, d], [x, 3.4, 0]], navy)
    face([[x, 3.4, 0], [x, 3.4, d], [c, 3.76, d], [c, 3.76, 0]], 0x314573)
    for (const z of [1.8, d - 0.1]) box(x - 0.038, 0, z - 0.038, x + 0.038, 2.73, z + 0.038, 0xb59868)
  }
  face([[l, 3.4, d], [r, 3.4, d], [c, 3.76, d]], navy)
  box(l, 2.65, 0, r, 3.4, d, navy)
}

function frontage(f) {
  const { box, length: w } = f
  const span = (w - 2 * 1.68 + 1.27) / 5
  let previous = 0
  for (let i = 0; i < 5; i++) {
    const l = 1.68 + i * span, r = l + span - 1.27
    panel(f, previous, -0.82, l, 25.645, 0, wall)
    let last = -0.82
    for (let j = 0; j < 7; j++) {
      const entry = !j && i === 1
      const bottom = j ? 0.2 + j * 3.73 : entry ? 0.07 : 1.18
      const head = 2.586 + j * 3.73
      panel(f, l, last, r, bottom, 0, wall)
      opening(f, l, r, bottom, head, j, entry)
      box(l, head, -0.12, r, head + 0.039, 0.049, sill)
      last = head
    }
    panel(f, l, last, r, 25.645, 0, wall)
    if (i === 1) canopy(f, l - 0.1, r + 0.1)
    previous = r
  }
  panel(f, previous, -0.82, w, 25.645, 0, wall)
  box(0, 25.645, -0.29, w, 26.75, 0, wall)
  box(0, 26.65, -0.31, w, 26.77, 0.045, sill)
  for (const x of [0, w - 0.25]) box(x, 25.645, -5.66, x + 0.25, 26.75, -0.29, wall)
  for (let i = 0; i < 7; i++) {
    const y = 2.586 + 3.73 * i
    for (let j = 1; j <= 6; j++) panel(f, 0, y + j * 0.18, w, y + j * 0.18 + 0.011, 0.018, joint)
  }
}

export function draw(batch, { ring }) {
  const f = rowFrame(batch, ring[0], ring[1], -0.68)
  envelope(f, ring)
  frontage(f)
}
