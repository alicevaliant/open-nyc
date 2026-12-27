// Local meters, Y up; the customer faces the counter or box doors from -Z.
const steel = 0xb9c8cb
const chrome = 0xe0e8e5
const dark = 0x303a42
const angles = (n) => Array.from({ length: n }, (_, i) => (2 * Math.PI * i) / n)

function panel(m, points, color, light) {
  const ids = points.map((p, i) => m.vertex(...p, color, Array.isArray(light) ? light[i] : light))
  if (ids.length === 3) m.indices.push(...ids)
  else m.quad(...ids)
}

function front(m, x, y, z, w, h, color, light = 0.86) {
  panel(
    m,
    [
      [x - w / 2, y - h / 2, z],
      [x - w / 2, y + h / 2, z],
      [x + w / 2, y + h / 2, z],
      [x + w / 2, y - h / 2, z],
    ],
    color,
    light,
  )
}

function block(m, x, y, z, w, h, d, color) {
  const a = x - w / 2,
    b = x + w / 2,
    l = y - h / 2,
    t = y + h / 2
  const u = z - d / 2,
    v = z + d / 2
  front(m, x, y, u, w, h, color)
  panel(
    m,
    [
      [a, l, v],
      [b, l, v],
      [b, t, v],
      [a, t, v],
    ],
    color,
    0.95,
  )
  panel(
    m,
    [
      [a, l, u],
      [a, l, v],
      [a, t, v],
      [a, t, u],
    ],
    color,
    1.02,
  )
  panel(
    m,
    [
      [b, l, v],
      [b, l, u],
      [b, t, u],
      [b, t, v],
    ],
    color,
    0.69,
  )
  panel(
    m,
    [
      [a, t, u],
      [a, t, v],
      [b, t, v],
      [b, t, u],
    ],
    color,
    1.14,
  )
  panel(
    m,
    [
      [a, l, u],
      [b, l, u],
      [b, l, v],
      [a, l, v],
    ],
    color,
    0.56,
  )
}

// Run bands along a profile. The material of each band is independent of its neighbors.
function round(m, levels, color, n, frame, closeBase = false) {
  const arc = angles(n).map((a) => [Math.cos(a), Math.sin(a)])
  const vertices = ([h, r], tint) =>
    arc.map(([c, s]) => m.vertex(...frame(r * c, h, r * s), tint, 0.86 - 0.22 * c + 0.09 * s))
  let ring, lastTint
  for (let k = 1; k < levels.length; k++) {
    const tint = levels[k][2] ?? color
    const prev = tint === lastTint ? ring : vertices(levels[k - 1], tint)
    ring = vertices(levels[k], tint)
    lastTint = tint
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n
      m.quad(prev[i], ring[i], ring[j], prev[j])
    }
    if (k === 1 && closeBase) for (let i = 2; i < n; i++) m.indices.push(prev[0], prev[i - 1], prev[i])
  }
  for (let i = 2; i < n; i++) m.indices.push(ring[0], ring[i], ring[i - 1])
}

function canopy(m) {
  const peak = [0, 2.93, 0]
  const arc = angles(16)
  const edge = (i, r, y) => [1.105 * r * Math.cos(arc[i]), y, 0.765 * r * Math.sin(arc[i])]
  for (let i = 0; i < 16; i++) {
    const j = (i + 1) % 16
    const color = Math.floor(i / 2) % 2 ? 0x2666ee : 0xffd336
    const light = 0.99 - 0.17 * Math.cos(arc[i]) + 0.1 * Math.sin(arc[i])
    const nextLight = 0.99 - 0.17 * Math.cos(arc[j]) + 0.1 * Math.sin(arc[j])
    const shoulder = edge(i, 0.64, 2.74),
      nextShoulder = edge(j, 0.64, 2.74)
    const rim = edge(i, 1, 2.43),
      nextRim = edge(j, 1, 2.43)
    panel(m, [peak, nextShoulder, shoulder], color, [1.09, nextLight, light])
    panel(m, [shoulder, nextShoulder, nextRim, rim], color, [
      light,
      nextLight,
      nextLight - 0.1,
      light - 0.1,
    ])
    panel(m, [rim, nextRim, edge(j, 1, j % 2 ? 2.335 : 2.38), edge(i, 1, i % 2 ? 2.335 : 2.38)], color, [
      light - 0.13,
      nextLight - 0.13,
      nextLight - 0.23,
      light - 0.23,
    ])
    if (!(i % 2)) {
      // The slim radial stays sit just under the two crown slopes.
      const start = [0, 2.87, 0]
      const knee = edge(i, 0.64, 2.719),
        tip = edge(i, 0.983, 2.419)
      const below = ([x, y, z]) => [x, y - 0.011, z]
      panel(m, [start, knee, below(knee), below(start)], steel, 0.78)
      panel(m, [knee, tip, below(tip), below(knee)], steel, 0.78)
    }
  }
  round(
    m,
    [
      [1.068, 0.024],
      [2.96, 0.024],
      [2.986, 0.037],
    ],
    chrome,
    6,
    (x, y, z) => [x, y, z],
  )
}

export function cart(m) {
  block(m, 0, 0.365, 0, 1.77, 0.11, 0.84, dark)
  block(m, 0, 0.718, 0, 1.79, 0.61, 0.84, steel)
  block(m, 0, 1.037, -0.015, 1.93, 0.062, 0.94, chrome)
  block(m, 0, 0.895, -0.474, 1.62, 0.042, 0.16, steel)
  front(m, 0, 0.951, -0.421, 1.69, 0.038, 0x73828b)
  front(m, 0, 0.42, -0.421, 1.78, 0.054, 0x667982)
  for (const x of [-0.72, 0.72]) {
    block(m, x, 0.16, 0.315, 0.083, 0.32, 0.083, dark)
    round(
      m,
      [
        [0.395, 0.225],
        [0.492, 0.225],
        [0.522, 0.164],
        [0.526, 0.101, steel],
        [0.548, 0.059, chrome],
      ],
      0x252d34,
      10,
      (a, h, b) => [x - b, 0.225 + a, -h],
    )
  }
  for (const x of [-0.458, 0.458]) {
    front(m, x, 0.677, -0.422, 0.765, 0.423, 0x81939b)
    front(m, x, 0.68, -0.423, 0.747, 0.405, steel)
    front(m, x, 0.77, -0.424, 0.739, 0.083, 0xc8d2d2, 0.98)
    block(m, x, 0.8, -0.442, 0.18, 0.022, 0.034, dark)
  }
  // Rear flue, griddle plate, a shallow catch tray and toasted buns.
  block(m, -0.475, 1.1, 0.02, 0.71, 0.064, 0.55, dark)
  block(m, -0.475, 1.173, 0.28, 0.71, 0.083, 0.022, steel)
  block(m, 0.435, 1.092, 0.145, 0.556, 0.046, 0.43, steel)
  panel(
    m,
    [
      [0.181, 1.116, -0.047],
      [0.181, 1.116, 0.337],
      [0.689, 1.116, 0.337],
      [0.689, 1.116, -0.047],
    ],
    0x433834,
    0.88,
  )
  for (const z of [-0.154, -0.038, 0.079]) {
    round(
      m,
      [
        [-0.592, 0.032],
        [-0.358, 0.032],
      ],
      0xecad59,
      5,
      (a, h, b) => [h, 1.145 + a, z - b],
      true,
    )
    round(
      m,
      [
        [-0.601, 0.022],
        [-0.346, 0.022],
      ],
      0x9d422d,
      5,
      (a, h, b) => [h, 1.165 + a, z - b],
      true,
    )
  }
  for (const [x, color] of [
    [0.647, 0xcd342b],
    [0.765, 0xffc42b],
  ]) {
    round(
      m,
      [
        [1.067, 0.045],
        [1.21, 0.044],
        [1.233, 0.027],
        [1.273, 0.012, chrome],
      ],
      color,
      6,
      (a, y, b) => [x + a, y, -0.27 + b],
    )
  }
  canopy(m)
}

export function boxes(m) {
  for (const [x, h, color] of [
    [-0.55, 1.12, 0xc23d38],
    [0, 1.23, 0x326ccc],
    [0.55, 1.06, 0xdfa434],
  ]) {
    block(m, x, 0.03125, 0, 0.49, 0.0625, 0.51, dark)
    block(m, x, 0.13, 0.015, 0.26, 0.2, 0.32, color)
    const a = x - 0.23,
      b = x + 0.23
    const profile = [
      [0.22, -0.236],
      [h - 0.26, -0.236],
      [h, -0.146],
      [h, 0.234],
      [0.22, 0.234],
    ]
    const side = (xx) => profile.map(([y, z]) => [xx, y, z])
    const lo = side(a),
      hi = side(b)
    for (let i = 2; i < profile.length; i++) {
      panel(m, [lo[0], lo[i], lo[i - 1]], color, 1.02)
      panel(m, [hi[0], hi[i - 1], hi[i]], color, 0.69)
    }
    for (let i = 0; i < profile.length; i++) {
      const j = (i + 1) % profile.length
      panel(m, [lo[i], lo[j], hi[j], hi[i]], color, [0.88, 1.03, 1.14, 0.96, 0.56][i])
    }
    const window = (w, y0, y1, inset, tint) => {
      const point = (dx, dy) => [x + dx, h + dy, -0.146 + (dy * 0.09) / 0.26 - inset]
      panel(m, [point(-w / 2, y0), point(-w / 2, y1), point(w / 2, y1), point(w / 2, y0)], tint, 1.05)
    }
    window(0.367, -0.23, -0.039, 0.002, dark)
    window(0.325, -0.21, -0.058, 0.004, 0xd6dad2)
    window(0.269, -0.084, -0.073, 0.006, chrome)
    window(0.107, -0.19, -0.106, 0.006, 0x838e93)
    front(m, x, 0.42, -0.238, 0.38, 0.075, color, 0.73)
    front(m, x, h - 0.32, -0.238, 0.383, 0.077, color, 0.75)
    block(m, x, h - 0.32, -0.248, 0.157, 0.025, 0.032, dark)
    front(m, x + 0.145, h - 0.32, -0.24, 0.023, 0.028, chrome)
  }
}
