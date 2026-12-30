import { rowFrame } from '../../row-frame.js'
import { TILE } from '../../geo.js'

// Tower only. The L-shaped lower wing is a different, still generated part.
const stone = 0xcebaa9, joint = 0xa3948a, reveal = 0x6e625b, frame = 0x877b71
const pane = 0x35404d, vent = 0x272828, roof = 0x807e7d
const stripCount = 28, pitch = 3.82, upperSlit = 144.24

function elevation({ face, length: w }, side) {
  const narrow = side % 2 === 1
  const visible = side === 0 || side === 3
  const count = narrow ? 18 : 24
  const module = w / count
  function panel(l, y, r, h, z, color, kind = 0) {
    face([[l, y, z], [r, y, z], [r, h, z], [l, h, z]], color, kind)
  }
  // Sill and soffit carry the stone back to the glass, including at the corner.
  function ledge(y, light) {
    face([[0, y, 0], [w, y, 0], [w - 0.16, y, -0.16], [0.16, y, -0.16]], stone, 0, light)
  }
  function course(y, h) {
    panel(0, y, w, h, 0, stone)
    if (visible) {
      for (let i = 1; i < count; i++) {
        const x = i * module
        panel(x - 0.019, y, x + 0.019, h, 0.018, joint)
      }
    }
  }
  function strip(y, h) {
    ledge(y, 1.04)
    ledge(h, 0.54)
    panel(0.14, y, w - 0.14, h, -0.16, pane, 9.375)
    for (let i = 1; i < count; i++) {
      const x = i * module
      panel(x - 0.043, y, x + 0.043, h, -0.105, frame)
    }
    for (const x of [0, w - 0.18]) panel(x, y, x + 0.18, h, 0, reveal)
    for (const x of [0.18, w - 0.18])
      face([[x, y, 0], [x, y, -0.16], [x, h, -0.16], [x, h, 0]], reveal)
  }
  function slots(cy, n, height) {
    const gap = w / n
    for (let i = 0; i < n; i++) {
      const l = gap * (i + 0.105), r = l + 0.79 * gap
      panel(l - 0.08, cy - height / 2, r + 0.08, cy + height / 2, 0.052, reveal)
      panel(l, cy - height / 2 + 0.08, r, cy + height / 2 - 0.08, 0.068, vent)
    }
  }

  let top = 149.88
  for (let i = 1; i <= stripCount; i++) {
    const y = upperSlit - i * pitch
    course(y + 0.76, top)
    strip(y - 0.76, y + 0.76)
    top = y - 0.76
  }
  slots(upperSlit, narrow ? 2 : 3, 1.48)
  course(27, top)
  slots(33.46, narrow ? 2 : 3, 1.58)
  slots(29.79, narrow ? 2 : 3, 2.36)

  // The foreground wing hides most of the lower shaft. Continue the
  // horizontal courses down the part exposed on West 52nd Street.
  if (side === 0) {
    top = 27
    for (const cy of [22.9, 19.02, 15.14, 11.26, 7.38]) {
      course(cy + 0.83, top)
      strip(cy - 0.83, cy + 0.83)
      top = cy - 0.83
    }
    course(5.08, top)
    panel(0, -0.55, w, 5.08, 0, reveal)
    for (let i = 0; i < count; i++) {
      const x = i * module
      panel(x + 0.052, 0.34, x + module - 0.052, 4.76, 0.055, pane, 9.375)
      panel(x + 0.052, 2.8, x + module - 0.052, 2.91, 0.082, frame)
    }
  } else panel(0, -0.55, w, 27, 0, joint)
}

export function draw(batch, spec) {
  const sides = spec.ring.map((a, i) => rowFrame(batch, a, spec.ring[(i + 1) % 4], -0.68))
  sides.forEach(elevation)
  const { box, face, length: w } = sides[0]
  const [a, b, c, d] = spec.ring
  const scale = TILE / 4096
  const u = (b[0] - a[0]) * scale / w, v = (b[1] - a[1]) * scale / w
  const rear = p => [((p[0] - a[0]) * u + (p[1] - a[1]) * v) * scale,
    ((p[1] - a[1]) * u - (p[0] - a[0]) * v) * scale]
  const [rx, rz] = rear(c), [lx, lz] = rear(d)
  // Bilinear coordinates keep both roof levels inside the slightly tapered shaft.
  const at = (s, t, y) => [w * s * (1 - t) + (lx + (rx - lx) * s) * t, y, (lz + (rz - lz) * s) * t]
  function plate(l, r, front, back, y) {
    face([at(l, front, y), at(r, front, y), at(r, back, y), at(l, back, y)], roof)
  }
  plate(0, 1, 0, 0.48, 148.59)
  plate(0.5, 1, 0.48, 1, 148.59)
  plate(0, 0.5, 0.48, 1, 144.74)
  for (const [[s, t], [p, q]] of [[[0, 0.48], [0.5, 0.48]], [[0.5, 0.48], [0.5, 1]]])
    face([at(s, t, 144.74), at(p, q, 144.74), at(p, q, 148.59), at(s, t, 148.59)], joint)
  box(16.76, 148.55, -18.32, 27.66, 151.53, -11.94, joint)
  box(5.76, 144.72, -21.15, 10.41, 150.08, -16.7, roof)
  sides.forEach(({ box, length }, i) => {
    const h = i === 2 ? 151.23 : 150.04
    box(0, 149.88, -0.3, length, h, 0, joint)
  })
}
