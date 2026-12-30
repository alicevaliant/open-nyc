import { TILE } from '../../geo.js'
import { wallPlan } from '../../facades.js'
import { rowFrame } from '../../row-frame.js'

const grade = -0.68
const slab = 0xb6725e, rib = 0xc98570, joint = 0x804e48, shadow = 0x4d3333

function curtain({ length, face, box }, height, n, south) {
  const pitch = length / (n + 0.55)
  const axis = i => (i + 0.72) * pitch
  function sheet(l, y, r, h, z, color, kind = 0) {
    face([[l, y, z], [r, y, z], [r, h, z], [l, h, z]], color, kind)
  }
  function recess(l, y, r, h, depth, glass) {
    const corners = [[l, y], [r, y], [r, h], [l, h]]
    for (let i = 0; i < 4; i++) {
      const a = corners[i], b = corners[(i + 1) % 4]
      face([[...a, 0], [...b, 0], [...b, -depth], [...a, -depth]], i === 2 ? shadow : joint, 0, i ? 0.78 : 1)
    }
    sheet(l, y, r, h, -depth, glass, 9.375)
  }
  // Continuous head and transfer beam. The cap lands exactly on the mapped penthouse bases.
  sheet(0, -1.32, length, height, -1.25, shadow)
  box(0, height - 1.92, -1.18, length, height - 0.14, 0, slab)
  box(0, height - 0.14, -1.3, length, height - 0.024, 0.11, joint)
  box(0, height - 5.6, -1.18, length, height - 3.96, 0, slab)
  box(0, 5.77, -1.18, length, 7.65, 0, slab)
  const half = 0.27 * pitch
  for (let i = 0; i <= n; i++) {
    const l = i ? axis(i - 1) + half : 0
    const r = i === n ? length : axis(i) - half
    const mid = (l + r) / 2
    const service = south && i === n - 1
    // A slim blade splits each pier into a lit face and a deep upright groove.
    box(l, height - 3.96, -1.18, r, height - 1.92, 0, rib)
    box(l, 7.65, -1.18, r, height - 5.6, 0, rib)
    if (!service) box(l, -1.32, -1.18, south && i === n - 2 ? r - 0.72 : r, 5.77, 0, rib)
    box(mid - 0.14, service ? 5.77 : -1.32, -0.04, mid + 0.14, height - 0.14, 0.21, rib)
    sheet(mid - 0.25, 7.65, mid - 0.15, height - 1.92, 0.022, joint)
    for (let j = 1; j < 20; j++) {
      const y = 7.65 + (height - 13.25) * j / 20
      sheet(l, y, r, y + 0.04, 0.04, 0xa76657)
    }
    if (i === n) continue
    const a = r, b = axis(i) + half
    recess(a, height - 3.96, b, height - 1.92, 0.56, 0x302e37)
    // Blind vertical strips dominate. Only the return shows a stack of windows.
    const windowed = !south && i >= 3
    const inset = (south && i >= 2 && i <= 6) || windowed ? -0.39 : -0.09
    box(a, 7.65, -1.18, b, height - 5.6, inset, slab)
    for (let j = 0; j < 9; j++) {
      const y = 7.65 + (height - 13.25) * j / 9
      sheet(a, y, b, y + 0.92, inset + 0.049, 0xa66154)
      if (windowed) {
        sheet(a + 0.18, y + 1, b - 0.18, y + 3.1, inset + 0.05, 0x414451, 9.375)
        box(a + 0.1, y + 0.91, inset, b - 0.1, y + 1, inset + 0.2, rib)
      }
    }
    if (!windowed) sheet(axis(i) - 0.045, 7.65, axis(i) + 0.045, height - 5.6, inset + 0.085, 0x92584d)
    if (south && i === n - 2) {
      const end = axis(i + 1) + half, center = (a + end) / 2
      recess(a - 0.72, -0.2, end, 5.77, 0.84, 0x343a40)
      sheet(center, 0, end - 0.12, 5.43, -0.77, 0x94a4aa)
      box(center - 0.1, -0.2, -0.85, center + 0.1, 5.77, -0.67, shadow)
      for (let j = 1; j < 16; j++) sheet(a - 0.72, j / 3, center, j / 3 + 0.055, -0.62, 0x212328)
    } else if (!(south && i === n - 1)) {
      if ((south && i < 2) || (!south && i < 3)) box(a, -1.32, -1.18, b, 5.77, -0.12, slab)
      else {
        recess(a, 0.14, b, 5.77, 1.07, 0x363840)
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
