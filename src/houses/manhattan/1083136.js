import { rowFrame } from '../../row-frame.js'
import { panel } from '../../kit/panel.js'
import { roofCap } from '../../kit/roofs.js'

const granite = 0x493e40, seam = 0x2a2428, bronze = 0x392f30
const ivory = 0xe3d8c4, brick = 0x886c62, roof = 0x776f68

function entrance(f, l, r, n) {
  const { box, face } = f
  const h = 2.83, d = -.81
  // Side reveals, soffit and threshold go back into the wall.
  for (const x of [l, r]) face([[x, 0, d], [x, h, d], [x, h, 0], [x, 0, 0]], seam)
  for (const y of [.035, h]) face([[l, y, d], [r, y, d], [r, y, 0], [l, y, 0]], y === h ? seam : 0x978e81)
  panel(f, l, -.55, r, .035, 0, 0x978e81)
  panel(f, l, -.55, r, h, d, bronze)
  for (let i = 0; i < n; i++) {
    const a = l + i * (r - l) / n, b = l + (i + 1) * (r - l) / n
    panel(f, a + .063, .36, b - .063, 2.61, d + .02, 0x373b40, 9.375)
    for (let j = 0; j < 13; j++) {
      const y = .415 + j * .173
      box(a + .055, y, d + .032, b - .055, y + .023, d + .076, 0xb89977)
    }
    const x = i % 2 ? a + .105 : b - .105
    box(x - .023, .85, d + .074, x + .023, 1.41, d + .177, 0xb89765)
  }
}

function street(f) {
  const { box, length: w } = f
  for (const [l, r] of [[0, 2.34], [4.19, 6.56], [11.43, w]]) {
    panel(f, l, -.55, r, 2.83, 0, granite)
    for (const y of [.29, 1.68]) panel(f, l, y, r, y + .018, .012, seam)
  }
  entrance(f, 2.34, 4.19, 2)
  entrance(f, 6.56, 11.43, 5)
  panel(f, 0, 2.83, w, 4.19, 0, granite)
  box(0, 4.07, -.13, w, 4.21, .18, seam)
  box(0, 4.2, -.92, w, 8.65, .116, 0x31292d)
  for (let i = 0; i < 26; i++) {
    const y = 4.23 + i * .171
    box(0, y, -.98, w, y + .079, .222, ivory)
  }
  // Repeat the fragmentary upper ribbon rhythm, not individual room layouts.
  for (let i = 0; i < 5; i++) {
    const y = 8.66 + i * 3.94
    panel(f, .08, y, w - .08, y + 1.95, .023, 0x354348, 9.375)
    for (let j = 0; j <= 15; j++) {
      const x = .09 + j * (w - .18) / 15
      box(x - .035, y, .025, x + .035, y + 1.95, .103, bronze)
    }
    for (const t of [0, .73, 1.94]) box(.044, y + t, .026, w - .044, y + t + .059, .12, bronze)
    box(0, y + 2, -.07, w, y + 2.083, .115, ivory)
  }
}

export function draw(batch, spec) {
  const [a, b] = spec.ring
  const f = rowFrame(batch, a, b, -.68)
  const { length: w, face, box } = f
  const u = (b[0] - a[0]) / w, v = (b[1] - a[1]) / w
  const scale = u * u + v * v
  const rim = spec.ring.map(([x, z]) => [
    ((x - a[0]) * u + (z - a[1]) * v) / scale,
    ((z - a[1]) * u - (x - a[0]) * v) / scale,
  ])
  const section = d => [3, 6].map(i => {
    const [x, z] = rim[i], [X, Z] = rim[i === 3 ? 4 : 5]
    return [x + (X - x) * (-d - z) / (Z - z), -d]
  })
  let edge = [rim[6], rim[7], rim[0], rim[1], rim[2], rim[3]], before = -.55
  for (const [depth, h] of [[4, 28.68], [18.2, 32.26], [21.9, 28.44], [28, 25.34], [30, 18.7], [null, 5.35]]) {
    const end = depth ? section(depth) : [rim[4], rim[5]]
    const top = roofCap(f, [...edge, ...end], h, roof)
    for (let i = 0; i < top.length; i++) {
      const rear = i === top.length - 2
      if (rear && depth) continue
      const p = top[i], q = top[(i + 1) % top.length]
      const y = edge.length > 2 ? (i === 2 ? 4.15 : -.55) : (i === 0 ? before : -.55)
      face([[p[0], y, p[2]], [q[0], y, q[2]], q, p], brick, 0, i % 2 ? .86 : 1)
    }
    before = h
    edge = end.reverse()
  }
  box(5.93, 32.24, -17.85, 11.56, 41.14, -13.12, 0x806d62)
  street(f)
}
