import { rowFrame } from '../../row-frame.js'
import { sashFrame } from '../../kit/sash.js'
import { panel } from '../../kit/panel.js'
import { roofCap } from '../../kit/roofs.js'

const granite = 0x493e40, seam = 0x2a2428, bronze = 0x392f30
const ivory = 0xe3d8c4, brick = 0x886c62, roof = 0x776f68

const joint = 0x746567
const slabs = [
  [-.55, .235, granite], [.235, .258, joint], [.258, 1.61, granite],
  [1.61, 1.633, joint], [1.633, 2.83, granite],
]

function entrance(f, l, r, n) {
  const { box, face } = f
  const h = 2.83, d = -.81
  // The joints turn into the stone jambs. Dark lining at the back.
  for (const x of [l, r]) {
    for (const [y, top, color] of slabs) {
      const b = Math.max(.035, y)
      face([[x, b, -.63], [x, top, -.63], [x, top, 0], [x, b, 0]], color, 0, .73)
    }
  }
  for (const y of [.035, h]) face([[l, y, d], [r, y, d], [r, y, 0], [l, y, 0]], y === h ? seam : 0x978e81)
  panel(f, l, -.55, r, .035, 0, 0x978e81)
  panel(f, l, .035, r, h, d, seam)

  // The broad opening has a much wider dark margin than a leaf stile.
  const pitch = .82, margin = (r - l - n * pitch) / 2
  sashFrame(f, l, .035, r, h, { stiles: [margin, d, -.63, bronze] })
  box(l + margin, 2.65, d, r - margin, h, -.63, bronze)
  const rails = Array.from({ length: 13 }, (_, j) => .405 + j * .177)
  for (let i = 0; i < n; i++) {
    const a = l + margin + i * pitch, b = a + pitch
    panel(f, a + .058, .38, b - .058, 2.565, d + .02, n === 2 ? 0x191721 : 0x513735, 9.375)
    sashFrame(f, a + .004, .045, b - .004, 2.64, {
      stiles: [.055, d, -.713, bronze],
      rails: [.031, -.782, -.728, n === 2 ? 0x867571 : 0xe1cdb2], at: rails, inset: .05,
    })
    box(a + .059, .045, d, b - .059, .38, -.735, 0x49383a)
    box(a + .059, 2.565, d, b - .059, 2.64, -.735, bronze)
  }
}

// The stripes fold onto the short, slightly skew returns. End each course
// at the actual party-wall corners, not a box buried behind the side wall.
function screen({ face, length: w }, rim) {
  function course(y, h, inset, z, color) {
    const line = t => [[rim[7][0], t, rim[7][1]], [inset, t, z], [w - inset, t, z], [rim[2][0], t, rim[2][1]]]
    const a = line(y), b = line(h)
    face(a, color, 0, .6)
    face(b, color, 0, 1.06)
    for (let i = 0; i < 3; i++) face([a[i], a[i + 1], b[i + 1], b[i]], color, 0, i === 1 ? 1 : .84)
  }
  course(4.07, 4.19, 0, .18, seam)
  course(4.19, 8.65, .035, .186, 0x201c23)
  for (let i = 0; i < 26; i++) {
    const y = 4.23 + i * .171
    course(y, y + .079, 0, .222, 0xf7edda)
  }
}

function street(f, rim) {
  const { box, length: w } = f
  for (const [l, r] of [[0, 2.34], [4.19, 6.56], [11.43, w]]) {
    for (const [y, h, color] of slabs) panel(f, l, y, r, h, 0, color)
  }
  entrance(f, 2.34, 4.19, 2)
  entrance(f, 6.56, 11.43, 5)
  panel(f, 0, 2.83, w, 2.98, 0, granite)
  panel(f, 0, 2.98, w, 3.003, 0, joint)
  panel(f, 0, 3.003, w, 4.07, 0, granite)
  screen(f, rim)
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
      const front = edge.length > 2 && i >= 1 && i <= 3
      if (front && i !== 2) {
        const side = t => [[p[0], t, p[2]], [q[0], t, q[2]]]
        face([...side(-.55), ...side(4.07).reverse()], granite, 0, .86)
      }
      const y = front ? 8.65 : edge.length === 2 && i === 0 ? before : -.55
      face([[p[0], y, p[2]], [q[0], y, q[2]], q, p], brick, 0, i % 2 ? .86 : 1)
    }
    before = h
    edge = end.reverse()
  }
  box(5.93, 32.24, -17.85, 11.56, 41.14, -13.12, 0x806d62)
  street(f, rim)
}
