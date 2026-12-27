import { project } from './geo.js'

const tau = 2 * Math.PI

// Local meters. The bridge runs along x; the Angel faces +z (toward the Mall).
function model(m, center, angle, y = 0) {
  const dx = Math.cos(angle),
    dz = Math.sin(angle)
  function world(x, z) {
    return [center.x + dx * x - dz * z, center.z + dz * x + dx * z]
  }
  function vertex([x, h, z], color, light) {
    const [east, south] = world(x, z)
    return m.vertex(east, y + h, south, color, light)
  }
  function quad(a, b, c, d, color, light = 1) {
    m.quad(...[a, b, c, d].map((p) => vertex(p, color, light)))
  }
  // A meridian of [height, radius, optional x and z offset] pairs; close at radius 0.
  function turn(x, z, profile, color, count = 12) {
    let prev
    for (const [h, radius, u = 0, v = 0] of profile) {
      const ring = Array.from({ length: radius ? count : 1 }, (_, i) => {
        const a = (i * tau) / count
        return vertex(
          [x + u + radius * Math.cos(a), h, z + v + radius * Math.sin(a)],
          color,
          radius ? 0.89 - 0.19 * Math.cos(a + angle) : 1,
        )
      })
      if (prev)
        for (let i = 0; i < count; i++) {
          const j = (i + 1) % count
          if (!radius) m.indices.push(prev[i], prev[j], ring[0])
          else if (prev.length === 1) m.indices.push(prev[0], ring[j], ring[i])
          else m.quad(prev[i], prev[j], ring[j], ring[i])
        }
      prev = ring
    }
  }
  return { vertex, quad, turn, world }
}

// Midpoint and direction of OpenFreeMap footway 442255870, deck polygon 5805163902.
const bow = project(-73.9717707, 40.7757602)
const angle = Math.atan2(38.01, 23.08),
  dx = Math.cos(angle),
  dz = Math.sin(angle)
const half = 22.24,
  edge = 2.51,
  span = 14.5,
  endPost = 21.7,
  ledge = 0.1,
  rail = 1.09

// Both the wood deck and the walking surface continue beyond the iron arch
// to the ends of the masonry ramps, where they meet the paths on dry land.
function bowProfile(ground) {
  const north = ground(bow.x - dx * half, bow.z - dz * half),
    south = ground(bow.x + dx * half, bow.z + dz * half)
  const lake = ground(bow.x, bow.z)
  const rise = Math.max(2.45, lake + 3.75 - (north + south) / 2)
  function deck(x) {
    const k = x / half
    return (north + south + k * (south - north)) / 2 + rise * (1 - k * k) + 0.1
  }
  return { deck, lake }
}

export function bowWalk(ground) {
  const { deck } = bowProfile(ground)
  return (x, z, h) => {
    x -= bow.x
    z -= bow.z
    const along = dx * x + dz * z,
      end = Math.abs(along)
    // Include the boundary despite roundoff in the inverse transform.
    const epsilon = 1e-8
    if (end > half + epsilon) return h
    const side = Math.abs(dx * z - dz * x) - edge
    if (side > 0.48 + epsilon) return h
    // The projecting urns and their ledges are octagonal. Measure from
    // the nearer post, using its elevation rather than the sloping deck.
    const post = end < (span + endPost) / 2 ? span : endPost
    const u = Math.abs(end - post),
      v = Math.abs(side)
    const r = Math.max(u, v) + (Math.SQRT2 - 1) * Math.min(u, v)
    if (r <= 0.48 + epsilon) {
      const top = r <= 0.43 + epsilon ? 1.95 - (0.24 * r) / 0.43 : 1.23 - (0.03 * r) / 0.48
      return Math.max(h, deck(Math.sign(along) * post) + top)
    }
    if (side > ledge + epsilon) return h
    return Math.max(h, deck(along) + (side >= -ledge - epsilon ? rail : 0))
  }
}

function bowBridge(m, ground) {
  const { vertex, quad, turn, world } = model(m, bow, angle)
  const { deck, lake } = bowProfile(ground)
  const iron = 0xe5ddc7,
    trim = 0xf1e9d6,
    planks = [0xad8864, 0xa17d5e, 0xb08e6c, 0xa78161, 0xb39779, 0xaa8565, 0xa6866a]
  for (let i = 0; i < 144; i++) {
    const a = half * (i / 72 - 1),
      b = a + half / 72
    const color = planks[(i * 19 + Math.floor(i / 9)) % planks.length]
    function timber(x, z, u) {
      const [east, south] = world(x, z)
      return m.vertex(east, deck(x), south, color, z + i * 3, -7, u)
    }
    m.quad(timber(a, -edge, 0), timber(a, edge, 0), timber(b, edge, 1), timber(b, -edge, 1))
  }
  // Intrados falls away faster than the deck. Solid masonry beyond the springings.
  const crown = deck(0) - 0.57
  function soffit(k) {
    return lake + 0.15 + (crown - lake - 0.15) * Math.sqrt(1 - k * k)
  }
  for (let i = -16; i < 16; i++) {
    const a = (span * i) / 16,
      b = (span * (i + 1)) / 16
    const h = soffit(i / 16),
      t = soffit((i + 1) / 16)
    quad([a, h, -edge], [b, t, -edge], [b, t, edge], [a, h, edge], iron, 0.52)
    for (const z of [-edge, edge]) {
      quad([a, h, z], [b, t, z], [b, deck(b), z], [a, deck(a), z], iron, 0.8)
      const lip = z * 1.012
      quad([a, h, lip], [b, t, lip], [b, t + 0.17, lip], [a, h + 0.17, lip], trim)
    }
  }
  for (const side of [-1, 1]) {
    const x = side * span,
      y = lake - 1
    quad([x, y, -edge], [x, y, edge], [x, deck(x), edge], [x, deck(x), -edge], 0x938574)
    for (const z of [-edge, edge]) {
      for (let i = 0; i < 6; i++) {
        const a = x + (side * (half - span) * i) / 6,
          b = a + (side * (half - span)) / 6
        // Level bed joints in the stone, rather than following the ramp.
        const mid = Math.min(y + 0.65, deck(a), deck(b))
        quad([a, y, z], [a, mid, z], [b, mid, z], [b, y, z], 0x8f8274)
        quad([a, mid, z], [a, deck(a), z], [b, deck(b), z], [b, mid, z], 0xb0a291, 0.9)
      }
    }
  }
  // Openwork panels: connect a scalloped opening to the rectangular panel border.
  for (const z of [-edge, edge]) {
    for (let i = -24; i < 24; i++) {
      const a = (half * i) / 24,
        b = (half * (i + 1)) / 24
      const point = (u, h, depth = 0) => {
        const x = (a + b + u * (b - a)) / 2
        return [x, deck(x) + h, z + depth]
      }
      const out = Math.sign(z)
      const border = [],
        opening = []
      for (let j = 0; j < 16; j++) {
        const a = (tau * j) / 16
        const u = Math.cos(a),
          v = Math.sin(a),
          r = 1 / Math.max(Math.abs(u), Math.abs(v))
        const hole = 0.61 + 0.14 * Math.cos(4 * a)
        // Give the cast opening a recessed edge and let the iron darken
        // into it. Neighboring faces share each pair of vertices.
        border.push(vertex(point(u * r, 0.56 + v * 0.42, out * 0.035), iron, 0.97))
        opening.push(
          vertex(point(u * hole, 0.56 + v * hole * 0.42, -out * 0.02), iron, 0.81 + v * 0.075),
        )
      }
      for (let j = 0; j < 16; j++) {
        const k = (j + 1) % 16
        m.quad(border[j], opening[j], opening[k], border[k])
      }
    }
    // Continuous rails including the inside faces seen from the walkway.
    // A section every two panels stays within 5 mm of the arch.
    for (const height of [0.19, rail]) {
      const lip = Math.sign(z) * ledge
      let prev
      for (let i = -12; i <= 12; i++) {
        const x = (half * i) / 12,
          h = deck(x) + height
        const section = [
          vertex([x, h - 0.22, z + lip * 0.65], iron, 0.82),
          vertex([x, h, z + lip], trim, 1),
          vertex([x, h, z - lip], trim, 1),
          vertex([x, h - 0.22, z - lip * 0.65], iron, 0.82),
        ]
        if (prev) for (let j = 0; j < 3; j++) m.quad(prev[j], prev[j + 1], section[j + 1], section[j])
        prev = section
      }
    }
    for (const x of [-endPost, -span, span, endPost]) {
      const h = deck(x)
      turn(
        x,
        z,
        [
          [h - 0.22, 0.39],
          [h + 1.12, 0.39],
          [h + 1.2, 0.48],
          [h + 1.23, 0],
        ],
        iron,
        8,
      )
      turn(
        x,
        z,
        [
          [h + 1.2, 0.2],
          [h + 1.4, 0.13],
          [h + 1.61, 0.38],
          [h + 1.73, 0.42],
        ],
        trim,
        8,
      )
      turn(
        x,
        z,
        [
          [h + 1.71, 0.43],
          [h + 1.95, 0],
        ],
        0x77954a,
        8,
      )
    }
  }
}

function bethesda(m, ground) {
  // The pool is also the inner boundary of the tiled pedestrian area. The
  // outer brickwork follows the terrain, while the waterline must stay level.
  const center = project(-73.970832, 40.774315)
  const base = ground(center.x, center.z)
  const { vertex, quad, turn, world } = model(m, center, 0.302, base)
  const stone = 0xcfb18b,
    bronze = 0x44675c,
    foam = 0xb4e0d9
  const segments = 64
  function paving(a, r) {
    const x = Math.cos(a) * r,
      z = Math.sin(a) * r
    const dy = ground(...world(x, z)) - base
    return [x, 0.14 + dy * Math.min(1, (r - 14.4) / 2), z]
  }
  const rings = [14.4, 15.7, 15.96, 20.7, 21, 22.2]
  const terrace = rings.map((r) =>
    Array.from({ length: segments }, (_, i) => paving((i * tau) / segments, r)),
  )
  for (let k = 1; k < rings.length; k++) {
    const brick = k % 2 !== 0
    const band = (points) =>
      points.map((p, i) =>
        vertex(p, brick ? 0xba7b65 : stone, brick ? 0.96 + 0.065 * Math.sin(i * 1.84) : 1.02),
      )
    const inner = band(terrace[k - 1]),
      outer = band(terrace[k])
    for (let i = 0; i < segments; i++) {
      const j = (i + 1) % segments
      m.quad(inner[i], inner[j], outer[j], outer[i])
    }
  }
  for (let i = 0; i < segments; i += 4) {
    const a = (i * tau) / segments
    const line = (t, r) => {
      const p = paving(t, r)
      p[1] += 0.035
      return p
    }
    quad(line(a, 15.7), line(a, 21), line(a - 0.012, 21), line(a - 0.012, 15.7), stone)
  }
  turn(
    0,
    0,
    [
      [-0.7, 14.5],
      [0.25, 14.5],
      [0.29, 14.25],
      [0.65, 14.25],
      [0.72, 14.38],
      [0.8, 14.35],
      [0.8, 13.85],
      [0.3, 13.85],
    ],
    stone,
    segments,
  )
  // The rim catches reflected light; broken arcs mark the splash below
  // the lower bowl. All water geometry is static and above the level pool.
  const water = (a, r, h = 0.5) => [r * Math.cos(a), h, r * Math.sin(a)]
  const pool = vertex([0, 0.5, 0], 0x478880, 1)
  const waterRing = (r, color) =>
    Array.from({ length: segments }, (_, i) => vertex(water((i * tau) / segments, r), color, 1))
  const deep = waterRing(11.65, 0x528c84),
    shore = waterRing(13.9, 0x69968b)
  for (let i = 0; i < segments; i++) {
    const j = (i + 1) % segments
    m.indices.push(pool, deep[j], deep[i])
    m.quad(deep[i], deep[j], shore[j], shore[i])
  }
  for (let i = 0; i < segments; i++) {
    const a = (i * tau) / segments,
      b = ((i + 1) * tau) / segments
    const r = i % 8 < 5 ? 3.25 : i % 8 > 5 ? 3.72 : 0
    if (r) {
      quad(
        water(a, r, 0.508),
        water(b, r, 0.508),
        water(b, r + 0.037, 0.508),
        water(a, r + 0.037, 0.508),
        0x7fa99a,
      )
    }
  }
  for (let i = 0; i < 8; i++) {
    const a = (tau * (i + 0.5)) / 8
    for (let j = 0; j < 5; j++) {
      const x = 8.6 * Math.cos(a) + Math.cos(j * 1.6)
      const z = 8.6 * Math.sin(a) + Math.sin(j * 1.6)
      const height = 0.53 + 0.03 * j
      turn(
        x,
        z,
        [
          [height, 0.67],
          [height + 0.035, 0],
        ],
        j % 2 ? 0x61974f : 0x82ae5d,
        7,
      )
    }
  }

  // Rough stone footing and lower bowl, four cherubs, smaller bronze bowl.
  turn(
    0,
    0,
    [
      [0.45, 2.6],
      [0.87, 2.39],
      [1.25, 1.76],
      [1.37, 1.11],
      [2.12, 1.04],
      [2.24, 2.18],
      [2.64, 2.72],
      [2.79, 2.73],
      [2.82, 0],
    ],
    0xb59671,
    28,
  )
  turn(
    0,
    0,
    [
      [2.78, 0.98],
      [3.08, 0.96],
      [3.19, 0.52],
      [4.84, 0.52],
      [5.03, 1.43],
      [5.15, 1.51],
      [5.19, 0],
    ],
    bronze,
    24,
  )
  for (let i = 0; i < 4; i++) {
    const a = (i * tau) / 4 + tau / 8
    turn(
      0.55 * Math.cos(a),
      0.55 * Math.sin(a),
      [
        [3.14, 0.14],
        [3.76, 0.22],
        [4.09, 0.14],
        [4.22, 0.19],
        [4.39, 0],
      ],
      0x517669,
      7,
    )
  }
  for (let i = 0; i < 24; i++) {
    const a = (i * tau) / 24
    const jet = (r, h, width) => [
      r * Math.cos(a) - width * Math.sin(a),
      h,
      r * Math.sin(a) + width * Math.cos(a),
    ]
    // A bright arc spills over the lip, thinning into a shadowed ribbon.
    function cascade(r, h, width, run, bottom) {
      const bend = r + run * 0.6,
        drop = h - (h - bottom) * 0.25
      quad(
        jet(r, h, -width),
        jet(r, h, width),
        jet(bend, drop, width * 0.65),
        jet(bend, drop, -width * 0.65),
        foam,
      )
      quad(
        jet(bend, drop, -width * 0.65),
        jet(bend, drop, width * 0.65),
        jet(r + run, bottom, width * 0.4),
        jet(r + run, bottom, -width * 0.4),
        0x88bcb8,
      )
    }
    cascade(1.495, 5.15, 0.05, 0.285, 2.8)
    if (i % 3 === 0) {
      cascade(2.72, 2.79, 0.1, 0.41, 0.5)
      turn(
        3.13 * Math.cos(a),
        3.13 * Math.sin(a),
        [
          [0.5, 0.21],
          [0.57, 0],
        ],
        foam,
        5,
      )
    }
  }

  // Angel of the Waters. A small rock breaks the surface below the trailing hem.
  turn(
    0,
    0,
    [
      [5.15, 0.57],
      [5.36, 0.38],
      [5.46, 0],
    ],
    0x648274,
    9,
  )
  // Offset the folds around the leading knee. Alternate ridges and shadow
  // lines, gathering them into the sash and spreading over the shoulders.
  let hem
  for (const [h, cx, cz, width, depth, fold, twist] of [
    [5.32, 0, 0.01, 0.3, 0.32, 0.03, 0],
    [5.54, 0.05, -0.15, 0.44, 0.47, 0.08, 0.17],
    [6.14, -0.09, 0.06, 0.34, 0.41, 0.05, 0.48],
    [6.63, 0, -0.02, 0.32, 0.29, 0.04, 0.34],
    [6.9, 0, 0, 0.24, 0.19, 0.01, 0],
    [6.96, 0, 0, 0.25, 0.2, 0.01, 0],
    [7.18, 0, 0.03, 0.33, 0.24, 0.035, -0.24],
    [7.29, 0, 0.02, 0.36, 0.18, 0.02, -0.38],
    [7.4, 0, 0.08, 0.1, 0.1, 0, 0],
  ]) {
    const band = Array.from({ length: 16 }, (_, i) => {
      const a = (i * tau) / 16 + twist
      const ridge = i % 2 ? fold : -fold
      const x = cx + (width + ridge) * Math.cos(a)
      const z = cz + (depth + ridge) * Math.sin(a)
      return vertex([x, h - twist * x * 0.45, z], bronze, (i % 2 ? 1.1 : 0.73) - 0.12 * Math.cos(a))
    })
    if (hem)
      for (let i = 0; i < band.length; i++) {
        const j = (i + 1) % band.length
        m.quad(hem[i], hem[j], band[j], band[i])
      }
    hem = band
  }

  // Inclined chin, brow and swept-back hair above the nape.
  const patina = 0x5c8777,
    hair = 0x345649
  turn(
    0,
    0,
    [
      [7.34, 0.11, 0, 0.07],
      [7.51, 0.1, -0.02, 0.11],
      [7.48, 0.08, -0.06, 0.23],
      [7.59, 0.165, -0.05, 0.195],
      [7.71, 0.18, -0.04, 0.18],
      [7.81, 0.09, -0.03, 0.14],
    ],
    patina,
    8,
  )
  turn(
    -0.09,
    0.33,
    [
      [7.565, 0],
      [7.58, 0.049],
      [7.68, 0],
    ],
    patina,
    5,
  )
  turn(
    0,
    0,
    [
      [7.51, 0.105, 0, 0.02],
      [7.68, 0.213, -0.025, 0.085],
      [7.78, 0.185, -0.045, 0.17],
      [7.86, 0.135, -0.025, 0.11],
      [7.895, 0, 0, 0.06],
    ],
    hair,
    8,
  )
  turn(
    0.01,
    -0.12,
    [
      [7.63, 0],
      [7.76, 0.13],
      [7.88, 0],
    ],
    bronze,
    7,
  )

  // The right hand reaches over the water; the left holds the lily.
  turn(
    0,
    0,
    [
      [6.68, 0, -1.1, 0.65],
      [6.77, 0.075, -1, 0.54],
      [6.8, 0.055, -0.91, 0.46],
      [6.91, 0.1, -0.69, 0.26],
      [6.99, 0.095, -0.59, 0.17],
      [7.19, 0.165, -0.37, 0.05],
      [7.32, 0.115, -0.265, 0.02],
      [7.35, 0, -0.19, 0.02],
    ],
    bronze,
    7,
  )
  turn(
    0,
    0,
    [
      [6.31, 0, 0.46, 0.35],
      [6.41, 0.086, 0.46, 0.34],
      [6.52, 0.059, 0.48, 0.28],
      [6.81, 0.107, 0.52, 0.09],
      [7.04, 0.125, 0.45, 0.015],
      [7.25, 0.155, 0.305, 0.03],
      [7.36, 0, 0.215, 0.03],
    ],
    bronze,
    7,
  )
  turn(
    0,
    0,
    [
      [6.12, 0.015, 0.25, 0.25],
      [6.4, 0.02, 0.46, 0.35],
      [6.75, 0.02, 0.71, 0.42],
      [6.91, 0.115, 0.8, 0.46],
      [6.79, 0, 0.73, 0.44],
    ],
    patina,
    5,
  )
  for (const s of [-1, 1]) {
    for (let i = 0; i < 8; i++) {
      const feather = (k) => [s * (0.18 + 1.45 * k), 7.25 + 1.01 * k - 0.23 * k * k, -0.06 - k * 0.79]
      const tip = (k) => [s * (0.54 + 1.36 * k), 6.52 + 1.49 * k, -0.58 - k * 0.51]
      const a = i / 8,
        b = (i + 1) / 8
      quad(feather(a), feather(b), tip(b), tip(a), bronze, i % 2 ? 1.05 : 0.86)
    }
  }
}

export function parkLandmarks(m, ground) {
  bowBridge(m, ground)
  bethesda(m, ground)
}
