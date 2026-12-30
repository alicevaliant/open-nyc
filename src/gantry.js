import { Batch } from './tiles.js'
import { rad } from './geo.js'

// Grid metres along the tracks (u inland) and south (v), fitted to harbor
// 4826,6158: shells 2651590730 & 2651592470, paths 3065207410 & 2961998362.
// Pier polygons 2961998322 & 2961998332 continue into 4825,6158. The grade
// is illustrative: paths -0.9, river 0 and the two mapped pier decks +1.
const c = Math.cos(14 * rad),
  s = Math.sin(14 * rad)
export function gantryClearing(x, z) {
  const u = c * (x - 3785) + s * (z + 3440),
    v = c * (z + 3440) - s * (x - 3785)
  if (v < -42 || v > 122 || u < -114) return false
  if (v < 35) return u < 59 && (v >= -29 || u > 24)
  return u < 74 - 0.65 * v || (v > 104 && u < -9)
}

const iron = 0x252e36,
  steel = 0x47545b,
  zinc = 0x9babae,
  rust = 0x874633,
  granite = 0xd8c7b0,
  timber = 0xc08558,
  amber = 0xffe4a3

// Block strokes, in a two-unit-wide, four-unit-high cell.
const letters = {
  L: [
    [0, 4, 0, 0],
    [0, 0, 2, 0],
  ],
  O: [
    [0, 4, 2, 4],
    [2, 4, 2, 0],
    [0, 0, 2, 0],
    [0, 4, 0, 0],
  ],
  N: [
    [0, 0, 0, 4],
    [0, 4, 2, 0],
    [2, 0, 2, 4],
  ],
  G: [
    [2, 3, 2, 4],
    [2, 4, 0, 4],
    [0, 4, 0, 0],
    [0, 0, 2, 0],
    [2, 0, 2, 2],
    [2, 2, 1, 2],
  ],
  I: [[1, 0, 1, 4]],
  S: [
    [2, 4, 0, 4],
    [0, 4, 0, 2],
    [0, 2, 2, 2],
    [2, 2, 2, 0],
    [2, 0, 0, 0],
  ],
  A: [
    [0, 0, 1, 4],
    [1, 4, 2, 0],
    [0.35, 1.4, 1.65, 1.4],
  ],
  D: [
    [0, 0, 0, 4],
    [0, 4, 1.5, 4],
    [1.5, 4, 2, 3.5],
    [2, 3.5, 2, 0.5],
    [2, 0.5, 1.5, 0],
    [1.5, 0, 0, 0],
  ],
}

export function gantry() {
  const m = new Batch()
  let seed = 1925
  const random = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
  function face(points, color, light = 1, kind = 0) {
    const ids = points.map(([u, v, y]) =>
      m.vertex(3785 + u * c - v * s, y, -3440 + v * c + u * s, color, light, kind),
    )
    for (let i = 2; i < ids.length; i++) m.indices.push(ids[0], ids[i - 1], ids[i])
  }
  function flat(a, b, l, r, h, color, kind) {
    face(
      [
        [a, l, h],
        [b, l, h],
        [b, r, h],
        [a, r, h],
      ],
      color,
      1,
      kind,
    )
  }
  function box(a, b, l, r, y, h, color, kind) {
    flat(a, b, l, r, h, color, kind)
    for (const v of [l, r])
      face(
        [
          [a, v, y],
          [b, v, y],
          [b, v, h],
          [a, v, h],
        ],
        color,
        v === l ? 0.72 : 0.92,
        kind,
      )
    for (const u of [a, b])
      face(
        [
          [u, l, y],
          [u, r, y],
          [u, r, h],
          [u, l, h],
        ],
        color,
        u === a ? 0.95 : 0.8,
        kind,
      )
  }
  const post = (u, v, d, y, h, color, kind) => box(u - d, u + d, v - d, v + d, y, h, color, kind)
  function beam([a, l, y], [b, r, h], width, depth, color, topKind) {
    const k = width / (2 * Math.hypot(b - a, r - l)),
      x = (r - l) * k,
      z = (a - b) * k
    const p = [a - x, l - z, y],
      q = [b - x, r - z, h],
      t = [b + x, r + z, h],
      w = [a + x, l + z, y]
    const up = ([u, v, Y]) => [u, v, Y + depth]
    face([up(p), up(q), up(t), up(w)], color, 1, topKind)
    face([p, q, up(q), up(p)], color, 0.82)
    face([t, w, up(w), up(t)], color, 0.72)
  }
  function sign(x, v, h, word, width) {
    const scale = width / (word.length * 3.4)
    for (let i = 0; i < word.length; i++) {
      const center = v + (i + 0.5 - word.length / 2) * 3.4 * scale
      for (const [a, b, d, e] of letters[word[i]]) {
        const dy = e - b,
          dz = d - a,
          len = Math.hypot(dy, dz)
        for (const outline of [true, false]) {
          const r = (outline ? 0.37 : 0.235) / len
          const p = (u, y, k, j) => [
            x - (outline ? 0.04 : 0.075),
            center + scale * (u - 1 + r * (k * dz + j * dy)),
            h + 1.15 * (y + r * (k * dy - j * dz)),
          ]
          face(
            [p(a, b, -1, -1), p(a, b, -1, 1), p(d, e, 1, 1), p(d, e, 1, -1)],
            outline ? 0xffefd1 : 0xd03424,
          )
        }
      }
    }
  }
  // Four lattice legs per span. SWA project photographs (GPSP_55,
  // GPSP_202, GPSP_319): X bracing, vents and the two levels of glazing.
  // https://www.swagroup.com/projects/gantry-plaza-state-park/
  // Joint plates, flanges, sill and coping profiles here are illustrative
  // details of the existing fit, not measurements from the photographs.
  function span(x, v, w, word) {
    const a = v - w,
      b = v + w,
      h = 12.8
    for (const z of [a + 1.2, b - 1.2]) {
      box(x - 2.2, x + 2.2, z - 1.32, z + 1.32, -0.4, 0.82, 0x95715b)
      for (const side of [-1, 1]) {
        const u = x + 1.52 * side,
          t = z + 0.92 * side
        for (const j of [-1, 1]) post(u, z + 0.92 * j, 0.13, 0.82, h, iron)
        for (let i = 0; i < 5; i++) {
          const y = 0.85 + i * 2.38
          for (const j of [-1, 1]) {
            beam([u, z + j * 0.92, y], [u, z - j * 0.92, y + 2.36], 0.13, 0.2, steel)
            beam([x + 1.52 * j, t, y], [x - 1.52 * j, t, y + 2.36], 0.12, 0.18, iron)
          }
          // Joint plate at the crossing of each pair of lattice bars.
          box(u - 0.088, u + 0.088, z - 0.23, z + 0.23, y + 1.04, y + 1.52, 0x667379)
          box(u - 0.16, u + 0.16, z - 1.06, z + 1.06, y, y + 0.14, iron)
          box(x - 1.52, x + 1.52, t - 0.11, t + 0.11, y, y + 0.14, iron)
        }
        beam([u, z, 9.6], [u, z + Math.sign(v - z) * 3.2, 12.6], 0.22, 0.42, steel)
      }
    }
    // Counterweighted hoist, plate girder and projecting catwalk.
    for (const j of [-1, 1]) {
      for (const k of [-1, 1]) post(x + j * 0.51, v + k * 0.39, 0.049, 8.95, h, iron)
      box(x + j * 0.51 - 0.15, x + j * 0.51 + 0.15, v - 0.52, v + 0.52, 8.6, 10.5, steel)
      post(x + j * 0.51, v, 0.11, 8.12, 8.6, iron)
    }
    flat(x - 2.22, x + 2.22, a, b, h - 0.2, 0x1b252a)
    box(x - 2.22, x + 2.22, a, b, h - 0.2, h, iron)
    const flange = h + 2.68
    box(x - 1.71, x + 1.71, a, b, h, flange, 0x495055)
    box(x - 1.98, x + 1.98, a, b, flange, h + 2.8, steel)
    box(x - 1.96, x + 1.96, a, b, h + 2.8, h + 5.75, iron)
    for (const side of [-1, 1]) {
      const u = x + side * 2
      for (let i = 0; i <= 14; i++) {
        const z = a + 0.05 + ((2 * w - 0.1) * i) / 14
        // Stiffener returns into the lower flange; no hidden box faces.
        const web = x + side * 1.71,
          lip = x + side * 1.87
        for (const t of [z - 0.05, z + 0.05])
          face([[web, t, h], [lip, t, h], [lip, t, flange], [web, t, flange]], iron)
        face(
          [[lip, z - 0.05, h], [lip, z + 0.05, h], [lip, z + 0.05, flange], [lip, z - 0.05, flange]],
          0x66747a,
        )
      }
      face(
        [
          [u, a - 0.16, h + 5.77],
          [u, b + 0.16, h + 5.77],
          [x, b + 0.16, h + 6.62],
          [x, a - 0.16, h + 6.62],
        ],
        steel,
        0.92 + 0.1 * side,
      )
      const z = v + w * side
      face(
        [
          [x - 2, z, h + 5.75],
          [x + 2, z, h + 5.75],
          [x, z, h + 6.62],
        ],
        iron,
      )
      for (const d of [0.11, 0.69]) post(x, v + side * w * d, 0.097, h + 6.58, h + 7.89, iron)
    }
    for (const z of [v - w * 0.66, v, v + w * 0.66]) {
      box(x + 1.95, x + 2.02, z - 0.73, z + 0.73, h + 3.4, h + 5.41, steel)
      box(x + 1.95, x + 2.14, z - 0.83, z + 0.83, h + 3.32, h + 3.43, 0x798488)
      for (const j of [-1, 1])
        for (let i = 0; i < 3; i++) {
          const y = h + 3.51 + 0.64 * i,
            t = z + j * 0.32
          face(
            [
              [x + 2.05, t - 0.28, y],
              [x + 2.05, t + 0.28, y],
              [x + 2.05, t + 0.28, y + 0.55],
              [x + 2.05, t - 0.28, y + 0.55],
            ],
            0x87a3b1,
          )
        }
    }
    sign(x - 2, v, h + 0.55, word, 2 * w - 0.95)
  }
  function pair(x, v, w) {
    span(x, v - w - 0.34, w, 'LONG')
    span(x, v + w + 0.34, w, 'ISLAND')
    box(x - 2.4, x + 2.4, v - 3, v + 3, 5, 8.4, iron)
    box(x - 2.6, x + 2.6, v - 3.2, v + 3.2, 8.4, 8.56, steel)
    // Close the soffit seen from the piers; return the cabin sill and lower
    // frame along its otherwise blank sides. Keep the five existing panes.
    flat(x - 2.4, x + 2.4, v - 3, v + 3, 5, 0x171e22)
    for (const y of [5, 6.52, 7.98])
      box(x - 2.51, x + 2.51, v - 3.12, v + 3.12, y, y + 0.14, 0x59666b)
    for (const side of [-1, 1]) {
      const u = x + side * 2.43
      for (let j = 0; j <= 5; j++)
        post(u, v + (j - 2.5) * 1.1, 0.065, 5.14, 6.52, steel)
      for (let j = -2; j <= 2; j++) {
        const z = v + j * 1.1
        face(
          [
            [u, z - 0.46, 6.7],
            [u, z + 0.46, 6.7],
            [u, z + 0.46, 7.92],
            [u, z - 0.46, 7.92],
          ],
          0x779199,
        )
      }
    }
  }
  pair(25.7, 2, 9.05)
  pair(-29, 91.8, 7.08)

  const walkStart = m.indices.length
  // The overhead steel is not ground, but the exposed pedestals still
  // interrupt the promenade. Keep a clear passage on both sides.
  for (const [x, v, w] of [
    [25.7, 2, 9.05],
    [-29, 91.8, 7.08],
  ])
    for (const side of [-1, 1])
      for (const offset of [1.54, 2 * w - 0.86]) {
        const z = v + side * offset
        box(x - 2.08, x + 2.08, z - 1.25, z + 1.25, 0.82, 1.04, steel)
      }
  // Rail posts are solid for walking. The rails themselves are ribbons with a
  // broad horizontal cap; they also close the gaps between the posts.
  function fence([a, l, y], [b, r, h], cap = rust) {
    const n = Math.ceil(Math.hypot(b - a, r - l) / 3.5)
    for (let i = 0; i < n; i++) {
      const f = i / n
      post(a + (b - a) * f, l + (r - l) * f, 0.064, y + (h - y) * f, y + (h - y) * f + 1.04, steel)
    }
    beam([a, l, y + 1.03], [b, r, h + 1.03], 0.135, 0.085, cap)
    for (const t of [0.21, 0.48, 0.75])
      face(
        [
          [a, l, y + t],
          [b, r, h + t],
          [b, r, h + t + 0.046],
          [a, l, y + t + 0.046],
        ],
        zinc,
      )
  }
  // Split only at outline corners. Within each strip, intersecting edges stay
  // in order, even where the two fingers are separated by the open slip.
  // These are the deck faces, not raised seam decals above (or beyond) it.
  // As on Bow Bridge, board width, timber tones and grain are illustrative.
  const planks = [0xcca277, 0xd4ac82, 0xc69e77, 0xcfaa81, 0xd3a679, 0xc8a381, 0xd3ac88]
  function decking(outline, level) {
    const cuts = [...new Set(outline.map(([u]) => u))].sort((a, b) => a - b)
    for (let i = 1; i < cuts.length; i++) {
      const left = cuts[i - 1],
        right = cuts[i],
        mid = (left + right) / 2,
        n = Math.ceil((right - left) / 0.26)
      const edges = []
      for (let j = 0; j < outline.length; j++) {
        const [a, l] = outline[j],
          [b, r] = outline[(j + 1) % outline.length]
        if ((a < mid) !== (b < mid)) edges.push((u) => l + ((r - l) * (u - a)) / (b - a))
      }
      edges.sort((a, b) => a(mid) - b(mid))
      for (let j = 0; j < edges.length; j += 2) {
        const lo = edges[j],
          hi = edges[j + 1]
        for (let k = 0; k < n; k++) {
          const a = left + ((right - left) * k) / n,
            b = left + ((right - left) * (k + 1)) / n,
            tint = planks[(k + j + i + Math.floor(k / 5)) % planks.length]
          const board = (u, v, t) =>
            m.vertex(3785 + u * c - v * s, level, -3440 + u * s + v * c, tint, v + k * 3, -7, t)
          const p = board(a, lo(a), 0),
            q = board(b, hi(b), 1)
          if (hi(b) - lo(b) > 0.001) m.indices.push(p, board(b, lo(b), 1), q)
          if (hi(a) - lo(a) > 0.001) m.indices.push(p, q, board(a, hi(a), 0))
        }
      }
    }
  }
  function pier(outline, level) {
    decking(outline, level)
    for (let i = 1; i < outline.length; i++) {
      const [a, l] = outline[i - 1],
        [b, r] = outline[i]
      if (a !== gateWest || b !== gateEast) fence([a, l, level], [b, r, level])
      face(
        [
          [a, l, level],
          [b, r, level],
          [b, r, level - 0.37],
          [a, l, level - 0.37],
        ],
        0xa37954,
      )
      const n = Math.ceil(Math.hypot(b - a, r - l) / 5)
      for (let j = 0; j < n; j++)
        post(a + ((b - a) * j) / n, l + ((r - l) * j) / n, 0.17, -0.27, level - 0.03, 0x73563e)
    }
  }
  const north = 0.54,
    south = 1.14,
    gateWest = 23.2,
    gateEast = 28.8,
    gateEnd = 31.2
  pier(
    [
      [30, -27],
      [-9, -26],
      [-10, -28],
      [-55, -28],
      [-59, -25.5],
      [-59, -21.5],
      [-56, -19],
      [18, -17.25],
      [18, 20.6],
      [-23, 21.9],
      [-28.3, 24.6],
      [-28.7, 30.8],
      [-26.4, 34.4],
      [-21.3, 36],
      [-6.8, 36],
      [-6.8, 27],
      [20.6, 27],
      [21, gateEnd],
      [gateWest, gateEnd],
      [gateEast, gateEnd],
      [30, gateEnd],
    ],
    north,
  )
  pier(
    [
      [-0.4, 62],
      [-26.6, 62],
      [-26.6, 68.1],
      [-48, 68.1],
      [-48, 71.3],
      [-68, 71.3],
      [-68, 65],
      [-78, 65],
      [-78.5, 74.6],
      [-40.5, 76.4],
      [-40.3, 71.4],
      [-19, 71.6],
      [-19, 68.7],
      [-13.4, 68.7],
      [-13.4, 74.8],
      [-6, 74.8],
    ],
    south,
  )
  pier(
    [
      [-24, 110.2],
      [-50, 111],
      [-50, 107],
      [-66, 107],
      [-66, 110.9],
      [-112, 111],
      [-112, 120.6],
      [-99, 120.4],
      [-99, 117.6],
      [-73, 117.6],
      [-73, 119.8],
      [-32.5, 119.2],
      [-32.5, 120],
      [-25, 120],
    ],
    south,
  )
  // Paired cedar recliners on the sunning pier, tables on the café pier,
  // stainless cleaning stations on the fishing pier.
  for (const [x, z] of [
    [-74, 67],
    [-74, 69],
    [-23, 63.6],
    [-20.5, 63.6],
    [-10.3, 71],
    [-10.3, 73],
  ]) {
    for (const u of [x - 0.74, x + 0.74]) box(u - 0.07, u + 0.07, z - 0.46, z + 0.46, south, 1.6, steel)
    for (let j = -2; j <= 2; j++) {
      const t = z + j * 0.21
      beam([x - 1, t, 1.6], [x + 0.3, t, 1.6], 0.19, 0.085, timber)
      beam([x + 0.3, t, 1.6], [x + 1, t, 2.32], 0.19, 0.085, timber)
    }
  }
  for (const u of [-22, -17, -12])
    for (const v of [29, 33]) {
      post(u, v, 0.11, north, 1.32, steel)
      post(u, v, 0.66, 1.32, 1.43, 0xb5754b)
      for (const d of [-1, 1]) {
        post(u + d * 1.05, v, 0.06, north, 1.05, steel)
        post(u + d * 1.05, v, 0.24, 1.05, 1.16, timber)
      }
    }
  for (const u of [-60, -55]) {
    for (const d of [-1, 1]) post(u + d, 108.4, 0.08, south, 1.96, steel)
    box(u - 1.32, u + 1.32, 107.9, 108.9, 1.96, 2.1, zinc)
    flat(u - 0.84, u - 0.2, 108.08, 108.72, 2.115, steel)
    post(u - 0.5, 107.97, 0.04, 2.1, 2.48, iron)
    box(u - 0.54, u - 0.46, 107.97, 108.3, 2.43, 2.5, iron)
  }
  // Rows of cropped dolphin piles still trace the freight slips offshore.
  for (const [x, z] of [
    [14, -14],
    [14, 2],
    [14, 17],
    [-32, 78],
    [-32, 92],
    [-32, 105],
  ])
    for (let i = 0; i < 14; i++) {
      const u = x - i * 2.76,
        v = z + 0.25 * random(),
        y = 0.41 + random() * 0.76
      post(u, v, 0.22, -0.4, y, 0x584937)
      post(u, v, 0.23, y - 0.11, y - 0.02, 0x7c6d54)
    }

  // A gently raked apron meets the semicircular seating flights. Leave the
  // center aisle open all the way from the entry to the bridge promenade.
  const grade = -0.7
  const apron = (x) => north + ((grade - north) * (x - 30)) / 15
  face(
    [
      [30, -27, north],
      [30, 31.2, north],
      [45, 31.2, grade],
      [45, -27, grade],
    ],
    0xc9b9a7,
    1,
    -10,
  )
  flat(45, 59, -18, 22, grade, 0xc9b9a7, -10)
  for (const v of [-27, 31.2])
    face(
      [
        [30, v, north],
        [45, v, grade],
        [45, v, -1.8],
        [30, v, -1.8],
      ],
      granite,
    )
  for (let i = 1; i < 15; i++) {
    const x = 30 + i
    face(
      [
        [x, -27, apron(x) + 0.018],
        [x, 31.2, apron(x) + 0.018],
        [x + 0.039, 31.2, apron(x + 0.039) + 0.018],
        [x + 0.039, -27, apron(x + 0.039) + 0.018],
      ],
      0xa39183,
    )
  }
  for (const d of [-1, 1]) {
    for (let row = 0; row < 4; row++) {
      const radius = 26 + row * 1.17,
        y = 0.1 + row * 0.23
      for (let i = 0; i < 15; i++) {
        const arc = (k, t, h) => {
          const a = (8 + 2.37 * k) * rad
          return [20 + (radius + t) * Math.cos(a), 2 + d * (radius + t) * Math.sin(a), h]
        }
        const p = arc(i, 0, y),
          q = arc(i + 1, 0, y),
          t = arc(i + 1, 1.17, y),
          w = arc(i, 1.17, y)
        // Carry the seat cap and recessed bedding line around the aisle ends.
        const cap = i % 3 ? granite : 0xcab59e
        face([p, q, t, w], cap)
        function riser([u, v], [a, b]) {
          const course = (l, h, color) => face([[u, v, l], [a, b, l], [a, b, h], [u, v, h]], color)
          course(-0.74, y - 0.16, 0xa49480)
          course(y - 0.16, y - 0.13, 0x726557)
          course(y - 0.13, y, cap)
        }
        riser(p, q)
        if (i === 0) riser(p, w)
        if (i === 14) riser(q, t)
        if (row === 3) riser(t, w)
      }
    }
    for (const z of [2 + 9 * d, 2 + 13 * d]) {
      // The existing rail strips follow the break in grade. Bed the feet
      // in both surfaces and keep the narrower running heads continuous.
      for (const [a, b, y, h] of [
        [19, 30, north, north],
        [30, 39, north, apron(39)],
      ]) {
        beam([a, z, y], [b, z, h], 0.21, 0.03, rust)
        beam([a, z, y + 0.03], [b, z, h + 0.03], 0.08, 0.022, steel)
      }
    }
  }
  function route(points, width, color = 0xdacaad) {
    for (let i = 1; i < points.length; i++) {
      const [x, z, y] = points[i - 1],
        [X, Z, Y] = points[i]
      beam([x, z, y - 0.32], [X, Z, Y - 0.32], width, 0.32, color, -10)
      if (i < points.length - 1)
        flat(
          X - width * 0.42,
          X + width * 0.42,
          Z - width * 0.42,
          Z + width * 0.42,
          Y - 0.015,
          color,
          -10,
        )
    }
  }
  route(
    [
      [45.2, -22.7, grade - 0.03],
      [42.9, -30, grade],
      [42.4, -41.5, -0.87],
    ],
    4.2,
  )
  route(
    [
      [57, 18, grade - 0.03],
      [54, 23.8, grade],
      [41.6, 33.8, -0.32],
      [29, 39.2, 0.45],
    ],
    4.1,
  )
  route(
    [
      [43.6, 32.3, -0.36],
      [48.8, 38.5, -0.89],
    ],
    3.4,
  )
  route(
    [
      [29, 39.2, 0.45],
      [29.3, 53.6, grade],
      [24.6, 57.1, grade],
      [17.6, 64.9, grade],
      [9.2, 70.3, 0.05],
    ],
    3.1,
  )
  route(
    [
      [29.3, 53.6, grade],
      [38.4, 52.7, -0.89],
    ],
    3,
  )
  // Bowed footbridge over the inlet; rails tuck into open landings at either end.
  route(
    [
      [26, gateEnd, north],
      [26, 38.8, 0.56],
      [29, 39.2, 0.45],
    ],
    gateEast - gateWest,
  )
  const bridge = [
    [26, 38.8, 0.56],
    [21.3, 41, 0.83],
    [16, 43.8, 1.12],
    [11.4, 47.2, 1.32],
    [7.9, 51.3, 1.46],
    [4.8, 56, 1.45],
    [2.3, 60.5, 1.3],
    [-0.6, 65.8, south],
  ]
  route(bridge, 4.7, 0xa39584)
  // Continue the deck guards down the exposed sides of the 5.6 m neck.
  // Inferred returns stop at the bowed rail and the inland path, not across
  // the fork. The post at the east gate is already part of the pier.
  const neck = (u, v) => [u, v, north + ((v - gateEnd) * (0.56 - north)) / (38.8 - gateEnd)]
  const bend = neck(gateWest, 37.75)
  fence([gateWest, gateEnd, north], bend, zinc)
  fence(neck(gateEast, 36.5), [gateEast, gateEnd, north], zinc)
  for (const side of [-1, 1]) {
    let last
    for (let i = 0; i < bridge.length; i++) {
      const [x, z, y] = bridge[i],
        [a, b] = bridge[Math.max(0, i - 1)],
        [A, B] = bridge[Math.min(bridge.length - 1, i + 1)]
      const k = (side * 2.13) / Math.hypot(B - b, A - a),
        p = i === 0 && side < 0 ? bend : [x + k * (B - b), z + k * (a - A), y]
      if (last) fence(last, p, zinc)
      if (i % 2) post(p[0], p[1], 0.18, -0.24, y - 0.08, steel)
      last = p
    }
  }
  route(
    [
      [-2.7, 65.8, south],
      [-0.4, 65.7, south],
      [9.2, 70.3, 0.05],
      [8.8, 86, -0.73],
    ],
    3.8,
  )
  route(
    [
      [-0.4, 65.7, south],
      [-1.9, 74.5, 0.43],
      [-2.4, 82, -0.25],
      [-1.8, 86.1, -0.62],
      [-2.6, 90.5, grade],
      [-2.5, 102.1, grade],
      [-9.2, 108.9, 0.04],
      [-11.3, 113.6, 0.27],
      [-11.4, 116.9, 0.33],
    ],
    3.5,
  )
  route(
    [
      [-25.8, 114.5, south + 0.02],
      [-19, 116.5, 0.88],
      [-11.4, 116.9, 0.33],
      [-5.2, 117.3, -0.87],
    ],
    4.4,
  )
  route(
    [
      [-2.6, 90.5, grade],
      [-18.3, 111.7, 0.85],
      [-19, 116.5, 0.88],
    ],
    3.8,
  )
  route(
    [
      [-1.8, 86.1, -0.62],
      [8.8, 86, -0.73],
      [14.6, 86.2, -0.89],
    ],
    3.5,
  )
  route(
    [
      [-19, 116.5, 0.88],
      [-21, 123.1, 0.12],
      [-20.6, 139.8, -0.89],
    ],
    3.6,
  )

  // Sloped turf and crushed stone below the track beds and seat blocks.
  box(-3.4, 8.3, 73.3, 90.6, -1.77, -0.82, 0x99ac62, 8)
  box(-6.5, 5.8, 90.6, 101.6, -1.77, -0.8, 0xa1b86f, 8)
  box(30.6, 37, 38, 48, -1.77, -0.84, 0xa2ad6b, 8)
  // Salvaged tracks and stone blocks embedded in the interpretive garden.
  // Leave the tidal pocket on the outer side of the diagonal walk.
  for (const [a, b, v] of [
    [-9.6, 8, 93],
    [-13.6, 4, 99],
  ]) {
    for (let i = a; i < b; i += 0.71) box(i, i + 0.25, v - 1.25, v + 1.25, -1.78, -0.66, 0xa68b72)
    for (const d of [-1, 1]) box(a, b, v + 0.74 * d - 0.07, v + 0.74 * d + 0.07, -0.83, -0.54, rust)
  }
  for (const [x, z] of [
    [-9, 95],
    [-11, 97],
    [-15, 101],
    [-17, 103],
    [-19, 106],
    [-21, 108],
  ])
    for (let i = 0; i < 3; i++)
      post(x - 0.45 * i, z + 0.9 * i, 0.6, -1.8, 0.24 + random() * 0.4, granite)
  function bench(x, z, y) {
    for (const d of [-0.83, 0.83]) {
      box(x - 0.28, x + 0.28, z + d - 0.06, z + d + 0.06, y - 0.55, y + 0.45, iron)
      post(x + 0.26, z + d, 0.042, y + 0.45, y + 0.98, iron)
    }
    for (const a of [-0.24, -0.08, 0.08, 0.24])
      box(x + a - 0.071, x + a + 0.071, z - 1.1, z + 1.1, y + 0.45, y + 0.52, timber)
    for (const t of [0.6, 0.81]) box(x + 0.2, x + 0.27, z - 1.1, z + 1.1, y + t, y + t + 0.16, timber)
  }
  for (const x of [-49, -35, -21, -7, 7]) bench(x, -20.28, north)
  for (const [x, z, y] of [
    [4, 80, -0.49],
    [5, 89, -0.6],
    [34, 42, -0.41],
    [55, -6, grade],
    [55, 10, grade],
  ])
    bench(x, z, y)
  function leaf(x, z, y, r, h, color, kind) {
    function tip(i) {
      const a = (i * Math.PI) / 3
      return [x + r * Math.cos(a), z + r * Math.sin(a), y]
    }
    for (let i = 0; i < 6; i++) {
      face([tip(i), tip(i + 1), [x, z, y + h]], color, 0.9 + 0.22 * random(), kind)
      face([tip(i), tip(i + 1), [x, z, y - h]], color, 0.74 + 0.13 * random(), kind)
    }
  }
  const lamps = [
    [32, -25, apron(32)],
    [32, 28, apron(32)],
    [51, -15, grade],
    [51, 19, grade],
    [19, -16, north],
    [19, 19, north],
    [-56, -26, north],
    [-33, -27, north],
    [-10, -27, north],
    [-26, 31, north],
    [3, 26, north],
    [-26, 117, south],
    [-50, 118, south],
    [-82, 117, south],
    [-110, 119, south],
    [-76, 66, south],
    [-46, 75, south],
    [-14, 63, south],
    [0.6, 78, -0.3],
    [-7, 103, 0.12],
    [27, 48, -0.22],
  ]
  for (const [x, z, y] of lamps) {
    post(x, z, 0.18, y - 1.2, y + 0.4, iron)
    post(x, z, 0.071, y + 0.4, y + 3.3, iron)
    post(x, z, 0.23, y + 3.16, y + 3.25, steel)
    leaf(x, z, y + 3.47, 0.29, 0.47, amber, 9)
    post(x, z, 0.34, y + 3.73, y + 3.84, iron)
    post(x, z, 0.048, y + 3.84, y + 4.05, steel)
  }
  function garden(x, z, y) {
    m.tree(3785 + x * c - z * s, y + 0.3, -3440 + z * c + x * s, 7.7 + random())
    post(x, z, 1.38, -1.84, y + 0.24, granite)
    post(x, z, 1.29, y + 0.24, y + 0.3, 0x706046)
    for (let i = 0; i < 8; i++) {
      const a = (i * Math.PI) / 4,
        u = x + Math.cos(a),
        v = z + Math.sin(a)
      leaf(u, v, y + 0.53, 0.58, 0.48, i % 2 ? 0x648548 : 0x48683c)
      leaf(u, v, y + 0.98, 0.19, 0.17, i % 3 ? 0xffdf99 : 0xd58091)
      for (let k = -2; k < 3; k++) {
        const b = a + k * 1.21,
          t = 0.26 + 0.4 * random()
        face(
          [
            [u - 0.14, v, y + 0.48],
            [u + 0.14, v + 0.13, y + 0.48],
            [u + t * Math.cos(b), v + t * Math.sin(b), y + 1.02 + 0.29 * random()],
          ],
          0xa5b657,
        )
      }
    }
  }
  for (const [x, z, y] of [
    [38, -25.45, -0.1],
    [41, -29, grade],
    [48, -15, grade],
    [54, -11, grade],
    [55, -3, grade],
    [53.5, 7, grade],
    [54, 15, grade],
    [49, 20, grade],
    [40, 28, -0.24],
    [36, 28, 0.03],
    [34, 46, -0.6],
    [22, 48, grade],
    [16, 54, grade],
    [14, 61, grade],
    [5, 73, -0.1],
    [5, 77, -0.32],
    [4, 83, grade],
    [1, 89, grade],
    [1, 96, grade],
    [-5, 100, -0.43],
    [-5, 108, -0.42],
    [-9, 113, 0.23],
  ])
    garden(x, z, y)
  for (const u of [-24.4, -9.3])
    for (const v of [27.55, 34.55]) {
      post(u, v, 0.16, north, 1.61, steel)
      post(u, v, 0.13, 1.61, 4.34, zinc)
    }
  const end = m.indices.length
  // Keep the pergola slats out of the walking surface.
  for (const v of [27.55, 34.55]) box(-25, -9, v - 0.1, v + 0.1, 4.18, 4.42, zinc)
  for (let i = 0; i < 27; i++) {
    const u = -25 + i * 0.62
    box(u, u + 0.16, 27.2, 35, 4.42, 4.57, granite)
  }
  const batch = m.pack()
  batch.walkIndex = batch.index.slice(walkStart, end)
  return batch
}
