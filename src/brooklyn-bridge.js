// Brooklyn Bridge: four cable planes, a raised promenade and five traffic lanes.
// Span, openings, truss depth and clearance: HAER NY-18, pp. 2–3.
// https://tile.loc.gov/storage-services/master/pnp/habshaer/ny/ny1200/ny1234/data/ny1234data.pdf
// Stations run toward Brooklyn from midspan, offsets toward the harbor. The
// centerline and approach limits follow OpenFreeMap 14/4824/6160; the grades
// ease down to the game's flat streets rather than modeling interchange ramps.
const tower = Math.hypot(168, 176) // half of the measured span
const anchor = 527
const ends = [-1, 1]
const granite = 0xc8b293,
  trim = 0xead3ac,
  footing = 0x99846e,
  iron = 0x5d5045,
  paint = 0xb18b66,
  bronze = 0x80644c,
  amber = 0xffd991

// Deck top, metres above water. Use the same breakpoints for the soffit,
// lane lines, stiffening trusses and the feet of the hangers.
const stations = [-950, -564, -anchor, -tower, -tower / 2, 0, tower / 2, tower, anchor, 564, 756, 818]
function road(a) {
  const x = Math.abs(a)
  if (x <= tower / 2) return 43 - (x / tower) * 2
  if (x <= tower) return 45 - (x / tower) * 6
  if (x <= anchor) return 39 - ((x - tower) / (anchor - tower)) * 10
  return 29 - ((x - anchor) / ((a < 0 ? 950 : 818) - anchor)) * 27.4
}

function frame(m, floodlit = false) {
  function vertex([a, y, b], tint, light, kind) {
    return m.vertex(
      638 + (168 * a - 176 * b) / tower,
      y,
      920 + (176 * a + 168 * b) / tower,
      tint,
      light,
      floodlit && !kind && tint !== iron ? 0.25 : kind,
    )
  }
  function quad(p, q, r, s, tint, light = 1, kind = 0) {
    m.quad(...[p, q, r, s].map((v) => vertex(v, tint, light, kind)))
  }
  function block(a, y, b, length, height, width, tint) {
    const l = a - length / 2,
      r = a + length / 2,
      u = b - width / 2,
      v = b + width / 2,
      top = y + height
    for (const x of [l, r])
      quad([x, y, u], [x, top, u], [x, top, v], [x, y, v], tint, x === r ? 0.71 : 0.95)
    for (const z of [u, v])
      quad([l, y, z], [l, top, z], [r, top, z], [r, y, z], tint, z === v ? 0.89 : 0.77)
    quad([l, top, u], [l, top, v], [r, top, v], [r, top, u], tint)
  }
  // Crossed ribbons keep thin rods legible both in elevation and down the deck.
  function rod([a, y, b], [c, t, d], w, tint) {
    const k = w / Math.hypot(c - a, t - y),
      u = (t - y) * k,
      v = (a - c) * k
    quad([a - u, y - v, b], [a + u, y + v, b], [c + u, t + v, d], [c - u, t - v, d], tint, 0.84)
    quad([a, y, b - w], [a, y, b + w], [c, t, d + w], [c, t, d - w], tint)
  }
  return { quad, block, rod }
}

// Cut each pointed opening through the full depth of the stone. The outer
// row is raised and split into alternating wedge stones on both elevations.
const arch = [
  [-1, 0],
  [-0.96, 0.29],
  [-0.84, 0.54],
  [-0.63, 0.74],
  [-0.35, 0.89],
  [0, 1],
  [0.35, 0.89],
  [0.63, 0.74],
  [0.84, 0.54],
  [0.96, 0.29],
  [1, 0],
]
function portal({ quad }, a, b) {
  for (let i = 1; i < arch.length; i++) {
    const [u, h] = arch[i - 1],
      [v, k] = arch[i],
      y = 62 + 13 * h,
      t = 62 + 13 * k,
      p = b + 5.15 * u,
      q = b + 5.15 * v
    quad([a - 5.5, y, p], [a - 5.5, t, q], [a + 5.5, t, q], [a + 5.5, y, p], footing, 0.76)
    for (const side of ends) {
      const x = a + side * 5.5,
        r = x + side * 0.22,
        light = side > 0 ? 0.72 : 0.95
      quad([x, y, p], [x, t, q], [x, 80.5, q], [x, 80.5, p], granite, light)
      quad(
        [r, y, p],
        [r, t, q],
        [r, t + 1.1 * k, q + v],
        [r, y + 1.1 * h, p + u],
        i % 2 ? trim : 0xd9bf99,
        light,
      )
      quad([x, y, p], [x, t, q], [r, t, q], [r, y, p], bronze)
      quad(
        [x, y + 1.1 * h, p + u],
        [x, t + 1.1 * k, q + v],
        [r, t + 1.1 * k, q + v],
        [r, y + 1.1 * h, p + u],
        trim,
      )
    }
  }
}

function masonry(f, a) {
  const { quad, block, rod } = f
  // Battered river piers with cutwaters, a tide mark and projecting ledges.
  function ring(y, w, d) {
    return [
      [-w, -d + 5],
      [-w + 3, -d],
      [w - 3, -d],
      [w, -d + 5],
      [w, d - 5],
      [w - 3, d],
      [-w + 3, d],
      [-w, d - 5],
    ].map(([x, z]) => [a + x, y, z])
  }
  let lower = ring(-2, 9, 21.4)
  for (const [y, w, d, color] of [
    [2, 9, 21.4, 0x706454],
    [5, 8.9, 21.3, footing],
    [5.6, 9, 21.5, granite],
    [6, 8.5, 21, trim],
    [32.8, 7, 19, 0xb5a189],
    [33.5, 7.5, 19.5, trim],
    [35.5, 7.5, 19.5, granite],
    [36, 7, 18, trim],
  ]) {
    const upper = ring(y, w, d)
    for (let i = 0; i < 8; i++) {
      const j = (i + 1) % 8
      quad(lower[i], upper[i], upper[j], lower[j], color, 0.85 + 0.14 * Math.cos((i * Math.PI) / 4))
    }
    lower = upper
  }
  block(a, 35, 0, 14, 1.5, 36, granite)
  for (const b of [-14.5, 0, 14.5]) {
    const width = b === 0 ? 3.9 : 4.5
    block(a, 36.5, b, 11, 44, width, granite)
    for (const y of [40, 60.8, 77.8]) {
      block(a, y, b, 11.7, 0.85, width + 0.6, footing)
      block(a, y + 0.85, b, 12, 0.35, width + 0.9, trim)
    }
    block(a, 81.8, b, 11.8, 1.8, width + 0.6, granite)
    block(a, 83.6, b, 12.2, 0.4, width + 1, trim)
    for (const side of ends) {
      const x = a + side * 5.7
      block(x, 41.2, b, 0.55, 19.6, width - 1.15, 0xd6bd98)
      block(x, 62, b, 0.55, 15.8, width - 2, 0xd6bd98)
      block(x, 78.7, b, 0.45, 1.5, width - 1.2, bronze)
    }
  }
  block(a, 80.5, 0, 11.8, 1.3, 34.5, trim)
  for (const side of ends) portal(f, a, side * 7.1)
  // A small wind-folded flag above the central saddle.
  rod([a, 84, 0], [a, 96, 0], 0.12, iron)
  for (let i = 0; i < 13; i++) {
    const y = 95.6 - i * 0.23
    for (const [x, z, X, Z] of [
      [0, 0, 2.2, 0.7],
      [2.2, 0.7, 5.3, 0.2],
    ])
      quad(
        [a + x, y, z],
        [a + X, y, Z],
        [a + X, y - 0.23, Z],
        [a + x, y - 0.23, z],
        i < 7 && !x ? 0x304e79 : i % 2 ? 0xf9f6ea : 0xb64443,
      )
  }
}

function deck({ quad }) {
  for (let i = 1; i < stations.length; i++) {
    const a = stations[i - 1],
      c = stations[i],
      y = road(a),
      t = road(c)
    const spans = a >= -anchor && c <= anchor
    // Asphalt, bike lane and divider are contiguous strips, not decals.
    function strip(b, d, h, color, light = 1, kind = 0) {
      quad([a, y + h, b], [a, y + h, d], [c, t + h, d], [c, t + h, b], color, light, kind)
    }
    function web(b, lo, hi, color) {
      quad([a, y + lo, b], [a, y + hi, b], [c, t + hi, b], [c, t + lo, b], color, 0.82)
    }
    strip(-13, -5.9, 0, 0x817f7b, 1, -1)
    strip(-5.9, -5.5, 0, 0xe5dcc4)
    strip(-5.5, -2.45, 0, 0x65998a)
    strip(-2.45, 13, 0, 0x817f7b, 1, -1)
    strip(-13, 13, -1.85, iron, 0.68)
    for (const side of ends) {
      const b = side * 13
      web(b, -1.85, 0.7, bronze)
      strip(b - 0.28, b + 0.28, 0.7, paint)
      strip(b - 0.28, b + 0.28, -1.48, iron)
      web(b, 1.08, 1.27, trim)
      if (spans) {
        web(b, 4.65, 5.15, paint)
        strip(b - 0.3, b + 0.3, 5.15, trim)
        web(side * 2.45, 0, 0.85, bronze)
      }
    }
    const n = Math.round((c - a) / 8)
    for (let j = 0; j < n; j++) {
      const x = a + ((c - a) * j) / n,
        X = a + ((c - a) * (j + 1)) / n,
        h = road(x),
        H = road(X)
      for (const side of ends) {
        const b = side * 13,
          top = spans ? 4.8 : 1.15
        quad(
          [x, h + 0.5, b + 0.08],
          [x + 0.33, h + 0.5, b + 0.08],
          [x + 0.33, h + top, b + 0.08],
          [x, h + top, b + 0.08],
          paint,
        )
        if (!spans) continue
        const l = j % 2 ? 0.5 : 4.8,
          r = 5.3 - l
        for (const z of [b - 0.06, side * 2.52])
          quad([x, h + l, z], [x, h + l + 0.36, z], [X, H + r + 0.36, z], [X, H + r, z], bronze)
      }
      if (j % 2 === 0)
        for (const b of [-9.5, 5.95, 9.4])
          quad(
            [x, h + 0.045, b],
            [x, h + 0.045, b + 0.16],
            [x + 3, road(x + 3) + 0.045, b + 0.16],
            [x + 3, road(x + 3) + 0.045, b],
            0xe1dacb,
          )
    }
  }

  for (const x of [-950, 818]) quad([x, -0.25, -13], [x, -0.25, 13], [x, 1.6, 13], [x, 1.6, -13], bronze)
}

function promenade({ quad, rod }) {
  // Split around the central masonry pier, as in the two promenade paths
  // in OpenFreeMap. The timber walk flares into overlooks at the towers.
  const walk = (a) => road(a) + Math.min(4.35, (950 + a) / 22, (818 - a) / 22) + 0.12
  const stops = [
    -950,
    -854,
    -anchor,
    -tower - 22,
    -tower - 8,
    -tower,
    -tower + 8,
    -tower + 22,
    -tower / 2,
    0,
    tower / 2,
    tower - 22,
    tower - 8,
    tower,
    tower + 8,
    tower + 22,
    anchor,
    722,
    818,
  ]
  for (let i = 1; i < stops.length; i++) {
    const a = stops[i - 1],
      c = stops[i],
      y = walk(a),
      t = walk(c)
    const p = Math.abs(Math.abs(a) - tower) < 9 ? 3 : 0,
      q = Math.abs(Math.abs(c) - tower) < 9 ? 3 : 0
    for (const side of ends) {
      const u = side * p,
        v = side * q,
        b = u + side * 2.45,
        d = v + side * 2.45
      quad([a, y, u], [a, y, b], [c, t, d], [c, t, v], 0xd0a676)
      quad([a, y, b], [a, y - 0.45, b], [c, t - 0.45, d], [c, t, d], iron)
      if (p || q) {
        quad([a, y, u], [a, y + 1.2, u], [c, t + 1.2, v], [c, t, v], bronze)
      } else if (a < -anchor || c > anchor) {
        const z = side * 2.15
        quad([a, y, z], [a, road(a), z], [c, road(c), z], [c, t, z], footing)
      }
      for (const h of [0.43, 1.13])
        quad([a, y + h, b], [a, y + h + 0.15, b], [c, t + h + 0.15, d], [c, t + h, d], bronze)
      const n = Math.ceil((c - a) / 9)
      for (let j = 0; j < n; j++) {
        const x = a + ((c - a) * j) / n,
          z = b + ((d - b) * j) / n,
          h = walk(x)
        quad([x, h, z - 0.09], [x, h, z + 0.09], [x, h + 1.25, z + 0.09], [x, h + 1.25, z - 0.09], iron)
      }
    }
  }
  for (let a = -893; a < 810; a += 38) {
    if (Math.abs(Math.abs(a) - tower) < 23) continue
    const y = walk(a)
    rod([a, y, 0], [a, y + 4, 0], 0.1, iron)
    quad(
      [a - 0.4, y + 4, -0.4],
      [a + 0.4, y + 4, -0.4],
      [a + 0.4, y + 4, 0.4],
      [a - 0.4, y + 4, 0.4],
      iron,
    )
    for (const side of ends)
      quad(
        [a - 0.25, y + 4, side * 0.25],
        [a + 0.25, y + 4, -side * 0.25],
        [a + 0.44, y + 4.88, -side * 0.44],
        [a - 0.44, y + 4.88, side * 0.44],
        amber,
        1,
        9,
      )
    quad(
      [a - 0.5, y + 4.88, -0.5],
      [a + 0.5, y + 4.88, -0.5],
      [a + 0.5, y + 4.88, 0.5],
      [a - 0.5, y + 4.88, 0.5],
      iron,
    )
  }
}

function cables({ quad, rod }) {
  for (const side of ends) {
    for (const b of [-13, -2.45, 2.45, 13]) {
      const inner = Math.abs(b) < 3
      // A triangular section gives the main cable a lit crown and a dark
      // underside. The shorter backstays disappear into the anchor vaults.
      for (const dir of ends) {
        // Group suspenders at roughly 11 m intervals for the resident mesh.
        const n = dir < 0 ? 22 : 26
        const x = (i) => side * (tower + (dir < 0 ? -tower : anchor - tower) * (i / n))
        const y = (i) => 49 + 34 * (1 - i / n) ** 2 - (dir > 0 ? (23 * i) / n : 0)
        const z = (i) => b + (inner ? -Math.sign(b) : Math.sign(b)) * 1.28 * (1 - i / n)
        function section(i, h, offset) {
          return [x(i), y(i) + h, z(i) + offset]
        }
        for (let i = 0; i < n; i++) {
          for (const k of ends)
            quad(
              section(i, -0.36, 0),
              section(i, 0.24, k * 0.31),
              section(i + 1, 0.24, k * 0.31),
              section(i + 1, -0.36, 0),
              k > 0 ? paint : iron,
            )
          quad(
            section(i, 0.24, -0.31),
            section(i, 0.24, 0.31),
            section(i + 1, 0.24, 0.31),
            section(i + 1, 0.24, -0.31),
            trim,
          )
          const a = x(i),
            h = road(a)
          // Tilt each ribbon in plan to show from the deck and the river.
          if (i && y(i) > h + 0.8)
            quad(
              [a - 0.1, h + 0.5, b - 0.08],
              [a + 0.1, h + 0.5, b + 0.08],
              [a + 0.1, y(i), z(i) + 0.08],
              [a - 0.1, y(i), z(i) - 0.08],
              iron,
            )
          if (!inner && i && i % 2 === 0 && y(i) > h + 4)
            quad(
              [a - 0.35, y(i), z(i) - 0.35],
              [a + 0.35, y(i), z(i) + 0.35],
              [a + 0.35, y(i) + 0.95, z(i) + 0.35],
              [a - 0.35, y(i) + 0.95, z(i) - 0.35],
              amber,
              1,
              9,
            )
        }
        // The diagonal fan is distinct from the vertical suspenders.
        for (let i = 0; i < 16; i++) {
          const a = side * (tower + dir * (17 + i * 7))
          rod([side * (tower + dir * 5), 79.5, z(0)], [a, road(a) + 0.6, b], 0.11, bronze)
        }
      }
    }
  }
}

function approaches({ block, quad }) {
  // Anchor plates lie in massive stone vaults. The grades continue over a
  // masonry arcade on the Brooklyn side and steel bents on the city side.
  for (const side of ends) {
    const a = side * 545
    block(a, -2, 0, 39, 5, 36, footing)
    block(a, 3, 0, 36, 20.5, 32, granite)
    block(a, 23.5, 0, 37.5, 1.2, 33.4, trim)
    block(a, 24.7, 0, 36, 0.7, 31, footing)
    block(a - side * 8, 25.4, 0, 20, 1.5, 30, granite)
    for (const end of ends) {
      for (const x of [-14, -7, 0, 7, 14]) block(a + x, 3, end * 16, 1.25, 20.5, 1, 0xb49b7f)
      for (const b of [-12, -4, 4, 12]) block(a + end * 18, 3, b, 2, 20.5, 2, 0xb49b7f)
    }
  }
  for (const a of [
    -915, -880, -825, -781, -736, -694, -650, -597, 582, 604, 649, 673, 713, 737, 774, 797,
  ]) {
    const y = road(a) - 2.7
    block(a, y, 0, 3, 1.24, 25.6, a < 0 ? bronze : trim)
    if (a < 0) {
      for (const b of [-10, 0, 10]) block(a, -2, b, 2, y + 2, 2, iron)
    } else {
      block(a, -2, 0, 6, y + 2, 25, footing)
    }
  }
  for (const [a, c] of [
    [582, 604],
    [649, 673],
    [713, 737],
    [774, 797],
  ]) {
    const r = (c - a) / 2 - 3
    let x = a + 3,
      y = road(x) - 6.8
    for (let i = 1; i <= 6; i++) {
      const angle = (Math.PI * i) / 6,
        X = a + 3 + r * (1 - Math.cos(angle)),
        Y = road(X) - 6.8 + 4 * Math.sin(angle)
      for (const b of [-12.4, 12.4])
        quad([x, road(x) - 1.7, b], [x, y, b], [X, Y, b], [X, road(X) - 1.7, b], granite)
      quad([x, y, -12.4], [x, y, 12.4], [X, Y, 12.4], [X, Y, -12.4], footing, 0.6)
      x = X
      y = Y
    }
  }
}

export function brooklynBridge(m) {
  const f = frame(m)
  const towers = frame(m, true)
  for (const side of ends) masonry(towers, side * tower)
  deck(f)
  promenade(f)
  cables(f)
  approaches(f)
}
