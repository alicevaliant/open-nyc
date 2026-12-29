import earcut from 'earcut'
import { TILE } from './geo.js'
import { wallPlan } from './facades.js'
import { rowFrame } from './row-frame.js'

const stone = 0xe3d4b7, edge = 0xf8ebd0, reveal = 0xad997f, shadow = 0x95876e
const iron = 0x29272a, red = 0xa21620, ruby = 0xcb3032, brass = 0xd6ac64

// Keep the ordinary generated masonry treatment above the photographed area.
// Neither the upper windows nor those on the recessed floors are photo fits.
function shell(m, f, { ring, fit }) {
  const [[a, b], [c, d]] = ring, length = f.length
  const k = TILE / 4096, u = (c - a) * k / length, v = (d - b) * k / length
  const plan = ring.map(([x, z]) => [((x - a) * u + (z - b) * v) * k, ((z - b) * u - (x - a) * v) * k])
  const at = ([x, z], y) => [x, y, z]
  function wall(p, q, y) {
    f.face([at(p, -0.68), at(q, -0.68), at(q, y), at(p, y)], 0xae9a84)
  }
  function roof(points, y) {
    const ids = earcut(points.flat())
    for (let i = 0; i < ids.length; i += 3)
      f.face(ids.slice(i, i + 3).map(j => at(points[j], y)), 0x807775, 5)
  }
  function upper([l, z], [r], low, high) {
    if (low > high || high - low < 1.9) {
      f.face([[l, low, z], [r, low, z], [r, high, z], [l, high, z]], stone)
      return
    }
    const { code, left, bays } = wallPlan(r - l, high - 0.68, 1, length, Math.round(high / 3.67), 1916, 'loft')
    const vertex = (x, y, s) => m.vertex(a * k + u * x - v * z, y - 0.68,
      b * k + v * x + u * z, stone, 5, code, s)
    m.quad(vertex(l, low, left), vertex(r, low, left + bays), vertex(r, high, left + bays), vertex(l, high, left))
  }
  let [l, r] = plan, h = 7.34
  for (const [depth, top] of fit.decks) {
    const end = (i, j) => [plan[i][0] - depth * (plan[j][0] - plan[i][0]) / plan[j][1], -depth]
    const p = end(0, 6), q = end(1, 2)
    upper(l, r, h, top)
    wall(l, p, top)
    wall(q, r, top)
    roof([l, r, q, p], top)
    l = p
    r = q
    h = top
  }
  upper(l, r, h, fit.rear)
  const back = [r, ...plan.slice(2), l]
  for (let i = 1; i < back.length; i++) wall(back[i - 1], back[i], fit.rear)
  roof(back, fit.rear)
  f.box(3.3, 28.15, -13.1, 4, 29.69, -11.5, 0x877567, 5)
  f.box(5, 28.15, -13.9, 7.2, 28.95, -12.2, 0x8d8580, 5)
}

function panel({ face }, l, b, r, t, z, color, kind = 0) {
  face([[l, b, z], [r, b, z], [r, t, z], [l, t, z]], color, kind)
}

function ribbon({ face }, path, z, width, color) {
  let prev
  for (const [x, y] of path) {
    if (prev) {
      const [a, b] = prev, k = width / (2 * Math.hypot(x - a, y - b))
      const dx = (y - b) * k, dy = (a - x) * k
      face([[a - dx, b - dy, z], [a + dx, b + dy, z], [x + dx, y + dy, z], [x - dx, y - dy, z]], color)
    }
    prev = [x, y]
  }
}

function curl(f, x, y, z, rad, sign, color) {
  ribbon(f, Array.from({ length: 19 }, (_, i) => {
    const a = i * Math.PI / 7, r = rad * (1 - i / 21)
    return [x + sign * r * Math.cos(a), y + r * Math.sin(a)]
  }), z, 0.018, color)
}

function entrance(f, [l, r, h]) {
  const { box, face } = f, x = (l + r) / 2
  panel(f, l, 0, r, h, -0.85, 0x4d3c33)
  box(l, 0, -0.86, r, 0.115, 0.07, reveal)
  box(l, -0.16, 0.05, r, 0.052, 0.29, stone)
  box(l, h, -0.86, r, h + 0.09, 0.055, edge)
  for (const j of [l, r]) {
    box(j - 0.036, 0.11, -0.86, j + 0.036, h, -0.12, red)
    box(j - 0.036, 0.11, -0.122, j + 0.036, h, 0.052, edge)
  }
  for (const y of [0.19, 0.81, 0.93, 1.06, 2.11, 2.25]) box(l, y, -0.85, r, y + 0.035, -0.78, iron)
  for (let i = 1; i < 16; i++) {
    const u = l + i * (r - l) / 16
    box(u - 0.012, 0.12, -0.82, u + 0.012, 2.29, -0.766, iron)
    if (i % 2 === 0) curl(f, u, 1, -0.75, 0.07, i < 8 ? -1 : 1, iron)
  }
  box(l, 2.3, -0.21, r, 2.78, -0.175, 0xbda888, 9.375)
  for (const y of [2.29, 2.75]) box(l, y, -0.22, r, y + 0.055, -0.102, red)
  for (const s of [-1, 1]) {
    curl(f, x + s * 0.4, 2.56, -0.124, 0.16, -s, iron)
    curl(f, x + s * 0.09, 2.55, -0.12, 0.125, s, iron)
    // Hinges behind the stone jambs; narrow front edges on the open leaves.
    const leaf = (a, b, c, d, offset, color) => {
      const p = (t, y) => [x + s * (0.62 - 0.202 * t + offset), y, -0.13 + t * 0.62]
      face([p(a, b), p(c, b), p(c, d), p(a, d)], color)
    }
    leaf(0, 0.11, 1, 2.31, 0, red)
    for (const [a, b] of [[0.27, 0.86], [0.99, 2.16]]) leaf(0.09, a, 0.9, b, -0.017, ruby)
    leaf(0.8, 0.88, 0.87, 1.35, -0.036, brass)
    box(x + s * 0.418 - 0.026, 0.11, 0.475, x + s * 0.418 + 0.026, 2.31, 0.52, red)
  }
  box(x - 0.09, 2.81, -0.12, x + 0.09, 2.89, 0.014, 0xfff3c9, 9.25)
  box(2.26, 1.76, 0.016, 2.71, 2.16, 0.063, brass)
  panel(f, 2.45, 1.99, 2.53, 2.11, 0.07, iron)
  box(2.37, 1.46, 0.025, 2.59, 1.66, 0.058, edge)
  panel(f, 2.435, 1.51, 2.525, 1.61, 0.067, 0x4774a4)
}

function arcade(f, x) {
  const { face, box } = f, b = 4.03, y = 5.57, r = 0.46
  const point = (i, radius, z) => [x + Math.cos(i * Math.PI / 18) * radius, y + Math.sin(i * Math.PI / 18) * radius, z]
  panel(f, x - r, b, x + r, y, -0.17, 0x526272, 9.375)
  for (let i = 0; i < 18; i++) {
    face([[x, y, -0.17], point(i, r, -0.17), point(i + 1, r, -0.17)], 0x49484d, 9.375)
    face([point(i, r, -0.17), point(i + 1, r, -0.17), point(i + 1, r, 0.08), point(i, r, 0.08)], shadow)
    face([point(i, r, 0.08), point(i + 1, r, 0.08), point(i + 1, r + 0.11, 0.08), point(i, r + 0.11, 0.08)], edge)
    const p = point(i, r, 0), q = point(i + 1, r, 0)
    face([p, q, [q[0], 7.34, 0], [p[0], 7.34, 0]], stone)
  }
  for (const j of [x - r - 0.1, x + r]) {
    box(j, b, -0.17, j + 0.1, y, 0.075, stone)
    box(j - 0.033, y - 0.04, 0.012, j + 0.133, y + 0.055, 0.119, edge)
  }
  for (const h of [4.53, 5.06, y]) box(x - r, h, -0.17, x + r, h + 0.052, -0.097, iron)
  box(x - 0.047, b, -0.17, x + 0.047, y + r, -0.09, iron)
}

function garland(f, x) {
  const { box } = f
  for (const sign of [-1, 1]) {
    const path = Array.from({ length: 19 }, (_, i) => [x + sign * (0.13 + i * 0.052), 3.575 - 0.208 * Math.sin(i * Math.PI / 18)])
    ribbon(f, path, 0.087, 0.102, reveal)
    path.forEach(([a, b], i) => {
      if (i % 3 === 0) curl(f, a, b, 0.103, 0.072, sign, edge)
    })
  }
  box(x - 0.11, 3.13, 0.01, x + 0.11, 3.58, 0.126, edge)
}

export function draw(m, spec) {
  const f = rowFrame(m, spec.ring[0], spec.ring[1], -0.68), { box, length: w } = f
  const { door, balcony } = spec.fit
  shell(m, f, spec)
  const centers = [1.305, w / 2, w - 1.305]
  // Continue the photographed grille, swag and balcony rhythm in the cropped right bay.
  let lower = 0, upper = 0
  for (const [i, x] of centers.entries()) {
    const [l, r, t] = i ? [x - 0.79, x + 0.79, 2.9] : door
    panel(f, lower, -0.65, l, balcony, 0, stone)
    panel(f, l, t, r, balcony, 0, stone)
    for (let j = 1; j <= 9; j++) panel(f, lower, j * 0.291, l, j * 0.291 + 0.022, 0.008, shadow)
    for (const a of [l - 0.126, r]) box(a, 0, -0.18, a + 0.126, t, 0.043, edge)
    box(l - 0.126, t, -0.18, r + 0.126, t + 0.113, 0.045, edge)
    if (!i) entrance(f, door)
    else {
      panel(f, l, 0, r, t, -0.178, 0x494442, 9.375)
      box(l, -0.51, -0.18, r, 0.17, 0.055, reveal)
      for (let n = 1; n < 12; n++) {
        const a = l + n * (r - l) / 12
        box(a - 0.014, 0.17, -0.075, a + 0.014, t, -0.036, iron)
      }
      for (const y of [0.64, 1.56, 2.29]) box(l, y, -0.085, r, y + 0.033, -0.022, iron)
    }
    garland(f, x)
    lower = r
    const sash = i ? x : 1.415
    panel(f, upper, balcony, sash - 0.46, 7.34, 0, stone)
    arcade(f, sash)
    upper = sash + 0.46
  }
  panel(f, lower, -0.65, w, balcony, 0, stone)
  panel(f, upper, balcony, w, 7.34, 0, stone)
  box(0, balcony - 0.16, -0.08, w, 4.03, 0.752, stone)
  box(0, 3.872, 0.71, w, 3.98, 0.787, edge)
  for (const x of [0.13, 2.5, 5, w - 0.13]) {
    box(x - 0.107, 2.78, 0.012, x + 0.107, 3.7, 0.239, stone)
    box(x - 0.13, 3.49, 0.01, x + 0.13, 3.709, 0.705, edge)
    curl(f, x, 3.59, 0.71, 0.085, 1, reveal)
    for (const a of [-0.052, 0, 0.052]) box(x + a - 0.012, 2.85, 0.23, x + a + 0.012, 3.48, 0.255, reveal)
  }
  for (const h of [4.06, 4.52, 4.79]) box(0, h, 0.662, w, h + 0.041, 0.709, iron)
  for (let i = 0; i <= 24; i++) {
    const x = 0.032 + (w - 0.064) * i / 24
    box(x - 0.014, 4.02, 0.675, x + 0.014, 4.8, 0.705, iron)
    if (i < 24) curl(f, x + 0.146, 4.64, 0.711, 0.14, 1, iron)
  }
}
