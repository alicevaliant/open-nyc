import { project } from './geo.js'
import { Batch } from './tiles.js'

// Broadway × Kosciuszko. s runs southeast to Gates Avenue, t towards Bed-Stuy.
// Fit to OSM Jamaica Line ways 548880880/1 and 813230950 and platform polygons
// 804714913/4. Round offsets to centre the three tracks on the shipped street.
const origin = project(-73.927507, 40.692604)
const sides = [-1, 1]
const iron = 0x487370,
  shade = 0x29474c,
  edge = 0x86a9a0,
  rust = 0x985c3c
const enamel = 0xd4dfcb,
  black = 0x20242b,
  yellow = 0xffc631
const start = -420,
  end = 420

export function broadwayEl() {
  const mesh = new Batch()
  function vertex(s, t, y, color, light) {
    return mesh.vertex(origin.x + 0.8 * s - 0.6 * t, y, origin.z + 0.6 * s + 0.8 * t, color, light)
  }
  function face(a, b, c, d, color, light = 1) {
    mesh.quad(
      vertex(...a, color, light),
      vertex(...b, color, light),
      vertex(...c, color, light),
      vertex(...d, color, light),
    )
  }
  // Shear either end vertically for the roof, portal knees and stair stringers.
  function beam(s, t, bottom, length, width, height, color, rise = 0, bank = 0, openEnds = false) {
    const a = s - length / 2,
      b = s + length / 2,
      l = t - width / 2,
      r = t + width / 2
    const h = bottom + height
    const A = [a, l, bottom],
      B = [b, l, bottom + rise],
      C = [b, r, bottom + rise + bank],
      D = [a, r, bottom + bank]
    const E = [a, l, h],
      F = [b, l, h + rise],
      G = [b, r, h + rise + bank],
      H = [a, r, h + bank]
    face(A, B, C, D, color, 0.56)
    face(E, F, G, H, color)
    face(A, B, F, E, color, 0.74)
    face(D, C, G, H, color, 0.96)
    if (!openEnds) {
      face(A, D, H, E, color, 0.85)
      face(B, C, G, F, color, 0.79)
    }
  }

  function tracks() {
    for (const t of [-3.6, 0.2, 4]) {
      // Open cribwork, so that daylight falls through between the stringers.
      const timbers = [0x79574a, 0x60483d, 0x705248, 0x52433f, 0x755949]
      for (let i = 0; i < 840; i++) {
        beam(start + i + 0.5, t, 8.83, 0.27, 3.06, 0.22, timbers[i % 5], 0, 0, true)
      }
      for (const side of sides) {
        const track = t + side * 0.7175
        beam(0, track, 9.05, 840, 0.105, 0.18, rust)
        beam(0, track, 9.21, 840, 0.14, 0.04, 0xcfd6d9)
        const web = t + side * 1.08
        beam(0, web, 7.52, 840, 0.16, 1.24, iron)
        beam(0, web, 7.44, 840, 0.42, 0.1, shade)
        beam(0, web, 8.74, 840, 0.38, 0.09, edge)
      }
      beam(0, t + 1.28, 9.05, 840, 0.14, 0.22, shade)
      beam(0, t + 1.28, 9.27, 840, 0.28, 0.045, 0xbeb49d)
    }
    // Outer lattice girders, timber inspection walks and pipe guardrails.
    for (const side of sides) {
      const t = 0.2 + side * 5.69
      beam(0, t, 7.42, 840, 0.34, 0.16, shade)
      beam(0, t, 8.68, 840, 0.38, 0.15, edge)
      for (let s = start; s < end; s += 1.5) {
        const up = s % 3 === 0
        beam(s + 0.75, t, up ? 7.45 : 8.62, 1.5, 0.13, 0.22, iron, up ? 1.17 : -1.17, 0, true)
      }
      for (const [a, b] of [
        [start, -218],
        [-55, end],
      ]) {
        const outer = t + side * 0.63
        beam((a + b) / 2, t + side * 0.27, 8.83, b - a, 0.87, 0.17, 0x826c5b)
        for (const y of [9.44, 9.99]) beam((a + b) / 2, outer, y, b - a, 0.07, 0.065, iron)
        for (let s = a; s < b; s += 4) beam(s, outer, 8.97, 0.085, 0.085, 1.07, shade)
      }
    }
  }

  // Follow bends of the bundled Broadway centreline to clear the parking lanes.
  function curbOffset(s) {
    if (s < -190) return -0.67
    if (s < -115) return (s + 160) * 0.013
    if (s < 0) return -0.16 - s * 0.007
    if (s < 47) return -0.16 + s * 0.025
    if (s < 114) return 1.01 - (s - 47) * 0.011
    return 0.3
  }

  function portal(s) {
    const center = curbOffset(s)
    const station = s < -50 && s > -225
    const near = Math.abs(s) < 126
    beam(s, center, 6.42, 0.21, 18.4, 1, iron)
    beam(s, center, 6.3, 0.64, 18.5, 0.14, shade)
    beam(s, center, 7.37, 0.64, 18.5, 0.09, edge)
    for (const side of sides) {
      const t = center + side * 8.62
      // Cast shoes, plate columns and the double-flange knees under the deck.
      beam(s, t, -1.08, 0.92, 0.92, 0.81, shade)
      beam(s, t, -0.27, 0.87, 0.86, 0.13, rust)
      beam(s, t, -0.14, 0.54, 0.23, 6.49, iron)
      for (const dir of sides) beam(s + dir * 0.29, t, -0.14, 0.09, 0.65, 6.48, iron)
      beam(s, t, 5.91, 0.86, 0.8, 0.4, edge)
      beam(s, t - side * 1.24, side < 0 ? 4.24 : 6.1, 0.39, 2.49, 0.39, iron, 0, -side * 1.86)
      beam(s, t - side * 1.24, side < 0 ? 4.19 : 6.05, 0.56, 2.49, 0.09, edge, 0, -side * 1.86)
      if (station) beam(s, t, 7.43, 0.51, 0.51, 2.37, iron)
      if (near) {
        beam(s, center + side * 3.9, 6.43, 0.43, 0.1, 0.94, edge)
        beam(s, t, 0.84, 0.72, 0.68, 0.45, shade)
        beam(s, t, 1.24, 0.74, 0.7, 0.07, edge)
        beam(s, t - side * 0.35, 0.93, 0.48, 0.035, 0.23, yellow)
        for (let i = -1; i <= 1; i++) beam(s + i * 0.15, t - side * 0.38, 0.93, 0.068, 0.025, 0.23, black)
        for (const dir of sides) {
          // Rows of round-headed bolts picked out in the paler steel paint.
          for (const y of [0, 0.93, 1.18, 2.5, 3.8, 5.1, 5.73]) {
            for (const offset of [-0.22, 0.22]) {
              const x = s + dir * 0.34,
                z = t + offset
              const cap = vertex(x + dir * 0.05, z, y, edge, 1.2)
              const u = vertex(x, z - 0.047, y, edge, 0.75),
                v = vertex(x, z, y + 0.047, edge, 1)
              const w = vertex(x, z + 0.047, y, edge, 0.8),
                q = vertex(x, z, y - 0.047, edge, 0.55)
              mesh.indices.push(u, v, cap, v, w, cap, w, q, cap, q, u, cap)
            }
          }
          beam(
            s + dir * 0.125,
            center + side * 1.85,
            dir < 0 ? 7.32 : 6.5,
            0.04,
            3.62,
            0.115,
            edge,
            0,
            dir * 0.82,
          )
        }
      }
    }
  }

  function sign(s, t, height, direction, across) {
    const width = across ? 2.25 : 3.68
    const unit = width / 60
    const text = 'KOSCIUSZKO ST'
    const letters = {
      K: [5, 5, 6, 5, 5],
      O: [7, 5, 5, 5, 7],
      S: [7, 4, 7, 1, 7],
      C: [7, 4, 4, 4, 7],
      I: [7, 2, 2, 2, 7],
      U: [5, 5, 5, 5, 7],
      Z: [7, 1, 2, 4, 7],
      T: [7, 2, 2, 2, 2],
      J: [7, 2, 2, 2, 6],
    }
    function pt(x, y, offset) {
      const delta = (x - 30) * unit * direction
      return across
        ? [s - offset * direction, t + delta, height + y * unit]
        : [s + delta, t + offset * direction, height + y * unit]
    }
    const patch = (a, b, l, r, color, d) => face(pt(a, l, d), pt(b, l, d), pt(b, r, d), pt(a, r, d), color)
    patch(0, 60, 0, 10, black, 0)
    patch(0, 60, 9, 9.4, enamel, 0.008)
    for (let i = 0; i < 10; i++) {
      const a = (i * Math.PI) / 5,
        b = a + Math.PI / 5
      mesh.indices.push(
        ...[
          [55, 4.6],
          [55 + 4 * Math.cos(a), 4.6 + 4 * Math.sin(a)],
          [55 + 4 * Math.cos(b), 4.6 + 4 * Math.sin(b)],
        ].map(([x, y]) => vertex(...pt(x, y, 0.012), 0xa15c2c, 1)),
      )
    }
    for (const [i, letter] of [...(text + 'J')].entries()) {
      letters[letter]?.forEach((mask, row) => {
        let x = 0
        while (x < 3) {
          if (!(mask & (4 >> x))) {
            x++
            continue
          }
          const first = x
          while (x < 3 && mask & (4 >> x)) x++
          patch(1.5 + i * 4 + first, 1.5 + i * 4 + x, 6 - row, 7 - row, 0xfff8ee, 0.021)
        }
      })
    }
  }

  function house(s, length) {
    beam(s, 0, 3.96, length, 19.5, 0.34, shade)
    beam(s, 0, 4.3, length, 13.1, 2.1, 0x8aa1a4)
    for (const dir of sides) {
      beam(s + (dir * length) / 2, 0, 4.9, 0.12, 12.9, 1.22, 0x344950)
      for (let t = -6; t <= 6; t += 1.5) beam(s + (dir * length) / 2, t, 4.3, 0.18, 0.09, 2.07, iron)
      beam(s, dir * 9.35, 4.3, length, 0.09, 1.15, iron)
    }
  }

  // Stairs meet the OSM entrance nodes, shifted out to the painted curb. At
  // DeKalb, retain the second pair of stairways but gate them for egress only.
  function stair(s, side, dir, closed) {
    const t = side * 8.76,
      run = 8.2,
      center = s + (dir * run) / 2
    const base = -0.68,
      rise = 4.98,
      slope = dir * rise,
      low = dir > 0 ? base : 4.3
    for (let i = 0; i < 28; i++) {
      beam(
        s + (dir * (i + 0.5) * run) / 28,
        t,
        base + (i * rise) / 28,
        run / 28,
        1.79,
        rise / 28,
        i === 0 || i === 27 ? yellow : 0x7d8080,
      )
    }
    beam(center, t, low - 0.28, run, 1.83, 0.32, shade, slope)
    for (const flank of sides) {
      const z = t + flank * 0.93
      beam(center, z, low - 0.22, run, 0.13, 0.58, iron, slope)
      beam(center, z, low + 1.02, run, 0.1, 0.092, edge, slope)
      for (let i = 0; i <= 10; i++)
        beam(s + (dir * run * i) / 10, z, base + (rise * i) / 10, 0.09, 0.09, i % 5 ? 1.07 : 2.62, shade)
    }
    if (closed) {
      for (let i = -5; i <= 5; i++) beam(s, t + i * 0.16, base, 0.055, 0.044, 2.28, shade)
      beam(s, t, base + 2.24, 0.11, 1.88, 0.12, iron)
    } else {
      beam(center, t, low + 2.61, run, 2.23, 0.18, 0x9d4b44, slope)
      for (let i = 0; i <= 7; i++)
        beam(s + (dir * i * run) / 7, t, base + 2.78 + (rise * i) / 7, 0.047, 2.21, 0.05, 0xc5725a)
      beam(s, t, base + 2.21, 0.34, 2.25, 0.45, black)
      sign(s - dir * 0.18, t, base + 2.25, dir, true)
    }
  }

  function platform(side) {
    const t = side * 7.54 + 0.2,
      back = t + side * 1.54
    beam(-136.5, t, 9.73, 163, 3.42, 0.72, 0x908f86)
    beam(-136.5, t - side * 1.47, 10.45, 163, 0.46, 0.045, yellow)
    beam(-136.5, back, 10.45, 163, 0.16, 1.34, iron)
    beam(-136.5, back, 11.78, 163, 0.21, 0.08, edge)
    // Long cantilever, cream windscreen and stained-glass panels.
    beam(-136.5, back, 10.45, 115, 0.25, 2.78, enamel)
    beam(-136.5, t, 13.03, 118, 4.27, 0.19, 0x636662, 0, -side * 0.14)
    beam(-136.5, t - side * 2.08, 13.01, 118, 0.13, 0.3, shade)
    for (let i = 0; i <= 18; i++) {
      const s = -194 + (i * 115) / 18
      beam(s, back, 10.4, 0.15, 0.38, 2.85, iron)
      beam(s, t, 12.81, 0.16, 3.73, 0.23, shade)
      beam(s, t + side * 0.92, 12.16 + (side < 0 ? 0 : 0.67), 0.14, 1.13, 0.13, iron, 0, -side * 0.67)
      if (i < 18) {
        beam(s + 3.2, t, 12.91, 2.55, 0.31, 0.14, shade)
        beam(s + 3.2, t, 12.85, 2.31, 0.22, 0.065, 0xfff3c7)
      }
      if (i % 3 === 0 && i < 18) {
        sign(s + 3.2, back - side * 0.14, 11.93, -side, false)
        beam(s + 3.2, back - side * 0.45, 10.86, 3.1, 0.54, 0.12, 0x9a684b)
        for (const d of sides) beam(s + 3.2 + d * 1.22, back - side * 0.45, 10.45, 0.12, 0.45, 0.41, shade)
      } else if (i % 3 === 1) {
        for (let j = -1; j <= 1; j++)
          beam(s + 3.2 + j * 0.83, back, 11.44, 0.75, 0.32, 1.17, [0x418575, 0x9a685c, 0x456182][j + 1])
      }
    }
    for (const s of [-205, -69]) {
      // Raised stair enclosures mark the two landings above the station houses.
      beam(s, t + side * 0.46, 10.46, 8, 1.98, 2.36, 0x728684)
      beam(s, t + side * 0.46, 12.82, 8.25, 2.22, 0.2, shade)
    }
  }

  tracks()
  // Break the regular rhythm at intersecting streets and station stairs.
  const bents = [
    -418, -399, -373, -358, -342, -328, -306, -287, -269, -253, -216, -197, -180, -163, -145, -126, -99, -83,
    -62, -46, -22, 0, 19, 35, 57, 72, 87, 102, 136, 154, 172, 190, 220, 233, 254, 272, 290, 306, 318, 337,
    355, 377, 393, 419,
  ]
  for (const [i, s] of bents.entries()) {
    portal(s)
    if (i === 0) continue
    // Strap bracing between transverse floor beams, visible from the street.
    const a = bents[i - 1]
    for (const dir of sides) {
      const l = 0.2 - dir * 5.7,
        r = 0.2 + dir * 5.7
      for (const h of [7.32, 7.42]) {
        face([a, l - 0.16, h], [a, l + 0.16, h], [s, r + 0.16, h], [s, r - 0.16, h], iron, 0.8)
      }
      face([a, l, 7.13], [a, l, 7.42], [s, r, 7.42], [s, r, 7.13], shade)
    }
  }
  house(-63.5, 10)
  house(-213, 11)
  stair(-51.4, -1, -1, false)
  stair(-75.65, 1, 1, false)
  for (const side of sides) {
    stair(-226, side, 1, true)
    platform(side)
  }
  return mesh.pack()
}
