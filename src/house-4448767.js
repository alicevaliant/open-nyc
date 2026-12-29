import earcut from 'earcut'
import { TILE } from './geo.js'
import { rowFrame } from './row-frame.js'

const brick = 0xcba995, pale = 0xdbc2ac, sash = 0x4b656c, shade = 0x393d41
const deck = 16.65, cap = 17.64

function classrooms({ length, box, face }, wing) {
  const count = wing ? 9 : 21
  const pitch = length * (wing ? 0.955 : 0.975) / count
  const width = wing ? 1.91 : 2.12
  const panel = (l, y, r, h, z, color, kind) =>
    face([[l, y, z], [r, y, z], [r, h, z], [l, h, z]], color, kind)
  const offset = wing ? 0 : 0.42
  panel(0, -0.64, length, 5.04 - offset, 0, brick)
  for (const sill of [5.04, 9.1, 13.16]) {
    const y = sill - offset
    const h = y + 2.76
    let start = 0
    for (let i = 0; i < count; i++) {
      const cx = length * 0.02 + (i + 0.5) * pitch
      const l = cx - width / 2, r = cx + width / 2
      panel(start, y, l, h, 0, pale)
      start = r
      // Return both jambs into the dark liner. Each sash has a single top
      // light, three vertical lights and a deep painted lower panel.
      for (const x of [l, r])
        face([[x, y, 0], [x, h, 0], [x, h, -0.31], [x, y, -0.31]], 0x967b6d)
      face([[l, h, 0], [r, h, 0], [r, h, -0.31], [l, h, -0.31]], shade)
      panel(l, y, r, h, -0.31, sash)
      box(l, y, -0.32, r, y + 0.11, 0.065, 0xb4a195)
      panel(l + 0.08, h - 0.68, r - 0.08, h - 0.16, -0.265, 0xaab8b5, 9.375)
      for (let j = 0; j < 3; j++) {
        const x = l + 0.065 + (width - 0.13) * j / 3
        panel(x + 0.038, y + 0.68, x + (width - 0.13) / 3 - 0.038, h - 0.8,
          -0.26, [0x739099, 0xa0afb1, 0x80959c][(i + j) % 3], 9.375)
      }
      panel(l + 0.1, y + 0.18, r - 0.1, y + 0.51, -0.27, 0x647b83)
      box(l, h - 0.14, -0.3, r, h, 0.025, shade)
    }
    panel(start, y, length, h, 0, pale)
    panel(0, h, length, sill === 13.16 ? cap : y + 4.06, 0, brick)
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
  ]).concat(court)
  const ids = earcut(plan.flat(), [ring.length])
  function point(i) { return [plan[i][0], deck, plan[i][1]] }
  for (let i = 0; i < ids.length; i += 3)
    f.face([point(ids[i]), point(ids[i + 1]), point(ids[i + 2])], 0x938d82, 5)
  f.box(43.9, 9.46, -43.4, 55.4, 9.6, -15.5, 0x847c75)
  for (let j = 0; j < 4; j++) {
    const p = point(ring.length + j), q = point(ring.length + (j + 1) % 4)
    f.face([p, q, [q[0], 9.6, q[2]], [p[0], 9.6, p[2]]], 0xa79080)
  }
  for (let i = 0; i < ring.length; i++) {
    const side = frame(i), w = side.length
    if (i === 0 || i === 4) classrooms(side, i === 4)
    else side.face([[0, -0.64, 0], [w, -0.64, 0], [w, cap, 0], [0, cap, 0]], i === 5 ? shade : brick)
    side.face([[0, deck, -0.21], [w, deck, -0.21], [w, cap, -0.21], [0, cap, -0.21]], 0xac9281)
    side.box(-0.02, cap - 0.03, -0.23, w + 0.02, cap + 0.05, 0.045, 0xc6b8a9)
  }
  // The plaque is legible only as a dark raised rectangle on the end wall.
  const end = frame(6)
  end.box(3.58, 8.2, -0.05, 6.55, 12.46, 0.19, 0x544e44)
  end.box(3.71, 8.33, 0.16, 6.42, 12.3, 0.27, 0x647068)
  for (const [l, z, r, d, h] of [[-4.4, -43.9, 12.35, -13.7, 22.3], [74.6, -45.8, 91.5, -15.3, 22.27]]) {
    f.box(l, deck - 0.2, z, r, h - 0.12, d, 0xb79986)
    f.box(l - 0.09, h - 0.12, z - 0.09, r + 0.09, h, d + 0.09, 0x938d82)
  }
  hood(f, -6.7, -0.15, -4.3, 0.87, 19.82, 17.55)
  hood(f, 87.1, 93.4, -60.37, -55.33, 17.52, 19.79)
}
