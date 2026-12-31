import { TILE } from '../../geo.js'
import { wallPlan } from '../../facades.js'
import { panel } from '../../kit/panel.js'
import { rowFrame } from '../../row-frame.js'

const grade = -0.68
const slab = 0xb6725e, rib = 0xc98570, joint = 0x804e48, shadow = 0x4d3333

// The narrow pockets between head slots run down to a pale splay at
// the transfer beam. Model the curved cheek with four chords, mirrored
// across the photographed corner. The beams close the tops of the cuts.
function pier(f, l, r, bottom, top, south) {
  const a = south ? l + 0.22 : r - 1.58, b = a + 1.36
  panel(f, l, bottom, a, top, 0, rib)
  panel(f, b, bottom, r, top, 0, rib)
  const profile = [[a, 0], [a + 0.23, -0.38], [a + 0.68, -0.52], [b - 0.23, -0.38], [b, 0]]
  const high = ([x, z]) => [x, top, z]
  const toe = ([x, z]) => [x, bottom - z, z]
  for (let i = 0; i < 4; i++) {
    const p = profile[i], q = profile[i + 1]
    f.face([toe(p), toe(q), high(q), high(p)], rib, 0, [0.88, 0.99, 0.93, 0.68][i])
    if (i) f.face([[a, bottom, 0], toe(q), toe(p)], 0xe2ac90)
  }
  for (const x of [l, r]) {
    if (x === 0 || x === f.length) continue // the adjoining elevation closes this edge
    f.face([[x, bottom, 0], [x, top, 0], [x, top, -1.18], [x, bottom, -1.18]], joint, 0, 0.81)
  }
}

function curtain(f, height, n, south) {
  const { length, box } = f
  const pitch = length / (n + 0.55)
  const axis = i => (i + 0.72) * pitch
  // Pier cheeks line both jambs. Reuse the beam soffits and plinths
  // as heads and sills instead of laying reveals over those faces.
  // The cap lands exactly on the mapped penthouse bases.
  panel(f, 0, -1.32, length, height, -1.25, shadow)
  box(0, height - 1.92, -1.18, length, height - 0.14, 0, slab)
  box(0, height - 0.14, -1.3, length, height - 0.024, 0.11, joint)
  box(0, 5.77, -1.18, length, 7.65, 0, slab)
  const half = 0.27 * pitch
  for (let i = 0; i <= n; i++) {
    const l = i ? axis(i - 1) + half : 0
    const r = i === n ? length : axis(i) - half
    const service = south && i === n - 1
    pier(f, l, r, 7.65, height - 1.92, south)
    if (!service) {
      const end = south && i === n - 2 ? r - 0.72 : r
      box(l, -1.32, -1.18, end, 0.14, 0, joint)
      pier(f, l, end, 0.14, 5.77, south)
    }
    if (i === n) continue
    const a = r, b = axis(i) + half
    box(a, height - 5.6, -1.18, b, height - 3.96, 0, slab)
    panel(f, a, height - 3.96, b, height - 1.92, -0.56, 0x302e37, 9.375)
    // Blind vertical strips dominate. Only the return shows a stack of windows.
    const windowed = !south && i >= 3
    const paired = south && i >= 2 && i <= 6
    const inset = paired || windowed ? -0.39 : -0.09
    box(a, 7.65, -1.18, b, height - 5.6, inset, slab)
    for (let j = 0; j < 9; j++) {
      const y = 7.65 + (height - 13.25) * j / 9
      panel(f, a, y, b, y + 0.92, inset + 0.049, 0xa66154)
      if (windowed) {
        panel(f, a + 0.18, y + 1, b - 0.18, y + 3.1, inset + 0.05, 0x414451, 9.375)
        box(a + 0.1, y + 0.91, inset, b - 0.1, y + 1, inset + 0.2, rib)
      }
    }
    if (paired) {
      box(axis(i) - 0.12, 7.65, inset, axis(i) + 0.12, height - 5.6, 0, rib)
    } else if (!windowed) panel(f, axis(i) - 0.045, 7.65, axis(i) + 0.045, height - 5.6, inset + 0.085, 0x92584d)
    if (south && i === n - 2) {
      const end = axis(i + 1) + half, center = (a + end) / 2
      panel(f, a - 0.72, -1.32, end, 5.77, -0.84, 0x343a40, 9.375)
      panel(f, center, 0, end - 0.12, 5.43, -0.77, 0x94a4aa)
      box(center - 0.1, -0.2, -0.85, center + 0.1, 5.77, -0.67, shadow)
      for (let j = 1; j < 16; j++) panel(f, a - 0.72, j / 3, center, j / 3 + 0.055, -0.80, 0x2b2e34)
    } else if (!service) {
      if (!south && (i === 1 || i === 2)) {
        panel(f, a, -1.32, b, 1.88, -0.78, 0x302e37, 9.375)
        panel(f, a, 1.88, b, 5.77, -0.12, slab)
        f.face([[a, 1.88, -0.12], [b, 1.88, -0.12], [b, 1.88, -0.78], [a, 1.88, -0.78]], shadow)
      } else if (south ? i < 2 : i === 0) {
        box(a, -1.32, -1.18, b, 5.77, -0.12, slab)
      } else {
        panel(f, a, 0.14, b, 5.77, -1.07, 0x363840, 9.375)
        box(a, -1.32, -1.18, b, 0.14, 0, joint)
        box(axis(i) - 0.23, 5.64, -0.06, axis(i) + 0.23, 5.91, 0.32, shadow)
      }
    }
  }
}

export function draw(m, { ring, fit: { height, bays } }) {
  const points = ring.map(pair => pair.map(t => t * TILE / 4096))
  m.flat(points, height + grade, 0x938785, 5)
  curtain(rowFrame(m, ring[0], ring[1], grade), height, bays, true)
  curtain(rowFrame(m, ring[1], ring[2], grade), height, 10, false)
  // Use shared facade shading on the two unpictured walls.
  for (const i of [2, 3]) {
    const [x, z] = points[i], [u, v] = points[(i + 1) % 4]
    const w = Math.hypot(u - x, v - z)
    const plan = wallPlan(w, height + grade, 1, w, 12, 0, 'side')
    const l = plan.left, r = l + plan.bays
    m.quad(m.vertex(x, -2, z, slab, 0.72, plan.code, l), m.vertex(u, -2, v, slab, 0.72, plan.code, r),
      m.vertex(u, height + grade, v, slab, 0.94, plan.code, r), m.vertex(x, height + grade, z, slab, 0.94, plan.code, l))
  }
}
