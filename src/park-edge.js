import { parkPoint } from './relief.js'
import { Batch } from './tiles.js'

// Straight reaches [u, south v, north v] inside the Parks property line in
// central-park.gz. Shift at entrances as the boundary drifts across the grid.
// Even u keeps the masonry between the odd-metre canopy samples. Leave the
// corner plazas and the Met's whole forecourt to their own geometry.
const reaches = [
  [22, 92, 1044],
  [20, 1044, 2524],
  [18, 2524, 3814],
  [16, 3814, 4064],
  [850, 150, 550],
  [848, 550, 1665],
  [848, 2045, 2516],
  [846, 2516, 4064],
]

// Leave four metres beyond the edges of mapped paths, drives and structures.
// Merge neighbouring openings rather than planting a stub between lanes.
function* stretches({ surface, width }) {
  const land = (k) => k > 0 && k < 5
  for (const [u, south, north] of reaches) {
    let start = south
    for (let v = south; v <= north; v++) {
      const i = v * width + u
      if (v < north && land(surface[i - 1]) && land(surface[i])) continue
      if (v - start >= 20) yield [u, start + 4, v - 4]
      start = v + 1
    }
  }
}

// The Commissioners' 1863 report (vertical wall detail) gives a 3 ft 10 in
// street face and 35 ft pier spacing. Fit that rhythm between today's paths;
// colours, dressed gate ends and section profiles are illustrative.
const schist = [0x908681, 0x898380, 0x908983, 0x857e7b]
const granite = 0xc0b7a6

export function parkEdge(survey) {
  const sectors = []
  let m, walk, origin, axis
  function flush() {
    if (m) sectors.push({ ...m.pack(), walkIndex: new Uint32Array(walk) })
  }
  for (const [u, start, end] of stretches(survey)) {
    const count = Math.round((end - start) / 10.67)
    const span = (end - start) / count
    function station(v) {
      const { x, z } = parkPoint(u, v)
      return { v, y: survey.ground(x, z) || -1 }
    }
    function top(a, b, c, d) {
      m.quad(a, b, c, d)
      walk.push(a, b, c, c, d, a)
    }
    function panel(a, b, stone) {
      for (const side of [-1, 1]) {
        // Reuse the paving joints as smaller courses in the vertical plane.
        // Offset the upper course so joints stop at the bedding line.
        function band(low, high, base, lip, bottom, crown, scale, shift) {
          function corner(at, w, h, color) {
            const { x, z } = parkPoint(u + side * w, at.v)
            const shade = side === 1 ? color - 0x10100e : color
            const course = h > 0.95 ? 0.8 : (h - 0.52) * 3.84
            return m.vertex(x, at.y + h, z, shade, course, -2, at.v * scale + shift)
          }
          m.quad(
            corner(a, base, low, bottom),
            corner(b, base, low, bottom),
            corner(b, lip, high, crown),
            corner(a, lip, high, crown),
          )
        }
        band(-0.85, 0.52, 0.29, 0.24, 0x423e3a, stone, 2.1, 0)
        band(0.52, 0.95, 0.24, 0.22, stone, 0x706862, 2.25, 0.8)
        band(0.95, 1.01, 0.22, 0.29, 0x514c46, 0x706760, 1, 0)
        band(1.01, 1.17, 0.29, 0.29, 0x9e978c, granite, 1, 0)
      }
      function cap(at, side) {
        const { x, z } = parkPoint(u + side * 0.29, at.v)
        return m.vertex(x, at.y + 1.17, z, granite, 0.82 + side * 0.29, -2, at.v)
      }
      top(cap(a, -1), cap(b, -1), cap(b, 1), cap(a, 1))
    }
    function pier({ v, y }, gate) {
      function ring(w, h, color, light) {
        function corner(i, j) {
          const { x, z } = parkPoint(u + i * w, v + j * (w + 0.05))
          return m.vertex(x, y + h, z, color, light + 0.06 * j - 0.045 * i, -1)
        }
        return [corner(-1, -1), corner(-1, 1), corner(1, 1), corner(1, -1)]
      }
      function join(low, high) {
        for (let i = 0; i < 4; i++) {
          const j = (i + 1) % 4
          m.quad(low[i], low[j], high[j], high[i])
        }
      }
      const w = gate ? 0.43 : 0.33,
        h = gate ? 1.32 : 1.07
      const foot = ring(w, -0.85, 0x655b53, 0.62)
      const head = ring(w, h, 0x998e82, 0.96)
      if (gate) {
        const plinth = ring(w + 0.055, 0.32, 0x908679, 0.87)
        const shoulder = ring(w, 0.39, granite, 1)
        join(foot, plinth)
        join(plinth, shoulder)
        join(shoulder, head)
      } else join(foot, head)
      const lip = ring(w + 0.06, h + 0.06, 0x90877c, 0.88)
      const lid = ring(w + 0.06, h + 0.21, granite, 1.04)
      join(head, lip)
      join(lip, lid)
      top(...lid)
    }
    for (let i = 0; i < count; i++) {
      const a = station(start + i * span),
        b = station(start + (i + 1) * span),
        mid = station((a.v + b.v) / 2)
      if (axis !== u || b.v - origin > 280) {
        flush()
        m = new Batch()
        walk = []
        axis = u
        origin = a.v
      }
      if (!i) pier(a, true)
      const stone = schist[(start + i) % schist.length]
      panel(a, mid, stone)
      panel(mid, b, stone)
      pier(b, i + 1 === count)
    }
  }
  flush()
  return sectors
}
