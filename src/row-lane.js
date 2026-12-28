// Sylvan Terrace, looking east. The stones run across the carriageway, right
// into the gutter. Individual joints, colours and casting positions are estimates.
const granite = [0x94948e, 0x929290, 0x8a8881, 0x969286, 0x868789, 0x9d9c96, 0x959898]
const concrete = [0xc0bcb0, 0xc7c3b9, 0xbab5aa, 0xb8b5ad, 0xc4bfb2, 0xa4a19a]
const curb = 2.14,
  walk = -0.68,
  road = -0.83

export function rowLane({ length, face }) {
  let seed = 1882
  function random() {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    return seed / 4294967296
  }
  const pick = (palette) => palette[Math.floor(random() * palette.length)]
  const top = (a, b, l, r, y, color) =>
    face([[a, y, l], [a, y, r], [b, y, r], [b, y, l]], color, -1)

  // A continuous bed shows through the joints. Keep one quad per sett; vary
  // both the course width and individual corners to break up long sight lines.
  const edge = curb - 0.034,
    courses = Math.round(length / 0.177)
  top(0, length, -curb, curb, road - 0.012, 0x62625b)
  const inset = () => 0.003 + random() * 0.009
  const corner = (x, z) => {
    const drift = 0.023 * Math.sin(z * 1.8 + x * 0.88) * Math.min(1, x, length - x)
    return [x + drift, road, z]
  }
  let a = 0
  for (let i = 0; i < courses; i++) {
    const b = i + 1 === courses ? length : ((i + 1) * length) / courses + (random() - 0.5) * 0.034
    const half = i % 2,
      stones = Math.round(15 + (random() - 0.5) * 1.8)
    let l = -edge
    for (let j = 1; j <= stones + half; j++) {
      const r = j === stones + half ? edge : edge * ((2 * j - half) / stones - 1) + (random() - 0.5) * 0.1
      const stone = [
        corner(a + inset(), l + inset()),
        corner(a + inset(), r - inset()),
        corner(b - inset(), r - inset()),
        corner(b - inset(), l + inset()),
      ]
      const gutter = l === -edge || r === edge
      face(stone, pick(granite), -1, (gutter ? 0.84 : 0.95) + random() * 0.1)
      l = r
    }
    a = b
  }

  for (const side of [-1, 1]) {
    const z = side * curb,
      lip = z + side * 0.016,
      back = z + side * 0.15,
      wall = side * 4.5
    // The ordinary cross-street walks overlap the mouths of the lane.
    // Bring only those flags and their bedding above the city paving.
    const count = Math.round(length / 1.52),
      west = (3 * length) / count,
      east = ((count - 2) * length) / count,
      end = walk + 0.015
    top(0, west, lip, wall, end - 0.009, 0x837e76)
    top(west, east, lip, wall, walk - 0.009, 0x837e76)
    top(east, length, lip, wall, end - 0.009, 0x837e76)
    top(0, length, side * edge, z, road - 0.006, 0x515047)
    face([[0, walk, wall], [length, walk, wall], [length, -2, wall], [0, -2, wall]], 0x9e988b, -1)
    for (const x of [0, length])
      face([[x, end, z], [x, end, wall], [x, -2, wall], [x, -2, z]], 0x9e988b, -1)

    // Small tufts in the open seam at the foot of the curb.
    for (let i = 0; i < 24; i++) {
      const x = 0.1 + random() * (length - 0.2),
        t = z - side * 0.02
      for (const s of [-1, 0, 1]) {
        const tip = [x + s * 0.068, road + 0.025 + random() * 0.052, t - random() * side * 0.064]
        face([[x - 0.025, road, t], [x + 0.025, road, t], tip], s ? 0x747848 : 0x888e55)
      }
    }

    // The bright chamfer and the dark toe frame each granite curb block.
    for (let i = 0; i < count; i++) {
      const x = (i * length) / count,
        X = ((i + 1) * length) / count,
        h = x < west || x >= east ? end : walk,
        y = h - 0.016
      top(x + 0.008, X - 0.008, back + side * 0.012, wall, h, pick(concrete))
      top(x + 0.005, X - 0.005, lip, back, h, 0xd3cfc4)
      face([[x, h, lip], [X, h, lip], [X, y, z], [x, y, z]], 0xe7e2d7, -1)
      face([[x, y, z], [X, y, z], [X, -2, z], [x, -2, z]], 0xa19f99, -1, 0.9 + random() * 0.1)
    }
  }

  // Rectangular access hatch on the even side, beyond the first lamp.
  top(16.08, 16.98, 2.35, 2.85, walk + 0.004, 0x5b5955)
  top(16.11, 16.95, 2.38, 2.82, walk + 0.007, 0x848177)
  for (let j = 0; j < 8; j++) {
    const x = 16.17 + j * 0.1
    top(x, x + 0.022, 2.4, 2.8, walk + 0.01, 0x67655e)
  }
  cover(face, 13.05, -0.36)
}

// Worn iron rim, recessed slotted cover and a small rust-coloured plug.
function cover(face, x, z) {
  const y = road + 0.009
  const at = (r, i) => [x + r * Math.cos((i * Math.PI) / 12), y, z - r * Math.sin((i * Math.PI) / 12)]
  for (let i = 0; i < 24; i++) {
    const ring = (r, s, color) => face([at(r, i), at(r, i + 1), at(s, i + 1), at(s, i)], color, -1)
    ring(0.51, 0.484, 0x464542)
    ring(0.484, 0.467, 0x989993)
    ring(0.467, 0.36, 0x5c5b57)
    ring(0.36, 0.347, 0x373636)
    ring(0.347, 0.065, 0x73706a)
    face([[x, y, z], at(0.065, i), at(0.065, i + 1)], 0x865b40, -1)
  }
  const p = (u, v) => [x + 0.96 * u - 0.28 * v, y + 0.004, z + 0.28 * u + 0.96 * v]
  for (let i = -3; i <= 3; i++) {
    for (let j = -7; j <= 7; j++) {
      const u = i * 0.085,
        v = j * 0.04
      const d = Math.hypot(u, v)
      if (d < 0.1 || d > 0.29) continue
      face(
        [
          p(u - 0.03, v - 0.008),
          p(u - 0.03, v + 0.008),
          p(u + 0.03, v + 0.008),
          p(u + 0.03, v - 0.008),
        ],
        0x373432,
        -1,
      )
    }
  }
}
