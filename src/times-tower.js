import { monitor } from './times-screen.js'

// Fitted architecture and night lighting for One Times Square at the head of
// the square. Footprint 1092857440 (OFM 14/4824/6157) rises 111 m; the mapped
// mast at 3230,1912 carries the 131 m ball. The 139 ft mast, 19th-floor
// cantilevered observation wrap, glass elevator and LED envelope follow public
// project descriptions (Skyscraper Center, AIA NY, ENR, DeSimone).
export function countdown(wall) {
  const ink = 0x111325,
    steel = 0x3b4456,
    brass = 0xb88653,
    white = 0xfff6d7,
    pink = 0xff217c,
    gold = 0xffbe39,
    aqua = 0x40ffeb,
    glass = 0x22374c,
    glassLight = 0x355874,
    slate = 0x2c3d53,
    dark = 0x0b1730,
    glow = 9

  // Ring 1092857440, ordered so every frame faces out from its wall.
  const ne = wall(3252, 1898, 3227, 1886)
  const east = wall(3241, 1943, 3252, 1898)
  const south = wall(3204, 1922, 3241, 1943)
  const west = wall(3227, 1886, 3204, 1922)
  const walls = [east, south, west]

  function curtain(f, index) {
    const s = f.span,
      x = s / 2
    // Reflective curtain wall, batched floor spandrels and slim mullions.
    f.panel(x, 6.1, 0.08, s - 0.42, 73.6, glass)
    for (let i = 0; i < 4; i++) {
      const w = s * (0.055 + 0.012 * ((i + index) % 2))
      f.panel(s * (0.17 + 0.22 * i), 6.1, 0.095, w, 73.6, glassLight, 0, 0)
    }
    for (let i = 0; i < 13; i++) f.panel(x, 8.35 + i * 5.55, 0.155, s - 0.56, 0.24, slate)
    const n = Math.max(4, Math.round((s - 0.8) / 2.05))
    for (let i = 0; i <= n; i++) f.panel(0.42 + ((s - 0.84) * i) / n, 6.1, 0.175, 0.13, 73.6, steel)
    // Base and belt courses, with the wrapper LED ticker fitted between them.
    f.panel(x, 6.1, 0.21, s - 0.28, 1.9, dark)
    f.panel(x, 7.95, 0.24, s - 0.4, 0.16, brass, 0, 0)
    f.panel(x, 10.1, 0.2, s - 0.28, 1.8, ink)
    f.panel(x, 10.32, 0.235, s - 0.6, 1.32, 0x151a2d, 0, monitor)
    for (const y of [10.17, 11.64]) f.panel(x, y, 0.27, s - 0.46, 0.1, gold, 0, monitor)
    const dashes = Math.max(10, Math.floor((s - 0.95) / 0.86))
    for (let i = 0; i < dashes; i++) {
      const color = [gold, white, aqua][(i + index) % 3]
      f.panel(0.68 + ((s - 1.36) * i) / (dashes - 1), 10.53, 0.28, 0.4, 0.25, color, 0, monitor)
      if (i % 2 === index % 2)
        f.panel(0.68 + ((s - 1.36) * i) / (dashes - 1), 11.04, 0.28, 0.24, 0.22, color, 0, monitor)
    }
    f.panel(x, 79.7, 0.2, s - 0.42, 1.15, slate)
    f.panel(x, 80.55, 0.25, s - 0.36, 0.17, brass, 0, 0)
    // Corner piers continue up through the crown to the parapet.
    for (const cx of [0.18, s - 0.18]) {
      f.panel(cx, 6.1, 0.31, 0.27, 105.8, steel, 0.23)
      f.panel(cx, 6.25, 0.345, 0.075, 105.5, brass)
      f.panel(cx, 11.7, 0.36, 0.085, 29, aqua, 0, glow)
    }
  }

  function crown(f, index) {
    const s = f.span,
      x = s / 2
    // Integrated LED screen field in a deep steel and brass structural frame.
    f.panel(x, 82, 0.14, s - 0.74, 24.5, dark, 0, monitor)
    f.panel(x, 81.58, 0.22, s - 0.54, 0.42, steel)
    f.panel(x, 106.5, 0.22, s - 0.54, 0.42, steel)
    for (let i = 0; i <= 4; i++) {
      const px = 0.76 + ((s - 1.52) * i) / 4
      f.panel(px, 82, 0.25, 0.22, 24.5, steel)
      const color = [aqua, white, gold][(i + index) % 3]
      f.panel(px, 82.8, 0.285, 0.07, 22.9, color, 0, monitor)
    }
    for (let row = 0; row < 3; row++) {
      for (let col = 0; col < 4; col++) {
        if ((row * 3 + col + index) % 5 === 3) continue
        const cx = 0.76 + ((s - 1.52) * (col + 0.5)) / 4
        const color = [aqua, white, gold, pink][(row + col * 2 + index) % 4]
        f.panel(cx, 86.2 + row * 6.8, 0.2, 0.92, 0.22, color, 0, monitor)
        if ((row + col) % 2 === 0) f.panel(cx, 88.6 + row * 6.8, 0.2, 0.55, 0.16, color, 0, monitor)
      }
    }
  }

  // At a shared corner the two slab edges meet on the angle bisector.
  // For every metre out, extend each run by tan(half the turn angle).
  function miter(a, b) {
    const [x, z] = a.point(0, 0)
    const [u, v] = a.point(1, 0)
    const [p, q] = b.point(b.span - 1, 0)
    const cos = (u - x) * (x - p) + (v - z) * (z - q)
    return Math.sqrt((1 - cos) / (1 + cos))
  }
  const corners = [0, miter(east, south), miter(south, west), 0]

  function deck(f, index) {
    const s = f.span
    const left = (d, y) => [corners[index + 1] ? -d * corners[index + 1] : 0.14, y, d]
    const right = (d, y) => [corners[index] ? s + d * corners[index] : s - 0.14, y, d]
    function strip(a, b, color, kind = 0) {
      f.face([left(...a), right(...a), right(...b), left(...b)], color, kind)
    }

    // Illustrative section of the 19th-floor wrap. Turn the existing edge
    // light down the bevel so it reads from the pavement. The soffit meets
    // the curtain wall and sits just above the elevator canopy's lower face.
    const root = [0.07, 71.28],
      lip = [1.18, 71.28],
      nose = [1.52, 71.48],
      edge = [1.52, 71.72],
      floor = [0.07, 71.72]
    strip(root, lip, [ink, ink, 0x8297ab, 0x8297ab])
    strip(lip, nose, [aqua, white, gold][index], glow)
    strip(nose, edge, steel)
    strip(edge, floor, 0x46647a)
    // Close the exposed ends beside the north stack, not the shared miters.
    if (f !== south) {
      const cap = (points, color) => {
        if (f === east) f.face(points.reverse().map((p) => right(...p)), color)
        else f.face(points.map((p) => left(...p)), color)
      }
      cap([root, lip, nose, floor], slate)
      cap([nose, edge, floor], steel)
    }

    // Reflect the sky in the opaque glass, tucked behind the brass shoe
    // and the downturned white edge of the handrail.
    strip([1.42, 71.72], [1.42, 71.85], brass)
    strip([1.42, 71.85], [1.37, 71.85], steel)
    strip([1.37, 71.85], [1.37, 73.08], [glassLight, glassLight, 0x97d8e3, 0x97d8e3])
    strip([1.37, 73.08], [1.48, 73.08], white, glow)
    strip([1.48, 73.08], [1.48, 73.21], white, glow)
    strip([1.48, 73.21], [1.29, 73.21], steel)
    for (let i = 0; i < 5; i++) f.panel(0.62 + ((s - 1.24) * i) / 4, 71.72, 1.45, 0.1, 1.42, steel)
  }

  function parapet(f) {
    const s = f.span,
      x = s / 2
    // Two-tier roof parapet and cap frame the crown without touching the
    // existing TIMES screen (which ends at 108.25 on the north-east wall).
    f.panel(x, 108.46, 0.5, s - 0.2, 2.84, steel, 0.36)
    f.panel(x, 108.72, 0.54, s - 0.85, 0.16, white, 0, glow)
    f.panel(x, 111.3, 0.72, s - 0.08, 0.46, brass, 0.56)
    for (const cx of [0.25, s - 0.25]) {
      f.panel(cx, 111.72, 0.64, 0.4, 2.5, steel)
      f.panel(cx, 113.92, 0.67, 0.2, 0.32, aqua, 0, glow)
    }
  }

  // South-side exterior glass elevator and canopy tying into the deck.
  function elevator(f) {
    const cx = f.span * 0.68
    // Fold the brass jambs onto the returns so they catch light from
    // either cross street. Keep the white strips on the flat front glass.
    const low = 6.4,
      high = 71.3,
      front = 0.92,
      side = 1.175
    f.panel(cx, low, 1.95, front * 2, high - low, [glass, glass, 0x689ab0, 0x689ab0])
    f.panel(cx, low, 0.13, side * 2, high - low, slate)
    for (const y of [low, high]) {
      f.face(
        [
          [cx - side, y, 0.13],
          [cx + side, y, 0.13],
          [cx + side, y, 1.7],
          [cx - side, y, 1.7],
        ],
        steel,
      )
      f.face(
        [
          [cx - side, y, 1.7],
          [cx + side, y, 1.7],
          [cx + front, y, 1.95],
          [cx - front, y, 1.95],
        ],
        brass,
      )
    }
    for (const sign of [-1, 1]) {
      const edge = cx + sign * side,
        jamb = cx + sign * front
      const fold = (a, d, b, e, color) =>
        f.face([[a, low, d], [b, low, e], [b, high, e], [a, high, d]], color)
      fold(jamb, 1.95, edge, 1.7, [0xffdda3, brass, brass, 0xffdda3])
      fold(edge, 1.7, edge, 1.56, steel)
      fold(edge, 1.56, edge, 0.48, [glassLight, dark, glass, 0x79b5c9])
      fold(edge, 0.48, edge, 0.34, brass)
      fold(edge, 0.34, edge, 0.13, steel)
    }
    f.panel(cx, 71.25, 2.15, 2.78, 0.36, steel, 1.95)
    f.panel(cx, 6.5, 1.98, 0.14, 64.8, brass)
    for (let i = 0; i < 15; i++) f.panel(cx, 8.2 + i * 4.3, 1.985, front * 2, 0.13, steel)
    for (const dx of [-0.82, 0.82]) f.panel(cx + dx, 6.6, 2.0, 0.08, 64.5, white, 0, glow)
  }

  walls.forEach((f, i) => {
    curtain(f, i)
    crown(f, i)
    deck(f, i)
  })
  elevator(south)
  for (const f of [ne, east, south, west]) parapet(f)

  // Mast and ball cradle share the exact frame origin of the existing ball.
  const mast = wall(3230, 1912, 3231, 1912)
  function tube(levels, sides, color, kind = 0, phase = 0) {
    for (let j = 0; j < levels.length - 1; j++) {
      const [y0, r0] = levels[j],
        [y1, r1] = levels[j + 1]
      for (let i = 0; i < sides; i++) {
        const t0 = phase + (i * Math.PI * 2) / sides,
          t1 = phase + ((i + 1) * Math.PI * 2) / sides
        const light = 0.72 + 0.36 * Math.max(0, Math.cos((t0 + t1) / 2 + 0.7))
        const a = [r0 * Math.cos(t0), y0, r0 * Math.sin(t0)]
        const b = [r0 * Math.cos(t1), y0, r0 * Math.sin(t1)]
        const c = [r1 * Math.cos(t1), y1, r1 * Math.sin(t1)]
        const d = [r1 * Math.cos(t0), y1, r1 * Math.sin(t0)]
        mast.face([a, d, c, b], color, kind, light)
      }
    }
  }
  function segment(a, b, r, color) {
    const v = [b[0] - a[0], b[1] - a[1], b[2] - a[2]]
    const len = Math.hypot(...v),
      vh = v.map((n) => n / len)
    const ref = Math.abs(vh[1]) > 0.9 ? [0, 0, 1] : [0, 1, 0]
    let u = [
      ref[1] * vh[2] - ref[2] * vh[1],
      ref[2] * vh[0] - ref[0] * vh[2],
      ref[0] * vh[1] - ref[1] * vh[0],
    ]
    const ul = Math.hypot(...u) || 1
    u = u.map((n) => n / ul)
    const w = [vh[1] * u[2] - vh[2] * u[1], vh[2] * u[0] - vh[0] * u[2], vh[0] * u[1] - vh[1] * u[0]]
    const ring = (p, t) => {
      const c = Math.cos(t) * r,
        s = Math.sin(t) * r
      return [p[0] + c * u[0] + s * w[0], p[1] + c * u[1] + s * w[1], p[2] + c * u[2] + s * w[2]]
    }
    for (let i = 0; i < 4; i++) {
      const t0 = (i * Math.PI) / 2,
        t1 = ((i + 1) * Math.PI) / 2
      mast.face([ring(a, t0), ring(a, t1), ring(b, t1), ring(b, t0)], color, 0, 0.95)
    }
  }
  // Roof pedestal, slim tubular pole, brass service collars and lit tip.
  tube(
    [
      [111, 1.18],
      [111.5, 0.95],
      [112.7, 0.64],
      [114.4, 0.3],
    ],
    8,
    steel,
  )
  tube(
    [
      [114.2, 0.27],
      [121, 0.24],
      [127.8, 0.21],
      [133.8, 0.21],
      [140.5, 0.18],
      [147.5, 0.15],
      [152.7, 0.08],
    ],
    8,
    0x4d5968,
  )
  for (const [y, r] of [
    [117.2, 0.42],
    [123.8, 0.4],
    [127.9, 0.42],
    [134.1, 0.38],
    [141.2, 0.34],
    [148.2, 0.29],
  ])
    tube(
      [
        [y, r],
        [y + 0.19, r],
      ],
      8,
      brass,
    )
  tube(
    [
      [152.65, 0.09],
      [152.95, 0.14],
      [153.45, 0.1],
      [153.62, 0.03],
    ],
    8,
    pink,
    glow,
  )

  // Open halo and four slender posts frame the 3.8 m ball without touching it.
  const halo = [Math.PI / 4, (3 * Math.PI) / 4, (5 * Math.PI) / 4, (7 * Math.PI) / 4]
  tube(
    [
      [128.28, 2.22],
      [128.58, 2.22],
    ],
    12,
    0x57657a,
  )
  tube(
    [
      [128.58, 2.08],
      [128.68, 2.08],
    ],
    12,
    white,
    glow,
    0.1,
  )
  tube(
    [
      [133.18, 2.08],
      [133.48, 2.08],
    ],
    12,
    0x57657a,
  )
  tube(
    [
      [133.26, 2.105],
      [133.36, 2.105],
    ],
    12,
    aqua,
    glow,
    0.1,
  )
  for (const t of halo) {
    const c = Math.cos(t),
      s = Math.sin(t)
    segment([2.16 * c, 128.45, 2.16 * s], [2.16 * c, 133.34, 2.16 * s], 0.058, brass)
    segment([2.22 * c, 128.42, 2.22 * s], [0.32 * c, 126.2, 0.32 * s], 0.065, steel)
    // Four raking stays brace the mast back down to the roof.
    segment([3.2 * c, 111.25, 3.2 * s], [0.33 * c, 122.6, 0.33 * s], 0.085, steel)
    const next = t + Math.PI / 2
    const mx = 1.98,
      my = 116.0
    segment([mx * c, my, mx * s], [mx * Math.cos(next), my, mx * Math.sin(next)], 0.05, steel)
  }
}
