// Illustrative details missing from the height polygons. Dimensions in local meters.
import { TILE } from './geo.js'

function model(m, x, z, angle = 0, scale = 1) {
  const cos = Math.cos(angle) * scale,
    sin = Math.sin(angle) * scale
  function point([a, h, b], color, light = 1) {
    return m.vertex(x + a * cos - b * sin, h * scale, z + b * cos + a * sin, color, light)
  }
  function quad(a, b, c, d, color, light = 1) {
    m.quad(
      point(a, color, light),
      point(b, color, light),
      point(c, color, light),
      point(d, color, light),
    )
  }
  function box(a, h, b, w, height, d, color, cap = true) {
    const i = a - w / 2,
      j = a + w / 2,
      u = b - d / 2,
      v = b + d / 2,
      t = h + height
    quad([i, h, u], [i, h, v], [i, t, v], [i, t, u], color, 0.93)
    quad([j, h, u], [j, h, v], [j, t, v], [j, t, u], color, 0.68)
    quad([i, h, u], [j, h, u], [j, t, u], [i, t, u], color, 0.78)
    quad([i, h, v], [j, h, v], [j, t, v], [i, t, v], color, 0.87)
    if (cap) quad([i, t, u], [j, t, u], [j, t, v], [i, t, v], color)
  }
  // Tapered vertical solids, optionally offset between levels.
  function lathe(levels, color, n = 10) {
    let prev
    for (const [a, h, b, r] of levels) {
      if (r === 0) {
        // A point closes the last ring without a collapsed quad per facet.
        const tip = point([a, h, b], color)
        for (let i = 0; i < n; i++) m.indices.push(prev[i], prev[(i + 1) % n], tip)
        return
      }
      const ring = Array.from({ length: n }, (_, i) => {
        const t = (Math.PI * 2 * i) / n
        return point(
          [a + r * Math.cos(t), h, b + r * Math.sin(t)],
          color,
          0.86 - 0.2 * Math.cos(t + angle),
        )
      })
      if (prev)
        for (let i = 0; i < n; i++) {
          const next = (i + 1) % n
          m.quad(prev[i], prev[next], ring[next], ring[i])
        }
      prev = ring
    }
  }
  return { point, quad, box, lathe }
}

// Two masonry portals per Brooklyn Bridge tower. The pointed soffit is cut
// through the full depth of the tower, rather than painted on a crossbeam.
const archProfile = [
  [-1, 0],
  [-0.94, 0.32],
  [-0.76, 0.6],
  [-0.45, 0.82],
  [0, 1],
  [0.45, 0.82],
  [0.76, 0.6],
  [0.94, 0.32],
  [1, 0],
]
function gothicPortal({ quad }, a, b, w, h, stone) {
  const left = a - 4.99,
    right = a + 4.99,
    soffit = 0xbda183
  for (let i = 1; i < archProfile.length; i++) {
    const [u, y] = archProfile[i - 1],
      [v, t] = archProfile[i],
      z0 = b + u * (w / 2 - 2),
      z1 = b + v * (w / 2 - 2),
      y0 = h - 28 + y * 19,
      y1 = h - 28 + t * 19
    quad([left, y0, z0], [left, y1, z1], [left, h - 2, z1], [left, h - 2, z0], stone, 0.93)
    quad([right, y0, z0], [right, y1, z1], [right, h - 2, z1], [right, h - 2, z0], stone, 0.68)
    quad([left, y0, z0], [right, y0, z0], [right, y1, z1], [left, y1, z1], soffit, 0.75)
  }
}

function crossing(m, x, z, dx, dz, brooklyn) {
  const forms = model(m, x, z, Math.atan2(dz, dx))
  const { box, quad } = forms
  const span = Math.hypot(dx, dz),
    w = brooklyn ? 13 : 17,
    h = brooklyn ? 83 : 102
  const color = brooklyn ? 0xd4b692 : 0x698aab,
    rope = brooklyn ? 0x6f6457 : 0x435d79
  box(0, 36, 0, span + 490, 4, w * 2, 0xa59a8a)
  for (const a of [-span / 2, span / 2]) {
    box(a, 0, 0, 18, 39, w * 2 + 6, color)
    for (const side of [-1, 0, 1]) {
      const b = side * w
      box(a, 39, b, 10, h - 39, 4, color)
      box(a, h - 1, b, 11, 2, 5, color)
    }
    if (brooklyn) {
      box(a, 34, 0, 19, 2, w * 2 + 7, 0xc7ad8b)
      box(a, h - 2, 0, 10.4, 1.4, 2 * w + 4.4, 0xe0c7a6)
      for (const side of [-1, 1]) gothicPortal(forms, a, (side * w) / 2, w, h, color)
    } else {
      box(a, h - 10, 0, 10, 9, 2 * w + 3, color)
    }
  }
  for (const b of [-w, w]) {
    box(0, 40, b, span + 490, 1.6, 1, rope)
    function height(a) {
      const k = Math.abs((2 * a) / span)
      return k <= 1 ? 45 + (h - 45) * k * k : 40 + (h - 40) * Math.max(0, 2 - k) ** 2
    }
    for (let i = -48; i < 48; i++) {
      const a = (i * span) / 48,
        c = ((i + 1) * span) / 48,
        y = height(a),
        t = height(c)
      quad([a, y, b], [c, t, b], [c, t - 1.55, b], [a, y - 1.55, b], rope)
      // The cable hides the pole tops, and the dead ends need no hangers.
      if (y > 40.25) box(a, 40, b, 0.55, y - 40, 0.55, rope, false)
    }
  }
}

function liberty(m) {
  const { lathe, box, point } = model(m, (-2 + 619 / 4096) * TILE, (1 + 1978 / 4096) * TILE, -0.68)
  const copper = 0x68b59f
  lathe(
    [
      [0, 47, 0, 8],
      [0, 50, 0, 7],
      [1, 62, 0, 5],
      [0, 69, 0, 4],
      [0, 73, 0, 5],
      [0, 74, 0, 0],
    ],
    copper,
  )
  lathe(
    [
      [0, 72, 0, 1.6],
      [0, 76, 0.4, 2.5],
      [0, 79, 0, 2.3],
      [0, 80, 0, 0],
    ],
    copper,
  )
  lathe(
    [
      [-3, 67, 0, 3.8],
      [-5, 76, 1, 2],
      [-6, 86, 2, 1.1],
      [-6, 89, 2, 0.8],
    ],
    copper,
  )
  lathe(
    [
      [4, 62, 0, 2],
      [5, 65, 2, 2.3],
      [4, 69, 4, 1],
    ],
    copper,
  )
  box(4, 65, 4, 3, 6, 1, 0x5ca18a)
  const crown = 0x76c2a8
  lathe(
    [
      [0, 77.8, 0.15, 2.47],
      [0, 79.2, 0.15, 2.62],
      [0, 79.8, 0.15, 2.25],
    ],
    crown,
    12,
  )
  for (let i = -3; i <= 3; i++) {
    const t = i * 0.54,
      a = Math.sin(t),
      b = Math.cos(t)
    const foot = point([2.45 * a, 78.6, 0.15 + 2.45 * b], crown, 0.78),
      left = point([2.32 * a - 0.64 * b, 79.3, 0.15 + 2.32 * b + 0.64 * a], crown),
      right = point([2.32 * a + 0.64 * b, 79.3, 0.15 + 2.32 * b - 0.64 * a], crown, 0.91),
      tip = point([5.6 * a, 82.8 - 0.6 * Math.abs(i), 0.15 + 5.6 * b], crown)
    m.indices.push(foot, left, tip, left, right, tip, right, foot, tip)
  }
  lathe(
    [
      [-6, 86, 2, 1],
      [-6, 89, 2, 2],
      [-6, 90, 2, 0],
    ],
    0x428676,
  )
  lathe(
    [
      [-6, 89, 2, 1.3],
      [-6, 91, 2, 1],
      [-5, 93, 2, 0],
    ],
    0xffbc35,
  )
}

// Convex waterline profiles. The orange boat has a blunt bow at each end;
// the smaller commuter boats have a single tapered bow and square stern.
const doubleEndedHull = [
  [-32, -3.6],
  [-24, -8],
  [24, -8],
  [32, -3.6],
  [32, 3.6],
  [24, 8],
  [-24, 8],
  [-32, 3.6],
]
const commuterHull = [
  [-27, -6.2],
  [-24, -8],
  [16, -8],
  [26, -5.9],
  [33, 0],
  [26, 5.9],
  [16, 8],
  [-24, 8],
  [-27, 6.2],
]

function ferry(m, x, z, angle, k, paint, doubleEnded = false) {
  const { point, quad, box } = model(m, x, z, angle, k)
  const outline = doubleEnded ? doubleEndedHull : commuterHull
  const hull = doubleEnded ? 0x673727 : 0x29495b
  const windows = 0x38596a
  const deck = 0xc6c6ad
  const center = point([0, 4, 0], deck)
  const rim = outline.map(([a, b]) => point([a, 4, b], deck))
  for (let i = 0; i < outline.length; i++) {
    const j = (i + 1) % outline.length
    const [a, b] = outline[i],
      [c, d] = outline[j],
      light = b + d > 0 ? 0.91 : 0.75
    quad([a * 0.95, 0, b * 0.82], [c * 0.95, 0, d * 0.82], [c, 2.6, d], [a, 2.6, b], hull, light)
    quad([a, 2.6, b], [c, 2.6, d], [c, 4, d], [a, 4, b], paint, light)
    m.indices.push(center, rim[i], rim[j])
  }

  // Glazing sits just outside the cabin walls; jambs read at harbor scale.
  function cabin(a, y, w, h, d, panes) {
    box(a, y, 0, w, h, d, paint)
    const spacing = (w - 2) / panes
    for (const side of [-1, 1]) {
      const b = side * (d / 2 + 0.035)
      for (let i = 0; i < panes; i++) {
        const left = a - w / 2 + 1.35 + i * spacing,
          right = left + spacing - 0.7
        quad(
          [left, y + 1, b],
          [right, y + 1, b],
          [right, y + h - 0.6, b],
          [left, y + h - 0.6, b],
          windows,
        )
      }
      const end = a + side * (w / 2 + 0.035),
        halfGlass = d / 2 - 0.9
      quad(
        [end, y + 1, -halfGlass],
        [end, y + 1, halfGlass],
        [end, y + h - 0.6, halfGlass],
        [end, y + h - 0.6, -halfGlass],
        windows,
      )
    }
  }

  if (doubleEnded) {
    cabin(0, 4, 48, 4.7, 14.5, 9)
    cabin(0, 8.7, 42, 3.6, 12.8, 8)
    box(0, 12.3, 0, 44, 0.55, 13.4, 0xed994c)
    for (const end of [-19, 19]) {
      cabin(end, 12.85, 6.8, 3.2, 8, 2)
      box(end, 16.05, 0, 7.3, 0.4, 8.5, 0xed994c)
    }
    box(0, 12.85, 0, 3.3, 3.6, 3.8, paint)
    box(0, 16.45, 0, 3.4, 0.8, 3.9, hull)
  } else {
    cabin(-3, 4, 38, 4.7, 13.6, 7)
    cabin(10, 8.7, 14, 3.0, 10, 3)
    box(10, 11.7, 0, 15, 0.55, 10.5, paint)
    box(7.5, 12.25, 0, 0.45, 2.8, 0.45, hull)
  }

  // Tapered foam trails astern; wide fades are left to the water shading.
  for (const side of [-1, 1]) {
    const wake = (a, b) => [a, 0.66, side * b]
    quad(wake(-27, 4), wake(-55, 17), wake(-123, 35), wake(-53, 14), 0xb5deda)
    quad(wake(-29, 2.6), wake(-51, 5.7), wake(-76, 5.9), wake(-36, 1.8), 0xc4e9e1)
  }
}
export function harbor(m) {
  crossing(m, 638, 920, 336, 352, true)
  crossing(m, 1134, 778, 173, 411, false)
  liberty(m)
  ferry(m, -497, 1720, -1.97, 1.07, 0xff7828, true)
  ferry(m, -1300, 1630, 0.78, 0.63, 0xf7fbfc)
  ferry(m, -1420, 760, 1.24, 0.52, 0xe6eeef)
  ferry(m, 102, 1318, 2.68, 0.64, 0xfefefa)
  ferry(m, -2005, 2220, 2.64, 0.74, 0xe5ecef)
  return m.pack()
}

// OSM stores the sloping corner panels as full-height triangles. Taper to
// the top square rather than extruding the whole octagon up to the roof.
export function tradeCenter(m) {
  const s = TILE / 4096
  const top = [
    [2302, 201],
    [2398, 171],
    [2430, 268],
    [2332, 299],
  ]
  const bottom = [
    [2268, 266],
    [2334, 138],
    [2463, 205],
    [2397, 332],
  ]
  for (let i = 0; i < 4; i++) {
    const j = (i + 1) % 4
    const v = ([x, z], y, u, light) => m.vertex((x - 4096) * s, y, z * s, 0xaad6ed, light, 2, u)
    const l = [0.69, 0.72, 1.12, 0.93][i]
    m.indices.push(
      v(bottom[i], 33, 0, l),
      v(bottom[j], 33, 63, l),
      v(top[i], 417, 31, l),
      v(top[i], 417, 0, l - 0.14),
      v(top[j], 417, 46, l - 0.14),
      v(bottom[j], 33, 23, l - 0.14),
    )
  }
  m.flat(
    top.map(([x, z]) => [(x - 4096) * s, z * s]),
    417,
    0xd3dae4,
  )
}
