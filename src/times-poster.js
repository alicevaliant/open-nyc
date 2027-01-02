import { eyeScreen, monitor } from './times-screen.js'
import { lettering as text } from './lettering.js'
import { TILE } from './geo.js'
import { campaign } from './times-art.js'

const ink = 0x111325,
  steel = 0x3b4456,
  white = 0xfff6d7
const pink = 0xff217c,
  gold = 0xffbe39

// District posters and individual survey drawings share the same world-height
// convention. A survey board is emitted only with its matching support.
export function ringFrame(m, a, b) {
  const point = ([x, z]) => [x * TILE / 4096, z * TILE / 4096]
  return frame(m, point(a), point(b))
}

export function frame(m, [x0, z0], [x1, z1]) {
  const span = Math.hypot(x1 - x0, z1 - z0)
  const c = (x1 - x0) / span,
    s = (z1 - z0) / span
  const point = (x, d) => [x0 + c * x - s * d, z0 + s * x + c * d]
  function face(points, color, kind = 0, light = 1) {
    const ids = points.map(([x, y, d], i) => {
      const [X, Z] = point(x, d)
      const tint = Array.isArray(color) ? color[i] : color
      if (kind === monitor) return m.vertex(X, y, Z, tint, y, kind, x)
      return m.vertex(X, y, Z, tint, light, kind)
    })
    if (ids.length === 4) m.quad(...ids)
    else m.indices.push(...ids)
  }
  // x center, y bottom, d front. Depth projects back into the facade.
  function panel(x, y, d, w, h, color, depth = 0, kind = 0, topKind = 0) {
    const l = x - w / 2,
      r = x + w / 2
    const rect = (z) => [
      [l, y, z],
      [r, y, z],
      [r, y + h, z],
      [l, y + h, z],
    ]
    const front = rect(d)
    face(front, color, kind)
    if (!depth) return
    const back = rect(d - depth)
    face(back, color, 0, 0.78)
    for (let i = 0; i < 4; i++) {
      const j = (i + 1) % 4
      face([front[i], front[j], back[j], back[i]], color, i === 2 ? topKind : 0, [0.55, 0.81, 1.12, 0.72][i])
    }
  }
  return { face, panel, point, span }
}

export function screenText(f, word, x, y, d, w, h, color, weight) {
  text(f, word, x, y, d, w, h, color, weight, monitor)
}

// Each poster is original vector art in a metric frame. Separate the drawn
// layers in depth so the long view down Broadway doesn't shimmer at night.
export function poster(f, x, y, w, h, title, bottom, top, accent) {
  const { face, panel } = f
  const r = Math.min(w, h)
  panel(x, y - 0.26, 0.72, w + 0.52, h + 0.52, ink, 0.76)
  panel(x, y - 0.16, 0.735, w + 0.32, h + 0.32, steel)
  panel(x, y, 0.77, w, h, [bottom, bottom, top, top], 0, monitor)
  if (title === 'RAIL' || title === 'VEIL' || title === 'FIZZ')
    return campaign(f, x, y, w, h, title, text)
  const band = (cx, cy, d, width, height, color) => panel(cx, cy, d, width, height, color, 0, monitor)
  function disc(cx, cy, d, radius, color, n = 36) {
    function p(i) {
      const t = (i * Math.PI * 2) / n
      return [cx + radius * Math.cos(t), cy + radius * Math.sin(t), d]
    }
    for (let i = 0; i < n; i++) face([[cx, cy, d], p(i), p(i + 1)], color, monitor)
  }
  function sparkle(cx, cy, radius) {
    for (const a of [-1, 1])
      face(
        [
          [cx + a * radius, cy, 0.85],
          [cx, cy + radius * 0.21, 0.85],
          [cx - a * radius, cy, 0.85],
          [cx, cy - radius * 0.21, 0.85],
        ].map(([u, v, z]) => (a > 0 ? [u, v, z] : [cx + v - cy, cy + u - cx, z])),
        white,
        monitor,
      )
  }
  if (title === 'BLOOM') {
    // Rosettes with offset petals. Keep the outer ring clear of the bezel.
    const cy = y + h * 0.58
    for (let j = 0; j < 2; j++) {
      const n = j ? 9 : 13
      for (let i = 0; i < n; i++) {
        const t = (2 * Math.PI * i) / n + j * 0.3
        const petal = (a, b) => [
          x + r * (Math.sin(t) * a + Math.cos(t) * b),
          cy + r * (Math.cos(t) * a - Math.sin(t) * b),
          0.82 + j * 0.04,
        ]
        const p = j ? 0.24 : 0.37
        face(
          [petal(0, 0), petal(p * 0.71, 0.05), petal(p, 0), petal(p * 0.71, -0.05)],
          j ? white : accent,
          monitor,
        )
      }
    }
    disc(x, cy, 0.91, r * 0.1, pink)
    disc(x, cy, 0.96, r * 0.065, gold)
    screenText(f, title, x, y + h * 0.05, 0.87, w * 0.81, h * 0.128, white, 1.17)
  } else if (title === 'JAZZ') {
    const key = w / 21
    for (let i = 0; i < 21; i++) {
      const left = x - w / 2 + i * key
      band(left + key / 2, y, 0.83, key * 0.96, h * 0.31, white)
      if (![2, 6].includes(i % 7)) band(left + key, y + h * 0.13, 0.88, key * 0.58, h * 0.18, ink)
      band(
        left + key / 2,
        y + h * 0.32,
        0.84,
        key * 0.63,
        h * (0.09 + 0.15 * Math.sin(i * 0.91) ** 2),
        accent,
      )
    }
    screenText(f, title, x, y + h * 0.61, 0.87, w * 0.77, h * 0.3, white, 1.25)
    // Center the optional night mark below the sharps on the fifth ivory key.
    return () => eyeScreen(f, x - 6 * key, y + h * 0.065, key * 0.43)
  } else if (title === 'TIMES') {
    // The two-line masthead of the north tower. Radial fan of light.
    const cy = y + h * 0.73
    for (let i = 0; i < 24; i++) {
      const p = (j) => [
        x + r * 0.24 * Math.cos((j * Math.PI) / 12),
        cy + r * 0.24 * Math.sin((j * Math.PI) / 12),
        0.83,
      ]
      face([[x, cy, 0.83], p(i), p(i + 0.7)], i % 2 ? accent : white, monitor)
    }
    disc(x, cy, 0.88, r * 0.165, pink)
    const radius = r * 0.122
    disc(x, cy, 0.94, radius, 0xffffff)
    screenText(f, title, x, y + h * 0.306, 0.87, w * 0.9, h * 0.162, white, 1.3)
    screenText(f, 'SQUARE', x, y + h * 0.146, 0.87, w * 0.9, h * 0.12, accent)
  } else if (title === 'MOON' || title === 'CITY') {
    const cy = y + h * 0.45
    disc(x, cy, 0.83, r * 0.27, accent)
    for (let i = 0; i < 10; i++) {
      sparkle(
        x + (i % 2 ? -1 : 1) * (0.31 + 0.036 * (i % 5)) * w,
        y + h * (0.37 + ((i * 7) % 10) * 0.032),
        (i % 3 ? 0.013 : 0.027) * r,
      )
    }
    for (let i = 0; i < 17; i++) {
      const cx = x + ((i - 8) * w) / 17
      const bh = h * (0.09 + (i === 8 ? 0.33 : 0.031 * ((i * 5) % 8)))
      band(cx, y, 0.89, w / 17, bh, i % 2 ? ink : 0x291258)
      if (i === 8) {
        band(cx, y + bh, 0.89, w / 27, h * 0.048, ink)
        band(cx, y + bh + h * 0.048, 0.89, w / 170, h * 0.085, ink)
      }
      for (let j = 1; j < 6 && j * h * 0.051 < bh; j++)
        band(cx, y + j * h * 0.044, 0.95, w / 29, h * 0.012, (j + i) % 3 ? bottom : white)
    }
    screenText(f, title, x, y + h * 0.76, 0.89, w * 0.78, h * 0.17, white, 1.2)
  } else {
    // A split sunrise. Cut the lower half of the sun into ribbons.
    const a = Math.min(0.41 * r, 0.28 * w),
      cx = x - w * 0.21,
      cy = y + h * 0.5
    disc(cx, cy, 0.83, a, accent)
    for (let i = 0; i < 7; i++) {
      const k = (i + 1) / 8
      band(cx, cy - k * a, 0.89, Math.sqrt(1 - k * k) * a * 2.06, k * a * 0.118, bottom)
    }
    screenText(f, title, x + w * 0.2, y + h * 0.31, 0.95, w * 0.52, Math.min(h * 0.4, w * 0.24), white, 1.16)
  }
}
