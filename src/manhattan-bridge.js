// Manhattan Bridge. Local [s, y, b] in metres: s runs towards Brooklyn,
// b towards the footway. Fit to tower 3173520330 and pier footprints
// 12553539972/10166409442 in OpenFreeMap 14/4824/6160, NOT the midpoint
// of the two unequal approaches. Road endpoints from 172337463 and the
// primary ways in that tile and 14/4824/6159. Grades are illustrative:
// 41 m midspan clearance down to the city's flat streets at y = -0.9.
// https://www.nyc.gov/html/dot/html/infrastructure/manhattan-bridge.shtml
const length = Math.hypot(173.3, 411.4),
  cos = 173.3 / length,
  sin = 411.4 / length,
  tower = length / 2,
  anchor = 445,
  sides = [-1, 1],
  posts = [-15, -5.8, 5.8, 15],
  steel = 0x6383a0,
  shadow = 0x3d526a,
  silver = 0xa5b7c3,
  granite = 0xcab99f,
  stone = 0xaa9680,
  asphalt = 0x66696a,
  lamp = 0xffda96

const lowerEnd = (s) => (s < 0 ? 894 : 872)
const upperEnd = (s) => (s < 0 ? 943 : 915)
function grade(s) {
  const d = Math.abs(s)
  if (d <= tower) return 42.6 - (3.6 * d) / tower
  if (d <= anchor) return 39 - (9 * (d - tower)) / (anchor - tower)
  return -0.85 + (30.85 * (lowerEnd(s) - d)) / (lowerEnd(s) - anchor)
}
// The outer carriageways continue past the ends of the lower level.
function upper(s) {
  const d = Math.abs(s)
  if (d <= anchor) return grade(s) + 7
  return -0.85 + (37.85 * (upperEnd(s) - d)) / (upperEnd(s) - anchor)
}
function shift(s) {
  return (s < 0 ? 0.9 : -2) * (Math.max(0, Math.abs(s) - anchor) / (lowerEnd(s) - anchor))
}

export function manhattanBridge(m) {
  function vertex([s, y, b], color, light, kind) {
    return m.vertex(1134.25 + s * cos - b * sin, y, 778.2 + s * sin + b * cos, color, light, kind)
  }
  function face(a, b, c, d, color, light = 1, kind = 0) {
    m.quad(...[a, b, c, d].map((p) => vertex(p, color, light, kind)))
  }
  // Two crossed webs retain a silhouette along either sightline.
  function web(a, b, width, color = steel) {
    const delta = a.map((v, i) => Math.abs(v - b[i]))
    const axis = delta.indexOf(Math.max(...delta))
    function corner(p, i, j) {
      const q = [...p]
      q[(axis + 1) % 3] += i * width * 0.5
      q[(axis + 2) % 3] += j * width * 0.5
      return q
    }
    for (const i of sides)
      face(
        corner(a, i, 1),
        corner(b, i, 1),
        corner(b, -i, -1),
        corner(a, -i, -1),
        color,
        i < 0 ? 1 : 0.74,
      )
  }
  // A ribbon between two top-surface centres. Omit the short faces on
  // continuous runs; paint and rails need only a single face.
  function strip([s, y, b], [t, h, c], width, depth, color, closed = false, kind = 0) {
    const a = [s, y, b - width / 2],
      e = [s, y, b + width / 2],
      f = [t, h, c + width / 2],
      g = [t, h, c - width / 2]
    face(a, e, f, g, color, 1, kind)
    if (!depth) return
    const [A, E, F, G] = [a, e, f, g].map(([x, y, z]) => [x, y - depth, z])
    face(a, A, G, g, closed ? color : steel, 0.73)
    face(e, E, F, f, closed ? color : steel, 0.96)
    face(A, E, F, G, color, 0.55)
    if (closed) {
      face(a, e, E, A, color, 0.78)
      face(g, f, F, G, color, 0.89)
    }
  }
  function box(s, y, b, length, height, width, color) {
    strip([s - length / 2, y + height, b], [s + length / 2, y + height, b], width, height, color, true)
  }
  function laneCenter(x, k) {
    const u = Math.max(0, Math.abs(x) - anchor) / (upperEnd(x) - anchor)
    const end = x < 0 ? k * 12 : k * 11 - 2
    return k * 10.4 * (1 - u) + end * u
  }
  function roadway(s, t, lower) {
    if (lower) {
      const p = (x, b = 0, h = 0) => [x, grade(x) + h, shift(x) + b]
      strip(p(s), p(t), 30.6, 1.6, asphalt, false, -1)
      for (const side of sides) {
        // Central three lanes, then two pairs of tracks at standard gauge.
        strip(p(s, side * 1.7, 0.06), p(t, side * 1.7, 0.06), 0.16, 0, 0xf0d59a)
        strip(p(s, side * 10.4, 0.07), p(t, side * 10.4, 0.07), 9.2, 0, 0x403e40)
        for (const track of [8.3, 12.5])
          for (const i of sides) {
            const b = side * track + i * 0.72
            strip(p(s, b, 0.15), p(t, b, 0.15), 0.17, 0, silver)
          }
      }
    }
    for (const k of sides) {
      // Leave the centre open between the two upper two-lane roads.
      function lane(x, b = 0, h = 0) {
        return [x, upper(x) + h, laneCenter(x, k) + b]
      }
      strip(lane(s), lane(t), 9.4, 1.2, asphalt, false, -1)
      for (const i of sides) {
        const b = i * 4.54
        face(lane(s, b), lane(t, b), lane(t, b, 1.1), lane(s, b, 1.1), steel)
        strip(lane(s, b, 1.1), lane(t, b, 1.1), 0.28, 0, silver)
      }
      for (let x = Math.min(s, t) + 5; x < Math.max(s, t) - 6; x += 20)
        strip(lane(x, 0, 0.07), lane(x + 6, 0, 0.07), 0.19, 0, 0xf4ece1)
    }
  }

  function walkway(s, t, side) {
    // The cycleway and footway bow out around the outer tower posts.
    function path(x, b = 0, h = 0) {
      const flare = 3.2 * Math.max(0, 1 - Math.abs(Math.abs(x) - tower) / 10)
      return [x, grade(x) + h + 0.22, shift(x) + side * (16.8 + flare + b)]
    }
    strip(path(s), path(t), 3.2, 0.75, 0xb9a898)
    face(path(s, 1.5), path(t, 1.5), path(t, 1.5, 1.2), path(s, 1.5, 1.2), shadow)
    strip(path(s, 1.5, 1.2), path(t, 1.5, 1.2), 0.25, 0, silver)
  }

  function beacon(s, y, b, color) {
    for (const i of sides)
      face(
        [s - 0.5, y, b - i * 0.5],
        [s + 0.5, y, b + i * 0.5],
        [s + 0.5, y + 0.7, b + i * 0.5],
        [s - 0.5, y + 0.7, b - i * 0.5],
        color,
        1,
        9,
      )
  }

  function steelTower(s) {
    // One transverse masonry pier under four tapered, paired steel posts.
    box(s, -4, 0, 20.3, 7.5, 42.6, stone)
    box(s, 3.5, 0, 17, 2.8, 39, granite)
    box(s, 6.3, 0, 17.8, 0.7, 39.9, stone)
    for (const b of posts) {
      box(s, 7, b, 12.5, 1.8, 4.7, shadow)
      for (const i of sides) {
        const foot = (j) => [s + 4.9 * i, 8.8, b + j * 1.1]
        const head = (j) => [s + 1.6 * i, 97, b + j * 0.92]
        face(foot(-1), foot(1), head(1), head(-1), steel, 0.87)
        face(
          foot(i),
          [s - 4.9 * i, 8.8, b + 1.1 * i],
          [s - 1.6 * i, 97, b + 0.92 * i],
          head(i),
          steel,
          i < 0 ? 0.73 : 1,
        )
        web(foot(i), head(i), 0.38, silver)
      }
      box(s, 96.5, b, 4.6, 2.8, 3.1, shadow)
      box(s, 99.3, b, 5.3, 0.7, 3.8, silver)
      box(s, 100, b, 2.4, 1.9, 2.4, steel)
      // Faceted metal globes over the cable saddles.
      function ring(i, y, r) {
        return [s + Math.cos((i * Math.PI) / 3) * r, y, b + Math.sin((i * Math.PI) / 3) * r]
      }
      for (let i = 0; i < 6; i++)
        for (const j of sides)
          face(
            ring(i, 103.2, 1.6),
            ring(i + 1, 103.2, 1.6),
            ring(i + 1, 103.2 + j * 1.35, 0.35),
            ring(i, 103.2 + j * 1.35, 0.35),
            silver,
            (j > 0 ? 1 : 0.72) - 0.13 * Math.cos(i),
          )
      beacon(s, 104.5, b, 0xff5238)
    }
    for (const side of sides) {
      const inner = side * 5.8,
        outer = side * 15
      for (const [y, h] of [
        [9, 23],
        [23, 37],
        [52, 63],
        [63, 74],
        [74, 85],
        [85, 96],
      ]) {
        web([s, y, inner], [s, h, outer], 1.14)
        web([s, y, outer], [s, h, inner], 1.14, silver)
        box(s, h - 0.7, side * 10.4, 3.8, 1.35, 9.2, steel)
      }
      web([s, 9, inner], [s, 37, -inner], 1.3, shadow)
      box(s, 51.4, side * 10.4, 4.4, 1.5, 9.2, shadow)
      // Deep curved spandrels frame the open central portal.
      function curve(i, depth) {
        const a = (i * Math.PI) / 12
        return [s + 1.65 * depth, 82 + 11 * Math.sin(a), inner * Math.cos(a)]
      }
      for (let i = 0; i < 6; i++) {
        for (const k of sides) {
          const a = curve(i, k),
            b = curve(i + 1, k)
          face(a, b, [b[0], 96, b[2]], [a[0], 96, a[2]], steel, k < 0 ? 1 : 0.79)
          web(a, b, 0.68, silver)
        }
        face(curve(i, -1), curve(i, 1), curve(i + 1, 1), curve(i + 1, -1), shadow)
      }
    }
    box(s, 36, 0, 6, 1.6, 32, shadow)
    // The walks swing outside the posts on brackets off the lower tie.
    for (const side of sides) {
      box(s, 37.3, 18 * side, 2, 1.25, 6, steel)
      web([s, 32, 15 * side], [s, 38, 21 * side], 0.8, silver)
    }
    box(s, 95.6, 0, 4.1, 1.45, 32.6, silver)
  }

  // Each truss has its own suspension plane. The side spans hang from
  // curved backstays, terminating in the two shore anchorages.
  function suspended(s, t, panels) {
    for (const b of posts) {
      function cable(x) {
        const d = Math.abs(x)
        if (d <= tower) return [x, 52 + 46.3 * (d / tower) ** 2, b]
        const u = (d - tower) / (anchor - tower)
        return [x, 98.3 - 92 * u + 23.7 * u * u, b]
      }
      const joint = (x, high) => [x, high ? upper(x) + 0.75 : grade(x) - 1, b]
      web(joint(s, true), joint(t, true), 0.67, steel)
      web(joint(s, false), joint(t, false), 0.72, shadow)
      for (let i = 0; i < panels; i++) {
        const a = s + (i * (t - s)) / panels,
          c = s + ((i + 1) * (t - s)) / panels
        web(cable(a), cable(c), 0.88, silver)
        const upright = a !== 0 || t > 0
        if (upright && cable(a)[1] > upper(a) + 1 && Math.abs(a) !== tower)
          web(cable(a), joint(a, true), 0.32, shadow)
        // Thin webs lie in the truss plane, visible through from either side.
        const [x, y] = joint(a, i % 2),
          [z, h] = joint(c, !(i % 2))
        const offset = b + Math.sign(b) * 0.1 // stand proud of the vertical webs
        face([x, y, offset], [z, h, offset], [z, h - 0.59, offset], [x, y - 0.59, offset], steel)
        if (upright)
          face(joint(a, true), joint(a, false), joint(a + 0.47, false), joint(a + 0.47, true), shadow)
      }
    }
  }

  function anchorage(k) {
    // Measured 58 m granite anchor blocks, 10175073802 and 12553539982.
    const s = k * 474,
      b = shift(s)
    box(s, -3, b, 58, 25, 46, granite)
    box(s, 22, b, 59, 1.45, 47.6, stone)
    const seat = (x) => [x, grade(x) - 1.59, shift(x)]
    strip(seat(k * anchor), seat(k * 503), 30, 5.2, granite, true)
    for (const side of sides) {
      for (const x of [-23, -3, 21]) box(s + k * x, -2, b + side * 23, 8, 24, 2.7, stone)
      for (const x of [-13, 9]) {
        const z = b + side * 23.04
        box(s + k * x, 1, z, 10, 16, 0.16, 0x635851)
        box(s + k * x, 17, z, 11, 1.5, 0.7, granite)
      }
    }
  }

  function bent(s) {
    const y = grade(s) - 1.58,
      b = shift(s)
    box(s, y - 1.65, b, 2.8, 1.7, 31, shadow)
    for (const side of sides) {
      const z = b + side * 10.5
      box(s, -3, z, 2.35, y + 1.5, 2.35, steel)
      if (y > 9) {
        web([s, y - 6, z], [s, y, b + side * 4], 0.9, silver)
        web([s, y - 5, z], [s, y, b + side * 15], 0.85, steel)
      }
    }
  }

  for (const k of sides) {
    steelTower(k * tower)
    anchorage(k)
    suspended(0, k * tower, 16)
    suspended(k * tower, k * anchor, 16)
    const stations = [0, tower, anchor, lowerEnd(k), upperEnd(k)]
    for (let i = 1; i < stations.length; i++)
      roadway(k * stations[i - 1], k * stations[i], i < stations.length - 1)
    const paths = [0, tower - 10, tower, tower + 10, anchor, lowerEnd(k)]
    for (let i = 1; i < paths.length; i++)
      for (const side of sides) walkway(k * paths[i - 1], k * paths[i], side)
    // Crossheads between the major cross streets and expressways.
    const bents =
      k < 0 ? [520, 560, 598, 638, 680, 720, 780, 825] : [516, 565, 604, 640, 677, 734, 783, 808]
    for (const x of bents) bent(k * x)
    for (const side of sides) {
      // Approach posts continue to support the upper lanes beyond the blocks.
      for (let x = anchor; x < lowerEnd(k); x += 24) {
        const s = k * x
        for (const i of sides) {
          const b = side * 10.4 + i * 4.5
          web([s, grade(s), shift(s) + b], [s, upper(s), laneCenter(s, side) + i * 4.5], 0.73)
        }
      }
      const endPost = k * lowerEnd(k)
      box(endPost, -2, laneCenter(endPost, side), 4, upper(endPost) + 0.9, 8, granite)
      for (let x = 14; x < anchor; x += 29) beacon(k * x, upper(k * x) + 1.1, side * 15, lamp)
    }
  }
  return m
}
