// Axis fitted to the two tower footprints in OpenFreeMap 14/4825/{6159,6160}.
// s goes from Delancey to Brooklyn, b towards the downstream edge. Span,
// tower batter and cable cradle after Buck (structuremag.org/article/williamsburg-bridge/).
const cos = 1 / Math.hypot(1, 0.4),
  sin = 0.4 * cos,
  sides = [-1, 1],
  tower = 243.84, // half the suspended span
  anchor = tower + 181.8,
  crown = 43.2,
  atTower = crown - tower * 0.016,
  atAnchor = atTower - (anchor - tower) * 0.042
const steel = 0x8998a1,
  shadow = 0x4a5966,
  silver = 0xb8c5cb,
  granite = 0xb49f89,
  pink = 0xdf546f

// A shallow crown followed by straight approach grades to the mapped road ends.
function deck(s) {
  const a = Math.abs(s)
  if (a <= tower / 2) return crown - a * 0.008
  if (a <= tower) return atTower + (tower - a) * 0.024
  if (a <= anchor) return atTower - (a - tower) * 0.042
  const end = s < 0 ? 1097 : 984
  return -0.85 + (atAnchor + 0.85) * ((end - a) / (end - anchor))
}

export function williamsburgBridge(m) {
  function point([s, y, b], color, light, kind) {
    return m.vertex(2680.1 + s * cos - b * sin, y, 42.4 + s * sin + b * cos, color, light, kind)
  }
  function face(a, b, c, d, color, light = 1, kind = 0) {
    m.quad(...[a, b, c, d].map((p) => point(p, color, light, kind)))
  }
  // A section sheared between the ends of a member. For the smallest
  // elements use two intersecting webs instead of four separate flanges.
  function girder(a, b, width, color, web = false) {
    const delta = a.map((v, i) => Math.abs(v - b[i]))
    const axis = delta.indexOf(Math.max(...delta))
    function offset(p, x, z) {
      const q = [...p]
      q[(axis + 1) % 3] += x * width * 0.5
      q[(axis + 2) % 3] += z * width * 0.5
      return q
    }
    function side(x, z, u, v, light) {
      face(offset(a, x, z), offset(b, x, z), offset(b, u, v), offset(a, u, v), color, light)
    }
    if (web) {
      side(-1, -1, 1, 1, 0.95)
      side(-1, 1, 1, -1, 0.75)
    } else {
      side(-1, -1, 1, -1, 0.72)
      side(1, -1, 1, 1, 1)
      side(1, 1, -1, 1, 0.92)
      side(-1, 1, -1, -1, 0.81)
    }
  }
  // End points on the top surface; both depth and width are constant.
  function slab([s, y, b], [t, h, c], w, d, color, closed = false, kind = 0) {
    const a = [s, y, b - w / 2],
      e = [s, y, b + w / 2],
      f = [t, h, c + w / 2],
      g = [t, h, c - w / 2]
    const [A, E, F, G] = [a, e, f, g].map(([x, y, z]) => [x, y - d, z])
    face(a, e, f, g, color, 1, kind)
    face(A, E, F, G, color, 0.52)
    face(a, g, G, A, color, 0.76)
    face(e, f, F, E, color, 0.93)
    if (closed) {
      face(a, e, E, A, color, 0.88)
      face(f, g, G, F, color, 0.65)
    }
  }
  function box(s, y, b, length, height, width, color) {
    slab([s - length / 2, y + height, b], [s + length / 2, y + height, b], width, height, color, true)
  }
  function light(s, y, b, color) {
    for (const k of sides)
      face(
        [s - 0.6, y, b - k * 0.5],
        [s + 0.6, y, b + k * 0.5],
        [s + 0.6, y + 0.7, b + k * 0.5],
        [s - 0.6, y + 0.7, b - k * 0.5],
        color,
        1,
        9,
      )
  }

  function steelTower(s) {
    // Four box columns per leg. Above the traffic they incline in both axes.
    const base = deck(s)
    function leg(y, face, side, edge) {
      const k = Math.max(0, (y - base) / (100 - base))
      return [s + face * (6.1 - k * 3.8), y, side * (14.65 - 4.45 * k + edge * (3.85 - 0.5 * k))]
    }
    for (const side of sides) {
      const b = 14.65 * side
      box(s, -3, b, 20, 9, 17, granite)
      box(s, 5.8, b, 20.6, 1.2, 17.5, 0xd4c5b3)
      for (const i of sides) {
        for (const j of sides) {
          const foot = leg(7, i, side, j)
          box(foot[0], 6.9, foot[2], 3.6, 1.45, 3.6, shadow)
          girder(foot, leg(base, i, side, j), 1.65, steel)
          girder(leg(base, i, side, j), leg(100, i, side, j), 1.35, steel)
        }
        const corner = (level, j) => leg(level, i, side, j)
        for (const [y, h] of [
          [8, 23],
          [23, base - 2],
          [base + 5, 57],
          [57, 72],
          [72, 86],
          [86, 100],
        ]) {
          for (const j of sides) {
            girder(corner(y, j), corner(h, -j), 0.58, silver, true)
            girder(corner(y, j), leg(h, -i, side, j), 0.72, steel, true)
          }
          girder(corner(h, -1), corner(h, 1), 0.76, shadow, true)
          girder(corner(h, i), leg(h, -i, side, i), 0.84, silver, true)
        }
        const cable = side * (10.2 + 3.35 * i)
        box(s, 99.5, cable, 6.5, 2.1, 2.8, shadow)
        box(s, 101.5, cable, 7, 0.65, 3.3, silver)
        light(s, 102.15, cable, 0xff5134)
      }
    }
    // Open portals between the two legs, tied overhead and below the deck.
    for (const i of sides) {
      for (const [y, h] of [
        [8, 23],
        [23, base - 2],
        [56, 78],
        [78, 99],
      ]) {
        // Put the diagonals on opposite faces of the joint so their broad
        // webs don't share a plane where they cross or meet the next bay.
        for (const j of sides) {
          const a = leg(y, i, j, -1),
            b = leg(h, i, -j, -1)
          a[0] += j * 0.44
          b[0] += j * 0.44
          girder(a, b, 0.82, steel)
        }
        girder(leg(h, i, -1, -1), leg(h, i, 1, -1), 1.18, silver)
      }
      girder(leg(56, i, -1, -1), leg(56, i, 1, -1), 1.6, shadow)
    }
  }

  function cables(side, pair) {
    function cable(s) {
      const k = (s / tower) ** 2
      return [s, 47.5 + 53.7 * k, side * (10.2 + pair * (0.61 + 2.74 * k))]
    }
    for (let i = -20; i < 20; i++) {
      const a = cable((i * tower) / 20)
      girder(a, cable(((i + 1) * tower) / 20), 0.8, silver)
      if (i !== -20) girder(a, [a[0], deck(a[0]), side * (10.2 + pair * 0.57)], 0.43, steel, true)
    }
    // The side spans are supported from below, not hung from the backstays.
    for (const k of sides) {
      const x = k * (anchor + 10),
        b = side * (10.2 + pair * 5.18)
      girder(cable(k * tower), [x, deck(x), b], 0.8, silver)
      box(x, deck(x) - 0.32, b, 4.2, 1.35, 1.6, shadow)
    }
  }

  function roadway(s, t) {
    const start = (b, h = 0) => [s, deck(s) + h, b]
    const end = (b, h = 0) => [t, deck(t) + h, b]
    slab(start(0), end(0), 36, 1.65, 0x72777b, false, -1)
    face(start(-3.8, 0.1), start(3.8, 0.1), end(3.8, 0.1), end(-3.8, 0.1), 0x433d3b)
    for (const k of sides) {
      for (const gauge of sides) {
        const track = k * 1.9 + gauge * 0.72
        girder(start(track, 0.22), end(track, 0.22), 0.2, silver, true)
      }
      for (const b of [3.9, 10.2, 17.85]) {
        face(start(k * b), end(k * b), end(k * b, 1), start(k * b, 1), steel)
        girder(start(k * b, 1.05), end(k * b, 1.05), 0.26, silver, true)
      }
      // Two pairs of traffic lanes in each direction.
      for (const b of [7, 14]) {
        const n = Math.round((t - s) / 18)
        for (let i = 0; i < n; i++) {
          const x = s + ((i + 0.5) * (t - s)) / n
          const mark = (p, q) => [p, deck(p) + 0.08, k * b + q]
          face(mark(x - 3, -0.12), mark(x + 3, -0.12), mark(x + 3, 0.12), mark(x - 3, 0.12), 0xe6ded0)
        }
      }
    }
  }

  function path([s, y, b], [t, h, c]) {
    slab([s, y, b], [t, h, c], 3.3, 0.52, 0xc2ac9b)
    for (const k of sides) {
      const p = b + k * 1.58,
        q = c + k * 1.58
      face([s, y, p], [t, h, q], [t, h + 1, q], [s, y + 1, p], 0xb34863)
      girder([s, y + 1.15, p], [t, h + 1.15, q], 0.35, pink, true)
    }
  }

  function truss(s, t, panels) {
    for (const k of sides) {
      const node = (x, top) => [x, deck(x) + (top ? 10.9 : -1.4), k * 10.2]
      for (const top of [false, true]) girder(node(s, top), node(t, top), 0.98, steel)
      if (t === anchor) girder(node(t, true), node(t, false), 0.47, shadow, true)
      for (let i = 0; i < panels; i++) {
        const x = s + (i * (t - s)) / panels,
          z = s + ((i + 1) * (t - s)) / panels
        girder(node(x, true), node(x, false), 0.47, shadow, true)
        girder(node(x, i % 2 === 1), node(z, i % 2 === 0), 0.69, steel, true)
        if (i % 2 === 0) {
          // Hangers for the two walks and alternating upper wind braces.
          for (const edge of [4.6, 7.8])
            girder([x, deck(x) + 6.4, k * edge], [x, deck(x) + 11, k * edge], 0.26, pink, true)
          girder(node(x, true), [z, deck(z) + 10.9, -k * 10.2], 0.37, steel, true)
        }
        if (k === 1) {
          // Floor beams beneath traffic, crossbearers under the red walks,
          // and open overhead portals above the tracks.
          for (const [b, y] of [
            [17.9, -1.8],
            [10.2, 5.95],
            [10.2, 10.9],
          ])
            girder([x, deck(x) + y, -b], [x, deck(x) + y, b], 0.55, steel, true)
        }
      }
    }
  }

  function anchorage(s) {
    const y = deck(s)
    box(s, -3, 0, 39, y - 1, 44, granite)
    box(s, y - 4.2, 0, 40, 1.9, 45, 0xd7c8b6)
    slab([s - 19, deck(s - 19) - 1.5, 0], [s + 19, deck(s + 19) - 1.5, 0], 39, 2, shadow, true)
    for (const side of sides) {
      for (const i of [-1, 0, 1]) box(s + i * 15, -2, side * 22, 4, y - 2.1, 2, 0xcbb69e)
      for (const i of sides) box(s + i * 7.5, 2, side * 22.06, 7.2, y - 10, 0.2, 0x796e67)
    }
  }

  // The unsuspended side spans stand on short, laced steel bents. Farther
  // inland space the approach columns between the principal cross streets.
  function bent(s, tall) {
    const h = deck(s) - 1.68
    for (const k of sides) {
      const b = k * 12
      if (tall) {
        box(s, -3, b, 14, 6, 9, granite)
        box(s, h - 1.7, b, 8.2, 1.87, 2.4, shadow)
        for (const i of sides) {
          girder([s + i * 5, 3, b], [s + i * 3, h, b], 1.66, steel)
          girder([s + i * 5, 3, b], [s - i * 3, h, b], 0.85, shadow, true)
          girder([s + i * 5, 3, b], [s + i * 3, h, -b], 1.1, steel, true)
        }
      } else {
        girder([s, -2, b], [s, h, b], 2.3, steel)
        for (const i of sides) girder([s, h - 4, b], [s, h, b + i * 5], 1.2, steel, true)
      }
    }
    girder([s, h - 0.36, -17.6], [s, h - 0.36, 17.6], 1.8, shadow)
  }

  const stations = [-anchor, -tower, -tower / 2, 0, tower / 2, tower, anchor]
  for (let i = 1; i < stations.length; i++) {
    const s = stations[i - 1],
      t = stations[i]
    roadway(s, t)
    truss(s, t, i === 1 || i === 6 ? 15 : 10)
    for (const k of sides) path([s, deck(s) + 6.6, k * 6.2], [t, deck(t) + 6.6, k * 6.2])
  }
  roadway(-1097, -anchor)
  roadway(anchor, 984)
  // The Brooklyn-bound carriageway joins the street before its opposite.
  slab([984, deck(984), -11.5], [994, -0.84, -11.5], 13, 1.65, 0x72777b, false, -1)
  for (const k of sides) {
    steelTower(k * tower)
    anchorage(k * 442)
    bent(k * 335, true)
    for (const j of sides) cables(k, j)
    // Paths merge above the railway in Manhattan. In Brooklyn they cross
    // above traffic and descend independently to opposite street corners.
    const walk = (s) => [s, deck(s) + 6.6, k * 6.2]
    path(walk(-565), walk(-anchor))
    path([-577, deck(-577) + 6.6, k * 1.65], walk(-565))
    path(walk(anchor), walk(453))
    girder([453, deck(453), k * 9.8], [453, deck(453) + 6, k * 9.8], 0.74, steel)
    girder([453, deck(453) + 5.9, k * 9.8], [453, deck(453) + 5.9, 0], 0.76, shadow)
    const edge = [468, deck(468) + 6.6, k * 21]
    path(walk(453), edge)
    const landing = k === 1 ? [727, -0.8, 21.7] : [948, -0.8, -22.5]
    path(edge, landing)
    // Separate bents where the walking ramps diverge from the viaduct.
    const [end, , b] = landing
    for (let s = 488; s < end - 10; s += 38) {
      const f = (s - 468) / (end - 468),
        y = edge[1] * (1 - f) - 0.8 * f,
        z = edge[2] * (1 - f) + b * f
      girder([s, -2, z], [s, y - 0.28, z], 1.1, steel)
    }
    for (let s = -1040; s < 950; s += 50) {
      const b = k * 17.8
      girder([s, deck(s), b], [s, deck(s) + 5.8, b], 0.19, shadow, true)
      light(s, deck(s) + 5.7, b, 0xffdda3)
    }
  }
  // The Manhattan walkway rides above the tracks on transverse portals.
  for (let s = -1097; s < -anchor; s += 36) {
    const y = deck(s),
      width = s < -577 ? 4 : 9.6
    for (const k of sides) girder([s, y, k * width], [s, y + 6.1, k * width], 0.62, steel)
    girder([s, y + 5.82, -width], [s, y + 5.82, width], 0.75, shadow)
  }
  for (const s of [-1180, -1140])
    girder([s, -2, 0], [s, -1.06 + ((s + 1215) * 6.55) / 118, 0], 1.4, steel)
  path([-1097, 5.75, 0], [-577, deck(-577) + 6.6, 0])
  path([-1215, -0.8, 0], [-1097, 5.75, 0])
  for (const s of [-979, -900, -820, -742, -665, -590, -516, 498, 570, 605, 676, 742, 815, 876])
    bent(s, false)
}
