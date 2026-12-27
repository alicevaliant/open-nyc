// Illustrative, not to scale. Fleet references:
// https://www.nyc.gov/html/dot/html/ferrybus/ferry-facts.shtml
// https://www.ferry.nyc/press-and-media/images/
const orange = 0xff7622,
  ivory = 0xfffaec,
  navy = 0x1c3145,
  blue = 0x1688bd,
  amber = 0xffcd7b
const sides = [-1, 1]
const doubleEndedHull = [
  [-32, -3.6],
  [-24, -8],
  [24, -8],
  [32, -3.6],
  [32, 3.6],
  [24, 8],
  [-24, 8],
  [-32, 3.6],
]
const commuterHull = [
  [-27, -6.2],
  [-24, -8],
  [16, -8],
  [26, -5.9],
  [33, 0],
  [26, 5.9],
  [16, 8],
  [-24, 8],
  [-27, 6.2],
]

// Coordinates in the boat frame: a forward, b starboard, h above the water.
function ferry(m, x, z, angle, scale, paint, doubleEnded = false) {
  const c = Math.cos(angle) * scale,
    s = Math.sin(angle) * scale
  const point = (a, b, h, color, light = 1, kind = 0) =>
    m.vertex(x + a * c - b * s, h * scale, z + b * c + a * s, color, light, kind)

  function panel(a, b, u, v, y, h, color, light = 1, kind = 0, top = color) {
    m.quad(
      point(a, b, y, color, light, kind),
      point(u, v, y, color, light, kind),
      point(u, v, h, top, light, kind),
      point(a, b, h, top, light, kind),
    )
  }
  function box(a, b, y, h, length, width, color, cap = color) {
    const l = a - length / 2,
      r = a + length / 2,
      i = b - width / 2,
      j = b + width / 2
    panel(l, i, r, i, y, h, color, 0.8)
    panel(l, j, r, j, y, h, color, 0.95)
    panel(l, i, l, j, y, h, color, 0.87)
    panel(r, i, r, j, y, h, color, 0.72)
    if (cap === null) return
    m.quad(point(l, i, h, cap), point(r, i, h, cap), point(r, j, h, cap), point(l, j, h, cap))
  }

  // Bridge deck stays continuous across the two narrow hulls of a commuter.
  const outline = doubleEnded ? doubleEndedHull : commuterHull
  const deck = outline.map(([a, b]) => point(a, b, 4, 0xb6ada0))
  for (let i = 2; i < deck.length; i++) m.indices.push(deck[0], deck[i - 1], deck[i])
  function keel(path) {
    for (const [i, [a, b]] of path.entries()) {
      const [u, v] = path[(i + 1) % path.length]
      const light = b + v > 0 ? 0.92 : 0.74
      m.quad(
        point(a * 0.96, b * 0.88, 0, 0x385769, light),
        point(u * 0.96, v * 0.88, 0, 0x385769, light),
        point(u, v, 2.4, navy, light),
        point(a, b, 2.4, navy, light),
      )
    }
  }
  if (doubleEnded) keel(outline)
  else
    for (const side of sides)
      keel(
        [
          [-27, 6.2],
          [-24, 8],
          [16, 8],
          [26, 5.9],
          [30, 2.5],
          [-27, 3],
        ].map(([a, b]) => [a, b * side]),
      )
  for (const [i, [a, b]] of outline.entries()) {
    const [u, v] = outline[(i + 1) % outline.length]
    const light = b + v > 0 ? 0.96 : 0.81
    panel(a, b, u, v, 2.4, 2.85, doubleEnded ? navy : blue, light)
    panel(a, b, u, v, 2.85, 4, paint, light)
  }

  // Cool reflected sky above darker sills; broken lines of ceiling lights under the eaves.
  function cabin(a, y, h, length, width, panes, pilot = false) {
    const walls = pilot ? ivory : paint
    box(a, 0, y, h, length, width, walls, null)
    const pitch = (length - 1) / panes,
      sill = y + 1,
      lintel = h - 0.42
    for (const side of sides) {
      const b = side * (width / 2 + 0.04)
      for (let i = 0; i < panes; i++) {
        const l = a - length / 2 + 0.7 + i * pitch,
          r = l + pitch - 0.4
        if (!pilot && i % 5 === 2) panel(l, b, r, b, sill, lintel, 0x3c3a40, 1, 9, 0xd19456)
        else panel(l, b, r, b, sill, lintel, 0x152d41, 1, 0, 0x6092a3)
        if (!pilot && i % 2 === 0) panel(l, b, r, b, lintel, lintel + 0.18, amber, 1, 9)
      }
      const end = a + side * (length / 2 + 0.04),
        w = width / 2 - 0.7
      panel(end, -w, end, w, sill, lintel, navy, 1, 0, 0x4c8299)
      if (pilot)
        for (const j of sides)
          panel(
            end + side * 0.05,
            j * w * 0.38 - 0.1,
            end + side * 0.05,
            j * w * 0.38 + 0.1,
            sill,
            lintel,
            walls,
          )
      if (pilot) panel(end, -w, end, w, lintel, lintel + 0.16, 0xffe5a1, 1, 9)
    }
  }
  function rail(l, r, b, y, n, color) {
    panel(l, b, r, b, y + 0.99, y + 1.14, color)
    panel(l, b, r, b, y + 0.44, y + 0.54, color)
    for (let i = 0; i <= n; i++) {
      const a = l + ((r - l) * i) / n
      panel(a - 0.075, b - 0.01, a + 0.075, b - 0.01, y, y + 0.99, color)
    }
  }
  // Small groups leaning against the outside rails. Triangular sections read
  // from both abeam and overhead, without turning to face the camera.
  function rider(a, b, y, coat, skin) {
    const feet = point(a, b, y, navy),
      neck = point(a, b, y + 1.32, skin),
      crown = point(a, b, y + 1.89, navy)
    const shoulders = [],
      head = []
    for (let i = 0; i < 3; i++) {
      const t = (i * 2 * Math.PI) / 3
      shoulders.push(point(a + 0.39 * Math.sin(t), b + 0.31 * Math.cos(t), y + 1.4, coat))
      head.push(point(a + 0.22 * Math.sin(t), b + 0.22 * Math.cos(t), y + 1.66, skin))
    }
    m.indices.push(...shoulders)
    for (let i = 0; i < 3; i++) {
      const j = (i + 1) % 3
      m.indices.push(feet, shoulders[i], shoulders[j])
      m.indices.push(neck, head[i], head[j], crown, head[j], head[i])
    }
  }
  function mast(a, y) {
    box(a, 0, y, y + 3, 0.35, 0.35, navy)
    panel(a - 0.65, -1.9, a + 0.65, 1.9, y + 2, y + 2.3, ivory)
    panel(a, -0.33, a, 0.33, y + 3, y + 3.48, 0xffedc6, 1, 9)
    panel(a - 0.33, 0, a + 0.33, 0, y + 3, y + 3.48, 0xffedc6, 1, 9)
  }

  const center = doubleEnded ? 0 : -3,
    length = doubleEnded ? 46 : 38
  cabin(center, 4, 8.3, length, 13, doubleEnded ? 15 : 8)
  box(center, 0, 8.3, 8.7, length + 2, 15.6, paint, 0xbac6c7)
  for (const side of sides) {
    const b = side * 7.6
    rail(doubleEnded ? -23 : -22, doubleEnded ? 23 : 2, b, 8.7, doubleEnded ? 12 : 5, ivory)
    rider(-11, side * 7.2, 8.7, 0xffc438, 0x935644)
    rider(-9.8, side * 7.15, 8.7, 0x269ea4, 0xf5c398)
    const a = doubleEnded ? 22.4 : 17,
      wing = side * (doubleEnded ? 4 : 5),
      h = doubleEnded ? 16.05 : 11.7
    const lamp = side < 0 ? 0xff273a : 0x10e895
    panel(a - 1, wing + side * 0.11, a + 0.12, wing + side * 0.11, h - 0.46, h, lamp, 1, 9)
    panel(a + 0.12, wing - 0.8 * side, a + 0.12, wing + 0.11 * side, h - 0.46, h, lamp, 1, 9)
  }
  if (doubleEnded) {
    cabin(0, 8.7, 12.3, 40, 10.4, 12)
    box(0, 0, 12.3, 12.85, 46, 15.6, orange, 0xcdd0c4)
    box(0, 0, 12.85, 16.45, 5.5, 4.6, orange, null)
    box(0, 0, 16.45, 17.25, 5.8, 4.9, navy, 0x101d2a)
    for (const side of sides) {
      // Orange promenade colonnade and black rub strakes.
      for (let a = -23; a <= 23; a += 5.75)
        panel(a - 0.14, side * 7.35, a + 0.14, side * 7.35, 8.7, 12.3, orange)
      for (let a = -24; a <= 24; a += 4)
        panel(a - 0.09, side * 7.98, a + 0.09, side * 7.98, 4, 5.06, orange)
      panel(-24, side * 7.98, 24, side * 7.98, 5.06, 5.24, orange)
      panel(-24, side * 8.05, 24, side * 8.05, 3.1, 3.48, navy)
      rider(8, side * 7, 8.7, 0xed5342, 0xc9895a)
      rider(9.1, side * 7.18, 8.7, ivory, 0x834e38)
      rider(19, side * 7, 8.7, 0x529ee5, 0xeaca9f)
      rail(-23, 23, side * 7.5, 12.85, 10, orange)
      panel(side * 23, -7.5, side * 23, 7.5, 13.84, 13.99, orange)
      panel(side * 23, -7.5, side * 23, 7.5, 13.29, 13.39, orange)
      panel(side * 23.05, -5, side * 23.05, 5, 12.47, 12.64, amber, 1, 9)
      rider(-13.4, side * 7, 12.85, 0x236b98, 0xb67848)
      rider(-12.4, side * 7, 12.85, 0xe43246, 0xffcea0)
      for (const end of sides) {
        const a = side * 31.8
        panel(a, end * 3.65, side * 24, end * 7.98, 5.06, 5.24, orange)
        panel(a, end * 3.65, a, end * 3.87, 4, 5.06, orange)
      }
      cabin(side * 19, 12.85, 16.05, 6.8, 8, 3, true)
      box(side * 19, 0, 16.05, 16.45, 7.6, 9, orange, ivory)
      mast(side * 16.5, 16.45)
      // White liferaft packs.
      for (const a of [-8, 0, 8]) box(a, side * 5, 12.85, 13.82, 4, 1.4, 0xd5dccf, ivory)
    }
  } else {
    cabin(10, 8.7, 11.7, 14, 10, 3, true)
    box(10, 0, 11.7, 12.25, 15, 10.8, blue, ivory)
    mast(7.5, 12.25)
    for (const side of sides) {
      const b = side * 6.58
      panel(-22, b, 16, b, 4.35, 4.95, blue)
      panel(-22, b, -21.35, b, 4.95, 8.3, blue)
    }
  }

  // Bow spray, diverging crests and twin prop wash. Each station specifies
  // distance forward, distance outboard and crest width. Leave gaps of real
  // water between the short breaking waves rather than a solid wake decal.
  for (const side of sides) {
    function foam(stations) {
      let inside, crest
      for (const [a, b, w] of stations) {
        const inner = point(a, side * b, 0.12, w ? 0x7dcad1 : 0xc9e9ed)
        const outer = w ? point(a, side * (b + w), 0.22, 0xfffef8) : inner
        if (inside !== undefined) {
          if (inside !== crest) m.indices.push(inside, crest, outer)
          if (w) m.indices.push(inside, outer, inner)
        }
        inside = inner
        crest = outer
      }
    }
    foam([
      [29, 4, 0],
      [23, 6, 2.6],
      [15, 6.5, 3.8],
      [3, 8.8, 0.85],
      [-7, 11, 0],
    ])
    foam([
      [-14, 7, 0],
      [-24, 7.5, 2.1],
      [-35, 8.7, 4],
      [-40, 12, 2],
      [-54, 18, 0],
    ])
    foam([
      [-45, 14, 0],
      [-56, 16, 2.7],
      [-69, 21, 0],
    ])
    foam([
      [-64, 21, 0],
      [-73, 22, 1.8],
      [-90, 28, 0],
    ])
    foam([
      [-27, 3, 0],
      [-33, 1, 5.4],
      [-40, 1.5, 5.7],
      [-44, 3, 2],
      [-56, 3.8, 0],
    ])
    foam([
      [-49, 2, 0],
      [-58, 2.5, 2.3],
      [-71, 4.9, 0],
    ])
  }
}

export function ferries(m) {
  ferry(m, -497, 1720, -1.97, 1.07, orange, true)
  ferry(m, -1300, 1630, 0.78, 0.63, 0xf7fbfc)
  ferry(m, -1420, 760, 1.24, 0.52, 0xe6eeef)
  ferry(m, 102, 1318, 2.68, 0.64, 0xfefefa)
  ferry(m, -2005, 2220, 2.64, 0.74, 0xe5ecef)
}
