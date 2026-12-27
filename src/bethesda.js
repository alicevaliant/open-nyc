import { Batch } from './tiles.js'
import { terracePoint } from './bethesda-grade.js'

// Bethesda Terrace. Original low-poly study after the Conservancy photos
// (locations/bethesda-terrace, articles/calvert-vaux-bethesda-terrace) and
// EverGreene's restoration photos. Proportions and carving are interpretive.
// Distances from the Angel along the promenade, in metres. Elevations are
// relative to the lower terrace; the upper road goes OVER the tiled passage.
const stone = 0xc29870,
  trim = 0xe5c397,
  recess = 0x8e684f,
  shadow = 0x684b40
const brick = 0xb66950,
  cream = 0xe4d0ac,
  navy = 0x263958,
  gold = 0xe9ae54
const sides = [-1, 1],
  pi = Math.PI

export function bethesda(ground) {
  const m = new Batch(),
    walk = [],
    top = []
  const base = ground(...terracePoint(0, 0)) + 0.52
  // Sample outside the cut at the shoulder of Terrace Drive. Keep enough
  // headroom for the frieze even on a flat preview surface.
  const rise = Math.max(5.5, ground(...terracePoint(19, 68)) + 0.24 - base)
  function vertex([x, y, z], color, light) {
    const [east, south] = terracePoint(x, z)
    return m.vertex(east, base + y, south, color, light)
  }
  function quad(a, b, c, d, color, light = 1, solid) {
    const i = vertex(a, color, light),
      j = vertex(b, color, light),
      k = vertex(c, color, light),
      l = vertex(d, color, light)
    m.quad(i, j, k, l)
    if (solid) solid.push(i, j, k, k, l, i)
  }
  function tri(a, b, c, color, light = 1) {
    m.indices.push(vertex(a, color, light), vertex(b, color, light), vertex(c, color, light))
  }
  function panel(x, z, y, w, d, color, light = 1, solid) {
    quad([x - w, y, z - d], [x - w, y, z + d], [x + w, y, z + d], [x + w, y, z - d], color, light, solid)
  }
  // Rectangular profiles, optionally sloping along z. Keep only the lids
  // of solids in the collision mesh; small mouldings are purely decorative.
  function block(x, z, w, d, y, h, color, solid, tilt = 0) {
    const end = (u, v, t) => [x + u * w, t + v * tilt, z + v * d]
    for (const s of sides) {
      quad(end(-1, s, y), end(1, s, y), end(1, s, h), end(-1, s, h), color, s === 1 ? 0.76 : 0.9)
      quad(end(s, -1, y), end(s, 1, y), end(s, 1, h), end(s, -1, h), color, s === 1 ? 0.67 : 0.82)
    }
    quad(end(-1, -1, h), end(-1, 1, h), end(1, 1, h), end(1, -1, h), color, 1, solid)
  }
  function dome(x, z, y, r, h, color, n = 8) {
    const ring = (i, t, w) => [
      x + r * w * Math.cos((i * 2 * pi) / n),
      y + t * h,
      z + r * w * Math.sin((i * 2 * pi) / n),
    ]
    for (let i = 0; i < n; i++) {
      const l = 0.88 - 0.18 * Math.cos((i * 2 * pi) / n)
      quad(ring(i, 0, 1), ring(i + 1, 0, 1), ring(i + 1, 0.62, 0.78), ring(i, 0.62, 0.78), color, l)
      tri(ring(i, 0.62, 0.78), ring(i + 1, 0.62, 0.78), [x, y + h, z], color, l + 0.1)
    }
  }

  const ceiling = 4.52
  function pier(x, z) {
    block(x, z, 0.38, 0.38, -0.12, 0.34, recess)
    block(x, z, 0.39, 0.39, 0.34, 0.41, stone)
    block(x, z, 0.31, 0.31, 0.41, 2.56, stone, walk)
    block(x, z, 0.36, 0.36, 2.5, 2.68, recess)
    block(x, z, 0.39, 0.39, 2.68, 2.76, trim)
    for (const s of sides)
      for (const t of sides) {
        const p = (a, b, y) => [x + s * a, y, z + t * b]
        quad(
          p(0.35, 0.19, 0.42),
          p(0.19, 0.35, 0.42),
          p(0.19, 0.35, 2.5),
          p(0.35, 0.19, 2.5),
          trim,
          0.89,
        )
        tri(p(0.34, 0.18, 2.68), p(0.18, 0.34, 2.68), p(0.32, 0.32, 2.27), trim)
      }
  }
  // Half-round soffits, paired archivolts and recessed painted panels.
  function arch(x, z, along, span, wall = 0) {
    function p(a, y, b) {
      return along ? [x + b, y, z + a] : [x + a, y, z + b]
    }
    const r = span / 2 - 0.34
    const arc = (a, i, b) =>
      p((r + a) * Math.cos((i * pi) / 12), 2.76 + (r + a) * Math.sin((i * pi) / 12), b)
    for (let i = 0; i < 12; i++) {
      quad(arc(0, i, -0.31), arc(0, i, 0.31), arc(0, i + 1, 0.31), arc(0, i + 1, -0.31), recess, 0.72)
      for (const s of wall ? [wall] : sides) {
        const cap = (j) => p((r + 0.34) * Math.cos((j * pi) / 12), ceiling, s * 0.31)
        quad(arc(0.27, i, s * 0.31), arc(0.27, i + 1, s * 0.31), cap(i + 1), cap(i), stone, 0.84)
        for (const [a, b, d, e, col] of [
          [0, 0.07, 0.31, 0.4, trim],
          [0.07, 0.15, 0.4, 0.32, recess],
          [0.15, 0.27, 0.32, 0.31, stone],
        ]) {
          quad(
            arc(a, i, s * d),
            arc(a, i + 1, s * d),
            arc(b, i + 1, s * e),
            arc(b, i, s * e),
            col,
            0.95 + 0.05 * (i % 2),
          )
        }
      }
    }
    if (!wall) return
    // A painted lunette above a field of blue-green lozenges.
    const face = (w, y, h, d, col) =>
      quad(p(-w, y, d * wall), p(-w, h, d * wall), p(w, h, d * wall), p(w, y, d * wall), col)
    face(span / 2, 0, ceiling, -0.19, recess)
    if (along) block(x - 0.35 * wall, z, 0.11, span / 2, -0.38, ceiling, recess, walk)
    else block(x, z - 0.35 * wall, span / 2, 0.11, -0.38, ceiling, recess, walk)
    face(0.85, 0.38, 2.76, -0.17, stone)
    face(0.74, 0.51, 2.69, -0.15, cream)
    for (let j = 0; j < 5; j++)
      for (let i = 0; i < 4; i++) {
        const tile = (u, v) => p((i - 1.5 + u) * 0.35, 0.78 + (j + v) * 0.414, -0.13 * wall)
        quad(
          tile(-0.43, 0),
          tile(0, 0.46),
          tile(0.43, 0),
          tile(0, -0.46),
          (i + j) % 2 ? 0x597a82 : 0x899f99,
        )
      }
    for (let i = 0; i < 10; i++) {
      const sun = (j, a) =>
        p(a * Math.cos((j * pi) / 10), 2.76 + a * Math.sin((j * pi) / 10), -0.16 * wall)
      tri(sun(i, 0.85), sun(i + 1, 0.85), sun(i, 0), i % 2 ? gold : cream)
      tri(sun(i, 0.63), sun(i + 1, 0.63), p(0, 2.76, -0.14 * wall), 0x954d37)
      const bud = (t, r) => p(Math.cos(t) * r, 3.03 + Math.sin(t) * r, -0.088 * wall)
      const a = (i * pi) / 5
      tri(bud(a, 0.12), bud(a + 0.3, 0.25), bud(a + 0.63, 0.12), gold)
      tri(bud(a, 0.12), bud(a + 0.63, 0.12), bud(0, 0), cream)
    }
  }
  // The transept opens into a taller-looking central aisle. Seven actual
  // openings face the fountain, in groups of two, three and two.
  const front = 52,
    bay = 2.6,
    back = front + 11 * bay
  for (let i = -3; i <= 3; i++) {
    arch(i * 3, front, false, 3)
    if (Math.abs(i) > 1) arch(i * 3, front + 4 * bay, false, 3, -1)
    else arch(i * 3, back, false, 3)
  }
  for (const s of sides) {
    for (let i = 0; i < 4; i++) pier(s * (1.5 + i * 3), front)
    pier(s * 1.5, back)
    pier(s * 7.5, front + 4 * bay)
    for (let j = 0; j < 11; j++) {
      const z = front + (j + 0.5) * bay
      for (const x of j < 4 ? [4.5, 10.5] : [4.5]) {
        const wall = x === 10.5 || j >= 4
        pier(s * x, z + bay / 2)
        arch(s * x, z, true, bay, wall ? -s : 0)
        if (wall) block(s * (x - 0.1), z, 0.37, 1.02, -0.08, 0.32, recess)
      }
    }
  }

  // Suspended Minton panels: two arrangements, each with four spandrels,
  // a blue-and-gold fillet and a contrasting central floret. Repeat the
  // motif rather than generating 15,876 individual six-inch tiles.
  function minton(x, z, cross) {
    const layer = (w, d, h, col) => panel(x, z, ceiling - h, w, d, col)
    layer(1.5, 1.3, 0, navy)
    layer(1.43, 1.23, 0.012, gold)
    layer(1.41, 1.21, 0.024, 0x8c3a27)
    layer(1.35, 1.15, 0.036, 0x354b89)
    layer(1.26, 1.06, 0.048, 0xf4c775)
    for (const s of sides)
      for (const t of sides) {
        const corner = (a, b, h) => [x + s * (1.26 - a), ceiling - h, z + t * (1.06 - b)]
        const fan = (j, r, h) => corner(r * Math.cos((j * pi) / 12), r * Math.sin((j * pi) / 12), h)
        for (let i = 0; i < 6; i++) {
          tri(
            fan(i, 0.54, 0.062),
            fan(i + 1, 0.54, 0.062),
            fan(i, 0, 0.062),
            i % 2 ? 0x943820 : 0xb64f25,
          )
          quad(
            fan(i, 0.55, 0.062),
            fan(i + 1, 0.55, 0.062),
            fan(i + 1, 0.67, 0.062),
            fan(i, 0.67, 0.062),
            0x335093,
          )
          tri(
            fan(i, 0.67, 0.062),
            fan(i + 1, 0.67, 0.062),
            fan(i + 0.5, i === 2 || i === 3 ? 0.98 : 0.81, 0.062),
            cream,
          )
          tri(fan(i, 0.16, 0.074), fan(i + 0.45, 0.46, 0.074), fan(i + 1, 0.16, 0.074), gold)
        }
      }
    const petals = (i, r, h) => [
      x + Math.cos((i * pi) / 8) * r,
      ceiling - h,
      z + Math.sin((i * pi) / 8) * r,
    ]
    for (let i = 0; i < 16; i++) {
      const r = (j) => (j % 4 === 0 && cross ? 0.57 : j % 2 ? 0.093 : 0.19)
      tri(petals(i, r(i), 0.062), petals(i + 1, r(i + 1), 0.062), petals(0, 0, 0.062), navy)
    }
    layer(0.06, 0.06, 0.078, cream)
    for (const s of sides) {
      // Inlaid diamonds in the perimeter border. Extend the alternate
      // centre ornaments with four pairs of maroon and jade leaves.
      for (let j = -4; j <= 4; j++) {
        const bead = (u, v) => [x + j * 0.286 + u, ceiling - 0.068, z + s * 1.105 + v]
        quad(bead(-0.082, 0), bead(0, 0.038), bead(0.082, 0), bead(0, -0.038), cream)
        const gem = (u, v) => [x + s * 1.303 + u, ceiling - 0.068, z + j * 0.247 + v]
        quad(gem(-0.043, 0), gem(0, 0.084), gem(0.043, 0), gem(0, -0.084), gold)
      }
      if (cross)
        for (const t of sides) {
          const leaf = (u, v) => [x + s * u, ceiling - 0.074, z + t * v]
          for (const [a, b] of [
            [0.56, 0.07],
            [0.73, 0.1],
          ]) {
            quad(leaf(a - 0.2, 0), leaf(a, b), leaf(a + 0.073, 0.018), leaf(a, 0.012), 0x4d5039)
            quad(leaf(0, a - 0.2), leaf(b, a), leaf(0.018, a + 0.073), leaf(0.012, a), 0x702625)
          }
        }
    }
    // The tiled floor echoes the spacing in brick-red, slate and sandstone.
    panel(x, z, 0, 1.5, 1.303, 0x786259, 0.87, walk)
    panel(x, z, 0.013, 1.39, 1.19, 0xbe8a70, 0.83)
    panel(x, z, 0.022, 1.32, 1.12, 0x754433, 0.78)
    for (let i = 0; i < 5; i++)
      for (let j = 0; j < 4; j++) {
        panel(
          x + (i - 2) * 0.528,
          z + (j - 1.5) * 0.56,
          0.032,
          0.255,
          0.272,
          brick,
          0.71 + 0.1 * Math.cos(i * 7 + j * 2 + x),
        )
      }
  }
  for (let j = 0; j < 11; j++) {
    const n = j < 4 ? 3 : 1
    for (let i = -n; i <= n; i++) minton(3 * i, front + (j + 0.5) * bay, (i + j) % 2 === 0)
  }
  // Painted iron beams inset between panels.
  for (let j = 1; j < 11; j++) {
    const w = j < 4 ? 10.5 : 4.5
    block(0, front + j * bay, w, 0.064, ceiling - 0.13, ceiling, navy)
    panel(0, front + j * bay, ceiling - 0.13, w, 0.064, 0x604027)
    panel(0, front + j * bay, ceiling - 0.145, w, 0.018, gold)
    for (const s of sides) {
      const x = s * 1.5,
        z = front + j * bay
      block(x, z, 0.04, 0.036, ceiling - 0.37, ceiling - 0.1, navy)
      block(x, z, 0.114, 0.114, ceiling - 0.48, ceiling - 0.34, shadow)
      panel(x, z, ceiling - 0.48, 0.114, 0.114, 0xf9d99a, 1.2)
    }
  }

  // The outer edge of the existing fountain paving is a 22.2m circle.
  // Join its rim with a shallow brick fan, then flag the approaches.
  for (let i = -24; i < 24; i++) {
    const edge = (x) => {
      const z = Math.sqrt(Math.max(0, 22.2 ** 2 - x * x))
      return [x, ground(...terracePoint(x, z)) - base + 0.165, z]
    }
    const outer = (x) => [x, -0.055, 28]
    quad(edge(i), edge(i + 1), outer(i + 1), outer(i), 0xba7059, 0.98 + 0.044 * Math.sin(i * 13), walk)
  }
  for (let i = -24; i < 24; i++) {
    const w = i < -11 || i >= 11 ? 40 : 52
    quad(
      [i, -0.055, 28],
      [i + 1, -0.055, 28],
      [i + 1, 0, w],
      [i, 0, w],
      brick,
      0.97 + 0.032 * Math.cos(i * 4),
      walk,
    )
  }
  for (const s of sides) {
    for (const x of [5, 7, 9, 11, 15, 20, 23.5]) {
      const z = x <= 11 ? 52 : 40
      quad(
        [x * s - 0.133, -0.025, 28],
        [x * s + 0.133, -0.025, 28],
        [x * s + 0.133, 0.025, z],
        [x * s - 0.133, 0.025, z],
        cream,
      )
    }
  }
  for (let i = 0; i < 48; i++) {
    const ring = (j, r, h = 0.023) => [r * Math.cos((j * pi) / 24), h, 44 + r * Math.sin((j * pi) / 24)]
    for (const [a, b, color] of [
      [1.35, 1.5, shadow],
      [1.5, 2.61, cream],
      [2.61, 2.72, stone],
    ])
      quad(ring(i, a), ring(i, b), ring(i + 1, b), ring(i + 1, a), color, 0.92 + 0.07 * Math.cos(12 * i))
    if (i % 3 === 0)
      tri(ring(i, 1.61, 0.044), ring(i + 1, 2.49, 0.044), ring(i + 2, 1.61, 0.044), recess)
  }

  // Upper overlook above the arcade and paved crossing of Terrace Drive.
  // Only consider these polygons when the player is already on the upper
  // level. The three stone staircases belong to both walking modes.
  block(0, 55, 11.3, 3, ceiling, rise, brick, top)
  for (const [a, b, color] of [
    [58, 67, brick],
    [67, 78, 0x88827d],
    [78, back, stone],
  ]) {
    block(0, (a + b) / 2, 24, (b - a) / 2, ceiling, rise, color, top)
  }
  for (const s of sides) {
    block(s * 17.65, 58.2, 6.35, 0.2, -0.44, rise, stone, walk)
    block(s * 23.92, (58 + back) / 2, 0.08, (back - 58) / 2, -0.3, rise, recess, walk)
    for (let z = 58; z < 80; z += 2) {
      function apron(x, d) {
        return [s * x, ground(...terracePoint(s * x, d)) - base + 0.05, d]
      }
      quad(
        [s * 24, rise, z],
        [s * 24, rise, z + 2],
        apron(27, z + 2),
        apron(27, z),
        z >= 68 && z < 78 ? 0x88827d : stone,
        1,
        walk,
      )
    }
    // Raised planting banks alongside the sunken Mall approach.
    const outer = (x, z) => [s * x, ground(...terracePoint(s * x, z)) - base + 0.07, z]
    for (let j = 0; j < 13; j++) {
      const z = back + j * 2
      const h = (j) => rise - j * 0.031
      quad([s * 5, h(j), z], [s * 5, h(j + 1), z + 2], outer(16, z + 2), outer(16, z), 0x7b904a, 1, walk)
      if (j < 12) block(s * 4.82, z + 1, 0.21, 1, -0.4, h(j + 0.5), stone, walk, -0.0155)
    }
  }
  for (let i = -3; i <= 3; i++) panel(i * 3, 59.75, rise + 0.027, 0.14, 7, cream)
  for (const z of [52.75, 58, 66.72, 78.27]) panel(0, z, rise + 0.04, z < 58 ? 11 : 24, 0.14, cream)

  function rosette(x, y, z, r, side = -1) {
    const center = [x, y, z + 0.09 * side]
    for (let i = 0; i < 16; i++) {
      const p = (j) => [x + Math.cos((j * pi) / 8) * r, y + Math.sin((j * pi) / 8) * r, z]
      tri(center, p(i), p(i + 1), i % 2 ? trim : recess)
    }
  }
  function newel(x, z, y, large, solid) {
    const w = large ? 0.61 : 0.36,
      h = large ? 1.72 : 1.18
    block(x, z, w + 0.06, w + 0.06, y - 0.19, y + 0.18, recess)
    block(x, z, w, w, y + 0.18, y + h, stone, solid)
    block(x, z, w + 0.067, w + 0.067, y + h, y + h + 0.11, trim)
    block(x, z, w, w, y + h + 0.11, y + h + 0.17, recess)
    dome(x, z, y + h + 0.17, w, 0.31, stone)
    dome(x, z, y + h + 0.43, w * 0.24, 0.16, trim)
    const box = (a, b, col, d) =>
      quad(
        [x - a, y + 0.25, z - w - d],
        [x + a, y + 0.25, z - w - d],
        [x + a, y + b, z - w - d],
        [x - a, y + b, z - w - d],
        col,
      )
    box(w * 0.8, h - 0.09, recess, 0.016)
    box(w * 0.71, h - 0.16, stone, 0.03)
    rosette(x, y + h * 0.65, z - w - 0.05, w * 0.55)
    if (large)
      for (const s of sides)
        for (let i = 0; i < 4; i++) {
          const u = x + s * 0.09 * i,
            v = y + 0.48 + 0.07 * i
          tri(
            [u, v, z - w - 0.061],
            [u + s * 0.19, v + 0.24, z - w - 0.058],
            [u + s * 0.08, v + 0.17, z - w - 0.17],
            trim,
          )
        }
  }
  // Pierced sandstone panels. Tie the centre boss to the corners, letting
  // daylight through the diamonds even on the sloping parts of the stairs.
  function rail(x, z, y, length, dy, across, solid) {
    const n = Math.round(length / 0.78)
    function p(u, v, d) {
      const h = y + v + (dy * u) / length
      return across ? [x + u, h, z + d] : [x + d, h, z + u]
    }
    for (const b of [0, 0.88]) {
      const h = y + dy / 2 + b
      if (across) block(x + length / 2, z, length / 2, 0.22, h - 0.055, h + 0.17, stone, solid)
      else block(x, z + length / 2, 0.22, length / 2, h - 0.055, h + 0.17, stone, solid, dy / 2)
    }
    for (let i = 0; i < n; i++) {
      const v = (u, h, d = 0) => p(((i + u) * length) / n, h, d)
      quad(v(0, 0.15), v(0.1, 0.15), v(0.1, 0.9), v(0, 0.9), trim, 0.81)
      for (const s of sides) {
        const a = 0.5 - 0.35 * s,
          b = 0.5 + 0.35 * s
        quad(v(0.07, a - 0.06), v(0.07, a + 0.06), v(0.98, b + 0.06), v(0.98, b - 0.06), stone)
        tri(v(0.3, 0.52), v(0.52, 0.52 + s * 0.2, -0.09), v(0.74, 0.52), trim)
        tri(v(0.3, 0.52), v(0.52, 0.52 + s * 0.2, 0.09), v(0.74, 0.52), recess)
      }
    }
  }
  function urn(x, z, y) {
    block(x, z, 0.31, 0.31, y, y + 0.29, recess)
    const pot = (i, r, h) => [x + r * Math.sin((i * pi) / 6), y + h, z + r * Math.cos((i * pi) / 6)]
    for (let i = 0; i < 12; i++) {
      quad(
        pot(i, 0.24, 0.29),
        pot(i + 1, 0.24, 0.29),
        pot(i + 1, 0.64, 0.65),
        pot(i, 0.64, 0.65),
        stone,
        i % 2 ? 0.85 : 1,
      )
      quad(pot(i, 0.64, 0.65), pot(i + 1, 0.64, 0.65), pot(i + 1, 0.66, 0.76), pot(i, 0.66, 0.76), trim)
      const t = i * 4.8,
        h = y + 1 + 0.15 * Math.sin(i * 11)
      const u = x + 0.53 * Math.cos(t),
        v = z + 0.53 * Math.sin(t)
      tri(
        [x, y + 0.79, z],
        [u, h + 0.14, v],
        [u + 0.25 * Math.sin(t), h - 0.13, v - 0.25 * Math.cos(t)],
        0x476837,
      )
      dome(u, v, h, 0.105, 0.13, i % 3 === 0 ? cream : 0xcb5362, 4)
    }
    dome(x, z, y + 0.73, 0.69, 0.5, 0x57753e)
  }
  // A stepped tablet with a carved stem and radiating leaves. The cheeks
  // facing the courtyard climb beside the paired flights; the return walls
  // line the sunken Mall stair.
  function tablet(s, x, z, y, w, h) {
    function p(u, v, d) {
      return [s * (x - d), y + v * h, z + u * w]
    }
    function line(a, d, col) {
      quad(p(-a, -a, d), p(-a, a, d), p(a, a, d), p(a, -a, d), col)
    }
    line(1, 0.015, recess)
    line(0.96, 0.032, trim)
    line(0.86, 0.048, stone)
    for (const side of sides) {
      for (let j = 0; j < 4; j++) {
        const t = (j - 1.5) * 0.32
        tri(
          p(0, t - 0.17, 0.068),
          p(side * 0.31, t, 0.17),
          p(side * (0.65 - j * 0.092), t + 0.32, 0.072),
          trim,
        )
        tri(p(0, t - 0.17, 0.068), p(side * 0.31, t, 0.17), p(side * 0.34, t - 0.05, 0.061), recess)
      }
    }
  }
  for (const s of sides) {
    block(s * 11.11, 55, 0.26, 3, -0.38, rise, stone, walk)
    for (let i = 0; i < 3; i++) tablet(s, 10.93, 45.1 + i * 2.68, 0.63 + i * 0.23, 1.13, 0.55 + i * 0.23)
    for (let i = 0; i < 6; i++) {
      const y = rise - 1.37 - 0.06 * i
      tablet(s, 4.61, 82.63 + i * 3.4, y, 1.52, 0.9)
    }
    block(s * 4.57, 92, 0.072, 11.4, rise - 0.63, rise - 0.51, trim, undefined, -0.18)
    block(s * 11.31, 55, 0.11, 3, rise - 0.59, rise - 0.38, trim)
    // Consolidate the stair shoulder and projecting corner pier.
    block(s * 11.27, 52, 0.56, 0.59, -0.4, rise, stone, walk)
    urn(s * 11.27, 52, rise + 2.18)
  }
  // Short pierced returns and paired newels on each side of the walk
  // between the lower court and the fountain. Keep the central axis open.
  for (const s of sides) {
    const d = 27.9
    for (const x of [8.6, 11.1, 22.9]) newel(x * s, d, -0.06, true, walk)
    rail(s === 1 ? 8.6 : -11.1, d, -0.06, 2.5, 0, true, walk)
    rail(s === 1 ? 11.1 : -22.9, d, -0.06, 11.8, 0, true, walk)
    for (const x of [14.95, 19.04]) newel(x * s, d, -0.06, false, walk)
    for (const x of [8.6, 11.1, 22.9]) rosette(s * x, 1.02, d + 0.625, 0.36, 1)
  }
  // Front frieze, parapet, stone corbels and projecting piers.
  for (const [h, w, y, col] of [
    [0.18, 0.39, ceiling - 0.08, trim],
    [0.44, 0.35, ceiling + 0.1, stone],
    [0.13, 0.41, ceiling + 0.54, recess],
    [0.17, 0.46, rise - 0.24, trim],
  ]) {
    block(0, 52, 11.35, w, y, y + h, col)
  }
  for (let i = -3; i <= 3; i++) rosette(i * 3, ceiling + 0.32, 51.63, 0.18)
  rail(-11, 52, rise, 22, 0, true, top)
  for (const s of sides) for (const x of [1.5, 7.5]) newel(s * x, 52, rise, false, top)
  for (let i = -3; i <= 2; i++) {
    const x = i * 3 + 1.5
    for (const s of sides) {
      const leaf = (u, h, d) => [x + u * s, h, 51.63 - d]
      tri(leaf(0.07, 3.89, 0), leaf(0.49, 4.21, 0), leaf(0.13, 4.11, 0.09), recess)
      tri(leaf(0.07, 3.89, 0), leaf(0.49, 4.21, 0), leaf(0.13, 4.29, 0.03), trim)
    }
    rosette(x, 4.19, 51.51, 0.1)
  }
  for (const s of sides) {
    block(s * 4.5, 52, 0.21, 0.53, 2.71, rise, stone)
    newel(s * 4.5, 52, rise, true, top)
    newel(s * 11.27, 52, rise, true, top)
    rail(s * 11.27, 52, rise, 6, 0, false, top)
  }
  block(0, back, 4.85, 0.42, ceiling - 0.05, rise, stone, top)
  block(0, back, 4.85, 0.51, rise - 0.45, rise - 0.29, trim)
  block(0, back, 4.85, 0.51, ceiling + 0.1, ceiling + 0.2, trim)
  rail(-4.65, back, rise, 9.3, 0, true, top)
  for (const x of [-4.65, 0, 4.65]) newel(x, back, rise, false, top)

  function stairs(x, width, start, run, count, height, outer) {
    const step = count / 2,
      landing = 2,
      tread = (run - landing) / count
    const depth = (i) => start + i * tread + (i >= step ? landing : 0)
    for (let i = 0; i < count; i++) {
      const a = depth(i) - 0.003,
        b = depth(i + 1) + 0.003,
        h = (height * (i + 1)) / count
      // A short overlap hides projected Float32 seams at the nosings.
      const tint = i % 3 === 0 ? 0xc5aa8d : 0xbfa285
      quad(
        [x - width / 2, h, a],
        [x + width / 2, h, a],
        [x + width / 2, h, b],
        [x - width / 2, h, b],
        tint,
        1,
        walk,
      )
      quad(
        [x - width / 2, h, a],
        [x + width / 2, h, a],
        [x + width / 2, h - 0.23, a],
        [x - width / 2, h - 0.23, a],
        tint,
        0.79,
      )
      panel(x, a + 0.04, h + 0.012, width / 2, 0.04, cream)
    }
    for (const s of sides) {
      const u = x + (s * width) / 2
      if (!outer) {
        rail(u, start, rise, run, -0.38, false, walk)
        newel(u, start + run, rise - 0.38, true, walk)
        continue
      }
      const leg = step * tread
      for (let k = 0; k < 2; k++) {
        const z = start + k * (leg + landing),
          y = (k * height) / 2
        block(u, z + leg / 2, 0.36, leg / 2, -3, y + height / 4 + 0.13, stone, walk, height / 4)
        rail(u, z, y + 0.12, leg, height / 2, false, walk)
      }
      block(u, start + run / 2, 0.39, landing / 2, -0.4, height / 2 + 0.12, stone, walk)
      newel(u, start + run / 2, height / 2, true, walk)
      newel(u, start, 0, true, walk)
      newel(u, start + run, height, false, walk)
    }
  }
  for (const s of sides) stairs(s * 17.43, 12.28, 40, 18, 36, rise, true)
  stairs(0, 9.28, back, 24, 36, rise - 0.38, false)
  quad(
    [-5, rise - 0.38, back + 24],
    [5, rise - 0.38, back + 24],
    [5, rise - 0.5, 108],
    [-5, rise - 0.5, 108],
    stone,
    1,
    walk,
  )
  return { ...m.pack(), walkIndex: new Uint32Array(walk), topIndex: new Uint32Array(top) }
}
