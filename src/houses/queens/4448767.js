import { roofCap } from '../../kit/roofs.js'
import { TILE } from '../../geo.js'
import { rowFrame } from '../../row-frame.js'

const brick = 0xcba995, pale = 0xdbc2ac, sash = 0x4b656c, shade = 0x393d41
const deck = 16.65, cap = 17.64

function classrooms({ length, box, face }, wing) {
  const count = wing ? 9 : 21
  const pitch = length * (wing ? 0.955 : 0.975) / count
  const width = wing ? 1.91 : 2.12
  const panel = (l, y, r, h, z, color, kind) =>
    face([[l, y, z], [r, y, z], [r, h, z], [l, h, z]], color, kind)
  // Shorter floor pitch on the projecting wing, read from the clear outer bays.
  const sills = wing ? [5.65, 9.5, 13.35] : [4.62, 8.68, 12.74]
  panel(0, -0.64, length, sills[0], 0, brick)
  for (const [row, y] of sills.entries()) {
    const h = y + (wing ? 2.65 : 2.76)
    let start = 0
    for (let i = 0; i < count; i++) {
      const cx = length * 0.02 + (i + 0.5) * pitch
      const l = cx - width / 2, r = cx + width / 2
      panel(start, y, l, h, 0, pale)
      start = r
      // Return both jambs into the dark liner.
      for (const x of [l, r])
        face([[x, y, 0], [x, h, 0], [x, h, -0.31], [x, y, -0.31]], 0x967b6d)
      face([[l, h, 0], [r, h, 0], [r, h, -0.31], [l, h, -0.31]], shade)
      panel(l, y, r, h, -0.31, sash)
      box(l, y, -0.32, r, y + 0.11, 0.065, 0xb4a195)
      const bright = wing && row === 2
      panel(l + 0.08, h - 0.68, r - 0.08, h - 0.16, -0.265,
        bright ? 0xc9d8d6 : 0xaab8b5, 9.375)
      // The fifth and eighth top openings read as a broad left light and a
      // single narrow right light. Retain the regular division behind trees.
      const paired = bright && (i === 4 || i === 7)
      const lights = bright ? [0xb7c9c6, 0xd2d4bf, 0xbad2d4] : [0x739099, 0xa0afb1, 0x80959c]
      const step = (width - 0.13) / 3
      for (let j = 0; j < 3; j++) {
        if (paired && j === 1) continue
        const x = l + 0.065 + step * j
        panel(x + 0.038, y + 0.68, x + step * (paired && j === 0 ? 2 : 1) - 0.038, h - 0.8,
          -0.26, lights[(i + j) % 3], 9.375)
      }
      panel(l + 0.1, y + 0.18, r - 0.1, y + 0.51, -0.27, wing ? 0x496e83 : 0x647b83)
      box(l, h - (wing ? 0.22 : 0.14), -0.3, r, h, 0.025, shade)
      if (wing && row === 0 && i >= 4) {
        // Five box-like inserts cast dark undersides over the painted panels.
        box(cx - 0.16, y + 0.85, -0.29, cx + 0.78, y + 1.47, 0.41, shade)
        panel(cx - 0.09, y + 1.01, cx + 0.71, y + 1.41, 0.43, 0x938e90)
      }
    }
    panel(start, y, length, h, 0, pale)
    panel(0, h, length, sills[row + 1] ?? cap, 0, brick)
    box(0, h + 0.09, -0.045, length, h + 0.18, 0.045, pale)
  }
}

// Small pitched enclosures along the low roof perimeter.
function hood({ face }, l, r, d, e, back, front) {
  const a = [l, back, d], b = [r, back, d], c = [r, front, e], f = [l, front, e]
  face([a, b, c, f], 0x776e68, 5)
  for (const [p, q] of [[a, b], [b, c], [c, f], [f, a]])
    face([p, q, [q[0], deck, q[2]], [p[0], deck, p[2]]], brick)
}

export function draw(batch, { ring }) {
  const frame = (i) => rowFrame(batch, ring[i], ring[(i + 1) % ring.length], -0.68)
  const f = frame(0)
  const [a, b] = ring
  const u = (b[0] - a[0]) * TILE / (4096 * f.length)
  const v = (b[1] - a[1]) * TILE / (4096 * f.length)
  const court = [[43.9, -43.4], [55.4, -43.4], [55.4, -15.5], [43.9, -15.5]]
  const plan = ring.map(([x, z]) => [
    ((x - a[0]) * u + (z - a[1]) * v) * TILE / 4096,
    ((z - a[1]) * u - (x - a[0]) * v) * TILE / 4096,
  ])
  const top = roofCap(f, plan, deck, 0x938d82, court)
  f.box(43.9, 9.46, -43.4, 55.4, 9.6, -15.5, 0x847c75)
  for (let j = 0; j < court.length; j++) {
    const p = top[ring.length + j], q = top[ring.length + (j + 1) % court.length]
    f.face([p, q, [q[0], 9.6, q[2]], [p[0], 9.6, p[2]]], 0xa79080)
  }
  for (let i = 0; i < ring.length; i++) {
    const side = frame(i), w = side.length
    if (i === 0 || i === 4) classrooms(side, i === 4)
    else side.face([[0, -0.64, 0], [w, -0.64, 0], [w, cap, 0], [0, cap, 0]], i === 5 ? shade : brick)
    side.face([[0, deck, -0.21], [w, deck, -0.21], [w, cap, -0.21], [0, cap, -0.21]], 0xac9281)
    side.box(-0.02, cap - 0.03, -0.23, w + 0.02, cap + 0.05, 0.045, 0xc6b8a9)
  }
  // End relief: wider head, cut-in left edge and a projecting foot.
  const end = frame(6)
  end.box(3.94, 8.25, -0.05, 6.48, 12.31, 0.17, 0x544e44)
  end.box(3.58, 11.38, -0.04, 6.52, 12.4, 0.36, 0x475149)
  end.box(3.83, 8.13, -0.04, 6.56, 8.46, 0.38, 0x514a43)
  end.box(4, 8.31, 0.14, 4.93, 11.43, 0.31, 0x55564e)
  end.box(5.15, 8.29, 0.14, 6.43, 11.52, 0.26, 0x647068)
  for (const [l, z, r, d, h] of [[-4.4, -43.9, 12.35, -13.7, 22.3], [74.6, -45.8, 91.5, -15.3, 22.27]]) {
    f.box(l, deck - 0.2, z, r, h - 0.12, d, 0xb79986)
    f.box(l - 0.09, h - 0.12, z - 0.09, r + 0.09, h, d + 0.09, 0x938d82)
  }
  hood(f, -6.7, -0.15, -4.3, 0.87, 19.82, 17.55)
  hood(f, 87.1, 93.4, -60.37, -55.33, 17.52, 19.79)
}
