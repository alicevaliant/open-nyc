import { lettering } from './lettering.js'

// Sylvan Terrace: the stair runs along the wall, with the lower door set
// into the face of the landing rather than the wall of the house.
const wood = 0x492e2a,
  edge = 0x704f43,
  dark = 0x301e1e,
  cream = 0xf4dfb6
const railZ = 1.19

export function rowSteps(f, p) {
  const center = p.door * f.w,
    hand = p.door > 0.5 ? 1 : -1
  const half = (p.doorWidth * f.w) / 2,
    deck = p.landing * f.h
  // Work about the door centre. Reflect the complete assembly on the
  // opposite row so that both flights start inside their own frontage.
  const X = (x) => center + hand * x
  function box(l, y, z, r, h, d, color) {
    f.box(Math.min(X(l), X(r)), y, z, Math.max(X(l), X(r)), h, d, color)
  }
  function face(points, color, kind = 0, light = 1) {
    const wall = points.map(([x, y, z]) => [X(x), y, z])
    f.face(hand > 0 ? wall : wall.reverse(), color, kind, light)
  }
  const panel = (a, y, b, h, z, color) =>
    face(
      [
        [a, y, z],
        [b, y, z],
        [b, h, z],
        [a, h, z],
      ],
      color,
    )
  const kit = { face, box, panel }
  flight(kit, deck, half + 0.11)
  basement(kit, deck, half + 0.11)
  // The number over No. 3's basement light is legible in the reference.
  // Keep type upright on both rows. Omit the three cross-street addresses.
  if (f.number >= 3 && f.number !== 19)
    lettering(f, String(f.number), center, deck * 0.802, 1.052, null, 0.118, 0xe8c282, 1, 0)
  doors(kit, deck, half, p.doorHeight * f.h)
}

function flight({ face, box, panel }, deck, span) {
  // Ten exposed treads, then the landing. Keep the outer edge of each
  // tread proud of the dark stringer and the triangular cream boarding.
  const rise = deck / 11,
    run = 0.237,
    foot = -span - 10 * run
  const z = 1.21,
    cap = deck + 0.81,
    end = span - 0.06
  const toe = foot + run * 0.55,
    upper = rise * 9.45
  face(
    [
      [toe, 0, z],
      [-span, 0, z],
      [-span, upper, z],
    ],
    cream,
  )
  face(
    [
      [foot, 0, z],
      [toe, 0, z],
      [-span, upper, z],
      [-span, 10 * rise, z],
    ],
    wood,
  )
  face(
    [
      [foot, 0, 0.09],
      [-span, 10 * rise, 0.09],
      [-span, deck + 0.05, 0.09],
      [foot, rise + 0.05, 0.09],
    ],
    edge,
  )
  for (let i = 1; i < 16; i++) {
    const x = toe + (i * 9.45 * run) / 16
    panel(x, 0, x + 0.009, (i * upper) / 16, z + 0.005, 0xd9c099)
  }
  for (let i = 0; i < 10; i++) {
    const x = foot + i * run,
      y = (i + 1) * rise
    face(
      [
        [x, y - rise, 0.08],
        [x, y - rise, z],
        [x, y, z],
        [x, y, 0.08],
      ],
      dark,
    )
    face(
      [
        [x, y - rise, z],
        [x + run, y, z],
        [x, y, z],
      ],
      wood,
    )
    face(
      [
        [x - 0.03, y, 1.26],
        [x + run, y, 1.26],
        [x + run, y, 0.08],
        [x - 0.03, y, 0.08],
      ],
      edge,
    )
    face(
      [
        [x - 0.03, y - 0.036, 0.08],
        [x - 0.03, y - 0.036, 1.26],
        [x - 0.03, y, 1.26],
        [x - 0.03, y, 0.08],
      ],
      wood,
    )
    panel(x - 0.03, y - 0.036, x + run, y, 1.26, edge)
    if (i > 1) spindle(face, x + run / 2, y, y + 0.81, railZ)
  }
  box(-span - 0.03, deck - 0.055, 0.08, span + 0.03, deck, 1.26, edge)
  box(-span, 10 * rise, 0.08, span, deck - 0.055, 1.22, wood)

  // Raking rail, ball newel and the return against the house.
  const post = foot + run * 1.5,
    top = 2 * rise + 0.81,
    corner = -span + run / 2
  const line = (d, h) => [
    [post, top + h, railZ + d],
    [corner, cap + h, railZ + d],
  ]
  const strip = (a, b, paint) => face([...a, ...b.reverse()], paint)
  strip(line(0.05, 0), line(0.05, 0.08), wood)
  strip(line(0.055, 0.056), line(0.055, 0.08), edge)
  strip(line(0.05, 0.08), line(-0.05, 0.08), edge)
  strip(line(-0.05, 0.08), line(-0.05, 0), wood)
  box(post - 0.055, 2 * rise, railZ - 0.055, post + 0.055, top, railZ + 0.055, wood)
  for (const y of [2 * rise, top - 0.065])
    box(post - 0.08, y, railZ - 0.08, post + 0.08, y + 0.17, railZ + 0.08, wood)
  finial(face, post, top + 0.18, railZ, 0.1)
  box(corner, cap, railZ - 0.05, end + 0.05, cap + 0.08, railZ + 0.05, wood)
  box(end - 0.05, cap, 0.1, end + 0.05, cap + 0.08, railZ - 0.05, wood)
  for (let i = 0; i <= 8; i++) spindle(face, corner + ((end - corner) * i) / 8, deck, cap, railZ)
  for (let i = 1; i <= 5; i++) spindle(face, end, deck, cap, railZ - i * 0.17, true)
}

function finial(face, x, y, z, r) {
  const rim = [
    [x - r, y, z],
    [x, y, z + r],
    [x + r, y, z],
    [x, y, z - r],
  ]
  for (let i = 0; i < 4; i++) {
    const a = rim[i],
      b = rim[(i + 1) % 4]
    face([a, b, [x, y + r, z]], edge)
    face([b, a, [x, y - r, z]], wood)
  }
}

function basement({ box, panel, face }, deck, span) {
  const h = (10 * deck) / 11,
    r = 0.38
  box(-span, 0, 0.08, span, h, 1.02, cream)
  panel(-r, 0, r, h, 1.03, wood)
  panel(-r, 0.02, r, 0.16, 1.04, 0xab8b55)
  panel(-r, h * 0.87, r, h, 1.04, dark)
  panel(-0.16, h * 0.62, 0.16, h * 0.84, 1.04, dark)
  panel(-0.12, h * 0.64, 0.12, h * 0.82, 1.05, 0x879290)
  panel(-0.12, h * 0.47, 0.12, h * 0.51, 1.04, 0x94744d)
  for (const side of [-1, 1]) {
    const x = side * r
    box(side < 0 ? -span : r, 0, 1.02, side < 0 ? -r : span, h, 1.21, cream)
    box(x - 0.05, 0, 1.01, x + 0.05, h, 1.23, wood)
    face(
      [
        [x, h, 1.23],
        [x, h - 0.125, 1.23],
        [x * 0.73, h - 0.03, 1.23],
        [0, h, 1.23],
      ],
      wood,
    )
  }
}

// Crossed ribbons preserve the turned silhouette from either end of
// the street. The second ribbon only needs the base and the shaft.
const turned = [
  [0, 0.036],
  [0.09, 0.036],
  [0.14, 0.022],
  [0.19, 0.041],
  [0.25, 0.022],
  [0.85, 0.019],
  [0.89, 0.038],
  [0.92, 0.022],
  [1, 0.035],
]
const shaft = [
  [0, 0.034],
  [0.2, 0.034],
  [0.26, 0.019],
  [1, 0.024],
]
function spindle(face, x, y0, y1, z, alongZ = false) {
  function ribbon(profile, across) {
    function point([t, w], side) {
      const y = y0 + t * (y1 - y0)
      return across ? [x, y, z + side * w] : [x + side * w, y, z]
    }
    for (let i = 1; i < profile.length; i++) {
      const a = profile[i - 1],
        b = profile[i]
      face([point(a, -1), point(a, 1), point(b, 1), point(b, -1)], across ? dark : wood)
    }
  }
  ribbon(turned, alongZ)
  ribbon(shaft, !alongZ)
}

function doors({ box, panel, face }, deck, half, height) {
  const head = deck + height,
    roof = head + 0.1,
    span = half + 0.14
  box(-half - 0.105, deck, 0.035, half + 0.105, roof, 0.165, wood)
  for (const side of [-1, 1]) {
    const x = (side * half) / 2,
      w = half / 2 - 0.009
    panel(x - w, deck, x + w, head, 0.175, cream)
    panel(x - w, deck + 0.01, x + w, deck + 0.16, 0.186, 0x847562)
    for (const [lo, hi] of [
      [0.09, 0.26],
      [0.33, 0.79],
      [0.84, 0.97],
    ]) {
      const y = deck + height * lo,
        top = deck + height * hi,
        r = w * 0.72
      panel(x - r, y, x + r, top, 0.185, 0xac9273)
      panel(x - r + 0.025, y + 0.033, x + r - 0.025, top - 0.03, 0.195, lo > 0.8 ? 0x2b3536 : 0xffecca)
    }
    panel(x - w, deck, x - w + 0.014, head, 0.184, 0xdabf98)
  }
  const latch = deck + height * 0.36
  box(-0.092, latch, 0.177, -0.032, latch + 0.068, 0.245, 0x775338)

  // Layered square hood, pale soffit and dentils on all three exposed faces.
  box(-span, roof, 0.015, span, roof + 0.275, 1.29, wood)
  box(-span - 0.03, roof + 0.054, 0.015, span + 0.03, roof + 0.081, 1.32, edge)
  box(-span - 0.05, roof + 0.275, 0.015, span + 0.05, roof + 0.383, 1.35, dark)
  box(-span - 0.09, roof + 0.383, 0.015, span + 0.09, roof + 0.44, 1.4, edge)
  const r = half - 0.035,
    y = roof - 0.01
  face(
    [
      [-r, y, 0.2],
      [r, y, 0.2],
      [r, y, 1.15],
      [-r, y, 1.15],
    ],
    0xb69769,
  )
  const low = roof + 0.218,
    high = roof + 0.275
  for (let i = 0; i < 13; i++) {
    const x = ((i - 6) * span) / 6.4
    panel(x - 0.026, low, x + 0.026, high, 1.305, edge)
  }
  for (const side of [-1, 1]) {
    const x = side * (span + 0.014),
      post = side * (half + 0.05)
    for (let i = 0; i < 11; i++) {
      const z = 0.125 + i * 0.11
      face(
        [
          [x, low, z],
          [x, low, z + 0.052],
          [x, high, z + 0.052],
          [x, high, z],
        ],
        edge,
      )
    }
    finial(face, post, roof - 0.062, 1.205, 0.069)
    bracket(face, post, roof)
  }
}

// Open scrolls under the hood, read edge-on down the lane. Sweep strips
// in the two vertical planes rather than filling the pierced bracket in.
function bracket(face, x, y) {
  const curve = [
    [0.16, 0.71],
    [0.25, 0.48],
    [0.39, 0.3],
    [0.6, 0.15],
    [0.98, 0],
  ]
  for (let i = 1; i < curve.length; i++) {
    const [z, a] = curve[i - 1],
      [d, b] = curve[i]
    face(
      [
        [x, y - a, z],
        [x, y - b, d],
        [x, y - b + 0.085, d],
        [x, y - a + 0.085, z],
      ],
      wood,
    )
    face(
      [
        [x - 0.046, y - a, z],
        [x + 0.046, y - a, z],
        [x + 0.046, y - b, d],
        [x - 0.046, y - b, d],
      ],
      dark,
    )
  }
  function curl(i, offset) {
    const angle = (Math.PI * i) / 5,
      radius = 0.189 - i * 0.012 + offset
    return [x, y - 0.173 + radius * Math.sin(angle), 0.341 + radius * Math.cos(angle)]
  }
  for (let i = 0; i < 13; i++)
    face([curl(i, 0), curl(i + 1, 0), curl(i + 1, 0.041), curl(i, 0.041)], wood)
}
