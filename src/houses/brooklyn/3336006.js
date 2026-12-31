import { wallPlan } from '../../facades.js'
import earcut from 'earcut'
import { rowFrame } from '../../row-frame.js'
import { archHead } from '../../kit/arches.js'
import { TILE } from '../../geo.js'

const ashlar = 0xab9481, shadow = 0x715c4f, trim = 0xc5ad98, cap = 0x403a3d
const iron = 0x262327, glass = 0x81949a, frame = 0x334040, door = 0x2c2020

function panel({ face }, left, right, low, high, z, paint, kind = 0) {
  face([[left, low, z], [right, low, z], [right, high, z], [left, high, z]], paint, kind)
}

// Follow a single section up both jambs and over the head. Each station
// ends a facet of a roll or its shaded undercut, measured from the axis.
function surround(f, x, radius, spring, wide) {
  const shade = 0x705745, lip = 0xd3bca3, throat = 0x514134
  const section = wide ? [
    [1.04, 0.065, throat], [1.105, 0.085, trim], [1.16, 0.045, shadow],
    [1.425, 0.126, 0xbca58e], [1.5, 0.163, lip], [1.55, 0.1, throat],
    [1.615, 0.208, trim], [1.69, 0.219, lip], [1.74, 0.157, throat],
    [1.87, 0.234, 0xb39b83], [1.93, 0.251, trim], [2.03, 0.14, shade],
    [2.03, 0.287, throat], [2.128, 0.287, trim], [2.128, 0, shadow],
  ] : [
    [0.39, 0.079, shade], [0.46, 0.085, lip], [0.49, 0.04, throat],
    [0.525, 0.14, trim], [0.575, 0.15, lip], [0.615, 0.08, throat],
    [0.657, 0.196, ashlar], [0.74, 0.21, trim], [0.74, 0, shadow],
  ]
  archHead(f, { x, radius, spring, segments: 20 }, ({ band }) => {
    let a = radius, z = 0
    for (const [b, d, color] of section) {
      band(a - radius, z, b - radius, d, color)
      a = b
      z = d
    }
  })
  for (const side of [-1, 1]) {
    let a = radius, z = 0
    for (const [b, d, color] of section) {
      const l = x + side * a, r = x + side * b
      f.face([[l, -0.25, z], [r, -0.25, d], [r, spring, d], [l, spring, z]], color)
      a = b
      z = d
    }
  }
}

function window(f, x, r, sill, spring, top, depth) {
  const { face, box } = f, l = x - r, right = x + r
  const arc = (i, w, z) => [x - w * Math.cos(i * Math.PI / 20), spring + w * Math.sin(i * Math.PI / 20), z]
  surround(f, x, r, spring, r > 0.5)
  panel(f, l, right, sill, spring, -depth, glass, 9.375)
  face([[l, sill, 0], [right, sill, 0], [right, sill, -depth], [l, sill, -depth]], shadow)
  for (const p of [l, right]) {
    face([[p, sill, 0], [p, spring, 0], [p, spring, -depth], [p, sill, -depth]], shadow)
    box(p - 0.036, sill, -depth - 0.01, p + 0.036, spring, 0.07 - depth, frame)
  }
  for (let i = 0; i < 20; i++) {
    const a = arc(i, r, 0), b = arc(i + 1, r, 0)
    face([a, b, [b[0], top, 0], [a[0], top, 0]], ashlar)
    face([a, b, arc(i + 1, r, -depth), arc(i, r, -depth)], shadow)
    face([[x, spring, -depth], arc(i, r, -depth), arc(i + 1, r, -depth)], glass, 9.375)
    function band(inner, outer, z, color) {
      face([arc(i, inner, z), arc(i + 1, inner, z), arc(i + 1, outer, z), arc(i, outer, z)], color)
    }
    band(r - 0.062, r, 0.064 - depth, frame)
    if (r > 0.5) {
      band(0.61, 0.667, 0.08 - depth, frame)
      if (i === 5 || i === 15) face([arc(i - 0.18, 0.64, -0.22), arc(i + 0.18, 0.64, -0.22),
        arc(i + 0.18, r, -0.22), arc(i - 0.18, r, -0.22)], frame)
    }
  }
  box(l - 0.105, sill - 0.1, -depth, right + 0.105, sill, r < 0.5 ? 0.12 : 0.19, trim)
  if (r < 0.5) {
    // Paired round tops in the clear right light; repeat under the foliage.
    for (const u of [x - r / 2, x + r / 2]) {
      archHead(f, { x: u, radius: r / 2, spring, segments: 8 }, ({ band }) =>
        band(-0.043, 0.056 - depth, 0, 0.056 - depth, frame))
    }
    box(x - 0.022, sill, -depth, x + 0.022, spring, 0.05 - depth, frame)
    // Two rows below the first heavy rail, then three groups of three.
    for (let i = 0; i <= 11; i++) {
      const y = sill + i * (7.7 - sill) / 11
      box(l, y, -depth, right, y + (!i || i % 3 === 2 ? 0.095 : 0.048), 0.06 - depth, frame)
    }
    return
  }
  for (const u of [x - 1, x, x + 1]) {
    box(u - 0.078, sill - 0.25, -0.01, u + 0.078, sill - 0.1, 0.13, ashlar)
    box(u - 0.083, sill - 0.25, 0.11, u + 0.083, sill - 0.208, 0.147, shadow)
  }
  // Six lights across the base. A larger four-pane casement occupies the middle.
  for (let i = -2; i <= 2; i++) {
    const u = x + i * r / 3
    const head = i === 0 ? 7.42 : Math.abs(i) === 1 ? 5.8 : spring
    box(u - 0.027, sill, -depth, u + 0.027, head, 0.066 - depth, frame)
  }
  for (const y of [5, 5.37, 5.77, 6.18, 6.61, 7.04, 7.45, 8.02]) {
    const gap = y === 6.18 || y === 7.04 || y === 8.02 ? 0.65 : 0
    for (const u of [l, x + gap]) box(u, y, -depth, u + r - gap, y + 0.06, 0.08 - depth, frame)
  }
  for (const y of [5.8, 7.38]) box(x - 0.66, y, -depth, x + 0.66, y + 0.1, -0.14, iron)
  for (const u of [x - 0.66, x + 0.57]) box(u, 5.78, -depth, u + 0.09, 7.46, -0.14, iron)
}

function entrance(f, x) {
  const { face, box } = f
  for (const side of [-1, 1]) {
    const u = x + side * 0.495, p = x + side * 0.99
    box(u - 0.495, 0.65, -0.48, u + 0.495, 3.1, -0.39, door)
    // The lower pair of fields is about half the height of the upper pair.
    const stile = 0x463536
    for (const y of [0.89, 1.55, 2.84]) box(u - 0.435, y, -0.4, u + 0.435, y + 0.097, -0.34, stile)
    for (const a of [u - 0.435, u - 0.034, u + 0.367]) box(a, 0.89, -0.4, a + 0.068, 2.94, -0.335, stile)
    for (const a of [u - 0.367, u + 0.034]) for (const y of [0.987, 1.647]) {
      face([[a, y, -0.34], [a + 0.333, y, -0.34], [a + 0.333, y + 0.042, -0.39], [a, y + 0.042, -0.39]], 0x846e62)
    }
    face([[p, 0.65, 0], [p, 3.1, 0], [p, 3.1, -0.4], [p, 0.65, -0.4]], shadow)
    const a = x + side * 1.24
    for (const [y, r, h, z, color] of [[3.17, 0.15, 0.13, 0.16, shadow], [3.3, 0.096, 0.53, 0.11, trim],
      [3.83, 0.157, 0.15, 0.18, shadow], [2.59, 0.04, 0.1, 0.34, iron], [2.69, 0.103, 0.21, 0.399, 0xffdf6a],
      [2.9, 0.138, 0.054, 0.438, iron], [2.954, 0.064, 0.073, 0.354, iron]])
      box(a - r, y, y < 3 ? 0.18 : -0.02, a + r, y + h, z, color)
    box(a - 0.035, 2.78, 0, a + 0.035, 3.2, 0.234, iron)
  }
  box(x - 0.025, 0.67, -0.4, x + 0.025, 3.02, -0.32, iron)
  // Single short lever on the right leaf and a low letter slot at left.
  box(x + 0.05, 1.45, -0.39, x + 0.102, 1.62, -0.287, 0xb0a697)
  box(x + 0.067, 1.51, -0.3, x + 0.26, 1.552, -0.255, 0xc2b39e)
  box(x - 0.61, 0.775, -0.39, x - 0.325, 0.854, -0.32, 0xc2b39e)
  archHead(f, { x, radius: 0.99, rise: 0.635, spring: 3.1, segments: 16 }, ({ band }) => {
    band(0, -0.3, -0.112, -0.3, iron)
    band(-0.112, -0.3, -0.112, -0.39, door)
  })
  box(x - 1, 3.035, -0.41, x + 1, 3.1, -0.303, iron)
  const fan = (i, z) => [x - 0.99 * Math.cos(i * Math.PI / 16), 3.1 + 0.635 * Math.sin(i * Math.PI / 16), z]
  const hood = (i, y, z) => [x + (i - 8) * 0.175, y + 0.155 * (1 + Math.cos(Math.min(1, Math.abs(i - 8) / 6) * Math.PI)), z]
  for (let i = 0; i < 16; i++) {
    const a = fan(i, 0), b = fan(i + 1, 0)
    face([a, b, [b[0], 4, 0], [a[0], 4, 0]], ashlar)
    face([a, b, fan(i + 1, -0.39), fan(i, -0.39)], shadow)
    face([[x, 3.1, -0.39], fan(i, -0.39), fan(i + 1, -0.39)], 0x554740, 9.375)
    if (i % 2 === 0 && i) face([[x, 3.1, -0.343], fan(i - 0.14, -0.343), fan(i + 0.14, -0.343)], iron)
    let back = 0
    for (const [y, h, z, color] of [[3.98, 4.11, 0.205, shadow], [4.11, 4.19, 0.263, trim],
      [4.19, 4.24, 0.28, cap], [4.24, 4.32, 0.336, trim]]) {
      face([hood(i, y, z), hood(i + 1, y, z), hood(i + 1, h, z), hood(i, h, z)], color)
      face([hood(i, y, z), hood(i + 1, y, z), hood(i + 1, y, back), hood(i, y, back)], shadow)
      if (!i) for (const end of [0, 16]) {
        face([hood(end, y, z), hood(end, h, z), hood(end, h, 0), hood(end, y, 0)], shadow)
      }
      back = z
    }
    face([hood(i, 4.32, back), hood(i + 1, 4.32, back), hood(i + 1, 4.32, 0), hood(i, 4.32, 0)], trim)
  }
  for (let i = 0; i < 4; i++) box(x - 1.25, -0.2, i ? -0.05 : -0.48, x + 1.25, 0.66 - i * 0.165, 0.48 + i * 0.294, trim)
}

// Geometry beyond the documented wall is an envelope from the scan, not a
// continuation of the Goldman Center elevation round the whole synagogue.
function roofs(batch, f, ring, fit) {
  const { face, box, length } = f
  const [a, b] = ring, s = TILE / 4096
  const ux = (b[0] - a[0]) * s / length, uz = (b[1] - a[1]) * s / length
  const points = ring.map(([x, z]) => [s * ((x - a[0]) * ux + (z - a[1]) * uz), s * ((x - a[0]) * uz - (z - a[1]) * ux)])
  const at = (i, j, d) => {
    const [[x, y], [X, Y]] = [points[i], points[j]]
    return [x + (X - x) * (d - y) / (Y - y), d]
  }
  const roof = 0x726d66
  function block(p, height, open = false) {
    const top = p.map(([x, d]) => [x, typeof height === 'number' ? height : height(x, d), -d])
    const ids = earcut(p.flat())
    for (let i = 0; i < ids.length; i += 3) face(ids.slice(i, i + 3).map(k => top[k]), roof, 5)
    for (let i = open ? 1 : 0; i < p.length; i++) {
      const a = top[i], b = top[(i + 1) % p.length]
      const w = Math.hypot(b[0] - a[0], b[2] - a[2])
      const code = wallPlan(w, Math.min(a[1], b[1]), 1, w, 3, 0, 'blank').code
      const vertex = ([x, , z], y, t) => batch.vertex(ring[0][0] * s + x * ux - z * uz,
        y - 0.68, ring[0][1] * s + x * uz + z * ux, ashlar, 3, code, t / 2.5)
      batch.quad(vertex(a, a[1], 0), vertex(b, b[1], w), vertex(b, -0.45, w), vertex(a, -0.45, 0))
    }
  }
  // Narrow wing, projecting wall returns and two planes above the central arch.
  const ridge = [5.55, fit.crest], left = [2.03, 11.13], right = [9.15, 10.99]
  const P = ([x, h], d) => [x, h, -d]
  for (const side of [left, right]) {
    face([P(side, 0), P(ridge, 0), P(ridge, 4.35), P(side, 4.35)], roof, 5)
    face([P(side, 0), P(side, 4.35), [side[0], 8.9, -4.35], [side[0], 8.9, 0]], shadow)
    face([P(side, 0), P(ridge, 0), [ridge[0], 10.8, 0], [side[0], 10.8, 0]], ashlar)
    face([P(side, 4.35), P(ridge, 4.35), [ridge[0], 8.9, -4.35], [side[0], 8.9, -4.35]], shadow)
    for (const [dy, h, z, paint] of [[-0.43, 0.105, 0.126, cap], [-0.325, 0.17, 0.137, trim], [-0.155, 0.18, 0.17, cap]]) {
      const tip = ([x, y], offset, depth) => [x, y + offset, depth]
      face([tip(side, dy, z), tip(ridge, dy, z), tip(ridge, dy + h, z), tip(side, dy + h, z)], paint)
      for (const k of [dy, dy + h]) face([tip(side, k, z), tip(ridge, k, z), tip(ridge, k, 0), tip(side, k, 0)], shadow)
    }
  }
  const start = at(0, 15, 4.35), end = at(3, 4, 4.35)
  block([points[0], [2.03, 0], [2.03, 4.35], start], 8.92, true)
  block([[9.15, 0], points[1], points[2], [9.15, points[2][1]]], 8.92, true)
  block([[9.15, points[2][1]], points[2], points[3]], 8.92)
  block([[9.15, points[2][1]], points[3], end, [9.15, 4.35]], 8.92)
  for (const [x, X] of [[0, 2.03], [9.15, length]]) {
    box(x, 8.91, -0.37, X, 10.8, -0.265, ashlar)
    box(x - 0.058, 10.5, -0.33, X + 0.058, 10.6, 0.112, cap)
    box(x - 0.125, 10.78, -0.34, X + 0.125, 10.98, 0.166, cap)
  }
  const boundary = x => [x, points[13][1] + (points[12][1] - points[13][1]) * (x - points[13][0]) / (points[12][0] - points[13][0])]
  const rear = boundary(points[5][0] - 0.31)
  block([start, end, points[4], [9.57, 25.56], points[14], points[15]], fit.deck)
  block([points[4], points[5], rear, points[13], points[14], [9.57, 25.56]], 8.88)
  box(0.18, 12.29, -7.12, 3.14, 16.11, -4.62, 0x89786e)
  box(7.52, 12.29, -6.83, 9.92, 14.78, -4.62, 0x857469)
  box(8.16, 12.29, -24.84, 9.86, 14.69, -21.61, shadow)

  // Intersection of the two best-fit planes, clipped to the oblique lot.
  const [A, B] = fit.sanctuary
  const plane = ([a, b, c]) => (x, d) => a + b * x + c * d
  function cross(p, q) {
    const gap = t => plane(A)(...t) - plane(B)(...t)
    const t = gap(p) / (gap(p) - gap(q))
    return p.map((v, i) => v + (q[i] - v) * t)
  }
  const front = cross(points[8], points[9]), back = cross(points[13], points[12])
  block([points[8], front, back, rear, points[5], points[6], points[7]], plane(A))
  block([front, points[9], points[10], points[11], points[12], back], plane(B))
  block([points[8], [18.35, 1.11], [18.26, 4.4], points[7]], 21.29)
  block([points[10], points[11], at(11, 12, 5.65), [29.82, 5.65]], fit.tower)
}

// The clear pier on the right shows courses about 17–18 pixels high,
// including a conspicuous cool pair between y=423 and 441. Vary adjacent
// block tones rather than drawing the fine mortar joints as dark lines.
function stonework(f, left, right) {
  const stones = [0x9d8778, 0xb29677, 0xa18e7b, 0xb19c89, 0xb9a18a, 0x9b8977, 0xad9071]
  const widths = [0.83, 0.58, 1.14, 0.79, 1.05]
  for (let i = 0; i < 30; i++) {
    const y = 0.25 + i * 0.333
    let l = left, j = i * 3 + Math.floor(left * 4)
    while (l < right) {
      const width = widths[j % widths.length]
      const r = l + width > right - 0.2 ? right : l + width
      const stone = stones[(j + Math.floor(j * j / 9)) % stones.length]
      panel(f, l, r, y, Math.min(y + 0.323, 9.98), 0.012, stone)
      l = r
      j += 4
    }
  }
}

export function draw(batch, { ring, fit }) {
  const base = rowFrame(batch, ring[0], ring[1], -0.68)
  roofs(batch, base, ring, fit)
  // Rectified opening coordinates were read at square-pixel scale. Bring the
  // height up to the crest from the scan while keeping the mapped front width.
  const scale = fit.cornice / 10.16
  const f = {
    box(l, y, z, r, h, d, ...args) { base.box(l, y * scale, z, r, h * scale, d, ...args) },
    face(points, ...args) { base.face(points.map(([x, y, z]) => [x, y * scale, z]), ...args) },
  }
  const x = fit.axes[1], top = 10.8 / scale
  let last = 0
  for (const [i, u] of fit.axes.entries()) {
    const side = i !== 1, r = side ? 0.342 : 0.99, sill = side ? i ? 1.59 : 1.66 : 5
    const l = u - r, right = u + r
    panel(f, last, l, -0.45, top, 0, ashlar)
    stonework(f, last, l)
    if (side) panel(f, l, right, -0.45, sill, 0, ashlar)
    else {
      panel(f, l, right, -0.45, 0.66, 0, shadow)
      panel(f, l, right, 4, sill, 0, ashlar)
      entrance(f, x)
    }
    window(f, u, r, sill, side ? 8.21 : 8.03, top, side ? 0.225 : 0.294)
    last = right
  }
  panel(f, last, base.length, -0.45, top, 0, ashlar)
  stonework(f, last, base.length)
  panel(f, 8.29, 8.72, 4.25, 4.576, 0.022, 0x837e75)
  panel(f, 8.72, 9.09, 4.25, 4.576, 0.022, 0x897964)
  // Low iron fence, entry gap and a central handrail on the four steps.
  for (const [l, r] of [[0, x - 1.41], [x + 1.41, base.length]]) {
    for (const y of [0.09, 1.06]) f.box(l, y, 1.42, r, y + 0.048, 1.49, iron)
    for (let p = l; p < r; p += 0.203) f.box(p, -0.12, 1.433, p + 0.042, 1.24, 1.477, iron)
  }
  for (const p of [x - 1.42, x + 1.42]) {
    f.box(p - 0.075, -0.13, 1.38, p + 0.075, 1.43, 1.54, iron)
    f.box(p - 0.113, 1.27, 1.34, p + 0.113, 1.37, 1.58, iron)
  }
  for (const z of [0.27, 1.31]) f.box(x - 0.021, 0.12, z, x + 0.021, 1.56 - 0.43 * z, z + 0.05, iron)
  for (const u of [x - 0.03, x + 0.03]) f.face([[u, 1.43, 0.27], [u, 1.49, 0.27], [u, 1.03, 1.36], [u, 0.97, 1.36]], iron)
}
